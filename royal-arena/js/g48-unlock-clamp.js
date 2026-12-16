/* royal-arena v845 — 난이도·지도 해금 사다리 정합 (g48)
   ═══════════════════════════════════════════════════════════════════════
   사용자 보고(2026-12-17):
     "보통 난이도 잠든 신계를 완료 후 악몽 난이도에서 잠든 신계 및 전체가 선택 가능.
      지옥 로얄 클래식까지 선택 가능."

   ★실측한 근본 원인★
     난이도를 바꿔도 **선택 인덱스(ra_map_v1)가 초기화·클램프되지 않는다.**
     보통에서 잠든 신계(표시 idx 8)를 고른 상태로 악몽으로 넘어가면,
     화면에서는 그 타일이 잠금(악몽 mapUn=0 → 1개만 열림)인데도
     ra_map_v1 은 8로 남아 __raMapIdx()=8 → **잠긴 지도로 배틀이 시작된다.**
     그 판을 이기면 g1b 의 승리 기록이 __raUnlock.record(curDiff, ra_map_v1) 를
     호출해 ra_map_clear_d1=8 이 되고 → 악몽 mapUn=9(전체 해금) + diffUn(2)=true(지옥 해금).
     실측 재현: {d0:8,d1:-1,diff:1,map_v1:8} 에서 record(1,8) → {d1:8}, 악몽 9/9, hellGate=true.
     ← 사용자 증상 ①·②와 완전 일치. (g1b 의 record 호출 자체는 정상이었다.)

   수복(4단):
     ① 선택 클램프   — 잠긴 인덱스가 선택값으로 남지 않게 0..mapUn(cur)-1 로 제한
     ② 기록 가드     — 잠긴 인덱스는 사다리에 기록되지 않게(프론티어까지만 허용)
     ③ 사다리 정합   — d1>-1 이면 d0=last, d2>-1 이면 d1=last (불변식 I1·I2)
     ④ 즉시 재도장   — 난이도·지도·선택 변경 시 1.2s 주기를 기다리지 않고 잠금 표시 정합
   모든 쓰기는 **값이 다를 때만**(핑퐁·깜빡임 방지). 반복 실행 멱등.
   ═══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(typeof window.__raUnlock!=='object'||!window.__raUnlock){ return; }

  function U(){ return window.__raUnlock; }
  function last(){ try{ var v=+U().last(); return isFinite(v)&&v>=0?v:8; }catch(e){ return 8; } }
  function dkey(d){ return 'ra_map_clear_'+(d===2?'d2':d===1?'d1':'d0'); }
  function num(k,dflt){ try{ var v=parseInt(localStorage.getItem(k)||'',10); return isNaN(v)?dflt:v; }catch(e){ return dflt; } }
  function setIf(k,v){ if(num(k,null)!==v){ try{ localStorage.setItem(k,String(v)); }catch(e){} } }

  function curDiff(){ try{ var d=+U().curDiff(); return (d===1||d===2)?d:0; }catch(e){ return 0; } }
  function mapUn(d){ try{ var n=+U().mapUn(d); if(!isFinite(n)) return 1;
      return Math.max(0,Math.min(last()+1,n)); }catch(e){ return 1; } }
  function diffUn(d){ try{ return !!U().diffUn(d); }catch(e){ return d===0; } }

  /* ── ③ 사다리 정합 ────────────────────────────────────────────────
     I1: d1 > -1  ⟹  d0 = last()
     I2: d2 > -1  ⟹  d1 = last()
     위반 시 **상위 난이도 진행만 무효화**(하위 진행은 절대 깎지 않는다). */
  function sanitize(){
    var L=last(), d;
    for(d=0; d<3; d++){
      var v=num(dkey(d),-1);
      if(v<-1) v=-1;
      if(v>L)  v=L;
      setIf(dkey(d),v);
    }
    var d0=num(dkey(0),-1), d1=num(dkey(1),-1), d2=num(dkey(2),-1), fixed=[];
    if(d1>-1 && d0<L){ setIf(dkey(1),-1); d1=-1; fixed.push('d1'); }
    if(d2>-1 && d1<L){ setIf(dkey(2),-1); d2=-1; fixed.push('d2'); }
    return {d0:d0, d1:d1, d2:d2, fixed:fixed};
  }

  /* ── ① 선택 클램프 ────────────────────────────────────────────────
     표시 idx > mapUn-1 (잠금 타일)이 선택값으로 남아 있으면 첫 칸으로 되돌린다. */
  function clampSelection(){
    /* 셸 규칙과 동일: 표시 idx > mapUn 이면 잠금 → 선택 가능 최대값 = mapUn (mclear=-1 이면 0) */
    var d=curDiff(), n=Math.max(0, mapUn(d)), v=num('ra_map_v1',0);
    if(!isFinite(v)||v<0) v=0;
    if(v>n){ v=n; try{ localStorage.setItem('ra_map_v1',String(v)); }catch(e){} }
    return {diff:d, mapUn:n, sel:v};
  }

  /* ── ④ 잠금 표시 정합 ─────────────────────────────────────────────
     셸 재도장(index.html, 1.2s)과 **같은 규칙·같은 문자열**을 쓴다.
     값이 다를 때만 기록 → 두 루프가 서로를 흔들지 않는다. */
  var FILTER='grayscale(.9) brightness(.6)';
  function setImp(el, prop, val){
    try{
      if((el.style.getPropertyValue(prop)||'')===val && el.style.getPropertyPriority(prop)==='important') return;
      el.style.setProperty(prop, val, 'important');
    }catch(e){}
  }
  function syncLocks(){
    try{
      var n=mapUn(curDiff()), tiles=document.querySelectorAll('.theme-row .t-btn');
      for(var i=0; i<tiles.length; i++){
        var b=tiles[i], want=(i>n);   /* 셸과 동일 규칙: idx > mapUn → 잠금 */
        if(b.classList.contains('ra-locked')!==want) b.classList.toggle('ra-locked', want);
        if(want){ setImp(b,'filter',FILTER); setImp(b,'pointer-events','none'); }
        else { try{ b.style.removeProperty('filter'); b.style.removeProperty('pointer-events'); }catch(e){} }
        var sm=b.querySelector('small');
        if(sm){
          var has=(sm.textContent||'').indexOf('\uD83D\uDD12')===0;
          if(want && !has) sm.textContent='\uD83D\uDD12 '+sm.textContent;
          else if(!want && has) sm.textContent=sm.textContent.replace(/^\uD83D\uDD12\s*/,'');
        }
      }
      var db=document.querySelectorAll('#diff-row .ra-dbtn');
      for(var j=0;j<db.length;j++){
        var dd=+db[j].dataset.d, un=diffUn(dd);
        if(db[j].classList.contains('ra-locked')===un) db[j].classList.toggle('ra-locked',!un);
      }
    }catch(e){}
  }

  /* ── ② 기록 가드 ──────────────────────────────────────────────────
     사다리에 기록 가능한 최대 표시 idx = mclear+1(= mapUn) — 아직 안 깬 다음 칸까지.
     그보다 큰 값(잠긴 지도)은 프론티어로 접어 기록한다. → 오염 원천 차단. */
  (function(){
    try{
      var o=U();
      if(typeof o.record!=='function' || o.__raRecordGuard) return;
      var raw=o.record;
      o.record=function(d, i){
        try{
          d=(d===1||d===2)?d:0;
          var cap=Math.min(last(), mapUn(d));
          var idx=parseInt(i,10); if(!isFinite(idx)||idx<0) idx=0;
          if(idx>cap) idx=cap;
          return raw.call(o, d, idx);
        }catch(e){ return raw.apply(o, arguments); }
      };
      o.__raRecordGuard=1;
    }catch(e){}
  })();

  /* ── 적용 ──────────────────────────────────────────────────────── */
  function apply(reason){
    var s=sanitize();
    var c=clampSelection();
    if(!diffUn(c.diff)){            /* 잠긴 난이도가 선택돼 있으면 보통으로 강등(셸 규칙과 동일) */
      try{ localStorage.setItem('ra_diff_v1','0'); }catch(e){}
      c=clampSelection();
    }
    syncLocks();
    return {reason:reason, sanitize:s, sel:c};
  }

  window.__raUnlockFix = { apply:apply, sanitize:sanitize, clampSelection:clampSelection, syncLocks:syncLocks, last:last };

  /* 즉시 반영 — 이벤트 */
  function soon(reason){ setTimeout(function(){ try{ apply(reason); }catch(e){} },0); }
  try{ window.addEventListener('ra-diff-changed', function(){ soon('diff'); }); }catch(e){}
  try{ window.addEventListener('ra-map-changed',  function(){ soon('map');  }); }catch(e){}
  try{ document.addEventListener('click', function(e){
    var b=e.target&&e.target.closest?e.target.closest('.t-btn,#diff-row .ra-dbtn'):null; if(!b) return;
    setTimeout(function(){ try{ apply('click'); }catch(e){} },30);
  }, true); }catch(e){}

  /* 폴링 — 부팅 마이그레이션·외부 기록까지 덮는다(값이 바뀔 때만 동작) */
  var sig='';
  function sigNow(){
    try{ return [num('ra_diff_v1',0),num('ra_map_v1',0),num(dkey(0),-1),num(dkey(1),-1),num(dkey(2),-1),num('ra_map_clear_v1',-1)].join(','); }
    catch(e){ return ''; }
  }
  function tick(){
    var s=sigNow();
    if(s===sig) return;
    sig=s;
    try{ apply('poll'); }catch(e){}
  }
  function boot(){ try{ apply('boot'); }catch(e){} sig=sigNow(); }
  if(document.readyState==='complete') boot(); else window.addEventListener('load', boot);
  setTimeout(boot, 300);
  setInterval(tick, 700);
})();
