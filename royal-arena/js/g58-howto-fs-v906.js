/* v906: 게임방법 전체화면+확인 버튼 게임 아트 — 런타임 inline !important 적용.
   인라인 <style> 삽입(마크업 근처·문서 끝 모두)이 후발 스타일시트 덮어쓰기에 무효화되어
   이 코드베이스 검증 패턴(g55~g57 런타임 픽서)으로 전환. setProperty(...,'important')는
   모든 스타일시트 규칙보다 우위. 내용 삭제(중복 배너·상자)는 index.html 마크업에서 이미 수행. */
(function(){
'use strict';
if(window.__RA_HOWTO_FS) return; window.__RA_HOWTO_FS=1;
function fix(){
  var ov=document.getElementById('overlay-info'); if(!ov) return false;
  var box=ov.querySelector('.info-box'); if(!box) return false;
  var btn=document.getElementById('btn-info-close');
  var os=ov.style;
  os.setProperty('padding','0','important');
  os.setProperty('background','rgba(5,8,16,.92)','important');
  var bs=box.style;
  bs.setProperty('width','100vw','important');
  bs.setProperty('height','100dvh','important');
  bs.setProperty('max-height','none','important');
  bs.setProperty('border-radius','0','important');
  bs.setProperty('margin','0','important');
  bs.setProperty('padding','16px 14px calc(16px + env(safe-area-inset-bottom,0px))','important');
  bs.setProperty('overflow-y','auto','important');
  bs.setProperty('display','flex','important');
  bs.setProperty('flex-direction','column','important');
  bs.setProperty('justify-content','space-evenly','important');
  bs.setProperty('box-sizing','border-box','important');
  if(btn){
    var s2=btn.style;
    s2.setProperty('margin-top','12px','important');
    s2.setProperty('width','100%','important');
    s2.setProperty('min-height','52px','important');
    s2.setProperty('padding','13px 0','important');
    s2.setProperty('font-size','16px','important');
    s2.setProperty('border-radius','12px','important');
    s2.setProperty('border','2px solid #FFB300','important');
    s2.setProperty('color','#ffe9b0','important');
    s2.setProperty('font-weight','800','important');
    s2.setProperty('text-shadow','0 1px 3px rgba(0,0,0,.85),0 0 8px rgba(0,0,0,.6)','important');
    s2.setProperty('background','linear-gradient(rgba(10,14,26,.55),rgba(10,14,26,.75)),url("assets/ra_boss_royal.webp?v=906") center/cover no-repeat','important');
    s2.setProperty('box-shadow','0 4px 0 #1c2740,0 8px 16px rgba(0,0,0,.45)','important');
  }
  return true;
}
var n=0, boot=function(){ try{ fix(); }catch(e){} if(++n<120) setTimeout(boot,250); };
boot();
window.addEventListener('load',function(){ try{ fix(); }catch(e){} });
})();
