/* v759: 지형 점령 — 아군이 2초 머물면 점령, 지형 버프가 아군에게 발동. 적이 점령하면 대칭 */
(function(){
'use strict';
function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
function key(){ try{ return (window.__mapTheme&&__mapTheme.key())||'royal'; }catch(e){ return 'royal'; } }

/* 지형별 점령 버프 */
var CAP={
  altar :{n:'제단 축복', col:'#ffe9a8', heal:3},
  light :{n:'성광 가호', col:'#fff2c4', heal:2, dmg:1.05},
  rune  :{n:'룬 가속',   col:'#c9a6ff', cdr:0.90},
  isle  :{n:'부유 고지', col:'#e8f2ff', range:0.5},
  grave :{n:'망자 방벽', col:'#b8b2a0', def:0.94},
  crypt :{n:'봉인 방벽', col:'#c6c3b1', def:0.92},
  pillar:{n:'석주 엄폐', col:'#cfbd94', def:0.95},
  wall  :{n:'방벽 엄폐', col:'#d8d2c4', def:0.96},
  crystal:{n:'결정 냉기',col:'#bfe9ff', dmg:1.06},
  spire :{n:'암벽 고지', col:'#a8a094', range:0.4},
  dune  :{n:'사구 은폐', col:'#e8cf9a', def:0.95},
  vent  :{n:'분출 가속', col:'#ff9d3c', dmg:1.08},
  pit   :{n:'독안개',    col:'#a5e85c', dmg:1.05}
};
window.__raCapCfg=CAP;

var NEED=2.0;   /* 점령에 필요한 연속 체류 시간(초) */
var DBG={captured:0,last:null};

function applyBuff(u,cp){
  try{
    if(!u||u.dead) return null;
    if(cp.heal){ var h0=u.hp||0; u.hp=Math.min(u.maxHp||h0,(u.hp||0)+cp.heal); return 'heal'; }
    if(cp.dmg){ u.dmgMul=Math.max(u.dmgMul||1,cp.dmg); u.__capDmg=1; return 'dmg'; }
    if(cp.def){ u.defMul=Math.min(u.defMul||1,cp.def); u.__capDef=1; return 'def'; }
    if(cp.range){ u.rangeAdd=Math.max(u.rangeAdd||0,cp.range); u.__capRange=1; return 'range'; }
    if(cp.cdr){ u.cdrMul=Math.min(u.cdrMul||1,cp.cdr); u.__capCdr=1; return 'cdr'; }
  }catch(e){}
  return null;
}

var lastRedraw=0;
function tick(){
  try{
    var g=ST(); if(!g||g.over||g.scene!=='battle') return;
    var L=(window.__mapTerrain&&__mapTerrain.obst)?__mapTerrain.obst():null; if(!L||!L.length) return;
    var now=(g.t||0);
    var dt=__capForceDt;
    if(dt==null){ var __ms=performance.now(); dt=Math.min(0.5,Math.max(0.02,(__ms-(window.__raCapLastMs||__ms-200))/1000)); window.__raCapLastMs=__ms; }
    for(var i=0;i<L.length;i++){
      var o=L[i]; if(!o||o.__broken) continue;
      var cp=CAP[o.k]; if(!cp) continue;
      var b=0, r=0, R=o.r+0.85;
      for(var j=0;j<units.length;j++){ var u=units[j]; if(!u||u.dead||u.isTower||u.building) continue;
        if(Math.hypot(u.x-o.x,u.y-o.y)>R) continue;
        if(u.team==='blue') b++; else r++;
        if((u.team==='blue'&&o.__owner==='blue')||(u.team==='red'&&o.__owner==='red')) applyBuff(u,cp);
      }
      var team=b>r?'blue':(r>b?'red':null);
      if(!team){ o.__capT=Math.max(0,(o.__capT||0)-dt*1.6); continue; }
      if(o.__owner===team){ continue; }
      if(o.__capTeam!==team){ o.__capTeam=team; o.__capT=0; }
      o.__capT=(o.__capT||0)+dt;
      if(o.__capT>=NEED){
        o.__owner=team; o.__capT=0; o.capAt=now;
        DBG.captured++; DBG.last={k:o.k,team:team,x:+o.x.toFixed(2),y:+o.y.toFixed(2),t:+now.toFixed(1)};
        try{ floats.push({dx:0,dy:0,x:o.x,y:o.y-0.9,
          txt:(team==='blue'?'🔵 ':'🔴 ')+cp.n+(team==='blue'?' 점령':' 적 점령'),t:1.2,col:cp.col,big:true}); }catch(e){}
        try{ fx.push({x:o.x,y:o.y,t:0,dur:0.6,kind:'ring',col:team==='blue'?'rgba(120,180,255,.95)':'rgba(255,120,120,.95)'}); }catch(e){}
        try{ sfx('cast'); }catch(e){}
        lastRedraw=now;
        try{ drawStatic(); }catch(e){}
      }
    }
  }catch(e){}
}
setInterval(tick,200);
window.__raCapStep=function(n,dt){ window.__raCapLastMs=null; __capForceDt=dt||0.2; var r=null;
  for(var i=0;i<(n||1);i++){ r=tick(); } __capForceDt=null; return {captured:DBG.captured,last:DBG.last}; };
var __capForceDt=null;

/* 점령 표시 — bgc에 직접 그린다 */
try{
  if(typeof drawStatic==='function'){
    var __ds=drawStatic;
    drawStatic=function(){
      var r=__ds.apply(null,arguments);
      try{
        var L=(window.__mapTerrain&&window.__mapTerrain.obst)?__mapTerrain.obst():null;
        var C=bgc.getContext('2d'), bx=(typeof BAND==='number')?BAND:0, T=TILE;
        C.save(); C.translate(-bx,0);
        for(var i=0;L&&i<L.length;i++){
          var o=L[i]; if(!o||o.__broken||!o.__owner) continue;
          var cp=CAP[o.k]; if(!cp) continue;
          var px=o.x*T, py=o.y*T, R=o.r*T;
          var col=o.__owner==='blue'?'rgba(120,180,255,':'rgba(255,110,110,';
          C.globalAlpha=0.55; C.strokeStyle=col+'0.95)'; C.lineWidth=3;
          C.beginPath(); C.ellipse(px,py+R*0.42,R*1.18,R*0.52,0,0,7); C.stroke();
          var rg=C.createRadialGradient(px,py,R*0.2,px,py,R*1.55);
          rg.addColorStop(0,col+'0.30)'); rg.addColorStop(1,col+'0)');
          C.globalAlpha=1; C.fillStyle=rg;
          C.beginPath(); C.ellipse(px,py+R*0.2,R*1.55,R*0.85,0,0,7); C.fill();
        }
        C.restore();
      }catch(e){}
      return r;
    };
  }
}catch(e){}

try{ if(typeof startMatch==='function'){ var __sm=startMatch;
  startMatch=function(){ var r=__sm.apply(null,arguments); DBG.captured=0; DBG.last=null; return r; }; } }catch(e){}
window.__raCapInfo=function(){ var L=(window.__mapTerrain&&window.__mapTerrain.obst)?window.__mapTerrain.obst():[];
  return {captured:DBG.captured,last:DBG.last,
    owners:L.filter(function(o){return !!o.__owner;}).map(function(o){return {k:o.k,owner:o.__owner};}),
    caps:L.filter(function(o){return !!CAP[o.k];}).length}; };
})();
