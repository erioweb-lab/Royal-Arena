/* v759: 지형 파괴 — 소품에 HP, 폭발·광역에 파괴되어 잔해로 남고 통행 가능해진다 */
(function(){
'use strict';
function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
function key(){ try{ return (window.__mapTheme&&__mapTheme.key())||'royal'; }catch(e){ return 'royal'; } }

/* 지형별 내구도 */
var HP={wall:420,crystal:320,spire:560,vent:280,dune:240,pillar:480,pit:200,
        grave:260,crypt:520,rune:400,altar:600,light:340,isle:260};
/* 파괴 시 남는 효과 */
var ONBREAK={lava:'burn',vent:'burn',frost:'freeze',abyss:'poison',tomb:'summon',sky:'shock'};

var RUB=[];   /* {x,y,r,k,t} 잔해 */
window.__raRubble=RUB;

function initHp(){
  try{
    var L=(window.__mapTerrain&&__mapTerrain.obst)?__mapTerrain.obst():[]; if(!L) return 0;
    var n=0;
    for(var i=0;i<L.length;i++){ var o=L[i]; if(o.hp===undefined){ o.maxHp=o.hp=HP[o.k]||360; n++; } }
    return n;
  }catch(e){ return 0; }
}
window.__raPropInitHp=initHp;

var DKIND={boom:1,crater:1,burnzone:1,venomzone:1,shockzone:1,plasmazone:1,stormzone:1,snowzone:1,rotzone:1};

function damageProp(o,dmg){
  try{
    if(!o||o.__broken) return false;
    if(o.hp===undefined){ o.maxHp=o.hp=HP[o.k]||360; }
    o.hp-=dmg;
    if(o.hp<=0){
      o.__broken=true;
      RUB.push({x:o.x,y:o.y,r:o.r,k:o.k,t:0});
      if(RUB.length>40) RUB.shift();
      /* 파괴 효과 */
      var eff=ONBREAK[o.k];
      try{ fx.push({x:o.x,y:o.y,t:0,dur:0.5,kind:'boom'}); }catch(e){}
      try{ addParts(o.x,o.y,14,'#b8b0a0',2.8,0.5,40); }catch(e){}
      try{ if(eff==='burn') fx.push({x:o.x,y:o.y,t:0,dur:4,kind:'burnzone',r:1.3,team:'red'});
           else if(eff==='freeze') fx.push({x:o.x,y:o.y,t:0,dur:4,kind:'snowzone',r:1.3,team:'red'});
           else if(eff==='poison') fx.push({x:o.x,y:o.y,t:0,dur:4,kind:'venomzone',r:1.3,team:'red'});
           else if(eff==='shock') fx.push({x:o.x,y:o.y,t:0,dur:3,kind:'shockzone',r:1.2,team:'red'});
           else if(eff==='summon'){ try{ spawnCard('skarmy','blue',o.x,o.y); }catch(e){} } }catch(e){}
      try{ floats.push({dx:0,dy:0,x:o.x,y:o.y-0.8,txt:'💥 지형 파괴',t:1.0,col:'#ffb14d',big:true}); }catch(e){}
      try{ S.shake=Math.max(S.shake||0,0.2); }catch(e){}
      return true;
    }
    return false;
  }catch(e){ return false; }
}
window.__raPropDamage=damageProp;

/* fx 폭발류가 소품에 피해 — fx 1개당 1회 */
function scanFx(){
  try{
    var L=(window.__mapTerrain&&__mapTerrain.obst)?__mapTerrain.obst():null; if(!L||!L.length) return 0;
    var hit=0;
    for(var i=0;i<fx.length;i++){
      var f=fx[i]; if(!f||f.__pdone||!DKIND[f.kind]) continue;
      if(!(f.dur&&f.t<0.25)) continue;
      f.__pdone=1;
      var R=(f.r||1.2)*1.15;
      for(var j=0;j<L.length;j++){ var o=L[j];
        if(Math.hypot(o.x-f.x,o.y-f.y)<=R+o.r){ if(damageProp(o,120)) hit++; } }
    }
    return hit;
  }catch(e){ return 0; }
}

/* 파괴된 소품을 목록에서 제거 — 충돌·접촉효과·렌더 모두 해제 */
var lastBroken=-1;
function sweep(){
  try{
    var L=(window.__mapTerrain&&__mapTerrain.obst)?__mapTerrain.obst():null; if(!L) return 0;
    var n=0;
    for(var i=L.length-1;i>=0;i--){ if(L[i]&&L[i].__broken){ L.splice(i,1); n++; } }
    return n;
  }catch(e){ return 0; }
}

var acc=0;
setInterval(function(){
  try{
    var g=ST(); if(!g||g.over||g.scene!=='battle') return;
    initHp();   /* v759b: g28 rebuild가 소품을 새 객체로 교체하므로 매 틱 보정 */
    scanFx();
    var n=sweep();
    if(n){ try{ drawStatic(); }catch(e){} }
  }catch(e){}
},180);

/* 잔해 렌더 — drawStatic 뒤 bgc에 직접(블릿되어도 남는다) */
try{
  if(typeof drawStatic==='function'){
    var __ds=drawStatic;
    drawStatic=function(){
      var r=__ds.apply(null,arguments);
      try{
        var C=bgc.getContext('2d'), bx=(typeof BAND==='number')?BAND:0, T=TILE;
        C.save(); C.translate(-bx,0);
        for(var i=0;i<RUB.length;i++){ var u=RUB[i], px=u.x*T, py=u.y*T, R=u.r*T;
          C.globalAlpha=0.30; C.fillStyle='#000';
          C.beginPath(); C.ellipse(px,py+R*0.35,R*0.95,R*0.34,0,0,7); C.fill();
          C.globalAlpha=0.55; C.fillStyle='#6b6357';
          for(var q=0;q<4;q++){ var a=q*1.7+u.x;
            C.beginPath(); C.ellipse(px+Math.cos(a)*R*0.45,py+Math.sin(a)*R*0.22,R*0.26,R*0.16,a,0,7); C.fill(); }
          C.globalAlpha=1;
        }
        C.restore();
      }catch(e){}
      return r;
    };
  }
}catch(e){}

try{ if(typeof startMatch==='function'){ var __sm=startMatch;
  startMatch=function(){ var r=__sm.apply(null,arguments); RUB.length=0; initHp(); return r; }; } }catch(e){}
try{ setTimeout(function(){ initHp(); },400); }catch(e){}
window.__raDestructInfo=function(){ var L=(window.__mapTerrain&&window.__mapTerrain.obst)?window.__mapTerrain.obst():[];
  return {total:L.length, hp:L.map(function(o){return o.hp!==undefined?Math.round(o.hp):null;}), rubble:RUB.length}; };
})();
