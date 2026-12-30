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
  os.setProperty('background','linear-gradient(180deg,#0B1424 0%,#070C16 100%)','important');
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
  bs.setProperty('justify-content','flex-start','important');
  bs.setProperty('row-gap','8px','important');
  bs.setProperty('box-sizing','border-box','important');
  if(btn){
    var s2=btn.style;
    s2.setProperty('position','static','important');
    s2.setProperty('margin-top','14px','important');
    s2.setProperty('flex-shrink','0','important');
    s2.setProperty('width','100%','important');
    s2.setProperty('min-height','52px','important');
    /* v910: 다른 닫기 버튼들(btn-hof-close 등)과 동일 플라크 아트 스킨 */
    s2.setProperty('background','linear-gradient(180deg,rgba(14,24,46,.42),rgba(8,14,28,.55)),url("assets/ra_btn_plaque.webp") center/cover no-repeat','important');
    s2.setProperty('background-size','auto,100% 100%','important');
    s2.setProperty('color','#f2f6ff','important');
    s2.setProperty('-webkit-text-fill-color','#f2f6ff','important');
    s2.setProperty('font-weight','800','important');
    s2.setProperty('font-size','17px','important');
    s2.setProperty('text-shadow','0 1px 2px rgba(0,0,0,.85)','important');
    s2.setProperty('border','1px solid #c89b3c','important');
    s2.setProperty('border-radius','14px','important');
    s2.setProperty('box-shadow','0 4px 14px rgba(0,0,0,.55)','important');
  }
  /* v908: 상단 빈 타원 장식 제거 — 런타임 스타일(문서 최후)로 의사요소 커버 */
  if(!document.getElementById('ui-v908-style')){
    var st=document.createElement('style'); st.id='ui-v908-style';
    st.textContent='html body #app #overlay-info::before,html body #app #overlay-info::after,html body #app #overlay-info .info-box::before,html body #app #overlay-info .info-box::after,html body #app #overlay-info .info-title::before,html body #app #overlay-info .info-title::after,html body #app #overlay-info *:not(.t-note)::before,html body #app #overlay-info *:not(.t-note)::after{display:none !important;content:none !important}html body #app #overlay-info #ra-inote{display:none !important}';
    document.head.appendChild(st);
  }
  /* v912: 실요소 타원 자동 감지·제거 — 박스 상단 중앙의 납작한 빈 장식 요소(소자 불문) */
  try{
    if(!ov.classList.contains('hidden')){
      var br=box.getBoundingClientRect();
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
  var hw2=ov.querySelector('.hw-grid.hw2'); if(hw2) hw2.style.setProperty('margin-bottom','6px','important');
  /* v916: 빈 공간 흡수 — 테두리 프레임(hw-grid)이 남는 세로 공간만큼 상하 확장, 내부 행 균등 분산.
     grid의 align-content:space-evenly로 행 간격 분산(스크롤 컨테이너 아님 → 오버플로 함정 무관,
     내용이 늘면 프레임이 content까지 성장(min-height:auto)해 도달성 게이트 유지). */
  var grs=ov.querySelectorAll('.hw-grid'), gi;
  for(gi=0;gi<grs.length;gi++){
    var gs=grs[gi].style;
    gs.setProperty('flex','1 1 auto','important');
    gs.setProperty('align-content','space-evenly','important');
    gs.setProperty('min-height','fit-content','important');
  }
  /* v917: 팁 바·제목은 flex 축소 금지 — 축소되면 텍스트 하단이 잘림(620px 실기기 유효 높이 실증) */
  var tn=ov.querySelector('.t-note'); if(tn) tn.style.setProperty('flex-shrink','0','important');
  var ttl=ov.querySelector('.info-title'); if(ttl) ttl.style.setProperty('flex-shrink','0','important');
  /* v919: 카드 하단 패딩 — 실기기 한글 폰트 메트릭(헤드리스보다 큼) 대응. 텍스트와 카드·프레임
     하단 라인 사이 여유를 보장해 폰트 차이로 인한 수평 절단을 구조적으로 방지 */
  var ds=ov.querySelectorAll('.step .d'), di;
  for(di=0;di<ds.length;di++){ ds[di].style.setProperty('line-height','1.22','important'); }
  var steps=ov.querySelectorAll('.step'), si;
  for(si=0;si<steps.length;si++){ steps[si].style.setProperty('padding-bottom','5px','important'); steps[si].style.setProperty('padding-top','4px','important'); }
  /* v915: 상한형 유연 스페이서 — 오버플로 시 0으로 붕괴(도달성), 여유 시 최대 120px씩만 흡수(빈 공간 상한) */
  var mk=function(id,ref){ var el=document.getElementById(id);
    if(!el){ el=document.createElement('div'); el.id=id; ref.parentNode.insertBefore(el, ref.nextSibling); }
    var es=el.style;
    es.setProperty('flex','1 1 0','important'); es.setProperty('max-height','120px','important'); es.setProperty('min-height','0','important');
    return el; };
  if(hw2) mk('v915-sp1', hw2);
  if(btn) mk('v915-sp2', btn);
  /* v918: 푸터 외부 고정 — 버튼을 스크롤 영역 밖으로 분리. 실기기에서만 버튼 소실(픽셀 검증 확정,
     헤드리스 780/700/620 모두 재현 불가) — 원인 미재현 결함은 구조 전환으로 실패 가능성을 제거한다. */
  if(box.dataset.v918!=='1'){
    box.dataset.v918='1';
    var wrap=document.createElement('div'); wrap.id='v918-scroll';
    var kids=Array.prototype.slice.call(box.childNodes), k;
    for(k=0;k<kids.length;k++){ if(kids[k]===btn) continue; wrap.appendChild(kids[k]); }
    if(btn) box.insertBefore(wrap, btn); else box.appendChild(wrap);
  }
  var wr=document.getElementById('v918-scroll');
  if(wr){ var ws=wr.style;
    ws.setProperty('flex','1 1 auto','important');
    ws.setProperty('min-height','0','important');
    ws.setProperty('overflow-y','auto','important');
    ws.setProperty('display','flex','important');
    ws.setProperty('flex-direction','column','important');
    ws.setProperty('box-sizing','border-box','important');
    ws.setProperty('padding-bottom','12px','important');
  }
  box.style.setProperty('overflow-y','hidden','important');
  return true;
}
var n=0, boot=function(){ try{ fix(); }catch(e){} if(++n<120) setTimeout(boot,250); };
boot();
window.addEventListener('load',function(){ try{ fix(); }catch(e){} });
})();
