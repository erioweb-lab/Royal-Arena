/* royal-arena v862 — 전술 연구소 ① +/− 조작 시 화면 동적효과(전이·애니메이션) 전면 정지
   ② 저장/닫기 후 브라우저 주소창(툴바)이 접힌 채 남는 문제 원복.
   지시: "전술연구소 플러스 마이너스시 화면동적효과 삭제, 저장하고 닫기를 누르면 주소창이 없어짐. 화면1로 유지" */
(function(){
'use strict';
if(window.__RA_LAB_STILL) return; window.__RA_LAB_STILL=1;

function css(){
  if(document.getElementById('ui-v862-labstill')) return;
  var st=document.createElement('style'); st.id='ui-v862-labstill';
  st.textContent =
    /* ① 연구소 안의 모든 전이·애니메이션 정지 — 저장 버튼 펄스(raSavePulse)·저장 팝/링(skfPop/skfRing)·
       카드 테두리 발광 전이(.18s)·버튼 transition:all·상태줄 페이드·눌림 스케일까지 전부 없앤다. */
    'html body #overlay-skill,html body #overlay-skill *,html body #overlay-skill *::before,html body #overlay-skill *::after{'
    + 'transition:none !important;animation:none !important;scroll-behavior:auto !important}'
    + 'html body #overlay-skill #btn-skill-save{animation:none !important;transform:none !important}'
    + 'html body #overlay-skill #btn-skill-save.ra-dirty{box-shadow:0 0 10px rgba(255,207,77,.6) !important}'
    + 'html body #overlay-skill #btn-skill-save:active{transform:none !important;filter:none !important}'
    + 'html body #sk-save-note{transition:none !important;transform:none !important}'
    /* ② 스크롤 체이닝·레거시 모멘텀 스크롤러 제거 — 안드로이드 크롬 주소창이 접히는 경로를 막는다 */
    + 'html body,html body #app{overscroll-behavior:none !important}'
    + 'html body #overlay-skill{overscroll-behavior:contain !important;-webkit-overflow-scrolling:auto !important}'
    + 'html body #overlay-skill .rpanel{overscroll-behavior:contain !important;-webkit-overflow-scrolling:auto !important}';
  (document.head||document.documentElement).appendChild(st);
}

/* 루트·비주얼 뷰포트 스크롤을 0으로 되돌리고, 안드로이드 크롬은 '위로 스크롤'에서만 주소창을 되돌리므로
   문서에 2px 스크롤 범위를 잠깐 만들어 위로 스크롤 → 주소창 복귀를 유도한 뒤 원상 복구한다. */
function rootReset(){
  try{
    var de=document.documentElement, b=document.body, vv=window.visualViewport;
    var y=Math.round(window.pageYOffset||de.scrollTop||b.scrollTop||0);
    var vTop=vv?Math.round(vv.offsetTop||0):0, vLeft=vv?Math.round(vv.offsetLeft||0):0;
    if(y||vTop||vLeft){ window.scrollTo(0,0); try{ de.scrollTop=0; b.scrollTop=0; }catch(e){} }
    var prevH=b.style.height, prevOv=de.style.overflowY;
    b.style.height='calc(100% + 2px)'; de.style.overflowY='auto';
    window.scrollTo(0,2); window.scrollTo(0,0);
    setTimeout(function(){ try{ b.style.height=prevH; de.style.overflowY=prevOv; window.scrollTo(0,0); }catch(e){} },80);
  }catch(e){}
}

function watch(){
  var ov=document.getElementById('overlay-skill');
  if(!ov){ setTimeout(watch,300); return; }
  if(ov.__raStillObs) return;
  var wasHidden=ov.classList.contains('hidden');
  var mo=new MutationObserver(function(){
    var hid=ov.classList.contains('hidden');
    if(hid===wasHidden) return;
    wasHidden=hid;
    try{ ov.scrollTop=0; }catch(e){}
    if(hid) rootReset();
  });
  mo.observe(ov,{attributes:true,attributeFilter:['class']});
  ov.__raStillObs=mo;
  /* 닫힌 뒤 툴바 상태가 바뀌면(리사이즈) 루트 스크롤이 남아 있을 때만 다시 원복 */
  window.addEventListener('resize',function(){
    try{ if(ov.classList.contains('hidden') && (window.pageYOffset||0)>0) rootReset(); }catch(e){}
  });
}

css(); watch();
setTimeout(function(){ css(); watch(); }, 1200);
})();
