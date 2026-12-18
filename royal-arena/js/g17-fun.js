/* ================= v679: 전장 이벤트 3택1 + 덱 시너지 태그 =================
   - 180초/120초에 하단 인라인 3택1(팝업 아님, 6초 자동 소멸, 게임 정지 없음)
   - 덱 구성에서 같은 태그 3장 이상이면 세트 보너스 */
(function(){
'use strict';
  function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
  function tagOf(key){
    try{ var c=CARDS[key]; if(!c) return null;
      if(c.kind==='spell') return 'spell';
      if(c.kind==='building') return 'building';
      return (c.range!==undefined&&c.range<=1.6)?'melee':(c.hp&&c.hp>900&&!(c.range>3))?'melee':'ranged';
    }catch(e){ return null; }
  }
  /* ---------- 덱 시너지 ---------- */
  window.__synOf=function(deck){
    var n={melee:0,ranged:0,spell:0,building:0};
    (deck||[]).forEach(function(k){ var t=tagOf(k); if(t) n[t]=(n[t]||0)+1; });
    var on=[];
    if(n.melee>=3) on.push('melee');
    if(n.ranged>=3) on.push('ranged');
    if(n.spell>=3) on.push('spell');
    return {counts:n,on:on};
  };
  function applySyn(){
    var s=ST(); if(!s) return;
    var deck=null;
    try{ deck=(typeof getActiveDeck==='function'?getActiveDeck():null)||DECK; }catch(e){ deck=null; }
    s.__syn=window.__synOf(deck);
    try{ if(s.__syn.on.length) banner('🧩 덱 시너지 — '+s.__syn.on.map(function(t){
      return {melee:'근접 3 (받는 피해 −8%)',ranged:'원거리 3 (공격력 +6%)',spell:'주문 3 (주문 피해 +15%)'}[t]; }).join(' · '),2200); }catch(e){}
  }
  try{ var _sm=startMatch; startMatch=function(){ var r=_sm.apply(this,arguments); try{ applySyn(); }catch(e){} return r; }; }catch(e){}
  try{
    var _dd=dealDamage;
    dealDamage=function(e,dmg,fromTeam,fromSpell,source){
      try{
        var s=ST();
        if(s&&s.__syn&&s.__syn.on){
          if(fromTeam==='blue'&&e&&e.team==='red'&&(!e.isTower)&&s.__syn.on.indexOf('ranged')>=0&&!fromSpell) dmg=Math.round(dmg*1.06);
          if(fromTeam==='red'&&e&&e.team==='blue'&&s.__syn.on.indexOf('melee')>=0) dmg=Math.round(dmg*0.92);
        }
        if(s&&s.__evAtk&&source&&source.team==='blue'&&e&&e.team==='red'&&!e.isTower) dmg=Math.round(dmg*1.2);
      }catch(_e){}
      return _dd.call(this,e,dmg,fromTeam,fromSpell,source);
    };
  }catch(e){}
  try{
    var _sd=spellDmg;
    spellDmg=function(d){ var r=_sd.apply(this,arguments); try{ var s=ST(); if(s&&s.__syn&&s.__syn.on.indexOf('spell')>=0) r=Math.round(r*1.15); }catch(e){} return r; };
  }catch(e){}

  /* ---------- 전장 이벤트 ---------- */
  var OPS=[
    {id:'atk',  label:'총공세', desc:'60초 아군 공격 +20%',  ic:'⚔'},
    {id:'elx',  label:'엘릭서', desc:'즉시 엘릭서 +8',        ic:'💧'},
    {id:'fix',  label:'보수',   desc:'아군 타워 완전 수리',    ic:'🔨'}
  ];
  var box=null, tHide=0;
  function ensureBox(){
    if(box&&document.body.contains(box)) return box;
    box=document.createElement('div'); box.id='ev-choice';
    box.style.cssText='position:fixed;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 150px);z-index:9500;display:none;justify-content:center;gap:8px;padding:0 10px;pointer-events:none;';
    document.body.appendChild(box);
    return box;
  }
  function hide(){ try{ if(box) box.style.display='none'; }catch(e){} }
  function show(){
    var b=ensureBox(); b.innerHTML='';
    OPS.forEach(function(o,i){
      var d=document.createElement('button');
      d.style.cssText='pointer-events:auto;flex:1;max-width:150px;min-width:96px;background:linear-gradient(180deg,rgba(24,34,58,.97),rgba(10,16,30,.97));border:2px solid #ffd54f;border-radius:12px;color:#fff;padding:8px 6px;font-family:Jua,sans-serif;font-size:12px;line-height:1.35;box-shadow:0 6px 18px rgba(0,0,0,.5);';
      d.innerHTML='<div style="font-size:19px">'+o.ic+'</div><b style="color:#ffd54f">'+o.label+'</b><div style="opacity:.85;font-size:10.5px">'+o.desc+'</div>';
      d.onclick=function(){ pick(o); };
      b.appendChild(d);
    });
    b.style.display='flex';
    tHide=performance.now()+6000;
    try{ banner('⚡ 전장 이벤트 — 6초 안에 선택!',1600); sfx('crown'); }catch(e){}
  }
  function pick(o){
    var s=ST(); if(!s) return;
    try{
      if(o.id==='atk'){ s.__evAtk=1; setTimeout(function(){ try{ s.__evAtk=0; }catch(e){} },60000); banner('⚔ 총공세 — 60초간 공격 +20%',1800); }
      else if(o.id==='elx'){ if(typeof P!=='undefined'&&P) P.elixir=Math.min(ELX_MAX,P.elixir+8); banner('💧 엘릭서 +8',1500); }
      else if(o.id==='fix'){ for(var i=0;i<towers.length;i++){ var t=towers[i]; if(t.team==='blue'&&!t.dead) t.hp=t.maxHp; } banner('🔨 아군 타워 완전 수리',1800); }
      fx.push({x:COLS/2,y:ROWS/2,t:0,dur:0.6,kind:'ring',col:'rgba(255,213,79,.85)'});
      sfx('cast');
    }catch(e){}
    hide();
  }

  /* ---------- v684: 덱 편집기 시너지 패널 ---------- */
  var SYN_INFO={melee:'근접 3 — 받는 피해 −8%',ranged:'원거리 3 — 공격력 +6%',spell:'주문 3 — 주문 피해 +15%'};
  function deckPanel(){
    var ov=document.getElementById('deck-edit'); if(!ov){ return; }
    var keys=[].slice.call(ov.querySelectorAll('[data-rm]')).map(function(e){ return e.dataset.rm; });
    if(!keys.length) return;
    var syn=window.__synOf(keys), box=document.getElementById('deck-syn');
    if(!box){
      box=document.createElement('div'); box.id='deck-syn';
      box.style.cssText='width:100%;max-width:430px;margin-top:6px;padding:7px 9px;border-radius:10px;background:rgba(20,16,40,.86);border:1px solid rgba(199,125,255,.32);text-align:left;font-family:Jua,sans-serif';
      var diag=document.getElementById('deck-diag');
      if(diag&&diag.parentNode) diag.parentNode.insertBefore(box,diag.nextSibling); else ov.appendChild(box);
    }
    var c=syn.counts, chips=['melee','ranged','spell'].map(function(t){
      var n=c[t]||0, on=syn.on.indexOf(t)>=0;
      var col=on?'#67d98a':(n?'#8fa8d8':'#6b7a99');
      return '<span style="display:inline-block;margin:2px 4px 0 0;padding:2px 7px;border-radius:8px;font-size:10.5px;border:1px solid '+col+';color:'+col+';'+(on?'background:rgba(103,217,138,.14)':'')+'">'
        +{melee:'근접',ranged:'원거리',spell:'주문'}[t]+' '+n+(on?' ✔':'')+'</span>';
    }).join('');
    var line=syn.on.length?syn.on.map(function(t){ return SYN_INFO[t]; }).join(' · '):'같은 태그 3장을 모으면 시너지가 켜집니다';
    var html='<div style="font-size:12px;color:#c77dff;margin-bottom:2px">🧩 덱 시너지</div>'
      +'<div>'+chips+'</div>'
      +'<div style="margin-top:4px;font-size:10.5px;line-height:1.35;color:'+(syn.on.length?'#8fe0a8':'#9fb0d0')+'">'+line+'</div>';
    if(box.__h!==html){ box.innerHTML=html; box.__h=html; }
  }
  setInterval(deckPanel,400);

  var fired={};
  setInterval(function(){
    try{
      var s=ST(); if(!s||s.scene!=='battle'||s.over){ hide(); return; }
      if(s.t<=180&&!fired.e1){ fired.e1=1; show(); }
      else if(s.t<=120&&!fired.e2){ fired.e2=1; show(); }
      if(box&&box.style.display!=='none'&&tHide&&performance.now()>tHide) hide();
      var hp=document.getElementById('ev-hud');
    }catch(e){}
  },400);
  try{ var _rs=startMatch; startMatch=function(){ var r=_rs.apply(this,arguments); fired={}; hide(); return r; }; }catch(e){}
})();

/* v689: '다음 카드'를 손패 좌하단(손패 행 안)으로 복원 — 카드 하단과 같은 기준선 */
(function(){
  function place(){
    try{
      var slot=document.getElementById('next-slot'), hand=document.getElementById('cards');
      if(!slot||!hand) return;
      var hr=hand.getBoundingClientRect(); if(!hr.height) return;
      try{ var c0=document.querySelector('#cards .card'), mini=document.getElementById('next-mini');
        if(c0&&mini){ var cr0=c0.getBoundingClientRect();
          /* v854: 손패 카드 폭이 가변(가용폭 4등분)이 됐으므로 미니 카드도 인라인 !important 로 같은 폭을 따라간다
             (v788 시트의 61px !important 가 이전에는 덮어썼다 → 슬롯 박스(50%)와 미니의 시각 폭이 어긋났다) */
          if(cr0.width>10){ try{ mini.style.setProperty('width',cr0.width+'px','important'); mini.style.setProperty('max-width',cr0.width+'px','important'); mini.style.setProperty('min-width',cr0.width+'px','important'); mini.style.setProperty('height',cr0.height+'px','important'); }catch(e){}
            slot.style.width=(cr0.width/2)+'px'; slot.style.height=(cr0.height/2)+'px'; } } }catch(e){}   /* v702: 카드는 1:1 크기+scale(.5) / 슬롯 박스는 50% 크기(위치·예약 기준) */
      var sr=slot.getBoundingClientRect();
      var sh=sr.height||32, sw=sr.width||32;
      try{ var __mi=document.getElementById('next-mini'); if(__mi){ var __mr=__mi.getBoundingClientRect(); if(__mr.height>4){ sh=__mr.height; } } }catch(e){}   /* v703: 슬롯 박스가 아닌 실제 미니 카드 높이 기준으로 하단 정렬(3px 어긋남 수복) */
      slot.style.left='0px'; slot.style.right='auto';
      slot.style.top=Math.round(hr.bottom-sh)+'px'; slot.style.bottom='auto';
      /* v692: 예약 폭 = 손패 컨테이너 좌변을 넘는 실제 겹침만 (구버전 sw+4 고정은 30px 낭비) */
      var want=Math.max(0, Math.round(sr.right - hr.left + 6));  /* v693: +4→+8 — 다음카드 우변과 첫 카드 사이 4px 시각 간격 */
      if(hand.dataset.padl!==String(want)){
        hand.dataset.padl=String(want);
        hand.style.setProperty('padding-left',want+'px','important');
        hand.style.setProperty('padding-right','0','important');
      }
      window.__nextGeo={slot:[Math.round(slot.getBoundingClientRect().left),Math.round(slot.getBoundingClientRect().top),Math.round(sw),Math.round(sh)],padL:want,
                        hand:[Math.round(hr.left),Math.round(hr.top),Math.round(hr.bottom)]};
    }catch(e){}
  }
  setInterval(place,300);
  ['resize','orientationchange'].forEach(function(ev){ window.addEventListener(ev,place,{passive:true}); });
})();
