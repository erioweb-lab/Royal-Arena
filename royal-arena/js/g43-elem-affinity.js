/* =====================================================================
   v806: 원소 상성(Damage Affinity) — 기획서 P2 구현
   ─ 기획: docs/boss-concept-plan-v805.md §5
   ─ 규칙: 약점 1.5배 / 저항 0.6배 / 중립 1.0 (3단만 사용)
   ─ 대상: 보스(보스 유닛)만. 일반 적·타워·아군에는 영향 없음.
   ─ 원소 판정: 투사체 elem → 유닛 ELEM_OF[키] → 주문 보정표 → 물리
   ─ 적용: 전역 dealDamage 를 래핑해 배율만 곱한 뒤 원본 호출.
     (원본이 다른 배율·치명타·콤보를 그대로 처리하므로 중복 계산 없음)
   ─ 표시: 전투 시작 시 약점 배너 + 화면 좌상단 약점 칩(상시)
   ===================================================================== */
(function(){
  'use strict';
  if(window.__RA_ELEM_AFF) return; window.__RA_ELEM_AFF = 1;

  /* 공격 원소 × 보스 원소 */
  var M = {
    ice     :{fire:1.5, ice:0.6, thunder:1.0, earth:1.0, poison:1.0, holy:1.2, shadow:1.0, time:1.0},
    fire    :{fire:0.6, ice:1.5, thunder:1.0, earth:1.0, poison:1.2, holy:1.0, shadow:1.2, time:1.0},
    thunder :{fire:1.0, ice:1.0, thunder:0.6, earth:1.5, poison:1.0, holy:1.0, shadow:1.0, time:1.2},
    earth   :{fire:1.0, ice:1.0, thunder:1.0, earth:0.6, poison:1.2, holy:1.0, shadow:1.5, time:1.0},
    poison  :{fire:1.0, ice:1.0, thunder:1.0, earth:1.2, poison:0.6, holy:1.5, shadow:1.0, time:1.0},
    holy    :{fire:1.0, ice:1.0, thunder:1.0, earth:1.0, poison:1.2, holy:0.6, shadow:1.2, time:1.5},
    /* v846: 망령·시간은 **공격 원소 행이 없어서** 번개·맹독 보스에게 1.5배 약점이 존재하지 않았다
       (약점 표시가 '없음'이 되던 원인). 두 행을 채워 8개 보스 원소 모두 약점 1개를 갖게 한다. */
    shadow  :{fire:1.2, ice:1.0, thunder:1.5, earth:1.0, poison:1.0, holy:1.2, shadow:0.6, time:1.2},
    time    :{fire:1.0, ice:1.2, thunder:1.0, earth:1.0, poison:1.5, holy:1.0, shadow:1.0, time:0.6},
    physical:{fire:1.0, ice:1.0, thunder:1.0, earth:1.0, poison:1.0, holy:1.2, shadow:1.0, time:1.0}
  };

  /* g27 보스 상태 id → 원소 */
  var BY_STATUS = {holy:'holy', freeze:'ice', burn:'fire', sand:'earth', poison:'poison',
                   shock:'thunder', curse:'shadow', mark:'shadow', warp:'time', judge:'holy'};
  /* 맵 테마 → 원소(상태정보가 없을 때 폴백) */
  var BY_THEME = {royal:'holy', frost:'ice', lava:'fire', waste:'earth', abyss:'poison',
                  sky:'thunder', tomb:'shadow', dusk:'time', divine:'holy'};

  var ELEM_KO = {fire:'화염', ice:'냉기', thunder:'번개', earth:'대지', poison:'맹독',
                 holy:'신성', shadow:'망령', time:'시간', physical:'물리'};
  /* ── v846 ★사용자 보고 수복★ 약점 칩이 '보스 속성'을 적고 있었다 ─────────
     첨부 캡처: "약점 🔥 냉기"  ← 아이콘은 화염(약점), 글자는 냉기(보스 속성).
     원인1: chip() 이 ELEM_KO[be] — **보스 자신의 원소**를 약점 이름으로 찍었다.
     원인2: 삭제한 옛 표(손으로 적은 약점 아이콘)는 실제 1.5배 원소와 어긋났다
            (대지 보스의 약점은 망령인데 ⚡, 신성 보스의 약점은 맹독인데 ☠ 로 적혀 있었다).
     수복: 약점을 **상성표 M 에서 계산**한다(단일 진실원). 표기가 배율과 어긋날 수 없다. */
  var ELEM_ICO = {fire:'\uD83D\uDD25', ice:'\u2744', thunder:'\u26A1', earth:'\u26F0',
                  poison:'\u2620', holy:'\u2728', shadow:'\uD83D\uDC80', time:'\u23F3', physical:'\u2694'};
  function weakOf(be){                       /* 보스 원소 → 1.5배(약점) 공격 원소 */
    if(!be) return null;
    var best=null, hi=0, a;
    for(a in M){
      if(!Object.prototype.hasOwnProperty.call(M,a)) continue;
      var v=(M[a] && typeof M[a][be]==='number') ? M[a][be] : 1;
      if(v>hi){ hi=v; best=a; }
    }
    return (best && hi>=1.4) ? best : null;  /* 1.5배 타만 약점으로 인정 */
  }
  function chipText(be){
    if(!be) return '';
    var wk=weakOf(be), boss=(ELEM_ICO[be]||'')+(ELEM_KO[be]||'');
    if(!wk) return '약점 없음';   /* v865: 보스 자신의 공격 속성은 HUD에서 제외(사용자 지시) */
    return '약점 '+(ELEM_ICO[wk]||'')+' '+(ELEM_KO[wk]||'');   /* v865: '·보스 냉기' 삭제 — 약점만 표시 */
  }
  window.__raAffWeakOf=weakOf;
  window.__raAffChipText=chipText;
  window.__raAffIco=ELEM_ICO;
  /* 주문/유닛 보정 — ELEM_OF 에 없는 키만 */
  var EXTRA = {fireball:'fire', meteor:'fire', plasma:'thunder', zap:'thunder', venom:'poison',
               flamer:'fire', golem:'ice', xbow:'thunder', lordknight:'thunder', greed:'poison',
               scarecrow:'poison', skarmory:'poison', skarmy:'poison'};

  function norm(e){
    if(!e) return null;
    var s=String(e).toLowerCase();
    if(s==='ice'||s==='frost'||s==='freeze'||s==='cold') return 'ice';
    if(s==='fire'||s==='burn'||s==='lava'||s==='flame') return 'fire';
    if(s==='thunder'||s==='bolt'||s==='shock'||s==='zap'||s==='lightning') return 'thunder';
    if(s==='earth'||s==='sand'||s==='ground'||s==='rock') return 'earth';
    if(s==='poison'||s==='rot'||s==='venom'||s==='toxic') return 'poison';
    if(s==='holy'||s==='judge'||s==='light'||s==='divine') return 'holy';
    if(s==='shadow'||s==='curse'||s==='mark'||s==='undead'||s==='tomb') return 'shadow';
    if(s==='time'||s==='warp') return 'time';
    if(s==='physical'||s==='none') return 'physical';
    return null;
  }

  /* S 는 전역 렉시컬 바인딩(let/const)일 수 있어 window.S 로만 판정하면 항상 실패한다(g27 과 동일 패턴) */
  function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }

  function bossElem(){
    try{
      if(window.__bossElemInfo){
        var i=window.__bossElemInfo();
        if(i && BY_STATUS[i.id]) return BY_STATUS[i.id];
      }
    }catch(e){}
    try{
      if(window.__mapTheme && window.__mapTheme.key){
        var k=window.__mapTheme.key();
        if(BY_THEME[k]) return BY_THEME[k];
      }
    }catch(e){}
    return null;
  }

  function elemOf(src){
    if(!src) return 'physical';
    try{ if(src.elem) { var n1=norm(src.elem); if(n1) return n1; } }catch(e){}
    try{ if(src.c && src.c.elem){ var n2=norm(src.c.elem); if(n2) return n2; } }catch(e){}
    /* v810: 카드 원소 정정표(g45)를 EXTRA/ELEM_OF 보다 먼저 본다 — 표기와 피해 배율의 단일 소스 */
    try{
      var _fk = src.key || null;
      if(_fk && window.__raElemFix && window.__raElemFix[_fk]){
        var nf = norm(window.__raElemFix[_fk]); if(nf) return nf;
      }
    }catch(e){}
    var k = null;
    try{ k = src.key || null; }catch(e){}
    if(k){
      if(EXTRA[k]) return EXTRA[k];
      try{ if(typeof ELEM_OF!=='undefined' && ELEM_OF && ELEM_OF[k]){ var n3=norm(ELEM_OF[k]); if(n3) return n3; } }catch(e){}
    }
    return 'physical';
  }

  function mulOf(atk, boss){
    try{
      var a = (M[atk] ? atk : 'physical'), b = boss;
      if(!b) return 1;
      var row = M[a] || M.physical;
      return (typeof row[b]==='number') ? row[b] : 1;
    }catch(e){ return 1; }
  }
  /* 공개 API — 테스트/게임 공용 */
  window.__raAffMul = mulOf;
  window.__raAffTable = M;
  window.__raAffBossElem = bossElem;
  window.__raAffElemOf = elemOf;

  /* ── dealDamage 래핑 ── */
  var WEAK_CD = 0;
  function wrap(){
    if(!window.dealDamage || window.dealDamage.__aff) return !!window.dealDamage;
    var orig = window.dealDamage;
    var w = function(e, dmg, fromTeam, fromSpell, source){
      try{
        if(e && !e.isTower && e.team==='red' && (e.key==='boss' || e.isBoss) && typeof dmg==='number' && dmg>0){
          var be = bossElem();
          if(be){
            /* 주문 피해는 source 없이 들어온다 → 시전 중인 주문 키(g46 브리지)로 원소 판정 */
            var src = source;
            /* __raSpellKey 는 '카드 키'가 아니라 '원소명'(thunder 등)이다 → elem 으로 넘겨야 elemOf 가 정규화한다.
               key 로 넘기면 ELEM_OF['thunder'] 조회 실패로 물리(1.0)가 되어 표기와 배율이 어긋난다. */
            if(!src && fromSpell && window.__raSpellKey) src = { elem: window.__raSpellKey, key: window.__raSpellKey };
            var ae = elemOf(src), mul = mulOf(ae, be);
            if(mul!==1){ dmg = Math.max(1, Math.round(dmg*mul)); }
            /* 약점 명중 연출(1.1s 쿨) */
            if(mul>=1.45 && WEAK_CD<=0 && fromTeam==='blue'){
              WEAK_CD=1.1;
              try{
                floats.push({dx:(Math.random()*12-6),dy:0,x:e.x,y:e.y-(e.r||0.6)-1.9,
                  txt:(ELEM_ICO[ae]||'')+' 약점! ×1.5',t:0.85,col:'#8fe8ff',big:true});
              }catch(x){}
            }
          }
        }
      }catch(x){}
      return orig.call(this, e, dmg, fromTeam, fromSpell, source);
    };
    w.__aff = 1;
    window.dealDamage = w;
    try{ dealDamage = w; }catch(e){}   /* 전역 바인딩 동기화 */
    return true;
  }
  if(!wrap()){ var t0=setInterval(function(){ if(wrap()) clearInterval(t0); },120); setTimeout(function(){ try{ clearInterval(t0); }catch(e){} }, 6000); }

  /* ── 약점 칩 + 배너 ── */
  function chip(be){
    if(!be) return;
    var el=document.getElementById('ra-aff-chip');
    if(!el){
      el=document.createElement('div'); el.id='ra-aff-chip';
      el.style.cssText='position:fixed;left:8px;top:64px;z-index:1201;pointer-events:none;'
        +'display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:9px;'
        +'font-family:Jua,"Noto Sans KR",sans-serif;font-size:11px;line-height:1.2;'
        +'color:#bfefff;background:linear-gradient(180deg,rgba(10,28,48,.82),rgba(6,16,30,.9));'
        +'border:1px solid rgba(120,214,255,.55);box-shadow:0 2px 8px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.12);';
      document.body.appendChild(el);
    }
    el.textContent = chipText(be);
    el.setAttribute('data-weak', weakOf(be)||'');
    el.setAttribute('data-boss', be||'');
    el.style.display='flex';
  }
  function hideChip(){ var el=document.getElementById('ra-aff-chip'); if(el) el.style.display='none'; }

  /* ── v837 ★버그 수복★ 전투가 끝나도 약점 칩이 남았다 ──────────────
     원인: announce() 가 500ms 마다 S.boss 만 보고 칩을 다시 켰다.
           전투 종료(S.over)나 타이틀 복귀 후에도 S.boss 객체가 남아 있어
           칩이 계속 되살아났다(고정 position 이라 타이틀 화면 위에 그대로).
     수복: '지금 전투 중인가'를 화면·상태로 판정해, 아니면 무조건 끈다. */
  function battleLive(){
    try{
      var S = (typeof ST==='function') ? ST() : null;
      if(!S) return false;
      if(S.over) return false;                    /* 전투 종료 */
      if(S.winner) return false;                  /* 승자 확정 */
      var bt=document.getElementById('screen-battle');
      if(!bt || bt.classList.contains('hidden') || bt.offsetParent===null) return false;
      var ti=document.getElementById('screen-title');
      if(ti && !ti.classList.contains('hidden') && ti.offsetParent!==null) return false;
      var ovs=document.querySelectorAll('.overlay');
      for(var i=0;i<ovs.length;i++){
        var o=ovs[i];
        if(o.classList.contains('hidden')) continue;
        var r=o.getBoundingClientRect();
        if(r.height>0 && getComputedStyle(o).display!=='none') return false;   /* 결과/모달 위에서는 숨김 */
      }
      return true;
    }catch(e){ return false; }
  }

  var announced=0;
  function announce(){
    try{
      if(!battleLive()){ hideChip(); announced=0; return; }   /* v837: 전투 중이 아니면 즉시 숨김 */
      var S=ST();
      if(!S || !S.boss || S.boss.dead){ hideChip(); return; }
      var be=bossElem(); if(!be) return;
      chip(be);
      if(!announced){
        announced=1;
        if(typeof banner==='function'){
          var wk=weakOf(be);
          banner(wk ? ((ELEM_ICO[wk]||'')+' 약점 '+(ELEM_KO[wk]||'')+' — 이 속성 공격이 1.5배')
                    : ('약점 없음 — 보스 '+((ELEM_ICO[be]||'')+(ELEM_KO[be]||''))), 1800);
        }
      }
    }catch(e){}
  }
  setInterval(function(){ try{ if(WEAK_CD>0) WEAK_CD-=0.5; announce(); }catch(e){} }, 500);

  window.__raAffDiag = function(){
    var be=bossElem();
    var S=ST();
    return { wrapped: !!(window.dealDamage && window.dealDamage.__aff),
      bossElem: be, bossElemKo: be?(ELEM_KO[be]||''):null,
      weakElem: weakOf(be), weakElemKo: weakOf(be)?(ELEM_KO[weakOf(be)]||''):null,
      weakIco: weakOf(be)?(ELEM_ICO[weakOf(be)]||''):null, chipText: chipText(be),
      bossAlive: !!(S && S.boss && !S.boss.dead),
      chipShown: !!(document.getElementById('ra-aff-chip') && document.getElementById('ra-aff-chip').style.display!=='none'),
      chipRect: (function(){ var c=document.getElementById('ra-aff-chip'); if(!c) return null;
        var r=c.getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)}; })(),
      table: M };
  };
})();
