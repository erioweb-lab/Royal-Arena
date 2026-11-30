/* v659: 맵 지형 차별화 — B2 타워 배치 변형 + B3 지형 장애물(회피 반발) */
(function(){
'use strict';
function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
function key(){ try{ return (window.__mapTheme&&window.__mapTheme.key())||'royal'; }catch(e){ return 'royal'; } }

/* B2: 프린세스 타워 x — 다리 위치와 정렬해 방어선이 맵마다 다르게 읽히도록 */
var TOWX={royal:[3.5,14.5], frost:[3.5,14.5], lava:[6.5,11.5], waste:[2.5,15.5],
          abyss:[3.5,14.5], sky:[2.5,15.5], tomb:[6,12], dusk:[3.5,14.5], divine:[6,12]};
var TOWY={royal:25.5, frost:25.5, lava:26.2, waste:25.4, abyss:25.5, sky:25.4, tomb:26.2, dusk:25.5, divine:26.2};

/* B3: 장애물 — 다리·진입로를 비켜 배치(경로 차단 금지). 반발만 적용해 끼임 불가 */
var OBST={
  royal :[],
  frost :[{x:6.2,y:18.6,r:0.95,k:'ice'},{x:11.8,y:18.6,r:0.95,k:'ice'},{x:9,y:12.4,r:0.8,k:'ice'}],
  lava  :[{x:4.6,y:19.2,r:0.9,k:'rock'},{x:13.4,y:19.2,r:0.9,k:'rock'},{x:9,y:13.0,r:1.0,k:'rock'}],
  waste :[{x:6.4,y:19.6,r:0.85,k:'rock'},{x:11.6,y:19.6,r:0.85,k:'rock'},{x:9,y:11.8,r:0.85,k:'rock'}],
  abyss :[{x:6.2,y:19.0,r:0.9,k:'venom'},{x:11.8,y:19.0,r:0.9,k:'venom'},{x:9,y:19.0,r:0.75,k:'venom'}],
  sky   :[{x:6.4,y:19.4,r:0.8,k:'cloud'},{x:11.6,y:19.4,r:0.8,k:'cloud'}],
  tomb  :[{x:4.8,y:19.4,r:0.9,k:'grave'},{x:13.2,y:19.4,r:0.9,k:'grave'},{x:9,y:12.0,r:0.85,k:'grave'}],
  dusk  :[{x:6.4,y:19.0,r:0.85,k:'rune'},{x:11.6,y:19.0,r:0.85,k:'rune'},{x:9,y:12.6,r:0.9,k:'rune'}],
  divine:[{x:4.8,y:19.6,r:0.85,k:'light'},{x:13.2,y:19.6,r:0.85,k:'light'},{x:9,y:12.2,r:0.95,k:'light'}]
};
window.__mapObst=OBST;
window.__mapTowerX=TOWX;

/* B2 적용 — buildTowers 래핑 */
try{
  if(typeof buildTowers==='function'){
    var __bt=buildTowers;
    buildTowers=function(){
      var r=__bt.apply(null,arguments);
      try{
        var k=key(), tx=TOWX[k]||TOWX.royal, ty=TOWY[k]||25.5;
        var bp=[], br=[];
        for(var i=0;i<towers.length;i++){ var t=towers[i];
          if(t.kind!=='princess') continue;
          (t.team==='blue'?bp:br).push(t); }
        bp.sort(function(a,b){return a.x-b.x;}); br.sort(function(a,b){return a.x-b.x;});
        if(bp[0]){ bp[0].x=tx[0]; bp[0].y=ty; }
        if(bp[1]){ bp[1].x=tx[1]; bp[1].y=ty; }
        if(br[0]){ br[0].x=tx[0]; br[0].y=ROWS-ty; }
        if(br[1]){ br[1].x=tx[1]; br[1].y=ROWS-ty; }
        window.__towPlaced=[tx[0],tx[1],ty];
      }catch(e){}
      return r;
    };
  }
}catch(e){}

/* B3 회피 — moveUnit 래핑(비행 제외, 최소 반발) */
try{
  if(typeof moveUnit==='function'){
    var __mv=moveUnit;
    moveUnit=function(u,dt){
      var r=__mv.apply(null,arguments);
      try{
        if(u&&!u.dead&&u.c&&!u.c.flying&&!u.building){
          var L=OBST[key()]; if(L&&L.length){
            for(var i=0;i<L.length;i++){ var o=L[i];
              var dx=u.x-o.x, dy=u.y-o.y, d=Math.hypot(dx,dy), R=o.r+0.42;
              if(d<R&&d>0.0001){ var push=(R-d)*0.55; u.x+=dx/d*push; u.y+=dy/d*push; u._obst=1; }
            }
            u.x=Math.max(0.6,Math.min(COLS-0.6,u.x)); u.y=Math.max(0.6,Math.min(ROWS-0.6,u.y));
          }
        }
      }catch(e){}
      return r;
    };
  }
}catch(e){}

/* B3 렌더 — drawStatic 래핑(지면 위, 유닛 아래) */
var COL={ice:['#bfe9ff','#6fb6d8'],rock:['#a8a094','#6b6357'],venom:['#8fd06a','#3f7a2e'],
         cloud:['#e8f2ff','#a9c4de'],grave:['#b8b2a0','#6a6558'],rune:['#c9a6ff','#7a5cc0'],light:['#ffe9a8','#c99f3c']};
function drawObst(){
  try{
    var L=OBST[key()]; if(!L||!L.length) return;
    var T=TILE, n=performance.now()/1000;
    for(var i=0;i<L.length;i++){ var o=L[i], cx=o.x*T, cy=o.y*T, R=o.r*T*0.62, c=COL[o.k]||COL.rock;
      ctx.save();
      ctx.fillStyle='rgba(0,0,0,.28)';
      ctx.beginPath(); ctx.ellipse(cx,cy+R*0.55,R*1.02,R*0.42,0,0,7); ctx.fill();
      var g=ctx.createRadialGradient(cx-R*0.35,cy-R*0.45,R*0.15,cx,cy,R*1.12);
      g.addColorStop(0,c[0]); g.addColorStop(1,c[1]);
      ctx.fillStyle=g;
      if(o.k==='cloud'){ for(var q=0;q<3;q++){ ctx.beginPath(); ctx.arc(cx+(q-1)*R*0.55,cy+Math.sin(n*1.4+q)*R*0.12,R*0.62,0,7); ctx.fill(); } }
      else { ctx.beginPath();
        for(var a2=0;a2<7;a2++){ var ang=a2/7*6.2832, rr=R*(0.86+0.16*Math.sin(i*3.1+a2*2.2));
          if(a2===0) ctx.moveTo(cx+Math.cos(ang)*rr,cy+Math.sin(ang)*rr*0.78);
          else ctx.lineTo(cx+Math.cos(ang)*rr,cy+Math.sin(ang)*rr*0.78); }
        ctx.closePath(); ctx.fill(); }
      ctx.globalAlpha=0.5; ctx.strokeStyle=c[1]; ctx.lineWidth=1.6; ctx.stroke(); ctx.globalAlpha=1;
      if(o.k==='venom'||o.k==='rune'||o.k==='light'){
        ctx.globalAlpha=0.35+0.2*Math.sin(n*2+i); ctx.fillStyle=c[0];
        ctx.beginPath(); ctx.arc(cx,cy,R*0.42,0,7); ctx.fill(); ctx.globalAlpha=1; }
      ctx.restore(); }
  }catch(e){}
}
try{
  if(typeof drawStatic==='function'){ var __ds=drawStatic; drawStatic=function(){ var r=__ds.apply(null,arguments); drawObst(); return r; }; }
}catch(e){}
window.__mapTerrain={key:key,obst:function(){ return OBST[key()]||[]; },towerX:function(){ return TOWX[key()]||TOWX.royal; }};
})();
