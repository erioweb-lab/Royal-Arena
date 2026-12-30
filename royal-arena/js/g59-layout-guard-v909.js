/* v923: 게임방법 레이아웃 가드 — 잘림 즉시 수복+박스 높이 균일화(g9-* 셀렉터). */
(function(){
'use strict';
if(window.__RA_LAYOUT_GUARD) return; window.__RA_LAYOUT_GUARD=1;
function audit(){
  try{
    var ov=document.getElementById('overlay-info');
    if(!ov||ov.classList.contains('hidden')) return;
    var fixes=[], ds=ov.querySelectorAll('.g9-card .g9-txt'), i;
    for(i=0;i<ds.length;i++){
      var el=ds[i], r=el.getBoundingClientRect();
      if(r.height>0&&r.height<el.scrollHeight-1){
        el.style.setProperty('max-height','none','important');
        el.style.setProperty('overflow','visible','important');
        fixes.push('clip:'+i);
      }
    }
    var grids=ov.querySelectorAll('.g9-steps, .g9-rules'), g;
    for(g=0;g<grids.length;g++){
      var steps=grids[g].querySelectorAll('.g9-card'), mh=0, hs=[], j;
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
