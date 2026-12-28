/* v761: 날씨 시스템 — 맵별 기본 날씨 + 90초 1회 기상 변화, 원소 배율에 개입 */
(function(){
'use strict';
function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
function key(){ try{ return (window.__mapTheme&&__mapTheme.key())||'royal'; }catch(e){ return 'royal'; } }
function diff(){ try{ return Math.max(0,Math.min(2,parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0)); }catch(e){ return 0; } }

var W={
  clear :{n:'\u2600\uFE0F \uB9D1\uC74C', col:'#ffd75e', burn:1.10, freeze:0.95, shock:1.00, range:0},
  rain  :{n:'\uD83C\uDF27 \uD3ED\uC6B0', col:'#8ec5ff', burn:0.50, freeze:1.00, shock:1.50, range:-0.15},   /* v868: 폭우 화염 0.50·감전 1.50 */
  cold  :{n:'\u2744\uFE0F \uD55C\uD30C', col:'#bfe9ff', burn:0.75, freeze:1.50, shock:1.00, range:-0.10},   /* v868: 한파 빙결 1.50·화염 0.75 */
  fog   :{n:'\uD83C\uDF2B \uC548\uAC1C', col:'#cfd6e0', burn:1.00, freeze:1.00, shock:1.00, range:-0.50}
};
window.__raWeatherCfg=W;

/* 맵별 가중치 — 맵 정체성과 충돌하지 않게 */
var BIAS={
  royal :{clear:6,rain:2,cold:1,fog:2},
  frost :{cold:7,clear:2,rain:1,fog:2},
  lava  :{clear:7,rain:1,cold:0,fog:2},
  waste :{clear:5,fog:3,rain:1,cold:1},
  abyss :{fog:5,rain:3,clear:2,cold:1},
  sky   :{rain:6,clear:2,fog:1,cold:1},
  tomb  :{fog:6,cold:2,rain:1,clear:1},
  dusk  :{fog:4,cold:3,clear:2,rain:1},
  divine:{clear:6,cold:2,fog:1,rain:1}
};
var ORDER=['clear','rain','cold','fog'];
function pick(tk){
  var b=BIAS[tk]||BIAS.royal, tot=0, i;
  for(i=0;i<ORDER.length;i++) tot+=b[ORDER[i]]||0;
  var r=Math.random()*tot, acc=0;
  for(i=0;i<ORDER.length;i++){ acc+=b[ORDER[i]]||0; if(r<=acc) return ORDER[i]; }
  return 'clear';
}

var ST_={w:'clear', since:0, changes:0, history:[]};
window.__raWeather=ST_;
window.__raWeatherNow=function(){ return {id:ST_.w, name:W[ST_.w].n, col:W[ST_.w].col,
  since:+(ST_.since||0).toFixed(1), changes:ST_.changes, map:key()}; };
window.__raWeatherMul=function(kind){ var c=W[ST_.w]||W.clear; return c[kind]!=null?c[kind]:1; };

function setW(id, announce){
  if(!W[id]) return false;
  var prev=ST_.w; ST_.w=id; ST_.since=0; ST_.changes++;
  ST_.history.push(id); if(ST_.history.length>8) ST_.history.shift();
  if(announce!==false){
    try{ banner('\uD83C\uDF24 \uAE30\uC0C1 \uBCC0\uD654 — '+W[id].n,1700); }catch(e){}
    try{ sfx('cast'); }catch(e){}
    try{ fx.push({x:9,y:16,t:0,dur:0.7,kind:'ring',col:'rgba(255,255,255,.55)'}); }catch(e){}
  }
  try{ paintChip(); }catch(e){}
  try{ stripShow(id); }catch(e){}
  return prev!==id;
}
window.__raWeatherSet=function(id,announce){ return setW(id,announce); };

/* 전투 시작 시 맵별 기본 날씨 */
function begin(){
  ST_.changes=0; ST_.history=[]; ST_.since=0;
  setW(pick(key()),false);
}
window.__raWeatherBegin=begin;

/* 90초마다 1회 변화(경기 300초 중 최대 3회) */
var lastTick=0;
setInterval(function(){
  try{
    var g=ST(); if(!g||g.over||g.scene!=='battle'){ lastTick=0; return; }
    var ms=performance.now(); if(!lastTick){ lastTick=ms; return; }
    var dt=(ms-lastTick)/1000; lastTick=ms;
    if(dt<0||dt>2){ return; }
    ST_.since=(ST_.since||0)+dt;
    if(ST_.since>=90&&ST_.changes<3){ setW(pick(key()),true); }
  }catch(e){}
},500);

/* ---- 원소 배율 개입 ---- */
/* 화염 도트: burnDps 를 날씨로 스케일 (틱 계산 직전에 보정) */
try{
  if(typeof window.__raBurnDps==='undefined') window.__raBurnDps=null;
  var TICKSEEN=0;
  setInterval(function(){},0);
}catch(e){}

/* 빙결 지속: frozenT 부여 지점을 감싸는 대신, 매 틱 감소량을 조절 */
try{
  if(typeof moveUnit==='function' && !window.__wMoveWrap){
    window.__wMoveWrap=1;
  }
}catch(e){}

/* v868: 사거리 보정 — 양 진영 유닛 + 타워 (기획서 docs/weather-plan.md 승인안)
   · 안개(v884): 원거리(range>1.6) 유닛 사거리 ×0.50. 근거리 유닛은 기본 사거리 유지
   · 안개 타워(v884): 기본 ×0.50 (프린세스 7.5→3.75 · 킹 7.0→3.50)
   · 폭우 −0.15 · 한파 −0.10 (전 유닛·양 팀), 맑음 0
   · 기본 사거리(__wBase / __wBaseR)에서 매번 재계산 → 날씨 전환 시 즉시 원복·누수 없음 */
var FOG_UNIT_MUL=0.50, FOG_TOWER_MUL=0.50, MELEE_MAX=1.6;
function rangeBase(u){ if(u.__wBase===undefined){ u.__wBase=(u.c&&typeof u.c.range==='number')?u.c.range:1; } return u.__wBase; }
function wantRangeU(base, wid2){
  if(wid2==='fog') return (base>MELEE_MAX)?Math.max(0.4,base*FOG_UNIT_MUL):base;
  var add=(W[wid2]&&typeof W[wid2].range==='number')?W[wid2].range:0;
  return Math.max(0.4, base+add);
}
function wantRangeT(base, wid2){
  if(wid2==='fog'&&base>0) return Math.max(0.4, base*FOG_TOWER_MUL);
  return base;
}
window.__raWeatherRangeWant=wantRangeU;
window.__raWeatherTowerWant=wantRangeT;
window.__raWeatherRangeConst={fogUnit:FOG_UNIT_MUL, fogTower:FOG_TOWER_MUL, meleeMax:MELEE_MAX};
window.__raBurnDotMul=function(){ var c=W[ST_.w]||W.clear; return (typeof c.burn==='number')?c.burn:1; };   /* v885: 화염 도트 틱 배율 */
var __wRangeLoop=setInterval(function(){
  try{
    var g=ST(); if(!g||g.scene!=='battle') return;
    var wid2=ST_.w;
    for(var i=0;i<units.length;i++){ var u=units[i];
      if(!u||u.dead||u.isTower||!u.c) continue;
      var want=+wantRangeU(rangeBase(u),wid2).toFixed(2);
      if(Math.abs((u.c.range||0)-want)>0.001){
        if(!u.__wCloned){ u.c=Object.assign({},u.c); u.__wCloned=1; }
        u.c.range=want;
      }
    }
    if(typeof towers!=='undefined'&&towers){
      for(var j=0;j<towers.length;j++){ var t=towers[j]; if(!t||t.dead) continue;
        if(t.__wBaseR===undefined){ if(typeof t.range==='number') t.__wBaseR=t.range; else continue; }
        var tw=+wantRangeT(t.__wBaseR,wid2).toFixed(3);
        if(typeof t.range!=='number'||Math.abs(t.range-tw)>0.0005) t.range=tw;
      }
    }
  }catch(e){}
},120);

/* 화염/빙결/감전 배율 — 상태이상 부여 지점을 관찰해 지속시간 보정 */
var lastFrz={}, lastBurn={};
setInterval(function(){
  try{
    var g=ST(); if(!g||g.over||g.scene!=='battle') return;
    var wf=window.__raWeatherMul('freeze'), wb=window.__raWeatherMul('burn'), ws=window.__raWeatherMul('shock');
    for(var i=0;i<units.length;i++){ var u=units[i]; if(!u||u.dead) continue;
      /* 빙결: 새로 부여된 값 감지 후 배율 적용 */
      if(u.frozenT>0){
        var prev=lastFrz[u.id]||0;
        if(u.frozenT>prev+0.01 && wf!==1){ u.frozenT=+(u.frozenT*wf).toFixed(2); }
        lastFrz[u.id]=u.frozenT;
        if(u.frozenT<=0) delete lastFrz[u.id];
      }
      /* 화염 도트 배율(v885): 틱 시점 곱셈으로 이동 — 화상 지속 중 기상이 바뀌어도 표 배율이 정확히 적용(구 방식의 플래그 잔존 오차 제거) */
      /* 사거리는 위 __wRangeLoop가 전 유닛·양방향으로 정합 처리한다(v785) */
      /* 감전: stun 짧게 부여 시 배율 */
      if(ws!==1&&u.stun>0&&u.stun<=0.75){
        var ps=lastBurn[u.id]||0;
        if(u.stun>ps+0.01) u.stun=+(u.stun*ws).toFixed(2);
        lastBurn[u.id]=u.stun;
      }
    }
  }catch(e){}
},120);

/* ---- 화면 칩 (v874: 상단바 한 줄 편입 — 타이머 옆 flex 항목, 1줄 고정, 겹침 없음) ---- */
var SUB={ clear:'화염·신성 ×1.15 · 냉기 ×0.85',
          rain :'화염 ×0.50 · 번개 ×1.50',
          cold :'냉기 ×1.40 · 화염 ×0.70',
          fog  :'원거리 ×0.50 · 타워 ×0.50' };
var SUBT={ clear:'화염·신성 ×1.15', rain:'번개 ×1.50', cold:'냉기 ×1.40', fog:'원거리 ×0.50' };
function chipStyle(){
  if(document.getElementById('ra-weather-chip-css')) return;
  var st=document.createElement('style'); st.id='ra-weather-chip-css';
  st.textContent='#ra-weather-chip{display:none;align-items:center;height:30px!important;box-sizing:border-box;padding:0 9px;border-radius:999px;background:rgba(18,24,43,.62);border:1px solid rgba(255,215,110,.5);font:800 11.5px/1 system-ui,sans-serif;letter-spacing:-.3px;white-space:nowrap;flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent;box-shadow:0 2px 6px rgba(0,0,0,.35);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}'+
    '#ra-weather-chip .wmn{display:inline-block;overflow:hidden;text-overflow:ellipsis;max-width:100%}'+
    '#ra-weather-chip .wfx{display:none;font:700 10px/1 system-ui,sans-serif;opacity:.92;margin-left:6px}'+
    '@media (min-width:430px){#ra-weather-chip .wfx{display:inline}}'+'@media (max-width:399px){#ra-weather-chip{padding:0 7px;font-size:11px}}'+'#ra-weather-chip:active{filter:brightness(1.25)}#ra-weather-chip:focus-visible{outline:2px solid #ffe08a;outline-offset:2px}';
  document.head.appendChild(st);
}
function paintChip(){
  try{
    var tb=document.getElementById('topbar');
    var el=document.getElementById('ra-weather-chip');
    if(!el){ el=document.createElement('div'); el.id='ra-weather-chip'; }
    if(!el.__wxBound){ el.__wxBound=true; el.setAttribute('role','button'); el.setAttribute('tabindex','0'); el.setAttribute('aria-label','날씨 효과 다시 보기'); el.addEventListener('click',function(){ try{ stripShow(ST_.w); }catch(e){} }); el.addEventListener('keydown',function(ev){ if(ev.key==='Enter'||ev.key===' '){ ev.preventDefault(); try{ stripShow(ST_.w); }catch(e){} } }); }
    if(tb && el.parentElement!==tb){
      var tm0=document.getElementById('timer');
      if(tm0&&tm0.parentElement===tb) tb.insertBefore(el,tm0.nextSibling); else tb.appendChild(el);
    } else if(!tb && el.parentElement!==document.body){ document.body.appendChild(el); }
    chipStyle();
    var c=W[ST_.w]||W.clear;
    var sec=Math.max(0,Math.round(90-(ST_.since||0)));
    var html='<span class="wmn">'+c.n+' '+sec+'s</span><span class="wfx">'+(SUBT[ST_.w]||'')+'</span>';
    if(el.__wxhtml!==html){ el.innerHTML=html; el.__wxhtml=html; }
    var bt=ST();
    el.style.color=c.col;
    el.title=(SUB[ST_.w]||'');
    el.style.display=(bt&&bt.scene==='battle')?'inline-flex':'none';
    try{ var sEl=document.getElementById('ra-weather-strip'); if(sEl&&sEl.style.display!=='none'){ if(!(bt&&bt.scene==='battle'&&!bt.over)||performance.now()>=__stripUntil) sEl.style.display='none'; } }catch(e){}
  }catch(e){}
}
setInterval(paintChip,500);

/* ---- v875: 날씨 효과 슬림 스트립 (시안 C) — 날씨 변경/칩 탭 시 5초 표시 후 자동 숨김 ---- */
var STRIP_MS=5000;
var STRIP_ELNAME={fire:'화염',ice:'냉기',thunder:'번개',poison:'맹독',earth:'대지',holy:'신성',shadow:'망령',time:'시간',physical:'물리'};
var STRIP_ORD=['fire','ice','thunder','poison','earth','holy','shadow','time','physical'];
var __stripUntil=0, __stripTimer=null;
function stripCss(){
  if(document.getElementById('ra-weather-strip-css')) return;
  var st=document.createElement('style'); st.id='ra-weather-strip-css';
  st.textContent='#ra-weather-strip{position:fixed;left:4px;right:4px;top:calc(38px + env(safe-area-inset-top,0px));height:24px;border-radius:999px;background:rgba(12,18,32,.82);border:1px solid rgba(255,215,110,.45);box-shadow:0 2px 6px rgba(0,0,0,.35);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);display:none;align-items:center;justify-content:center;gap:7px;padding:0 10px;font:800 10px/1 system-ui,sans-serif;color:#e9eefb;white-space:nowrap;overflow:hidden;pointer-events:none;z-index:99979;transition:opacity .24s ease}'+
    '#ra-weather-strip .lbl{color:#9fb0c8}#ra-weather-strip .up{color:#7ef0b0}#ra-weather-strip .dn{color:#ff8b7a}#ra-weather-strip .div{width:1px;height:14px;background:rgba(255,255,255,.25);flex:0 0 1px}'+
    '@media (max-width:380px){#ra-weather-strip{font-size:9.5px;gap:5px;padding:0 7px}}'+
    '@media (prefers-reduced-motion: reduce){#ra-weather-strip{transition:none}}';
  document.head.appendChild(st);
}
function stripHtml(wid){
  var w=wid||ST_.w, tbl=window.__raWeatherTable||null, mv=window.__raWeatherMoveTable||null;
  var atk='', mov='', i;
  if(tbl&&tbl[w]){
    var row=tbl[w], mn=null, mx=null;
    for(i=0;i<STRIP_ORD.length;i++){ var k=STRIP_ORD[i], v=row[k]; if(v==null) continue;
      if(mx===null||v>row[mx]) mx=k; if(mn===null||v<row[mn]) mn=k; }
    if(mx!==null&&mn!==null&&mx!==mn&&Math.abs(row[mx]-row[mn])>1e-9){
      atk='<span class="lbl">공격</span><span>'+STRIP_ELNAME[mx]+' '+row[mx].toFixed(2)+'<span class="up">▲</span></span><span>'+STRIP_ELNAME[mn]+' '+row[mn].toFixed(2)+'<span class="dn">▼</span></span>';
    }
  }
  if(mv&&mv[w]){
    var r2=mv[w];
    if(Math.abs(r2.ground-1)>1e-9||Math.abs(r2.heavy-1)>1e-9||Math.abs(r2.flying-1)>1e-9){
      mov='<span class="lbl">이동</span><span>지상 '+r2.ground.toFixed(2)+'</span><span>중형 '+r2.heavy.toFixed(2)+'</span><span>비행 '+r2.flying.toFixed(2)+'</span>';
    }
  }
  if(!atk&&!mov) return '';
  return atk+((atk&&mov)?'<span class="div"></span>':'')+mov;
}
function stripHide(){ try{ var e=document.getElementById('ra-weather-strip'); if(e) e.style.display='none'; }catch(e){} __stripUntil=0; try{ if(__stripTimer){ clearTimeout(__stripTimer); __stripTimer=null; } }catch(e){} }
function stripShow(wid){
  try{
    var bt=ST(); if(!bt||bt.scene!=='battle'||bt.over) return;
    stripCss();
    var el=document.getElementById('ra-weather-strip');
    if(!el){ el=document.createElement('div'); el.id='ra-weather-strip'; el.setAttribute('role','status'); el.setAttribute('aria-live','polite'); document.body.appendChild(el); }
    var html=stripHtml(wid); if(!html){ stripHide(); return; }
    if(el.__wxshtml!==html){ el.innerHTML=html; el.__wxshtml=html; }
    el.style.display='flex';
    __stripUntil=performance.now()+STRIP_MS;
    try{ if(__stripTimer) clearTimeout(__stripTimer); }catch(e){}
    __stripTimer=setTimeout(function(){ try{ if(performance.now()>=__stripUntil-30) stripHide(); }catch(e){} }, STRIP_MS);
  }catch(e){}
}
window.__raWeatherStripShow=function(w){ stripShow(w||ST_.w); };
window.__raWeatherStripHide=stripHide;
window.__raWeatherStripNow=function(){ var e=document.getElementById('ra-weather-strip'); return { shown: !!(e&&e.style.display!=='none'), text: e?e.innerText:'', until:+__stripUntil.toFixed(0), ms:STRIP_MS }; };


try{ if(typeof startMatch==='function'){ var __sm=startMatch;
  startMatch=function(){ var r=__sm.apply(null,arguments); begin(); return r; }; } }catch(e){}
try{ setTimeout(begin,500); }catch(e){}
})();
