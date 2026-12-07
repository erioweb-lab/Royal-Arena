/* v759: 보스 2페이즈 — HP 50% 이하에서 원소 강화 + 지형 재편 + 시그니처 가속 */
(function(){
'use strict';
function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
function key(){ try{ return (window.__mapTheme&&__mapTheme.key())||'royal'; }catch(e){ return 'royal'; } }
function boss(){ try{ var g=ST(); if(g&&g.boss&&!g.boss.dead) return g.boss;
  for(var i=0;i<units.length;i++){ if(units[i].key==='boss'&&!units[i].dead) return units[i]; } }catch(e){}
  return null; }

var PH={active:false, at:0, map:null, terrain0:0, dmg0:0, dmg1:0, sig0:0, sig1:0};
window.__raPh2=PH;

/* 지형 재편 — 보스 주변에 소품 2기를 추가(교량·타워 진입로 회피) */
function addTerrain(n){
  try{
    var L=(window.__mapTerrain&&__mapTerrain.obst)?__mapTerrain.obst():null; if(!L) return 0;
    var k=key(), EXTRA={royal:['wall'],frost:['crystal'],lava:['spire','vent'],waste:['dune','pillar'],
      abyss:['pit'],sky:['isle'],tomb:['grave','crypt'],dusk:['rune'],divine:['altar','light']}[k]||['wall'];
    var BR=[]; try{ if(typeof BRIDGES!=='undefined'&&BRIDGES) BR=BRIDGES.slice(); }catch(e){ BR=[3.5,14.5]; }
    var TX=[]; try{ TX=window.__mapTowerX&&window.__mapTowerX[k]||[3.5,14.5]; }catch(e){ TX=[3.5,14.5]; }
    var COLS=(typeof window.COLS==='number')?window.COLS:18, added=0;
    for(var a=0;a<n;a++){
      var done=false;
      for(var t=0;t<70&&!done;t++){
        var x=1.8+Math.random()*(COLS-3.6), y=5.2+Math.random()*12.0, ok=true, i;
        for(i=0;i<BR.length;i++){ if(Math.abs(x-BR[i])<1.4){ ok=false; break; } }
        if(!ok) continue;
        for(i=0;i<TX.length;i++){ if(Math.abs(x-TX[i])<1.3&&Math.abs(y-25.5)<2.6){ ok=false; break; } }
        if(!ok) continue;
        for(i=0;i<L.length;i++){ if(Math.hypot(x-L[i].x,y-L[i].y)<L[i].r+0.98){ ok=false; break; } }
        if(!ok) continue;
        L.push({x:+x.toFixed(2),y:+y.toFixed(2),r:+(0.72+Math.random()*0.22).toFixed(2),k:EXTRA[a%EXTRA.length],__ph2:1});
        done=true; added++;
      }
    }
    if(added){ try{ drawStatic(); }catch(e){} }
    return added;
  }catch(e){ return 0; }
}

/* 원소 강화 — g27의 발동 훅을 감싸 2페이즈 배율 적용 */
try{
  if(typeof window.__bossElemHit==='function'){
    var __eh=window.__bossElemHit;
    window.__bossElemHit=function(e,u,dmg){
      var r=__eh.apply(null,arguments);
      try{
        if(!PH.active||!e||e.dead||e.isTower) return r;
        var c=(window.__bossElem||{})[key()]||null; if(!c) return r;
        if(c.freeze) e.frozenT=Math.max(e.frozenT||0,c.freeze*1.7);
        if(c.slow)   e.slowT=Math.max(e.slowT||0,c.slow*1.5);
        if(c.burn){ e.burnT=Math.max(e.burnT||0,c.burn*1.5); e.burnDps=Math.max(e.burnDps||0,Math.round((c.burnDps||0)*1.6)); }
        if(c.rot)    e.rotT=Math.max(e.rotT||0,c.rot*1.4);
        if(c.warp)   e.warpT=Math.max(e.warpT||0,c.warp*1.5);
        if(c.stun)   e.stun=Math.max(e.stun||0,c.stun*1.5);
        if(c.poison){ e._psnT=Math.max(e._psnT||0,c.poison*1.5); e._psnDps=Math.round((c.poisonDps||0)*1.7); }
        if(c.mark)   e._markT=Math.max(e._markT||0,c.mark*1.4);
      }catch(_){}
      return r;
    };
  }
}catch(e){}

function enter(b){
  PH.active=true; PH.at=(ST()&&ST().t)||0; PH.map=key();
  try{
    var a=b.__arch||null;
    if(a){ PH.dmg0=Math.round(a.dmg||0); PH.sig0=a.sigT||0;
      var a2={}; for(var k in a) a2[k]=a[k];
      a2.dmg=Math.round((a.dmg||200)*1.25);
      a2.sigT=Math.max(6,(a.sigT||14)*0.72);
      a2.sigR=(a.sigR||2.2)*1.15;
      if(a2.splash) a2.splash=a2.splash*1.2;
      b.__arch=a2; b.sigAcc=0;
      b.c.dmg=a2.dmg; b.c.range=a2.range; b.c.splash=a2.splash;
      PH.dmg1=a2.dmg; PH.sig1=a2.sigT;
    }
  }catch(e){}
  try{ PH.terrain0=(window.__mapTerrain&&__mapTerrain.obst)?__mapTerrain.obst().length:0; }catch(e){}
  PH.terrain1=PH.terrain0+addTerrain(2);
  try{ banner('💀 분노 — 보스 2페이즈! 지형이 뒤틀린다',1900); }catch(e){}
  try{ sfx('boomL'); }catch(e){}
  try{ S.shake=Math.max(S.shake||0,0.45); }catch(e){}
  try{ fx.push({x:b.x,y:b.y,t:0,dur:0.8,kind:'ring',col:'rgba(255,90,90,.95)'}); }catch(e){}
  try{ fx.push({x:b.x,y:b.y,t:0,dur:0.7,kind:'boom'}); }catch(e){}
  try{ addParts(b.x,b.y,26,'#ff6a6a',3.4,0.6,70); }catch(e){}
}

setInterval(function(){
  try{
    var g=ST(); if(!g||g.over||g.scene!=='battle') return;
    var b=boss(); if(!b) return;
    if(PH.active) return;
    var mx=b.maxHp||0, hp=b.hp||0; if(!(mx>0)) return;
    if(hp/mx<=0.5) enter(b);
  }catch(e){}
},220);

try{
  if(typeof startMatch==='function'){ var __sm=startMatch;
    startMatch=function(){ var r=__sm.apply(null,arguments);
      PH.active=false; PH.terrain0=PH.terrain1=0; PH.dmg0=PH.dmg1=0; PH.sig0=PH.sig1=0;
      return r; }; }
}catch(e){}
window.__raPh2Force=function(){ var b=boss(); if(!b) return {err:'no boss'}; if(PH.active) return {already:true}; enter(b); return {ok:true}; };
window.__raPh2Info=function(){ var b=boss();
  return {active:PH.active, at:+PH.at.toFixed(1), map:PH.map,
    hp:b?Math.round((b.hp||0)):0, max:b?Math.round(b.maxHp||0):0,
    dmg0:PH.dmg0, dmg1:PH.dmg1, sig0:PH.sig0, sig1:PH.sig1,
    terrain0:PH.terrain0, terrain1:PH.terrain1}; };
})();
