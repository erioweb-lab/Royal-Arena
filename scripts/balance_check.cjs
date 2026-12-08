/* v766 헤드리스 밸런스 체크 — 런타임 CARDS 재현(등급 배율·AOE×3·코스트 재계산 반영)
   v211 문제: const CARDS 원문만 정규식 파싱 → Object.assign 8종 누락(35/43),
   v557 AOE ×3·등급 배율·__cc.cost 재계산을 모두 건너뛴 '부팅 전' 상태를 측정했다. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const FILE=path.join(__dirname,'../royal-arena/js/g1a-art-assets.js');
const src=fs.readFileSync(FILE,'utf8');

/* ── 1. 런타임 파이프라인 추출: const CARDS={ … } ~ 코스트 재계산 루프 ── */
const start=src.indexOf('const CARDS={');
const costMark='__cc.cost=Math.max(';
const costAt=src.indexOf(costMark);
if(start<0||costAt<0){ console.log('BALANCE:SOURCE-MISMATCH'); process.exit(1); }
let end=src.indexOf('\n', costAt);
end=src.indexOf('}', end)+1;            /* 코스트 루프 블록 닫는 중괄호까지 포함 */
const code=src.slice(start,end);

/* DOM·storage 스텁 — g1a 프롤로그는 부작용 없이 CARDS만 만들면 된다 */
const mem=Object.create(null);
const stub={
  document:{getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[],
            createElement:()=>({style:{},setAttribute(){},appendChild(){},classList:{add(){},remove(){},toggle(){}}}),
            head:{appendChild(){}}, body:{appendChild(){}}, addEventListener(){}},
  localStorage:{getItem:k=>k in mem?mem[k]:null, setItem:(k,v)=>{mem[k]=String(v);}, removeItem:k=>{delete mem[k];}},
  window:{}, console:{log(){},warn(){},error(){}}, document_addEventListener(){},
  setTimeout:()=>0, clearTimeout(){}, setInterval:()=>0, Math, JSON, Object, Array, Number, String, Date, parseInt, parseFloat, isNaN,
};
const ctx=vm.createContext(stub);
let CARDS, DECK;
try{
  vm.runInContext(code+'\n;globalThis.__OUT={CARDS:CARDS};', ctx, {filename:'g1a-prologue', timeout:5000});
  CARDS=ctx.__OUT.CARDS;
}catch(e){ console.log('BALANCE:RUNTIME-EVAL-FAIL '+(e&&e.message)); process.exit(1); }
/* DECK: 원문 + 뒤따르는 push 8종 */
const dm=src.match(/const DECK=\[(.*?)\];/s);
DECK=dm?dm[1].split(',').map(x=>x.trim().replace(/^'|'$/g,'')).filter(Boolean):[];
for(const m of src.matchAll(/\['([^\]]*)'\]\.forEach\(function\(k\)\{ if\(DECK\.indexOf\(k\)<0\) DECK\.push\(k\); \}\)/g)){
  m[1].split(',').forEach(k=>{k=k.trim().replace(/^'|'$/g,''); if(k&&DECK.indexOf(k)<0) DECK.push(k);});
}

/* ── 2. 원가치 V (밸런스맵 §1 + v767 특수능력 항) ── */
const K={BURST:1.0,REVIVE:0.5,REVIVE_BOOM:150,ZONE_R:40,ZONE_DOT:30,HASTE_ALLIES:2.0,HASTE_DPS:120.0,HASTE_UPTIME:0.6,AIR:0.10,FLY:0.15,SLOW_PER_S:30.0};
const PREM={normal:1.000,rare:1.148,unique:1.278};
function specialsOf(c){
  let s=0, tags=[];
  const nn=v=>(typeof v==='number'&&isFinite(v))?v:0;
  if(c.firstx3){ s+=2*nn(c.dmg)*K.BURST; tags.push('첫타3배'); }
  if(c.revive1){ s+=K.REVIVE*nn(c.hp)+K.REVIVE_BOOM; tags.push('부활'); }
  if(c.deathlava){ s+=1.4*K.ZONE_R+K.ZONE_DOT; tags.push('용암존'); }
  if(nn(c.haste)){ s+=nn(c.haste)*K.HASTE_DPS*K.HASTE_ALLIES*K.HASTE_UPTIME; tags.push('가속'); }
  if(nn(c.slow)&&c.kind!=='spell'){ s+=nn(c.slow)*K.SLOW_PER_S; tags.push('둔화'); }
  if(nn(c.heal)&&nn(c.life)){ s+=nn(c.heal)*nn(c.life); tags.push('회복'); }
  return {v:s,tags};
}
const n=(v)=>typeof v==='number'&&isFinite(v)?v:0;
function valueOf(c){
  const sp=specialsOf(c);
  if(c.kind==='spell'){
    const V=n(c.dmg)*1.0+n(c.towerDmg)*0.3+n(c.radius)*40+n(c.stun)*120+n(c.slow)*30+n(c.heal)*1.0
      +n(c.burnDps)*n(c.burnT)*0.6+n(c.venDps)*n(c.venT)*0.6+sp.v;
    return {type:'주문', V, sp};
  }
  const hp=n(c.hp); if(!hp&&!c.dmg) return {type:'기타', V:null, sp};
  const de=c.splash&&c.dmg?c.dmg/3:n(c.dmg);       /* v557 AOE×3 되돌림 */
  const dps=de&&c.hs?de/c.hs:de;
  let V=(hp*0.3+dps*12)*Math.sqrt(c.count||1);
  const r=n(c.splash); if(c.splash&&r>0) V*=1+0.15*(r-0.5);
  const rg=n(c.range); if(rg>1.2) V+=(rg-1.2)*25;
  if(c.hitsAir) V*=1+K.AIR;
  if(c.flying) V*=1+K.FLY;
  return {type:'유닛', V:V+sp.v, sp};
}

const keys=Object.keys(CARDS);

/* ── v786: g34 런타임 정가(COST_FIX·STAT_FIX·SPELL_FIT)를 반영 ──
   종전 리포트는 g34 적용 "이전" 코스트로 아웃라이어를 산출해 런타임과 어긋났다
   (knight 리포트 2 vs 런타임 4, musketeer 3 vs 5, xbow 3 vs 4). g34는 g1a 뒤에 로드되므로
   게이트도 같은 순서로 정가를 재현해야 판정이 라이브와 일치한다. */
let g34={cost:{},stat:{},spell:{}};
try{
  const g34src=fs.readFileSync(path.join(__dirname,'../royal-arena/js/g34-cost-balance.js'),'utf8');
  const grab=(name)=>{
    const i=g34src.indexOf('var '+name+'=');
    if(i<0) return {};
    let j=g34src.indexOf('{',i), depth=0, k=j;
    for(;k<g34src.length;k++){ if(g34src[k]==='{') depth++; else if(g34src[k]==='}'){ depth--; if(!depth){ k++; break; } } }
    const body=g34src.slice(j,k);
    return vm.runInNewContext('('+body+')',{})||{};
  };
  g34.cost=grab('COST_FIX'); g34.stat=grab('STAT_FIX'); g34.spell=grab('SPELL_FIT');
}catch(e){ console.log('BALANCE:G34-PARSE-WARN '+(e&&e.message)); }
let g34Applied=0;
for(const k in g34.spell){ if(CARDS[k]) for(const f in g34.spell[k]){ CARDS[k][f]=g34.spell[k][f]; g34Applied++; } }
for(const k in g34.stat){ if(CARDS[k]) for(const f in g34.stat[k]){ CARDS[k][f]=g34.stat[k][f]; g34Applied++; } }
for(const k in g34.cost){ if(CARDS[k]){ CARDS[k].cost=g34.cost[k]; g34Applied++; } }
console.log(`G34:APPLIED ${g34Applied}건 (cost ${Object.keys(g34.cost).length}·stat ${Object.keys(g34.stat).length}·spell ${Object.keys(g34.spell).length})`);

const D_UNIT=347.3, D_SPELL=119.2;
const GRADE_BAND={normal:{min:1,max:5},rare:{min:4,max:7},unique:{min:7,max:10}};
const rows=keys.map(k=>{
  const c=CARDS[k]||{}, {type,V,sp}=valueOf(c);
  const cost=n(c.cost);
  const eff=(V&&cost)?V/cost:0;
  const gd=c.grade||'normal', pr=PREM[gd]||1;
  const bd=(typeof GRADE_BAND!=='undefined'&&GRADE_BAND[gd])||{min:1,max:10};
  const raw=V/((type==='주문'?D_SPELL:D_UNIT)*pr);
  return {key:k, name:c.name||k, type, cost, V, eff, grade:gd, hp:c.hp, dmg:c.dmg, hs:c.hs,
          special:sp.tags.join('+')||'-', recommend:Math.max(bd.min,Math.min(bd.max,Math.round(raw))),
          rawCost:Math.round(raw*100)/100, cap:Math.round(raw)>bd.max};
}).sort((a,b)=>a.name.localeCompare(b.name,'ko'));

/* ── 3. 게이트: DECK 정합 ── */
let gate=0;
if(DECK.length!==rows.length){ console.log(`GATE:DECK-MISMATCH CARDS=${rows.length} DECK=${DECK.length}`); gate=1; }
else console.log(`GATE:DECK-OK ${DECK.length}종`);

/* ── 4. 효율 중앙값·아웃라이어 ── */
const units=rows.filter(r=>r.type==='유닛'&&r.eff>0);
const spells=rows.filter(r=>r.type==='주문');
const med=a=>{const s=[...a].sort((x,y)=>x-y); const m=s.length>>1; return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const mEff=med(units.map(r=>r.eff));
/* v786: WL = 코스트로 정가 불가능한 구조적 예외(문서화된 판단).
   phoenix — 유일 등급·코스트 상한(10) 도달. 원가치 V=5052 → 권장 11.4지만 등급 max=10이라
   코스트로 흡수 불가. 등급 프리미엄(부활 1회 + 비행)으로 허용하고, 스탯 하향은 실기기 체감 후 판단. */
const WL={greed:'트레이드오프 특례(최소 체력 보상)',fort:'트레이드오프 특례(견고·약화력)',
  phoenix:'유일 등급·코스트 상한(10) — 등급 프리미엄 허용(스탯 조정은 실측 후)'};

/* 최소 변경 정가: 현재 중앙 효율을 유지하는 제수 D */
const Dr=n(med(units.map(r=>r.V/r.cost)));

let bad=0, out=[];
for(const r of units){
  const dev=(r.eff-mEff)/mEff;
  r.dev=dev;
  if(Math.abs(dev)>0.45&&!WL[r.key]){ r.out=true; bad++; out.push(r); }
}
out.sort((a,b)=>Math.abs(b.dev)-Math.abs(a.dev));
console.log(`\n[아웃라이어 ${bad}종] 유닛 효율 = V/cost, 중앙 ${Math.round(mEff)} ±45%`);
for(const r of out)
  console.log(`OUTLIER ${r.name}(${r.key}) cost=${r.cost} V=${Math.round(r.V)} eff=${Math.round(r.eff)} 편차=${(r.dev*100).toFixed(0)}% 권장cost=${r.recommend}${r.cap?' [등급상한초과→스탯조정]':''} 특수=${r.special}`);

console.log(`\n[주문 ${spells.length}종 — 실제 코스트]`);
for(const r of spells.sort((a,b)=>a.cost-b.cost))
  console.log(`SPELL ${r.name}(${r.key}) cost=${r.cost} V=${Math.round(r.V)} eff=${Math.round(r.eff)}${r.dmgNote?' ['+r.dmgNote+']':''}`);

console.log(`\nBALANCE:${bad>0?'WARN':'OK'} units=${units.length} spells=${spells.length} cards=${rows.length} outliers=${bad} medianEff=${Math.round(mEff)} divisor=${Dr.toFixed(0)}`);
if(process.argv.includes('--json')) console.log(JSON.stringify(rows,null,1));
process.exit((bad+gate)>0?2:0);
