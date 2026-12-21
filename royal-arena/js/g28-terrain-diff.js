/* v753: 난이도별 지형지물 수·배치 확장 + 접촉 특수효과 */
(function(){
'use strict';
function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
function key(){ try{ return (window.__mapTheme&&__mapTheme.key())||'royal'; }catch(e){ return 'royal'; } }
function diff(){ try{ return Math.max(0,Math.min(2,parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0)); }catch(e){ return 0; } }

/* 접촉 효과 — 지형 종류별. 중립 지형이므로 아군·적 모두 영향(비행·건물·타워 제외) */
var TOUCH={
  wall   :{n:'\uD83E\uDDF1 방벽 충돌', kd:10, knock:0.7, col:'#d8d2c4'},
  crystal:{n:'\u2744 얼음 결정', kd:6,  freeze:0.5, slow:1.6, col:'#bfe9ff'},
  spire  :{n:'\u26F0 암벽 긁힘', kd:16, knock:0.9, col:'#a8a094'},
  vent   :{n:'\uD83D\uDD25 분출구', kd:8,  burn:2.4, burnDps:14, col:'#ff9d3c'},
  dune   :{n:'\uD83C\uDFDC 모래 언덕', kd:0, slow:1.8, col:'#e8cf9a'},
  pillar :{n:'\u2B1B 석주 충돌', kd:12, stun:0.35, knock:0.5, col:'#cfbd94'},
  pit    :{n:'\u2620 독구덩이', kd:6,  poison:3.0, poisonDps:10, col:'#a5e85c'},
  grave  :{n:'\uD83D\uDC80 묘비', kd:5,  rot:2.0, col:'#b8b2a0'},
  crypt  :{n:'\uD83D\uDD73 봉인 석실', kd:9, rot:3.0, slow:1.0, col:'#c6c3b1'},
  rune   :{n:'\u23F3 룬 왜곡', kd:0,  warp:2.0, slow:1.0, col:'#c9a6ff'},
  altar  :{n:'\u2728 제단 성광', kd:0,  heal:14, col:'#ffe9a8'},
  light  :{n:'\u2727 성광 기둥', kd:0,  heal:8, burn:1.2, burnDps:8, col:'#ffe9a8'},
  isle   :{n:'\u2601 부유섬', kd:0,  slow:1.2, col:'#e8f2ff'}
};
window.__raTouchCfg=TOUCH;

/* 난이도별 추가 수량·반경 배율 */
var SCALE=[{add:0,vary:0,rc:1.00},{add:3,vary:1,rc:1.06},{add:5,vary:2,rc:1.12}];
var EXTRA={royal:['wall'],frost:['crystal'],lava:['spire','vent'],waste:['dune','pillar'],
           abyss:['pit'],sky:['isle'],tomb:['grave','crypt'],dusk:['rune'],divine:['altar','light']};

var BASE={};
function clone(a){ var o=[],i; for(i=0;i<a.length;i++) o.push({x:a[i].x,y:a[i].y,r:a[i].r,k:a[i].k}); return o; }
function rnd(seed){ var s=seed>>>0; return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }

function bridges(){ try{ if(typeof BRIDGES!=='undefined'&&BRIDGES&&BRIDGES.length) return BRIDGES.slice(); }catch(e){}
  return [3.5,14.5]; }
function towerX(){ try{ if(window.__mapTowerX){ var t=__mapTowerX[key()]; if(t) return t; } }catch(e){} return [3.5,14.5]; }

/* v857: 설치물 균등 랜덤 배치
   기존: 난이도·테마 시드 고정 난수(rnd(tk+d)) → 매 전투 똑같은 배치가 다리 회랑 밖
   좁은 구간에 몰렸다(실측: frost d1 x=5.6~11.4 6개 중 4개가 좌측, lava d0 5개 중 4개가 x≤3.6).
   조치: ①전투마다 새 난수 시드 ②다리 회랑을 뺀 가용 구간을 폭 비례 x칸 × 세로 4밴드(북2·남2)
   격자로 나눠 칸을 좌우 번갈아 뽑아 채운다 → 가로 좌우 개수 차 ≤1, 북/남·전 구간 고루 분포.
   다리 통로·강 밴드·타워 진입로·소품 간 최소 간격 회피는 유지(반경 비례 여유). */
function bounds(){
  var COLS=(typeof window.COLS==='number')?window.COLS:18;
  var r0=(typeof window.RIVER_Y0==='number')?window.RIVER_Y0:15, r1=(typeof window.RIVER_Y1==='number')?window.RIVER_Y1:17;
  return {x0:1.6, x1:COLS-1.6, r0:r0, r1:r1, ny0:4.6, ny1:r0-0.9, sy0:r1+0.9, sy1:24.2};
}
function laneClear(rad){ return rad+0.62; }   /* 소품 반경 + 유닛 반발(0.42) + 여유 */
function validSpot(list, x, y, rad){
  var B=bounds(), BR=bridges(), TX=towerX(), i;
  if(x<B.x0||x>B.x1) return false;
  var inN=(y>=B.ny0&&y<=B.ny1), inS=(y>=B.sy0&&y<=B.sy1);
  if(!inN&&!inS) return false;                                   /* 강 밴드(15~17) 및 그 밖 제외 */
  var c=laneClear(rad), nearRiver=(Math.min(Math.abs(y-B.r0),Math.abs(y-B.r1))<1.7);
  for(i=0;i<BR.length;i++){ if(Math.abs(x-BR[i]) < c + (nearRiver?0.45:0)) return false; }   /* 다리 회랑·강 접근로 */
  for(i=0;i<TX.length;i++){ if(Math.abs(x-TX[i])<1.25 && Math.abs(y-24.5)<2.4) return false; } /* 타워 진입로 */
  for(i=0;i<list.length;i++){ if(Math.hypot(x-list[i].x,y-list[i].y)<(list[i].r+rad)+0.55) return false; }
  return true;
}
/* 가용 격자 칸 — 다리 회랑을 뺀 가로 구간을 폭 비례 x칸으로, 세로는 북2·남2 밴드 */
function cellsFor(rad){
  var B=bounds(), BR=bridges().slice().sort(function(a,b){ return a-b; }), i, j;
  var c=laneClear(rad), segs=[], cur=B.x0;
  for(i=0;i<BR.length;i++){ var a=BR[i]-c, b=BR[i]+c;
    if(a>cur+0.3) segs.push([cur, Math.min(a, B.x1)]);
    if(b>cur) cur=b; }
  if(cur<B.x1-0.3) segs.push([cur, B.x1]);
  var xs=[];
  for(i=0;i<segs.length;i++){ var w=segs[i][1]-segs[i][0]; if(w<0.3) continue;
    var n=Math.max(1, Math.round(w/1.5));
    for(j=0;j<n;j++) xs.push([segs[i][0]+w*j/n, segs[i][0]+w*(j+1)/n]); }
  var n0=B.ny0, n1=B.ny1, s0=B.sy0, s1=B.sy1, nm=(n0+n1)/2, sm=(s0+s1)/2;
  var ys=[[n0,nm],[nm,n1],[s0,sm],[sm,s1]];
  var out=[];
  for(i=0;i<xs.length;i++) for(j=0;j<ys.length;j++) out.push({x0:xs[i][0], x1:xs[i][1], y0:ys[j][0], y1:ys[j][1]});
  return out;
}
function shuffle(arr, rng){ for(var i=arr.length-1;i>0;i--){ var k=Math.floor(rng()*(i+1)), t=arr[i]; arr[i]=arr[k]; arr[k]=t; } return arr; }
/* 같은 칸 재사용 금지 — 칸당 소품 1개(세로줄 겹침 방지) */
function cellUsed(used, c){
  var cx=(c.x0+c.x1)/2, cy=(c.y0+c.y1)/2;
  for(var i=0;i<used.length;i++){ if(Math.abs(cx-used[i][0])<0.30 && Math.abs(cy-used[i][1])<0.30) return true; }
  return false;
}
/* 좌우 번갈아 배치 — 가로 균형(좌/우 개수 차 ≤1)과 세로 분산을 함께 보장 */
function placeBalanced(list, queue, rng, used){
  used=used||[];
  var placedL=0, placedR=0, i;
  for(i=0;i<list.length;i++){ if(list[i].x<9) placedL++; else placedR++; }
  for(i=0;i<queue.length;i++){
    var it=queue[i], rad=it.r, cells=cellsFor(rad), j;
    var L=[], R=[];
    for(j=0;j<cells.length;j++){ if(cellUsed(used, cells[j])) continue; (((cells[j].x0+cells[j].x1)/2)<9 ? L : R).push(cells[j]); }
    shuffle(L, rng); shuffle(R, rng);
    var order=((placedL<=placedR) ? [L,R] : [R,L]), done=false;
    for(var side=0; side<2 && !done; side++){
      var pool=order[side]||[], tries=Math.min(pool.length, 10);
      for(var ci=0; ci<tries && !done; ci++){
        var cell=pool[ci], cw=cell.x1-cell.x0, ch=cell.y1-cell.y0;
        for(var t=0;t<18;t++){
          var x=cell.x0+cw*(0.12+0.76*rng()), y=cell.y0+ch*(0.12+0.76*rng());
          if(validSpot(list, x, y, rad)){
            list.push({x:+x.toFixed(2), y:+y.toFixed(2), r:rad, k:it.k});
            used.push([(cell.x0+cell.x1)/2, (cell.y0+cell.y1)/2]);
            if(x<9) placedL++; else placedR++;
            done=true; break;
          }
        }
      }
    }
  }
  return list.length;
}

function rebuild(){
  try{
    var tk=key(), d=diff(), sc=SCALE[d]||SCALE[0];
    var src=(window.__mapTerrain&&__mapTerrain.obst?__mapTerrain.obst():[])||[];
    if(!BASE[tk]) BASE[tk]=clone(src);
    var src2=BASE[tk], i;
    var ext=EXTRA[tk]||['wall'];
    /* v857: 전투마다 새로 뽑는 난수 시드(레이아웃은 다음 rebuild 전까지 고정) */
    var seed=(((Math.random()*4294967296)>>>0) ^ (Date.now()&0xffff))>>>0;
    window.__raTerrainSeed=seed;
    var r=rnd(seed);
    /* 종류·개수는 테마 정체성 그대로 이어받고, 위치만 가용 격자에 균등 랜덤 배치 */
    var queue=[];
    for(i=0;i<src2.length;i++) queue.push({k:src2[i].k, r:+(src2[i].r*(sc.rc||1)).toFixed(2)});
    var want=sc.add, guard=0;
    while(want>0 && guard++<80){
      var kind=ext[queue.length%ext.length];
      var rr=0.55+((d*0.06)+(guard%3)*0.05)+r()*0.30;
      queue.push({k:kind, r:+rr.toFixed(2)}); want--;
    }
    shuffle(queue, r);
    var list=[], used=[];
    placeBalanced(list, queue, r, used);
    if(list.length===0){ list=clone(src2); }
    /* 원본 배열을 제자리 갱신 — g15 렌더러가 매 프레임 OBST[key()] 참조 */
    var ref=(window.__mapObst&&window.__mapObst[tk])?window.__mapObst[tk]:null;
    if(ref&&ref.length!==undefined){ ref.length=0; for(i=0;i<list.length;i++) ref.push(list[i]); }
    window.__terrainCount=ref?ref.length:list.length;
    try{ if(typeof drawStatic==='function') drawStatic(); }catch(e0){}
    return window.__terrainCount;
  }catch(e){ try{ window.__raTerrErr=String((e&&e.message)||e); }catch(_e){} return -1; }
}
window.__raTerrainRebuild=rebuild;
window.__raTerrainInfo=function(){ var t=window.__terrainCount||0; return {map:key(),diff:diff(),count:t,
  kinds:((window.__mapTerrain&&__mapTerrain.obst)?__mapTerrain.obst():[]).map(function(o){return o.k;})}; };

/* ---- 접촉 효과 ---- */
function fx(x,y,col){ try{ fx2(x,y,col); }catch(e){} }
function fx2(x,y,col){
  try{ fx.push({x:x,y:y,t:0,dur:0.4,kind:'ring',col:col}); }catch(e){}
  try{ addParts(x,y-0.2,6,col,2.2,0.45,20); }catch(e){}
}
window.__raTouchApply=function(u,o,force){
  try{
    var g=ST(); if(!g||g.over) return null;
    if(!u||u.dead||u.isTower||u.building||u.c) { if(!u||u.dead||u.isTower) return null; }
    if(u.c&&u.c.flying) return null;
    var C=TOUCH[o.k]; if(!C) return null;
    var now=(g.t||0);
    u.__tt=u.__tt||{};
    if(!force&&(now-(u.__tt[o.k]||-99))<1.1) return null;
    u.__tt[o.k]=now;
    var applied={kind:o.k,name:C.n};
    if(C.kd){ try{ dealDamage(u,Math.round(C.kd*(1+diff()*0.25)),'red',false,null); }catch(e){} applied.dmg=C.kd; }
    if(C.freeze){ u.frozenT=Math.max(u.frozenT||0,C.freeze); applied.freeze=C.freeze; }
    if(C.slow){ u.slowT=Math.max(u.slowT||0,C.slow); applied.slow=C.slow; }
    if(C.burn){ u.burnT=Math.max(u.burnT||0,C.burn); u.burnDps=Math.max(u.burnDps||0,C.burnDps); applied.burn=C.burn; }
    if(C.stun){ u.stun=Math.max(u.stun||0,C.stun); applied.stun=C.stun; }
    if(C.rot){ u.rotT=Math.max(u.rotT||0,C.rot); applied.rot=C.rot; }
    if(C.warp){ u.warpT=Math.max(u.warpT||0,C.warp); applied.warp=C.warp; }
    if(C.poison){ u._psnT=Math.max(u._psnT||0,C.poison); u._psnDps=C.poisonDps; applied.poison=C.poison; }
    if(C.heal){ var h0=u.hp||0; u.hp=Math.min(u.maxHp||h0,u.hp+C.heal); applied.heal=Math.round(u.hp-h0); }
    if(C.knock){ try{ var dx=u.x-o.x, dy=u.y-o.y, d=Math.hypot(dx,dy)||1;
      var CX=(typeof window.COLS==='number'?window.COLS:18)-0.7, CY=(typeof window.ROWS==='number'?window.ROWS:30)-0.7;
      u.x=Math.max(0.7,Math.min(CX,u.x+dx/d*C.knock)); u.y=Math.max(0.7,Math.min(CY,u.y+dy/d*C.knock)); }catch(e){} }
    try{ floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.15,txt:C.n,t:0.8,col:C.col,big:false}); }catch(e){}
    fx2(u.x,u.y,C.col);
    return applied;
  }catch(e){ return null; }
};

/* moveUnit 최외곽 래핑 — g15 반발 뒤 접촉 판정 */
try{
  if(typeof moveUnit==='function'){
    var __mv=moveUnit;
    moveUnit=function(u,dt){
      var r=__mv.apply(null,arguments);
      try{
        if(u&&!u.dead&&u.c&&!u.c.flying&&!u.building&&!u.isTower){
          var L=(window.__mapTerrain&&__mapTerrain.obst)?__mapTerrain.obst():null;
          if(L&&L.length){
            for(var i=0;i<L.length;i++){ var o=L[i];
              if(Math.hypot(u.x-o.x,u.y-o.y)<=o.r+0.42){ window.__raTouchApply(u,o,false); break; } }
          }
        }
      }catch(e){}
      return r;
    };
  }
}catch(e){}

/* 전투 시작·난이도 변경 시 재구성 */
try{
  if(typeof startMatch==='function'){ var __sm=startMatch;
    startMatch=function(){ var r=__sm.apply(null,arguments); try{ rebuild(); }catch(e){} return r; }; }
}catch(e){}
try{ addEventListener('ra-diff-changed',function(){ try{ rebuild(); }catch(e){} }); }catch(e){}
try{ setTimeout(rebuild,300); }catch(e){}
})();
