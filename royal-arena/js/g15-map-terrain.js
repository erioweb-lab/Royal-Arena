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
  /* v752: 9맵 지형 정체성 — 개수·배치·종류를 맵마다 다르게(교량 x·타워 x와 정렬, 통로 차단 금지) */
  royal :[{x:5.2,y:20.2,r:0.70,k:'wall'},{x:12.8,y:20.2,r:0.70,k:'wall'}],
  frost :[{x:5.4,y:18.2,r:0.90,k:'crystal'},{x:12.6,y:18.2,r:0.90,k:'crystal'},{x:7.6,y:13.0,r:0.70,k:'crystal'},{x:10.4,y:10.4,r:0.62,k:'crystal'}],
  lava  :[{x:4.0,y:19.6,r:0.95,k:'spire'},{x:14.0,y:19.6,r:0.95,k:'spire'},{x:8.3,y:16.4,r:0.80,k:'spire'},{x:9.7,y:16.4,r:0.80,k:'spire'},{x:9.0,y:21.6,r:0.70,k:'vent'}],
  waste :[{x:4.2,y:21.4,r:0.85,k:'dune'},{x:6.8,y:17.4,r:0.90,k:'pillar'},{x:11.2,y:20.8,r:0.80,k:'dune'},{x:14.0,y:16.8,r:0.90,k:'pillar'},{x:8.4,y:12.4,r:0.70,k:'pillar'},{x:12.8,y:9.6,r:0.60,k:'dune'}],
  abyss :[{x:5.0,y:21.2,r:0.95,k:'pit'},{x:7.6,y:17.8,r:0.85,k:'pit'},{x:10.4,y:14.6,r:0.90,k:'pit'},{x:13.0,y:21.2,r:0.95,k:'pit'},{x:9.9,y:10.6,r:0.70,k:'pit'}],
  sky   :[{x:5.6,y:18.4,r:0.90,k:'isle'},{x:12.4,y:18.4,r:0.90,k:'isle'},{x:9.0,y:11.8,r:0.70,k:'isle'}],
  tomb  :[{x:4.4,y:20.6,r:0.75,k:'grave'},{x:7.4,y:17.8,r:0.70,k:'grave'},{x:8.4,y:21.4,r:0.65,k:'grave'},{x:10.0,y:18.4,r:0.80,k:'crypt'},{x:10.9,y:21.2,r:0.65,k:'grave'},{x:13.2,y:17.6,r:0.70,k:'grave'},{x:7.6,y:13.2,r:0.70,k:'crypt'}],
  dusk  :[{x:4.8,y:20.8,r:0.80,k:'rune'},{x:7.4,y:18.6,r:0.70,k:'rune'},{x:10.6,y:20.4,r:0.75,k:'rune'},{x:13.2,y:18.2,r:0.80,k:'rune'},{x:10.6,y:9.8,r:0.60,k:'rune'},{x:6.2,y:11.4,r:0.65,k:'rune'}],
  divine:[{x:4.6,y:21.0,r:0.85,k:'altar'},{x:13.4,y:21.0,r:0.85,k:'altar'},{x:7.2,y:18.4,r:0.70,k:'light'},{x:10.8,y:18.4,r:0.70,k:'light'},{x:9.0,y:13.0,r:0.75,k:'altar'}]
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
         cloud:['#e8f2ff','#a9c4de'],grave:['#b8b2a0','#6a6558'],rune:['#c9a6ff','#7a5cc0'],light:['#ffe9a8','#c99f3c'],
         wall:['#b4ac9c','#5f584c'],crystal:['#dcf5ff','#4e93b8'],spire:['#6f5e55','#2a211d'],vent:['#ffb35c','#5a1f0a'],
         dune:['#e8d29c','#a8854e'],pillar:['#cfbd94','#7d6a44'],pit:['#8bd96f','#1e3c1a'],isle:['#f0f8ff','#9fbdd6'],
         crypt:['#c6c3b1','#5c5949'],altar:['#fdf3cf','#b99a4e']};
/* v754: 지형 소품 생성형 아트 — 로드 실패 시 벡터 폴백 유지 */
var PROP={};
['wall','crystal','spire','vent','dune','pillar','pit','grave','crypt','rune','altar','light','isle'].forEach(function(k){
  var im=new Image(); im.__valid=true; im.onerror=function(){ im.__valid=false; };
  im.src='assets/ra_prop_'+k+'.png?v=754'; PROP[k]=im; });
window.__propSpr=PROP;
/* v752: 맵별 바닥 데칼 — 장애물 아래 깔려 지형 정체성을 만든다(충돌 없음) */
function decals(tk,T,n){
  try{
    var bx=(typeof BAND==='number')?BAND:0, i, x, y;
    if(tk==='royal'){ ctx.globalAlpha=0.10; ctx.strokeStyle='#cfd8e6'; ctx.lineWidth=1;
      for(i=0;i<7;i++){ y=(6+i*3.1)*T; ctx.beginPath(); ctx.moveTo(-bx,y); ctx.lineTo(-bx+18*T,y+Math.sin(i)*4); ctx.stroke(); }
    } else if(tk==='frost'){ ctx.globalAlpha=0.16; ctx.fillStyle='#dff2ff';
      for(i=0;i<6;i++){ x=(2+(i*2.9)%15)*T; y=(7+(i*3.7)%18)*T; ctx.beginPath(); ctx.ellipse(x,y,T*0.9,T*0.34,0.4,0,7); ctx.fill(); }
      ctx.globalAlpha=0.22; ctx.strokeStyle='#bfe9ff'; ctx.lineWidth=1.2;
      for(i=0;i<5;i++){ x=(3+(i*3.3)%14)*T; y=(8+(i*4.1)%17)*T; ctx.beginPath(); ctx.moveTo(x-T*0.5,y); ctx.lineTo(x,y-T*0.22); ctx.lineTo(x+T*0.4,y+T*0.08); ctx.stroke(); }
    } else if(tk==='lava'){ ctx.globalAlpha=0.20; ctx.fillStyle='#120b08';
      for(i=0;i<5;i++){ x=(2+(i*3.7)%15)*T; y=(6+(i*4.3)%19)*T; ctx.beginPath(); ctx.ellipse(x,y,T*0.7,T*0.30,0,0,7); ctx.fill(); }
      ctx.globalAlpha=0.55; ctx.strokeStyle='#ff8a3c'; ctx.lineWidth=2;
      for(i=0;i<4;i++){ x=(2.5+(i*4.1)%14)*T; y=(7+(i*5.1)%17)*T; ctx.beginPath(); ctx.moveTo(x-T*0.55,y); ctx.lineTo(x-T*0.1,y-T*0.18); ctx.lineTo(x+T*0.2,y+T*0.10); ctx.lineTo(x+T*0.6,y-T*0.05); ctx.stroke(); }
    } else if(tk==='waste'){ ctx.globalAlpha=0.14; ctx.strokeStyle='#f0dcaa'; ctx.lineWidth=1.4;
      for(i=0;i<8;i++){ x=(1.5+(i*2.6)%16)*T; y=(5+(i*3.9)%21)*T; ctx.beginPath(); ctx.arc(x,y,T*0.8,Math.PI*1.05,Math.PI*1.85); ctx.stroke(); }
    } else if(tk==='abyss'){ ctx.globalAlpha=0.12; ctx.fillStyle='#8bd96f';
      for(i=0;i<6;i++){ x=(2+(i*3.1)%15)*T; y=(6+(i*4.7)%19)*T; ctx.beginPath(); ctx.ellipse(x,y,T*0.55,T*0.26,0.2,0,7); ctx.fill(); }
    } else if(tk==='sky'){ ctx.globalAlpha=0.16; ctx.fillStyle='#ffffff';
      for(i=0;i<5;i++){ x=(1.5+(i*3.6)%16)*T; y=(5+(i*4.9)%21)*T; ctx.beginPath(); ctx.ellipse(x,y,T*1.1,T*0.22,0.1,0,7); ctx.fill(); }
    } else if(tk==='tomb'){ ctx.globalAlpha=0.13; ctx.fillStyle='#39402f';
      for(i=0;i<7;i++){ x=(2+(i*2.8)%15)*T; y=(6+(i*3.6)%20)*T; ctx.beginPath(); ctx.ellipse(x,y,T*0.5,T*0.2,0,0,7); ctx.fill(); }
    } else if(tk==='dusk'){ ctx.globalAlpha=0.16; ctx.strokeStyle='#e8c9a0'; ctx.lineWidth=1.4;
      for(i=0;i<4;i++){ x=(3+(i*3.9)%14)*T; y=(7+(i*4.4)%18)*T; ctx.beginPath(); ctx.arc(x,y,T*0.7,0,7); ctx.stroke(); ctx.beginPath(); ctx.arc(x,y,T*0.42,0.6,4.2); ctx.stroke(); }
    } else if(tk==='divine'){ ctx.globalAlpha=0.10; ctx.strokeStyle='#ffeeb0'; ctx.lineWidth=1;
      for(i=0;i<5;i++){ y=(7+i*3.2)*T; ctx.beginPath(); ctx.moveTo(-bx,y); ctx.lineTo(-bx+18*T,y); ctx.stroke(); }
      ctx.globalAlpha=0.22; ctx.fillStyle='#fff6cf';
      for(i=0;i<4;i++){ x=(5+i*3.1)*T; y=(9+i*4.2)*T; ctx.beginPath(); ctx.arc(x,y,2.2,0,7); ctx.fill(); }
    }
    ctx.globalAlpha=1;
  }catch(e){}
}
function drawObst(){
  try{
    var L=OBST[key()]; if(!L||!L.length) return;
    var T=TILE, n=performance.now()/1000;
    decals(key(),T,n);
    for(var i=0;i<L.length;i++){ var o=L[i], cx=o.x*T, cy=o.y*T, R=o.r*T*0.62, c=COL[o.k]||COL.rock;
      var sp=PROP[o.k];
      if(sp&&sp.complete&&sp.naturalWidth>0&&sp.__valid!==false){   /* v754: 생성형 소품 아트 */
        var dw=o.r*T*3.15, dh=dw*0.96;
        try{ window.__propDraw=(window.__propDraw||0)+1;
          window.__propSeen=window.__propSeen||{}; window.__propSeen[o.k]=(window.__propSeen[o.k]||0)+1; }catch(e){}
        ctx.save();
        ctx.fillStyle='rgba(0,0,0,.32)';
        ctx.beginPath(); ctx.ellipse(cx,cy+R*0.70,R*1.15,R*0.40,0,0,7); ctx.fill();
        /* v755: 착지 발광 링 — 밝은 지면(신계)·어두운 지면(묘지) 모두에서 윤곽을 확보 */
        try{
          var ring=c[0], rg2=ctx.createRadialGradient(cx,cy+R*0.2,R*0.15,cx,cy+R*0.2,R*1.42);
          rg2.addColorStop(0,'rgba(255,255,255,.16)'); rg2.addColorStop(1,'rgba(0,0,0,0)');
          ctx.globalAlpha=0.55; ctx.fillStyle=rg2;
          ctx.beginPath(); ctx.ellipse(cx,cy+R*0.2,R*1.42,R*0.78,0,0,7); ctx.fill();
          ctx.globalAlpha=0.85; ctx.strokeStyle=ring; ctx.lineWidth=2;
          ctx.beginPath(); ctx.ellipse(cx,cy+R*0.34,R*1.10,R*0.52,0,0,7); ctx.stroke();
          ctx.globalAlpha=1;
        }catch(e){}
        ctx.globalAlpha=0.97;
        ctx.drawImage(sp,cx-dw/2,cy-dh*0.60,dw,dh);
        ctx.restore();
        continue; }
      ctx.save();
      ctx.fillStyle='rgba(0,0,0,.28)';
      ctx.beginPath(); ctx.ellipse(cx,cy+R*0.55,R*1.02,R*0.42,0,0,7); ctx.fill();
      var g=ctx.createRadialGradient(cx-R*0.35,cy-R*0.45,R*0.15,cx,cy,R*1.12);
      g.addColorStop(0,c[0]); g.addColorStop(1,c[1]);
      ctx.fillStyle=g;
      if(o.k==='cloud'){ for(var q=0;q<3;q++){ ctx.beginPath(); ctx.arc(cx+(q-1)*R*0.55,cy+Math.sin(n*1.4+q)*R*0.12,R*0.62,0,7); ctx.fill(); } }
      else if(o.k==='wall'){ for(var wq=0;wq<3;wq++){ ctx.beginPath(); ctx.rect(cx-R*0.95+wq*R*0.66, cy-R*0.45+(wq%2)*R*0.18, R*0.58, R*0.52); ctx.fill(); ctx.globalAlpha=0.35; ctx.fillStyle='rgba(255,255,255,.35)'; ctx.fillRect(cx-R*0.95+wq*R*0.66, cy-R*0.45+(wq%2)*R*0.18, R*0.58, 2); ctx.globalAlpha=1; ctx.fillStyle=g; } }
      else if(o.k==='crystal'){ for(var cq=0;cq<3;cq++){ var cw=R*(0.30-cq*0.06), ch=R*(1.05-cq*0.18);
          ctx.beginPath(); ctx.moveTo(cx+(cq-1)*R*0.42, cy+R*0.30); ctx.lineTo(cx+(cq-1)*R*0.42-cw, cy-R*0.05); ctx.lineTo(cx+(cq-1)*R*0.42, cy-ch); ctx.lineTo(cx+(cq-1)*R*0.42+cw, cy-R*0.05); ctx.closePath(); ctx.fill();
          ctx.globalAlpha=0.55; ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.moveTo(cx+(cq-1)*R*0.42, cy-ch); ctx.lineTo(cx+(cq-1)*R*0.42+cw*0.5, cy-ch*0.35); ctx.lineTo(cx+(cq-1)*R*0.42, cy-R*0.05); ctx.closePath(); ctx.fill(); ctx.globalAlpha=1; ctx.fillStyle=g; } }
      else if(o.k==='spire'){ ctx.beginPath(); ctx.moveTo(cx-R*0.52,cy+R*0.40); ctx.lineTo(cx-R*0.26,cy-R*0.95); ctx.lineTo(cx+R*0.10,cy-R*1.05); ctx.lineTo(cx+R*0.42,cy+R*0.40); ctx.closePath(); ctx.fill();
          ctx.globalAlpha=0.45; ctx.fillStyle='#ff8a3c'; ctx.fillRect(cx-R*0.46,cy+R*0.22,R*0.92,R*0.10); ctx.globalAlpha=1; ctx.fillStyle=g; }
      else if(o.k==='vent'){ ctx.beginPath(); ctx.ellipse(cx,cy,R*0.92,R*0.50,0,0,7); ctx.fill();
          ctx.globalAlpha=0.75; ctx.fillStyle='#ffd08a'; ctx.beginPath(); ctx.ellipse(cx,cy+R*0.04,R*0.42+Math.sin(n*3+i)*2,R*0.20,0,0,7); ctx.fill(); ctx.globalAlpha=1; ctx.fillStyle=g; }
      else if(o.k==='dune'){ ctx.beginPath(); ctx.moveTo(cx-R,cy+R*0.30); ctx.quadraticCurveTo(cx-R*0.30,cy-R*0.85,cx+R*0.25,cy-R*0.30); ctx.quadraticCurveTo(cx+R*0.70,cy-R*0.05,cx+R,cy+R*0.30); ctx.closePath(); ctx.fill();
          ctx.globalAlpha=0.35; ctx.strokeStyle='#fff2cf'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(cx-R*0.7,cy+R*0.12); ctx.quadraticCurveTo(cx-R*0.2,cy-R*0.42,cx+R*0.35,cy-R*0.10); ctx.stroke(); ctx.globalAlpha=1; }
      else if(o.k==='pillar'){ ctx.beginPath(); ctx.rect(cx-R*0.34,cy-R*0.95,R*0.68,R*1.35); ctx.fill();
          ctx.fillRect(cx-R*0.58,cy+R*0.30,R*1.16,R*0.22); ctx.fillRect(cx-R*0.52,cy-R*0.98,R*1.04,R*0.18);
          ctx.globalAlpha=0.30; ctx.fillStyle='#fff6dd'; ctx.fillRect(cx-R*0.12,cy-R*0.60,R*0.10,R*0.85); ctx.globalAlpha=1; ctx.fillStyle=g; }
      else if(o.k==='pit'){ ctx.beginPath(); ctx.ellipse(cx,cy,R*0.95,R*0.55,0,0,7); ctx.fill();
          ctx.globalAlpha=0.85; ctx.fillStyle='#0d1a0c'; ctx.beginPath(); ctx.ellipse(cx,cy+R*0.05,R*0.62,R*0.32,0,0,7); ctx.fill();
          ctx.globalAlpha=0.55; ctx.fillStyle='#a5e85c'; for(var bq=0;bq<3;bq++){ ctx.beginPath(); ctx.arc(cx+Math.sin(n*1.6+bq*2.1+i)*R*0.42, cy+R*0.02+Math.cos(n*2.2+bq)*R*0.16, 1.6+(bq%2),0,7); ctx.fill(); }
          ctx.globalAlpha=1; ctx.fillStyle=g; }
      else if(o.k==='isle'){ for(var qq=0;qq<3;qq++){ ctx.beginPath(); ctx.arc(cx+(qq-1)*R*0.52,cy+Math.sin(n*1.2+qq+i)*R*0.10,R*0.55,0,7); ctx.fill(); }
          ctx.globalAlpha=0.75; ctx.fillStyle='#7fd08a'; ctx.beginPath(); ctx.ellipse(cx,cy-R*0.30,R*0.72,R*0.26,0,0,7); ctx.fill(); ctx.globalAlpha=1; ctx.fillStyle=g; }
      else if(o.k==='crypt'){ ctx.beginPath(); ctx.rect(cx-R*0.72,cy-R*0.42,R*1.44,R*0.84); ctx.fill();
          ctx.globalAlpha=0.40; ctx.fillStyle='#3a382e'; ctx.fillRect(cx-R*0.72,cy-R*0.42,R*1.44,R*0.16); ctx.fillRect(cx-R*0.06,cy-R*0.26,R*0.12,R*0.52); ctx.globalAlpha=1; ctx.fillStyle=g; }
      else if(o.k==='altar'){ for(var aq=0;aq<3;aq++){ ctx.beginPath(); ctx.rect(cx-R*(0.80-aq*0.20), cy+R*0.34-aq*R*0.28, R*(1.60-aq*0.40), R*0.28); ctx.fill(); }
          ctx.globalAlpha=0.6; ctx.fillStyle='#fff6cf'; ctx.beginPath(); ctx.arc(cx,cy-R*0.42,R*0.20+Math.sin(n*2+i)*1.2,0,7); ctx.fill(); ctx.globalAlpha=1; ctx.fillStyle=g; }
      else { ctx.beginPath();
        for(var a2=0;a2<7;a2++){ var ang=a2/7*6.2832, rr=R*(0.86+0.16*Math.sin(i*3.1+a2*2.2));
          if(a2===0) ctx.moveTo(cx+Math.cos(ang)*rr,cy+Math.sin(ang)*rr*0.78);
          else ctx.lineTo(cx+Math.cos(ang)*rr,cy+Math.sin(ang)*rr*0.78); }
        ctx.closePath(); ctx.fill(); }
      ctx.globalAlpha=0.5; ctx.strokeStyle=c[1]; ctx.lineWidth=1.6; ctx.stroke(); ctx.globalAlpha=1;
      if(o.k==='venom'||o.k==='rune'||o.k==='light'||o.k==='pit'||o.k==='altar'||o.k==='vent'||o.k==='crystal'){
        ctx.globalAlpha=0.35+0.2*Math.sin(n*2+i); ctx.fillStyle=c[0];
        ctx.beginPath(); ctx.arc(cx,cy,R*0.42,0,7); ctx.fill(); ctx.globalAlpha=1; }
      /* v752: 묘비·독구덩이 대비 보강 — 어두운 바닥에서 형태가 읽히도록 밝은 림 */
      if(o.k==='grave'||o.k==='crypt'){ ctx.globalAlpha=0.60; ctx.strokeStyle='#e9e4cf'; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(cx,cy-R*0.04,R*0.96,R*0.60,0,0,7); ctx.stroke(); ctx.globalAlpha=1; }
      if(o.k==='pit'){ ctx.globalAlpha=0.90; ctx.strokeStyle='#b6ff7a'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.ellipse(cx,cy,R*0.97,R*0.55,0,0,7); ctx.stroke(); ctx.globalAlpha=1; }
      ctx.restore(); }
  }catch(e){}
}
try{
  if(typeof drawStatic==='function'){ var __ds=drawStatic; drawStatic=function(){ var r=__ds.apply(null,arguments); drawObst(); return r; }; }
}catch(e){}
window.__mapTerrain={key:key,obst:function(){ return OBST[key()]||[]; },towerX:function(){ return TOWX[key()]||TOWX.royal; }};
})();
