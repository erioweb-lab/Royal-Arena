/* =====================================================================
   v795: 지휘관 프로필 — 아트 그래픽 개편 + 프로필 전환 연동 수복
   ─ 문제(사용자 보고) — 프로필을 바꿔도 ① 지도 해금(ra_map_clear_d*)과
     ② 보유 카드 활성화가 따라오지 않았다.
     원인 — 진행 키 분리는 g36(profApply)·g21(mp)에 있는데,
       · g21이 g2의 profApply를 감싼 뒤 g36이 profApply를 통째로 재정의 → g21의 mp 복원·지도 재그리기가 사라짐
       · g36의 KEYS에 지도 사다리 키(ra_map_clear_d0/d1/d2)·카드 획득(ra_cards_v1)이 없음
       · 전환 후 지도·도감·덱 편집기를 다시 그리는 호출이 없음
   ─ 조치 — 이 모듈이 마지막에 로드되어 ① 진행 키 집합 XK를 버킷(x)에 저장·복원
     ② 전환 후 UI 재그리기 + 확정 반영(리로드) ③ 프로필 화면을 아트 패널로 재구성한다.
   ===================================================================== */
(function(){
  'use strict';
  if(window.__RA_PROFILE_ART) return; window.__RA_PROFILE_ART = 1;

  /* 프로필마다 분리되어야 하는 '나머지' 진행 키 — g36/g21이 다루지 않는 것들 */
  var XK = ['ra_map_clear_d0','ra_map_clear_d1','ra_map_clear_d2','ra_map_clear_v1','ra_map_seen_v1','ra_map_v1',
            'ra_cards_v1','ra_collection_v1','ra_cardxp_v1','ra_deck_slot1','ra_deck_slot2','ra_deck_active',
            'ra_relic_v1','ra_relic_view','ra_relic_inrun_v1','ra_diff_v1','ra_diff_clear_v1','ra_sp_cleared_v1',
            'ra_slot_stats_v1','ra_slot_used_v1','ra_hist30_v1','ra_stats_diff_v1','ra_skills_applied_v1',
            'ra_losses_v1','ra_streak_v1','ra_streak_best_v1','ra_daily_v1','ra_daily_v2',
            'ra_xp_gain_v1','ra_lvup_v1','ra_sp_gain_v1'];

  function grabX(){ var o={}; for(var i=0;i<XK.length;i++){ try{ var v=localStorage.getItem(XK[i]); if(v!==null) o[XK[i]]=v; }catch(e){} } return o; }
  function putX(o){ o=o||{}; for(var i=0;i<XK.length;i++){ var k=XK[i]; try{ if(Object.prototype.hasOwnProperty.call(o,k)) localStorage.setItem(k,o[k]); else localStorage.removeItem(k); }catch(e){} } }
  function pkey(n){ return 'ra_prof_'+encodeURIComponent(n); }
  function bucket(n){ try{ return JSON.parse(localStorage.getItem(pkey(n))||'null'); }catch(e){ return null; } }
  function db(){ try{ return JSON.parse(localStorage.getItem('ra_profiles_v1')||'null')||{list:['지휘관'],active:'지휘관'}; }catch(e){ return {list:['지휘관'],active:'지휘관'}; } }
  function actName(){ try{ if(typeof profActive==='function') return profActive(); }catch(e){} return db().active; }

  /* ── 1) 스냅샷/적용에 XK 포함 (마지막 로드 → g36/g21 위를 덮는다) ── */
  var _snap = window.profSnapshot;
  window.profSnapshot = function(){
    var s={}; try{ s = _snap ? (_snap()||{}) : {}; }catch(e){ s={}; }
    s.x = grabX();
    return s;
  };
  var _apply = window.profApply;
  window.profApply = function(n){
    try{ if(_apply) _apply(n); }catch(e){}
    var b = bucket(n);
    var src = (b && b.x && typeof b.x==='object') ? b.x : ((b && b.k && typeof b.k==='object') ? b.k : {});   /* v795c: x 우선, 구버전 k 폴백 */
    putX(src);                          /* 버킷에 없으면 빈 값 = 새 진행 */
    repaint();
    putX(src);                          /* v795b: 재그리기(__raSanitizeDecks 등)가 되돌린 값을 최종 고정 */
  };
  var _new = window.profNew;
  window.profNew = function(n){
    var ok=false; try{ ok = _new ? _new(n) : false; }catch(e){ ok=false; }
    if(ok){
      putX({});
      var nm=String(n||'').trim().slice(0,12), b=bucket(nm)||{};
      b.x = {}; try{ localStorage.setItem(pkey(nm), JSON.stringify(b)); }catch(e){}
      repaint();
    }
    return ok;
  };
  var _del = window.profDelete;
  window.profDelete = function(n){
    var ok=false; try{ ok = _del ? _del(n) : false; }catch(e){}
    return ok;
  };

  /* ── 2) 기존 프로필 버킷 마이그레이션 — 활성 프로필의 현재 진행을 x로 승격 ── */
  function migrate(){
    try{
      var a=actName(), b=bucket(a);
      if(!b) return;
      if(!b.x || typeof b.x!=='object'){ b.x=grabX(); localStorage.setItem(pkey(a), JSON.stringify(b)); }
    }catch(e){}
  }

  /* ── 3) 전환 후 재그리기 ── */
  function repaint(){
    try{ chipArt(); }catch(e){}
    ['syncTrophyChip','syncGradeVisual','applyRelics','__raSanitizeDecks','__deckPick'].forEach(function(f){
      try{ if(typeof window[f]==='function') window[f](); }catch(e){}
    });
    try{ document.dispatchEvent(new CustomEvent('ra:profile-changed')); }catch(e){}
  }

  /* ── 4) 프로필 통계: 활성은 라이브 값, 나머지는 버킷 값 ── */
  function ownedCount(raw){
    try{ var c=JSON.parse(raw||'null'); return (c&&c.owned&&c.owned.length)?c.owned.length:0; }catch(e){ return 0; }
  }
  function clearsOf(x){
    var n=0, ks=['ra_map_clear_d0','ra_map_clear_d1','ra_map_clear_d2','ra_map_clear_v1'];
    for(var i=0;i<ks.length;i++){
      var v=(x&&x[ks[i]])||null;
      if(v && v!=='0' && v!=='[]' && v!=='{"m":[]}' && v!=='{}') n++;
    }
    return n;
  }
  function statsOf(n, live){
    var b = live ? {} : (bucket(n)||{});
    var tro=0, wins=0, sp=0, x={};
    if(live){
      try{ tro=parseInt(localStorage.getItem('ra_trophies_v1')||'0',10)||0;
           wins=parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0;
           var spj=JSON.parse(localStorage.getItem('ra_sp_v1')||'{"sp":0}'); sp=(spj&&spj.sp)||0; }catch(e){}
      x=grabX(); x.ra_collection_v1 = localStorage.getItem('ra_collection_v1')||x.ra_collection_v1;
    }else{
      tro=parseInt(b.tro||0,10)||0; wins=parseInt(b.wins||0,10)||0;
      sp=(b.sp&&b.sp.sp)||0; x=b.x||{};
    }
    var gn='—';
    try{ if(typeof gradeOf==='function'&&typeof GRADES!=='undefined'){ var gi=gradeOf(tro); if(GRADES[gi]) gn=GRADES[gi][0]; } }catch(e){}
    return {tro:tro, wins:wins, sp:sp, grade:gn, clears:clearsOf(x), own:ownedCount(x.ra_collection_v1), hasX:!!(b.x)};
  }

  /* ── 5) 아트 스타일 ── */
  /* 게임 아트 규칙 — 다른 팝업(hof/skill/relic)과 동일한 문법:
     패널 = 남색 그라데이션 + ra_*_panel 텍스처, 테두리 = 금색 2px + 골드 글로우,
     제목 = Black Han Sans 금색, 버튼 = 금색 문양(주요)/남색(보조), 타일 = 금테 남색 카드. */
  var CSS = ''
  + 'html body #overlay-profile{background:rgba(4,8,18,.86) !important;backdrop-filter:blur(4px) !important;align-items:center !important;justify-content:center !important;padding:10px !important}'
  + '@media (max-height:660px){html body #overlay-profile .pa-hero{height:70px !important;min-height:70px !important}}';

  /* 화면 골격은 인라인 important로 확정 — index.html의 2-id !important 규칙을 이긴다 */
  function imp(el, o){ if(!el) return; for(var k in o){ try{ el.style.setProperty(k, o[k], 'important'); }catch(e){} } }
  var F_TITLE = "'Black Han Sans','Jua','Noto Sans KR',sans-serif";
  var F_BODY  = "'Jua','Noto Sans KR',sans-serif";
  var GOLD = '#f7c531', GOLD_TXT = '#ffd76a', INK = '#dfe8ff';
  function styleAll(){
    var p = panel(); if(!p) return;
    imp(p, {'width':'100%','max-width':'392px','height':'auto','max-height':'calc(100svh - 20px)','box-sizing':'border-box',
      'overflow-y':'auto','overflow-x':'hidden','display':'flex','flex-direction':'column','align-items':'stretch','gap':'7px',
      'padding':'10px 10px 11px','border':'2px solid #c89b3c','border-radius':'18px','font-family':F_BODY,
      'background-image':'linear-gradient(180deg,rgba(8,12,26,.74),rgba(8,12,26,.88)),url("assets/ra_prof_panel.webp")',
      'background-size':'auto,cover','background-position':'center,center','background-repeat':'no-repeat,no-repeat',
      'box-shadow':'0 0 0 2px rgba(247,197,49,.22),0 0 26px rgba(247,197,49,.14),0 22px 60px rgba(0,0,0,.72)'});

    /* 헤더 */
    var head=p.querySelector('.pa-head');
    imp(head, {'display':'flex','align-items':'center','gap':'8px','flex':'0 0 auto','width':'100%','min-width':'0'});
    imp(head&&head.querySelector('.pa-crest'), {'width':'40px','height':'40px','flex':'0 0 40px','box-sizing':'border-box','padding':'3px',
      'border':'1px solid rgba(247,197,49,.7)','border-radius':'10px','object-fit':'contain',
      'background-image':'radial-gradient(circle at 50% 34%,rgba(255,224,138,.34),rgba(11,19,34,.95))',
      'box-shadow':'0 0 12px rgba(247,197,49,.35),inset 0 0 10px rgba(0,0,0,.5)'});
    imp(head&&head.querySelector('.pa-htxt'), {'display':'flex','flex-direction':'column','min-width':'0','flex':'1 1 auto'});
    imp(head&&head.querySelector('.pa-title'), {'font-family':F_TITLE,'font-size':'20px','line-height':'1.15','letter-spacing':'1.2px',
      'color':GOLD,'font-weight':'400','text-shadow':'0 2px 10px rgba(0,0,0,.65),0 0 14px rgba(247,197,49,.35)','margin':'0'});
    imp(head&&head.querySelector('.pa-sub'), {'font-size':'9.5px','line-height':'1.3','color':'#a9bce6','font-family':F_BODY,
      'white-space':'normal','overflow':'visible','height':'auto','max-height':'none'});

    /* 히어로 아트 배너 — 현재 아레나 아트를 그대로 사용(게임 화면과 매칭) */
    var hero=p.querySelector('.pa-hero');
    imp(hero, {'position':'relative','display':'block','width':'100%','flex':'0 0 auto','height':'98px','min-height':'98px',
      'box-sizing':'border-box','border-radius':'14px','overflow':'hidden','border':'1px solid rgba(200,155,60,.65)',
      'background-color':'#0b1322','box-shadow':'inset 0 0 26px rgba(0,0,0,.7),inset 0 0 0 1px rgba(247,197,49,.28)'});
    imp(p.querySelector('.pa-heroArt'), {'position':'absolute','left':'0','top':'0','width':'100%','height':'100%',
      'object-fit':'cover','object-position':'center 42%','display':'block','z-index':'0','opacity':'1'});
    imp(p.querySelector('.pa-heroShade'), {'position':'absolute','left':'0','top':'0','right':'0','bottom':'0','z-index':'1',
      'background-image':'linear-gradient(90deg,rgba(6,10,20,.92),rgba(6,10,20,.55) 52%,rgba(6,10,20,.10))','pointer-events':'none'});
    var hin=p.querySelector('.pa-heroIn');
    imp(hin, {'position':'absolute','left':'0','top':'0','right':'0','bottom':'0','z-index':'2','display':'flex',
      'flex-direction':'column','justify-content':'center','gap':'2px','padding':'8px 11px','box-sizing':'border-box'});
    imp(p.querySelector('.pa-hname'), {'font-family':F_TITLE,'font-size':'21px','line-height':'1.1','letter-spacing':'.6px',
      'color':'#fff4d2','text-shadow':'0 2px 6px rgba(0,0,0,.95)','white-space':'nowrap','overflow':'hidden','text-overflow':'ellipsis'});
    imp(p.querySelector('.pa-hgrade'), {'font-size':'10.5px','line-height':'1.25','color':GOLD_TXT,'font-family':F_BODY,
      'text-shadow':'0 1px 3px rgba(0,0,0,.9)','white-space':'nowrap','overflow':'hidden','text-overflow':'ellipsis'});
    var hst=p.querySelector('.pa-hstat');
    imp(hst, {'display':'flex','gap':'9px','flex-wrap':'wrap','font-size':'10.5px','line-height':'1.25','color':INK,'font-family':F_BODY,
      'text-shadow':'0 1px 3px rgba(0,0,0,.9)'});
    Array.prototype.forEach.call(hst?hst.querySelectorAll('b'):[], function(b){ imp(b,{'color':GOLD_TXT,'font-weight':'700'}); });

    /* 스탯 타일 2×3 — 폭 균등·간격 6px */
    imp(p.querySelector('.pa-tiles'), {'display':'grid','grid-template-columns':'repeat(3,minmax(0,1fr))','gap':'6px',
      'width':'100%','flex':'0 0 auto'});
    Array.prototype.forEach.call(p.querySelectorAll('.pa-tile'), function(t){
      /* v799: 상태창 타일에 그래픽 아트(문양 텍스처 + 금테 + 광택) — 버튼과 동일한 비스트레치 기법 */
      imp(t, {'position':'relative','display':'flex','flex-direction':'column','align-items':'center','justify-content':'center','gap':'1px',
        'height':'46px','min-height':'46px','width':'100%','min-width':'0','box-sizing':'border-box','padding':'0 2px',
        'border':'1px solid rgba(214,170,86,.72)','border-radius':'10px',
        'background-color':'transparent',
        'background-image':'linear-gradient(180deg,rgba(16,26,46,.26),rgba(8,13,24,.44)),radial-gradient(130% 150% at 50% -35%,rgba(255,236,170,.34),rgba(255,236,170,0) 62%),url("assets/ra_btn_plaque.webp")',
        'background-size':'auto,auto,auto 100%','background-position':'center,center,center','background-repeat':'no-repeat,no-repeat,repeat-x',
        'box-shadow':'inset 0 1px 0 rgba(255,236,170,.38),inset 0 -2px 4px rgba(0,0,0,.45),0 2px 0 rgba(0,0,0,.4)'});
      imp(t.querySelector('.i'), {'position':'absolute','left':'4px','top':'3px','font-size':'10px','line-height':'1','opacity':'.9','pointer-events':'none'});
      imp(t.querySelector('.k'), {'font-size':'8.5px','line-height':'1.1','letter-spacing':'0','color':'#c8d6f0','white-space':'nowrap',
        'text-shadow':'0 1px 2px rgba(0,0,0,.9)'});
      imp(t.querySelector('.v'), {'font-family':F_BODY,'font-size':'16px','line-height':'1.15','font-weight':'700','color':'#ffe6a6',
        'text-shadow':'0 0 8px rgba(247,197,49,.35)','white-space':'nowrap'});
    });

    /* 구역 제목 */
    Array.prototype.forEach.call(p.querySelectorAll('.pa-sec'), function(sec){
      imp(sec, {'display':'flex','justify-content':'space-between','align-items':'baseline','gap':'6px','width':'100%','flex':'0 0 auto',
        'font-size':'11.5px','line-height':'1.2','color':INK,'font-family':F_BODY,'margin-top':'2px'});
      imp(sec.querySelector('small'), {'font-size':'9px','color':'#a9bce6','text-align':'right'});
    });

    /* 지휘관 목록 */
    var list=p.querySelector('#pa-list');
    imp(list, {'display':'flex','flex-direction':'column','gap':'6px','width':'100%','flex':'0 0 auto','max-height':'150px','overflow-y':'auto'});
    Array.prototype.forEach.call(p.querySelectorAll('.pa-row'), function(r){
      var on = r.className.indexOf('sel')>=0;
      imp(r, {'display':'flex','align-items':'center','gap':'7px','width':'100%','box-sizing':'border-box','padding':'6px 8px',
        'min-height':'44px','border':'1px solid '+(on?'#f7c531':'rgba(120,140,180,.45)'),'border-radius':'11px',
        'background-image':on?'linear-gradient(90deg,rgba(52,42,16,.96),rgba(20,29,48,.96))':'linear-gradient(90deg,rgba(22,36,62,.96),rgba(12,21,38,.94))',
        'box-shadow': on?'0 0 12px rgba(247,197,49,.42),inset 0 0 16px rgba(247,197,49,.10)':'inset 0 1px 0 rgba(255,255,255,.06)',
        'cursor':'pointer'});
      imp(r.querySelector('.pa-av'), {'width':'26px','height':'26px','flex':'0 0 26px','display':'flex','align-items':'center','justify-content':'center',
        'font-size':'13px','border':'1px solid rgba(247,197,49,.55)','border-radius':'8px',
        'background-image':'radial-gradient(circle at 50% 32%,rgba(255,224,138,.4),rgba(10,18,34,.95))'});
      imp(r.querySelector('.pa-rinfo'), {'display':'flex','flex-direction':'column','gap':'1px','min-width':'0','flex':'1 1 auto'});
      imp(r.querySelector('.pa-rname'), {'font-family':F_BODY,'font-size':'12.5px','line-height':'1.15','color':'#fff4d2',
        'white-space':'nowrap','overflow':'hidden','text-overflow':'ellipsis'});
      imp(r.querySelector('.pa-rmeta'), {'font-size':'9px','line-height':'1.25','color':'#a9bce6','white-space':'nowrap','overflow':'hidden','text-overflow':'ellipsis'});
      imp(r.querySelector('.pa-tag'), {'flex':'0 0 auto','height':'auto','min-height':'0','padding':'2px 6px','border':'1px solid rgba(247,197,49,.75)',
        'border-radius':'8px','font-size':'9px','line-height':'1.2','font-weight':'800','color':'#2b1c05',
        'background-image':'linear-gradient(180deg,#ffe27a,#f0b429)','white-space':'nowrap'});
      imp(r.querySelector('.pa-del'), {'flex':'0 0 auto','width':'24px','height':'24px','min-height':'0','padding':'0',
        'border':'1px solid rgba(224,92,110,.6)','border-radius':'8px','font-size':'11px','line-height':'1',
        'background-image':'none','background-color':'rgba(40,14,20,.85)','color':'#ff9d9d'});
    });

    /* 적용 / 새 지휘관 */
    imp(p.querySelector('.pa-applyRow'), {'display':'grid','grid-template-columns':'1.4fr 1fr','gap':'7px','width':'100%','flex':'0 0 auto'});
    imp(p.querySelector('#pa-apply'), {'width':'100%','box-sizing':'border-box','height':'42px','min-height':'42px','padding':'0 6px',
      'border':'1.5px solid #8a5d13','border-radius':'12px','font-family':F_TITLE,'font-size':'16px','letter-spacing':'.8px','font-weight':'400',
      'color':'#2b1c05','background-image':'linear-gradient(180deg,#ffe27a,#f7c531 52%,#c8922a)',
      'box-shadow':'inset 0 1px 0 rgba(255,255,255,.65),0 3px 0 #7a5210,0 8px 16px rgba(0,0,0,.45)','text-shadow':'none','overflow':'hidden'});
    imp(p.querySelector('#pa-new'), {'width':'100%','box-sizing':'border-box','height':'42px','min-height':'42px','padding':'0 4px',
      'border':'1px solid #c89b3c','border-radius':'12px','font-family':F_BODY,'font-size':'12px','color':'#ffe9b8',
      'background-image':'linear-gradient(180deg,#2f3a58,#1b2338)','overflow':'hidden'});

    /* 입력 행·하단 */
    Array.prototype.forEach.call(p.querySelectorAll('.pa-row2'), function(r2){
      imp(r2, {'display':'grid','grid-template-columns':'1fr auto','gap':'6px','width':'100%','flex':'0 0 auto'});
      imp(r2.querySelector('input'), {'width':'100%','min-width':'0','box-sizing':'border-box','height':'34px','padding':'0 9px',
        'border':'1px solid #3d4c73','border-radius':'9px','background-color':'#0B0E1B','color':INK,'font-family':F_BODY,'font-size':'12px'});
      imp(r2.querySelector('button'), {'height':'34px','min-height':'34px','padding':'0 10px','border':'1px solid #c89b3c','border-radius':'9px',
        'font-family':F_BODY,'font-size':'11.5px','color':'#ffe9b8','background-image':'linear-gradient(180deg,#2f3a58,#1b2338)'});
    });
    var foot=p.querySelector('.pa-foot');
    imp(foot, {'display':'grid','grid-template-columns':'repeat(3,minmax(0,1fr))','gap':'6px','width':'100%','flex':'0 0 auto'});
    Array.prototype.forEach.call(foot?foot.querySelectorAll('button'):[], function(b){
      imp(b, {'width':'100%','box-sizing':'border-box','height':'34px','min-height':'34px','padding':'0 4px','border':'1.5px solid #c89b3c',
        'border-radius':'10px','font-family':F_BODY,'font-size':'11.5px','line-height':'1.1','color':'#ffe9b8',
        'background-image':'linear-gradient(180deg,#2f3a58,#1b2338)','white-space':'nowrap','overflow':'hidden','text-overflow':'ellipsis'});
    });
    imp(p.querySelector('#pa-close'), {'grid-column':'1 / -1','width':'100%','box-sizing':'border-box','height':'38px','min-height':'38px',
      'border':'1.5px solid #c89b3c','border-radius':'12px','font-family':F_BODY,'font-size':'13.5px','color':'#ffe9b8',
      'background-image':'linear-gradient(180deg,#33405f,#1b2338)'});
    try{ artButtons(p); }catch(e){}
  }

  /* ── 5c) 버튼 그래픽 아트 스킨(v797) ─────────────────────────────
     게임의 다른 팝업과 같은 문법: 주요=금색 문양(ra_btn_gold), 보조=청동 문양(ra_btn_plaque),
     소형/유틸=남색(ra_btn_navy), 파괴=남색+적색 틴트. 텍스처는 100% 100%로 늘려 크기 무관. */
  var ART_GOLD='assets/ra_btn_gold.webp', ART_PLAQUE='assets/ra_btn_plaque.webp',
      ART_NAVY='assets/ra_btn_navy.webp', ART_SMALL='assets/ra_btn_small.webp';
  function skin(b, opt){
    if(!b) return;
    var o = opt||{};
    var tint = o.tint || 'linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,0))';
    imp(b, {
      'background-color':'transparent',
      'background-image': tint+', url("'+o.art+'")',
      'background-size':'auto,100% 100%',        /* v856: 판 전체를 버튼 한 장으로 채운다 — auto 100% + repeat-x 는 512x170 판이 42px 높이에서 126px 폭 타일이 되어 좌우 왕관 문양이 잘리고 반복(적용 4메달리온·닫기 3프레임)되던 원인 */
      'background-position':'center,center',
      'background-repeat':'no-repeat,no-repeat',
      'border': o.border || '1.5px solid #c89b3c',
      'border-radius': o.radius || '12px',
      'color': o.color || '#ffe9b8',
      'font-family': o.font || F_BODY,
      'font-size': o.size || '12px',
      'font-weight': o.weight || '700',
      'line-height': '1.05',
      'letter-spacing': o.ls || '.2px',
      'text-shadow': o.shadow || '0 1px 2px rgba(0,0,0,.85)',
      'box-shadow': o.box || 'inset 0 1px 0 rgba(255,236,170,.32),0 3px 0 rgba(0,0,0,.45),0 6px 12px rgba(0,0,0,.35)',
      'overflow':'hidden'
    });
  }
  function artButtons(p){
    if(!p) return;
    /* 주요 CTA — 금색 문양 + 검은 금속 글자 */
    skin(p.querySelector('#pa-apply'), {art:ART_GOLD, color:'#2b1c05', font:F_TITLE, size:'17px', weight:'400', ls:'1px',
      border:'1.5px solid #8a5d13', radius:'12px', shadow:'0 1px 0 rgba(255,255,255,.6),0 1px 2px rgba(90,55,0,.9)',
      box:'inset 0 2px 0 rgba(255,246,200,.85),inset 0 -3px 6px rgba(80,48,0,.45),0 4px 0 #6b4a08,0 8px 16px rgba(0,0,0,.5)'});
    /* 보조 대표 — 청동 문양 */
    skin(p.querySelector('#pa-new'), {art:ART_PLAQUE, color:'#ffeec2', size:'12.5px',
      box:'inset 0 2px 0 rgba(255,236,170,.45),inset 0 -2px 4px rgba(40,26,4,.5),0 4px 0 #1b2338,0 7px 14px rgba(0,0,0,.4)'});
    /* 입력 행 확인 — 남색 문양 */
    skin(p.querySelector('#pa-newok'), {art:ART_NAVY, size:'11.5px', radius:'10px', border:'1.5px solid #c89b3c'});
    skin(p.querySelector('#pa-renameok'), {art:ART_NAVY, size:'11.5px', radius:'10px', border:'1.5px solid #c89b3c'});
    /* 파괴 계열 — 남색 + 적색 틴트 */
    var redTint='linear-gradient(180deg,rgba(140,26,34,.42),rgba(90,12,18,.55))';
    skin(p.querySelector('#pa-reset'), {art:ART_NAVY, tint:redTint, color:'#ffc9c9', size:'11px', border:'1.5px solid #b3434f',
      box:'inset 0 1px 0 rgba(255,180,180,.28),0 3px 0 #2a0d12,0 6px 12px rgba(0,0,0,.4)'});
    skin(p.querySelector('#pa-del'), {art:ART_NAVY, tint:redTint, color:'#ffc9c9', size:'11px', border:'1.5px solid #b3434f',
      box:'inset 0 1px 0 rgba(255,180,180,.28),0 3px 0 #2a0d12,0 6px 12px rgba(0,0,0,.4)'});
    /* 복원·닫기 — 남색 문양 */
    skin(p.querySelector('#pa-undo'), {art:ART_NAVY, size:'11px'});
    skin(p.querySelector('#pa-close'), {art:ART_PLAQUE, size:'13.5px', radius:'12px', color:'#fff4d2'});
    /* 목록 내 소형 삭제(X) — 소형 문양 + 적색 틴트 */
    Array.prototype.forEach.call(p.querySelectorAll('.pa-del'), function(b){
      skin(b, {art:ART_SMALL, tint:'linear-gradient(180deg,rgba(150,30,40,.5),rgba(80,10,16,.62))', color:'#ffd0d0',
        size:'11px', radius:'8px', border:'1px solid #b3434f',
        box:'inset 0 1px 0 rgba(255,190,190,.3),0 2px 0 #2a0d12', shadow:'0 1px 2px rgba(0,0,0,.9)'});
    });
    /* 활성/눌림 — 시트 규칙(의사클래스는 인라인 불가) */
    if(!document.getElementById('ui-v797-pa')){
      var st=document.createElement('style'); st.id='ui-v797-pa';
      st.textContent = 'html body #overlay-profile .pa-panel button{transition:filter .1s,transform .06s,box-shadow .1s !important}'
        + 'html body #overlay-profile .pa-panel button:hover{filter:brightness(1.13) saturate(1.04) !important}'
        + 'html body #overlay-profile .pa-panel button:active{transform:translateY(2px) !important;filter:brightness(1.05) !important}'
        + 'html body #overlay-profile .pa-panel #pa-apply[disabled]{filter:grayscale(.45) brightness(.72) !important;box-shadow:none !important}'
        + 'html body #overlay-profile .pa-panel button:focus-visible{outline:2px solid #ffd76a !important;outline-offset:1px !important}';
      (document.body||document.head).appendChild(st);
    }
  }

  /* ── 5d) 트로피 상태창(타이틀 #ra-prof-chip) 그래픽 아트(v798) ────────
     지정 아트 없이 매 tick마다 textContent가 통째로 재기록되므로(내부 노드 소실),
     칩 자체에 문양 텍스처를 입히고 등급별 금색 그라데이션·광택을 덧씌운다.
     tick(900ms)이 textContent를 다시 써도 칩 백그라운드는 유지된다. */
  var CHIP='__raChipArt';
  function chipArt(){ if(1) return false;   /* v799: 타이틀 상태창 아트 원복(사용자 지시) — 프로필 내부 상태창으로 이동 */
    var c=document.getElementById('ra-prof-chip'); if(!c) return false;
    var tro=0; try{ tro=(typeof loadTrophies==='function')?loadTrophies():(parseInt(localStorage.getItem('ra_trophies_v1')||'0',10)||0); }catch(e){}
    var tier = tro>=4000?2:(tro>=1500?1:0);   /* 0 청동 / 1 은 / 2 금 */
    if(c.dataset && c.dataset.raChip===String(tier)+tro) return true;   /* 값 변화 없으면 스킵 */
    var tint = tier===2 ? 'linear-gradient(180deg,rgba(96,66,8,.55),rgba(46,30,4,.72))'
             : tier===1 ? 'linear-gradient(180deg,rgba(58,66,86,.55),rgba(24,32,50,.75))'
             : 'linear-gradient(180deg,rgba(58,40,18,.5),rgba(26,18,8,.7))';
    var rim = tier===2 ? '#ffd75e' : (tier===1 ? '#cfd8ea' : '#d79a4e');
    imp(c, {
      'display':'flex','align-items':'center','justify-content':'center','gap':'7px','box-sizing':'border-box',
      'padding':'0 12px','height':'40px','min-height':'40px','width':'100%','max-width':'540px','margin':'8px auto 2px',
      'border':'1.5px solid '+rim,'border-radius':'12px','overflow':'hidden','cursor':'pointer',
      'font-family':F_BODY,'font-size':'12.5px','font-weight':'700','letter-spacing':'.2px','white-space':'nowrap',
      'text-overflow':'ellipsis','color':tier===2?'#fff3c9':'#ffe9b0',
      'text-shadow':'0 1px 2px rgba(0,0,0,.92),0 0 10px rgba(247,197,49,.28)',
      'background-color':'transparent',
      'background-image': tint+', radial-gradient(120% 180% at 50% -40%,rgba(255,232,160,.30),rgba(255,232,160,0) 62%), url("assets/ra_btn_camp_new.webp")',
      'background-size':'auto,auto,auto 100%','background-position':'center,center,center','background-repeat':'no-repeat,no-repeat,repeat-x',
      'box-shadow':'inset 0 1px 0 rgba(255,236,170,.42),inset 0 -2px 5px rgba(0,0,0,.55),0 3px 0 rgba(0,0,0,.45),0 6px 12px rgba(0,0,0,.35),0 0 14px rgba(247,197,49,'+(tier===2?'.34':'.16')+')'
    });
    if(c.dataset){ c.dataset.raChip=String(tier)+tro; }
    if(!document.getElementById('ui-v798-chip')){
      var st=document.createElement('style'); st.id='ui-v798-chip';
      st.textContent='html body #app #ra-prof-chip:active{transform:translateY(1px) !important;filter:brightness(1.08) !important}'
        + 'html body #app #ra-prof-chip:hover{filter:brightness(1.1) saturate(1.05) !important}'
        + '@media (max-height:700px){html body #app #ra-prof-chip{height:34px !important;min-height:34px !important;font-size:11.5px !important;margin:4px auto 2px !important}}@media (max-width:340px){html body #app #ra-prof-chip{font-size:10.5px !important;padding:0 6px !important}}';
      (document.body||document.head).appendChild(st);
    }
    return true;
  }

  /* 현재 아레나 아트 — 프로필 배너를 게임 화면과 매칭시킨다 */
  function mapArt(){
    var t=''; try{ t=localStorage.getItem('ra_theme_v1')||'classic'; }catch(e){}
    var ok=['classic','lava','ice','wasteland','abyss','sky','tomb','dusk','divine'];
    if(ok.indexOf(t)<0) t='classic';
    return 'assets/ra_map_'+t+'.webp';
  }

  var pending = null;

  function panel(){ return document.querySelector('#overlay-profile > .pa-panel'); }

  function shell(){
    var ov = document.getElementById('overlay-profile');
    if(!ov){ ov=document.createElement('div'); ov.id='overlay-profile'; ov.className='overlay hidden'; document.body.appendChild(ov); }
    if(!document.getElementById('ui-v795-pa')){
      var st=document.createElement('style'); st.id='ui-v795-pa'; st.textContent=CSS; (document.body||document.head).appendChild(st);   /* v795b: body 끝 = index.html 규칙보다 뒤 */
    }
    if(!panel()){
      ov.innerHTML='<div class="pa-panel">'
        + '<div class="pa-head"><img class="pa-crest" src="assets/ra_ic_crown.webp" alt=""><div class="pa-htxt">'
          + '<div class="pa-title">지휘관 프로필</div><div class="pa-sub">지휘관마다 지도 해금 · 보유 카드 · 기록이 분리됩니다</div></div></div>'
        + '<div class="pa-hero"><img class="pa-heroArt" src="'+mapArt()+'" alt=""><div class="pa-heroShade"></div><div class="pa-heroIn"><div class="pa-hname" id="pa-hname">—</div><div class="pa-hsub" id="pa-hgrade">—</div>'
          + '<div class="pa-hstat" id="pa-hstat"></div></div></div>'
        + '<div class="pa-tiles" id="pa-tiles"></div>'
        + '<div class="pa-sec"><span>지휘관 선택</span><small>선택 후 <b>적용</b>을 누르면 진행도가 전환됩니다</small></div>'
        + '<div class="pa-list" id="pa-list"></div>'
        + '<div class="pa-applyRow"><button id="pa-apply" type="button">적용</button><button id="pa-new" class="pa-new" type="button">＋ 새 지휘관</button></div>'
        + '<div class="pa-row2" id="pa-newrow" style="display:none"><input id="pa-newname" maxlength="12" placeholder="새 지휘관 이름"><button id="pa-newok" type="button">생성</button></div>'
        + '<div class="pa-row2"><input id="pa-rename" maxlength="12" placeholder="새 이름"><button id="pa-renameok" type="button">이름 변경</button></div>'
        + '<div class="pa-foot"><button id="pa-reset" type="button">진행도 리셋</button><button id="pa-undo" type="button">복원</button><button id="pa-del" type="button">선택 삭제</button>'
          + '<button id="pa-close" type="button">닫기</button></div>'
        + '</div>';
    }
    var p=panel();
    if(p && !p.__paBound){ p.__paBound=1; bind(p); }
    return ov;
  }

  var TILE_ICO={'트로피':'🏆','승리':'⚔️','보유 카드':'🃏','해금 지도':'🗺️','스킬 포인트':'✦','지휘관':'👑'};
  function tile(k,v){ return '<div class="pa-tile"><span class="i">'+(TILE_ICO[k]||'◆')+'</span><span class="k">'+k+'</span><span class="v">'+v+'</span></div>'; }

  function render(){
    var d=db(), act=d.active, st=statsOf(act,true);
    var hn=document.getElementById('pa-hname'); if(hn) hn.textContent=act;
    var hg=document.getElementById('pa-hgrade'); if(hg) hg.textContent=((st.grade&&st.grade!=='—')? st.grade+' · ':'')+'🏆 '+st.tro+' 트로피 · ⚔ '+st.wins+'승';
    var hs=document.getElementById('pa-hstat');
    if(hs) hs.innerHTML='<span>승리 <b>'+st.wins+'</b></span><span>SP <b>'+st.sp+'</b></span><span>해금 지도 <b>'+st.clears+'</b></span><span>보유 카드 <b>'+st.own+'</b></span>';
    var tl=document.getElementById('pa-tiles');
    if(tl) tl.innerHTML = tile('트로피',st.tro)+tile('승리',st.wins)+tile('보유 카드',st.own)+tile('해금 지도',st.clears)+tile('스킬 포인트',st.sp)+tile('지휘관',d.list.length);
    var box=document.getElementById('pa-list');
    if(box){
      box.innerHTML='';
      d.list.forEach(function(n){
        var live=(n===act), s=statsOf(n,live);
        var row=document.createElement('div');
        row.className='pa-row'+(n===(pending||act)?' sel':'');
        row.setAttribute('data-pa-slot',n);
        row.innerHTML='<div class="pa-av">'+(n===act?'👑':'🛡️')+'</div>'
          + '<div class="pa-rinfo"><div class="pa-rname">'+n+'</div>'
          + '<div class="pa-rmeta">🏆 '+s.tro+' · 🗺 '+s.clears+' · 🃏 '+s.own+' · ⚔ '+s.wins+'승</div></div>'
          + (n===act? '<span class="pa-tag">사용 중</span>' : '<button class="pa-del" data-pa-del="'+n+'" type="button">✕</button>');
        row.addEventListener('click', function(ev){
          if(ev.target && ev.target.getAttribute && ev.target.getAttribute('data-pa-del')!==null) return;
          pending=n; render();
        });
        box.appendChild(row);
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-pa-del]'), function(b){
        b.addEventListener('click', function(ev){
          ev.stopPropagation();
          var n=b.getAttribute('data-pa-del');
          if(!window.confirm('지휘관 \''+n+'\'를 삭제할까요?')) return;
          try{ window.profDelete(n); }catch(e){}
          if(pending===n) pending=null;
          render();
        });
      });
    }
    var ap=document.getElementById('pa-apply');
    if(ap){
      ap.disabled = (!pending || pending===act);
      ap.textContent = (!pending || pending===act) ? '적용' : ('적용 · '+pending);
    }
    try{ styleAll(); }catch(e){}
    try{ requestAnimationFrame(styleAll); }catch(e){}
  }

  function applyNow(){
    var d=db(), act=d.active, to=pending;
    if(!to || to===act){ try{ if(typeof toast==='function') toast('이미 적용 중인 지휘관이에요'); }catch(e){} return; }
    var ok=false; try{ ok = (typeof window.profSwitch==='function') ? window.profSwitch(to) : false; }catch(e){ ok=false; }
    if(!ok){ try{ if(typeof toast==='function') toast('전환 실패 — 다시 시도해 주세요'); }catch(e){} return; }
    repaint();
    try{ if(typeof toast==='function') toast('프로필 적용 — 지도·보유 카드 동기화 중'); }catch(e){}
    var ov=document.getElementById('overlay-profile'); if(ov) ov.classList.add('hidden');
    /* 확정 반영: 메모리 캐시(맵 잠금·도감·덱)를 전부 새로 그린다. localStorage는 이미 전환됨. */
    setTimeout(function(){ try{ location.reload(); }catch(e){} }, 260);
  }

  function bind(p){
    var ap=p.querySelector('#pa-apply'); if(ap) ap.addEventListener('click', applyNow);
    var nw=p.querySelector('#pa-new'); if(nw) nw.addEventListener('click', function(){ var r=p.querySelector('#pa-newrow'); if(!r) return; r.style.display = (r.style.display==='none'?'grid':'none'); var i=p.querySelector('#pa-newname'); if(i) try{ i.focus(); }catch(e){} });
    var nk=p.querySelector('#pa-newok'); if(nk) nk.addEventListener('click', function(){
      var i=p.querySelector('#pa-newname'), v=i?i.value:'';
      var ok=false; try{ ok=window.profNew(v); }catch(e){}
      if(ok){ if(i) i.value=''; pending=null; render(); try{ if(typeof toast==='function') toast('새 지휘관을 만들었어요 — 적용을 누르면 전환됩니다'); }catch(e){} }
      else { try{ if(typeof toast==='function') toast('이름을 확인해 주세요(중복·공백 금지)'); }catch(e){} }
    });
    var rk=p.querySelector('#pa-renameok'); if(rk) rk.addEventListener('click', function(){
      var i=p.querySelector('#pa-rename'), v=i?i.value:'';
      var ok=false; try{ ok=window.profRename(v); }catch(e){}
      if(ok){ if(i) i.value=''; pending=null; render(); try{ if(typeof toast==='function') toast('이름을 변경했어요'); }catch(e){} }
      else { try{ if(typeof toast==='function') toast('이름을 확인해 주세요(중복·공백 금지)'); }catch(e){} }
    });
    var rs=p.querySelector('#pa-reset'); if(rs) rs.addEventListener('click', function(){
      if(!window.confirm('진행도를 초기화할까요? 직전 상태는 복원 버튼으로 되돌릴 수 있어요.')) return;
      try{ if(typeof resetProgression==='function') resetProgression(); }catch(e){}
      render(); try{ location.reload(); }catch(e){}
    });
    var ud=p.querySelector('#pa-undo'); if(ud) ud.addEventListener('click', function(){
      var ok=false; try{ ok=(typeof undoProgression==='function')?undoProgression():false; }catch(e){}
      if(ok){ try{ if(typeof toast==='function') toast('직전 진행도를 복원했어요'); }catch(e){} location.reload(); }
    });
    var dl=p.querySelector('#pa-del'); if(dl) dl.addEventListener('click', function(){
      var n=pending; var d=db();
      if(!n || n===d.active){ try{ if(typeof toast==='function') toast('사용 중인 지휘관은 삭제할 수 없어요'); }catch(e){} return; }
      if(!window.confirm('지휘관 \''+n+'\'를 삭제할까요?')) return;
      try{ window.profDelete(n); }catch(e){}
      pending=null; render();
    });
    var cl=p.querySelector('#pa-close'); if(cl) cl.addEventListener('click', function(){ var ov=document.getElementById('overlay-profile'); if(ov) ov.classList.add('hidden'); });
    var ov=document.getElementById('overlay-profile');
    if(ov) ov.addEventListener('click', function(ev){ if(ev.target===ov) ov.classList.add('hidden'); });
  }

  function open(){
    migrate();
    try{ if(typeof profSync==='function') profSync(); }catch(e){}   /* 현재 진행을 활성 버킷에 저장 */
    pending=null;
    var ov=shell(); render(); ov.classList.remove('hidden');
    try{ if(typeof sfx==='function') sfx('tap'); }catch(e){}
  }
  window.__raProfileOpen = open;

  /* 프로필 버튼은 g2가 만든 것 — 캡처 단계에서 가로채 새 아트 화면을 연다 */
  document.addEventListener('click', function(e){
    var t=e.target;
    var b=(t&&t.closest)?t.closest('#btn-profile, #ra-prof-chip, [data-open-profile]'):null;
    if(!b) return;
    e.preventDefault(); e.stopPropagation();
    open();
  }, true);

  /* 부팅 후 마이그레이션 2회(다른 초기화가 값을 덮어쓴 뒤 확정) */
  try{ setTimeout(function(){ try{ migrate(); }catch(e){} }, 1600); }catch(e){}
  try{ setTimeout(function(){ try{ migrate(); }catch(e){} }, 3200); }catch(e){}

  /* v799: 칩 정합 루프 폐기 — 전체화면 원복. 남아 있던 인라인 스킨도 제거한다. */
  try{
    var _c=document.getElementById('ra-prof-chip');
    if(_c && _c.style){ ['background-image','background-size','background-repeat','background-color','border','border-radius','box-shadow','color','text-shadow','padding','font-family','font-size','font-weight','letter-spacing','height','min-height','margin','display','align-items','justify-content','gap','overflow','cursor','box-sizing','max-width'].forEach(function(k){ try{ _c.style.removeProperty(k); }catch(e){} }); }
    if(_c && _c.dataset){ try{ delete _c.dataset.raChip; }catch(e){} }
    var _st=document.getElementById('ui-v798-chip'); if(_st) _st.remove();
  }catch(e){}

  window.__raChipArtDiag = function(){
    var c=document.getElementById('ra-prof-chip'); if(!c) return {miss:true};
    var s=getComputedStyle(c); var r=c.getBoundingClientRect();
    return {txt:(c.textContent||'').trim(), rect:[r.left,r.top,r.width,r.height].map(Math.round),
      art:/url\(/.test(s.backgroundImage), size:s.backgroundSize, rep:s.backgroundRepeat,
      border:s.borderTopColor, h:Math.round(r.height), overflow:c.scrollWidth>c.clientWidth+2, tier:c.dataset?c.dataset.raChip:'-'};
  };

  window.__raProfArtDiag = function(){
    var a=actName(), b=bucket(a)||{};
    return {active:a, hasX:!!(b.x&&typeof b.x==='object'), xKeys:(b.x?Object.keys(b.x):[]), liveX:Object.keys(grabX()),
            clears:clearsOf(grabX()), own:ownedCount(localStorage.getItem('ra_collection_v1'))};
  };
})();
