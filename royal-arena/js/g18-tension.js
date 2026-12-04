/* v704: 긴장감 개편 —
   (1) 일일 보상·전장 이벤트(총공세/엘릭서/보수 3택1) UI 제거
   (2) 보스 처치 시 엘릭서 즉시 10 회복
   (3) 악몽·지옥 난이도 상향 + 경기 후반 적 엘릭서(스폰) 가속 — 마지막 지도에서도 압박 유지 */
(function(){
  'use strict';
  var DEAD_UI=['dq-card','rt-daily','ev-choice'];

  function hideRewardUI(){
    try{
      for(var i=0;i<DEAD_UI.length;i++){ var el=document.getElementById(DEAD_UI[i]); if(el&&el.parentNode) el.parentNode.removeChild(el); }
      /* 결과화면 '첫승 보너스' 행 숨김 */
      var rf=document.getElementById('rt-first');
      if(rf){ var row=rf.closest('.rt-drow')||rf.parentNode; if(row&&row.style) row.style.display='none'; }
      /* 일일과제 기록 중단 */
      if(window.__dqb) window.__dqb=function(){};
    }catch(e){}
  }
  hideRewardUI();
  setInterval(hideRewardUI,400);
  if(window.MutationObserver){ try{ new MutationObserver(hideRewardUI).observe(document.body,{childList:true,subtree:true}); }catch(e){} }

  /* ---- 난이도 상향: 악몽·지옥 ---- */
  function applyTension(){
    try{
      var D=window.__raDIFF; if(!D||!D.hp) return;
      /* 악몽(1): hp 1.30→1.42 · dmg 1.22→1.38 · 적엘릭서 1.22→1.36
         지옥(2): hp 1.60→1.78 · dmg 1.42→1.60 · 적엘릭서 1.35→1.52 */
      D.hp[1]=1.42; D.dmg[1]=1.38; D.aelix[1]=1.36;
      D.hp[2]=1.78; D.dmg[2]=1.60; D.aelix[2]=1.52;
      if(!window.__tensionOn){
        window.__tensionOn=1;
        var oh=window.__raDiffHp, od=window.__raDiffDmg, oa=window.__raAel;
        window.__raDiffHp=function(){ var v=oh?oh.apply(null,arguments):1; try{ var d=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0; if(d>=1) v*=1.0; }catch(e){} return v; };
        /* v705: 후반 가속 삭제(사용자 지시) — 난이도는 고정 배율만 적용 */
      }
    }catch(e){}
  }
  applyTension();
  setInterval(applyTension,1000);

  /* ---- 보스 처치 → 엘릭서 10 즉시 회복 ---- */
  var seen=[];
  window.__raTensionTick=function(){
    try{
      var list=(typeof units!=='undefined'&&units)?units:[];
      var found=[];
      for(var i=0;i<list.length;i++){ var u=list[i]; if(u&&u.key==='boss'&&u.dead){ found.push(u); } }
      var sb=(typeof S!=='undefined'&&S&&S.boss&&S.boss.dead)?S.boss:null; if(sb) found.push(sb);
      for(var j=0;j<found.length;j++){
        var b=found[j]; if(seen.indexOf(b)>=0) continue;
        seen.push(b);
        var P0=(typeof P!=='undefined'&&P)?P:null;
        if(P0 && typeof P0.elixir==='number'){
          var cap=(typeof ELX_MAX==='number')?ELX_MAX:15;
          P0.elixir=Math.min(cap, Math.max(P0.elixir,10));   /* 10까지 즉시 회복(이미 10 이상이면 유지) */
          try{ if(typeof syncHUD==='function') syncHUD(); }catch(e){}
          try{ banner('💀 보스 처치 — 엘릭서 즉시 회복',1800); sfx('crown'); }catch(e){}
          try{ if(typeof fx!=='undefined'&&fx) fx.push({x:5,y:9.5,t:0,dur:0.7,kind:'ring',col:'rgba(199,125,255,.9)'}); }catch(e){}
        }
      }
      if(seen.length>40) seen=seen.slice(-20);
    }catch(e){}
  };

  /* ---- v705: 웨이브 규칙 — 지옥은 한 지도에서 보스가 순차 등장, 지도가 뒤로 갈수록 간격 단축 ---- */
  function mapIdx0(){
    try{ var v=parseInt(localStorage.getItem('ra_map_v1')||'0',10)||0; return Math.max(0,Math.min(8,v)); }catch(e){ return 0; }
  }
  function diff0(){ try{ return Math.max(0,Math.min(2,parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0)); }catch(e){ return 0; } }
  /* 지도 0→8 : 간격 4초씩 단축(60→28초). 보통은 완만(2초씩), 악몽 3초, 지옥 4초 + 기본 −6초 */
  window.__waveDelay=function(){
    var d=diff0(), m=mapIdx0();
    var base=[60,54,46][d]||60;      /* 난이도 기본 간격 */
    var step=[2,3,4][d]||2;
    return Math.max(12, base - step*m);
  };
  /* 최대 웨이브: 보통 5 · 악몽 6 · 지옥 8 (한 번에 한 마리씩 순차 등장) */
  window.__waveCap=function(){ return [5,6,8][diff0()]||5; };
  window.__waveInfo=function(){ return {d:diff0(),m:mapIdx0(),delay:window.__waveDelay(),cap:window.__waveCap()}; };

  setInterval(window.__raTensionTick,200);

  /* ---- v708: 덱 편집 그리드 5열 2행 강제(JS) — CSS 우선순위·인라인 스타일 충돌을 우회 ---- */
  function deckGrid(){
    try{
      if(window.__RA_DECK_OWNER) return;
      var ov=document.getElementById('deck-edit'); if(!ov) return;
      var dks=ov.querySelectorAll('.dk'); if(!dks.length) return;
      var seen=[]; for(var i=0;i<dks.length;i++){ var pa=dks[i].parentNode; if(pa&&seen.indexOf(pa)<0) seen.push(pa); }
      seen.forEach(function(g){
        var n=0, btns=0; for(var c=g.firstElementChild;c;c=c.nextElementSibling){
          if(c.className&&String(c.className).indexOf('dk')>=0) n++;
          if(c.tagName==='BUTTON'||c.hasAttribute&&c.hasAttribute('data-slot')) btns++; }
        if(n<4||btns>0) return;   /* v712: 카드 그리드만 — 덱 슬롯 버튼(2개)은 카드 그리드가 아니다 */
        g.style.setProperty('display','grid','important');
        g.style.setProperty('grid-template-columns','repeat(5,minmax(0,1fr))','important');
        g.style.setProperty('gap','4px','important');
        g.style.setProperty('max-height','124px','important');
        g.style.setProperty('overflow-y','auto','important');
        /* v710: flex 부모가 그리드를 눌러 행이 겹치던 문제 — 고정 행 높이 + 축소 금지 */
        g.style.setProperty('grid-auto-rows','58px','important');
        g.style.setProperty('align-content','start','important');
        g.style.setProperty('flex','0 0 auto','important');
        g.style.setProperty('min-height','0','important');
        g.style.setProperty('max-width','430px','important');
        g.style.setProperty('width','100%','important');
      });
      for(var j=0;j<dks.length;j++){
        if(dks[j].hasAttribute&&dks[j].hasAttribute('data-slot')) continue;   /* v712: 슬롯 버튼은 카드 셀 규격 제외 */
        dks[j].style.setProperty('height','58px','important');
        dks[j].style.setProperty('align-self','start','important');
        dks[j].style.setProperty('flex','0 0 auto','important');
        dks[j].style.setProperty('min-width','0','important');
        dks[j].style.setProperty('width','100%','important');
      }
    }catch(e){}
  }
  window.__deckGrid=deckGrid;
  setInterval(deckGrid,300);
})();
/* ===== v713: 버전 감시·강제 새로고침 =====
   배경: SW가 JS를 cache-first로 서빙해 index.html만 갱신되고 코드는 구버전에 고정되는 사고가 있었다.
   (증상: 칩 v710 인데 서버는 v712 — "덱 저장 안 됨"이 계속 재현) 대책: sw.js 코드 네트워크 우선 + 이 감시기. */
(function(){
  if(window.__raVersionWatch) return; window.__raVersionWatch=1;
  var chip=document.getElementById('verchip');
  var cur=chip?String(chip.textContent).trim():'';
  if(!cur) return;
  var busy=false;
  function hardReload(){
    var done=false;
    function go(){ if(done) return; done=true; location.reload(); }
    try{
      if(window.caches&&caches.keys){
        caches.keys().then(function(ks){
          return Promise.all(ks.map(function(k){ return caches.delete(k); }));
        }).then(function(){
          if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations){
            return navigator.serviceWorker.getRegistrations().then(function(rs){
              return Promise.all(rs.map(function(r){ return r.unregister(); }));
            });
          }
        }).then(go, go);
        setTimeout(go, 2500);
        return;
      }
    }catch(e){}
    go();
  }
  window.__raHardReload=hardReload;
  function paint(b){
    var el=document.getElementById('ra-upd');
    if(!el){
      el=document.createElement('button'); el.id='ra-upd'; el.type='button';
      el.onclick=function(){ el.textContent='업데이트 중…'; hardReload(); };
      document.body.appendChild(el);
    }
    el.textContent='새 버전 '+b+' — 탭하여 새로고침';
  }
  function check(){
    if(busy) return; busy=true;
    fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){ return r.json(); }).then(function(j){
      busy=false;
      if(j&&j.build&&String(j.build).trim()!==cur) paint(j.build);
    }).catch(function(){ busy=false; });
  }
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) check(); });
  setInterval(check,60000);
  setTimeout(check,2000);
})();


/* ===== v717: 덱 편성 — 보유 카드 풀이 남는 세로 공간을 채우도록 인라인 강제 =====
   CSS 규칙이 다른 시트의 flex:0 0 auto !important 에 밀려 적용되지 않았다(실측 poolH 124px 고정).
   인라인은 !important 시트도 이기므로 JS로 직접 넣는다. 버튼 바는 margin-top:auto로 하단 고정. */
(function(){
  if(window.__deckFill) return; window.__deckFill=1;
  setInterval(function(){
    if(window.__RA_DECK_OWNER) return;
    var ov=document.getElementById('deck-edit'); if(!ov) return;
    var pool=null, foot=null, ch=ov.children;
    for(var i=0;i<ch.length;i++){
      if(ch[i].querySelector && ch[i].querySelector('[data-add]')) pool=ch[i];
      if(ch[i].querySelector && ch[i].querySelector('#dk-save')) foot=ch[i];
    }
    if(!pool) return;
    var ps=pool.style;
    if(ps.flex!=='1 1 0%'){ ps.flex='1 1 0%'; ps.minHeight='0'; ps.height='auto'; ps.maxHeight='none'; ps.overflowY='auto'; ps.overflowX='hidden'; ps.alignContent='start'; ps.setProperty('grid-auto-rows','56px'); ps.setProperty('padding-bottom','6px'); ps.webkitOverflowScrolling='touch'; }
    if(foot){ var fs=foot.style;
      if(fs.marginTop!=='auto'){ fs.marginTop='auto'; fs.position='sticky'; fs.bottom='0'; fs.zIndex='9'; fs.width='100%'; fs.maxWidth='302px'; fs.background='linear-gradient(180deg,rgba(9,15,28,0),rgba(9,15,28,.98) 32%)'; fs.padding='6px 0 calc(6px + env(safe-area-inset-bottom,0px))'; }
    }
  }, 250);
})();
