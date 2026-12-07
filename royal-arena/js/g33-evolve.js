/* v761: 유닛 진화 — 한 전투에서 같은 카드 3회 사용 시 4회차부터 강화판 소환 */
(function(){
'use strict';
function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }

var NEED=3;
var USE={};     /* key -> 사용 횟수 */
var EVO={};     /* key -> {name, hp, dmg, spd, range, splash, count, shield} */
window.__raEvoUse=USE;

/* 카드별 진화 정의 — 스탯 +25% 기준, 특성별 개성 부여 */
var EV={
  knight    :{name:'성기사',      hp:1.35, dmg:1.20, shield:0.20},
  archers   :{name:'정예 궁수',   hp:1.20, dmg:1.25, range:0.6},
  giant     :{name:'산악 거인',   hp:1.30, dmg:1.30},
  minions   :{name:'정예 미니언', hp:1.25, dmg:1.25, count:1},
  musketeer :{name:'총기 사수',   hp:1.20, dmg:1.30, range:0.5},
  wizard    :{name:'대마법사',    hp:1.20, dmg:1.30, splash:1.25},
  sniper    :{name:'석궁 명사수', hp:1.20, dmg:1.35, range:0.8},
  prince    :{name:'왕자 근위',   hp:1.30, dmg:1.25, spd:1.10},
  valk      :{name:'발키리 수호', hp:1.30, dmg:1.20, shield:0.15},
  bomber    :{name:'폭격수',      hp:1.20, dmg:1.30, splash:1.20},
  babyd     :{name:'용 소환자',   hp:1.25, dmg:1.25, range:0.4},
  cleric    :{name:'대사제',      hp:1.25, dmg:1.20},
  boar      :{name:'황소 기병',   hp:1.30, dmg:1.30, spd:1.12},
  icem      :{name:'빙결 마도사', hp:1.20, dmg:1.25, range:0.4},
  flamer    :{name:'용암술사',    hp:1.25, dmg:1.30},
  golem     :{name:'수정 골렘',   hp:1.40, dmg:1.25},
  scarecrow :{name:'공포 허수아비',hp:1.25, dmg:1.20},
  netter    :{name:'결박 사냥꾼', hp:1.20, dmg:1.25},
  buzzer    :{name:'자폭 병기',   hp:1.15, dmg:1.45},
  batqueen  :{name:'박쥐 여제',   hp:1.30, dmg:1.25},
  catapult  :{name:'공성 투석기', hp:1.25, dmg:1.30, range:0.6},
  lordknight:{name:'기사단장',    hp:1.35, dmg:1.30, shield:0.18},
  mtamer    :{name:'야수 조련사', hp:1.25, dmg:1.25},
  slassin   :{name:'암살 대장',   hp:1.20, dmg:1.35, spd:1.15},
  golemm    :{name:'고대 골렘',   hp:1.45, dmg:1.30},
  phoenix   :{name:'불사조',      hp:1.30, dmg:1.30},
  xbow      :{name:'연발 석궁',   hp:1.20, dmg:1.35},
  fort      :{name:'요새',        hp:1.35, dmg:1.20},
  glass     :{name:'유리 대포',   hp:1.10, dmg:1.50},
  greed     :{name:'탐욕의 상자', hp:1.25, dmg:1.25}
};
window.__raEvoCfg=EV;

function isReady(k){ return (USE[k]||0)>=NEED; }
window.__raEvoReady=function(k){ return isReady(k); };

/* 소환 훅 — 4회차부터 강화 사본 사용 */
var evoApplied=0;
window.__raEvoCount=function(){ return evoApplied; };

try{
  if(typeof spawnCard==='function'){
    var __sc=spawnCard;
    spawnCard=function(k,t,x,y){
      var useEvo=false, def=EV[k], used=USE[k]||0;
      if(t==='blue'&&def&&used>=NEED) useEvo=true;
      /* 원본 카드 스탯 임시 교체 */
      var orig=null;
      if(useEvo){
        try{
          orig=CARDS[k];
          var c2={};
          for(var p in orig) c2[p]=orig[p];
          if(def.hp) c2.hp=Math.round((orig.hp||100)*def.hp);
          if(def.dmg) c2.dmg=Math.round((orig.dmg||10)*def.dmg);
          if(def.spd) c2.spd=(orig.spd||1)*def.spd;
          if(def.range) c2.range=(orig.range||1)+def.range;
          if(def.splash&&c2.splash) c2.splash=c2.splash*def.splash;
          if(def.count) c2.count=(orig.count||1)+def.count;
          if(def.shield) c2.__shield=(c2.__shield||0)+def.shield;
          c2.__evo=def.name;
          CARDS[k]=c2;
        }catch(e){ orig=null; }
      }
      var r=__sc.apply(null,arguments);
      if(orig){ try{ CARDS[k]=orig; }catch(e){} }
      if(useEvo){
        evoApplied++;
        try{
          /* 소환된 유닛에 진화 표식 */
          for(var i=units.length-1;i>=0;i--){ var u=units[i];
            if(u&&u.team==='blue'&&u.key===k&&!u.__evoMark){
              u.__evoMark=1; u.__evoName=def.name;
              if(def.shield){ var sh=Math.round((u.maxHp||u.hp)*def.shield); u.shield=(u.shield||0)+sh; }
              try{ fx.push({x:u.x,y:u.y,t:0,dur:0.6,kind:'ring',col:'rgba(255,215,110,.95)'}); }catch(e){}
              try{ addParts(u.x,u.y,10,'#ffd76e',2.4,0.5,50); }catch(e){}
              try{ floats.push({dx:0,dy:0,x:u.x,y:u.y-1.2,txt:'\u2728 '+def.name,t:1.0,col:'#ffd76e',big:true}); }catch(e){}
              try{ sfx('cast'); }catch(e){}
              break;
            }
          }
        }catch(e){}
      }
      /* 사용 카운트(진화 준비 알림) */
      if(t==='blue'&&def){
        var before=USE[k]||0; USE[k]=before+1;
        if(USE[k]===NEED) { try{ banner('\u2728 '+def.name+' \uC9C4\uD654 \uC900\uBE44 \u2014 \uB2E4\uC74C \uC18C\uD658\uBD80\uD130 \uAC15\uD654',1500); sfx('call'); }catch(e){} }
      }
      return r;
    };
  }
}catch(e){}

/* 전투 시작 시 초기화 */
try{ if(typeof startMatch==='function'){ var __sm=startMatch;
  startMatch=function(){ var r=__sm.apply(null,arguments);
    for(var k in USE) delete USE[k]; evoApplied=0;
    for(var k2 in EVO) delete EVO[k2];
    return r; }; } }catch(e){}

window.__raEvoInfo=function(){ var o={};
  for(var k in USE){ if(USE[k]) o[k]={used:USE[k],ready:USE[k]>=NEED,name:EV[k]?EV[k].name:null}; }
  return {use:o, evolved:evoApplied}; };
})();
