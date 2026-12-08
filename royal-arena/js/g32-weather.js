/* v761: 날씨 시스템 — 맵별 기본 날씨 + 90초 1회 기상 변화, 원소 배율에 개입 */
(function(){
'use strict';
function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
function key(){ try{ return (window.__mapTheme&&__mapTheme.key())||'royal'; }catch(e){ return 'royal'; } }
function diff(){ try{ return Math.max(0,Math.min(2,parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0)); }catch(e){ return 0; } }

var W={
  clear :{n:'\u2600\uFE0F \uB9D1\uC74C', col:'#ffd75e', burn:1.10, freeze:0.95, shock:1.00, range:0},
  rain  :{n:'\uD83C\uDF27 \uD3ED\uC6B0', col:'#8ec5ff', burn:0.75, freeze:1.00, shock:1.15, range:-0.15},
  cold  :{n:'\u2744\uFE0F \uD55C\uD30C', col:'#bfe9ff', burn:0.85, freeze:1.40, shock:1.00, range:-0.10},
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

/* v785: 사거리 보정을 전 유닛·양방향으로 일원화
   기존 구현 결함 — ①같은 카드의 "첫 아군 1기"에게만 1회 적용(break) ②날씨가 바뀌어도 해제되지 않아
   안개에서 소환된 유닛은 영구히 사거리가 줄고, 맑음에서 소환된 유닛은 안개가 와도 영향이 없었다.
   → 유닛별 기본 사거리(_wBase)를 1회 기록하고 120ms 정합 루프에서 (기본+현재 날씨 보정)으로 매번 맞춘다. */
function rangeBase(u){ if(u.__wBase===undefined){ u.__wBase=(u.c&&typeof u.c.range==='number')?u.c.range:1; } return u.__wBase; }
var __wRangeLoop=setInterval(function(){
  try{
    var g=ST(); if(!g||g.scene!=='battle') return;
    var add=(W[ST_.w]&&typeof W[ST_.w].range==='number')?W[ST_.w].range:0;
    for(var i=0;i<units.length;i++){ var u=units[i];
      if(!u||u.dead||u.team!=='blue'||u.isTower||!u.c) continue;
      var want=+(Math.max(0.4,rangeBase(u)+add)).toFixed(2);
      if(Math.abs((u.c.range||0)-want)>0.001){
        if(!u.__wCloned){ u.c=Object.assign({},u.c); u.__wCloned=1; }
        u.c.range=want;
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
      /* 화염: burnDps 배율 */
      if(u.burnT>0&&wb!==1){
        if(!u.__wBurn){ u.__wBurn=1; u.burnDps=Math.max(1,Math.round((u.burnDps||0)*wb)); }
      } else if(u.burnT<=0&&u.__wBurn){ u.__wBurn=0; }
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

/* ---- 화면 칩 ---- */
function paintChip(){
  try{
    var el=document.getElementById('ra-weather-chip');
    if(!el){
      el=document.createElement('div'); el.id='ra-weather-chip';
      el.style.cssText='position:fixed;z-index:99980;padding:2px 7px;border-radius:9px;'+
        'font:800 10px/1.2 system-ui,sans-serif;background:rgba(8,14,26,.80);border:1px solid rgba(255,255,255,.26);'+
        'pointer-events:none;letter-spacing:-.3px;white-space:nowrap;max-width:78px;overflow:hidden;text-overflow:ellipsis';
      document.body.appendChild(el);
    }
    var c=W[ST_.w]||W.clear;
    var bt=ST();
    el.textContent=c.n+' '+Math.max(0,Math.round(90-(ST_.since||0)))+'s';
    el.style.color=c.col;
    el.style.display=(bt&&bt.scene==='battle')?'block':'none';
    /* v762: 시간 표시 오른쪽 — 타이머 우측 끝 + 6px, 상단 HUD 행과 같은 y */
    var tm=document.getElementById('timer');
    if(tm){
      var tr=tm.getBoundingClientRect();
      el.style.left=Math.round(tr.right+6)+'px';
      el.style.top=Math.round(tr.top+(tr.height-16)/2)+'px';
    } else { el.style.left='72px'; el.style.top='8px'; }
  }catch(e){}
}
setInterval(paintChip,500);

try{ if(typeof startMatch==='function'){ var __sm=startMatch;
  startMatch=function(){ var r=__sm.apply(null,arguments); begin(); return r; }; } }catch(e){}
try{ setTimeout(begin,500); }catch(e){}
})();
