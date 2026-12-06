/* v752: 보스 원소·상태 특성 — 맵/보스별 공격 효과(빙결·화염지속·맹독·감전·시간왜곡·성광·망자표식) */
(function(){
'use strict';
function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
function key(){ try{ return (window.__mapTheme&&window.__mapTheme.key())||'royal'; }catch(e){ return 'royal'; } }
var EL={
  royal :{id:'holy',  name:'성광 충격',  col:'#ffe9a8', stun:0.45, knock:0.9, txt:'\u2726 충격'},
  frost :{id:'freeze',name:'빙결',       col:'#b4ebff', freeze:0.9, slow:1.8, txt:'\u2744 빙결'},
  lava  :{id:'burn',  name:'화염 지속',  col:'#ff9d3c', burn:3.6, burnDps:26, txt:'\uD83D\uDD25 화상'},
  waste :{id:'sand',  name:'모래 각인',  col:'#e8cf9a', slow:2.8, stunEvery:3, stun:0.3, txt:'\uD83C\uDFDC 각인'},
  abyss :{id:'poison',name:'맹독',       col:'#a5e85c', rot:4.0, poison:4.5, poisonDps:9, txt:'\u2620 중독'},
  sky   :{id:'shock', name:'감전',       col:'#cfe9ff', stun:0.55, chain:2, chainMul:0.4, txt:'\u26A1 감전'},
  tomb  :{id:'curse', name:'망자의 표식',col:'#9be07a', mark:7, txt:'\uD83D\uDC80 표식'},
  dusk  :{id:'warp',  name:'시간 왜곡',  col:'#c9a6ff', warp:2.8, slow:1.2, txt:'\u23F3 왜곡'},
  divine:{id:'judge', name:'성광 심판',  col:'#ffe9a8', burn:2.6, burnDps:22, heal:16, txt:'\u2727 심판'}
};
window.__bossElem=EL;
window.__bossElemInfo=function(){ var c=EL[key()]||EL.royal; return {map:key(),id:c.id,name:c.name}; };
function txt(u,t,col){ try{ floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.2,txt:t,t:0.75,col:col,big:false}); }catch(e){} }

window.__bossElemHit=function(e,u,dmg){
  try{
    if(!e||e.dead||e.isTower) return;
    var g=ST(); if(!g||g.over) return;
    var c=EL[key()]||EL.royal;
    if(c.freeze) e.frozenT=Math.max(e.frozenT||0,c.freeze);
    if(c.slow) e.slowT=Math.max(e.slowT||0,c.slow);
    if(c.burn){ e.burnT=Math.max(e.burnT||0,c.burn); e.burnDps=Math.max(e.burnDps||0,c.burnDps); }
    if(c.rot) e.rotT=Math.max(e.rotT||0,c.rot);
    if(c.warp) e.warpT=Math.max(e.warpT||0,c.warp);
    if(c.stun) e.stun=Math.max(e.stun||0,c.stun);
    if(c.poison){ e._psnT=Math.max(e._psnT||0,c.poison); e._psnDps=c.poisonDps; }
    if(c.mark) e._markT=Math.max(e._markT||0,c.mark);
    if(c.heal){ try{ var bs=(g.boss&&!g.boss.dead)?g.boss:null; if(bs) bs.hp=Math.min(bs.maxHp,bs.hp+c.heal); }catch(e2){} }
    if(c.knock){ try{ var bs2=g.boss||e; var ux=e.x-bs2.x, uy=e.y-bs2.y, d=Math.hypot(ux,uy)||1;
      var CX=(typeof COLS==='number'?COLS:18)-0.7, CY=(typeof ROWS==='number'?ROWS:30)-0.7;
      e.x=Math.max(0.7,Math.min(CX,e.x+ux/d*c.knock)); e.y=Math.max(0.7,Math.min(CY,e.y+uy/d*c.knock)); }catch(e3){} }
    if(c.stunEvery){ if((e.__elHits=(e.__elHits||0)+1)%c.stunEvery===0) e.stun=Math.max(e.stun||0,c.stun); }
    if(c.chain){ try{ var n=0;
      for(var i=0;i<units.length&&n<c.chain;i++){ var o=units[i]; if(o===e||o.dead||o.team!=='blue') continue;
        if(Math.hypot(o.x-e.x,o.y-e.y)>2.2) continue;
        dealDamage(o,Math.round((dmg||80)*(c.chainMul||0.4)),'red',false,u); o.stun=Math.max(o.stun||0,0.3);
        addParts(o.x,o.y-0.3,4,'#cfe9ff',2.0,0.35,0); n++; } }catch(e4){} }
    var now=(g.t||0);
    if(now-(e.__elTxtAt||-9)>0.7){ e.__elTxtAt=now; txt(e,c.txt,c.col); }
    try{ addParts(e.x,e.y-0.3,4,c.col,2.0,0.4,0); }catch(e5){}
  }catch(err){}
};

window.__bossElemTick=function(dt){
  try{
    if(!(dt>0)||dt>0.5) dt=0.016;
    var g=ST(); if(!g||g.over) return;
    for(var i=0;i<units.length;i++){ var u=units[i]; if(!u||u.dead) continue;
      if(u._psnT>0){ u._psnT-=dt; u._psnAcc=(u._psnAcc||0)+dt;
        if(!(u._psnAcc<0.5)){ u._psnAcc-=0.5; dealDamage(u,Math.round((u._psnDps||8)/2),'red',false,null);
          if(Math.random()<0.5) addParts(u.x,u.y-0.4,2,'#a5e85c',1.5,0.5,-20); } }
    }
    if(g.boss&&!g.boss.dead&&!g.__elAnn&&(g.t||0)>0.6){
      g.__elAnn=1;
      var c=EL[key()]||EL.royal, bn='';
      try{ var m=window.__raMAPS&&__raMAPS[__raMapIdx()]; bn=m?m.boss:''; }catch(e){}
      banner('\u2620 '+(bn?bn+' — ':'')+c.name,1400);
    }
  }catch(e){}
};
try{
  if(typeof window.__bossStep==='function'){ var __bs=window.__bossStep;
    window.__bossStep=function(dt){ var r=__bs.apply(null,arguments); window.__bossElemTick(dt); return r; }; }
}catch(e){}
try{
  if(typeof dealDamage==='function'){ var __dd=dealDamage;
    dealDamage=function(e,d,tm,ns,src){ var r=__dd.apply(null,arguments);
      try{ if(e&&!e.isTower&&e._markT>0&&!e.__markDone&&(e.hp<=0||e.dead)){ e.__markDone=1;
        try{ spawnCard('skarmy','red',e.x,e.y); }catch(e1){}
        try{ fx.push({x:e.x,y:e.y,t:0,dur:0.5,kind:'ring',col:'rgba(155,224,122,.9)'}); }catch(e2){} } }catch(e3){}
      return r; }; }
}catch(e){}
})();
