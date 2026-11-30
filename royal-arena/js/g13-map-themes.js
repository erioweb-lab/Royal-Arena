/* v653: 맵 테마 차별화 A~C — 지면·소품·강·타워 바닥광·환경 파티클·다리 변형·테마 존 */
try{ (function(){
  var ADD={
    tomb:{g1:'#3b4250',g2:'#47505f',speck:'rgba(190,210,225,.06)',blade:'rgba(120,150,120,.14)',road:'rgba(160,175,150,.22)',riverA:'#1d3a3a',riverB:'#2b5a52',spark:'rgba(150,240,190,.55)',bush:'#2f4a3a',flower:'#8fd6a8',stone:'#6f7a86',stoneHi:'#8b96a2',stoneEdge:'rgba(40,48,58,.5)',amb:null},
    dusk:{g1:'#4a2f33',g2:'#5a3a3c',speck:'rgba(255,205,150,.07)',blade:'rgba(220,140,90,.14)',road:'rgba(230,190,150,.20)',riverA:'#5a2a3e',riverB:'#8a4460',spark:'rgba(255,214,140,.6)',bush:'#5c3a34',flower:'#e8a2b8',stone:'#8a6f6a',stoneHi:'#a8867f',stoneEdge:'rgba(60,40,40,.5)',amb:null},
    divine:{g1:'#5a5238',g2:'#6b6144',speck:'rgba(255,240,190,.08)',blade:'rgba(255,230,150,.16)',road:'rgba(255,235,180,.26)',riverA:'#2f5a6a',riverB:'#4a8aa0',spark:'rgba(255,246,190,.7)',bush:'#6a6440',flower:'#f2e2a8',stone:'#9a9270',stoneHi:'#b8b08a',stoneEdge:'rgba(70,64,44,.5)',amb:null}
  };
  try{ if(typeof THEMES==='object'&&THEMES){ for(var k in ADD){ if(!THEMES[k]) THEMES[k]=ADD[k]; } } }catch(e){}
  try{ if(typeof GT_IM!=='undefined'&&GT_IM&&typeof Image!=='undefined'){ ['tomb','dusk','divine'].forEach(function(t){
    if(GT_IM[t]) return; var im=new Image(); im.onload=function(){ try{ drawStatic(); }catch(e){} };
    im.src='assets/ground_'+t+'.webp?v=653'; GT_IM[t]=im; }); } }catch(e){}

  try{ var __sv=localStorage.getItem('ra_theme_v1'); if(__sv&&THEMES&&THEMES[__sv]&&S&&S.theme!==__sv){ S.theme=__sv; try{ drawStatic(); }catch(e){} } }catch(e){}   /* v653: 신규 3테마 부팅 복원 */
  var ALIAS={classic:'royal',ice:'frost',wasteland:'waste',lava:'lava',abyss:'abyss',sky:'sky',tomb:'tomb',dusk:'dusk',divine:'divine'};
  var BR={royal:[3.5,14.5],frost:[3.5,14.5],lava:[6.5,11.5],waste:[2.5,15.5],abyss:[3.5,9,14.5],sky:[2.5,15.5],tomb:[6,12],dusk:[3.5,9,14.5],divine:[6,12]};
  function themeKey(){ try{ var th=(typeof S!=='undefined'&&S)?S.theme:'classic'; return ALIAS[th]||'royal'; }catch(e){ return 'royal'; } }
  function applyBridges(){ try{ var p=BR[themeKey()]||BR.royal; BRIDGES.length=0; for(var i=0;i<p.length;i++) BRIDGES.push(p[i]); }catch(e){} }
  try{ if(typeof startMatch==='function'){ var __sm=startMatch; startMatch=function(){ var __r=__sm.apply(null,arguments); try{ applyBridges(); drawStatic(); }catch(e){} return __r; }; } }catch(e){}   /* v653: 원본이 BRIDGES를 재설정하므로 호출 뒤 적용 */

  /* ---- A2 소품 + A4 강 연출: drawStatic 후 렌더 ---- */
  function props(g,tk){
    try{
      var T=THEMES[S.theme]||THEMES.classic; if(!T) return;
      var bx=(typeof BAND==='number')?BAND:0, tl=(typeof TILE==='number')?TILE:40;
      var X=function(w){ return -bx + w*tl; }, Y=function(w){ return w*tl; };
      g.save();
      if(tk==='tomb'){
        for(var i=0;i<9;i++){ var gx=1.5+((i*3.7)%16), gy=3+((i*5.3)%24);
          if(gy>19.5&&gy<22.5) continue;
          g.fillStyle='rgba(0,0,0,.30)'; g.beginPath(); g.ellipse(X(gx)+2,Y(gy)+3,tl*0.34,tl*0.13,0,0,7); g.fill();
          g.fillStyle='#7b8794'; g.beginPath(); g.moveTo(X(gx)-tl*0.18,Y(gy)+tl*0.1); g.lineTo(X(gx)-tl*0.14,Y(gy)-tl*0.26); g.lineTo(X(gx)+tl*0.14,Y(gy)-tl*0.26); g.lineTo(X(gx)+tl*0.18,Y(gy)+tl*0.1); g.closePath(); g.fill();
          g.fillStyle='rgba(255,255,255,.10)'; g.fillRect(X(gx)-tl*0.10,Y(gy)-tl*0.24,tl*0.20,3);
          g.fillStyle='rgba(150,240,190,.20)'; g.fillRect(X(gx)-tl*0.16,Y(gy)+tl*0.06,tl*0.32,2); }
        for(var j=0;j<7;j++){ var px2=2+((j*4.3)%16), py2=4+((j*3.1)%22); g.strokeStyle='rgba(220,235,245,.30)'; g.lineWidth=2;
          g.beginPath(); g.moveTo(X(px2)-tl*0.10,Y(py2)+tl*0.05); g.lineTo(X(px2)+tl*0.08,Y(py2)-tl*0.03); g.stroke(); }
      } else if(tk==='dusk'){
        for(var m=0;m<8;m++){ var mx=1.5+((m*3.3)%16), my=3+((m*4.7)%24);
          g.strokeStyle='rgba(255,206,140,.28)'; g.lineWidth=1.6; g.beginPath();
          g.moveTo(X(mx),Y(my)-tl*0.5); g.lineTo(X(mx)+tl*0.12,Y(my)); g.lineTo(X(mx)-tl*0.06,Y(my)+tl*0.5); g.stroke();
          g.strokeStyle='rgba(255,206,140,.12)'; g.beginPath(); g.arc(X(mx),Y(my),tl*0.55,0,7); g.stroke(); }
        for(var n=0;n<5;n++){ var cx2=2+((n*4.9)%15), cy2=4+((n*4.1)%22);
          g.fillStyle='#8a6f6a'; g.fillRect(X(cx2)-tl*0.16,Y(cy2)-tl*0.12,tl*0.32,tl*0.24);
          g.fillStyle='#a8867f'; g.fillRect(X(cx2)-tl*0.16,Y(cy2)-tl*0.12,tl*0.32,tl*0.05); }
      } else if(tk==='divine'){
        for(var q=0;q<6;q++){ var ax=2.5+((q*4.1)%14), ay=4+((q*4.4)%21);
          var rg=g.createRadialGradient(X(ax),Y(ay),2,X(ax),Y(ay),tl*0.75);
          rg.addColorStop(0,'rgba(255,246,190,.26)'); rg.addColorStop(1,'rgba(255,246,190,0)');
          g.fillStyle=rg; g.beginPath(); g.arc(X(ax),Y(ay),tl*0.75,0,7); g.fill();
          g.strokeStyle='rgba(255,236,170,.35)'; g.lineWidth=2; g.beginPath(); g.arc(X(ax),Y(ay),tl*0.34,0,7); g.stroke(); }
        for(var p2=0;p2<5;p2++){ var px3=1.8+((p2*5.1)%15), py3=3.5+((p2*3.9)%22);
          g.fillStyle='rgba(255,246,190,.55)'; g.fillRect(X(px3),Y(py3),3,3); g.fillRect(X(px3)-7,Y(py3)-7,3,3); }
      }
      /* A4: 강 위 테마 연출 */
      var r0=(typeof RIVER_Y0==='number')?RIVER_Y0*TILE:0, r1=(typeof RIVER_Y1==='number')?RIVER_Y1*TILE:0, rh=r1-r0;
      if(tk==='frost'){ g.fillStyle='rgba(214,240,255,.34)'; for(var f=0;f<10;f++){ var fx2=-bx+((f*7.3)%17)*tl, fy2=r0+rh*((f*0.37)%1); g.fillRect(fx2,fy2,tl*(0.5+(f%3)*0.25),3); } }
      else if(tk==='lava'){ g.strokeStyle='rgba(255,150,60,.55)'; g.lineWidth=3; for(var l=0;l<6;l++){ var ly=r0+rh*((l*0.19)%1); g.beginPath(); g.moveTo(-bx,ly); for(var s2=0;s2<=8;s2++){ g.lineTo(-bx+((s2*3.1)%17)*tl, ly+Math.sin(s2*1.7+l)*5); } g.stroke(); } }
      else if(tk==='abyss'){ g.fillStyle='rgba(120,255,170,.18)'; g.fillRect(-bx,r0,9999,rh); g.fillStyle='rgba(160,255,190,.32)'; for(var b2=0;b2<14;b2++){ g.beginPath(); g.arc(-bx+((b2*4.7)%17)*tl, r0+rh*((b2*0.31)%1), 2+(b2%3),0,7); g.fill(); } }
      else if(tk==='dusk'){ g.strokeStyle='rgba(255,190,150,.35)'; g.lineWidth=2; for(var d2=0;d2<5;d2++){ g.beginPath(); for(var w2=0;w2<=10;w2++){ var wx=-bx+w2*tl*1.7, wy=r0+rh*(0.2+d2*0.15)+Math.sin(w2*0.9+S0())*6; if(w2===0) g.moveTo(wx,wy); else g.lineTo(wx,wy); } g.stroke(); } }
      else if(tk==='tomb'){ g.strokeStyle='rgba(150,240,190,.30)'; g.lineWidth=2; for(var t2=0;t2<6;t2++){ var tx2=-bx+((t2*5.9)%17)*tl; g.beginPath(); g.moveTo(tx2,r0+4); g.lineTo(tx2+r0*0+tl*0.1,r1-4); g.stroke(); } }
      else if(tk==='divine'){ g.fillStyle='rgba(255,246,190,.12)'; g.fillRect(-bx,r0,9999,rh); }
      g.restore();
    }catch(e){}
  }
  function S0(){ return (typeof now==='number')?now*0.7:0; }
  try{ if(typeof drawStatic==='function'){ var __ds=drawStatic; drawStatic=function(){ var r=__ds.apply(null,arguments); try{ props(bgc.getContext('2d'),themeKey()); }catch(e){} return r; }; } }catch(e){}

  /* ---- A5: 타워 바닥 테마광 ---- */
  try{ if(typeof drawTower==='function'){ var __dt=drawTower; drawTower=function(t){ try{
    var T=THEMES[S.theme]||THEMES.classic, tl=TILE, px=t.x*tl, py=t.y*tl+tl*0.35;
    var col=(t.team==='blue')?'rgba(120,180,255,.30)':'rgba(255,140,120,.30)';
    var rg=ctx.createRadialGradient(px,py,tl*0.2,px,py,tl*1.05);
    rg.addColorStop(0,col); rg.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=rg; ctx.beginPath(); ctx.ellipse(px,py,tl*1.05,tl*0.45,0,0,7); ctx.fill();
  }catch(e){} return __dt.apply(null,arguments); }; } }catch(e){}

  /* ---- A3: 환경 파티클 오버레이 ---- */
  var PCFG={classic:{n:14,c:'rgba(255,255,255,.30)',v:0.35},lava:{n:22,c:'rgba(255,150,60,.55)',v:-0.55},ice:{n:30,c:'rgba(230,245,255,.75)',v:0.28},wasteland:{n:18,c:'rgba(230,205,140,.45)',v:0.5},abyss:{n:16,c:'rgba(150,255,190,.35)',v:-0.25},sky:{n:12,c:'rgba(200,235,255,.45)',v:0.22},tomb:{n:20,c:'rgba(190,220,210,.40)',v:-0.35},dusk:{n:18,c:'rgba(255,200,150,.45)',v:0.3},divine:{n:16,c:'rgba(255,246,190,.55)',v:-0.3}};
  var cv=null,ac=null,ps=[],raf=0;
  function mk(){ if(cv) return; cv=document.createElement('canvas'); cv.id='ra-amb'; cv.style.cssText='position:fixed;left:0;top:0;pointer-events:none;z-index:3'; document.body.appendChild(cv); ac=cv.getContext('2d'); }
  function resize(){ try{ var a=document.getElementById('arena'); if(!a) a=document.querySelector('canvas'); if(!a||!cv) return; var r=a.getBoundingClientRect(); if(cv.width!==Math.round(r.width)||cv.height!==Math.round(r.height)){ cv.width=Math.round(r.width); cv.height=Math.round(r.height); } cv.style.left=r.left+'px'; cv.style.top=r.top+'px'; cv.style.width=r.width+'px'; cv.style.height=r.height+'px'; }catch(e){} }
  function step(){ try{
    raf=requestAnimationFrame(step);
    var on=(typeof S!=='undefined'&&S&&!S.over&&typeof units!=='undefined'&&document.getElementById('screen-battle')&&getComputedStyle(document.getElementById('screen-battle')).display!=='none');
    if(!on){ if(ac&&cv){ ac.clearRect(0,0,cv.width,cv.height); } return; }
    mk(); resize(); if(!ac) return;
    var cf=PCFG[S.theme]||PCFG.classic;
    while(ps.length<cf.n){ ps.push({x:Math.random(),y:Math.random(),s:1+Math.random()*2.2,a:0.25+Math.random()*0.6}); }
    ac.clearRect(0,0,cv.width,cv.height); ac.fillStyle=cf.c;
    for(var i=0;i<ps.length;i++){ var p=ps[i]; p.y+=cf.v*0.0016; p.x+=Math.sin((Date.now()*0.0004)+i)*0.0004;
      if(p.y>1) p.y=-0.02; if(p.y<-0.02) p.y=1.02; if(p.x>1) p.x=0; if(p.x<0) p.x=1;
      ac.globalAlpha=p.a; ac.beginPath(); ac.arc(p.x*cv.width,p.y*cv.height,p.s,0,7); ac.fill(); }
    ac.globalAlpha=1;
  }catch(e){} }
  try{ step(); }catch(e){}

  /* ---- C1: 테마 상시 존 + C2: 중반 1회 이벤트 ---- */
  var ZONE={frost:'snowzone',lava:'burnzone',waste:'crater',abyss:'venomzone',sky:'stormzone',tomb:'rotzone',dusk:'timewarp',divine:'healzone',royal:null};
  var CYCLE={frost:46,lava:40,waste:44,abyss:42,sky:38,tomb:45,dusk:43,divine:50,royal:0};
  var NAME={frost:'❄ 결빙 파도',lava:'🌋 용암 분출',waste:'🏜 모래 폭풍',abyss:'☠ 독안개',sky:'⚡ 돌풍·낙뢰',tomb:'💀 망자의 손',dusk:'⏳ 시간 왜곡',divine:'✨ 성광',royal:''};
  var lastZ=-1, evDone=false;
  function spawnZone(tk,big){
    try{ var kind=ZONE[tk]; if(!kind) return;
      var cx=6+Math.random()*6, cy=8+Math.random()*14, r=big?3.2:2.1;
      fx.push({x:cx,y:cy,t:0,dur:big?7:5,kind:kind,r:r,team:(tk==='divine'?'blue':'red')});
      banner(NAME[tk]+(big?' — 강림!':''),1700); try{ sfx(big?'boomL':'spark'); }catch(e){}
    }catch(e){}
  }
  setInterval(function(){ try{
    if(typeof S==='undefined'||!S||S.over) return;
    if(typeof units==='undefined'||!units) return;
    var tk=themeKey(), cyc=CYCLE[tk]||0;
    if(cyc>0){ var t=S.t||0; var idx=Math.floor(t/cyc); if(idx!==lastZ&&t<298){ lastZ=idx; if(t<296) spawnZone(tk,false); } }
    if(!evDone&&(S.t||300)<=150&&(S.t||300)>0){ evDone=true; spawnZone(tk,true); }
  }catch(e){} },700);
  try{ if(typeof startMatch==='function'){ var __sm2=startMatch; startMatch=function(){ lastZ=-1; evDone=false; return __sm2.apply(null,arguments); }; } }catch(e){}
  window.__mapTheme={applyBridges:applyBridges,key:themeKey,props:props};
})(); }catch(e){}
