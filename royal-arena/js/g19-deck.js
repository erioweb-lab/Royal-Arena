/* =====================================================================
   v719: 덱 단일 소유 모듈 (Deck Owner)
   배경 — 덱 관련 코드가 g1a(편집기)·g1c(랜덤버튼 주입)·g17(시너지 패널)·
          g18(그리드 강제)에 흩어져 서로 덮어쓰며 다음 결함을 만들었다.
   ① 저장 버그: loadDeckSlot()이 `const ok` 에 재할당 → TypeError → catch가
      기본 덱을 반환. 저장은 되지만 다시 읽으면 항상 기본 덱 = "저장 안 됨".
   ② 깜빡임: g18이 300ms마다 모든 .dk 그리드에 max-height:124px !important를
      걸어, 보유 카드 풀(수십 장)까지 잘렸다/풀렸다 반복.
   이 파일이 덱 상태·저장·로드·편집기를 단독으로 소유한다. 로드 순서는 맨 마지막.
   ===================================================================== */
(function(){
  if(window.__RA_DECK_OWNER) return;
  window.__RA_DECK_OWNER = 1;

  var SLOTS = ['ra_deck_slot1','ra_deck_slot2','ra_deck_slot3','ra_deck_slot4','ra_deck_slot5','ra_deck_slot6','ra_deck_slot7','ra_deck_slot8'];   /* v792: 슬롯 2→8 */
  var DEFAULTS = [
    ['knight','archers','giant','minions','musketeer','fireball','skarmy','cannon'],
    ['prince','wizard','sniper','valk','boar','bomber','babyd','cleric']
  ];
  var HAND_N = 5;
  var DECK_SIZE = 10;

  function cards(){ try{ return CARDS; }catch(e){ return window.CARDS||{}; } }
  function poolAll(){ return Object.keys(cards()); }
  /* v744: 소유(해금) 판정 — 잠금 카드가 덱에 들어가던 문제의 단일 기준 */
  function owned(k){
    try{ if(typeof __raOwned==='function') return !!__raOwned(k); }catch(e){}
    try{ if(typeof window.__raOwned==='function') return !!window.__raOwned(k); }catch(e){}
    return true;
  }
  function ownedPool(){ return poolAll().filter(owned); }
  function shuffleArr(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }

  /* ---- 저장소 (단일 구현) ---- */
  function slotIdx(){
    try{ return parseInt(localStorage.getItem('ra_deck_active')||'0',10)===1?1:0; }catch(e){ return 0; }
  }
  /* 저장된 덱을 항상 "유효한 10장"으로 돌려준다. 실패 시 기본 덱(8장 유지). */
  function load(n){
    n = (n===1)?1:0;
    var def = DEFAULTS[n].slice();
    try{
      var raw = localStorage.getItem(SLOTS[n]);
      if(!raw) return def;
      var arr = JSON.parse(raw);
      if(!Array.isArray(arr)) return def;
      var C = cards();
      var out = [];
      for(var i=0;i<arr.length;i++){
        var k = arr[i];
        if(!C[k]) continue;                 /* 존재하지 않는 카드 제거 */
        if(k==='fort') continue;            /* v706 삭제 카드 */
        if(out.indexOf(k)>=0) continue;     /* 중복 제거 */
        out.push(k);
      }
      if(out.length < 8) return def;        /* v414: 8장 미만이면 기본 덱 */
      if(out.length > DECK_SIZE) out = out.slice(0, DECK_SIZE);
      return out;                           /* v719: 8~10장 그대로 반환 (const 재할당 버그 제거) */
    }catch(e){ return def; }
  }
  function save(n, deckArr){
    n = (n===1)?1:0;
    var d = deckArr.slice(0, DECK_SIZE);
    try{ localStorage.setItem(SLOTS[n], JSON.stringify(d)); localStorage.setItem('ra_deck_active', String(n)); }catch(e){ return false; }
    try{
      var back = JSON.parse(localStorage.getItem(SLOTS[n])||'null');
      if(!Array.isArray(back) || back.length !== d.length) return false;
      for(var i=0;i<d.length;i++){ if(back[i] !== d[i]) return false; }
      return true;
    }catch(e){ return false; }
  }
  /* 10장 자동 패딩 — 부족분을 보유 풀에서 무작위로 채운다(사용자 요청: 10장 기본) */
  function pad10(deckArr){
    var d = deckArr.slice();
    var rest = ownedPool().filter(function(k){ return d.indexOf(k)<0; });   /* v744: 잠금 카드 제외 */
    shuffleArr(rest);
    while(d.length < DECK_SIZE && rest.length) d.push(rest.pop());
    return d.slice(0, DECK_SIZE);
  }

  /* 전역 노출 — 기존 코드(initDeck·__deckPick·g1c)가 이 함수들을 그대로 호출한다 */
  window.loadDeckSlot = load;
  window.activeSlot = slotIdx;
  window.getActiveDeck = function(){ return load(slotIdx()); };
  window.__raDeckLoad = load;
  window.__raDeckSave = save;
  window.__raDeckPad = pad10;
  window.__raDeckState = function(){
    return { slot: slotIdx(), stored: SLOTS.map(function(_,i){ return load(i); }), active: window.getActiveDeck() };
  };

  /* ---- 편집기 (단일 구현 · 타이머 없음 · 렌더는 사용자 조작 시에만) ---- */
  var CSS = ''
   + '#deck-edit{position:fixed;inset:0;width:100%;height:100vh;height:100dvh;max-height:100dvh;z-index:80;background:rgba(5,8,18,.965);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:6px 10px 0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;font-family:Jua,sans-serif;-webkit-tap-highlight-color:transparent}'
   + '#deck-edit *{box-sizing:border-box}'
   + '#dk-head{font-size:20px;color:#f7c531;line-height:1.25;margin-top:1px;white-space:nowrap}'
   + '#dk-fold{margin:3px 0 0;background:rgba(20,32,56,.9);border:1px solid #4a6fa5;color:#c3d2f2;border-radius:10px;padding:3px 13px;font-family:Jua,sans-serif;font-size:12px}'
   + '#dk-slots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%;max-width:360px;margin-top:5px}'
   + '#dk-slots button{height:34px;padding:2px 6px;border-radius:12px;border:2px solid #3d4c73;background:#101a30;color:#dfe8ff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Jua,sans-serif;line-height:1.1}'
   + '#dk-slots button .e{font-size:13px;font-weight:800;color:#ffd75e;line-height:1}#dk-slots button .n{font-size:9.5px;color:#cfd8ea;line-height:1.05}'
   + '#dk-slots button.on{border-color:#f7c531;box-shadow:0 0 10px rgba(247,197,49,.5)}'
   + '#dk-stat{font-size:12px;color:#c3d2f2;margin-top:4px;text-align:center;line-height:1.4}'
   + '#dk-diag-wrap{width:100%;max-width:430px;margin-top:4px}'
   + '#dk-diag-wrap.hide{display:none}'
   + '#dk-diag{width:100%;padding:6px 8px;border-radius:10px;background:rgba(14,22,40,.86);border:1px solid rgba(255,179,0,.28);text-align:left}'
   + '#dk-diag .t{font-size:12px;color:#f7c531;margin-bottom:2px}'
   + '#dk-diag .r{display:flex;align-items:center;gap:6px;font-size:11px;margin-top:3px}'
   + '#dk-diag .r .lbl{width:52px;white-space:nowrap}'
   + '#dk-diag .r .bar{flex:1;height:7px;background:rgba(255,255,255,.1);border-radius:4px;overflow:hidden}'
   + '#dk-diag .r .bar i{display:block;height:100%}'
   + '#dk-diag .r b{width:22px;text-align:right}'
   + '#dk-diag .w{font-size:10.5px;line-height:1.35;color:#ffd7a0;background:rgba(224,92,110,.14);border:1px solid rgba(224,92,110,.4);border-radius:6px;padding:3px 6px;margin-top:3px}'
   + '#dk-diag .ok{font-size:10.5px;color:#8fe0a8;background:rgba(103,217,138,.12);border:1px solid rgba(103,217,138,.35);border-radius:6px;padding:3px 6px}'
   + '#deck-edit .sec{font-size:13px;color:#dfe8ff;margin-top:6px;line-height:1.35;text-align:center;flex:0 0 auto}'
   + '#deck-edit .sec small{font-size:11px;color:#a9bce6}'
   + '#deck-edit .grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;width:100%;max-width:430px;align-content:start}'
   + '#dk-deck{flex:0 0 auto;margin-top:3px}'
   + '#dk-pool{flex:0 0 auto;overflow:visible;padding-bottom:6px;margin-top:3px}'
   + '/* v730: 카드 원본 아트(512px)를 카드 면에 직접 사용 — 상단 풀폭 아트 + 하단 정보 스트립(B안) */'
   + 'html body #deck-edit .card{height:80px !important;min-height:80px !important;border-radius:11px;border:2px solid #2a3f6e;background:#0b1322;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:0 !important;overflow:hidden;cursor:pointer;padding:0 !important}'
   /* v725: 전역 .card{touch-action:none} 때문에 활성 카드 위에서 스크롤이 막혔다 → pan-y 허용 */
   + 'html body #deck-edit .card{touch-action:pan-y !important; -webkit-user-select:none; user-select:none}'
   + 'html body #deck-edit .card img{width:100% !important;height:50px !important;object-fit:cover !important;object-position:center 32% !important;display:block !important;flex:0 0 50px !important}'
   + 'html body #deck-edit .card .nm,html body #deck-edit .card .st{background:linear-gradient(180deg,rgba(11,19,34,0),rgba(11,19,34,.92) 18%)}'
   + '@media (max-height:700px){html body #deck-edit .card{height:72px !important;min-height:72px !important}html body #deck-edit .card img{height:44px !important;flex:0 0 44px !important}}'
   + '#deck-edit .card .em{font-size:21px;line-height:1}'
   + '#deck-edit .card .nm{font-size:8.5px !important;color:#eef4ff;line-height:1.15 !important;height:10.5px;flex:0 0 10.5px;white-space:nowrap;max-width:100%;overflow:hidden;text-align:center;padding:1px 1px 0;font-weight:700;text-shadow:0 1px 2px #000}'
   + '#deck-edit .card .st{font-size:7.5px !important;line-height:1.2 !important;height:9.5px;flex:0 0 9.5px;color:#b9c9e8;white-space:nowrap;max-width:100%;overflow:hidden;text-align:center;letter-spacing:-.2px;padding-bottom:1px}'
   + '#deck-edit .card .st.dps{color:#8fe0a8}'
   + '#deck-edit .card .st.hit{color:#ffc98a}'
   + '#deck-edit .card .st.heal{color:#8fd8ff}'
   + '#deck-edit .card .cost{position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:rgba(10,16,30,.94);border:1.5px solid #c77dff;color:#f0c8ff;font-size:9.5px;font-weight:700;line-height:1;display:flex;align-items:center;justify-content:center;z-index:3;box-shadow:0 1px 3px rgba(0,0,0,.6)}'
   + '#deck-edit .card{position:relative}'
   + '#deck-edit .card.dim{opacity:1 !important;filter:none !important}'
   + '#deck-edit .card.dim img{filter:grayscale(1) brightness(.62) !important;opacity:.8 !important}'
   + '#deck-edit .card.dim .nm{color:#9aa9c4 !important}'
   + '#deck-edit .card.dim .st{color:#8494b0 !important}'
   + '#deck-edit .card.dim::after{content:"🔒";position:absolute;right:2px;top:2px;font-size:9px;line-height:1;opacity:.85;z-index:3}'
   + '#dk-foot{flex:0 0 auto;margin-top:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;max-width:302px;margin-top:6px;padding:6px 0 calc(8px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,rgba(9,15,28,0),rgba(9,15,28,.985) 30%)}'
   + '#dk-foot button{height:42px;min-height:42px;display:flex;align-items:center;justify-content:center;gap:3px;border-radius:12px;font-family:Jua,sans-serif;font-size:13px;font-weight:700;cursor:pointer;touch-action:manipulation}'
   + '#dk-save{background:linear-gradient(180deg,#2f3a58,#1b2338);border:1px solid #c89b3c;color:#ffe9b8}'
   + '#btn-deck-random,#dk-close{background:linear-gradient(180deg,#2f3a58,#1b2338);border:1px solid #c89b3c;color:#ffe9b8}'
   + '#deck-syn{display:none !important}'
   /* v719b: 구버전 시트(ui-v712~716)의 nth-last-child 규칙을 이긴다 — foot이 늘어나 버튼 아래 90px 공백이 생기던 원인 */
   + 'html body #deck-edit > #dk-foot{flex:0 0 auto !important;margin-top:auto !important;height:auto !important;position:static !important}'
   + 'html body #deck-edit > #dk-pool{flex:0 0 auto !important;overflow:visible !important;max-height:none !important;min-height:0 !important}'
   + 'html body #deck-edit #deck-syn{display:none !important}'
   /* v739: 하단 저장/랜덤/닫기 바(sticky)가 카드 풀 마지막 줄을 영구히 덮어 그 줄 DPS가 보이지 않던 문제
      — 풀 하단에 바 높이만큼 여백을 줘 마지막 줄까지 바 위로 스크롤되게 한다 */
   + 'html body #deck-edit > #dk-pool{padding-bottom:calc(76px + env(safe-area-inset-bottom,0px)) !important}'
   /* v739: 덱 카드가 화면 상단에서 반쯤 잘려 '겹쳐 보이던' 문제 — 덱 블록을 상단 고정(sticky)해 풀을 훑는 동안에도 카드·이름·공격력이 항상 온전히 보이게 */
   /* v740: 덱을 sticky로 고정하면 풀 카드가 덱 밑으로 미끄러져 들어가 '겹침'처럼 보인다 → 고정 해제(스크롤 정상) */
   + 'html body #deck-edit > #dk-deck{position:relative !important;top:auto !important;z-index:1 !important;background:none !important;box-shadow:none !important;padding:0 !important}'
   /* v739: 공격력(DPS) 스트립 가독성 — 카드 하단에서 묻히지 않도록 배경 불투명·글자 확대 */
   + 'html body #deck-edit .card .st{background:#0b1322 !important;color:#9ff0b6 !important;font-size:8.5px !important;height:11px !important;flex:0 0 11px !important;line-height:11px !important}'
   + 'html body #deck-edit .card .st.hit{color:#ffd39a !important}'
   + 'html body #deck-edit .card .st.heal{color:#9fe0ff !important}'
   + 'html body #deck-edit .card .st:not(.dps):not(.hit):not(.heal){color:#dfe8ff !important}'
   + 'html body #deck-edit .card .nm{height:11px !important;flex:0 0 11px !important;line-height:11px !important}'
   /* v739b: 진짜 원인 — 카드 아트(img)가 이름·공격력 스트립 위를 덮고 있었다(elementFromPoint=IMG).
      flex에서 이미지가 남는 높이를 먹어 글자 줄을 밀어내므로, 카드를 3행 그리드(아트/이름/공격력)로 고정해
      이미지가 절대 글자 줄을 침범하지 못하게 한다. */
   + 'html body #deck-edit .card,html body #deck-edit #dk-deck .card,html body #deck-edit #dk-pool .card{display:grid !important;grid-template-rows:minmax(0,1fr) 11px 12px !important;row-gap:0 !important;align-content:stretch !important;align-items:stretch !important;justify-items:stretch !important;overflow:hidden !important}'
   + 'html body #deck-edit .card img{width:100% !important;height:100% !important;min-height:0 !important;flex:none !important;grid-row:1 !important;object-fit:cover !important;object-position:center 32% !important;display:block !important}'
   + 'html body #deck-edit .card .nm{grid-row:2 !important;width:100% !important;margin:0 !important;padding:0 1px !important;display:block !important;z-index:2}'
   + 'html body #deck-edit .card .st{grid-row:3 !important;width:100% !important;margin:0 !important;padding:0 1px !important;display:block !important;z-index:2;font-size:8.5px !important;line-height:12px !important;height:12px !important}'
   + 'html body #deck-edit .card .st i{font-style:normal;display:flex;align-items:center;justify-content:center;line-height:12px !important;letter-spacing:-.35px;white-space:nowrap}'
   + 'html body #deck-edit .card .st i.a{color:#ffc37a}'
   + 'html body #deck-edit .card .st i.h{color:#9ff0b6;border-left:1px solid rgba(150,180,225,.25)}'
   + 'html body #deck-edit .card .st.two{display:grid !important;grid-template-columns:1fr 1fr !important;padding:0 !important}'
   + 'html body #deck-edit .card .em{grid-row:1 !important}'
   + 'html body #deck-edit .card .cost{z-index:4 !important}'
   + 'html body #deck-edit #dk-pool .card.dim{cursor:not-allowed !important}'
   /* v742: 겹침의 근본 원인 — 레거시 규칙(index.html)이 grid-auto-rows:56px/58px !important 로 행 트랙을
      카드 높이(72~80px)보다 작게 잡아 각 행 카드가 트랙을 20px 넘쳐 다음 행 카드를 덮었다.
      행 트랙을 카드 내용 높이(max-content)로 강제해 어떤 뷰포트에서도 행이 겹칠 수 없게 한다. */
   + 'html body #deck-edit #dk-pool,html body #deck-edit #dk-deck{grid-auto-rows:max-content !important;align-content:start !important;row-gap:6px !important}'
   + 'html body #deck-edit > div:has(> [data-add]){grid-auto-rows:max-content !important;align-content:start !important;row-gap:6px !important}'
   + 'html body #deck-edit div[class*="dkw"]{grid-auto-rows:max-content !important;row-gap:6px !important}'
   + 'html body #deck-edit .grid > .card{align-self:start !important;min-height:0 !important}';
  var foldOpen = true;   /* v735: 덱 진단·시너지 기본 표시 */
  var ART_NF = {valk:'assets/ra_card_valk_nf.webp', cleric:'assets/ra_card_cleric_nf.webp', icem:'assets/ra_card_icem_nf.webp', bomber:'assets/ra_card_bomber_nf.webp', babyd:'assets/ra_card_babyd_nf.webp'};
  try{ for(var _nfk in ART_NF){ if(typeof ART!=='undefined' && ART) ART[_nfk]=ART_NF[_nfk]; } }catch(e){}
  /* v723: 카드 스탯 한 줄 — DPS/즉발/힐 (사용자 요청으로 복원. v715에서 잘림 때문에 뺐던 것) */
  /* v765 시안 A: 하단 스트립 [공격력 | 체력] 2분할 */
  function statOf(k){
    var c = cards()[k]||{};
    var hp = c.hp ? ('\u2764'+c.hp) : '';
    var atk = '';
    if(c.dmg && c.hs) atk='\u2694'+Math.round(c.dmg/c.hs);
    else if(c.dmg) atk='\u2694'+c.dmg;
    else if(c.heal) atk='\u271A'+c.heal;
    else if(c.kind==='spell') atk=c.radius?'\uAD11\uC5ED \uC8FC\uBB38':'\uC8FC\uBB38';
    else if(c.kind==='building') atk='\uAC74\uBB3C';
    else if(c.life) atk='\uC218\uBA85 '+c.life+'s';
    var cls=(c.dmg&&c.hs)?'dps':(c.dmg?'hit':'heal');
    if(!atk && hp) return {t:hp, cls:'hp', two:false};
    return {t:(atk||'\u2014')+(hp?('|'+hp):''), cls:cls, two:!!hp};
  }
  function stHTML(st){
    var two = !!(st.two && st.t.indexOf('|')>0);
    var inner = two ? ('<i class="a">'+st.t.split('|')[0]+'</i><i class="h">'+st.t.split('|')[1]+'</i>') : st.t;
    return '<span class="st '+st.cls+(two?' two':'')+'">'+inner+'</span>';
  }
  function art(k){
    var C = cards(), c = C[k]||{};
    /* v720: ART/ART_NEW 는 const 전역 렉시컬 바인딩 — window.ART 로는 잡히지 않는다(g19 초기 구현 실수).
       bare 식별자로 참조하고, 없을 때만 이모지로 폴백. */
    if(ART_NF[k]) return '<img src="'+ART_NF[k]+'" alt="" loading="eager" decoding="sync">';
    try{
      if(typeof ART!=='undefined' && ART[k]) return '<img src="'+ART[k]+'" alt="" loading="eager" decoding="sync">';
    }catch(e){}
    try{
      if(typeof ART_NEW!=='undefined' && ART_NEW[k]) return '<img src="'+ART_NEW[k]+'" alt="" loading="eager" decoding="sync">';
    }catch(e){}
    return '<span class="em">'+(c.emoji||'?')+'</span>';
  }
  function diagHTML(deckArr){
    var C = cards();
    var ax = {tank:0,air:0,splash:0,spell:0,build:0};
    var cost=0, dps=0;
    for(var i=0;i<deckArr.length;i++){
      var k=deckArr[i], c=C[k]||{}; cost += (c.cost||0); if(c.dmg&&c.hs) dps += c.dmg/c.hs;
      if(c.kind==='spell'){ ax.spell++; continue; }
      if(c.kind==='building'){ ax.build++; if(c.splash) ax.splash++; continue; }
      if((c.hitsAir||c.flying)&&c.targets!=='buildings') ax.air++;
    }
    var n = Math.max(1, deckArr.length);
    var rows = [['tank','탱커',3],['air','대공',3],['splash','광역',3],['spell','주문',2],['build','건물',2]];
    var bars = rows.map(function(r){
      var v = ax[r[0]]||0, pct = Math.min(100, Math.round(v/r[2]*100)), col = v? '#67d98a':'#e05c6e';
      return '<div class="r"><span class="lbl" style="color:'+col+'">'+r[1]+'</span><span class="bar"><i style="width:'+pct+'%;background:'+col+'"></i></span><b style="color:'+(v?'#dfe8ff':'#ff8f8f')+'">'+v+'/'+r[2]+'</b></div>';
    }).join('');
    var warn = [];
    if(!ax.tank) warn.push('탱커 없음 — 방어선 유지 약함');
    if(!ax.air) warn.push('대공 없음 — 비행 유닛 취약');
    if(!ax.spell) warn.push('주문 없음 — 광역 대응 불가');
    if(cost/n >= 5.2) warn.push('평균 코스트 높음('+(Math.round(cost/n*10)/10)+')');
    var w = warn.length? warn.map(function(w){ return '<div class="w">'+w+'</div>'; }).join('') : '<div class="ok">5축 균형 — 결점 없음</div>';
    return '<div id="dk-diag"><div class="t">덱 진단 · 평균 코스트 '+(Math.round(cost/n*10)/10)+'</div>'+bars+'<div style="margin-top:5px">'+w+'</div></div>';
  }

  function openEditor(){
    var old = document.getElementById('deck-edit'); if(old) old.remove();
    var st = document.getElementById('dk-style'); if(!st){ st=document.createElement('style'); st.id='dk-style'; st.textContent=CSS; document.head.appendChild(st); }

    var slot = slotIdx();
    var deck = load(slot).slice();
    var ov = document.createElement('div'); ov.id='deck-edit';
    document.body.appendChild(ov);

    function paint(){
      var C = cards();
      var cost=0,dps=0;
      deck.forEach(function(k){ var c=C[k]||{}; cost+=(c.cost||0); if(c.dmg&&c.hs) dps+=c.dmg/c.hs; });
      var n = Math.max(1, deck.length);
      var rest = poolAll().filter(function(k){ return deck.indexOf(k)<0; });
      ov.innerHTML = ''
        + '<div id="dk-head">🃏 덱 편성</div>'
        + '<button id="dk-fold" type="button">'+(foldOpen?'📊 덱 진단·시너지 접기 ▴':'📊 덱 진단·시너지 보기 ▾')+'</button>'
        + '<div id="dk-slots">'
          + SLOTS.map(function(_,i){
              return '<button data-slot="'+i+'" class="'+(i===slot?'on':'')+'"><span class="e">'+(i+1)+'</span><span class="n">덱 '+(i+1)+'</span></button>';
            }).join('')
        + '</div>'
        + '<div id="dk-stat">평균 엘릭서 '+(Math.round(cost/n*10)/10)+' · 평균 DPS '+Math.round(dps/n)+' · 슬롯 '+(slot+1)+' 편집 중</div>'
        + '<div id="dk-diag-wrap" class="'+(foldOpen?'':'hide')+'">'+diagHTML(deck)+'</div>'
        + '<div class="sec">전투 덱 '+deck.length+'/'+DECK_SIZE+' — 카드를 누르면 빠짐</div>'
        + '<div id="dk-deck" class="grid">'+deck.map(function(k){
            var c=C[k]||{};
            var st=statOf(k); return '<div class="card" data-rm="'+k+'">'+art(k)+'<span class="nm">'+(c.name||k)+'</span>'+stHTML(st)+'<span class="cost">'+(c.cost||'')+'</span></div>';
          }).join('')+'</div>'
        + '<div class="sec">보유 카드 풀 <small>(누르면 추가 · '+DECK_SIZE+'장이면 마지막 카드와 교체)</small></div>'
        + '<div id="dk-pool" class="grid">'+rest.map(function(k){
            var c=C[k]||{}; var owned = (typeof window.__raOwned==='function')? window.__raOwned(k) : true;
            var st=statOf(k); return '<div class="card'+(owned?'':' dim')+'" data-add="'+k+'">'+art(k)+'<span class="nm">'+(c.name||k)+'</span>'+stHTML(st)+'<span class="cost">'+(c.cost||'')+'</span></div>';
          }).join('')+'</div>'
        + '<div id="dk-foot"><button id="dk-save" type="button">💾 저장</button><button id="btn-deck-random" type="button">🎲 랜덤</button><button id="dk-close" type="button">닫기</button></div>';
      bind(); try{ unifyFoot(); }catch(e){} try{ fitText(); }catch(e){}
    }


    /* v724: 말줄임 없이 전체 표시 — 넘치는 카드만 글자 크기를 단계적으로 축소 */
    function fitText(){
      var els = ov.querySelectorAll('#deck-edit .card .nm, #deck-edit .card .st');
      for(var i=0;i<els.length;i++){
        var el = els[i];
        el.style.fontSize = '';
        var base = parseFloat(getComputedStyle(el).fontSize) || 9.5;
        var size = base;
        var guard = 0;
        while(el.scrollWidth > el.clientWidth + 0.5 && size > 7 && guard++ < 12){
          size -= 0.5; el.style.fontSize = size.toFixed(1) + 'px';
        }
      }
    }

    /* v728: 하단 3버튼 인라인 강제 통일 — 기존 시트/JS가 저장 버튼에만 금색 배경을 !important로 덮어쓰고 있었다 */
    function unifyFoot(){
      var f=ov.querySelector('#dk-foot'); if(!f) return;
      var bs=f.querySelectorAll('button');
      for(var i=0;i<bs.length;i++){
        var b=bs[i], st=b.style;
        st.setProperty('border','1px solid #c89b3c','important');
        st.setProperty('color','#ffe9b8','important');
        st.setProperty('box-shadow','0 3px 0 #131a2b,0 5px 10px rgba(0,0,0,.35)','important');
        st.setProperty('filter','none','important');
        st.setProperty('height','42px','important');
        st.setProperty('min-height','42px','important');
        st.setProperty('max-height','42px','important');
        st.setProperty('width','100%','important');
        st.setProperty('padding','0 4px','important');
        st.setProperty('margin','0','important');
        st.setProperty('border-radius','12px','important');
        st.setProperty('font-size','13px','important');
        st.setProperty('font-weight','700','important');
        st.setProperty('line-height','1','important');
        st.setProperty('display','flex','important');
        st.setProperty('align-items','center','important');
        st.setProperty('justify-content','center','important');
        st.setProperty('gap','3px','important');
        st.setProperty('box-sizing','border-box','important');
      }
    }
    function autosave(){ try{ save(slot, pad10(deck)); }catch(e){} }

    function doSave(){
      if(window.__raSaveAt && Date.now()-window.__raSaveAt < 400) return; window.__raSaveAt = Date.now();
      deck = pad10(deck);
      var ok = save(slot, deck);
      if(ok){
        try{ toast('덱 슬롯 '+(slot+1)+'에 '+deck.length+'장 저장했어요'); }catch(e){}
        try{ banner('덱 슬롯 '+(slot+1)+' · '+deck.length+'장 저장 완료',1600); }catch(e){}
        try{ sfx('crown'); }catch(e){}
        try{ if(typeof window.__deckPick==='function') window.__deckPick(); }catch(e){}
        try{ document.dispatchEvent(new CustomEvent('ra:deck-saved',{detail:{slot:slot,deck:deck.slice()}})); }catch(e){}
        close();
      } else {
        try{ toast('저장 실패 — 기기 저장 공간을 확인하세요'); }catch(e){}
      }
    }
    function close(){ try{ autosave(); }catch(e){} var e1=document.getElementById('deck-edit'); if(e1) e1.remove(); }

    function bind(){
      var q = function(s){ return ov.querySelectorAll(s); };
      Array.prototype.forEach.call(q('#dk-slots button'), function(b){
        b.onclick = function(){ slot = parseInt(b.getAttribute('data-slot'),10)||0; deck = load(slot).slice(); paint(); try{ sfx('tap'); }catch(e){} };
      });
      Array.prototype.forEach.call(q('#dk-deck .card'), function(b){
        b.onclick = function(){ deck = deck.filter(function(k){ return k!==b.getAttribute('data-rm'); }); paint(); autosave(); };
      });
      Array.prototype.forEach.call(q('#dk-pool .card'), function(b){
        b.onclick = function(){
          var k=b.getAttribute('data-add');
          if(!owned(k)){ try{ toast('아직 해금되지 않은 카드예요 — 전투에서 획득하면 사용할 수 있어요'); }catch(e){} return; }   /* v744: 잠금 카드 선택 차단 */
          if(deck.indexOf(k)>=0) return;
          if(deck.length>=DECK_SIZE) deck.shift(); deck.push(k); paint(); autosave(); };
      });
      var sv = ov.querySelector('#dk-save');
      if(sv){ sv.onclick = function(ev){ if(ev) ev.preventDefault(); doSave(); };
              sv.onpointerup = function(ev){ if(!ev || ev.pointerType!=='mouse') doSave(); };
              sv.ontouchend = function(ev){ if(ev) ev.preventDefault(); doSave(); }; }
      var rd = ov.querySelector('#btn-deck-random');
      if(rd) rd.onclick = function(){ deck = shuffleArr(ownedPool().slice()).slice(0, DECK_SIZE); paint(); autosave(); try{ toast('덱을 랜덤으로 구성했어요'); }catch(e){} };
      var cl = ov.querySelector('#dk-close'); if(cl) cl.onclick = function(){ close(); };
      var fd = ov.querySelector('#dk-fold');
      if(fd) fd.onclick = function(){ foldOpen = !foldOpen; var w=ov.querySelector('#dk-diag-wrap'); if(w) w.className = foldOpen?'':'hide';
        fd.textContent = foldOpen?'📊 덱 진단·시너지 접기 ▴':'📊 덱 진단·시너지 보기 ▾'; try{ sfx('tap'); }catch(e){} };
    }

    paint();
    window.__dkPaint = paint;
  }

  /* ================= v743: 비활성(미설정) 덱 선택 차단 =================
     증상 — 덱 2를 한 번도 저장하지 않았는데 타이틀 덱 선택에서 정상 버튼처럼 보이고,
            누르면 그 기본 덱으로 전투가 시작됐다(사용자: "비활성화된 덱이 선택되는 오류").
     규칙 — 한쪽 슬롯이라도 정상 저장된 덱이 있으면, 저장 이력이 없는 다른 슬롯은 '비활성'으로
            표시하고 선택을 막는다. 둘 다 미설정(첫 실행)이면 잠그지 않는다(플레이 불가 방지). */
  function slotSaved(n){
    try{
      var raw = localStorage.getItem(SLOTS[n]); if(!raw) return false;
      var arr = JSON.parse(raw); if(!Array.isArray(arr)) return false;
      var C = cards(), ok = 0, seen = {};
      for(var i=0;i<arr.length;i++){ var k=arr[i]; if(!C[k] || k==='fort' || seen[k]) continue; seen[k]=1; ok++; }
      return ok >= 8;
    }catch(e){ return false; }
  }
  function slotUsable(n){
    var any=false; for(var i=0;i<SLOTS.length;i++){ if(slotSaved(i)){ any=true; break; } }
    if(any) return !!slotSaved(n);   /* 하나라도 구성됐으면 미구성 슬롯은 비활성 */
    return true;                     /* 첫 실행 — 기본 덱으로 플레이 가능 */
  }
  window.__raDeckSlotSaved = slotSaved;
  window.__raDeckSlotUsable = slotUsable;

  function guardActive(){
    try{
      var s = slotIdx();
      if(slotUsable(s)) return;
      var alt = s; for(var i=0;i<SLOTS.length;i++){ if(slotUsable(i)){ alt=i; break; } }
      if(alt !== s) localStorage.setItem('ra_deck_active', String(alt));
    }catch(e){}
  }

  function paintPick(){
    try{
      var bs = document.querySelectorAll('.dkpick');
      for(var i=0;i<bs.length;i++){
        var b = bs[i], n = parseInt(b.getAttribute('data-slot'),10) || 0;
        var bad = !slotUsable(n);
        b.classList.toggle('ra-deck-off', bad);
        b.setAttribute('aria-disabled', bad ? 'true' : 'false');
        if(bad){
          b.style.setProperty('pointer-events','none','important');
          b.style.setProperty('filter','grayscale(.85) brightness(.62)','important');
          b.style.setProperty('opacity','.88','important');
          var lab = b.querySelector('.ra-offlab');
          if(!lab){ lab = document.createElement('div'); lab.className='ra-offlab';
            lab.style.cssText='font-size:9px;color:#ffb3b3;margin-top:1px;font-family:Jua,sans-serif'; b.appendChild(lab); }
          lab.textContent = '비활성 · 덱 편성에서 설정';
        } else {
          b.style.removeProperty('pointer-events'); b.style.removeProperty('filter'); b.style.removeProperty('opacity');
          var l2 = b.querySelector('.ra-offlab'); if(l2) l2.parentNode.removeChild(l2);
        }
      }
    }catch(e){}
  }

  try{
    var _pick = window.__deckPick;
    if(typeof _pick === 'function'){
      window.__deckPick = function(){
        try{ _pick.apply(window, arguments); }catch(e){}
        try{ guardActive(); }catch(e){}
        paintPick();
      };
      try{ window.__deckPick(); }catch(e){}
    }
  }catch(e){}

  /* 어떤 경로로 눌러도 비활성 슬롯은 선택되지 않게 캡처 단계에서 차단 */
  document.addEventListener('click', function(e){
    try{
      var b = e.target && e.target.closest ? e.target.closest('.dkpick') : null; if(!b) return;
      var n = parseInt(b.getAttribute('data-slot'),10) || 0;
      if(slotUsable(n)) return;
      e.preventDefault(); e.stopPropagation();
      try{ toast('덱 '+(n+1)+'는 비어 있어요 — 덱 편성에서 먼저 구성하세요'); }catch(e2){}
    }catch(e){}
  }, true);

  guardActive();
  try{ setInterval(function(){ try{ if(!document.querySelector('.dkpick')) return; paintPick(); guardActive(); }catch(e){} }, 900); }catch(e){}

  window.openDeckEditor = openEditor;
  window.__raDeckOwnerReady = true;
})();
