/* =====================================================================
   v737: 지도 잠금을 프로필 단위로 분리 (map progress per profile)
   배경 — profSnapshot()/profApply()가 tro·wins·sp·sk·rel 만 다뤄서
          지도 해금 키(ra_map_clear_d*)가 전역으로 공유됐다.
          → 프로필을 바꿔도 같은 지도가 열려 있었다.
   조치 — 지도 진행 키를 프로필 버킷(ra_prof_<이름>)의 `mp` 필드로 스냅샷/복원.
   g2-sprite-assets.js는 수정하지 않고 공개 함수만 감싼다(중복 정의 파일이라 직접 편집 위험).
   ===================================================================== */
(function(){
  if(window.__RA_MAPPROF) return; window.__RA_MAPPROF = 1;

  /* 지도 해금·선택과 직결된 키 전체 */
  var MK = ['ra_map_v1','ra_diff_v1','ra_map_clear_v1','ra_map_clear_d0','ra_map_clear_d1','ra_map_clear_d2',
            'ra_diff_clear_v1','ra_map_seen_v1','ra_sp_cleared_v1','ra_cardxp_v1','ra_cards_v1'];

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

  /* ---- 2) 적용 시 mp 복원 ---- */
  var _apply = window.profApply;
  window.profApply = function(n){
    try{ if(_apply) _apply(n); }catch(e){}
    var b = bucket(n);
    /* mp 가 없는 옛 버킷은 '현재 전역값'을 그 프로필의 시작점으로 승격(진행도 소실 방지) */
    if(!b || !b.mp){
      var cur = grab();
      var s2 = b || {tro:0,wins:0,sp:{sp:0,total:0},sk:{},rel:''};
      s2.mp = cur; storeBucket(n, s2);
      b = s2;
    }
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
      put({});                                   /* 현재 화면의 지도 진행을 0으로 */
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
    var before = active();
    var ok = false;
    try{ ok = _rename ? _rename(n) : false; }catch(e){ ok=false; }
    if(ok){
      /* g2가 버킷을 복사하므로 mp도 함께 넘어간다. 방어적으로 한 번 더 확인 */
      try{
        var nm = String(n||'').trim().slice(0,12);
        var s = window.profSnapshot(); storeBucket(nm, s);
      }catch(e){}
      repaintMaps();
    }
    return ok;
  };

  /* ---- 6) 삭제 시 버킷 정리는 g2가 처리 ---- */

  /* ---- 7) 최초 1회 마이그레이션: 기존 프로필에 현재 진행도 부여 ---- */
  try{
    if(localStorage.getItem('ra_map_prof_mig_v1')!=='1'){
      var d = db(), cur = grab(), ls = d.list || ['지휘관'];
      for(var i=0;i<ls.length;i++){
        var b = bucket(ls[i]);
        if(!b) b = {tro:0,wins:0,sp:{sp:0,total:0},sk:{},rel:''};
        if(!b.mp) b.mp = cur;
        storeBucket(ls[i], b);
      }
      localStorage.setItem('ra_map_prof_mig_v1','1');
    }
  }catch(e){}

  /* ---- 디버그/검증용 ---- */
  window.__raMapProf = {
    keys: MK.slice(),
    active: active,
    grab: grab,
    put: put,
    bucketOf: function(n){ return bucket(n); }
  };
})();
