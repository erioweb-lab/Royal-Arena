/* v654: 보스 공격 형태 차별화 — 맵/보스별 근접·원거리·광역 3계열 + 고유 시그니처 */
(function(){
'use strict';
function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
var BSPR={};
['frost','sand','bolt','time','holy'].forEach(function(k){ var im=new Image(); im.__valid=true; im.onerror=function(){ im.__valid=false; }; im.src='assets/ra_bproj_'+k+'.png?v=655'; BSPR[k]=im; });
window.__bossProjSpr=BSPR;
var ARCH={
  royal :{n:'근접 강타',   mode:'melee', range:1.3, hs:2.0, dmg:198, splash:0,   sig:'wave',   sigT:14, sigR:2.2},
  frost :{n:'원거리 냉기탄', mode:'ranged',range:3.6, hs:2.1, dmg:177, splash:0.7, sig:'volley', sigT:13, sigR:2.0, slow:1.4, elem:'#b4ebff', spr:'frost'},
  lava  :{n:'지면 강타',   mode:'aoe',   range:1.7, hs:2.6, dmg:172, splash:1.7, sig:'wave',   sigT:15, sigR:2.8, elem:'#ff9d3c'},
  waste :{n:'곡사 사격',   mode:'ranged',range:4.0, hs:2.4, dmg:204, splash:1.2, sig:'volley', sigT:14, sigR:2.0, slow:0.8, elem:'#e8cf9a', spr:'sand'},
  abyss :{n:'독성 노바',   mode:'aoe',   range:2.2, hs:3.0, dmg:173, splash:2.2, sig:'nova',   sigT:13, sigR:2.6, rot:2.5, elem:'#9be07a'},
  sky   :{n:'연쇄 번개',   mode:'ranged',range:3.8, hs:1.9, dmg:160, splash:1.0, sig:'volley', sigT:12, sigR:2.0, stun:0.35, elem:'#cfe9ff', spr:'bolt'},
  tomb  :{n:'해골 소환',   mode:'melee', range:1.4, hs:2.3, dmg:229, splash:1.0, sig:'summon', sigT:16, sigR:0},
  dusk  :{n:'시간 파동',   mode:'ranged',range:3.2, hs:2.0, dmg:170, splash:1.4, sig:'nova',   sigT:14, sigR:2.4, slow:1.6, elem:'#c9a6ff', spr:'time'},
  divine:{n:'성광 심판',   mode:'aoe',   range:2.6, hs:2.8, dmg:185, splash:2.4, sig:'wave',   sigT:15, sigR:3.0, slow:0.9, elem:'#ffe9a8', spr:'holy'}
};
function archKey(){ try{ return (window.__mapTheme&&window.__mapTheme.key())||'royal'; }catch(e){ return 'royal'; } }
function curArch(){ return ARCH[archKey()]||ARCH.royal; }
window.__bossArch=ARCH;
window.__bossDbg={frames:0,err:'',atk:0,arch:null,applied:0,sig:0,land:0,acc:0,spr:0};
window.__bossArchInfo=function(){ var b=S&&S.boss; if(!b||b.dead) return null; var a=b.__arch||curArch(); return {key:archKey(),name:a.n,mode:a.mode,range:a.range,hs:a.hs,dmg:b.c&&b.c.dmg,sig:a.sig,sigAcc:+(b.sigAcc||0).toFixed(2)}; };

function nearestBlue(u){ var best=null,bd=1e9,i,e,d;
  for(i=0;i<units.length;i++){ e=units[i]; if(e.dead||e.team!=='blue') continue; d=Math.hypot(e.x-u.x,e.y-u.y); if(d<bd){bd=d;best=e;} }
  if(!best){ for(i=0;i<towers.length;i++){ e=towers[i]; if(e.dead||e.team!=='blue') continue; d=Math.hypot(e.x-u.x,e.y-u.y); if(d<bd){bd=d;best=e;} } }
  return best; }
function blueTargets(u,n){ var arr=[],i,e;
  for(i=0;i<units.length;i++){ e=units[i]; if(e.dead||e.team!=='blue') continue; arr.push(e); }
  arr.sort(function(a,b){ return Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y); });
  if(arr.length<n){ for(i=0;i<towers.length&&arr.length<n;i++){ e=towers[i]; if(!e.dead&&e.team==='blue') arr.push(e); } }
  return arr.slice(0,n); }

window.__bossBd=bd;
window.__bossProbe={dmg:0,hits:0,units:0,towers:0,reset:function(){this.dmg=0;this.hits=0;this.units=0;this.towers=0;}};
function bd(e,dmg,u,opt){ /* v656: 보스 발(發) 피해만 정확 계측 — 실드 흡수 포함 실 HP 감소 */
  if(!e||e.dead) return; var h0=(e.hp||0)+(e.shield||0);
  dealDamage(e,Math.round(dmg),'red',false,u);
  var h1=(e.hp||0)+(e.shield||0), d=Math.max(0,h0-h1);
  window.__bossProbe.dmg+=d; window.__bossProbe.hits++; if(e.isTower) window.__bossProbe.towers+=d; else window.__bossProbe.units+=d;
  if(opt){ if(opt.slow&&!e.dead) e.slowT=Math.max(e.slowT||0,opt.slow); if(opt.rot&&!e.dead) e.rotT=Math.max(e.rotT||0,opt.rot); if(opt.stun&&!e.dead) e.stun=Math.max(e.stun||0,opt.stun); }
  try{ if(window.__bossElemHit) window.__bossElemHit(e,u,dmg); }catch(_ee){}   /* v752: 맵/보스 원소 효과 훅 */
}
function hitArea(u,x,y,rad,dmg,opt){ opt=opt||{}; var n=0,i,e,d;
  for(i=0;i<units.length;i++){ e=units[i]; if(e.dead||e.team!=='blue') continue;
    if(Math.hypot(e.x-x,e.y-y)<=rad+(e.r||0.45)){ bd(e,dmg,u,opt); n++; } }
  for(i=0;i<towers.length;i++){ e=towers[i]; if(e.dead||e.team!=='blue') continue;
    if(Math.hypot(e.x-x,e.y-y)<=rad+0.5){ bd(e,dmg*0.8,u,null); n++; } }
  return n; }

function mkProj(u,tg,dmg,a,splashOverride){
  if(a&&a.spr) window.__bossDbg.spr++;
  return {kind:'cannon',team:'red',x:u.x,y:u.y-0.35,tx:tg.x,ty:tg.y,target:tg,
    spd:a.mode==='ranged'?6.4:7.2,dmg:Math.round(dmg),source:u,
    splash:(splashOverride!=null?splashOverride:a.splash)||0,hitsAir:true,spr:a.spr||null};
}
/* 원거리/광역 기본 공격 */
window.__bossAtk=function(u,tg,dmg){
  if(!u||!tg||tg.dead) return;
  window.__bossDbg.atk++;
  var a=u.__arch||curArch();
  try{
    if(a.mode==='ranged'){
      projs.push(mkProj(u,tg,dmg,a));
      fx.push({x:u.x,y:u.y-0.4,t:0,dur:0.18,kind:'ring',col:'rgba(255,200,160,.55)'});
      if(a.elem) addParts(u.x,u.y-0.4,3,a.elem,1.8,0.25,0);
    } else if(a.mode==='aoe'){
      fx.push({x:tg.x,y:tg.y,t:0,dur:0.34,kind:'ring',col:'rgba(255,150,90,.9)'});
      fx.push({x:tg.x,y:tg.y,t:0,dur:0.26,kind:'boom'});
      if(a.elem) addParts(tg.x,tg.y,7,a.elem,2.6,0.4,40);
      S.shake=Math.max(S.shake||0,0.14);
      hitArea(u,tg.x,tg.y,a.splash||1.5,dmg,{slow:a.slow,rot:a.rot});
    } else {
      fx.push({x:tg.x,y:tg.y,t:0,dur:0.26,kind:'ring',col:'rgba(255,190,130,.85)'});
      addParts(tg.x,tg.y,4,'#ffd9a0',2.2,0.35,15);
      bd(tg,dmg,u,null);
      if(a.splash>0) hitArea(u,tg.x,tg.y,a.splash,Math.round(dmg*0.45),{});
    }
  }catch(e){}
};

var pending=[];
var dbg=window.__bossDbg;
function sig(u){ var a=u.__arch||curArch(); var base=Math.round((u.c&&u.c.dmg||200)*0.85);
  try{
    if(a.sig==='wave'){
      var t1=u.target&&!u.target.dead?u.target:nearestBlue(u); if(!t1) return;
      pending.push({t:1.0,x:t1.x,y:t1.y,r:a.sigR,dmg:base,u:u,slow:a.slow,rot:a.rot,elem:a.elem});
      fx.push({x:t1.x,y:t1.y,t:0,dur:1.0,kind:'ultwarn',r:a.sigR,team:'red'});
      fx.push({x:t1.x,y:t1.y,t:0,dur:1.0,kind:'ultwarnnum',r:a.sigR,team:'red'});
      banner('⚠ '+a.n+' — 강타 예고!',1200); sfx('cast'); dbg.sig++;
    } else if(a.sig==='volley'){
      var list=blueTargets(u,3); if(!list.length) return;
      for(var i2=0;i2<list.length;i2++) projs.push(mkProj(u,list[i2],base*0.7,a,0.8));
      fx.push({x:u.x,y:u.y-0.4,t:0,dur:0.3,kind:'ring',col:'rgba(200,220,255,.9)'});
      addParts(u.x,u.y-0.4,8,a.elem||'#ffffff',2.4,0.35,0);
      banner('⚠ '+a.n+' — 연사!',1100); sfx('cast'); dbg.sig++;
    } else if(a.sig==='nova'){
      fx.push({x:u.x,y:u.y,t:0,dur:0.5,kind:'ring',col:'rgba(180,140,255,.95)'});
      fx.push({x:u.x,y:u.y,t:0,dur:0.45,kind:'boom'});
      addParts(u.x,u.y,14,a.elem||'#c9a6ff',3.0,0.5,60);
      S.shake=Math.max(S.shake||0,0.3);
      hitArea(u,u.x,u.y,a.sigR,base,{slow:a.slow,rot:a.rot,stun:a.stun});
      banner('⚠ '+a.n+' — 폭발!',1200); sfx('boom'); dbg.sig++;
    } else if(a.sig==='summon'){
      var __sk=0; for(var s3=0;s3<units.length;s3++){ if(!units[s3].dead&&units[s3].key==='skarmy'&&units[s3].team==='red') __sk++; }
      if(__sk===0){ for(var s2=0;s2<2;s2++){ try{ spawnCard('skarmy','red',u.x+(s2-0.5)*0.8,u.y+0.7); }catch(e){} } }
      var __sk2=0; for(var s4=0;s4<units.length;s4++){ var __e2=units[s4]; if(!__e2.dead&&__e2.key==='skarmy'&&__e2.team==='red'){ if(__sk2>=6) __e2.dead=true; else __sk2++; } }   /* v889b: P3 사후 절단 — 트리거 횟수 무관 생존 해골 ≤6 보장 */
      fx.push({x:u.x,y:u.y,t:0,dur:0.6,kind:'ring',col:'rgba(150,220,150,.9)'});
      banner('💀 '+a.n+' — 해골 부대!',1400); sfx('call'); dbg.sig++;
    }
  }catch(e){ dbg.err='sig:'+((e&&e.message)||e); }
}

function bossUnit(){ try{ var g=ST(); if(g){ if(g.boss&&!g.boss.dead) return g.boss;
    for(var i3=0;i3<units.length;i3++){ if(units[i3].key==='boss'&&!units[i3].dead) return units[i3]; } } }catch(e){} return null; }
function mapDmgMul(){ try{ var i=(typeof __raMapIdx==='function')?__raMapIdx():0; var m=(window.__raMAPS&&__raMAPS[i])||{}; return (typeof m.dmgMul==='number')?m.dmgMul:1; }catch(e){ return 1; } }   /* v889: P2 맵별 보스 dmg 사다리 */
function applyArch(){
  try{
    var b=bossUnit(); if(!b) return;
    var a=curArch(), k=archKey();
    if(b.__archKey===k&&b.__arch){ return; }
    b.__arch=a; b.__archKey=k; b.sigAcc=0;
    b.c.range=a.range; b.c.hs=a.hs;
    b.c.dmg=Math.round(a.dmg*mapDmgMul()*(1+0.15*((ST()&&ST().__bossWave)||0)));   /* v889: P2 dmgMul 적용 */
    b.c.splash=a.splash;
    var _g9=ST(); if(_g9) _g9.__bossArchName=a.n;
    dbg.arch=a.n; dbg.applied++;
  }catch(e){ dbg.err='apply:'+((e&&e.message)||e); }
}

window.__bossStep=function(dt){
  if(!(dt>0)||dt>0.5) dt=0.016;
  var g=ST(); if(!g||g.over) { pending.length=0; return; }
  applyArch();
  var b=bossUnit(); if(!b) { pending.length=0; return; }
  var a=b.__arch; if(!a) return;
  if(b.__archKey==='divine'&&!b.__crisis){ var __chp=(typeof b.c.hp==='number')?b.c.hp:b.hp; if(__chp>0&&b.maxHp&&__chp<b.maxHp*0.3){ b.c.hs=Math.max(0.3,Math.round(b.c.hs*0.9*100)/100); b.__crisis=true; } }   /* v890: divine 위기 — hp<30% 시 공격 간격 −10%(1회성) */
  if(a.sig!=='none'&&a.sigT>0){
    b.sigAcc=(b.sigAcc||0)+dt; dbg.acc=b.sigAcc;
    var need=a.sigT*(b.__bp2?0.65:1);
    if(b.sigAcc>=need){ b.sigAcc=0; sig(b); }
  }
  for(var i4=pending.length-1;i4>=0;i4--){ var p=pending[i4]; p.t-=dt;
    if(p.t<=0){ pending.splice(i4,1);
      try{ fx.push({x:p.x,y:p.y,t:0,dur:0.45,kind:'boom'}); addParts(p.x,p.y,16,p.elem||'#ffb14d',3.2,0.5,60);
        S.shake=Math.max(S.shake||0,0.4); hitArea(p.u,p.x,p.y,p.r,p.dmg,{slow:p.slow,rot:p.rot}); dbg.land++; }catch(e){} } }
};
var __last=null;
function loop(){
  try{
    dbg.frames++;
    var now=performance.now(), dt=__last==null?0.016:(now-__last)/1000; __last=now;
    if(dt<0||dt>0.5) dt=0.016;
    window.__bossStep(dt);
  }catch(e){ dbg.err='loop:'+((e&&e.message)||e); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();
