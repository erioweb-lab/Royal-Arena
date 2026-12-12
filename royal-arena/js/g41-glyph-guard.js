/* =====================================================================
   v802: 글리프 결손 가드 — '배틀 시작' 버튼의 흰 사각형(토푸) 수복
   ─ 증상(v795 이후 3회 보고) — `#btn-start`의 '배'·'틀' 두 글자가 흰 사각형
     블록으로 뭉개짐. '시작'은 정상.
   ─ 원인(실측) — 이 요소만 폰트가 `"Black Han Sans", Jua, "Noto Sans KR"`
     체인인데, 해당 웹폰트가 U+BC30(배)·U+D2C0(틀) 글리프를 채워진 사각형으로
     렌더한다(document.fonts.check는 true를 돌려줘 감지 불가 → 폰트 교체·대체
     폰트로는 재현되지 않고 실제 픽셀에서만 드러남). 같은 체인에서
     'Noto Sans KR' / 시스템 sans는 4글자 모두 정상.
   ─ 조치 — Black Han Sans를 쓰는 요소 중 텍스트에 결손 코드포인트가 있으면
     그 요소만 Noto/시스템 스택으로 인라인 !important 전환. 폰트 파일 교체·
     셸 CSS 수정 없이 해당 요소에만 국소 적용한다.
   ===================================================================== */
(function(){
  'use strict';
  if(window.__RA_GLYPH_GUARD) return; window.__RA_GLYPH_GUARD = 1;

  /* 실측으로 확인된 결손 코드포인트 — 추가 발견 시 여기에만 넣는다 */
  var BAD = ['\uBC30' /* 배 */, '\uD2C0' /* 틀 */];
  var SAFE = "'Noto Sans KR','Pretendard Variable','Malgun Gothic','Apple SD Gothic Neo',sans-serif";

  function hasBad(t){ if(!t) return false; for(var i=0;i<BAD.length;i++){ if(t.indexOf(BAD[i])>=0) return true; } return false; }
  function usesBlack(el){ try{ return /Black Han Sans/.test(getComputedStyle(el).fontFamily||''); }catch(e){ return false; } }

  var fixed = [];
  /* 요소가 '직접' 소유한 텍스트 노드에 결손 코드포인트가 있는지 — 자식(img 등)은 무시 */
  function ownBad(el){
    var n = el.childNodes; if(!n) return false;
    for(var i=0;i<n.length;i++){ if(n[i].nodeType===3 && hasBad(n[i].nodeValue||'')) return true; }
    return false;
  }
  function guard(){
    var all = document.querySelectorAll('#screen-title *, [id^="overlay-"] *, #app *');
    for(var i=0;i<all.length;i++){
      var el = all[i];
      if(el.tagName==='IMG'||el.tagName==='SVG'||el.tagName==='CANVAS') continue;
      if(!ownBad(el)) continue;                        /* v802b: 자식 유무가 아니라 텍스트 노드 소유로 판정 */
      var t = (el.textContent||'').trim();
      if(!t) continue;
      if(!usesBlack(el)) continue;
      try{
        el.style.setProperty('font-family', SAFE, 'important');
        el.style.setProperty('font-weight', '900', 'important');
        el.style.setProperty('letter-spacing', '-0.2px', 'important');
        if(fixed.indexOf(el)<0) fixed.push(el);
      }catch(e){}
    }
  }

  function run(){ try{ guard(); }catch(e){} }

  /* 정적 마크업 + 동적 재기록(프로필/HOF/결과 화면) 양쪽 대응 */
  try{ run(); }catch(e){}
  try{ setTimeout(run, 300); }catch(e){}
  try{ setTimeout(run, 1200); }catch(e){}
  try{ setTimeout(run, 2600); }catch(e){}
  try{
    if(window.MutationObserver){
      var mo = new MutationObserver(function(){ if(mo.__q) return; mo.__q = 1; setTimeout(function(){ mo.__q = 0; run(); }, 80); });
      mo.observe(document.body, {childList:true, subtree:true, characterData:true});
    }
  }catch(e){}

  window.__raGlyphGuardDiag = function(){
    var b = document.getElementById('btn-start');
    if(!b) return {err:'no btn'};
    var s = getComputedStyle(b), r = b.getBoundingClientRect();
    return { ff:s.fontFamily, fw:s.fontWeight, fs:s.fontSize, ls:s.letterSpacing, color:s.color,
      rect:{w:Math.round(r.width),h:Math.round(r.height)},
      txt:b.textContent.trim(),
      clipX: b.scrollWidth > b.clientWidth + 2,
      fixed: fixed.length };
  };
})();
