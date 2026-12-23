/* royal-arena v864 — 전술 연구소 +/− 클릭 시 카드가 '민짜(회색)' 상태로 1~2프레임 노출되던 깜빡임 제거.
   원인(60fps 녹화 실측: 719·720 / 805·806 프레임):
     g37 렌더러가 #sk-grid 를 innerHTML='' 로 비우고 즉시 '민짜' 카드를 만든다.
     g47 아트 페인터는 MutationObserver(setTimeout 50ms) + 클릭 후 setTimeout 0/120ms 로
     50~120ms 뒤에야 아트 아이콘·배지·상태 배경을 입힌다.
     → 그 사이 1~2프레임(16~33ms) 동안 아트 없는 카드가 실제로 화면에 그려진다.
   조치: 렌더 직전 #sk-grid 를 그대로 복제해 같은 자리에 고정 오버레이로 덮는다.
     새 카드가 g47 아트로 완전히 입혀진 프레임(rAF 판정)에 오버레이를 같은 프레임에서 제거하므로
     사용자는 '이전 상태 → 새 상태'만 보고, 민짜 중간 상태는 그려지지 않는다. */
(function(){
'use strict';
if(window.__RA_LAB_NOFLICK) return; window.__RA_LAB_NOFLICK=1;
/* v864b: 오버레이(#overlay-skill, z-index:70)는 자체 스택 문맥을 만든다.
   고스트를 body 에 fixed 로 붙이면 z-index 8 이 오버레이 뒤로 들어가 아무것도 가리지 못했다(실측).
   → 고스트를 오버레이의 자식으로 넣고 absolute 로 스크롤 콘텐츠 좌표에 맞춘다(스크롤해도 같이 움직임). */
var CSS='#ra-skgrid-ghost{position:absolute;pointer-events:none;z-index:20;overflow:hidden}'
       +'#ra-skgrid-ghost,#ra-skgrid-ghost *{pointer-events:none!important;animation:none!important}';
function css(){ if(document.getElementById('ui-v864-ghost')) return;
  var s=document.createElement('style'); s.id='ui-v864-ghost'; s.textContent=CSS;
  (document.head||document.documentElement).appendChild(s); }

function now(){ try{ return performance.now(); }catch(e){ return Date.now(); } }

function wrap(){
  if(window.__RA_GHOST_WRAP) return;
  var base=window.renderSkillList; if(typeof base!=='function') return;
  window.__RA_GHOST_WRAP=1;
  window.renderSkillList=function(){
    var box=document.getElementById('sk-grid'), ov=document.getElementById('overlay-skill'), ghost=null;
    var wasHidden = !!(ov && ov.classList.contains('hidden'));   /* v864c: 연구소 '열기' 경로 판별 */
    try{
      if(box && ov && !ov.classList.contains('hidden') && box.querySelector('.sk-item')){
        var rc=box.getBoundingClientRect(), orc=ov.getBoundingClientRect();
        if(rc.width>10 && rc.height>10){
          ghost=document.createElement('div');
          ghost.id='ra-skgrid-ghost';
          ghost.setAttribute('aria-hidden','true');
          ghost.style.cssText='left:'+Math.round(rc.left-orc.left+ov.scrollLeft)+'px;'
            +'top:'+Math.round(rc.top-orc.top+ov.scrollTop)+'px;'
            +'width:'+Math.round(rc.width)+'px;height:'+Math.round(rc.height)+'px';
          var cl=box.cloneNode(true); cl.removeAttribute('id');
          cl.style.cssText='margin:0!important;width:100%!important;height:auto!important';
          ghost.appendChild(cl);
          ov.appendChild(ghost);
        }
      }
    }catch(e){ ghost=null; }
    var out;
    try{ out=base.apply(this,arguments); }
    catch(err){ if(ghost){ try{ ghost.remove(); }catch(e){} } throw err; }
    if(ghost){
      var gone=false;
      var kill=function(){ if(gone) return; gone=true; try{ ghost.remove(); }catch(e){} };
      var ready=function(){
        try{
          var items=box.querySelectorAll('.sk-item');
          if(!items.length) return true;
          return box.querySelectorAll('.ra-sk-ic').length>=items.length
              && box.querySelectorAll('.ra-sk-badge').length>=items.length;
        }catch(e){ return true; }
      };
      var t0=now();
      var step=function(){
        if(gone) return;
        if(ready()||now()-t0>380){ kill(); return; }
        requestAnimationFrame(step);
      };
      if(ready()) kill();
      else { requestAnimationFrame(step); setTimeout(kill,480); }
    }
    /* v864c: 여는 순간에도 민짜 카드가 50~120ms 노출된다(실측). 열기 경로에서는 아트가 입혀질 때까지
       오버레이를 잠시 닫아 두었다가 같은 프레임에 열어, 사용자는 완성된 화면만 본다. */
    if(wasHidden && !ghost && ov){
      var hold=true;
      try{
        queueMicrotask(function(){
          try{ if(!ov.classList.contains('hidden')){ ov.classList.add('hidden'); ov.__raHold=1; } }catch(e){}
        });
      }catch(e){ try{ ov.classList.add('hidden'); }catch(e2){} }
      var t1=now(), reveal=function(){
        if(!hold) return;
        var done=false;
        try{ var its=box?box.querySelectorAll('.sk-item'):[]; done = !its.length || (box.querySelectorAll('.ra-sk-ic').length>=its.length && box.querySelectorAll('.ra-sk-badge').length>=its.length); }catch(e){ done=true; }
        if(done || now()-t1>240){
          hold=false;
          try{ ov.classList.remove('hidden'); ov.__raHold=0; }catch(e){}
          return;
        }
        requestAnimationFrame(reveal);
      };
      requestAnimationFrame(reveal);
    }
    return out;
  };
}

css();
var n=0, boot=function(){ css(); wrap(); if(window.__RA_GHOST_WRAP) return; if(++n<80) setTimeout(boot,120); };
boot();
try{ window.addEventListener('load', function(){ try{ css(); wrap(); }catch(e){} }); }catch(e){}
})();
