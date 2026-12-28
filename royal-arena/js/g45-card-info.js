/* =====================================================================
   v814: 카드 정보부 재설계 — 레퍼런스 배치(등급 좌 / 속성 우 / 이름 / 공격력|체력)
   ─ 지시: "등급, 공격속성, 이름, 공격력, 체력이 잘 나타나도록" + "등급과 속성의
     글자크기는 동일하게"
   ─ 카드 구조(위→아래)
       ① 아트
       ② 배지 행 : [등급] ────── [속성]   (같은 글자크기, 양 끝 정렬)
       ③ 이름
       ④ 스탯 행 : 공격력 | 체력          (가운데 얇은 구분선)
   ─ 배지·스탯을 카드 안쪽 **흐름(grid row)** 에 넣는다. absolute 로 아트 위에
     띄우면 좁은 카드에서 서로 밀고 들어가 글자가 압착된다(v810~813 반복 원인).
   ─ 원소 판정은 g43 elemOf 가 이 파일의 정정표(FIX)를 최우선으로 본다
     → 화면 표기와 실제 상성 피해가 항상 같은 값.
   ===================================================================== */
(function(){
  'use strict';
  if(window.__RA_CARDINFO){ window.__RA_CARDINFO_V = 814; }
  window.__RA_CARDINFO = 1;

  var EL = {
    fire:      {ko:'화염', ico:'\uD83D\uDD25', col:'#ff9d3c'},
    ice:       {ko:'냉기', ico:'\u2744',      col:'#8fe8ff'},
    thunder:   {ko:'번개', ico:'\u26A1',      col:'#ffe066'},
    earth:     {ko:'대지', ico:'\u26F0',      col:'#d8b779'},
    poison:    {ko:'맹독', ico:'\u2620',      col:'#a5e85c'},
    holy:      {ko:'신성', ico:'\u2726',      col:'#ffe9a8'},
    shadow:    {ko:'망령', ico:'\uD83D\uDC80', col:'#9be07a'},
    time:      {ko:'시간', ico:'\u23F3',      col:'#c9a6ff'},
    physical:  {ko:'물리', ico:'\u2694',      col:'#cfd8ea'}
  };
  /* 등급 라벨은 게임 기존 표기(노멀/레어/유니크 — g1a:137)와 동일하게 */
  var GR = [['unique','유니크','#ffb347'], ['legend','유니크','#ffb347'], ['epic','레어','#c77dff'],
            ['rare','레어','#5cc8ff'],     ['normal','노멀','#9fb0cc'],   ['common','노멀','#9fb0cc']];

  /* ── 원소 정정표 (v810) ─────────────────────────────────────────────
     근거 = 아트·이름·설명. 원소표에 키가 없어 '물리'로 떨어지던 카드와
     정체성과 어긋난 지정을 바로잡는다. g43 elemOf 가 이 표를 최우선으로 본다. */
  var FIX = {
    blizzard:'ice', healwind:'holy', cleric:'holy', tover:'time',
    golemm:'fire', phoenix:'fire', nseed:'shadow', slassin:'shadow', batqueen:'shadow', shade:'shadow', curse:'shadow',
    mtamer:'thunder', campfire:'fire', buzzer:'fire',
    giant:'earth', boar:'physical', prince:'physical',
    musketeer:'physical', sniper:'physical', xbow:'physical',
    minions:'shadow', lordknight:'physical'
  };
  try{ window.__raElemFix = FIX; }catch(e){}
  try{ if(typeof ELEM_OF!=='undefined' && ELEM_OF) for(var __fk in FIX){ ELEM_OF[__fk]=FIX[__fk]; } }catch(e){}

  function cards(){ try{ return (typeof CARDS!=='undefined'&&CARDS)||window.CARDS||{}; }catch(e){ return window.CARDS||{}; } }

  function elemOf(k){
    try{
      if(FIX[k]){ var f=FIX[k]; if(EL[f]) return f; }
      if(window.__raAffElemOf){ var e=window.__raAffElemOf({key:k}); if(e && EL[e]) return e; }
    }catch(e){}
    return 'physical';
  }
  function gradeOf(c, k){
    var g = c && (c.grade || c.tier || c.rarity);
    if(!g){ try{ if(k && typeof __GRADE!=='undefined' && __GRADE && __GRADE[k]) g = __GRADE[k]; }catch(e){} }
    if(!g) return null;
    var s = String(g).toLowerCase();
    for(var i=0;i<GR.length;i++){ if(GR[i][0]===s || GR[i][1]===g) return GR[i]; }
    return null;
  }
  /* 61~70px 카드에서 4자리 수치가 넘치므로 1k 축약 — 값 자체는 동일 정보 */
  function shortNum(n){
    n = Number(n)||0;
    if(n >= 10000) return Math.round(n/1000)+'k';
    if(n >= 1000)  return (Math.round(n/100)/10)+'k';
    return String(n);
  }
  function dmgOf(c){
    if(c.dmg && c.hs) return {v:Math.round(c.dmg/c.hs), suffix:''};
    if(c.dmg) return {v:c.dmg, suffix:''};
    if(c.heal) return {v:c.heal, suffix:'힐'};
    return null;
  }

  /* ── 공용 표기 생성기 — 덱·손패가 같은 값을 쓴다 ── */
  function strip(k){
    var c = cards()[k] || {};
    var e = EL[elemOf(k)];
    var g = gradeOf(c, k);
    var d = dmgOf(c);
    var hp = c.hp ? c.hp : null;
    return {
      key:k, name:c.name||k, cost:c.cost||'',
      elem:e, grade:g, dmg:d, hp:hp,
      atkText: d ? ('\u2694'+shortNum(d.v)+(d.suffix?' '+d.suffix:'')) : '',
      hpText:  hp ? ('\u2764'+shortNum(hp)) : ''
    };
  }
  window.__raCardInfo = function(k){ return strip(k); };

  /* ── 레이아웃: 카드를 4행 그리드로 고정(인라인 !important → 스타일시트 순서 무관) ── */
  /* v815(B안): 아트는 원본 100%(contain), 등급·속성은 아트 위 오버레이.
     배지가 차지하던 한 줄(13px)을 아트로 회수 → 아트 50 → 63px. */
  var SIZE = {
    deck:{h:92, name:13, stat:16, fs:7.5},
    hand:{h:112, name:14, stat:18, fs:8},   /* v854: 카드 확대 61×92 → 가변폭×112 */
    handShort:{h:98, name:13, stat:17, fs:7}   /* v854: 저높이 화면 98 */
  };
  function sizeOf(where){
    if(where === 'hand') return (window.innerHeight < 660) ? SIZE.handShort : SIZE.hand;
    return SIZE.deck;
  }
  function applyLayout(card, where){
    if(!card) return;
    var S = sizeOf(where);
    var artPx = Math.max(1, S.h - S.name - S.stat);     /* 92-13-16=63 / 84-13-16=55 */
    var st = card.style;
    st.setProperty('position', 'relative', 'important');
    st.setProperty('height', S.h+'px', 'important');
    st.setProperty('min-height', S.h+'px', 'important');
    st.setProperty('max-height', S.h+'px', 'important');
    st.setProperty('display', 'grid', 'important');
    st.setProperty('grid-template-columns', '100%', 'important');
    st.setProperty('grid-template-rows', artPx+'px '+S.name+'px '+S.stat+'px', 'important');
    st.setProperty('row-gap', '0', 'important');
    st.setProperty('padding', '0', 'important');
    st.setProperty('overflow', 'hidden', 'important');
    st.setProperty('align-items', 'stretch', 'important');
    st.setProperty('box-sizing', 'border-box', 'important');

    /* 아트 상자: 손패는 .emoji, 덱은 카드 직속 img */
    var em = card.querySelector('.emoji');
    var fg = em ? em.querySelector('img:not(.ra-bg)') : card.querySelector(':scope > img:not(.ra-bg)');
    var box = em || card;
    if(fg){
      fg.classList.add('ra-fg');
      fg.style.setProperty('width', '100%', 'important');
      fg.style.setProperty('height', '100%', 'important');
      fg.style.setProperty('object-fit', 'contain', 'important');   /* 원본 100% 노출 */
      fg.style.setProperty('object-position', '50% 50%', 'important');
      fg.style.setProperty('display', 'block', 'important');
      fg.style.setProperty('position', 'relative', 'important');
      fg.style.setProperty('z-index', '1', 'important');
      /* 블러 배경(레터박스 채움) — 아트 상자 안, fg 뒤 */
      try{
        var bg = box.querySelector('img.ra-bg');
        if(!bg){
          bg = document.createElement('img');
          bg.className = 'ra-bg';
          bg.setAttribute('aria-hidden', 'true');
          bg.src = fg.getAttribute('src') || '';
          box.insertBefore(bg, box.firstChild);
        }else if(bg.getAttribute('src') !== fg.getAttribute('src')){
          bg.src = fg.getAttribute('src') || '';
        }
        bg.style.setProperty('position', 'absolute', 'important');
        bg.style.setProperty('inset', '0', 'important');
        bg.style.setProperty('width', '100%', 'important');
        bg.style.setProperty('height', '100%', 'important');
        bg.style.setProperty('object-fit', 'cover', 'important');
        bg.style.setProperty('filter', 'blur(6px) brightness(.42) saturate(1.15)', 'important');
          bg.style.setProperty('z-index', '0', 'important');
        bg.style.setProperty('pointer-events', 'none', 'important');
      }catch(e){}
    }
    if(em){
      em.style.setProperty('grid-row', '1', 'important');
      em.style.setProperty('grid-column', '1 / -1', 'important');
      em.style.setProperty('height', artPx+'px', 'important');
      em.style.setProperty('min-height', '0', 'important');
      em.style.setProperty('max-height', artPx+'px', 'important');
      em.style.setProperty('overflow', 'hidden', 'important');
      em.style.setProperty('position', 'relative', 'important');
      em.style.setProperty('display', 'block', 'important');
      em.style.setProperty('width', '100%', 'important');
    }
    var nm = card.querySelector('.nm');
    if(nm){
      nm.style.setProperty('grid-row', '2', 'important');
      nm.style.setProperty('grid-column', '1 / -1', 'important');
      nm.style.setProperty('height', S.name+'px', 'important');
      nm.style.setProperty('line-height', S.name+'px', 'important');
      nm.style.setProperty('font-size', (S.fs+2)+'px', 'important');
      nm.style.setProperty('text-align', 'center', 'important');
      nm.style.setProperty('margin', '0', 'important');
      nm.style.setProperty('padding', '0 1px', 'important');
      nm.style.setProperty('white-space', 'nowrap', 'important');
      nm.style.setProperty('overflow', 'hidden', 'important');
      nm.style.setProperty('text-overflow', 'ellipsis', 'important');
      nm.style.setProperty('background', '#0b1322', 'important');
      nm.style.setProperty('z-index', '5', 'important');
      nm.style.setProperty('display', 'block', 'important');
      nm.style.setProperty('width', '100%', 'important');
      nm.style.setProperty('box-sizing', 'border-box', 'important');
      (function(){
        var base = S.fs + 2, sz = base, g = 0;
        nm.style.setProperty('font-size', sz + 'px', 'important');
        while(nm.scrollWidth > nm.clientWidth + 1 && sz > 6.6 && g++ < 12){
          sz -= 0.3; nm.style.setProperty('font-size', sz.toFixed(2) + 'px', 'important');
        }
      })();
    }
    /* 배지 행: 아트 위 오버레이(그리드 흐름에서 제외) — 코스트 배지를 피해 우상단 세로 스택 */
    var meta = card.querySelector('.ra-meta');
    if(meta){
      meta.style.setProperty('grid-row', 'auto', 'important');
      meta.style.setProperty('grid-column', 'auto', 'important');
      meta.style.setProperty('position', 'absolute', 'important');
      meta.style.setProperty('top', '2px', 'important');
      meta.style.setProperty('right', '2px', 'important');
      meta.style.setProperty('left', 'auto', 'important');
      meta.style.setProperty('width', 'auto', 'important');
      meta.style.setProperty('height', 'auto', 'important');
      meta.style.setProperty('flex-direction', 'column', 'important');
      meta.style.setProperty('align-items', 'flex-end', 'important');
      meta.style.setProperty('justify-content', 'flex-start', 'important');
      meta.style.setProperty('gap', '1px', 'important');
      meta.style.setProperty('z-index', '7', 'important');
    }
    var stat = card.querySelector('.ra-st2') || card.querySelector('.st');
    if(stat){
      stat.style.setProperty('grid-row', '3', 'important');
      stat.style.setProperty('grid-column', '1 / -1', 'important');
      stat.style.setProperty('height', S.stat+'px', 'important');
      stat.style.setProperty('line-height', S.stat+'px', 'important');
      stat.style.setProperty('width', '100%', 'important');
      stat.style.setProperty('background', '#0b1322', 'important');
      stat.style.setProperty('z-index', '6', 'important');
    }
  }

  /* ── DOM 주입 ── */
  function badgeRow(s, where, fs){
    /* 배지 행: 등급(좌) ─ 속성(우). 두 배지는 **같은 글자크기**를 인라인으로 강제. */
    var row = document.createElement('div');
    row.className = 'ra-meta in-' + where;
    if(s.grade){
      var gr = document.createElement('span');
      gr.className = 'ra-gr';
      gr.textContent = s.grade[1];
      gr.style.setProperty('color', s.grade[2], 'important');
      gr.style.setProperty('border-color', s.grade[2], 'important');
      gr.style.setProperty('font-size', fs+'px', 'important');
      row.appendChild(gr);
    }else{
      var ph = document.createElement('span');
      ph.className = 'ra-gr ra-gr-none';
      ph.textContent = '';
      ph.style.setProperty('font-size', fs+'px', 'important');
      row.appendChild(ph);            /* 등급 데이터가 없어도 속성을 우측에 붙이기 위한 자리 */
    }
    var el = document.createElement('span');
    el.className = 'ra-el';
    el.textContent = s.elem.ico + ' ' + s.elem.ko;
    el.style.setProperty('color', s.elem.col, 'important');
    el.style.setProperty('border-color', s.elem.col, 'important');
    el.style.setProperty('font-size', fs+'px', 'important');   /* 등급과 동일 크기 */
    row.appendChild(el);
    return row;
  }
  function statRow(s, where){
    var sp = document.createElement('span');
    sp.className = 'ra-st2 in-' + where;
    if(s.atkText && s.hpText){
      sp.classList.add('two');
      var a = document.createElement('i'); a.className = 'a'; a.textContent = s.atkText;
      var h = document.createElement('i'); h.className = 'h'; h.textContent = s.hpText;
      sp.appendChild(a); sp.appendChild(h);
    }else{
      sp.textContent = s.atkText || s.hpText || '';
    }
    return sp;
  }
  function keyFromCard(card){
    if(!card) return null;
    var k = card.dataset ? (card.dataset.rm || card.dataset.add || card.dataset.card || card.dataset.key) : null;
    if(k) return k;
    var nm = card.querySelector('.nm');
    if(nm){
      var t = (nm.textContent||'').trim(), C = cards();
      for(var kk in C){ if(C[kk] && C[kk].name === t) return kk; }
    }
    return null;
  }

  function decorate(card, k, where){
    if(!card || !k) return;
    var S = sizeOf(where);
    var s = strip(k);
    var sig = k + '|' + where + '|' + s.grade[0] + '|' + elemOf(k) + '|' + S.h + '|' + S.fs;
    if(card.dataset.raInfo === sig){ applyLayout(card, where); return; }

    var old = card.querySelectorAll('.ra-el,.ra-st2,.ra-gr,.ra-meta');
    for(var i=0;i<old.length;i++){ old[i].remove(); }

    var meta = badgeRow(s, where, S.fs);
    var nm = card.querySelector('.nm');
    if(nm && nm.parentNode === card) card.insertBefore(meta, nm);
    else card.appendChild(meta);

    if(s.atkText || s.hpText){
      var sr = statRow(s, where);
      card.appendChild(sr);
      var fit = function(){ fitStat(sr); };
      try{ requestAnimationFrame(fit); setTimeout(fit, 60); }catch(e){ fit(); }
    }
    applyLayout(card, where);
    card.dataset.raInfo = sig;
  }

  /* 스탯이 카드 폭을 넘칠 때만 글자를 단계 축소(잘림 방지) */
  function fitStat(el){
    if(!el) return;
    var base = parseFloat(getComputedStyle(el).fontSize) || 9;
    var size = Math.min(base, 9), guard = 0;
    el.style.setProperty('font-size', size+'px', 'important');
    while(el.scrollWidth > el.clientWidth + 1 && size > 6.4 && guard++ < 14){
      size -= 0.25; el.style.setProperty('font-size', size.toFixed(2)+'px', 'important');
    }
  }

  function run(){
    /* 1) 덱 편성 카드 */
    var deckCards = document.querySelectorAll('#deck-edit .card');
    for(var i=0;i<deckCards.length;i++){
      var cd = deckCards[i], k = keyFromCard(cd);
      if(k) decorate(cd, k, 'deck');
    }
    /* 2) 전투 손패 카드 — #next-slot 미니 프리뷰(31×39)는 손패가 아니다 */
    var handCards = document.querySelectorAll('#cards .card, #hand-row .card');
    for(var j=0;j<handCards.length;j++){
      var hc = handCards[j];
      if(hc.closest && hc.closest('#next-slot')) continue;
      if(hc.parentNode && hc.parentNode.id === 'next-mini') continue;
      if(hc.getBoundingClientRect().width < 45) continue;
      var k2 = keyFromCard(hc);
      if(k2) decorate(hc, k2, 'hand');
    }
    /* 3) 덱 화면에서는 버전칩이 하단 버튼과 겹친다 → 숨김 */
    try{
      var vc = document.getElementById('verchip'), de = document.getElementById('deck-edit');
      var deOn = false;
      try{ deOn = !!de && !!de.getClientRects().length && getComputedStyle(de).display !== 'none'; }catch(e0){}
      if(vc) vc.style.setProperty('display', deOn ? 'none' : '', 'important');
    }catch(e){}
  }

  /* ── 스타일 ── */
  function style(){
    if(document.getElementById('ui-v814-card')) return;
    var st = document.createElement('style'); st.id = 'ui-v814-card';
    st.textContent =
      /* 배지 행 — 흐름 안에서 좌우 양 끝 정렬. absolute 금지(겹침/압착 원인). */
      'html body .ra-meta{display:flex !important;align-items:center !important;justify-content:space-between !important;'
      + 'position:static !important;gap:2px !important;overflow:hidden !important;pointer-events:none !important;'
      + 'z-index:7 !important;width:100% !important;margin:0 !important;padding:0 2px !important;box-sizing:border-box !important}'
      + 'html body .ra-meta .ra-gr,html body .ra-meta .ra-el{position:static !important;'
      + 'left:auto !important;right:auto !important;top:auto !important;bottom:auto !important;'
      + 'flex:0 0 auto !important;min-width:0 !important;white-space:nowrap !important;overflow:visible !important;'
      + 'font-family:Jua,"Noto Sans KR",sans-serif !important;font-weight:700 !important;'
      + 'line-height:1 !important;letter-spacing:-.2px !important;padding:1px 3px !important;'
      + 'border-radius:999px !important;background:#070c16 !important;border:1px solid currentColor !important;'
      + 'box-shadow:0 1px 3px rgba(0,0,0,.85) !important;text-shadow:0 1px 2px #000 !important}'
      /* 스탯 행 — 공격력 | 구분선 | 체력 (좌우 대칭) */
      + 'html body .ra-st2,html body #deck-edit .card .st{display:flex !important;align-items:center !important;'
      + 'justify-content:center !important;position:static !important;width:100% !important;'
      + 'font-family:Jua,"Noto Sans KR",sans-serif !important;font-weight:700 !important;'
      + 'letter-spacing:-.3px !important;padding:0 !important;margin:0 !important;border:0 !important}'
      + 'html body .ra-st2.two,html body #deck-edit .card .st.two{justify-content:space-around !important}'
      + 'html body .ra-st2 .a,html body .ra-st2 .h,html body #deck-edit .card .st .a,html body #deck-edit .card .st .h{'
      + 'flex:1 1 0 !important;min-width:0 !important;text-align:center !important;font-style:normal !important;'
      + 'white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important}'
      + 'html body .ra-st2 .a,html body #deck-edit .card .st .a{color:#ffd9a0 !important}'
      + 'html body .ra-st2 .h,html body #deck-edit .card .st .h{color:#8fe6a8 !important;'
      + 'border-left:1px solid rgba(255,255,255,.22) !important}'
      + 'html body .ra-st2:not(.two),html body #deck-edit .card .st:not(.two){color:#ffd9a0 !important}'
      /* 기존 등급 배지(.grb)가 아트 좌하단에 남아 새 배지 행과 중복된다 → 카드에서는 숨김 */
      + 'html body #deck-edit .card .grb,html body #screen-battle #hand-row .card .grb{display:none !important}'
      /* ── 레이아웃을 CSS 로도 깔아둔다(카드 재생성 순간의 레이스 방지) ──
         v815: 아트 = contain(원본 100%) + 블러 배경, 배지는 아트 위 오버레이 */
      + 'html body #screen-battle #hand-row .card{position:relative !important;'
      + 'height:112px !important;min-height:112px !important;max-height:112px !important;display:grid !important;'
      + 'grid-template-columns:100% !important;grid-template-rows:80px 14px 18px !important;row-gap:0 !important;'
      + 'padding:0 !important;overflow:hidden !important;align-items:stretch !important}'
      + 'html body #screen-battle #hand-row .card > .emoji{grid-row:1 !important;grid-column:1/-1 !important;'
      + 'height:80px !important;position:relative !important;overflow:hidden !important;display:block !important}'
      + 'html body #screen-battle #hand-row .card > .ra-meta{grid-row:auto !important;position:absolute !important;'
      + 'top:2px !important;right:2px !important;left:auto !important;flex-direction:column !important;align-items:flex-end !important}'
      + 'html body #screen-battle #hand-row .card > .nm{grid-row:2 !important;grid-column:1/-1 !important}'
      + 'html body #screen-battle #hand-row .card > .ra-st2{grid-row:3 !important;grid-column:1/-1 !important;height:16px !important;line-height:16px !important}'
      + '@media (max-height:660px){'
      + 'html body #screen-battle #hand-row .card{height:98px !important;min-height:98px !important;max-height:98px !important;'
      + 'grid-template-rows:68px 13px 17px !important}'
      + 'html body #screen-battle #hand-row .card > .emoji{height:68px !important}}'
      /* 아트 이미지: 원본 100% 노출(contain) + 블러 배경이 여백을 채움 */
      + 'html body #hand-row .card .ra-fg,html body #deck-edit .card .ra-fg{object-fit:contain !important;'
      + 'width:100% !important;height:100% !important;position:relative !important;z-index:1 !important;display:block !important}'
      + 'html body #hand-row .card img.ra-bg,html body #deck-edit .card img.ra-bg{position:absolute !important;'
      + 'inset:0 !important;width:100% !important;height:100% !important;object-fit:cover !important;'
      + 'filter:blur(6px) brightness(.42) saturate(1.15) !important;'
      + 'z-index:0 !important;pointer-events:none !important;margin:0 !important}'
      /* 덱 카드 */
      + 'html body #deck-edit .card{position:relative !important;display:grid !important;grid-template-columns:100% !important;'
      + 'grid-template-rows:63px 13px 16px !important;row-gap:0 !important;overflow:hidden !important;'
      + 'height:92px !important;min-height:92px !important}'
      + 'html body #deck-edit .card > img{grid-row:1 !important;grid-column:1/-1 !important;position:relative !important;'
      + 'width:100% !important;height:100% !important;object-fit:contain !important;z-index:1 !important}'
      + 'html body #deck-edit .card > .ra-meta{grid-row:auto !important;position:absolute !important;'
      + 'top:2px !important;right:2px !important;left:auto !important;flex-direction:column !important;align-items:flex-end !important}'
      + 'html body #deck-edit .card > .nm{grid-row:2 !important;grid-column:1/-1 !important}'
      + 'html body #deck-edit .card > .st{grid-row:3 !important;grid-column:1/-1 !important;'
      + 'height:16px !important;line-height:16px !important;background:#0b1322 !important}'
      + 'html body .ra-st2:not(.two),html body #deck-edit .card .st:not(.two){color:#ffd9a0 !important}'
      /* 기존 등급 배지(.grb)가 아트 좌하단에 남아 새 배지 행과 중복된다 → 카드에서는 숨김 */
      + 'html body #deck-edit .card .grb,html body #screen-battle #hand-row .card .grb{display:none !important}'
      /* ── 레이아웃을 CSS 로도 깔아둔다 ──
         카드는 syncHand/덱 재렌더로 수시로 새로 만들어지고, 새 노드는 JS 가 붙기 전
         한 프레임 동안 옛 78px 레이아웃으로 그려져 스탯이 카드 밖으로 나갔다.
         CSS 규칙이면 생성 즉시 올바른 4행으로 배치된다(JS 인라인은 보강). */
      + 'html body #screen-battle #hand-row .card{height:112px !important;min-height:112px !important;max-height:112px !important;'
      + 'display:grid !important;grid-template-columns:100% !important;'
      + 'grid-template-rows:80px 14px 18px !important;row-gap:0 !important;padding:0 !important;'
      + 'overflow:hidden !important;align-items:stretch !important}'
      + 'html body #screen-battle #hand-row .card > .emoji{grid-row:1 !important;grid-column:1/-1 !important;min-height:0 !important;overflow:hidden !important}'
      + 'html body #screen-battle #hand-row .card > .ra-meta{grid-row:2 !important;grid-column:1/-1 !important}'
      + 'html body #screen-battle #hand-row .card > .nm{grid-row:2 !important;grid-column:1/-1 !important}'
      + 'html body #screen-battle #hand-row .card > .ra-st2{grid-row:3 !important;grid-column:1/-1 !important;'
      + 'height:18px !important;line-height:18px !important;background:#0b1322 !important;z-index:6 !important}'
      + '@media (max-height:660px){'
      + 'html body #screen-battle #hand-row .card{height:98px !important;min-height:98px !important;max-height:98px !important;'
      + 'grid-template-rows:68px 13px 17px !important}'
      + 'html body #screen-battle #hand-row .card > .ra-st2{height:17px !important;line-height:17px !important}}'
      + 'html body #deck-edit .card{display:grid !important;grid-template-columns:100% !important;'
      + 'grid-template-rows:51px 13px 12px 16px !important;row-gap:0 !important;overflow:hidden !important}'
      + 'html body #deck-edit .card > img,html body #deck-edit .card > .emoji{grid-row:1 !important;grid-column:1/-1 !important;'
      + 'min-height:0 !important;height:100% !important;object-fit:cover !important}'
      + 'html body #deck-edit .card > .ra-meta{grid-row:2 !important;grid-column:1/-1 !important}'
      + 'html body #deck-edit .card > .nm{grid-row:3 !important;grid-column:1/-1 !important}'
      + 'html body #deck-edit .card > .st{grid-row:4 !important;grid-column:1/-1 !important;'
      + 'height:16px !important;line-height:16px !important;background:#0b1322 !important}';
    (document.body || document.head).appendChild(st);
  }
  style();

  run();
  try{ setTimeout(run, 300); }catch(e){}
  try{ setTimeout(run, 1200); }catch(e){}
  try{ setTimeout(run, 2600); }catch(e){}
  try{
    if(window.MutationObserver){
      var q=0, mo=new MutationObserver(function(){ if(q) return; q=1;
        setTimeout(function(){ q=0; try{ run(); }catch(e){} }, 40); });
      mo.observe(document.body, {childList:true, subtree:true});
    }
  }catch(e){}
  try{ window.addEventListener('resize', function(){ try{ run(); }catch(e){} }); }catch(e){}

  window.__raCardInfoDiag = function(){
    var out=[];
    var hc = document.querySelectorAll('#cards .card');
    for(var i=0;i<hc.length;i++){
      var el=hc[i], gr=el.querySelector('.ra-gr'), ec=el.querySelector('.ra-el'), sc=el.querySelector('.ra-st2');
      out.push({i:i, name:(el.querySelector('.nm')||{}).textContent||null,
        grade:gr?gr.textContent.trim():null, elem:ec?ec.textContent.trim():null,
        grFs:gr?getComputedStyle(gr).fontSize:null, elFs:ec?getComputedStyle(ec).fontSize:null,
        stat:sc?sc.textContent.trim():null, h:Math.round(el.getBoundingClientRect().height)});
    }
    var dc = document.querySelectorAll('#deck-edit .card'), d0 = dc[0];
    return {ver:814, handCount:hc.length, hand:out, deckCount:dc.length,
      deckSample: d0 ? {name:(d0.querySelector('.nm')||{}).textContent||null,
        grade:(d0.querySelector('.ra-gr')||{}).textContent||null,
        elem:(d0.querySelector('.ra-el')||{}).textContent||null,
        grFs:(d0.querySelector('.ra-gr')?getComputedStyle(d0.querySelector('.ra-gr')).fontSize:null),
        elFs:(d0.querySelector('.ra-el')?getComputedStyle(d0.querySelector('.ra-el')).fontSize:null),
        h:Math.round(d0.getBoundingClientRect().height)} : null};
  };
})();
