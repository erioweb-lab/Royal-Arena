/* =====================================================================
   v808: 카드 정보 표기 통일 — 공격속성(원소) · 공격력 · 체력 · 등급
   ─ 지시: "덱선택화면에서 각 카드마다 공격속성을 기재 / 게임화면 하단카드는
     5장 → 4장 / 카드의 공격력·체력·공격속성·등급을 동일하게 표현"
   ─ 원칙 — 표기 형식은 한 곳(strip())에서만 만들고, 덱 편성 화면과 전투
     손패가 같은 함수를 쓴다(두 화면의 표기가 갈라지지 않게).
   ─ 원소 판정은 v806 원소 상성 모듈(g43)의 __raAffElemOf 를 그대로 재사용
     → 표기와 실제 피해 배율이 항상 일치한다.
   ─ 등급은 카드 데이터에 grade/tier/rarity 가 있을 때만 표기한다.
     데이터가 없으면 추정 라벨을 만들지 않는다(허위 표기 금지).
   ===================================================================== */
(function(){
  'use strict';
  if(window.__RA_CARDINFO) return; window.__RA_CARDINFO = 1;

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
  var GR = [['legend','전설','#ffb347'], ['epic','영웅','#c77dff'],
            ['rare','희귀','#5cc8ff'],   ['common','일반','#9fb0cc']];

  function cards(){ try{ return (typeof CARDS!=='undefined'&&CARDS)||window.CARDS||{}; }catch(e){ return window.CARDS||{}; } }

  function elemOf(k){
    try{ if(window.__raAffElemOf){ var e=window.__raAffElemOf({key:k}); if(e && EL[e]) return e; } }catch(e){}
    return 'physical';
  }
  function gradeOf(c){
    var g = c && (c.grade || c.tier || c.rarity);
    if(!g) return null;
    var s = String(g).toLowerCase();
    for(var i=0;i<GR.length;i++){ if(GR[i][0]===s || GR[i][1]===g) return GR[i]; }
    return null;
  }
  /* 61px 손패 카드에서 4자리 체력(1240)이 넘치므로 1k 단위로 축약 — 값 자체는 동일 정보 */
  function shortNum(n){
    n = Number(n)||0;
    if(n >= 10000) return Math.round(n/1000)+'k';
    if(n >= 1000)  return (Math.round(n/100)/10)+'k';
    return String(n);
  }
  function dmgOf(c){
    if(c.dmg && c.hs) return {v:Math.round(c.dmg/c.hs), suffix:''};   /* 연사 → DPS 환산 */
    if(c.dmg) return {v:c.dmg, suffix:''};
    if(c.heal) return {v:c.heal, suffix:'힐'};
    return null;
  }

  /* ── 공용 표기 생성기 ── */
  function strip(k){
    var c = cards()[k] || {};
    var e = EL[elemOf(k)];
    var g = gradeOf(c);
    var d = dmgOf(c);
    var hp = c.hp ? c.hp : null;
    return {
      key:k, name:c.name||k, cost:c.cost||'',
      elem:e, grade:g, dmg:d, hp:hp,
      statText:(d ? ('\u2694'+shortNum(d.v)+(d.suffix?' '+d.suffix:'')) : '') + (d && hp ? ' ' : '') + (hp ? ('\u2764'+shortNum(hp)) : '')
    };
  }
  window.__raCardInfo = function(k){ return strip(k); };

  /* ── DOM 주입 ── */
  function chipEl(s, where){
    var sp = document.createElement('span');
    sp.className = 'ra-el' + (where==='deck' ? ' in-deck' : ' in-hand');
    sp.textContent = s.elem.ico + ' ' + s.elem.ko;
    sp.style.setProperty('color', s.elem.col, 'important');
    sp.style.setProperty('border-color', s.elem.col, 'important');
    return sp;
  }
  function statEl(s, where){
    var sp = document.createElement('span');
    sp.className = 'ra-st2' + (where==='deck' ? ' in-deck' : ' in-hand');
    sp.textContent = s.statText;
    return sp;
  }
  function gradeEl(s){
    var sp = document.createElement('span');
    sp.className = 'ra-gr';
    sp.textContent = s.grade[1];
    sp.style.setProperty('border-color', s.grade[2], 'important');
    sp.style.setProperty('color', s.grade[2], 'important');
    return sp;
  }

  /* 손패 카드 폭(61px)이 좁아 '⚔73 ❤1240' 같은 값이 넘칠 수 있다 → 넘칠 때만 글자를 단계 축소 */
  function fitStat(el){
    if(!el) return;
    var size = 9, guard = 0;
    el.style.setProperty('font-size', size+'px','important');
    while(el.scrollWidth > el.clientWidth + 1 && size > 6.4 && guard++ < 14){
      size -= 0.25; el.style.setProperty('font-size', size.toFixed(2)+'px','important');
    }
  }

  function decorate(card, k, where){
    if(!card || !k) return;
    if(card.dataset.raInfo === k + '|' + where) return;   /* 이미 같은 값으로 표기됨 */
    var s = strip(k);
    var old = card.querySelectorAll('.ra-el,.ra-st2,.ra-gr');
    for(var i=0;i<old.length;i++){ old[i].remove(); }
    card.appendChild(chipEl(s, where));
    if(s.grade) card.appendChild(gradeEl(s));
    if(where === 'hand' && s.statText){
      var sn = statEl(s, where);
      card.appendChild(sn);
      var fitIt = function(){ fitStat(sn); };
      try{ requestAnimationFrame(fitIt); setTimeout(fitIt, 60); }catch(e){ fitIt(); }
    }
    card.dataset.raInfo = k + '|' + where;
  }

  function keyFromCard(card, where){
    if(!card) return null;
    var k = card.dataset ? (card.dataset.rm || card.dataset.add || card.dataset.card || card.dataset.key) : null;
    if(k) return k;
    /* 속성 없는 카드(전투 손패) — 이름으로 역추적 */
    var nm = card.querySelector('.nm');
    if(nm){
      var t = (nm.textContent||'').trim();
      var C = cards();
      for(var kk in C){ if(C[kk] && C[kk].name === t) return kk; }
    }
    return null;
  }

  function run(){
    /* 1) 덱 편성 화면 카드 */
    var deckCards = document.querySelectorAll('#deck-edit .card');
    for(var i=0;i<deckCards.length;i++){
      var cd = deckCards[i];
      var k = keyFromCard(cd, 'deck');
      if(k) decorate(cd, k, 'deck');
    }
    /* 2) 전투 손패 카드 */
    var handCards = document.querySelectorAll('#hand-row .card');
    for(var j=0;j<handCards.length;j++){
      var hc = handCards[j];
      /* #next-slot 안의 미니 프리뷰(31×39)는 손패 카드가 아니다 — 칩이 과밀해지므로 제외 */
      if(hc.closest && hc.closest('#next-slot')) continue;
      if(hc.getBoundingClientRect().width < 45) continue;
      var k2 = keyFromCard(hc, 'hand');
      if(k2) decorate(hc, k2, 'hand');
    }
  }

  /* ── 스타일 ── */
  function style(){
    if(document.getElementById('ui-v808-card')) return;
    var st = document.createElement('style'); st.id = 'ui-v808-card';
    st.textContent =
      '.ra-el{position:absolute;z-index:6;pointer-events:none;font-family:Jua,"Noto Sans KR",sans-serif;'
      + 'font-weight:700;line-height:1;border-radius:5px;letter-spacing:-.2px;'
      + 'background:rgba(6,10,20,.88);border:1px solid currentColor;text-shadow:0 1px 2px rgba(0,0,0,.9)}'
      + '.ra-gr{position:absolute;z-index:6;pointer-events:none;font-family:Jua,sans-serif;font-weight:700;'
      + 'line-height:1;border-radius:5px;background:rgba(6,10,20,.88);border:1px solid currentColor;'
      + 'text-shadow:0 1px 2px rgba(0,0,0,.9)}'
      /* 덱 편성: 카드 80px(아트/이름 11px/스탯 12px) → 아트 하단 우측에 원소, 좌측에 등급 */
      + '#deck-edit .card .ra-el.in-deck{right:2px;bottom:25px;font-size:7px;padding:1px 3px}'
      + '#deck-edit .card .ra-gr{left:2px;bottom:25px;font-size:7px;padding:1px 3px}'
      /* 전투 손패: 덱 편성 카드와 동일한 3행 구조(아트 / 이름 / 스탯)로 통일 — 시인성 동일화 */
      + 'html body #screen-battle #hand-row .card{height:92px !important;min-height:92px !important;max-height:92px !important;'
      + 'flex:0 0 61px !important;display:grid !important;grid-template-rows:minmax(0,1fr) 13px 17px !important;row-gap:0 !important;'
      + 'align-items:stretch !important;justify-items:stretch !important;overflow:hidden !important;padding:0 !important}'
      + 'html body #screen-battle #hand-row .card .emoji{grid-row:1 !important;min-height:0 !important;max-height:none !important;'
      + 'overflow:hidden !important;position:relative !important;display:block !important}'
      + 'html body #screen-battle #hand-row .card .emoji img{width:100% !important;height:100% !important;object-fit:cover !important;display:block !important}'
      + 'html body #screen-battle #hand-row .card .nm{grid-row:2 !important;font-size:9.5px !important;height:13px !important;line-height:13px !important;'
      + 'text-align:center !important;margin:0 !important;padding:0 1px !important;z-index:5 !important;'
      + 'background:linear-gradient(180deg,rgba(11,19,34,0),rgba(11,19,34,.94) 22%) !important}'
      + 'html body #screen-battle #hand-row .card .ra-st2{grid-row:3 !important;position:static !important;'
      + 'font-family:Jua,"Noto Sans KR",sans-serif;font-weight:700;font-size:9px;line-height:17px;'
      + 'height:17px;color:#9ff0b6;text-align:center;white-space:nowrap;overflow:hidden;'
      + 'background:#0b1322;z-index:5;display:flex;align-items:center;justify-content:center;letter-spacing:-.3px}'
      + 'html body #screen-battle #hand-row .card .ra-el.in-hand{right:2px;top:2px;font-size:7px;padding:1px 3px}'
      + 'html body #screen-battle #hand-row .card .ra-gr{left:2px;top:23px;font-size:6.5px;padding:1px 3px}'
      + '@media (max-height:660px){html body #screen-battle #hand-row .card{height:84px !important;min-height:84px !important;max-height:84px !important}'
      + 'html body #screen-battle #hand-row .card .ra-st2{height:16px;line-height:16px}}';
    /* index.html 의 손패 규칙은 <body> 내부 <style>(ui-v788) 이라 head 주입분보다 문서 순서가 뒤다.
       → body 끝에 붙이고, 선택자에 #screen-battle 을 더해 특이도로도 앞선다. */
    (document.body || document.head).appendChild(st);
  }

  style();
  run();
  try{ setTimeout(run, 300); }catch(e){}
  try{ setTimeout(run, 1200); }catch(e){}
  try{ setTimeout(run, 2600); }catch(e){}
  try{
    if(window.MutationObserver){
      var q=0, mo=new MutationObserver(function(){ if(q) return; q=1; setTimeout(function(){ q=0; try{ run(); }catch(e){} }, 90); });
      mo.observe(document.body, {childList:true, subtree:true});
    }
  }catch(e){}

  window.__raCardInfoDiag = function(){
    var out=[];
    var hc = document.querySelectorAll('#hand-row .card');
    for(var i=0;i<hc.length;i++){
      var el=hc[i], nm=el.querySelector('.nm'), ecl=el.querySelector('.ra-el'), scl=el.querySelector('.ra-st2');
      out.push({i:i, name:nm?(nm.textContent||'').trim():null, elem:ecl?ecl.textContent.trim():null,
        stat:scl?scl.textContent.trim():null, visible: el.getBoundingClientRect().height>0});
    }
    var dc = document.querySelectorAll('#deck-edit .card');
    var d0 = dc[0];
    return { handCount:hc.length, hand:out,
      deckCount:dc.length,
      deckSample: d0 ? {name:(d0.querySelector('.nm')||{}).textContent||null,
        elem:(d0.querySelector('.ra-el')||{}).textContent||null,
        grade:(d0.querySelector('.ra-gr')||{}).textContent||null} : null };
  };
})();
