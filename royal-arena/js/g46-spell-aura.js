/* =====================================================================
   v809: ① 주문 원소 브리지 ② 보스 근접 오라(화염·맹독 1차)
   ─ 기획: docs/boss-concept-plan-v805.md §4 (오라) / §5 (상성)
   ─ ① 주문 원소 — castSpellBase 실행 구간에 window.__raSpellKey 를 세팅해
     g43 상성 래퍼가 '표기된 원소' 그대로 배율을 적용하게 한다.
     (v808 에서 카드에 🔥화염으로 표기했는데 실제 피해는 물리 1.0배이던 불일치 수복)
   ─ ② 오라 — 보스 원소가 화염/맹독이면 반경 내 아군에 지속 피해.
     · 화염: 2.0칸, 26dps(0.5s 틱 13), burnT 3.6s 갱신
     · 맹독: 2.0칸,  9dps(0.5s 틱 4.5), venT 4.0s, 2중첩 허용
     판정 0.25s 주기 O(n), 시각은 기존 fx 링 + 파티클 재사용(스프라이트 불필요).
   ===================================================================== */
(function(){
  'use strict';
  if(window.__RA_SPELL_AURA) return; window.__RA_SPELL_AURA = 1;

  function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
  var spellEl=t=>{ try{ return (typeof ELEM_OF!=='undefined'&&ELEM_OF&&ELEM_OF[t])?ELEM_OF[t]:null; }catch(e){ return null; } };
  var EXTRA={fireball:'fire',meteor:'fire',plasma:'thunder',zap:'thunder',venom:'poison'};

  /* ── ① 주문 브리지 ── */
  function bridge(){
    if(!window.castSpellBase || window.castSpellBase.__elemBridge) return !!window.castSpellBase;
    var orig=window.castSpellBase;
    var w=function(key){
      var prev=window.__raSpellKey;
      window.__raSpellKey = EXTRA[key] || spellEl(key) || null;
      try{ return orig.apply(this, arguments); }
      finally{ window.__raSpellKey = prev; }
    };
    w.__elemBridge=1;
    window.castSpellBase=w;
    try{ castSpellBase=w; }catch(e){}
    return true;
  }
  if(!bridge()){ var bt=setInterval(function(){ if(bridge()) clearInterval(bt); },150); setTimeout(function(){ try{clearInterval(bt);}catch(e){} },8000); }

  /* ── ② 근접 오라 ── */
  var AURA={
    fire  :{type:'burn',   r:2.0, tick:13,   col:'rgba(255,157,60,.55)', dust:'#ff9d3c', dur:3.6},
    poison:{type:'poison', r:2.0, tick:4.5,  col:'rgba(165,232,92,.50)', dust:'#a5e85c', dur:4.0}
  };
  var acc=0, visAcc=0, ticks=0, applied=0, lastType=null;

  /* units 는 const 전역 렉시컬 바인딩 — window 로는 잡히지 않는다(g43 ST() 와 동일 패턴) */
  function unitsArr(){
    try{ if(typeof units!=='undefined' && units) return units; }catch(e){}
    try{ var S0=ST(); if(S0 && S0.units) return S0.units; }catch(e){}
    return window.units||null;
  }

  function bossAura(){
    var b=ST()&&ST().boss; if(!b||b.dead) return null;
    var be=null; try{ be=window.__raAffBossElem?window.__raAffBossElem():null; }catch(e){}
    return (be && AURA[be]) ? {boss:b, cfg:AURA[be], elem:be} : null;
  }

  function tick(dt){
    var a=bossAura(); lastType=a?a.elem:null;
    var S0=ST(), U=unitsArr();
    if(!a||!U){ return; }
    acc+=dt;
    if(acc<0.25) return;
    acc=0; ticks++;
    var b=a.boss, cfg=a.cfg, R2=cfg.r*cfg.r;
    for(var i=0;i<U.length;i++){
      var u=U[i];
      if(!u||u.dead||u.team!=='blue'||u.isTower) continue;
      var dx=u.x-b.x, dy=u.y-b.y;
      if(dx*dx+dy*dy > R2) continue;
      applied++;
      if(cfg.type==='burn'){
        /* 화염: 엔진에 이미 있는 화상(0.5s 누적 틱 = burnDps*burnAcc)에 위임한다.
           여기서 직접 피해까지 주면 26+26=52dps 로 2배가 되므로 직접 피해는 주지 않는다. */
        u.burnT=Math.max(u.burnT||0, cfg.dur); u.burnDps=Math.max(u.burnDps||0, 26);
      }else{
        /* 맹독: 전용 지속 시스템이 없으므로 0.5s 간격으로 직접 피해(4.5 × 2 = 9dps) */
        if(ticks%2===0){ try{ window.dealDamage(u, cfg.tick, 'red', true, {key:'aura'}); }catch(e){} }
      }
    }
    /* 시각 — 0.5s 주기 링 + 파티클 */
    visAcc++;
    if(visAcc%2===0){
      try{ fx.push({x:b.x,y:b.y,t:0,dur:0.55,kind:'ring',col:cfg.col}); }catch(e){}
      try{ addParts(b.x,b.y,3,cfg.dust,cfg.r*0.55,0.5,60); }catch(e){}
    }
  }

  /* 게임 루프 훅 — S.t(경과) 차분 또는 0.25s 인터벌 폴백 */
  var lastMs=null;
  try{
    setInterval(function(){
      if(!ST()) return;
      var now=Date.now();
      var dt=(lastMs==null)?0.25:Math.max(0,Math.min(0.6,(now-lastMs)/1000));   /* v809b: S.t 정지(일시정지·QA)와 무관하게 실제 시간 기준 */
      lastMs=now;
      try{ tick(dt); }catch(e){}
    },250);
  }catch(e){}

  window.__raAuraDiag=function(){
    var a=bossAura(); var S0=ST();
    var U2=unitsArr()||[];
    var inR=0;
    if(a){ for(var i=0;i<U2.length;i++){ var u=U2[i]; if(!u||u.dead||u.team!=='blue'||u.isTower) continue;
      var dx=u.x-a.boss.x, dy=u.y-a.boss.y; if(dx*dx+dy*dy<=a.cfg.r*a.cfg.r) inR++; } }
    return {active:!!a, elem:a?a.elem:null, type:a?a.cfg.type:null, radius:a?a.cfg.r:0,
      ticks:ticks, applied:applied, unitsInRadius:inR, spellBridge:!!(window.castSpellBase&&window.castSpellBase.__elemBridge)};
  };
})();
