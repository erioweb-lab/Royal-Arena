/* =====================================================================
   v804: 타이틀 화면 버튼 규격 통일 — 덱 1 / 덱 2 선택 버튼
   ─ 지시: "덱1 덱2의 버튼 크기는 다른버튼크기와동일하게해줘"
   ─ 원인(실측) — #deck-pick 이 자체 폭(320/298px)과 열 폭(156/145px)을
     따로 갖고 있어, 아래 2열 내비 버튼(#title-actions, 180/145×48)보다
     좁고 낮았다(156×42 vs 180×48).
   ─ 조치 — #deck-pick 을 내비 행과 같은 폭(100%)·2등분 열·8px 간격으로
     맞추고, .dkpick 높이를 48px로 올려 같은 규격으로 통일한다.
   ─ 셸/모듈이 인라인 !important 로 값을 쓰고 있으므로 여기서도 인라인
     !important 로 덮는다(프로필·HOF 아트와 동일 방식).
   ===================================================================== */
(function(){
  'use strict';
  if(window.__RA_TITLE_UNIFORM) return; window.__RA_TITLE_UNIFORM = 1;

  var H = 48;   /* 내비 버튼(#title-actions button)과 동일 높이 */

  function imp(el,o){ if(!el) return; for(var k in o){ try{ el.style.setProperty(k,o[k],'important'); }catch(e){} } }

  function apply(){
    var box = document.getElementById('deck-pick');
    if(!box) return false;
    imp(box, {
      'width':'100%','max-width':'none','box-sizing':'border-box',
      'display':'grid','grid-template-columns':'repeat(2,minmax(0,1fr))',
      'gap':'8px','column-gap':'8px','row-gap':'8px',
      'align-items':'stretch','justify-content':'stretch','margin':'0'
    });
    var picks = box.querySelectorAll('.dkpick');
    for(var i=0;i<picks.length;i++){
      imp(picks[i], {
        'width':'100%','max-width':'none','box-sizing':'border-box',
        'height':H+'px','min-height':H+'px','max-height':H+'px',
        'padding':'4px 8px','border-radius':'14px',
        'display':'flex','flex-direction':'column','align-items':'center','justify-content':'center',
        'line-height':'1.15'
      });
      var t = picks[i].querySelector('div:first-child');
      if(t) imp(t, {'font-size':'12.5px','line-height':'1.15','margin':'0'});
      var s = picks[i].querySelector('div:last-child');
      if(s) imp(s, {'font-size':'9.5px','line-height':'1.15','margin':'0'});
    }
    return true;
  }

  function run(){ try{ apply(); }catch(e){} }

  run();
  try{ setTimeout(run, 300); }catch(e){}
  try{ setTimeout(run, 1200); }catch(e){}
  try{ setTimeout(run, 2400); }catch(e){}
  try{
    if(window.MutationObserver){
      var q=0, mo=new MutationObserver(function(){ if(q) return; q=1; setTimeout(function(){ q=0; run(); },80); });
      mo.observe(document.body, {childList:true, subTree:true, subtree:true});
    }
  }catch(e){}

  window.__raTitleUniformDiag = function(){
    var box=document.getElementById('deck-pick'), nav=document.getElementById('btn-how');
    if(!box||!nav) return {err:'missing'};
    var R=function(e){ var r=e.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.left)}; };
    var picks=[].map.call(box.querySelectorAll('.dkpick'), function(e){ var m=R(e); m.txt=(e.textContent||'').trim().slice(0,10); return m; });
    return { vw:innerWidth, box:R(box), nav:R(nav), picks:picks,
      sameH: picks.every(function(p){ return p.h===R(nav).h; }),
      sameW: picks.every(function(p){ return Math.abs(p.w-R(nav).w)<=1; }) };
  };
})();
