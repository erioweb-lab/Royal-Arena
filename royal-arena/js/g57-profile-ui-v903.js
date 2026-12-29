/* v903: 지휘관 프로필 UI 정리 — '복원' 버튼을 '닫기'로 전환(클릭 시 오버레이 닫힘),
   하단 별도 '닫기' 버튼 제거 → 패널이 스크롤 없이 표시됨. 활성 빌더가 다중 정의 파일이므로
   런타임 DOM 픽서로 처리(패널 재렌더 대응 MutationObserver).
   v903b: 멱등성 — 변환 버튼에 data-prf-close 태그, 재실행 시 태그 없는 '닫기'만 제거(자기 제거 방지). */
(function(){
'use strict';
if(window.__RA_PRF_UI_FIX) return; window.__RA_PRF_UI_FIX=1;
function fix(){
  var ov=document.getElementById('overlay-profile'); if(!ov) return false;
  var btns=Array.prototype.slice.call(ov.querySelectorAll('button'));
  var restore=null;
  for(var i=0;i<btns.length;i++){ if(btns[i].textContent.trim()==='복원'){ restore=btns[i]; break; } }
  if(restore){
    restore.textContent='닫기';
    restore.setAttribute('data-prf-close','1');
    restore.onclick=function(){ ov.classList.add('hidden'); };
  }
  for(var j=0;j<btns.length;j++){
    var b=btns[j];
    if(b.getAttribute('data-prf-close')==='1') continue;
    if(b.textContent.trim()==='닫기'){ b.parentNode&&b.parentNode.removeChild(b); }
  }
  return !!restore;
}
var n=0, boot=function(){ try{ fix(); }catch(e){} if(++n<120) setTimeout(boot,300); };
boot();
try{
  var mo=new MutationObserver(function(){ try{ fix(); }catch(e){} });
  var tryBind=function(){
    var ov=document.getElementById('overlay-profile');
    if(ov){ mo.observe(ov,{childList:true,subtree:true}); return; }
    setTimeout(tryBind,400);
  };
  tryBind();
}catch(e){}
})();
