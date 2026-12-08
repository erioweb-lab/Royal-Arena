/* v767: 밸런스 1단계 — 특수능력 항을 포함한 코스트 정가 + 아웃라이어 조정
   런타임 코스트는 g1a에서 `등급base + DPS분위tier`로만 계산된다(HP·특수능력 미반영).
   이 모듈은 그 계산이 끝난 뒤 로드되어, V(원가치) 기반 정가 결과를 최소 범위로 덮어쓴다.
   원칙: (1) 등급 min/max 범위를 절대 넘지 않는다 (2) 스타터 덱 16종은 초반 템포 보호를 위해
   코스트 상향 예외 (3) 상한에 막혀 코스트로 도달 불가한 카드는 스탯으로 정가한다. */
(function(){
  'use strict';
  if(typeof CARDS==='undefined') return;
  var K={BURST:1.0,REVIVE:0.5,REVIVE_BOOM:150,ZONE_R:40,ZONE_DOT:30,
         HASTE_ALLIES:2.0,HASTE_DPS:120.0,HASTE_UPTIME:0.6,AIR:0.10,FLY:0.15,SLOW_PER_S:30.0,HEAL:1.0};
  var PREM={normal:1.000,rare:1.148,unique:1.278};   /* 육성소요(1.00/1.74/2.67)^0.25 */
  var D_UNIT=347.3, D_SPELL=119.2;

  function nn(v){ return (typeof v==='number'&&isFinite(v))?v:0; }
  function specialsOf(c){
    var s=0, tags=[];
    if(c.firstx3){ s+=2*nn(c.dmg)*K.BURST; tags.push('첫타3배'); }
    if(c.revive1){ s+=K.REVIVE*nn(c.hp)+K.REVIVE_BOOM; tags.push('부활'); }
    if(c.deathlava){ s+=1.4*K.ZONE_R+K.ZONE_DOT; tags.push('용암존'); }
    if(nn(c.haste)){ s+=nn(c.haste)*K.HASTE_DPS*K.HASTE_ALLIES*K.HASTE_UPTIME; tags.push('가속'); }
    if(nn(c.slow)&&c.kind!=='spell'){ s+=nn(c.slow)*K.SLOW_PER_S; tags.push('둔화'); }
    if(nn(c.heal)&&nn(c.life)){ s+=nn(c.heal)*nn(c.life)*K.HEAL; tags.push('회복'); }
    return {v:s,tags:tags};
  }
  /* v557 AOE ×3 이전 값 기준(단일화력) — 스플래시 유닛만 되돌린다. 주문은 v557 대상 아님. */
  function baseVof(c){
    if(c.kind==='spell'){
      return nn(c.dmg)*1.0+nn(c.towerDmg)*0.3+nn(c.radius)*40+nn(c.stun)*120+nn(c.slow)*30+nn(c.heal)*1.0
        +nn(c.burnDps)*nn(c.burnT)*0.6+nn(c.venDps)*nn(c.venT)*0.6;
    }
    var hp=nn(c.hp); if(!hp&&!c.dmg) return 0;
    var dmg=c.splash?(nn(c.dmg)/3):nn(c.dmg);
    var dps=(dmg&&nn(c.hs))?(dmg/nn(c.hs)):dmg;
    var v=(hp*0.3+dps*12)*Math.sqrt(nn(c.count)||1);
    var r=nn(c.splash);
    if(c.splash&&r>0) v*=1+0.15*(r-0.5);
    if(nn(c.range)>1.2) v+=(nn(c.range)-1.2)*25;
    return v;
  }
  function totalV(c){
    var sp=specialsOf(c), v=baseVof(c);
    if(c.kind!=='spell'){
      if(c.hitsAir) v*=1+K.AIR;
      if(c.flying) v*=1+K.FLY;
    }
    return {V:v+sp.v, base:v, sp:sp};
  }
  function gradeOf(c){
    var g=(typeof __GRADE!=='undefined'&&__GRADE)?__GRADE:null;
    return c.grade||(g&&g[String(c.name)])||'normal';
  }
  function band(g){
    var d=(typeof __DIFFG!=='undefined'&&__DIFFG)?__DIFFG[g]:null;
    return d?{min:d.min,max:d.max,base:d.base}:{min:1,max:10,base:1};
  }

  /* ── 1단계 확정 조정안 ───────────────────────────────────
     buzzer(자폭 벌레): 두 모델 공통 아웃라이어(+65%/+85%). 권장 8이지만 일반 등급 max=5라
       코스트로 도달 불가 → 스탯으로 정가(코스트 5 유지).
     scarecrow(허수아비): 권장 1 (하향은 신규 유저 이득이므로 예외 없음).
     knight/musketeer/xbow: 스타터 덱 상향 예외 — 코스트 유지, 기록만.
     phoenix: 권장 10 = 등급 상한, 유지. */
  var COST_FIX={ scarecrow:1, knight:4, musketeer:5, xbow:4 };   /* v768: 실측 후 스타터 예외 해제 */
  var STAT_FIX={ buzzer:{dmg:344} };   /* V 2789 → 1736 (코스트5 상한 5×347.3) */
  /* v769 주문 정가 — 등급 상한 초과분만 피해로 하향(버프는 실측 후 결정).
     fireball: 일반 max5 → 상한 V 5×119.2×1.000=596  (dmg 900→475, tower 33·radius 88 포함)
     meteor:   유일 max10 → 상한 V 10×119.2×1.278=1523 (dmg 1638→1398, tower 45·radius 80 포함) */
  var SPELL_FIT={ fireball:{dmg:475}, meteor:{dmg:1398} };
  var STARTER_HOLD={};   /* v768: 45s 실측 deploys 105→106(오차 1) — 템포 영향 없음 확인, 예외 해제 */
  var NOTES={ phoenix:'권장10=등급상한(유지)',
    tover:'v768 정정 — 원가치 V=672 기준 산출 4였으나 유일 등급 하한 min=7. 이전 검토의 4는 등급 floor 미적용 오류. 코스트 7 유지.',
    haste:'v768 판정: 등급 하한 7에 가려 코스트 영향 없음',
    hasteBuff:'v769 실효 검증 — 지속 4s→5s·반경 2.4→2.8 (7코스트 최하위 효율 96 보정). 코스트는 7 유지(등급 하한).',
    spellFit:'v769 주문 상한 초과분만 하향(fireball·meteor). 하한 미달(healwind·venom·shock·tover)은 실측 데이터 확보 후 판단.' };

  var applied=[], held=[];
  function costMax(g){ return band(g).max; }

  /* 주문 상한 초과분 정가 */
  for(var qk in SPELL_FIT){
    var qc=CARDS[qk]; if(!qc) continue;
    for(var qf in SPELL_FIT[qk]){
      var qo=qc[qf]; qc[qf]=SPELL_FIT[qk][qf];
      applied.push({key:qk,name:qc.name,field:qf,from:qo,to:qc[qf]});
    }
  }
  /* 스탯 정가 먼저(코스트 계산의 입력이 되므로) */
  for(var sk in STAT_FIX){
    var sc=CARDS[sk]; if(!sc) continue;
    for(var f in STAT_FIX[sk]){
      var __old=sc[f];
      sc[f]=STAT_FIX[sk][f];
      applied.push({key:sk,name:sc.name,field:f,from:__old,to:sc[f]});
    }
  }
  /* 코스트 정가 */
  var report=[];
  for(var k in CARDS){
    var c=CARDS[k]; if(!c||c.cost===undefined) continue;
    var g=gradeOf(c), bd=band(g), tv=totalV(c);
    var D=(c.kind==='spell')?D_SPELL:D_UNIT;
    var raw=tv.V/(D*PREM[g]);
    var want=Math.max(bd.min,Math.min(bd.max,Math.round(raw)));
    report.push({key:k,name:c.name,grade:g,cost:c.cost,want:want,raw:raw,V:tv.V,sp:tv.sp.tags,
                 cap:(Math.round(raw)>bd.max),starter:(typeof __STARTER!=='undefined'&&__STARTER.indexOf(k)>=0)});
    if(COST_FIX[k]!==undefined){
      var target=Math.max(bd.min,Math.min(bd.max,COST_FIX[k]));
      if(target!==c.cost){ var o=c.cost; c.cost=target; applied.push({key:k,name:c.name,field:'cost',from:o,to:target}); }
    }
  }
  for(var hk in STARTER_HOLD){ if(CARDS[hk]) held.push({key:hk,name:CARDS[hk].name,cost:CARDS[hk].cost,recommended:STARTER_HOLD[hk].to,reason:'스타터 예외(초반 템포)'}); }

  window.__raCostBal=function(){
    return {version:'v767',applied:applied,held:held,notes:NOTES,
      table:report.map(function(r){return {name:r.name,grade:r.grade,cost:r.cost,recommended:r.want,raw:Math.round(r.raw*100)/100,V:Math.round(r.V),special:r.sp.join('+')||'-',cap:r.cap,starter:r.starter};})};
  };
  window.__raCostV=function(key){ return CARDS[key]?totalV(CARDS[key]):null; };
  try{ if(window.console&&console.log) console.log('[v767] cost balance applied '+applied.length+' / held '+held.length); }catch(e){}
})();
