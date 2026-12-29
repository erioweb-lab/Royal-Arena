/* v902: 전술연구소 스크롤 수복 — 실측(프레임): 오버레이 scrollTop 프로그래밍 설정은 유지되나
   실제 휠 입력이 스크롤을 만들지 못함(10회 휠 → scrollTop 불변, defaultPrevented 확인).
   조치: #overlay-skill 내 휠/터치 입력을 비침수(non-passive)로 가로채 대상 스크롤러에 확정 인계한다.
   대상 스크롤러는 이벤트 target에서 가장 가까운 overflow auto/scroll 조상, 없으면 오버레이 자체. */
(function(){
'use strict';
if(window.__RA_LAB_SCROLLFIX) return; window.__RA_LAB_SCROLLFIX=1;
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
  var ty=null;
  ov.addEventListener('touchstart',function(e){ try{ ty=(e.touches&&e.touches[0])?e.touches[0].clientY:null; }catch(e2){} },{passive:true});
  ov.addEventListener('touchmove',function(e){
    try{
      if(ov.classList.contains('hidden')||ty===null) return;
      var t=e.touches&&e.touches[0]; if(!t) return;
      var sc=scrollerFor(e.target,ov); if(!sc){ ty=null; return; }
      var d=ty-t.clientY;
      if(Math.abs(d)<2) return;
      e.preventDefault();
      sc.scrollTop+=d; ty=t.clientY;
    }catch(e2){}
  },{passive:false});
  ov.addEventListener('touchend',function(){ ty=null; },{passive:true});
  ov.addEventListener('touchcancel',function(){ ty=null; },{passive:true});
  return true;
}
var n=0, boot=function(){ if(bind()) return; if(++n<80) setTimeout(boot,150); };
boot();
window.addEventListener('load',function(){ try{ bind(); }catch(e){} });
})();
