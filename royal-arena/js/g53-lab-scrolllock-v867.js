/* royal-arena v867 — 전술 연구소 +/− 클릭 시 화면이 움직이던 현상 제거.
   실측(라이브·로컬, rAF 프레임 기록): 탭 직후 g37 렌더가 #sk-grid 를 비우는 순간 scrollHeight 가 줄어
   #overlay-skill.scrollTop 이 300→127~151 로 클램프되고, 100~130ms 뒤에야 300 으로 돌아왔다(목록이 150~170px 튀었다).
   같은 순간 상단 SP 패널(#sk-sp)도 textContent 로 덮여 칩 레이아웃이 사라졌다가 g47 이 되돌리며 헤더가 출렁였다.
   조치: (1) 렌더 직전 #sk-grid 높이를 min-height 로 잠가 스크롤 범위를 유지한다.
         (2) 새 카드가 g47 아트로 완성되고 높이가 원래만큼 자란 뒤에만 잠금을 푼다(그 전에는 절대 풀지 않는다 —
             잠금을 풀어 레이아웃을 재면 그 순간 브라우저가 스크롤을 클램프한다).
         (3) g37 이 덮어쓴 #sk-sp 는 직전 DOM 스냅샷으로 즉시 복구(숫자 갱신은 g47 이 이어서 처리). */
(function(){
'use strict';
if(window.__RA_LAB_SCROLLLOCK) return; window.__RA_LAB_SCROLLLOCK=1;
function now(){ try{ return performance.now(); }catch(e){ return Date.now(); } }

function wrap(){
  if(window.__RA_SCROLLLOCK_WRAP) return;
  var base=window.renderSkillList; if(typeof base!=='function') return;
  window.__RA_SCROLLLOCK_WRAP=1;
  window.renderSkillList=function(){
    var ov=document.getElementById('overlay-skill'), box=document.getElementById('sk-grid'), sp=document.getElementById('sk-sp');
    var lock=null;
    try{
      if(ov && box && ov.scrollTop>0 && box.offsetHeight>0){
        lock={y:ov.scrollTop, h:box.offsetHeight};
        box.style.setProperty('min-height',lock.h+'px','important');
        box.style.setProperty('overflow-anchor','none','important');
      }
    }catch(e){ lock=null; }
    var gtr=null, gar=null, spH=0;
    /* v867b: #sk-sp 는 스냅샷 복구 대신 '높이만' 잠근다 — g37 이 textContent 로 덮어써 칩 레이아웃이 잠시 사라질 때
       헤더가 36px 줄어 목록이 위로 튀는 것을 막되, 숫자(보유 SP)는 새 값이 바로 보이게 한다(낡은 값 복구 금지). */
    try{ if(sp){ spH=sp.offsetHeight; if(spH>0) sp.style.setProperty('min-height',spH+'px','important'); } }catch(e){}
    try{ if(box){ gtr=box.style.getPropertyValue('grid-template-rows'); gar=box.style.getPropertyValue('grid-auto-rows'); } }catch(e){}
    var out;
    try{ out=base.apply(this,arguments); }
    catch(err){ if(lock){ try{ box.style.removeProperty('min-height'); }catch(e){} } try{ if(sp) sp.style.removeProperty('min-height'); }catch(e){} throw err; }
    /* 머리행 높이 고정: 재렌더 직후 g37 은 머리행을 18px 로 잡고 g47 이 곧 10px 로 되돌린다 — 그 사이 카드가
       5px 내려갔다 올라온다(프레임 실측 k0H 10→18→10). 직전 grid-template-rows 로 즉시 되돌려 고정한다. */
    try{ if(gtr && box.style.getPropertyValue('grid-template-rows')!==gtr){ box.style.setProperty('grid-template-rows',gtr,'important'); if(gar) box.style.setProperty('grid-auto-rows',gar,'important'); } }catch(e){}
    if(lock){
      try{ if(ov.scrollTop!==lock.y) ov.scrollTop=lock.y; }catch(e){}
      var ready=function(){
        try{
          var its=box.querySelectorAll('.sk-item'); if(!its.length) return true;
          return box.querySelectorAll('.ra-sk-ic').length>=its.length && box.querySelectorAll('.ra-sk-badge').length>=its.length;
        }catch(e){ return true; }
      };
      var natH=function(){   /* min-height 를 건드리지 않고 내용 높이를 잰다(잠금을 풀면 그 순간 클램프된다) */
        try{ var k=box.children; if(!k.length) return 0;
          var last=k[k.length-1];
          return Math.round(last.getBoundingClientRect().bottom - box.getBoundingClientRect().top); }catch(e){ return 0; }
      };
      var t0=now(), done=false, lastNat=-1, stable=0;
      var releaseSp=function(){   /* 칩이 돌아온 뒤에만 헤더 높이 잠금 해제 — 그 전에 풀면 헤더가 줄어 목록이 4~5px 튄다 */
        try{ if(!sp) return;
          if(sp.querySelector('.ra-sp-a')){ sp.style.removeProperty('min-height'); return; }
          setTimeout(function(){ try{ if(sp && (sp.querySelector('.ra-sp-a') || !sp.querySelector('.ra-sp-a'))) sp.style.removeProperty('min-height'); }catch(e){} }, 700);
        }catch(e){} };
      var release=function(){ done=true; try{ box.style.removeProperty('min-height'); }catch(e){} releaseSp(); try{ if(ov.scrollTop!==lock.y) ov.scrollTop=lock.y; }catch(e){} };
      var tick=function(){
        if(done) return;
        try{
          if(ov.scrollTop!==lock.y) ov.scrollTop=lock.y;
          var h=natH();
          if(ready() && h>=lock.h-1){ if(Math.abs(h-lastNat)<=1) stable++; else stable=0; lastNat=h; }
          else { stable=0; lastNat=h; }
          if(stable>=1){ release(); return; }
        }catch(e){ release(); return; }
        if(now()-t0>1500){ release(); return; }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      setTimeout(function(){ if(!done) release(); }, 2400);
    }
    if(!lock){ try{ if(spH>0) setTimeout(function(){ try{ if(sp) sp.style.removeProperty('min-height'); }catch(e){} }, 900); }catch(e){} }
    return out;
  };
}

var n=0, boot=function(){ wrap(); if(window.__RA_SCROLLLOCK_WRAP) return; if(++n<80) setTimeout(boot,120); };
boot();
try{ window.addEventListener('load', function(){ try{ wrap(); }catch(e){} }); }catch(e){}
})();
