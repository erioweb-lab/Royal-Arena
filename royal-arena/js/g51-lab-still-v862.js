/* royal-arena v862/v878 — 전술 연구소 ① +/− 조작 시 화면 동적효과(전이·애니메이션) 전면 정지
   ② 저장/닫기 후 브라우저 주소창(툴바)이 접힌 채 남고 화면 아래가 비던 문제 원복.
   지시: "전술연구소 플러스 마이너스시 화면동적효과 삭제, 저장하고 닫기를 누르면 주소창이 없어짐. 화면1로 유지"
   v878: rootReset 의 2px 스크롤 트릭(body height calc(100%+2px) + html overflow-y:auto + scrollTo(0,2)) 제거.
         이 트릭이 문서를 '스크롤 가능' 상태로 만들어 모바일 브라우저 주소창을 접히게 했고(저장 후 주소창消失),
         툴바가 접힌 동안 svh 기준 레이아웃(#app·#screen-battle)이 화면 아래를 비워 두던 빈 띠의 방아쇠였다.
         이제 루트 스크롤은 html{overflow:hidden} 로 원천 차단하고, ± 버튼은 touch-action 으로
         더블탭 줌·포커스 스크롤을 막는다. 레이아웃 높이는 index.html 에서 dvh 로 바뀌었다. */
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
    /* ② 루트 스크롤 원천 차단 — 문서에 스크롤 범위를 만들지 않는다(주소창 접힘 트리거 제거) */
    + 'html{overflow:hidden !important;overscroll-behavior:none !important}'
    + 'html body,html body #app{overscroll-behavior:none !important}'
    + 'html body #overlay-skill{overscroll-behavior:contain !important;-webkit-overflow-scrolling:auto !important}'
    + 'html body #overlay-skill .rpanel{overscroll-behavior:contain !important;-webkit-overflow-scrolling:auto !important}'
    /* ③ ± 연타 시 더블탭 줌·핀치로 화면이 움직이는 경로 차단(세로 스크롤은 허용) */
    + 'html body #overlay-skill *{overscroll-behavior:contain !important}'   /* v892: 내부 목록 스크롤 체이닝 → 툴바 접힘 차단 */
    + 'html body #overlay-skill{touch-action:pan-y !important}'
    + 'html body #overlay-skill button{touch-action:manipulation !important}';
  (document.head||document.documentElement).appendChild(st);
}

/* v878: 스크롤 트릭 없는 원복 — 남아 있는 루트 스크롤만 0으로 되돌리고 --vvh 를 재계산한다.
   (구 v862: body height calc(100%+2px) + html overflow-y:auto + scrollTo(0,2) → 문서가 스크롤되며 주소창이 접혔다) */
function rootReset(){
  try{
    var de=document.documentElement, b=document.body, vv=window.visualViewport;
    var y=Math.round(window.pageYOffset||de.scrollTop||b.scrollTop||0);
    var vTop=vv?Math.round(vv.offsetTop||0):0, vLeft=vv?Math.round(vv.offsetLeft||0):0;
    window.scrollTo(0,0); try{ de.scrollTop=0; b.scrollTop=0; }catch(e){}   /* v892: 무조건 원복 — 저장 후에도 툴바 복귀 유도 */
    window.__raLabResetCount=(window.__raLabResetCount||0)+1;   /* v892: G2 실측 카운터 */
    try{ if(typeof window.__vvh==='function') window.__vvh(); }catch(e){}
  }catch(e){}
}

/* v878: ± 버튼은 포커스를 남기지 않는다 — 포커스 스크롤·:focus 스타일로 인한 시야 이동을 막는다 */
function blurActive(){
  try{
    document.addEventListener('click', function(ev){
      try{
        var ov=document.getElementById('overlay-skill');
        if(!ov||!ov.contains(ev.target)) return;
        var a=document.activeElement;
        if(a&&a!==document.body&&ov.contains(a)&&a.blur) a.blur();
      }catch(e){}
    }, true);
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
  /* v892: 💾 저장 클릭 → 재렌더 후 80/450ms 에 원복 2회(저장만 하고 닫지 않는 경로 커버) */
  document.addEventListener('click',function(ev){
    try{ var t=ev.target; if(t&&t.closest&&t.closest('#btn-skill-save')){ setTimeout(rootReset,80); setTimeout(rootReset,450); } }catch(e){}
  },true);
}

css(); watch(); blurActive();
setTimeout(function(){ css(); watch(); }, 1200);
})();
