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
   · 안개: 원거리(range>1.6) 유닛 → 1.00타일(근접 표준값). 근거리 유닛은 기본 사거리 유지
   · 안개 타워 예외: 기본 ×0.55 (프린세스 7.5→4.125 · 킹 7.0→3.85) — 타워까지 1.0이면 방어 붕괴
   · 폭우 −0.15 · 한파 −0.10 (전 유닛·양 팀), 맑음 0
   · 기본 사거리(__wBase / __wBaseR)에서 매번 재계산 → 날씨 전환 시 즉시 원복·누수 없음 */
var FOG_UNIT_RANGE=1.00, FOG_TOWER_MUL=0.55, MELEE_MAX=1.6;
function rangeBase(u){ if(u.__wBase===undefined){ u.__wBase=(u.c&&typeof u.c.range==='number')?u.c.range:1; } return u.__wBase; }
function wantRangeU(base, wid2){
  if(wid2==='fog') return (base>MELEE_MAX)?FOG_UNIT_RANGE:base;
  var add=(W[wid2]&&typeof W[wid2].range==='number')?W[wid2].range:0;
  return Math.max(0.4, base+add);
}
function wantRangeT(base, wid2){
  if(wid2==='fog'&&base>0) return Math.max(0.4, base*FOG_TOWER_MUL);
  return base;
}
window.__raWeatherRangeWant=wantRangeU;
window.__raWeatherTowerWant=wantRangeT;
window.__raWeatherRangeConst={fogUnit:FOG_UNIT_RANGE, fogTower:FOG_TOWER_MUL, meleeMax:MELEE_MAX};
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

/* ---- 화면 칩 (v868: 2줄 — 남은 시간 + 날씨 효과 요약) ---- */
var SUB={ clear:'\uD654\uC5FC \u00D71.10 \u00B7 \uB0C9\uAE30 \u00D70.95',
          rain :'\uD654\uC5FC \u00D70.50 \u00B7 \uBC88\uAC1C \u00D71.50',
          cold :'\uB0C9\uAE30 \u00D71.40 \u00B7 \uD654\uC5FC \u00D70.75',
          fog  :'\uC6D0\uAC70\uB9AC 1.00 \u00B7 \uD0C0\uC6CC \u00D70.55' };
function paintChip(){
  try{
    var el=document.getElementById('ra-weather-chip');
    if(!el){
      el=document.createElement('div'); el.id='ra-weather-chip';
      el.style.cssText='position:fixed;z-index:99980;padding:2px 7px;border-radius:9px;'+
        'font:800 10px/1.15 system-ui,sans-serif;background:rgba(8,14,26,.80);border:1px solid rgba(255,255,255,.26);'+
        'pointer-events:none;letter-spacing:-.3px;white-space:nowrap;text-align:center';
      document.body.appendChild(el);
    }
    var c=W[ST_.w]||W.clear;
    var sec=Math.max(0,Math.round(90-(ST_.since||0)));
    var html='<div>'+c.n+' '+sec+'s</div><div style="font:700 8.5px/1.2 system-ui,sans-serif;opacity:.92;margin-top:1px">'+(SUB[ST_.w]||'')+'</div>';
    if(el.__wxhtml!==html){ el.innerHTML=html; el.__wxhtml=html; }
    var bt=ST();
    el.style.color=c.col;
    el.style.display=(bt&&bt.scene==='battle')?'block':'none';
    /* v762: 시간 표시 오른쪽 — 타이머 우측 끝 + 6px, 화면 밖으로 넘치지 않게 오른쪽 클램프 */
    var tm=document.getElementById('timer');
    if(tm){
      var tr=tm.getBoundingClientRect();
      var ew=el.offsetWidth||92;
      /* v868: 우측 배속 버튼(#camera-status)과 겹치지 않게 최대 폭 제한 */
      var mr=(window.innerWidth||390)-4;
      var cs=document.getElementById('camera-status'); if(cs){ var cn=(cs.closest&&cs.closest('button'))||cs; var cr=cn.getBoundingClientRect(); if(cr.left>0) mr=Math.min(mr, Math.floor(cr.left-4)); }
      var lx=Math.min(Math.round(tr.right+6), Math.max(4, Math.round((window.innerWidth||390)-ew-4)));
      el.style.maxWidth=Math.max(72, mr-lx)+'px'; el.style.overflow='hidden';
      el.style.left=lx+'px';
      el.style.top=Math.round(tr.top+(tr.height-16)/2)+'px';
    } else { el.style.left='72px'; el.style.top='8px'; }
  }catch(e){}
}
setInterval(paintChip,500);

try{ if(typeof startMatch==='function'){ var __sm=startMatch;
  startMatch=function(){ var r=__sm.apply(null,arguments); begin(); return r; }; } }catch(e){}
try{ setTimeout(begin,500); }catch(e){}
})();
