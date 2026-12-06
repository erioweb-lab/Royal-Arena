/* =====================================================================
   v750: 용암이 다리 위를 덮는 오류 — 최종 레이어 수복
   원인 — drawStatic()은 g13-map-themes(테마 소품)·g15-map-terrain(장애물)이 감싸고 있고,
          두 래퍼가 원본 뒤에 배경 캔버스(bgc)에 추가로 그린다. 특히 g13 props()는 용암 테마에서
          주황 글로우 선 6줄(rgba(255,150,60,.55), lineWidth 3)을 강 밴드 전폭에 그려
          다리 판자 위를 덮었다(v749의 다리 재도포보다 나중에 실행됨).
   조치 — 이 파일은 g13/g15 이후에 로드되어 drawStatic 체인의 가장 바깥을 감싼다.
          원본 체인이 끝난 뒤(= 테마 소품·장애물까지 모두 그려진 뒤) 다리를 배경 캔버스 최상위로 재도포.
   ===================================================================== */
(function(){
  if(window.__RA_BTOP) return; window.__RA_BTOP = 1;

  function repaint(){
    try{
      if(typeof BRIDGE_IM === 'undefined' || !BRIDGE_IM || !BRIDGE_IM.complete || !BRIDGE_IM.naturalWidth) return;
      if(typeof bgc === 'undefined' || !bgc) return;
      var g = bgc.getContext('2d');
      var T = (typeof TILE === 'number') ? TILE : 34;
      var R0 = (typeof RIVER_Y0 === 'number') ? RIVER_Y0 : 15;
      var bs = (typeof BSCALE === 'number') ? BSCALE : 2;
      var bd = (typeof BAND === 'number') ? BAND : 0;
      g.save();
      g.setTransform(bs, 0, 0, bs, bd * bs, 0);
      var bw = 1.6 * T, bh = BRIDGE_IM.naturalHeight / BRIDGE_IM.naturalWidth * bw;
      var list = (typeof BRIDGES !== 'undefined' && BRIDGES && BRIDGES.length) ? BRIDGES : [6.5, 11.5];
      for(var i=0;i<list.length;i++){
        /* 판자 아래 그림자 → 판자 순서로 그려 입체감 유지 */
        g.fillStyle = 'rgba(0,0,0,.20)';
        g.fillRect((list[i]-0.8)*T - 3, R0*T - 9, bw + 6, bh + 7);
        g.drawImage(BRIDGE_IM, (list[i]-0.8)*T, R0*T - 7, bw, bh);
      }
      g.restore();
    }catch(e){}
  }

  try{
    if(typeof drawStatic === 'function'){
      var __ds = drawStatic;
      drawStatic = function(){ var r = __ds.apply(null, arguments); repaint(); return r; };
    }
  }catch(e){}

  /* 테마 전환·화면 복귀 시에도 한 번 더(늦게 로딩된 배경 텍스처 대비) */
  try{ window.addEventListener('ra-theme-changed', function(){ setTimeout(repaint, 60); }); }catch(e){}
  window.__raBridgeTop = repaint;
})();
