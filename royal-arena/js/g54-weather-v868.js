/* =====================================================================
   v868: 날씨 강화 — 기획서 docs/weather-plan.md (2026-12-27 승인)
   ─ ① 원소별 피해 배율 WDMG 를 실제 피해 경로(dealDamage)에 연결
        · 폭우 화염 ×0.50 (하한) · 번개 ×1.50 (상한) — 적 보스 포함 양 진영 동일 (캡 없음, 승인)
        · 한파 냉기 ×1.40 / 화염 ×0.75 · 안개 맹독·망령 ×1.10 · 신성 ×0.90 · 시간 ×1.05
   ─ ② 상태이상 배율(burn·freeze·shock)은 g32 의 W 표가 소유 (g32 에서 갱신)
   ─ ③ 안개 사거리(원거리 1.00타일·타워 ×0.55·양 진영)는 g32 의 __wRangeLoop 가 담당
   ─ ④ 전장 아트: 맑음/폭우/한파/안개 4종 레이어
        오프스크린 캐시(그라디언트 1회 생성) + 파티클 ≤44 + 전환 1.2s 크로스페이드
        + 폭우 간헐 번개(6~11초) + 간소화 플래그(window.__raWeatherFxSimple / localStorage ra_wfx_simple)
   ===================================================================== */
(function(){
'use strict';
if(window.__RA_WX868) return; window.__RA_WX868=1;

function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
function wid(){ try{ return (window.__raWeather&&window.__raWeather.w)||'clear'; }catch(e){ return 'clear'; } }
function perf(){ return (typeof performance!=='undefined'&&performance.now)?performance.now():Date.now(); }

/* ══════════════════ ① 원소별 피해 배율 — 단일 진실원 ══════════════════ */
/* v870: 모든 원소가 날씨에 따라 30% 이상 달라지도록 재설계 (원소별 max/min >= 1.30, 날씨별 내부 스프레드도 >= 1.30)
   폭우 화염 0.50·번개 1.50 / 한파 냉기 1.40·화염 0.70 / 안개 망령 1.30·신성 0.80 / 맑음 화염·신성 1.15·냉기·망령 0.85
   물리(타워 고정 원소 포함)도 맑음 1.05 ↔ 안개 0.80 로 31% 차이 */
var WDMG={
  clear:{fire:1.15, ice:0.85, thunder:1.00, poison:0.90, earth:1.05, holy:1.15, shadow:0.85, time:0.95, physical:1.05},
  rain :{fire:0.50, ice:1.00, thunder:1.50, poison:0.70, earth:0.80, holy:1.00, shadow:1.15, time:1.10, physical:0.85},
  cold :{fire:0.70, ice:1.40, thunder:0.95, poison:0.75, earth:0.90, holy:1.00, shadow:1.05, time:0.85, physical:0.95},
  fog  :{fire:0.95, ice:1.00, thunder:0.90, poison:1.25, earth:0.95, holy:0.80, shadow:1.30, time:1.20, physical:0.80}
};
window.__raWeatherTable=WDMG;

function normEl(e){
  if(!e) return 'physical';
  var s=String(e).toLowerCase();
  if(s==='fire'||s==='burn'||s==='lava'||s==='flame') return 'fire';
  if(s==='ice'||s==='frost'||s==='freeze'||s==='cold') return 'ice';
  if(s==='thunder'||s==='bolt'||s==='shock'||s==='zap'||s==='lightning') return 'thunder';
  if(s==='earth'||s==='sand'||s==='ground'||s==='rock') return 'earth';
  if(s==='poison'||s==='rot'||s==='venom'||s==='toxic') return 'poison';
  if(s==='holy'||s==='judge'||s==='light'||s==='divine') return 'holy';
  if(s==='shadow'||s==='curse'||s==='mark'||s==='undead'||s==='tomb') return 'shadow';
  if(s==='time'||s==='warp') return 'time';
  return 'physical';
}
/* 날씨 × 원소 배율. fromTeam 인자는 시그니처 유지용 — 승인 규칙상 양 진영 동일(적 보스 캡 없음) */
window.__raWeatherDmg=function(elem, fromTeam){
  var row=WDMG[wid()]||WDMG.clear, k=normEl(elem), v=row[k];
  return (typeof v==='number')?v:1;
};
/* 하한(폭우 화염 0.50) 보장을 위해 감소 배율은 내림, 증가 배율은 반올림 */
function scaleDmg(dmg, m){
  if(typeof dmg!=='number'||dmg<=0||m===1) return dmg;
  return (m<1) ? Math.max(1, Math.floor(dmg*m)) : Math.max(1, Math.round(dmg*m));
}
window.__raWeatherApplyDmg=function(dmg, elem){ return scaleDmg(dmg, window.__raWeatherDmg(elem)); };

/* v869: 타워 공격 원소 — 타워에는 카드 키가 없어 기존에는 항상 물리(폭우 0.95)로만 처리됐다.
   맵 원소(g27 보스 원소 id → 없으면 g43 BY_THEME 과 같은 표)로 판정해 유닛과 동일한 WDMG 배율을 받는다. */
var KNOWN_EL={fire:1,ice:1,thunder:1,earth:1,poison:1,holy:1,shadow:1,time:1,physical:1};
var THEME_ELEM={royal:'holy',frost:'ice',lava:'fire',waste:'earth',abyss:'poison',sky:'thunder',tomb:'shadow',dusk:'time',divine:'holy'};
/* v870: 타워는 물리 속성 고정 (사용자 지시) — v869 의 맵 원소 판정 폐기. 물리 행(맑음 1.05·폭우 0.85·한파 0.95·안개 0.80)만 적용 */
function towerElem(t){ return 'physical'; }
window.__raTowerElem=towerElem;
function elemOfHit(source, fromSpell){
  try{
    if(source){ if(source.isTower) return towerElem(source); if(window.__raAffElemOf) return window.__raAffElemOf(source); if(source.elem) return normEl(source.elem); if(source.key) return normEl(source.key); }
    if(fromSpell && window.__raSpellKey){ if(window.__raAffElemOf) return window.__raAffElemOf({elem:window.__raSpellKey}); return normEl(window.__raSpellKey); }
  }catch(e){}
  return 'physical';
}
window.__raWeatherElemOf=elemOfHit;

var WXH={hits:0, last:null};
window.__raWxStat=WXH;
function wrapDmg(){
  if(!window.dealDamage || window.dealDamage.__wx868) return !!(window.dealDamage&&window.dealDamage.__wx868);
  var orig=window.dealDamage;
  var w=function(e,dmg,fromTeam,fromSpell,source){
    try{
      if(typeof dmg==='number' && dmg>0){
        var row=WDMG[wid()]||WDMG.clear, el=elemOfHit(source, fromSpell), m=row[el];
        if(typeof m==='number' && m!==1){
          var nd=scaleDmg(dmg, m);
          if(nd!==dmg){ WXH.hits++; WXH.last={elem:el, mul:m, from:dmg, to:nd, w:wid(), team:fromTeam}; dmg=nd; }
        }
      }
    }catch(_e){}
    return orig.call(this, e, dmg, fromTeam, fromSpell, source);
  };
  w.__wx868=1;
  try{ for(var fk in orig){ if(fk.indexOf('__')===0) w[fk]=orig[fk]; } }catch(e){}   /* v868: 기존 래퍼 플래그(__aff 등) 승계 — 게이트·타 모듈의 래핑 확인과 호환 */
  window.dealDamage=w;
  try{ dealDamage=w; }catch(e){}
  return true;
}
if(!wrapDmg()){ var wdT=setInterval(function(){ if(wrapDmg()) clearInterval(wdT); },150); setTimeout(function(){ try{clearInterval(wdT);}catch(e){} },8000); }
window.__raWeatherPatched=function(){ return !!(window.dealDamage&&window.dealDamage.__wx868); };

/* ══════════════════ ③ 날씨별 유닛 이동속도 (v871) ══════════════════
   지상 / 중형(대형 탱커) / 비행 3분류 + 냉기 원소의 한파 면제. 양 진영 동일. */
var WMOVE={
  clear:{ground:1.00, heavy:1.00, flying:1.00},
  rain :{ground:0.87, heavy:0.80, flying:0.93},
  cold :{ground:0.84, heavy:0.78, flying:0.90},
  fog  :{ground:0.92, heavy:0.88, flying:0.86}
};
var WHEAVY={giant:1,golem:1,golemm:1,boss:1};
function moveClass(u){
  if(!u) return 'ground';
  if(u.c&&u.c.flying) return 'flying';
  if(u.key&&WHEAVY[u.key]) return 'heavy';
  return 'ground';
}
function moveMul(u){
  var row=WMOVE[wid()]||WMOVE.clear, m=row[moveClass(u)];
  try{
    if(wid()==='cold'){
      var el=window.__raAffElemOf?window.__raAffElemOf(u):'physical';
      if(el==='ice') m=1.00;   /* 냉기 원소 유닛은 한파 둔화 면제 */
    }
  }catch(e){}
  return m;
}
window.__raWeatherMove=moveMul;
window.__raWeatherMoveTable=WMOVE;
window.__raWeatherMoveClass=moveClass;

/* ══════════════════ ④ 전장 아트 레이어 ══════════════════ */
function geom(){ var w=612,h=1088; try{ if(typeof VW==='number'&&VW>0) w=VW; }catch(e){} try{ if(typeof VH==='number'&&VH>0) h=VH; }catch(e){} return {w:w,h:h}; }
function bscale(){ try{ return (typeof BSCALE==='number'&&BSCALE>0)?BSCALE:1; }catch(e){ return 1; } }
function getCtx(){ try{ return (typeof ctx!=='undefined'&&ctx)?ctx:null; }catch(e){ return null; } }

var FXA={cur:null, prev:null, t0:0, TRANS:1200, simple:false, ms:0.3, frames:0, last:0, q:[], flashT:0, boltT:5, bolt:null};
try{ FXA.simple = localStorage.getItem('ra_wfx_simple')==='1'; }catch(e){}
window.__raWeatherFxSimple=function(v){
  FXA.simple = (v===undefined)? !FXA.simple : !!v;
  try{ localStorage.setItem('ra_wfx_simple', FXA.simple?'1':'0'); }catch(e){}
  return FXA.simple;
};

var C={built:0};
var P={dust:[],rain:[],splash:[],snow:[],fogd:[]};

function mk(w,h){ var c=document.createElement('canvas'); c.width=w; c.height=h; return c; }

function build(){
  if(C.built) return; C.built=1;
  var g=geom(), W0=g.w, H0=g.h, i;
  /* 안개 비네트 */
  var c1=mk(W0,H0), x1=c1.getContext('2d');
  var r1=x1.createRadialGradient(W0/2,H0/2,H0*0.26,W0/2,H0/2,H0*0.60);
  r1.addColorStop(0,'rgba(214,222,230,0)'); r1.addColorStop(0.55,'rgba(206,214,224,0.30)'); r1.addColorStop(1,'rgba(196,204,214,0.66)');
  x1.fillStyle=r1; x1.fillRect(0,0,W0,H0);
  C.vigFog=c1;
  /* 한파 서리(가장자리) */
  var c2=mk(W0,H0), x2=c2.getContext('2d');
  var r2=x2.createRadialGradient(W0/2,H0/2,H0*0.30,W0/2,H0/2,H0*0.60);
  r2.addColorStop(0,'rgba(200,232,255,0)'); r2.addColorStop(1,'rgba(200,232,255,0.40)');
  x2.fillStyle=r2; x2.fillRect(0,0,W0,H0);
  var l2a=x2.createLinearGradient(0,0,0,H0*0.09); l2a.addColorStop(0,'rgba(228,246,255,0.58)'); l2a.addColorStop(1,'rgba(228,246,255,0)');
  x2.fillStyle=l2a; x2.fillRect(0,0,W0,H0*0.09);
  var l2b=x2.createLinearGradient(0,H0,0,H0*0.91); l2b.addColorStop(0,'rgba(228,246,255,0.58)'); l2b.addColorStop(1,'rgba(228,246,255,0)');
  x2.fillStyle=l2b; x2.fillRect(0,H0*0.91,W0,H0*0.09);
  C.frost=c2;
  /* 맑음 웜 베일 + 사선 빛줄기 */
  var c3=mk(W0,H0), x3=c3.getContext('2d');
  x3.fillStyle='rgba(255,205,128,0.05)'; x3.fillRect(0,0,W0,H0);
  for(i=0;i<3;i++){
    x3.save();
    var bx=W0*(0.10+i*0.34), bw=W0*0.11;
    x3.translate(bx,-H0*0.12); x3.rotate(0.30);
    var gx=x3.createLinearGradient(0,0,bw,0);
    gx.addColorStop(0,'rgba(255,238,196,0)'); gx.addColorStop(0.5,'rgba(255,238,196,0.11)'); gx.addColorStop(1,'rgba(255,238,196,0)');
    x3.fillStyle=gx; x3.fillRect(0,0,bw,H0*1.7);
    x3.restore();
  }
  C.clearVeil=c3;
  /* 안개 밴드 3겹 */
  C.fogBands=[];
  var BHS=[240,330,430];
  for(i=0;i<3;i++){
    var bh=BHS[i], bc=mk(W0,bh), bx2=bc.getContext('2d'), n=7+i*2, k;
    for(k=0;k<n;k++){
      var cx=W0*((k+0.5)/n)+((k*37)%19), cy=bh*(0.48+0.22*Math.sin(k*1.7));
      var rx=W0/n*1.5, ry=bh*0.44;
      var g1=bx2.createRadialGradient(cx,cy,0,cx,cy,rx);
      g1.addColorStop(0,'rgba(228,234,242,0.52)'); g1.addColorStop(0.55,'rgba(228,234,242,0.20)'); g1.addColorStop(1,'rgba(228,234,242,0)');
      bx2.fillStyle=g1;
      bx2.beginPath(); bx2.ellipse(cx,cy,rx,ry,0,0,6.2832); bx2.fill();
      bx2.beginPath(); bx2.ellipse(cx-W0,cy,rx,ry,0,0,6.2832); bx2.fill();
      bx2.beginPath(); bx2.ellipse(cx+W0,cy,rx,ry,0,0,6.2832); bx2.fill();
    }
    C.fogBands.push(bc);
  }
  /* 폭우 빗줄기 타일 2종(원경·근경) — 220x320 반복 */
  function rainTile(n, alpha, len, lw){
    var tw=220, th=320, tc=mk(tw,th), tx=tc.getContext('2d');
    tx.strokeStyle='rgba(216,234,255,'+alpha+')'; tx.lineCap='round';
    for(var j=0;j<n;j++){
      var sx=(j*97+23)%tw, sy=(j*53+11)%th, l=len*(0.7+((j*13)%7)/10), sl=-0.17;
      tx.lineWidth=(j%3===0)?lw+0.6:lw;
      for(var ox=0;ox>-2;ox--) for(var oy=0;oy>-2;oy--){
        tx.beginPath(); tx.moveTo(sx+ox*tw,sy+oy*th); tx.lineTo(sx+ox*tw+sl*l,sy+oy*th+l); tx.stroke();
      }
      tx.beginPath(); tx.moveTo(sx+tw,sy); tx.lineTo(sx+tw+sl*l,sy+l); tx.stroke();
    }
    return tc;
  }
  C.rainFar=rainTile(26,0.15,24,0.8);
  C.rainNear=rainTile(34,0.26,40,1.0);
}

function initP(){
  var g=geom(), W0=g.w, H0=g.h, i, R=Math.random;
  P.dust=[]; P.rain=[]; P.splash=[]; P.snow=[]; P.fogd=[];
  for(i=0;i<12;i++) P.dust.push({x:R()*W0,y:R()*H0,s:0.7+R()*1.3,p:R()*6.28,vx:5+R()*8,vy:-3+R()*6});
  for(i=0;i<36;i++) P.rain.push({x:R()*W0,y:R()*H0,l:11+R()*15,v:600+R()*280});
  for(i=0;i<8;i++)  P.splash.push({x:R()*W0,y:R()*H0,t:R()*0.5});
  for(i=0;i<36;i++) P.snow.push({x:R()*W0,y:R()*H0,r:1.1+R()*2.1,p:R()*6.28,v:24+R()*36});
  for(i=0;i<18;i++) P.fogd.push({x:R()*W0,y:R()*H0,r:2.2+R()*3.4,p:R()*6.28,v:3+R()*6});
}

function makeBolt(g){
  var pts=[], x=g.w*(0.25+Math.random()*0.5), y=-8, yEnd=g.h*0.5, n=7, i;
  pts.push([x,y]);
  for(i=1;i<=n;i++){ x+=(Math.random()-0.5)*g.w*0.16; y=yEnd*(i/n); pts.push([x,y]); }
  return pts;
}

function stepP(dt, t, w){
  var g=geom(), W0=g.w, H0=g.h, i, m;
  if(!P.dust.length) initP();
  for(i=0;i<P.dust.length;i++){ m=P.dust[i]; m.x+=m.vx*dt; m.y+=m.vy*dt; if(m.x>W0)m.x-=W0; if(m.x<0)m.x+=W0; if(m.y>H0)m.y-=H0; if(m.y<0)m.y+=H0; }
  for(i=0;i<P.rain.length;i++){ m=P.rain[i]; m.y+=m.v*dt; m.x-=m.v*0.17*dt; if(m.y>H0){ m.y=-26; m.x=Math.random()*W0; } if(m.x<-20) m.x+=W0+20; }
  for(i=0;i<P.splash.length;i++){ m=P.splash[i]; m.t+=dt; if(m.t>0.5){ m.t-=0.5; m.x=Math.random()*W0; m.y=Math.random()*H0; } }
  for(i=0;i<P.snow.length;i++){ m=P.snow[i]; m.y+=m.v*dt; m.x+=Math.sin(t*0.8+m.p)*16*dt; if(m.y>H0){ m.y=-10; m.x=Math.random()*W0; } if(m.x<0)m.x+=W0; if(m.x>W0)m.x-=W0; }
  for(i=0;i<P.fogd.length;i++){ m=P.fogd[i]; m.x+=m.v*dt; m.y+=Math.sin(t*0.5+m.p)*5*dt; if(m.x>W0)m.x-=W0; }
  if(w==='rain'){
    FXA.boltT-=dt;
    if(FXA.boltT<=0){ FXA.boltT=6+Math.random()*5; FXA.flashT=0.24; FXA.bolt=makeBolt(g); }
  }
  if(FXA.flashT>0) FXA.flashT=Math.max(0, FXA.flashT-dt);
}

/* v869: 비 방향 수정 — 오프셋이 커지면 타일이 아래·오른쪽(+ox,+oy)으로 흐른다.
   기존에는 sx=-(ox%tw) 라서 비줄기 텍스처가 위·오른쪽으로 올라가 낙하 파티클과 반대 방향으로 보였다. */
function tileDraw(c, img, ox, oy){
  var tw=img.width, th=img.height, g=geom(), W0=g.w, H0=g.h, x, y;
  var sx=ox%tw; if(sx>0) sx-=tw;
  var sy=oy%th; if(sy>0) sy-=th;
  for(y=sy; y<H0; y+=th) for(x=sx; x<W0; x+=tw) c.drawImage(img, x, y);
}
function nP(n){ return FXA.simple? Math.max(3, Math.round(n*0.5)) : n; }

function drawClear(c, wt, t, dt){
  var g=geom(), W0=g.w, H0=g.h, i, m;
  c.globalAlpha=wt; c.drawImage(C.clearVeil,0,0,W0,H0);
  var a=(0.30+0.16*Math.sin(t*0.9)).toFixed(3);
  c.fillStyle='rgba(255,242,206,'+a+')';
  var n=nP(P.dust.length);
  for(i=0;i<n;i++){ m=P.dust[i]; c.beginPath(); c.arc(m.x,m.y,m.s,0,6.2832); c.fill(); }
  c.globalAlpha=1;
}

function drawRain(c, wt, t, dt){
  var g=geom(), W0=g.w, H0=g.h, i, m, n;
  c.fillStyle='rgba(50,82,124,'+(0.14*wt).toFixed(3)+')'; c.fillRect(0,0,W0,H0);
  c.save();
  c.beginPath(); c.rect(0,0,W0,H0); c.clip();
  c.globalAlpha=wt*0.9;
  /* v869: 비는 전부 한 방향(왼쪽 아래) — 텍스처 이동벡터 = 빗줄기 기울기(-0.17, 1) × 속도, 빗방울 파티클과 동일 */
  tileDraw(c, C.rainFar, -t*260*0.17, t*260);
  tileDraw(c, C.rainNear, -t*470*0.17, t*470);
  c.restore();
  /* 빗줄기 파티클(근경) */
  c.strokeStyle='rgba(222,238,255,'+(0.34*wt).toFixed(3)+')'; c.lineWidth=1.1; c.lineCap='round';
  n=nP(P.rain.length);
  c.beginPath();
  for(i=0;i<n;i++){ m=P.rain[i]; c.moveTo(m.x,m.y); c.lineTo(m.x-m.l*0.17, m.y+m.l); }
  c.stroke();
  /* 지면 튀김 */
  c.lineWidth=1;
  n=nP(P.splash.length);
  for(i=0;i<n;i++){ m=P.splash[i]; var k=m.t/0.5; var r=2+k*11;
    c.strokeStyle='rgba(206,228,255,'+((1-k)*0.42*wt).toFixed(3)+')';
    c.beginPath(); c.ellipse(m.x,m.y,r,r*0.42,0,0,6.2832); c.stroke(); }
  /* 번개 플래시 */
  if(FXA.flashT>0){
    var fk=Math.min(1, FXA.flashT/0.24);
    c.fillStyle='rgba(224,238,255,'+(0.28*fk*wt).toFixed(3)+')'; c.fillRect(0,0,W0,H0);
    if(FXA.bolt){
      c.save(); c.globalAlpha=wt*fk; c.strokeStyle='rgba(244,250,255,0.95)'; c.lineWidth=3; c.shadowColor='#cfe4ff'; c.shadowBlur=18;
      c.beginPath(); c.moveTo(FXA.bolt[0][0], FXA.bolt[0][1]);
      for(i=1;i<FXA.bolt.length;i++) c.lineTo(FXA.bolt[i][0], FXA.bolt[i][1]);
      c.stroke(); c.restore();
    }
  }
  c.globalAlpha=1;
}

function drawCold(c, wt, t, dt){
  var g=geom(), W0=g.w, H0=g.h, i, m, n;
  c.fillStyle='rgba(150,215,255,'+(0.10*wt).toFixed(3)+')'; c.fillRect(0,0,W0,H0);
  c.globalAlpha=wt; c.drawImage(C.frost,0,0,W0,H0);
  n=nP(P.snow.length);
  for(i=0;i<n;i++){ m=P.snow[i];
    c.fillStyle='rgba(240,250,255,'+(0.55+0.35*Math.sin(t*1.4+m.p)).toFixed(3)+')';
    c.beginPath(); c.arc(m.x,m.y,m.r,0,6.2832); c.fill(); }
  c.globalAlpha=1;
}

function drawFog(c, wt, t, dt){
  var g=geom(), W0=g.w, H0=g.h, i, m, n, ox;
  c.fillStyle='rgba(206,214,224,'+(0.16*wt).toFixed(3)+')'; c.fillRect(0,0,W0,H0);
  var ys=[-40, 240, 620], sp=[9,16,26], al=[0.34,0.28,0.22];
  for(i=0;i<C.fogBands.length;i++){
    var img=C.fogBands[i];
    ox=((t*sp[i]) + i*233) % W0;
    c.globalAlpha=al[i]*wt;
    c.drawImage(img, ox-W0, ys[i]); c.drawImage(img, ox, ys[i]);
  }
  c.globalAlpha=wt; c.drawImage(C.vigFog,0,0,W0,H0);
  n=nP(P.fogd.length);
  c.fillStyle='rgba(232,238,244,0.12)';
  for(i=0;i<n;i++){ m=P.fogd[i]; c.beginPath(); c.arc(m.x,m.y,m.r*3,0,6.2832); c.fill(); }
  c.globalAlpha=1;
}

function drawW(c, w, wt, t, dt){
  if(wt<=0.002) return;
  if(w==='rain') drawRain(c, wt, t, dt);
  else if(w==='cold') drawCold(c, wt, t, dt);
  else if(w==='fog') drawFog(c, wt, t, dt);
  else drawClear(c, wt, t, dt);
}

function overlay(){
  var c=getCtx(); if(!c) return;
  var s=ST(); if(!s||s.scene!=='battle') return;
  build();
  var t0=perf();
  var dt=FXA.last? Math.min(0.05, (t0-FXA.last)/1000) : 0.016; FXA.last=t0;
  var w=wid();
  if(FXA.cur!==w){ FXA.prev=FXA.cur||w; FXA.cur=w; FXA.t0=t0; }
  var k=(FXA.TRANS>0)? Math.min(1,(t0-FXA.t0)/FXA.TRANS) : 1;
  var t=t0/1000;
  stepP(dt, t, w);
  c.save();
  c.setTransform(bscale(),0,0,bscale(),0,0);
  if(k<1 && FXA.prev && FXA.prev!==w) drawW(c, FXA.prev, 1-k, t, dt);
  drawW(c, w, k, t, dt);
  c.restore();
  try{ if(typeof drawFrame==='function') drawFrame(); }catch(e){}
  var ms=perf()-t0;
  FXA.ms=FXA.ms*0.9+ms*0.1; FXA.frames++;
  FXA.q.push(ms); if(FXA.q.length>120) FXA.q.shift();
}
window.__raWeatherFxStat=function(){
  var q=FXA.q.slice().sort(function(a,b){return a-b;}), p95=q.length?q[Math.floor(q.length*0.95)]:0;
  var parts=(FXA.cur==='rain'?P.rain.length+P.splash.length:(FXA.cur==='cold'?P.snow.length:(FXA.cur==='fog'?P.fogd.length:P.dust.length)));
  return {weather:FXA.cur, prev:FXA.prev, simple:FXA.simple, msEma:+FXA.ms.toFixed(3), p95:+p95.toFixed(3), frames:FXA.frames, particles:parts};
};

function hookRender(){
  try{
    var cur=window.render;
    if(typeof cur!=='function') return false;
    if(cur.__wx868) return true;
    var w=function(){ var r=cur.apply(this,arguments); try{ overlay(); }catch(e){ window.__wxErr=(window.__wxErr||0)+1; } return r; };
    w.__wx868=1;
    window.render=w;
    try{ render=w; }catch(e){}
    return true;
  }catch(e){ return false; }
}
if(!hookRender()){ var rt=setInterval(function(){ if(hookRender()) clearInterval(rt); },120); setTimeout(function(){ try{clearInterval(rt);}catch(e){} },6000); }
})();
