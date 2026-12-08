/* v769: 전투 통계 기록 — 밸런싱 정가의 실측 근거 확보.
   localStorage만 사용(서버 전송 없음). 결과 화면에 요약 1줄 + 프로필 조회 API. */
(function(){
  'use strict';
  var KEY='ra_stats_v1', CAP=60;
  var M={deploys:0, spells:0, cards:{}, t0:0, stamp:0};

  function load(){ try{ var a=JSON.parse(localStorage.getItem(KEY)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
  function save(a){ try{ localStorage.setItem(KEY,JSON.stringify(a.slice(-CAP))); }catch(e){} }

  /* 배포 계측 — playCard 래핑(전역 함수 선언) */
  function hookDeploy(){
    if(typeof window.playCard!=='function'||window.playCard.__statHook) return false;
    var orig=window.playCard;
    var wrapped=function(side,idx,x,y){
      var key=(side&&side.hand)?side.hand[idx]:null;
      var ok=orig.apply(this,arguments);
      try{
        if(ok&&side===P&&key&&CARDS[key]){
          M.deploys++;
          M.cards[key]=(M.cards[key]||0)+1;
          if(CARDS[key].kind==='spell') M.spells++;
        }
      }catch(e){}
      return ok;
    };
    wrapped.__statHook=true;
    window.playCard=wrapped;
    return true;
  }

  /* 전투 시작 감지 — scene 전환 시 계측 초기화 */
  var watching=false;
  function watchStart(){
    if(watching) return; watching=true;
    setInterval(function(){
      try{
        if(typeof S==='undefined'||!S) return;
        if(S.scene==='battle'&&!S.over&&!M.t0){ M.t0=Date.now(); M.deploys=0; M.spells=0; M.cards={}; hookDeploy(); }
        if(S.scene!=='battle') M.t0=0;
      }catch(e){}
    },700);
  }

  function record(winner){
    try{
      if(!M.t0) return null;
      var dur=Math.round((Date.now()-M.t0)/1000);
      if(dur<5||M.deploys<1){ M.t0=0; return null; }
      var diff=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0;
      var mapIdx=(typeof window.__raMapIdx==='function')?window.__raMapIdx():null;
      var slot=parseInt(localStorage.getItem('ra_slot_used_v1')||'0',10)||0;
      var top=Object.keys(M.cards).map(function(k){ return {k:k,n:(CARDS[k]||{}).name||k,c:M.cards[k]}; })
                  .sort(function(a,b){ return b.c-a.c; });
      var rec={d:new Date().toISOString().slice(0,10),t:Date.now(),dur:dur,
               win:(winner==='blue')?1:0,diff:diff,map:mapIdx,slot:slot,
               deploys:M.deploys,spells:M.spells,cards:top.slice(0,8)};
      var a=load(); a.push(rec); save(a);
      M.t0=0;
      return rec;
    }catch(e){ return null; }
  }

  /* 결과 화면 요약 */
  function showLine(rec){
    if(!rec) return;
    setTimeout(function(){
      try{
        var ov=document.getElementById('overlay-result'); if(!ov) return;
        var old=document.getElementById('ra-stat-line'); if(old) old.remove();
        var d=document.createElement('div'); d.id='ra-stat-line';
        d.style.cssText='margin:8px auto 0;padding:5px 10px;border-radius:8px;background:rgba(12,20,38,.72);border:1px solid rgba(120,160,220,.25);color:#9fb6d8;font:600 10.5px/1.35 Jua,sans-serif;text-align:center;max-width:92%';
        var mm=Math.floor(rec.dur/60), ss=rec.dur%60;
        d.textContent='📊 '+mm+'분 '+(ss<10?'0':'')+ss+'초 · 배포 '+rec.deploys+'회 · 주문 '+rec.spells+'회 · 카드 '+rec.cards.length+'종';
        ov.appendChild(d);
      }catch(e){}
    },420);
  }

  /* finish 래핑 */
  function hookFinish(){
    if(typeof window.finish!=='function'||window.finish.__statHook) return false;
    var orig=window.finish;
    var wrapped=function(winner){
      var rec=null;
      try{ rec=record(winner); }catch(e){}
      var r=orig.apply(this,arguments);
      try{ showLine(rec); }catch(e){}
      return r;
    };
    wrapped.__statHook=true;
    window.finish=wrapped;
    return true;
  }

  function summary(){
    var a=load(); if(!a.length) return {n:0};
    var w=a.filter(function(r){ return r.win; }).length;
    var dur=a.reduce(function(s,r){ return s+(r.dur||0); },0);
    var dep=a.reduce(function(s,r){ return s+(r.deploys||0); },0);
    var cc={}; a.forEach(function(r){ (r.cards||[]).forEach(function(c){ cc[c.n]=(cc[c.n]||0)+c.c; }); });
    var top=Object.keys(cc).map(function(n){ return {n:n,c:cc[n]}; }).sort(function(x,y){ return y.c-x.c; }).slice(0,8);
    return {n:a.length,wins:w,winRate:Math.round(w/a.length*100),avgDur:Math.round(dur/a.length),
            avgDeploys:Math.round(dep/a.length*10)/10,top:top,recent:a.slice(-6).reverse()};
  }

  window.__raStats=summary;
  window.__raStatsClear=function(){ save([]); return 'cleared'; };
  try{ hookFinish(); }catch(e){}
  watchStart();
  setInterval(function(){ try{ hookFinish(); hookDeploy(); }catch(e){} },2000);
})();
