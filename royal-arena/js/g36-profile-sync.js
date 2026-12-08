/* v770: 프로필 ↔ 덱·유물·보유카드·지도진행 연동 수복
   문제: profSnapshot()이 조정(tro)·승수·SP·스킬·유물만 저장 → 덱 슬롯·보유 카드·카드XP·
   지도 진행이 전 프로필에 공유됐다(프로필을 바꿔도 덱·유물이 그대로).
   해결: 프로필 버킷에 '진행 키 집합'을 통째로 저장·복원한다. */
(function(){
  'use strict';
  if(typeof profKey!=='function'||typeof profDb!=='function'||typeof profDbSave!=='function') return;

  /* 덱·보유·성장·지도 진행 — 프로필마다 분리되어야 하는 키 */
  var KEYS=[
    'ra_deck_slot1','ra_deck_slot2','ra_deck_active',
    'ra_collection_v1','ra_cardxp_v1',
    'ra_relic_v1','ra_relic_view','ra_relic_inrun_v1',
    'ra_diff_v1','ra_diff_clear_v1','ra_map_clear_v1','ra_map_seen_v1','ra_map_v1',
    'ra_sp_cleared_v1','ra_slot_used_v1','ra_slot_stats_v1',
    'ra_skills_applied_v1'
  ];
  /* 프로필 요약(칩·등급 표시)에 쓰이는 키 — 스냅샷 최상위로도 보관(구버전 호환) */
  var HEAD=['ra_trophies_v1','ra_wins_v1','ra_sp_v1','ra_skills_v1','ra_relic_v1'];

  function grab(){ var o={}; for(var i=0;i<KEYS.length;i++){ try{ var v=localStorage.getItem(KEYS[i]); if(v!==null) o[KEYS[i]]=v; }catch(e){} } return o; }
  function put(o){
    o=o||{};
    for(var i=0;i<KEYS.length;i++){ var k=KEYS[i];
      try{ if(Object.prototype.hasOwnProperty.call(o,k)) localStorage.setItem(k,o[k]); else localStorage.removeItem(k); }catch(e){} }
  }
  function head(){ var o={}; for(var i=0;i<HEAD.length;i++){ try{ var v=localStorage.getItem(HEAD[i]); if(v!==null) o[HEAD[i]]=v; }catch(e){} } return o; }
  function putHead(o){ o=o||{};
    for(var i=0;i<HEAD.length;i++){ var k=HEAD[i];
      try{ if(Object.prototype.hasOwnProperty.call(o,k)) localStorage.setItem(k,o[k]); else localStorage.removeItem(k); }catch(e){} } }

  /* ── 스냅샷: 기존 필드 유지 + 진행 키 버킷 추가 ── */
  window.profSnapshot=function(){
    var base={};
    try{
      base={tro:parseInt(localStorage.getItem('ra_trophies_v1')||'0',10)||0,
            wins:parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0,
            sp:JSON.parse(localStorage.getItem('ra_sp_v1')||'{"sp":0,"total":0}'),
            sk:JSON.parse(localStorage.getItem('ra_skills_v1')||'{}'),
            rel:localStorage.getItem('ra_relic_v1')||''};
    }catch(e){ base={tro:0,wins:0,sp:{sp:0,total:0},sk:{},rel:''}; }
    base.k=grab();          /* v770: 진행 키 버킷 */
    base.h=head();          /* v770: 헤드 키 원문(구버전 호환) */
    base.v=770;
    return base;
  };
  window.profStore=function(n,s){ try{ localStorage.setItem(profKey(n), JSON.stringify(s)); }catch(e){} };
  window.profLoad=function(n){
    try{ var s=JSON.parse(localStorage.getItem(profKey(n))||'null'); if(s) return s; }catch(e){}
    return window.profSnapshot();
  };

  /* ── 적용: 헤드·진행 키를 함께 복원 ── */
  window.profApply=function(n){
    var s=window.profLoad(n)||{};
    /* 구버전(버킷 없음) 프로필은 헤드 필드만 복원하고 진행 키는 건드리지 않는다 */
    if(s.h&&typeof s.h==='object') putHead(s.h);
    else{
      try{
        localStorage.setItem('ra_trophies_v1', String(s.tro||0));
        localStorage.setItem('ra_wins_v1', String(s.wins||0));
        localStorage.setItem('ra_sp_v1', JSON.stringify(s.sp||{sp:0,total:0}));
        localStorage.setItem('ra_skills_v1', JSON.stringify(s.sk||{}));
        if(s.rel) localStorage.setItem('ra_relic_v1', s.rel); else localStorage.removeItem('ra_relic_v1');
      }catch(e){}
    }
    if(s.k&&typeof s.k==='object') put(s.k);
    try{ S.relic=localStorage.getItem('ra_relic_v1')||''; applyRelics(); S._sk={}; syncTrophyChip(); syncGradeVisual(); }catch(e){}
    try{ if(typeof __raSanitizeDecks==='function') __raSanitizeDecks(); }catch(e){}
  };

  window.profSync=function(){ var d=profDb(); d.active=window.profActive?window.profActive():d.active; window.profStore(d.active, window.profSnapshot()); profDbSave(d); };

  window.profSwitch=function(n){
    var d=profDb(); if(d.list.indexOf(n)<0||n===d.active) return false;
    window.profSync(); d.active=n; profDbSave(d); window.profApply(n); return true;
  };

  /* 신규: 새 프로필은 덱·보유카드·지도까지 초기 상태로 */
  window.profNew=function(n){
    var d=profDb(); n=String(n||'').trim().slice(0,12);
    if(!n||d.list.indexOf(n)>=0) return false;
    window.profSync(); d.list.push(n); d.active=n; profDbSave(d);
    try{
      for(var i=0;i<KEYS.length;i++){ try{ localStorage.removeItem(KEYS[i]); }catch(e){} }
      localStorage.setItem('ra_trophies_v1','0'); localStorage.setItem('ra_wins_v1','0');
      localStorage.setItem('ra_sp_v1','{"sp":0,"total":0}'); localStorage.setItem('ra_skills_v1','{}');
      var st=(typeof __STARTER!=='undefined'&&__STARTER)?__STARTER.slice():['knight','archers','giant','minions','musketeer','fireball','skarmy','cannon','wizard','prince','zap','valk','bomber','babyd','blizzard','flamer'];
      localStorage.setItem('ra_collection_v1', JSON.stringify({owned:st}));
      S.relic=''; applyRelics(); S._sk={}; syncTrophyChip(); syncGradeVisual();
      ['ra_wins_v1','ra_losses_v1','ra_streak_v1','ra_streak_best_v1','ra_daily_v1','ra_lvup_v1','ra_xp_gain_v1','ra_hist30_v1','ra_stats_diff_v1','ra_sp_gain_v1'].forEach(function(k){ try{ localStorage.removeItem(k); }catch(e){} });
      if(typeof __raSanitizeDecks==='function') __raSanitizeDecks();
    }catch(e){}
    window.profStore(n, window.profSnapshot());
    return true;
  };

  window.profRename=function(n){
    var d=profDb(); n=String(n||'').trim().slice(0,12);
    if(!n||d.list.indexOf(n)>=0||n===d.active) return false;
    var old=d.active;
    window.profSync();
    window.profStore(n, window.profLoad(old));
    try{ localStorage.removeItem(profKey(old)); }catch(e){}
    d.list=d.list.map(function(x){ return x===old?n:x; }); d.active=n; profDbSave(d);
    return true;
  };

  window.__raProfKeys=function(){ return KEYS.slice(); };
  window.__raProfDiag=function(){
    var d=profDb(), act=d.active, s=(function(){ try{ return JSON.parse(localStorage.getItem(profKey(act))||'null'); }catch(e){ return null; } })();
    return {active:act, list:d.list, snapshotKeyCount:s&&s.k?Object.keys(s.k).length:0, version:(s&&s.v)||0,
            linked:!!(s&&s.k&&typeof s.k==='object')};
  };
})();
