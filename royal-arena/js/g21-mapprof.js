/* =====================================================================
   v738: 지도 잠금을 프로필 단위로 분리 (map progress per profile)
   배경 — profSnapshot()/profApply()가 tro·wins·sp·sk·rel 만 다뤄서
          지도 해금 키(ra_map_clear_d*)가 전역으로 공유됐다. 게다가 g2의
          __raWipeMapProgress()는 ra_map_clear_v1(레거시)만 지우고 v510
          사다리 키(ra_map_clear_d0/d1/d2)는 남겨서, 프로필을 새로 만들어도
          지도가 전부 열려 있었다(트로피 0 + 9맵 해금 = 이 증상).
   조치 — 지도 진행 키를 프로필 버킷(ra_prof_<이름>)의 `mp` 필드로 스냅샷/복원.
          g2-sprite-assets.js는 중복 정의 파일이라 직접 편집하지 않고 공개 함수만 감싼다.
   v738 수정점
     1) profApply: mp 없는 버킷을 '현재 전역값'으로 승격하던 로직 제거
        (프로필 전환 시 이전 프로필의 진행도가 새 프로필로 복사되던 원인) → 빈 값으로 시작.
     2) 마이그레이션 v2 — v737이 모든 프로필에 전역 진행도를 복사한 오염을 수복.
        · 한 번도 이긴 적 없는 프로필(tro=0 && wins=0)의 지도 잠금 키는 초기화
        · 비활성 프로필의 mp가 현재 전역과 완전히 같은 경우(브로드캐스트 사본)도 초기화
        · 활성 프로필은 전역 진행도가 진실원이므로 유지
   ===================================================================== */
(function(){
  if(window.__RA_MAPPROF) return; window.__RA_MAPPROF = 1;

  /* 지도 해금·선택과 직결된 키 전체(스냅샷/복원 단위) */
  var MK = ['ra_map_v1','ra_diff_v1','ra_map_clear_v1','ra_map_clear_d0','ra_map_clear_d1','ra_map_clear_d2',
            'ra_diff_clear_v1','ra_map_seen_v1','ra_sp_cleared_v1','ra_cardxp_v1','ra_cards_v1'];
  /* 그중 '지도 잠금'을 직접 결정하는 키 — 오염 수복 시 이 키들만 지운다 */
  var LOCK = ['ra_map_v1','ra_diff_v1','ra_map_clear_v1','ra_map_clear_d0','ra_map_clear_d1','ra_map_clear_d2',
              'ra_diff_clear_v1','ra_map_seen_v1','ra_sp_cleared_v1'];

  function key(n){ return 'ra_prof_' + encodeURIComponent(n); }
  function db(){ try{ return JSON.parse(localStorage.getItem('ra_profiles_v1')||'null') || {list:['지휘관'],active:'지휘관'}; }catch(e){ return {list:['지휘관'],active:'지휘관'}; } }
  function active(){ try{ if(typeof profActive==='function') return profActive(); }catch(e){} var d=db(); return d.active||(d.list&&d.list[0])||'지휘관'; }
  function bucket(n){ try{ return JSON.parse(localStorage.getItem(key(n))||'null'); }catch(e){ return null; } }
  function storeBucket(n,s){ try{ localStorage.setItem(key(n), JSON.stringify(s)); }catch(e){} }

  function grab(){
    var o={};
    for(var i=0;i<MK.length;i++){ var k=MK[i], v=null; try{ v=localStorage.getItem(k); }catch(e){}
      if(v!==null && v!==undefined) o[k]=v; }
    return o;
  }
  function put(o){
    o = o || {};
    for(var i=0;i<MK.length;i++){ var k=MK[i];
      try{
        if(o[k]!==undefined && o[k]!==null) localStorage.setItem(k, o[k]);
        else localStorage.removeItem(k);
      }catch(e){}
    }
  }
  /* 버킷 mp 에서 지도 잠금 키만 제거(카드/경험치는 보존) */
  function stripLock(mp){
    mp = mp || {};
    for(var i=0;i<LOCK.length;i++){ delete mp[LOCK[i]]; }
    return mp;
  }
  function isEmptyMp(mp){
    if(!mp) return true;
    for(var i=0;i<LOCK.length;i++){ if(mp[LOCK[i]]!==undefined && mp[LOCK[i]]!==null) return false; }
    return true;
  }

  /* ---- 지도 UI 재그리기(존재하는 함수만 방어적으로 호출) ---- */
  function repaintMaps(){
    var names=['__raMapRender','renderMaps','syncMapButtons','paintMaps','buildMaps','syncMapChip','syncTitleMap'];
    for(var i=0;i<names.length;i++){ try{ if(typeof window[names[i]]==='function'){ window[names[i]](); } }catch(e){} }
    try{ document.dispatchEvent(new CustomEvent('ra:profile-changed')); }catch(e){}
  }

  /* ---- 1) 스냅샷에 mp 포함 ---- */
  var _snap = window.profSnapshot;
  window.profSnapshot = function(){
    var s = {};
    try{ s = _snap ? (_snap()||{}) : {}; }catch(e){ s = {}; }
    s.mp = grab();
    return s;
  };

  /* ---- 2) 적용 시 mp 복원 (없으면 빈 값 = 잠금 상태로 시작) ---- */
  var _apply = window.profApply;
  window.profApply = function(n){
    try{ if(_apply) _apply(n); }catch(e){}
    var b = bucket(n);
    if(!b) b = {tro:0,wins:0,sp:{sp:0,total:0},sk:{},rel:''};
    if(!b.mp){ b.mp = {}; storeBucket(n, b); }
    put(b.mp);
    repaintMaps();
  };

  /* ---- 3) 저장(동기화)도 mp 포함 ---- */
  window.profSync = function(){
    try{ var n = active(); storeBucket(n, window.profSnapshot()); }catch(e){}
  };

  /* ---- 4) 신규 프로필 = 지도 잠금 초기 상태 ---- */
  var _new = window.profNew;
  window.profNew = function(n){
    var nm = String(n||'').trim().slice(0,12);
    var ok = false;
    try{ ok = _new ? _new(n) : false; }catch(e){ ok = false; }
    if(ok){
      put({});                                   /* 현재 화면의 지도 진행을 0으로(d0/d1/d2 포함) */
      var s = {}; try{ s = window.profSnapshot(); }catch(e){ s={}; }
      s.mp = grab();                             /* 빈 mp */
      storeBucket(nm, s);
      repaintMaps();
    }
    return ok;
  };

  /* ---- 5) 이름 변경 시 버킷(진행도) 이전 ---- */
  var _rename = window.profRename;
  window.profRename = function(n){
    var ok = false;
    try{ ok = _rename ? _rename(n) : false; }catch(e){ ok=false; }
    if(ok){
      try{
        var nm = String(n||'').trim().slice(0,12);
        var s = window.profSnapshot(); storeBucket(nm, s);
      }catch(e){}
      repaintMaps();
    }
    return ok;
  };

  /* ---- 6) 삭제 시 버킷 정리는 g2가 처리 ---- */

  /* ---- 7) 마이그레이션 v2: v737 브로드캐스트 오염 수복 ---- */
  function migrateV2(repairOnly){
    var broadcast = (localStorage.getItem('ra_map_prof_mig_v2')!=='1') && !repairOnly;
    var d = db(), a = (d.active||'지휘관'), ls = (d.list||[a]).slice();
    if(ls.indexOf(a)<0) ls.push(a);
    var live = grab(), liveS = JSON.stringify(live), changed = 0;
    var ltro = 0, lwins = 0;
    try{ ltro = parseInt(localStorage.getItem('ra_trophies_v1')||'0',10)||0; lwins = parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0; }catch(e){}
    for(var i=0;i<ls.length;i++){
      var nm = ls[i], b = bucket(nm);
      if(!b){ b = {tro:0,wins:0,sp:{sp:0,total:0},sk:{},rel:''}; }
      if(!b.mp) b.mp = {};
      var wins = (nm===a) ? lwins : (parseInt(b.wins||0,10)||0), stripped=false;
      if(wins === 0){
        /* 한 번도 이긴 적 없는 프로필은 지도를 깰 수 없다 → 잠금값은 전부 유입(오염) */
        if(!isEmptyMp(b.mp)){ b.mp = stripLock(b.mp); stripped=true; changed++; }
      } else if(broadcast && nm !== a && JSON.stringify(b.mp) === liveS){
        /* 승리는 있지만 진행도가 전역과 완전히 동일 = v737 브로드캐스트 사본 */
        b.mp = stripLock(b.mp); stripped=true; changed++;
      }
      if(nm === a && !stripped && isEmptyMp(b.mp) && !isEmptyMp(live)) b.mp = live;   /* 이긴 활성 프로필의 진행도 보존 */
      storeBucket(nm, b);
    }
    /* 활성 프로필의 (수복된) mp 를 전역에 반영 */
    var ab = bucket(a);
    if(ab && ab.mp) put(ab.mp);
    try{ localStorage.setItem('ra_map_prof_mig_v1','1'); localStorage.setItem('ra_map_prof_mig_v2','1'); }catch(e){}
    return changed;
  }
  /* 부팅 시 + 부팅 완료 후 한 번 더 — 다른 초기화 코드가 값을 덮어써도 잠금이 확정되도록 */
  try{ migrateV2(true); }catch(e){}
  try{ setTimeout(function(){ try{ migrateV2(true); repaintMaps(); }catch(e){} }, 2200); }catch(e){}
  try{ document.addEventListener('ra:profile-changed', function(){ try{ migrateV2(true); }catch(e){} }); }catch(e){}

  /* ---- 디버그/검증용 ---- */
  window.__raMapProf = {
    keys: MK.slice(),
    lockKeys: LOCK.slice(),
    active: active,
    grab: grab,
    put: put,
    bucketOf: function(n){ return bucket(n); },
    migrateV2: function(){ return migrateV2(false); }
  };
})();
