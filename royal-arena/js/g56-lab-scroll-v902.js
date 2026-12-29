/* v902: 전술연구소 스크롤 수복 — 휠/터치 입력 확정 인계.
   v905: 터치 드래그 감각 개선(사용자 보고 "드래그시 스크롤이 좀 더 잘되도록") —
   ①감도 1.35배 ②플릭 속도 추적(최근 100ms 가중) ③touchend 후 관성 감쇠 스크롤(rAF, 감쇠 0.94/프레임)
   ④터치 이동 중 rAF로 프레임당 반영(이벤트 폭주에도 부드럽게). 휠 경로는 v902 그대로. */
(function(){
'use strict';
if(window.__RA_LAB_SCROLLFIX) return; window.__RA_LAB_SCROLLFIX=1;
var SENS=1.35, FRICTION=0.94, MAXV=3800;
function scrollerFor(t,ov){
  var el=t;
  while(el&&el!==ov){
    try{ var cs=getComputedStyle(el);
      if((cs.overflowY==='auto'||cs.overflowY==='scroll')&&el.scrollHeight>el.clientHeight+2) return el; }catch(e){}
    el=el.parentElement; }
  try{ if(ov.scrollHeight>ov.clientHeight+2) return ov; }catch(e){}
  return null;
}
function bind(){
  var ov=document.getElementById('overlay-skill'); if(!ov) return false;
  if(ov.__raWheelFix) return true; ov.__raWheelFix=1;
  ov.addEventListener('wheel',function(e){
    try{
      if(ov.classList.contains('hidden')) return;
      var sc=scrollerFor(e.target,ov); if(!sc) return;
      if(!e.deltaY) return;
      e.preventDefault();
      sc.scrollTop+=e.deltaY;
    }catch(e2){}
  },{passive:false});
  /* v905 터치: 이동량 누적 → rAF 프레임 반영 + 속도 추적 → touchend 관성 */
  var active=false, lastY=0, pend=0, raf=0, sc=null, v=0, lastT=0, lastMoveT=0;
  var samples=[];
  function flush(){
    raf=0;
    if(!sc||!pend) return;
    sc.scrollTop+=pend; pend=0;
  }
  function momentum(ts){
    if(!active&&sc){
      v*=FRICTION;
      if(Math.abs(v)<18){ v=0; sc=null; return; }
      try{ sc.scrollTop+=v/60; }catch(e){}
      requestAnimationFrame(momentum);
    }
  }
  ov.addEventListener('touchstart',function(e){
    try{
      if(ov.classList.contains('hidden')) return;
      var t=e.touches&&e.touches[0]; if(!t) return;
      active=true; lastY=t.clientY; pend=0; v=0; samples=[{y:t.clientY,t:performance.now()}];
      if(raf){ cancelAnimationFrame(raf); raf=0; }
      sc=scrollerFor(t.target,ov);
    }catch(e2){}
  },{passive:true});
  ov.addEventListener('touchmove',function(e){
    try{
      if(ov.classList.contains('hidden')||!active) return;
      var t=e.touches&&e.touches[0]; if(!t) return;
      if(!sc){ sc=scrollerFor(t.target,ov); if(!sc){ return; } }
      var now=performance.now();
      var d=(lastY-t.clientY)*SENS;
      if(Math.abs(d)<0.5) return;
      lastY=t.clientY;
      pend+=d;
      samples.push({y:t.clientY,t:now});
      while(samples.length>2&&now-samples[0].t>100) samples.shift();
      if(!raf) raf=requestAnimationFrame(flush);
    }catch(e2){}
  },{passive:false});
  function end(){
    try{
      if(!active) return;
      active=false;
      if(raf){ cancelAnimationFrame(raf); raf=0; }
      if(pend&&sc){ sc.scrollTop+=pend; pend=0; }
      /* 플릭 속도: 최근 100ms 이동량(px/s), 상한 클램프 */
      var now=performance.now();
      var win=samples.filter(function(s){ return now-s.t<=120; });
      if(win.length>=2&&sc){
        var dt=(now-win[0].t)/1000;
        if(dt>0.012){
          var px=0;
          for(var i=1;i<win.length;i++) px+=win[i-1].y-win[i].y;   /* 위로 밀면 + */
          v=Math.max(-MAXV,Math.min(MAXV,px/dt*SENS));
          if(Math.abs(v)>120) requestAnimationFrame(momentum);
        }
      }
      samples=[];
    }catch(e2){}
  }
  ov.addEventListener('touchend',end,{passive:true});
  ov.addEventListener('touchcancel',end,{passive:true});
  return true;
}
var n=0, boot=function(){ if(bind()) return; if(++n<80) setTimeout(boot,150); };
boot();
window.addEventListener('load',function(){ try{ bind(); }catch(e){} });
})();
