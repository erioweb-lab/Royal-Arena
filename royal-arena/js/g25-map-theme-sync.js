/* =====================================================================
   v751: '다음 스테이지'를 눌러도 같은 지도(용암 협곡)로 다시 가는 오류
   원인 — 전투에 적용되는 지도는 두 갈래로 결정된다.
          · 진행/보상/보스:  ra_map_v1 (표시 인덱스) → __raMapIdx() → __raMAPS
          · 배경 테마:       ra_theme_v1 / S.theme
          이 둘이 어긋나면(예: v745 난이도 승격이 ra_map_v1 만 0으로 리셋하고 테마는 용암으로 남김,
          또는 이전 세션의 ra_theme_v1 잔존) 실제로는 용암을 플레이하는데 인덱스는 0이 되어
          '다음 스테이지'(=0+1=1)가 다시 용암을 가리킨다.
   조치 — 지도(ra_map_v1)를 단일 진실원으로 삼아 전투 시작 시 테마를 강제 동기화한다.
          표시 인덱스 → __raUnlock.dispToMap → __raMAPS[].id → 테마 별칭(MID) → S.theme/ra_theme_v1.
   ===================================================================== */
(function(){
  if(window.__RA_MTS) return; window.__RA_MTS = 1;

  var MID = {royal:'classic', frost:'ice', lava:'lava', waste:'wasteland', abyss:'abyss',
             sky:'sky', tomb:'tomb', dusk:'dusk', divine:'divine'};   /* v877: 별칭 폐지 — 천공·묘지·황혼·신계 4지도가 각자 테마(팔레트·존·원소·지형)로 렌더 */

  function mapIdx(){ try{ return (typeof __raMapIdx==='function') ? __raMapIdx() : 0; }catch(e){ return 0; } }
  function mapObj(){ try{ return __raMAPS[mapIdx()] || null; }catch(e){ return null; } }

  /* 지도 id → 실제 테마 키(존재하는 것만) */
  function themeOf(){
    var m = mapObj(); if(!m) return null;
    var t = MID[m.id] || m.id;
    try{ if(typeof THEMES==='object' && THEMES && THEMES[t]) return t; }catch(e){}
    try{ if(typeof THEMES==='object' && THEMES && THEMES[m.id]) return m.id; }catch(e){}
    return null;
  }

  /* v751b: 지도 키가 사라졌는데 테마만 남은 경우(프로필 mp 복원 등이 ra_map_v1 을 remove) —
     테마에서 표시 인덱스를 역추론해 되살린다. 그러지 않으면 로얄(0)을 플레이하면서 화면은 용암이 되어
     '다음 스테이지'가 다시 용암으로 간다. */
  function inferMapFromTheme(){
    try{
      if(localStorage.getItem('ra_map_v1') !== null) return false;
      var th = localStorage.getItem('ra_theme_v1'); if(!th) return false;
      var list = (window.__raMAPS || []);
      var best = -1;
      for(var i=0;i<list.length;i++){
        var mid = MID[list[i].id] || list[i].id;
        if(mid === th){ best = i; break; }
      }
      if(best < 0) return false;
      /* __raMAPS 인덱스 → 표시 인덱스(dispToMap 의 역방향) */
      var disp = best;
      try{
        if(window.__raUnlock && __raUnlock.dispToMap){
          for(var d=0; d<list.length; d++){ if(__raUnlock.dispToMap(d) === best){ disp = d; break; } }
        }
      }catch(e){}
      localStorage.setItem('ra_map_v1', String(disp));
      return true;
    }catch(e){ return false; }
  }

  function sync(force){
    try{
      inferMapFromTheme();
      var t = themeOf(); if(!t) return false;
      var changed = false;
      if(typeof S !== 'undefined' && S && S.theme !== t){ S.theme = t; changed = true; }
      var cur = null; try{ cur = localStorage.getItem('ra_theme_v1'); }catch(e){}
      if(cur !== t){ try{ localStorage.setItem('ra_theme_v1', t); }catch(e){} changed = true; }
      /* 지도 행의 sel 표시도 실제 지도와 일치시킨다 */
      try{
        var d = mapIdx();
        var bs = document.querySelectorAll('.theme-row .t-btn');
        for(var i=0;i<bs.length;i++){
          var isSel = false;
          try{ isSel = (window.__raUnlock && __raUnlock.dispIdx) ? (__raUnlock.dispIdx(bs[i]) === parseInt(localStorage.getItem('ra_map_v1')||'0',10)) : false; }catch(e2){}
          if(bs[i].classList.contains('sel') !== isSel) bs[i].classList.toggle('sel', isSel);
        }
      }catch(e){}
      if(changed && force !== 'quiet'){ try{ if(typeof drawStatic==='function') drawStatic(); }catch(e){} }
      return changed;
    }catch(e){ return false; }
  }

  /* 전투 시작 시 테마 동기화 — 어떤 경로로 시작해도 지도와 배경이 어긋나지 않게 */
  try{
    if(typeof startMatch === 'function'){
      var __sm = startMatch;
      startMatch = function(){ try{ sync(false); }catch(e){} return __sm.apply(this, arguments); };
    }
  }catch(e){}

  window.__raMapThemeSync = sync;
  window.__raMapThemeNow = themeOf;
  window.__raMapName = function(){ var m = mapObj(); return m ? m.name : ''; };

  /* 부팅 직후 1회 + 화면 복귀 시 */
  try{ sync(false); }catch(e){}
  try{ setTimeout(function(){ sync(false); }, 900); }catch(e){}
  try{ document.addEventListener('visibilitychange', function(){ if(!document.hidden) sync(false); }); }catch(e){}
})();
