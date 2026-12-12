/* =====================================================================
   v807: 전투 배너 문구 정렬 자동 보정 — "엘릭서 만땅" 배너 3줄 고아 줄 수복
   ─ 증상 — 320px 에서 `💀 보스 토벌! 엘릭서 만땅 · 킬 +5` 가 3줄로 접히며
     마지막 줄에 `· 킬 +5` 조각만 남아 문구가 어긋나 보인다(실측 rects 3줄,
     마지막 줄 폭 29.6px).
   ─ 원인 — #banner 는 `word-break:keep-all` + `white-space:normal` 이라
     어절 단위로만 끊기는데, 좁은 폭에서 3줄이 되고 마지막 줄이 고아가 된다.
   ─ 조치 — ①`text-wrap:balance` 로 줄 길이 균형 ②표시 후 실제 줄 수를 재서
     3줄 이상이면 폰트를 단계적으로 줄여 **2줄 이내**로 맞춘다 ③줄 높이·최대폭 고정.
   ─ 배너는 여러 문구가 공용이므로 특정 문자열이 아니라 '줄 수'로 판정한다.
   ===================================================================== */
(function(){
  'use strict';
  if(window.__RA_BANNER_FIT) return; window.__RA_BANNER_FIT = 1;

  var MAX_LINES = 2;

  function style(){
    if(document.getElementById('ui-v807-ban')) return;
    var st=document.createElement('style'); st.id='ui-v807-ban';
    st.textContent =
      '#banner{text-wrap:balance !important;word-break:keep-all !important;'
      + 'line-height:1.2 !important;max-width:90vw !important;box-sizing:border-box !important;'
      + 'padding:0 4px !important}'
      + '@media (max-width:344px){#app #banner{font-size:19px !important}}';
    document.head.appendChild(st);
  }

  function fit(){
    var b=document.getElementById('banner');
    if(!b) return;
    var cs=getComputedStyle(b);
    if(parseFloat(cs.opacity||'0') < 0.05) return;      /* 숨김 상태면 측정 무의미 */
    var lh=parseFloat(cs.lineHeight)||20;
    var fs=parseFloat(cs.fontSize)||26;
    /* 원래 크기로 되돌린 뒤 3줄 이상이면 축소 */
    if(b.__raFs){ b.style.setProperty('font-size', b.__raFs+'px','important'); }
    else { b.__raFs=fs; }
    var guard=0;
    while(b.scrollHeight > lh*MAX_LINES+2 && guard<7){
      var cur=parseFloat(getComputedStyle(b).fontSize)||fs;
      var nxt=Math.max(14, Math.round((cur-1)*10)/10);
      if(nxt>=cur) break;
      b.style.setProperty('font-size', nxt+'px','important');
      lh=parseFloat(getComputedStyle(b).lineHeight)||lh;
      guard++;
    }
  }
  window.__raBannerFit=fit;

  function watch(){
    var b=document.getElementById('banner');
    if(!b || b.__raFitMo) return;
    b.__raFitMo=1;
    try{
      new MutationObserver(function(){ requestAnimationFrame(function(){ try{ fit(); }catch(e){} }); })
        .observe(b, {childList:true, characterData:true, subtree:true, attributes:true, attributeFilter:['class','style']});
    }catch(e){}
  }

  style();
  watch();
  try{ setTimeout(watch, 600); }catch(e){}
  try{ setInterval(function(){ try{ watch(); }catch(e){} }, 1500); }catch(e){}
  try{ window.addEventListener('resize', function(){ try{ fit(); }catch(e){} }); }catch(e){}

  window.__raBannerFitDiag = function(){
    var b=document.getElementById('banner'); if(!b) return {err:'no banner'};
    var cs=getComputedStyle(b), lh=parseFloat(cs.lineHeight)||20;
    var rg=document.createRange(); rg.selectNodeContents(b);
    var rects=[].slice.call(rg.getClientRects());
    return { txt:b.textContent, fs:cs.fontSize, lh:cs.lineHeight,
      lines:rects.length, lineH:Math.round(lh), scrollH:b.scrollHeight,
      lastLineW: rects.length? Math.round(rects[rects.length-1].width) : 0,
      fits2: b.scrollHeight <= lh*MAX_LINES+2,
      balanced: rects.length<2 || (Math.min.apply(null,rects.map(function(r){return r.width;})) /
                 Math.max.apply(null,rects.map(function(r){return r.width;})) > 0.45) };
  };
})();
