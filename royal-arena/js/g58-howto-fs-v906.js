/* v923: 게임방법 재구성 — 마크업·CSS(ui-v923, 문서 끝)가 자체 완결.
   런타임은 ①오버레이 불투명 배경 보장 ②구 장식 의사요소·#ra-inote 제거 ③실요소 타원 스캐너만 담당. */
(function(){
'use strict';
if(window.__RA_HOWTO_FS) return; window.__RA_HOWTO_FS=1;
function fix(){
  var ov=document.getElementById('overlay-info'); if(!ov) return false;
  var os=ov.style;
  os.setProperty('padding','0','important');
  os.setProperty('background','linear-gradient(180deg,#0B1424 0%,#070C16 100%)','important');
  if(!document.getElementById('ui-v908-style')){
    var st=document.createElement('style'); st.id='ui-v908-style';
    st.textContent='html body #app #overlay-info::before,html body #app #overlay-info::after,html body #app #overlay-info *:not(.g9-tip)::before,html body #app #overlay-info *:not(.g9-tip)::after{display:none !important;content:none !important}html body #app #overlay-info #ra-inote{display:none !important}';
    document.head.appendChild(st);
  }
  try{
    if(!ov.classList.contains('hidden')){
      var ref=ov.querySelector('.g9-frame')||ov;
      var br=ref.getBoundingClientRect();
      var els=document.querySelectorAll('body *');
      for(var i=0;i<els.length;i++){
        var el=els[i], r=el.getBoundingClientRect();
        if(r.width<40||r.width>160||r.height<6||r.height>44) continue;
        if(r.width<r.height*1.6) continue;
        if(r.bottom<br.top-26||r.top>br.top+24) continue;
        var cx=(r.left+r.right)/2;
        if(Math.abs(cx-(br.left+br.right)/2)>70) continue;
        var cs=getComputedStyle(el);
        if(cs.position!=='absolute'&&cs.position!=='fixed') continue;
        if(el.textContent&&el.textContent.trim()) continue;
        el.style.setProperty('display','none','important');
      }
    }
  }catch(e){}
  return true;
}
var n=0, boot=function(){ try{ fix(); }catch(e){} if(++n<240) setTimeout(boot,250); };
boot();
window.addEventListener('load',function(){ try{ fix(); }catch(e){} });
})();
