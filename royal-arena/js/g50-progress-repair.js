/* royal-arena v855 — 도윤 프로필 '악몽 황야의 문' 진행 수복 (g50, 1회성)
   ─────────────────────────────────────────────────────────────────────────
   사용자 지시(2026-12-19): "도윤은 악몽 황야의문 진행중으로 이후는 잠김표시해줘"
   실측(라이브 v854 시드 재현): 도윤 스크린샷 = 악몽 9타일 전부 해금 + 지옥 해금 표시.
   이는 ra_map_clear_d1=8 이 남아 있는 상태와 정확히 일치한다(v845 이전
   '잠긴 지도 승리 기록' 오염의 잔재). 잠금 규칙 자체는 정상 동작:
     악몽 잠금 = 표시 idx > mapUn = mclear(1)+1.
     d1=2 → mapUn=3 → 표시 idx 4..8(심연 소굴 이후 5개) 잠금, 황야의 문(idx 3)이 프론티어.
   조치 — 도윤 프로필에 한해 1회성 수복(플래그 ra_fix_v855_doyun):
     · ra_map_clear_d0 = last(8)   악몽 해금의 전제(이미 8이면 무변경)
     · ra_map_clear_d1 = 2         로얄·용암·서리 완료 → 황야의 문(idx 3) 진행중
     · ra_map_clear_d2 = -1        지옥 잠금
     · 선택 = 악몽(ra_diff_v1=1) + 황야의 문(ra_map_v1=3)
     · 프로필 버킷(ra_prof_도윤).mp 도 같은 값으로 수정 → 프로필 전환·재접속에도 유지
   수복 후 플래그로 재실행하지 않으므로, 도윤의 이후 정상 진행은 그대로 기록된다.
   다른 프로필·다른 기기는 건드리지 않는다(도윤 프로필이 없으면 무변경 종료).
   ───────────────────────────────────────────────────────────────────────── */
(function(){
  'use strict';
  var FLAG='ra_fix_v855_doyun', NAME='도윤';
  try{ if(localStorage.getItem(FLAG)==='1') return; }catch(e){ return; }

  /* 1) 도윤 프로필 존재 판별 */
  function db(){ try{ return JSON.parse(localStorage.getItem('ra_profiles_v1')||'null'); }catch(e){ return null; } }
  function same(n){ return String(n==null?'':n).trim()===NAME; }
  var d=db();
  var inList = !!(d && d.list && d.list.some(same));
  var active = !!(d && d.active && same(d.active));
  var nm=NAME;
  if(inList && d.list){ for(var i=0;i<d.list.length;i++){ if(same(d.list[i])){ nm=String(d.list[i]); break; } } }
  if(active && d.active) nm=String(d.active);
  var BKEY='ra_prof_'+encodeURIComponent(nm);
  var bucket=null; try{ bucket=JSON.parse(localStorage.getItem(BKEY)||'null'); }catch(e){ bucket=null; }
  if(!inList && !active && !bucket){ try{ localStorage.setItem(FLAG,'1'); }catch(e){} return; }   /* 도윤 없는 기기 — 무변경 */

  /* 2) 목표 상태 */
  var last=8; try{ if(window.__raMAPS && window.__raMAPS.length) last=window.__raMAPS.length-1; }catch(e){}
  var TARGET={ 'ra_map_clear_d0': String(last), 'ra_map_clear_d1': '2', 'ra_map_clear_d2': '-1',
               'ra_diff_v1': '1', 'ra_map_v1': '3' };

  /* 3) 프로필 버킷의 지도 진행 사본 3곳을 모두 갱신
        · mp — g21(mapprof) 스냅샷
        · x  — g39(profile-art) XK 스냅샷: 전환 시 putX 가 버킷에 없는 XK 키를 **삭제**하므로 여기 없으면 수복이 지워진다
        · k  — g36(profile-sync) KEYS 스냅샷(ra_map_v1·ra_diff_v1·ra_map_clear_v1 등)
     실측(로컬 v855 S5b): x 가 비어 있으면 전환 직후 putX 가 ra_map_clear_d1·ra_map_v1·ra_diff_v1 을 제거해
     잠금 8개(신규 상태)로 되돌아갔다. → 세 사본을 같은 값으로 맞춘다. */
  function mergeT(obj){ if(!obj || typeof obj!=='object') return false;
    for(var k in TARGET){ if(obj[k]!==TARGET[k]) obj[k]=TARGET[k]; } return true; }
  try{
    if(bucket && typeof bucket==='object'){
      if(!mergeT(bucket.mp)) bucket.mp={};
      mergeT(bucket.mp);
      if(!mergeT(bucket.x)) bucket.x={};
      mergeT(bucket.x);
      if(bucket.k && typeof bucket.k==='object') mergeT(bucket.k);
      localStorage.setItem(BKEY, JSON.stringify(bucket));
    }
  }catch(e){}

  /* 4) 활성 프로필이 도윤이면 라이브 키도 갱신 */
  var isActive=active;
  try{ if(typeof profActive==='function') isActive=same(profActive()); }catch(e){}
  if(isActive){
    try{
      for(var k2 in TARGET){ if(localStorage.getItem(k2)!==TARGET[k2]) localStorage.setItem(k2, TARGET[k2]); }
    }catch(e){}
  }
  try{ localStorage.setItem(FLAG,'1'); }catch(e){}

  /* 5) 잠금 표시 즉시 정합 (g48 단일 소유자에게 위임 — 표시는 g48 이 그린다) */
  if(isActive){
    var kick=function(){
      try{ window.dispatchEvent(new Event('ra-diff-changed')); window.dispatchEvent(new Event('ra-map-changed')); }catch(e){}
      try{ if(window.__raUnlockFix && typeof __raUnlockFix.apply==='function') __raUnlockFix.apply('repair855'); }catch(e){}
    };
    setTimeout(kick, 0); setTimeout(kick, 450);
  }
})();
