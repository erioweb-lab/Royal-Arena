/* v909: 게임방법 레이아웃 가드 — 단위 레이아웃 검증 + 오류 자동수정.
   ① 잘림 텍스트(.step .d에서 scrollHeight 초과) 즉시 수복(max-height/overflow 해제)
   ② hw-grid 박스 높이 편차 감지 시 min-height 균일화(자동수정)
   ③ 감사 결과 window.__RA_LAYOUT_AUDIT 기록 — scripts/layout_check.py 단위 검증이 실측 */
(function(){
'use strict';
if(window.__RA_LAYOUT_GUARD) return; window.__RA_LAYOUT_GUARD=1;
function audit(){
  try{
    var ov=document.getElementById('overlay-info');
    if(!ov||ov.classList.contains('hidden')) return;
    var fixes=[], ds=ov.querySelectorAll('.step .d'), i;
    for(i=0;i<ds.length;i++){
      var el=ds[i], r=el.getBoundingClientRect();
      if(r.height>0&&r.height<el.scrollHeight-1){
        el.style.setProperty('max-height','none','important');
        el.style.setProperty('overflow','visible','important');
        fixes.push('clip:'+i);
      }
    }
    var grids=ov.querySelectorAll('.hw-grid'), g;
    for(g=0;g<grids.length;g++){
      var steps=grids[g].querySelectorAll('.step'), mh=0, hs=[], j;
      for(j=0;j<steps.length;j++){ var rr=steps[j].getBoundingClientRect(); hs.push(rr.height); if(rr.height>mh) mh=rr.height; }
      if(mh>0){
        var dev=0;
        for(j=0;j<steps.length;j++){
          var d2=mh-hs[j];
          if(d2>dev) dev=d2;
          if(d2>2) steps[j].style.setProperty('min-height',Math.ceil(mh)+'px','important');
        }
        if(dev>2) fixes.push('even:g'+g);
      }
    }
    window.__RA_LAYOUT_AUDIT={t:Date.now(),fixed:fixes.length,fixes:fixes.slice(0,6)};
  }catch(e){}
}
setInterval(audit,800);
window.addEventListener('load',audit);
})();
