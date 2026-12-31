/* royal-arena v188 split — blocks [0,1,2,3,4,5,6,7,8,9,10,11] order-preserved */
'use strict';
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let uid=1, now=0;

/* ---------- 아레나 상수 (REA 설계도 §1) ---------- */
const COLS=18, ROWS=32, TILE=34, W=COLS*TILE, H=ROWS*TILE;   // 플레이 영역 612×1088
let VW=W, BAND=0, VH=H, VBAND=0;   /* v391 */
var __rollWide=function(){ try{ VW=W; BAND=0; VH=H; VBAND=0; drawStatic(); }catch(e){} };   /* v390: g9 미로드 폴백 */
const RIVER_Y0=15, RIVER_Y1=17, RIVER_MID=16;                 // 강: 15~17행
let BRIDGES=[3.5,14.5];
const BLUE_DEPLOY_MIN=16.8, RED_DEPLOY_MAX=15.2;

/* ---------- 카드 데이터 (REA 설계도 §5) ---------- */
const CARDS={
  knight:   {name:'기사',     emoji:'🛡️', cost:3, count:1, hp:1240,  dmg:80,  hs:1.1, range:0.9, spd:1.2, flying:false, hitsAir:false, targets:'any',       r:0.45, desc:'밸런스 근접 전사'},
  archers:  {name:'궁수',     emoji:'🏹', cost:3, count:2, hp:178,  dmg:31,  hs:1.2, range:5.0, spd:1.2, flying:false, hitsAir:true,  targets:'any',       r:0.40, desc:'2명 · 대공 원거리'},
  giant:    {name:'자이언트', emoji:'🗿', cost:5, count:1, hp:4200, dmg:130, hs:1.5, range:1.0, spd:0.9, flying:false, hitsAir:false, targets:'buildings', r:0.65, desc:'건물만 공격 탱커'},
  minions:  {name:'미니언',   emoji:'👾', cost:3, count:3, hp:200,  dmg:45,  hs:1.0, range:0.8, spd:1.8, flying:true,  hitsAir:true,  targets:'any',       r:0.38, desc:'공중 유닛 3마리'},
  musketeer:{name:'머스키타', emoji:'🔫', cost:4, count:1, hp:720,  dmg:110, hs:1.1, range:6.5, spd:1.2, flying:false, hitsAir:true,  targets:'any',       r:0.42, desc:'장거리 속사 · 대공'},
  fireball: {name:'파이어볼', emoji:'🔥', cost:4, kind:'spell', dmg:300, towerDmg:110, radius:2.2, desc:'광역 폭발+잔열 화상 주문'},
  skarmy:   {name:'해골군단', emoji:'💀', cost:3, count:9, hp:96,   dmg:40,  hs:1.0, range:0.7, spd:1.8, flying:false, hitsAir:false, targets:'any',       r:0.32, desc:'9마리 떼전술'},
  cannon:   {name:'캐논',     emoji:'💣', cost:3, kind:'building', count:1, hp:800, dmg:85, hs:0.9, range:5.5, hitsAir:false, targets:'ground', r:0.70, life:30, splash:1.3, desc:'지상 포탑 30초 · 원형 포격'},
  wizard:   {name:'마법사',   emoji:'🔮', cost:5, count:1, hp:960,  dmg:150, hs:1.4, range:5.0, spd:1.0, flying:false, hitsAir:true,  targets:'any',       r:0.45, splash:1.5, desc:'광역 폭발 · 대공'},
  sniper:   {name:'저격수',   emoji:'🎯', cost:4, count:1, hp:480,  dmg:260, hs:2.6, range:8.5, spd:1.1, flying:false, hitsAir:true,  targets:'any',       r:0.42, desc:'최장 사거리 일격'},
  prince:   {name:'프린스',   emoji:'🐎', cost:5, count:1, hp:2400, dmg:180, hs:1.4, range:1.0, spd:1.3, flying:false, hitsAir:false, targets:'any',       r:0.55, charge:true, desc:'돌진 후 피해 2배'},
  zap:      {name:'번개',     emoji:'⚡', cost:3, kind:'spell', dmg:140, towerDmg: 42, radius:1.6, stun:0.8, desc:'기절 0.8초+번개 폭풍 3.5초'}   /* v408: 지속 번개 존 리워드(1안) — 코스트 2→3, 틱 6dps+진입 미니기절 0.3s */,
  valk:     {name:'도끼전사', emoji:'🪓', cost:4, count:1, hp:2600, dmg:130, hs:1.5, range:1.0, spd:1.1, flying:false, hitsAir:false, targets:'any', r:0.55, splash:1.3, desc:'주변 광역 근접'},
  bomber:   {name:'폭탄병',   emoji:'🧨', cost:3, count:1, hp:600,  dmg:130, hs:1.9, range:4.5, spd:1.3, flying:false, hitsAir:false, targets:'ground', r:0.40, splash:1.3, desc:'지상 폭탄 던지기'},
  babyd:    {name:'아기 드래곤', emoji:'🐉', cost:4, count:1, hp:1800, dmg:100, hs:1.6, range:3.2, spd:1.2, flying:true, hitsAir:true, targets:'any', r:0.50, splash:1.0, desc:'비행 화염 브레스'},
  cleric:   {name:'성직자',   emoji:'💚', cost:3, count:1, hp:900,  heal:60, hs:1.4, range:0, spd:1.1, flying:false, hitsAir:false, targets:'any', r:0.45, desc:'아군 지속 회복 60'},
  boar:     {name:'돌격 멧돼지', emoji:'🐗', cost:4, count:1, hp:2300, dmg:160, hs:1.5, range:0.9, spd:2.0, flying:false, hitsAir:false, targets:'buildings', r:0.55, charge:true, desc:'건물만 빠른 돌진'},
  icem:     {name:'서리 마법사', emoji:'❄️', cost:4, count:1, hp:840,  dmg:90,  hs:1.4, range:5.0, spd:1.1, flying:false, hitsAir:true, targets:'any', r:0.45, splash:1.4, slow:1.5, desc:'적중 시 둔화 · 광역'}   /* v213 보정: 밸런스 패스(중앙값 대비 -45% 경계 → hs 1.4) */,
  meteor:   {name:'유성우',     emoji:'☄️', cost:5, kind:'spell', dmg:420, towerDmg:150, radius:2.0, desc:'낙하 유성 · 착탄 화상 3초'},
  blizzard: {name:'눈보라',     emoji:'🌨️', cost:4, kind:'spell', dmg:180, towerDmg:60, radius:2.4, slow:3, desc:'광역 둔화 3초 주문'},
  greed:    {name:'탐욕 정령',   emoji:'😈', cost:2, count:1, hp:520,  dmg:230, hs:1.3, range:0.9, spd:2.2, flying:false, hitsAir:false, targets:'any', r:0.42, charge:true, desc:'트레이드오프 — 초고속 고화력·최소 체력'},
  glass:    {name:'유리 대포',   emoji:'🎇', cost:4, kind:'building', count:1, hp:520, dmg:230, hs:1.6, range:6.0, hitsAir:true, targets:'any', r:0.68, life:15, splash:1.2, desc:'트레이드오프 — 강력 포격·수명 15초'},
  lordknight:{name:'기사단장',   emoji:'👑', cost:6, count:1, hp:3200, dmg:110,   /* v858: 사용자 지시 — 공격력 50% 감소(220→110) */ hs:1.3, range:1.0, spd:1.0, flying:false, hitsAir:false, targets:'any', r:0.60, splash:1.4, desc:'에픽 — 광역 일격 근접 대장'},
  xbow:     {name:'석궁병',     emoji:'🏹', cost:3, count:1, hp:640,  dmg:95,  hs:1.0, range:4.5, spd:1.2, flying:false, hitsAir:true, targets:'any', r:0.42, desc:'속사 원거리 · 대공'},
  healwind: {name:'회복의 바람', emoji:'🍃', cost:3, kind:'spell', heal:160, radius:2.5, desc:'아군 광역 회복+잔류 존 3초'}   /* v409: 잔류 회복 존 리워드 — 즉발 160+존 틱 10dps(총 190) */,
  flamer:   {name:'화염방사병', emoji:'🔥', cost:4, count:1, hp:960,  dmg:85,  hs:0.8, range:1.2, spd:1.1, flying:false, hitsAir:false, targets:'any', r:0.45, splash:1.0, desc:'근접 속사 광역 화염'},
  golem:    {name:'수정 골렘',  emoji:'💎', cost:6, count:1, hp:5200, dmg:140, hs:1.8, range:1.0, spd:0.7, flying:false, hitsAir:false, targets:'buildings', r:0.70, desc:'초대형 건물 탱커'},
  scarecrow:{name:'허수아비',   emoji:'🎭', cost:1, count:1, hp:950,  dmg:6,   hs:1.0, range:0.5, spd:1.4, flying:false, hitsAir:false, targets:'any', r:0.40, desc:'미끼 — 값싼 어그로 방벽'},
  plasma:{name:'플라즈마',    emoji:'🌀', cost:4, kind:'spell', dmg:280, towerDmg:110, radius:1.4, desc:'플라즈마탄 발사 — 피해+화상 3초+잔류 존'},
  venom:{name:'맹독 안개',    emoji:'☠️', cost:4, kind:'spell', dmg:85,  towerDmg:50,  radius:2.2, desc:'광역 맹독 — 중독 틱 6초'},
  shock:{name:'충격파',      emoji:'💫', cost:5, kind:'spell', dmg:160, towerDmg:70,  radius:2.6, stun:0.5, desc:'광역 기절 0.5초+넉백'}   /* v409: 넉백 추가 */,
  netter:   {name:'그물 척후병', emoji:'🥅', cost:3, count:1, hp:620,  dmg:60,  hs:1.3, range:4.5, spd:1.1, flying:false, hitsAir:true, targets:'any', r:0.42, splash:0.9, slow:2.0, desc:'적중 시 둔화 2초 · 소형 그물'},
  buzzer:   {name:'자폭 벌레',   emoji:'🐛', cost:2, count:1, hp:380,  dmg:190, hs:1.0, range:0.8, spd:1.6, flying:false, hitsAir:false, targets:'any', r:0.40, splash:1.6, desc:'적에게 폭발 후 소멸 — 광역 190'},
  batqueen: {name:'박쥐 여왕',   emoji:'🦇', cost:5, count:1, hp:2400, dmg:80,  hs:1.6, range:0.9, spd:0.9, flying:false, hitsAir:false, targets:'any', r:0.60, desc:'5초마다 아기 박쥐 소환(최대 3)'},
  catapult: {name:'투석 수레',   emoji:'🎪', cost:4, kind:'building', count:1, hp:850, dmg:150, hs:2.4, range:6.5, hitsAir:false, targets:'ground', r:0.72, life:30, splash:1.6, desc:'최장 사거리 투석 · 지상 광역'},
};
/* v557: AOE(광역) 카드 공격력 3배 — splash 유닛·건물 12종 + 광역 주문(radius 보유) 8종 */
for(const __k3x in CARDS){ var __c3x=CARDS[__k3x]; if(__c3x.splash||(__c3x.kind==='spell'&&__c3x.radius&&__c3x.dmg)) __c3x.dmg=Math.round(__c3x.dmg*3); }
/* ===== v558 카드 획득·성장 시스템 (deck_acquisition_plan_v1 §3~§10) ===== */
Object.assign(CARDS,{
 campfire:{name:'야영지',emoji:'🏕️',cost:3,kind:'building',count:1,hp:900,dmg:0,hs:1.5,range:0,hitsAir:false,targets:'any',r:0.70,life:18,heal:6,desc:'난이도 전용 — 아군 지속 회복'},
 arrowrain:{name:'화살비',emoji:'🏹',cost:3,kind:'spell',dmg:120,towerDmg:40,radius:2.0,desc:'난이도 전용 — 소형 광역 사격'},
 nseed:{name:'악몽 종자',emoji:'👻',cost:4,count:1,hp:957,dmg:61,hs:1.3,range:0.9,spd:1.2,flying:false,hitsAir:false,targets:'any',r:0.45,rot:2,desc:'난이도 전용 — 적중 시 부패 2초'},
 shade:{name:'그림자 궁수',emoji:'🏹',cost:4,count:1,hp:620,dmg:94,hs:1.1,range:5.5,spd:1.1,flying:false,hitsAir:true,targets:'any',r:0.42,rot:3,desc:'안개의 대가 — 그림자 화살로 안전하게 저격'},
 curse:{name:'저주',emoji:'💀',cost:4,kind:'spell',dmg:320,towerDmg: 96,radius:2.4,curseDur:4,desc:'반경 2.4 저주 — 걸린 적이 받는 피해 +20%·4초'},
thunderdrake:{name:'스톰 드레이크',emoji:'🐉',cost:5,count:1,hp:1026,dmg:151,hs:1.5,range:4.5,spd:0.9,flying:true,hitsAir:true,targets:'any',r:0.45,splash:1.2,desc:'비행 광역 — 연쇄 번개 10%(2대상 40%)'},   /* v894: 신규 3종 — 비행 원거리 광역 */
wallward:{name:'성벽 방패병',emoji:'🛡️',cost:4,count:1,hp:1780,dmg:92,hs:1.5,range:1.0,spd:0.85,flying:false,hitsAir:false,targets:'any',r:0.5,shield:200,desc:'보호막 200(8초 재생) — 저코스트 전선 유지'},   /* v894: 신규 3종 — 근접 탱커 */
duskseer:{name:'그림자 예언자',emoji:'🌑',cost:4,count:1,hp:756,dmg:108,hs:1.3,range:5.5,spd:1.0,flying:false,hitsAir:true,targets:'any',r:0.42,desc:'암흑 도트 2초 — 저주 대상에게 +15% 공명'},   /* v894: 신규 3종 — 암흑 딜러 */
 mtamer:{name:'폭풍 조련사',emoji:'🌪️',cost:6,count:1,hp:1130,dmg:78,hs:1.4,range:4.5,spd:1.0,flying:false,hitsAir:true,targets:'any',r:0.48,splash:1.8,desc:'광역 폭풍 원거리'},
 slassin:{name:'그림자 암살자',emoji:'🌑',cost:4,count:1,hp:609,dmg:183,hs:1.8,range:0.8,spd:1.6,flying:false,hitsAir:false,targets:'any',r:0.40,firstx3:true,desc:'첫 타격 3배 — 후방 암살'},
 golemm:{name:'마그마 골렘',emoji:'🌋',cost:9,count:1,hp:2769,dmg:154,hs:1.5,range:1.0,spd:0.7,flying:false,hitsAir:false,targets:'any',r:0.70,splash:1.5,deathlava:true,desc:'난이도 전용 — 사망 시 용암 잔열 존'},
 phoenix:{name:'불사조',emoji:'🔥',cost:8,count:1,hp:2154,dmg:185,hs:1.5,range:1.0,spd:1.2,flying:true,hitsAir:true,targets:'any',r:0.55,revive1:true,desc:'사망 시 1회 부활(HP 50%)+폭발 150'},
 tover:{name:'시간 지배자',emoji:'⏳',cost:9,kind:'spell',haste:4,radius:2.4,desc:'아군 공속 2배·이속+40% 4초'},
});
var __GRADE={knight:'normal',archers:'normal',giant:'rare',minions:'normal',musketeer:'normal',fireball:'normal',skarmy:'normal',cannon:'normal',wizard:'rare',sniper:'rare',prince:'rare',zap:'normal',valk:'normal',bomber:'normal',babyd:'rare',cleric:'normal',boar:'rare',icem:'rare',meteor:'unique',blizzard:'rare',greed:'normal',glass:'rare',fort:'unique',lordknight:'unique',xbow:'normal',healwind:'rare',flamer:'rare',golem:'unique',scarecrow:'normal',plasma:'unique',venom:'rare',shock:'unique',netter:'normal',buzzer:'normal',batqueen:'unique',catapult:'rare',campfire:'normal',arrowrain:'normal',nseed:'rare',mtamer:'rare',slassin:'rare',golemm:'unique',phoenix:'unique',tover:'unique',shade:'rare',curse:'rare',thunderdrake:'rare',wallward:'rare',duskseer:'unique'};   /* v894: 신규 3종 등급 */
var __STARTER=['knight','archers','giant','minions','musketeer','fireball','skarmy','cannon','wizard','prince','zap','valk','bomber','babyd','blizzard','flamer'];
var __DIFFG={normal:{hp:1.00,dmg:1.00,base:1,min:1,max:5},rare:{hp:1.15,dmg:1.15,base:4,min:4,max:7},unique:{hp:1.30,dmg:1.30,base:7,min:7,max:10}};
for(var __gk in CARDS){ var __gc=CARDS[__gk], __gd=__DIFFG[__GRADE[__gk]||'normal']; __gc.grade=__GRADE[__gk]||'normal';
  __gc.hp=Math.round(__gc.hp*__gd.hp); if(__gc.dmg) __gc.dmg=Math.round(__gc.dmg*__gd.dmg);
  if(__gc.towerDmg) __gc.towerDmg=Math.round(__gc.towerDmg*(1+(__gd.dmg-1)/2));
}
var __raDps=function(c){ if(c.kind==='spell') return c.dmg?c.dmg/3:0; return (c.dmg||0)/(c.hs||1)*(c.count||1); };
var __arr=Object.keys(CARDS).map(function(k){return __raDps(CARDS[k]);}).sort(function(a,b){return a-b;});
var __q=function(p){ return __arr[Math.floor(__arr.length*p)]; };
var __LXP={normal:[100,220,400,700],rare:[130,290,520,910],unique:[160,350,640,1120]};
function __raLv(k){ try{ var m=JSON.parse(localStorage.getItem('ra_cardxp_v1')||'{}'); var x=m[k]||0, t=__LXP[CARDS[k].grade]||__LXP.normal, lv=1; for(var i=0;i<t.length;i++){ if(x>=t[i]) lv=i+2; } return lv; }catch(e){ return 1; } }
function __raLvMul(k){ return Math.pow(1.06, __raLv(k)-1); }
for(var __ck in CARDS){ var __cc=CARDS[__ck], __cd=__DIFFG[__cc.grade];
  var dps=__raDps(__cc), tier=0; if(dps>0){ tier=1; if(dps>=__q(.25))tier=2; if(dps>=__q(.5))tier=3; if(dps>=__q(.75))tier=4; }
  if(!__cc.dmg && !__cc.heal) tier=0;
  __cc.cost=Math.max(__cd.min,Math.min(__cd.max,__cd.base+tier));
}
try{ var __col=JSON.parse(localStorage.getItem('ra_collection_v1')||'null'); if(!__col){ __col={owned:__STARTER.slice()}; localStorage.setItem('ra_collection_v1',JSON.stringify(__col)); } }catch(e){}
try{ __raSanitizeDecks(); }catch(e){}   /* v564 */
function __raSanitizeDecks(){ try{   /* v564: 구버전 저장 덱에서 미보유 카드 제거 */
  ['ra_deck_slot1','ra_deck_slot2'].forEach(function(sk){ var d=JSON.parse(localStorage.getItem(sk)||'null'); if(!Array.isArray(d)) return;
    var f=d.filter(function(k){ return CARDS[k]&&__raOwned(k); });
    if(f.length!==d.length){ while(f.length<10&&f.length<DECK.length){ var cand=DECK.filter(function(k){return __raOwned(k)&&f.indexOf(k)<0;})[0]; if(!cand)break; f.push(cand); } localStorage.setItem(sk,JSON.stringify(f)); } });
}catch(e){} }
function __raOwned(k){ try{ var m=JSON.parse(localStorage.getItem('ra_collection_v1')||'{"owned":__STARTER}'); return m.owned.indexOf(k)>=0; }catch(e){ return true; } }
function __raAddXp(k,amt){ try{ var m=JSON.parse(localStorage.getItem('ra_cardxp_v1')||'{}'); m[k]=(m[k]||0)+amt; localStorage.setItem('ra_cardxp_v1',JSON.stringify(m)); }catch(e){ } }
function __raApplyLv(){ for(var k in CARDS){ if(!__raOwned(k)) continue; var c=CARDS[k], lv=__raLv(k); if(c.__lvStamp===lv) continue;
  if(c.__baseHp===undefined){ c.__baseHp=c.hp; c.__baseDmg=c.dmg; c.__baseHeal=c.heal; }
  var m=__raLvMul(k); c.hp=Math.round(c.__baseHp*m); if(c.__baseDmg) c.dmg=Math.round(c.__baseDmg*m); if(c.__baseHeal) c.heal=Math.round(c.__baseHeal*m); c.__lvStamp=lv; } }
var __GDROPC={normal:['#8fa6bd','#22304f'],rare:['#e8b053','#4e2f10'],unique:['#cf6df5','#2e1150']};
var __DP_EXCL={0:['campfire','arrowrain'],1:['nseed'],2:['golemm']};
function __raDropRoll(){   /* 지도 클리어 드롭 — §3.3 */
  var diff=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0, mi=(typeof __raMapIdx==='function')?__raMapIdx():0;
  var fl='ra_map_clear_d'+diff+'_m'+((typeof __raMapIdx==='function')?__raMapIdx():0), seen=(function(){try{return JSON.parse(localStorage.getItem('ra_map_seen_v1')||'{}')}catch(e){return {}}})(), first=!seen[fl];   /* v591: 플래그 저장은 팝업 표시 성공 후로 이동 — v564 맵별 첫 클리어(기존 난이도당 1회 → 맵×난이도 각각 100%) */
  var __rdBase=Math.min(0.85,([0.35,0.45,0.60][diff]||0.35)*1.5);   /* v929: 재클리어 획득률 ×1.5+상한85% 캡(사용자 승인 권장안) — 보통52.5%·악몽67.5%·지옥85%(캡) · 첫클리어 100% 무변경 */
  if(!first&&Math.random()>=__rdBase){ try{ if(typeof banner==='function'){ banner('🃏 카드 획득 실패 — 확률 미달 ('+Math.round(__rdBase*100)+'%) · 다음 승리를 노려보세요!',2600); sfx('lose'); } }catch(e){} return; }   /* v592: 미드롭 안내 배너 + v733: 확률 동적 표기 */
  var pn=72,pr=23,pu=5; if(diff===1){pr+=15;} if(diff===2){pr+=15;pu+=10;}
  pr+=Math.min(mi*2,10); pu+=Math.min(mi*2,10); pn=Math.max(5,100-pr-pu);
  var r=Math.random()*100, g=r<pn?'normal':(r<pn+pr?'rare':'unique');
  var pool=Object.keys(CARDS).filter(function(k){return CARDS[k].grade===g;}).filter(function(k){return ( __DP_EXCL[diff]||[]).indexOf(k)>=0 || ['campfire','arrowrain','nseed','golemm'].indexOf(k)<0;});
  if(g==='normal'&&diff===0) pool=pool.concat(['campfire','arrowrain']); if(g==='rare'&&diff===1) pool=pool.concat(['nseed']); if(g==='unique'&&diff===2) pool=pool.concat(['golemm']);
  var own=pool.filter(function(k){return !__raOwned(k);}), dupe=pool.filter(function(k){return __raOwned(k);});
  var pick, isNew=false;
  if(own.length&&Math.random()<0.7){ pick=own[Math.floor(Math.random()*own.length)]; isNew=true; }
  else if(dupe.length){ pick=dupe[Math.floor(Math.random()*dupe.length)]; }
  else if(own.length){ pick=own[Math.floor(Math.random()*own.length)]; isNew=true; }
  else { try{ if(typeof banner==='function'){ banner('🃏 카드 획득 실패 — 획득 가능한 카드가 없음',2600); sfx('lose'); } }catch(e){} return; }
  var gain={normal:30,rare:60,unique:120}[g];
  try{ var m=JSON.parse(localStorage.getItem('ra_collection_v1')||'{"owned":[]}'); if(m.owned.indexOf(pick)<0){ m.owned.push(pick); localStorage.setItem('ra_collection_v1',JSON.stringify(m)); } }catch(e){}
  if(!isNew) __raAddXp(pick,gain);
  try{ if(!document.getElementById('ra-drop-style')){ var st=document.createElement('style'); st.id='ra-drop-style';
  st.textContent=".ra-drop{position:fixed;left:50%;top:10%;transform:translateX(-50%)!important;z-index:12000!important;max-width:86vw;box-sizing:border-box;background:linear-gradient(180deg,rgba(10,16,30,.97),rgba(6,10,20,.97));border-radius:16px;padding:12px 24px;text-align:center;font-family:Jua,sans-serif;color:#fff;animation:raDropIn .45s cubic-bezier(.2,1.6,.4,1) both;overflow:hidden}"
  +".ra-drop.normal{border:2px solid #8fa6bd;box-shadow:0 0 24px rgba(143,166,189,.4),inset 0 0 18px rgba(143,166,189,.12);animation:raDropIn .45s cubic-bezier(.2,1.6,.4,1) both,raGlowN 2.2s ease-in-out .45s infinite}"
  +".ra-drop.rare{border:2px solid #e8b053;box-shadow:0 0 30px rgba(232,176,83,.5),inset 0 0 18px rgba(232,176,83,.14);animation:raDropIn .45s cubic-bezier(.2,1.6,.4,1) both,raGlowR 1.6s ease-in-out .45s infinite}"
  +".ra-drop.rare::after{content:'';position:absolute;inset:0;border-radius:14px;background:linear-gradient(105deg,transparent 40%,rgba(255,236,180,.35) 50%,transparent 60%);background-size:250% 100%;animation:raShine 1.8s ease-in-out .6s infinite;pointer-events:none}"
  +".ra-drop.unique{border:3px solid transparent;background:linear-gradient(180deg,rgba(10,16,30,.97),rgba(6,10,20,.97)) padding-box,linear-gradient(120deg,#cf6df5,#7a4dff,#e05ce0,#cf6df5) border-box;background-size:auto,300% 300%;box-shadow:0 0 36px rgba(207,109,245,.6),inset 0 0 20px rgba(207,109,245,.18);animation:raDropIn .45s cubic-bezier(.2,1.6,.4,1) both,raGlowU 1.2s ease-in-out .45s infinite}"
  +".ra-drop.unique::after{content:'';position:absolute;inset:0;border-radius:13px;background:radial-gradient(circle at 18% 22%,rgba(255,190,255,.5) 0,transparent 3px),radial-gradient(circle at 78% 14%,rgba(255,220,255,.5) 0,transparent 2.5px),radial-gradient(circle at 62% 84%,rgba(210,150,255,.5) 0,transparent 3px);animation:raSparkle 1.4s linear infinite;pointer-events:none}"
  +".ra-drop .rd-g{font-size:12px;letter-spacing:2px}"
  +".ra-drop .rd-e{font-size:40px;margin:4px 0;display:inline-block;animation:raEmoji 1s ease-in-out .45s infinite}"
  +".ra-drop .rd-img{width:88px;height:88px;border-radius:12px;object-fit:cover;display:inline-block;margin:6px 0 2px;box-shadow:0 4px 14px rgba(0,0,0,.5)}"
  +"@keyframes raDropIn{0%{opacity:0;transform:translateX(-50%) scale(.55)}100%{opacity:1;transform:translateX(-50%) scale(1)}}"
  +"@keyframes raGlowN{0%,100%{box-shadow:0 0 18px rgba(143,166,189,.3)}50%{box-shadow:0 0 34px rgba(143,166,189,.55)}}"
  +"@keyframes raGlowR{0%,100%{box-shadow:0 0 24px rgba(232,176,83,.4)}50%{box-shadow:0 0 46px rgba(232,176,83,.7)}}"
  +"@keyframes raGlowU{0%,100%{box-shadow:0 0 30px rgba(207,109,245,.5)}50%{box-shadow:0 0 56px rgba(207,109,245,.85)}}"
  +"@keyframes raShine{0%{background-position:130% 0}55%,100%{background-position:-130% 0}}"
  +"@keyframes raSparkle{0%,100%{opacity:.25}50%{opacity:1}}"
  +"@keyframes raEmoji{0%,100%{transform:scale(1)}50%{transform:scale(1.12) rotate(2deg)}}"; document.head.appendChild(st); }
  var col=(window.__GDROPC&&__GDROPC[g])?__GDROPC[g][0]:'#e8b053';   /* v594: 미정의 col(ReferenceError→무음 catch 소실→팝업 항상 미표시) 근본 수복 */
  var gname=g==='normal'?'노멀':g==='rare'?'레어':'유니크';
  var d=document.createElement('div'); d.className='ra-drop '+g;
  var __iurl=ART_V560[pick]||ART_NEW[pick]||ART[pick]||('assets/ra_card_'+pick+'.webp');   /* v597: 실카드 아트(이모지→카드 일러스트) */
  d.innerHTML='<div class="rd-g" style="color:'+col+'">'+gname+' 카드 획득!</div><div class="rd-e" style="display:none">'+CARDS[pick].emoji+'</div><img class="rd-img" src="'+__iurl+'" alt="" onerror="this.previousElementSibling.style.display=\'inline-block\';this.remove()"><div style="font-size:16px">'+CARDS[pick].name+'</div>'+(g==='unique'?'<div style="font-size:10px;color:#e6c0ff;margin-top:2px">✨ 최고 등급 ✨</div>':'');
  d.onclick=function(){ d.remove(); }; document.body.appendChild(d); try{ if(first){ seen[fl]=1; localStorage.setItem('ra_map_seen_v1',JSON.stringify(seen)) } }catch(e){}   /* v591: 팝업 실제 표시 성공 후 첫클리어 확정 — 실패 시 다음 승리에서 재시도 */ setTimeout(function(){ try{d.remove();}catch(e){} },6000);
  banner('🃏 '+(isNew?'신규':'중복')+' 카드: '+CARDS[pick].name+'!',2200); sfx('win'); }catch(__rdErr){ try{ console.error('[ra-drop]',__rdErr); }catch(_e){} try{ if(typeof banner==='function'){ banner('⚠ 카드 획득 표시 오류 — 재접속 필요',2400); } }catch(_e){} }   /* v594: 무음 catch 금지 — 오류 가시화(재발방지) */
}
function __raBattleXp(win){   /* 사용 카드 육성 XP — §6.3 */
  try{ var used=S.__used||{}; var cb=parseInt((document.getElementById('crowns-blue')||{}).textContent||'0',10)||0;
    for(var k in used){ if(!used[k]) continue; __raAddXp(k,(win?10:4)+cb*3); }
  }catch(e){}
}
const DECK=['knight','archers','giant','minions','musketeer','fireball','skarmy','cannon','wizard','sniper','prince','zap','valk','bomber','babyd','cleric','boar','icem','meteor','blizzard','greed','glass','lordknight','xbow','healwind','flamer','golem','scarecrow','plasma','venom','shock','netter','buzzer','batqueen','catapult','nseed','campfire','arrowrain','mtamer','slassin','golemm','phoenix','tover','shade','thunderdrake','wallward','duskseer','curse'];   /* v411: 신규 4종 — 그물·자폭·소환사·투석 */   /* v214: 29종 — 화염방사병·수정 골렘·허수아비 */   /* v324: 주문 3종 추가 — 32종 */
['campfire','arrowrain','nseed','mtamer','slassin','golemm','phoenix','tover'].forEach(function(k){ if(DECK.indexOf(k)<0) DECK.push(k); });
const __ch2=document.getElementById('cards-h2'); if(__ch2) __ch2.textContent='🃏 카드 도감 ('+DECK.length+'종)';
const __cs=document.getElementById('cards-sub'); if(__cs) __cs.textContent=DECK.length+'종 카드로 승부하는 실시간 아레나 배틀';
/* ---------- 아레나 테마 (레퍼런스: 클래시 로얄 스토어 스크린샷) ---------- */
const THEMES={
  classic:{g1:'#59963e',g2:'#67ab49',speck:'rgba(255,255,255,.07)',blade:'rgba(30,70,20,.28)',
    road:'rgba(196,164,108,.30)',riverA:'#2874ae',riverB:'#3d9be9',spark:'rgba(255,255,255,.35)',
    bush:'#3f7a2f',flower:'#e8b4d8',stone:'#9aa3ae',stoneHi:'#b7bfc9',stoneEdge:'rgba(60,70,80,.5)',amb:null},
  lava:{g1:'#54403c',g2:'#63493f',speck:'rgba(255,140,60,.10)',blade:'rgba(255,120,40,.20)',
    road:'rgba(255,180,110,.22)',riverA:'#a83b12',riverB:'#e86a1e',spark:'rgba(255,220,120,.65)',
    bush:'#8a4a20',flower:'#ffcf5e',stone:'#6f6a72',stoneHi:'#8a8490',stoneEdge:'rgba(35,25,30,.6)',amb:null},   /* v381: 라바 엠버 제거 — 유닛 위로 떠오르는 붉은 점을 투사체로 오인하는 혼란 방지(순수 장식, 전투 기능 없음) */
  ice:{g1:'#a9cde3',g2:'#c2e0f0',speck:'rgba(255,255,255,.50)',blade:'rgba(120,170,210,.35)',
    road:'rgba(180,205,230,.55)',riverA:'#7fb6d9',riverB:'#a8d8f0',spark:'rgba(255,255,255,.65)',
    bush:'#7fa8c4',flower:'#ffffff',stone:'#9fb4c4',stoneHi:'#c4d6e4',stoneEdge:'rgba(70,95,120,.5)',amb:'snow'},
  wasteland:{g1:'#8a7a4a',g2:'#9c8a56',speck:'rgba(255,240,180,.10)',blade:'rgba(120,100,40,.25)',
    road:'rgba(210,180,120,.35)',riverA:'#3a7d6b',riverB:'#57a68f',spark:'rgba(255,235,170,.5)',
    bush:'#6b6a2f',flower:'#d9c46b',stone:'#8f8574',stoneHi:'#ab9f8a',stoneEdge:'rgba(60,50,30,.55)',amb:null},
  abyss:{g1:'#2a2d4a',g2:'#343857',speck:'rgba(140,120,255,.10)',blade:'rgba(90,80,180,.28)',
    road:'rgba(120,110,200,.22)',riverA:'#453a8f',riverB:'#6a5ac9',spark:'rgba(180,160,255,.6)',
    bush:'#3a3a6e',flower:'#9f8fff',stone:'#5a5f7d',stoneHi:'#767c9d',stoneEdge:'rgba(20,20,45,.6)',amb:null},
  sky:{g1:'#2f3a55',g2:'#3c4968',speck:'rgba(200,225,255,.10)',blade:'rgba(120,160,230,.22)',
    road:'rgba(150,180,235,.26)',riverA:'#1e3a6e',riverB:'#3f6fc4',spark:'rgba(255,238,150,.85)',
    bush:'#35566b',flower:'#ffe27a',stone:'#5d6b86',stoneHi:'#8695b5',stoneEdge:'rgba(15,22,40,.6)',amb:'rain'}   /* v495: 천공 정원 전용 지면 — sky→ice 자매 매핑 폐지, ground_sky.webp 전용 텍스처 */
};
const RARC={c:['#8fa6bd','#4a5f85','#22304f'], r:['#e8b053','#916022','#4e2f10'], e:['#cf6df5','#7233a8','#2e1150']};
const RKEY={giant:'r',musketeer:'r',wizard:'r',fireball:'r',sniper:'r',prince:'e',zap:'e',valk:'r',babyd:'r',cleric:'e',boar:'r',icem:'r'};
const RAR={knight:'c',archers:'c',minions:'c',cannon:'c',zap:'c',giant:'r',musketeer:'r',fireball:'r',wizard:'r',sniper:'r',skarmy:'e',prince:'e',valk:'r',bomber:'c',babyd:'r',cleric:'e',boar:'r',icem:'r'};
const ART={knight:"assets/img_017.webp",archers:"assets/img_018.webp",giant:"assets/img_019.webp",minions:"assets/img_020.webp",musketeer:"assets/img_021.webp",fireball:"assets/img_022.webp",skarmy:"assets/img_023.webp",cannon:"assets/img_024.webp",wizard:"assets/img_025.webp",sniper:"assets/img_026.webp",prince:"assets/img_027.webp",zap:"assets/img_028.webp",boss:"assets/img_029.webp",valk:"assets/ra_card_valk.webp",cleric:"assets/ra_card_cleric.webp",icem:"assets/ra_card_icem.webp",bomber:"assets/ra_card_bomber.webp",boar:"assets/ra_card_boar.webp",babyd:"assets/ra_card_babyd.webp"};   /* v299: 신규 유닛 카드 아트 */


'use strict';
const ART_SPR={knight:"assets/img_030.webp",archers:"assets/img_031.webp",giant:"assets/img_032.webp",minions:"assets/img_033.webp",musketeer:"assets/img_034.webp",wizard:"assets/img_035.webp",skarmy:"assets/img_036.webp",prince:"assets/img_037.webp",sniper:"assets/img_038.webp",cannon:"assets/img_039.webp"};


'use strict';
const ART_TOW={t_princess_b:"assets/img_040.webp",t_princess_r:"assets/img_041.webp",t_king_b:"assets/img_042.webp",t_king_r:"assets/img_043.webp",t_rubble:"assets/img_044.webp",t_princess_lava:"assets/ra_tow_princess_lava.webp",t_princess_ice:"assets/ra_tow_princess_ice.webp",t_princess_wasteland:"assets/ra_tow_princess_wasteland.webp",t_princess_abyss:"assets/ra_tow_princess_abyss.webp"};   /* v324: 프린세스 타워 테마 스킨 */
const ART_NEW={valk:"assets/img_045.webp",bomber:"assets/img_046.webp",babyd:"assets/img_047.webp",cleric:"assets/img_048.webp",boar:"assets/img_049.webp",icem:"assets/img_050.webp",lordknight:"assets/ra_card_lordknight.webp",scarecrow:"assets/ra_card_scarecrow.webp",meteor:"assets/ra_card_meteor.webp",blizzard:"assets/ra_card_blizzard.webp",greed:"assets/ra_card_greed.webp",glass:"assets/ra_card_glass.webp",fort:"assets/ra_card_fort.webp",xbow:"assets/ra_card_xbow.webp",healwind:"assets/ra_card_healwind.webp",flamer:"assets/ra_card_flamer.webp",golem:"assets/ra_card_golem.webp",plasma:"assets/ra_card_plasma.webp",venom:"assets/ra_card_venom.webp",shock:"assets/ra_card_shock.webp",netter:"assets/ra_card_netter.webp?v=411",buzzer:"assets/ra_card_buzzer.webp?v=411",batqueen:"assets/ra_card_batqueen.webp?v=411",catapult:"assets/ra_card_catapult.webp?v=411",shade:"assets/ra_card_shade.jpg?v=887",curse:"assets/ra_card_curse.jpg?v=887",thunderdrake:"assets/ra_card_thunderdrake.jpg?v=894",wallward:"assets/ra_card_wallward.jpg?v=894",duskseer:"assets/ra_card_duskseer.jpg?v=894"}   /* v894: 신규 3종 카드 아트 */   /* v411: 신규 4종 카드 아트 */;   /* v300: 이모지 카드 아트 + 무프레임 재생성 */


'use strict';
const ART_SPR_NEW={valk:"assets/img_051.webp",bomber:"assets/img_052.webp",babyd:"assets/img_053.webp",cleric:"assets/img_054.webp",boar:"assets/img_055.webp",icem:"assets/img_056.webp",xbow:"assets/ra_spr_xbow.webp",flamer:"assets/ra_spr_flamer.webp",golem:"assets/ra_spr_golem.webp",greed:"assets/ra_spr_greed.webp",lordknight:"assets/ra_spr_lordknight.webp",scarecrow:"assets/ra_spr_scarecrow.webp",fort:"assets/ra_spr_fort.webp",glass:"assets/ra_spr_glass.webp",thunderdrake:"assets/ra_spr_thunderdrake.webp?v=894",wallward:"assets/ra_spr_wallward.webp?v=894",duskseer:"assets/ra_spr_duskseer.webp?v=894"}   /* v894: 신규 3종 스프라이트 */;   /* v304: 확장 유닛 필드 스프라이트 */
for(const nk in ART_NEW) ART[nk]=ART_NEW[nk];
/* v560: 신규 9종 카드 아트 */
const ART_V560={campfire:"assets/ra_card_campfire.webp",arrowrain:"assets/ra_card_arrowrain.webp",nseed:"assets/ra_card_nseed.webp",mtamer:"assets/ra_card_mtamer.webp",slassin:"assets/ra_card_slassin.webp",golemm:"assets/ra_card_golemm.webp",phoenix:"assets/ra_card_phoenix.webp",tover:"assets/ra_card_tover.webp"};
for(const nk in ART_V560) ART[nk]=ART_V560[nk];
for(const nk in ART_SPR_NEW) ART_SPR[nk]=ART_SPR_NEW[nk];
/* v562: 신규 유닛 필드 스프라이트 6종 */
const ART_SPR_V562={campfire:"assets/ra_spr_campfire.webp",nseed:"assets/ra_spr_nseed.webp",mtamer:"assets/ra_spr_mtamer.webp",slassin:"assets/ra_spr_slassin.webp",golemm:"assets/ra_spr_golemm.webp",phoenix:"assets/ra_spr_phoenix.webp"};
for(const nk in ART_SPR_V562) ART_SPR[nk]=ART_SPR_V562[nk];
const GRASS_B64="assets/img_057.webp";


'use strict';
const ART_DECO={lava:"assets/img_058.webp",ice:"assets/img_059.webp"};
const ART_GDEC={t1:"assets/img_060.webp",t2:"assets/img_061.webp",rk:"assets/img_062.webp",bs:"assets/img_063.webp"};
const DSPR={};for(const kk in ART_DECO){const im=new Image();im.src=ART_DECO[kk];DSPR[kk]=im;}


const GSPR={};for(const kk in ART_GDEC){const im=new Image();im.src=ART_GDEC[kk];GSPR[kk]=im;}
const ART_BRIDGE="assets/img_064.webp";
const BRIDGE_IM=new Image();BRIDGE_IM.src='assets/img_065.webp';


'use strict';
const ART_FIELD="assets/img_066.webp";
const FIELD_IM=new Image();FIELD_IM.onload=()=>{try{drawStatic()}catch(e){}};FIELD_IM.src=ART_FIELD;
const BANR_IM=new Image();BANR_IM.src="assets/img_067.webp";
const BANB_IM=new Image();BANB_IM.src="assets/img_068.webp";
const HPFR_IM=new Image();HPFR_IM.src="assets/img_069.webp";
const WALL_IM=new Image();WALL_IM.onload=()=>{try{drawStatic()}catch(e){}};WALL_IM.src="assets/img_070.webp";
const GRASS_IM=new Image();GRASS_IM.onload=()=>{try{drawStatic()}catch(e){}};GRASS_IM.src=GRASS_B64;
const ART_PROJ={fireball:"assets/img_071.webp",zap:"assets/img_072.webp","arrow":"assets/img_073.webp","bullet":"assets/img_074.webp","bomb":"assets/img_075.webp","wizfb":"assets/img_076.webp","dragon":"assets/img_077.webp","ice":"assets/img_078.webp","cannon":"assets/img_079.webp",bolt:"assets/ra_proj_bolt.webp",kingshot:"assets/ra_proj_kingshot.webp",net:"assets/ra_proj_net.webp?v=468",plasmabolt:"assets/ra_proj_plasma.webp?v=547"   /* v546→547: 플라즈마탄 스프라이트 — 캔버스 폴백 해소(P4) */,stone:"assets/ra_proj_stone.webp?v=469"};   /* v334: 석궁 볼트·킹샷 스프라이트 — 캔버스 폴백 해소(화풍 통일) */


'use strict';
const ART_PARTS={wizard_head:"assets/img_080.webp",valk_head:"assets/img_081.webp",sniper_head:"assets/img_082.webp",skarmy_head:"assets/img_083.webp",prince_head:"assets/img_084.webp",musketeer_head:"assets/img_085.webp",minions_head:"assets/img_086.webp",knight_head:"assets/img_087.webp",icem_head:"assets/img_088.webp",giant_head:"assets/img_089.webp",cleric_head:"assets/img_090.webp",boss_head:"assets/img_091.webp",bomber_head:"assets/img_092.webp",boar_head:"assets/img_093.webp",babyd_head:"assets/img_094.webp",archers_head:"assets/img_095.webp",archers_arm:"assets/img_096.webp",archers_leg:"assets/img_097.webp",arrow:"assets/img_098.webp",boar_leg:"assets/img_099.webp",bomber_arm:"assets/img_100.webp",bomber_leg:"assets/img_101.webp",boss_arm:"assets/img_102.webp",boss_leg:"assets/img_103.webp",cleric_arm:"assets/img_104.webp",cleric_leg:"assets/img_105.webp",giant_arm:"assets/img_106.webp",giant_leg:"assets/img_107.webp",icem_arm:"assets/img_108.webp",icem_leg:"assets/img_109.webp",knight_arm:"assets/img_110.webp",knight_leg:"assets/img_111.webp",musketeer_arm:"assets/img_112.webp",musketeer_leg:"assets/img_113.webp",prince_arm:"assets/img_114.webp",prince_leg:"assets/img_115.webp",skarmy_arm:"assets/img_116.webp",skarmy_leg:"assets/img_117.webp",sniper_arm:"assets/img_118.webp",sniper_leg:"assets/img_119.webp",valk_arm:"assets/img_120.webp",valk_leg:"assets/img_121.webp",w_axe:"assets/img_122.webp",w_bomb:"assets/img_123.webp",w_bow:"assets/img_124.webp",w_dagger:"assets/img_125.webp",w_greatsword:"assets/img_126.webp",w_musket:"assets/img_127.webp",w_sniper:"assets/img_128.webp",w_staff:"assets/img_129.webp",w_sword:"assets/img_130.webp",wing_babyd:"assets/img_131.webp",wing_minion:"assets/img_132.webp",wizard_arm:"assets/img_133.webp",wizard_leg:"assets/img_134.webp"};


'use strict';
const ART_CORE={archers:"assets/img_135.webp",babyd:"assets/img_136.webp",boar:"assets/img_137.webp",bomber:"assets/img_138.webp",boss:"assets/img_139.webp",cleric:"assets/img_140.webp",giant:"assets/img_141.webp",icem:"assets/img_142.webp",knight:"assets/img_143.webp",minions:"assets/img_144.webp",musketeer:"assets/img_145.webp",prince:"assets/img_146.webp",skarmy:"assets/img_147.webp",sniper:"assets/img_148.webp",valk:"assets/img_149.webp",wizard:"assets/img_150.webp",netter:"assets/ra_spr_netter.webp?v=411",buzzer:"assets/ra_spr_buzzer.webp?v=411",batqueen:"assets/ra_spr_batqueen.webp?v=411",catapult:"assets/ra_spr_catapult.webp?v=411"}   /* v411: 신규 본체 */;


'use strict';
const ART_FRAMES={knight_walk:"assets/ra_walk_knight.webp",prince_walk:"assets/ra_walk_prince.webp",valk_walk:"assets/ra_walk_valk.webp",   /* v545: 근접 3종 걷기 프레임 */knight_idle:"assets/img_151.webp",knight_atk:"assets/ra_frame_knight_atk.webp",lordknight_atk:"assets/ra_frame_lordknight_atk.webp",prince_idle:"assets/img_153.webp",prince_atk:"assets/img_154.webp",valk_idle:"assets/img_155.webp",valk_atk:"assets/img_156.webp",skarmy_idle:"assets/img_157.webp",skarmy_atk:"assets/img_158.webp",archers_idle:"assets/img_159.webp",archers_atk:"assets/img_160.webp",musketeer_idle:"assets/img_161.webp",musketeer_atk:"assets/img_162.webp",sniper_idle:"assets/img_163.webp",sniper_atk:"assets/img_164.webp",wizard_idle:"assets/img_165.webp",wizard_atk:"assets/img_166.webp",cleric_idle:"assets/img_167.webp",cleric_atk:"assets/img_168.webp",icem_idle:"assets/img_169.webp",icem_atk:"assets/img_170.webp",bomber_idle:"assets/img_171.webp",bomber_atk:"assets/img_172.webp",giant_idle:"assets/img_173.webp",giant_atk:"assets/img_174.webp",boar_idle:"assets/img_175.webp",boar_atk:"assets/img_176.webp",minions_idle:"assets/img_177.webp",minions_atk:"assets/img_178.webp",babyd_idle:"assets/img_179.webp",babyd_atk:"assets/img_180.webp",boss_royal_atk1:"assets/ra_boss_royal_atk1.webp?v=556",boss_royal_atk2:"assets/ra_boss_royal_atk2.webp?v=556",boss_royal_atk3:"assets/ra_boss_royal_atk3.webp?v=556",boss_frost_atk1:"assets/ra_boss_frost_atk1.webp?v=556",boss_frost_atk2:"assets/ra_boss_frost_atk2.webp?v=556",boss_frost_atk3:"assets/ra_boss_frost_atk3.webp?v=556",boss_lava_atk1:"assets/ra_boss_lava_atk1.webp?v=556",boss_lava_atk2:"assets/ra_boss_lava_atk2.webp?v=556",boss_lava_atk3:"assets/ra_boss_lava_atk3.webp?v=556",boss_waste_atk1:"assets/ra_boss_waste_atk1.webp?v=556",boss_waste_atk2:"assets/ra_boss_waste_atk2.webp?v=556",boss_waste_atk3:"assets/ra_boss_waste_atk3.webp?v=556",boss_idle:"assets/img_181.webp",   /* v517: 갭 4맵 보스 atk 프레임 신규 생성 등록 */boss_atk:"assets/ra_frame_boss_atk.webp",boss_sky_atk1:"assets/ra_boss_sky_atk1.webp?v=556",boss_sky_atk2:"assets/ra_boss_sky_atk2.webp?v=556",boss_sky_atk3:"assets/ra_boss_sky_atk3.webp?v=556",boss_tomb_atk1:"assets/ra_boss_tomb_atk1.webp?v=556",boss_tomb_atk2:"assets/ra_boss_tomb_atk2.webp?v=556",boss_tomb_atk3:"assets/ra_boss_tomb_atk3.webp?v=556",boss_divine_atk1:"assets/ra_boss_divine_atk1.webp?v=556",boss_divine_atk2:"assets/ra_boss_divine_atk2.webp?v=556",boss_divine_atk3:"assets/ra_boss_divine_atk3.webp?v=556",boss_abyss_atk1:"assets/ra_boss_abyss_atk1.webp?v=556",boss_abyss_atk2:"assets/ra_boss_abyss_atk2.webp?v=556",boss_abyss_atk3:"assets/ra_boss_abyss_atk3.webp?v=556",cleric_atk2:"assets/ra_pose_cleric_1.webp",cleric_atk3:"assets/ra_pose_cleric_2.webp",icem_atk2:"assets/ra_pose_icem_1.webp",icem_atk3:"assets/ra_pose_icem_2.webp",babyd_atk2:"assets/ra_pose_babyd_1.webp",babyd_atk3:"assets/ra_pose_babyd_2.webp",knight_walk:"assets/ra_walk_knight.webp",prince_walk:"assets/ra_walk_prince.webp",valk_walk:"assets/ra_walk_valk.webp",skarmy_walk:"assets/ra_walk_skarmy.webp",archers_walk:"assets/ra_walk_archers.webp",musketeer_walk:"assets/ra_walk_musketeer.webp",sniper_walk:"assets/ra_walk_sniper.webp",wizard_walk:"assets/ra_walk_wizard.webp",cleric_walk:"assets/ra_walk_cleric.webp",icem_walk:"assets/ra_walk_icem.webp",bomber_walk:"assets/ra_walk_bomber.webp",giant_walk:"assets/ra_walk_giant.webp",boar_walk:"assets/ra_walk_boar.webp",flamer_walk:"assets/ra_walk_flamer.webp",xbow_walk:"assets/ra_walk_xbow.webp",golem_walk:"assets/ra_walk_golem.webp",greed_walk:"assets/ra_walk_greed.webp",lordknight_walk:"assets/ra_walk_lordknight.webp",scarecrow_walk:"assets/ra_walk_scarecrow.webp",xbow_idle:"assets/ra_spr_xbow.webp",xbow_atk:"assets/ra_fat_xbow.webp",flamer_idle:"assets/ra_spr_flamer.webp",flamer_atk:"assets/ra_fat_flamer.webp",golem_idle:"assets/ra_spr_golem.webp",golem_atk:"assets/ra_fat_golem.webp",greed_idle:"assets/ra_spr_greed.webp",greed_atk:"assets/ra_fat_greed.webp",lordknight_idle:"assets/ra_spr_lordknight.webp",lordknight_atk:"assets/ra_fat_lordknight.webp",scarecrow_idle:"assets/ra_spr_scarecrow.webp",scarecrow_atk:"assets/ra_fat_scarecrow.webp",fort_idle:"assets/ra_spr_fort.webp",glass_idle:"assets/ra_spr_glass.webp",netter_idle:"assets/ra_spr_netter.webp?v=411",netter_atk:"assets/ra_atk_netter.webp?v=411",netter_walk:"assets/ra_walk_netter.webp?v=411",netter_atk2:"assets/ra_pose_netter_1.webp",netter_atk3:"assets/ra_pose_netter_2.webp",buzzer_idle:"assets/ra_spr_buzzer.webp?v=411",buzzer_walk:"assets/ra_walk_buzzer.webp?v=411",buzzer_atk:"assets/ra_atk_buzzer.webp",buzzer_atk2:"assets/ra_pose_buzzer_1.webp",buzzer_atk3:"assets/ra_pose_buzzer_2.webp",batqueen_idle:"assets/ra_spr_batqueen.webp?v=411",batqueen_atk:"assets/ra_atk_batqueen.webp?v=411",batqueen_walk:"assets/ra_walk_batqueen.webp?v=411",batqueen_atk2:"assets/ra_pose_batqueen_1.webp",batqueen_atk3:"assets/ra_pose_batqueen_2.webp",catapult_idle:"assets/ra_spr_catapult.webp?v=411",shade_idle:"assets/ra_spr_shade.webp?v=887",shade_atk:"assets/ra_frame_shade_atk.webp?v=887",thunderdrake_idle:"assets/ra_spr_thunderdrake.webp?v=894",thunderdrake_atk:"assets/ra_atk_thunderdrake.webp?v=894",wallward_idle:"assets/ra_spr_wallward.webp?v=894",wallward_atk:"assets/ra_atk_wallward.webp?v=894",duskseer_idle:"assets/ra_spr_duskseer.webp?v=894",duskseer_atk:"assets/ra_atk_duskseer.webp?v=894"}   /* v894: 신규 3종 포즈 */   /* v411: 신규 포즈 세트 — 자폭 벌레 atk는 폭발 fx 대체 */;   /* v304: 확장 유닛 포즈 */   /* v303: 이동 포즈 */   /* v302: 공격 3단 포즈(경년·타격·마무리) */   /* v302: 공격 시퀀스 포즈 */   /* v299: 보스 공격 프레임 */


'use strict';
(function(){function __ac(){for(const kk in ART_CORE){const im=SPR[kk];if(!im)continue;im.addEventListener('load',function(){try{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4){if(d[i]>10)n++;}im.__valid=n>40;}catch(e){}});im.src=ART_CORE[kk];}}if(document.readyState==='complete') try{__ac();}catch(e){} else window.addEventListener('load',__ac);})();const RIG_RATIO={"knight":{"kind":"humanoid","p1":1.143,"p2":0.798,"p3":0.845},"prince":{"kind":"mounted","p1":0.825,"p2":0.448,"p3":0.234},"valk":{"kind":"humanoid","p1":0.918,"p2":0.735,"p3":0.663},"skarmy":{"kind":"humanoid","p1":0.985,"p2":0.836,"p3":1.03},"archers":{"kind":"humanoid","p1":1.266,"p2":0.872,"p3":0.574},"musketeer":{"kind":"humanoid","p1":0.97,"p2":0.683,"p3":0.545},"sniper":{"kind":"humanoid","p1":0.697,"p2":0.934,"p3":0.697},"wizard":{"kind":"humanoid","p1":1.655,"p2":0.691,"p3":0.582},"cleric":{"kind":"humanoid","p1":1.436,"p2":0.864,"p3":0.418},"icem":{"kind":"humanoid","p1":1.336,"p2":0.727,"p3":0.491},"bomber":{"kind":"humanoid","p1":1.076,"p2":0.823,"p3":0.899},"giant":{"kind":"humanoid","p1":1.124,"p2":0.91,"p3":0.607},"boar":{"kind":"boar","p1":0.0,"p2":0.337,"p3":0.331},"minions":{"kind":"flyer","p1":0.879,"p2":0.0,"p3":0.766},"babyd":{"kind":"flyer","p1":0.559,"p2":0.0,"p3":0.793},"boss":{"kind":"humanoid","p1":1.16,"p2":0.681,"p3":0.326}};
/* v562: 신규 유닛 idle 프레임 — 스틱맨 폴백 해소 */
const ART_FRAMES_V578={knight:['assets/ra_frame_knight_atk0.webp','assets/ra_frame_knight_atk1.webp','assets/ra_frame_knight_atk2.webp','assets/ra_frame_knight_atk3.webp','assets/ra_frame_knight_atk4.webp','assets/ra_frame_knight_atk5.webp','assets/ra_frame_knight_atk6.webp'],prince:['assets/ra_frame_prince_atk0.webp','assets/ra_frame_prince_atk1.webp','assets/ra_frame_prince_atk2.webp','assets/ra_frame_prince_atk3.webp','assets/ra_frame_prince_atk4.webp','assets/ra_frame_prince_atk5.webp','assets/ra_frame_prince_atk6.webp'],valk:['assets/ra_frame_valk_atk0.webp','assets/ra_frame_valk_atk1.webp','assets/ra_frame_valk_atk2.webp','assets/ra_frame_valk_atk3.webp','assets/ra_frame_valk_atk4.webp','assets/ra_frame_valk_atk5.webp','assets/ra_frame_valk_atk6.webp'],skarmy:['assets/ra_frame_skarmy_atk0.webp','assets/ra_frame_skarmy_atk1.webp','assets/ra_frame_skarmy_atk2.webp','assets/ra_frame_skarmy_atk3.webp','assets/ra_frame_skarmy_atk4.webp','assets/ra_frame_skarmy_atk5.webp','assets/ra_frame_skarmy_atk6.webp'],lordknight:['assets/ra_frame_lordknight_atk0.webp','assets/ra_frame_lordknight_atk1.webp','assets/ra_frame_lordknight_atk2.webp','assets/ra_frame_lordknight_atk3.webp','assets/ra_frame_lordknight_atk4.webp','assets/ra_frame_lordknight_atk5.webp','assets/ra_frame_lordknight_atk6.webp'],boss:['assets/ra_frame_boss_atk0.webp','assets/ra_frame_boss_atk1.webp','assets/ra_frame_boss_atk2.webp','assets/ra_frame_boss_atk3.webp','assets/ra_frame_boss_atk4.webp','assets/ra_frame_boss_atk5.webp','assets/ra_frame_boss_atk6.webp']};   /* v578: 7단 공격 프레임(폴백: 기존 _atk 단일) */
ART_FRAMES_V578.archers=['assets/ra_frame_archers_atk0.webp','assets/ra_frame_archers_atk1.webp','assets/ra_frame_archers_atk2.webp','assets/ra_frame_archers_atk3.webp','assets/ra_frame_archers_atk4.webp','assets/ra_frame_archers_atk5.webp','assets/ra_frame_archers_atk6.webp'];
ART_FRAMES_V578.musketeer=['assets/ra_frame_musketeer_atk0.webp','assets/ra_frame_musketeer_atk1.webp','assets/ra_frame_musketeer_atk2.webp','assets/ra_frame_musketeer_atk3.webp','assets/ra_frame_musketeer_atk4.webp','assets/ra_frame_musketeer_atk5.webp','assets/ra_frame_musketeer_atk6.webp'];
ART_FRAMES_V578.sniper=['assets/ra_frame_sniper_atk0.webp','assets/ra_frame_sniper_atk1.webp','assets/ra_frame_sniper_atk2.webp','assets/ra_frame_sniper_atk3.webp','assets/ra_frame_sniper_atk4.webp','assets/ra_frame_sniper_atk5.webp','assets/ra_frame_sniper_atk6.webp'];
ART_FRAMES_V578.wizard=['assets/ra_frame_wizard_atk0.webp','assets/ra_frame_wizard_atk1.webp','assets/ra_frame_wizard_atk2.webp','assets/ra_frame_wizard_atk3.webp','assets/ra_frame_wizard_atk4.webp','assets/ra_frame_wizard_atk5.webp','assets/ra_frame_wizard_atk6.webp'];
ART_FRAMES_V578.giant=['assets/ra_frame_giant_atk0.webp','assets/ra_frame_giant_atk1.webp','assets/ra_frame_giant_atk2.webp','assets/ra_frame_giant_atk3.webp','assets/ra_frame_giant_atk4.webp','assets/ra_frame_giant_atk5.webp','assets/ra_frame_giant_atk6.webp'];
ART_FRAMES_V578.bomber=['assets/ra_frame_bomber_atk0.webp','assets/ra_frame_bomber_atk1.webp','assets/ra_frame_bomber_atk2.webp','assets/ra_frame_bomber_atk3.webp','assets/ra_frame_bomber_atk4.webp','assets/ra_frame_bomber_atk5.webp','assets/ra_frame_bomber_atk6.webp'];
ART_FRAMES_V578.cleric=['assets/ra_frame_cleric_atk0.webp','assets/ra_frame_cleric_atk1.webp','assets/ra_frame_cleric_atk2.webp','assets/ra_frame_cleric_atk3.webp','assets/ra_frame_cleric_atk4.webp','assets/ra_frame_cleric_atk5.webp','assets/ra_frame_cleric_atk6.webp'];
ART_FRAMES_V578.icem=['assets/ra_frame_icem_atk0.webp','assets/ra_frame_icem_atk1.webp','assets/ra_frame_icem_atk2.webp','assets/ra_frame_icem_atk3.webp','assets/ra_frame_icem_atk4.webp','assets/ra_frame_icem_atk5.webp','assets/ra_frame_icem_atk6.webp'];
ART_FRAMES_V578.boar=['assets/ra_frame_boar_atk0.webp','assets/ra_frame_boar_atk1.webp','assets/ra_frame_boar_atk2.webp','assets/ra_frame_boar_atk3.webp','assets/ra_frame_boar_atk4.webp','assets/ra_frame_boar_atk5.webp','assets/ra_frame_boar_atk6.webp'];
ART_FRAMES_V578.minions=['assets/ra_frame_minions_atk0.webp','assets/ra_frame_minions_atk1.webp','assets/ra_frame_minions_atk2.webp','assets/ra_frame_minions_atk3.webp','assets/ra_frame_minions_atk4.webp','assets/ra_frame_minions_atk5.webp','assets/ra_frame_minions_atk6.webp'];
ART_FRAMES_V578.babyd=['assets/ra_frame_babyd_atk0.webp','assets/ra_frame_babyd_atk1.webp','assets/ra_frame_babyd_atk2.webp','assets/ra_frame_babyd_atk3.webp','assets/ra_frame_babyd_atk4.webp','assets/ra_frame_babyd_atk5.webp','assets/ra_frame_babyd_atk6.webp'];
ART_FRAMES_V578.nseed=['assets/ra_frame_nseed_atk0.webp','assets/ra_frame_nseed_atk1.webp','assets/ra_frame_nseed_atk2.webp','assets/ra_frame_nseed_atk3.webp','assets/ra_frame_nseed_atk4.webp','assets/ra_frame_nseed_atk5.webp','assets/ra_frame_nseed_atk6.webp'];
ART_FRAMES_V578.mtamer=['assets/ra_frame_mtamer_atk0.webp','assets/ra_frame_mtamer_atk1.webp','assets/ra_frame_mtamer_atk2.webp','assets/ra_frame_mtamer_atk3.webp','assets/ra_frame_mtamer_atk4.webp','assets/ra_frame_mtamer_atk5.webp','assets/ra_frame_mtamer_atk6.webp'];
ART_FRAMES_V578.slassin=['assets/ra_frame_slassin_atk0.webp','assets/ra_frame_slassin_atk1.webp','assets/ra_frame_slassin_atk2.webp','assets/ra_frame_slassin_atk3.webp','assets/ra_frame_slassin_atk4.webp','assets/ra_frame_slassin_atk5.webp','assets/ra_frame_slassin_atk6.webp'];
ART_FRAMES_V578.golemm=['assets/ra_frame_golemm_atk0.webp','assets/ra_frame_golemm_atk1.webp','assets/ra_frame_golemm_atk2.webp','assets/ra_frame_golemm_atk3.webp','assets/ra_frame_golemm_atk4.webp','assets/ra_frame_golemm_atk5.webp','assets/ra_frame_golemm_atk6.webp'];
ART_FRAMES_V578.phoenix=['assets/ra_frame_phoenix_atk0.webp','assets/ra_frame_phoenix_atk1.webp','assets/ra_frame_phoenix_atk2.webp','assets/ra_frame_phoenix_atk3.webp','assets/ra_frame_phoenix_atk4.webp','assets/ra_frame_phoenix_atk5.webp','assets/ra_frame_phoenix_atk6.webp'];
ART_FRAMES_V578.scarecrow=['assets/ra_frame_scarecrow_atk0.webp','assets/ra_frame_scarecrow_atk1.webp','assets/ra_frame_scarecrow_atk2.webp','assets/ra_frame_scarecrow_atk3.webp','assets/ra_frame_scarecrow_atk4.webp','assets/ra_frame_scarecrow_atk5.webp','assets/ra_frame_scarecrow_atk6.webp'];
ART_FRAMES_V578.netter=['assets/ra_frame_netter_atk0.webp','assets/ra_frame_netter_atk1.webp','assets/ra_frame_netter_atk2.webp','assets/ra_frame_netter_atk3.webp','assets/ra_frame_netter_atk4.webp','assets/ra_frame_netter_atk5.webp','assets/ra_frame_netter_atk6.webp'];
ART_FRAMES_V578.buzzer=['assets/ra_frame_buzzer_atk0.webp','assets/ra_frame_buzzer_atk1.webp','assets/ra_frame_buzzer_atk2.webp','assets/ra_frame_buzzer_atk3.webp','assets/ra_frame_buzzer_atk4.webp','assets/ra_frame_buzzer_atk5.webp','assets/ra_frame_buzzer_atk6.webp'];
ART_FRAMES_V578.cannon=['assets/ra_frame_cannon_atk0.webp','assets/ra_frame_cannon_atk1.webp','assets/ra_frame_cannon_atk2.webp','assets/ra_frame_cannon_atk3.webp','assets/ra_frame_cannon_atk4.webp','assets/ra_frame_cannon_atk5.webp','assets/ra_frame_cannon_atk6.webp'];
ART_FRAMES_V578.batqueen=['assets/ra_frame_batqueen_atk0.webp','assets/ra_frame_batqueen_atk1.webp','assets/ra_frame_batqueen_atk2.webp','assets/ra_frame_batqueen_atk3.webp','assets/ra_frame_batqueen_atk4.webp','assets/ra_frame_batqueen_atk5.webp','assets/ra_frame_batqueen_atk6.webp'];
ART_FRAMES_V578.catapult=['assets/ra_frame_catapult_atk0.webp','assets/ra_frame_catapult_atk1.webp','assets/ra_frame_catapult_atk2.webp','assets/ra_frame_catapult_atk3.webp','assets/ra_frame_catapult_atk4.webp','assets/ra_frame_catapult_atk5.webp','assets/ra_frame_catapult_atk6.webp'];
ART_FRAMES_V578.flamer=['assets/ra_frame_flamer_atk0.webp','assets/ra_frame_flamer_atk1.webp','assets/ra_frame_flamer_atk2.webp','assets/ra_frame_flamer_atk3.webp','assets/ra_frame_flamer_atk4.webp','assets/ra_frame_flamer_atk5.webp','assets/ra_frame_flamer_atk6.webp'];
ART_FRAMES_V578.golem=['assets/ra_frame_golem_atk0.webp','assets/ra_frame_golem_atk1.webp','assets/ra_frame_golem_atk2.webp','assets/ra_frame_golem_atk3.webp','assets/ra_frame_golem_atk4.webp','assets/ra_frame_golem_atk5.webp','assets/ra_frame_golem_atk6.webp'];
window.ATK7={};   /* v583: 문자열 배열 → Image 인스턴스 배열 로더(전용 preload) */
for(const __a7k in ART_FRAMES_V578){ ATK7[__a7k]=ART_FRAMES_V578[__a7k].map(function(u){ const im=new Image(); im.src=u; return im; }); }
const ART_FRAMES_V562={campfire:"assets/ra_spr_campfire.webp",nseed:"assets/ra_spr_nseed.webp",mtamer:"assets/ra_spr_mtamer.webp",slassin:"assets/ra_spr_slassin.webp",golemm:"assets/ra_spr_golemm.webp",phoenix:"assets/ra_spr_phoenix.webp"};
for(const nk in ART_FRAMES_V562) ART_FRAMES[nk+'_idle']=ART_FRAMES_V562[nk];
for(const nk in ART_FRAMES_V562) if(nk!=='campfire') ART_FRAMES[nk+'_atk']="assets/ra_frame_"+nk+"_atk.webp";   /* v563: 공격 포즈 프레임 */const RIG_R=k=>(RIG_RATIO[k]||{p1:0.5,p2:0.5});const WEMBED={knight:1,prince:1,valk:1,skarmy:1,archers:1,musketeer:1,sniper:1,wizard:1,cleric:1,icem:1,bomber:1,boss:1};const FRAMES={};if(typeof ART_FRAMES!=='undefined'){for(const kk in ART_FRAMES){const im=new Image();im.src=ART_FRAMES[kk];FRAMES[kk]=im;im.onload=function(){try{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let a=0;for(let i=3;i<d.length;i+=4)a+=d[i];im.__valid=a>0;}catch(e){im.__valid=false;}};}}
function raTint(im,team,full){ try{   /* v177: 팀 컬러 전면 — 청(222°)/레드(354°) 휴 remap, 무채색 보존, 옷 없는 유닛(몬스터)은 피부 포함 전면 */
  if(!im||!im.naturalWidth) return im;
  if(team!=='red') return im;   /* v180: 아군 원복 — 도감·카드 색 그대로(사용자 지시), 적군만 틴트 */
  const ck=(team==='red')?'__tR':'__tB'; if(im[ck]) return im[ck];
  const isFull=(full&&(('giant','skarmy','boar','bomber','boss','minions','babyd').indexOf(full)>=0))||full===1;
  const w=im.naturalWidth,h=im.naturalHeight,c=document.createElement('canvas'); c.width=w;c.height=h;
  const g=c.getContext('2d'); g.drawImage(im,0,0); const d=g.getImageData(0,0,w,h),p=d.data;
  const TH=(team==='red')?354:222;
  for(let i2=0;i2<p.length;i2+=4){ if(p[i2+3]<8) continue;
    const r=p[i2]/255,gg=p[i2+1]/255,b=p[i2+2]/255,mx=Math.max(r,gg,b),mn=Math.min(r,gg,b);
    if(mx===mn) continue; const df=mx-mn,l=(mx+mn)/2,s=l>0.5?df/(2-mx-mn):df/(mx+mn);
    if(s<0.16) continue;   /* 은갑·뼈·흰 로브 등 무채색 보존 */
    let hh=0; if(mx===r)hh=60*(((gg-b)/df)%6); else if(mx===gg)hh=60*((b-r)/df+2); else hh=60*((r-gg)/df+4);
    if(hh<0)hh+=360;
    if(!isFull&&hh>=8&&hh<52&&s<0.62&&l>0.3&&l<0.85) continue;   /* 옷 있는 유닛: 피부톤 보존 */
    const s2=Math.min(0.78,Math.max(0.42,s*0.92)),c2=(1-Math.abs(2*l-1))*s2,x=c2*(1-Math.abs((TH/60)%2-1)),m2=l-c2/2;
    let r2=0,g2=0,b2=0; const hb=TH/60;
    if(hb<1){r2=c2;g2=x;} else if(hb<2){r2=x;g2=c2;} else if(hb<3){g2=c2;b2=x;} else if(hb<4){g2=x;b2=c2;} else if(hb<5){r2=x;b2=c2;} else {r2=c2;b2=x;}
    p[i2]=Math.round((r2+m2)*255); p[i2+1]=Math.round((g2+m2)*255); p[i2+2]=Math.round((b2+m2)*255);
  }
  g.putImageData(d,0,0); im[ck]=c; return c;
}catch(e){ return im; } }
window.__rFix=function(){
try{ var ag=document.getElementById('btn-again'), hm=document.getElementById('btn-home'); if(ag&&hm&&ag.parentElement&&ag.parentElement.id!=='r-actions'){ var row=document.createElement('div'); row.id='r-actions'; row.style.cssText='display:flex;gap:10px;margin-top:14px;align-items:stretch'; ag.parentNode.insertBefore(row,ag); row.appendChild(ag); row.appendChild(hm); ag.style.flex='1.4'; hm.style.flex='1'; ag.style.width='auto'; hm.style.width='auto'; } }catch(__e){}
 try{   /* v177: 엔딩 개편 — 배지·스냅샷·버튼 2열·스태거 */
  var ov=document.getElementById('overlay-result'); if(!ov) return;
  var st=document.createElement('style'); st.id='rf-style';
  st.textContent='#overlay-result.hidden{display:none!important}'
   +'#overlay-result>div, #overlay-result .r-box {'
   +'width:min(370px,94vw)!important;max-width:370px!important;max-height:calc(100dvh - 20px)!important;'
   +'overflow:hidden!important;margin:auto!important;position:relative!important;inset:auto!important;transform:none!important;'
   +'padding:16px 18px!important;box-sizing:border-box!important}'
   +'.rbadge{display:inline-block;padding:6px 20px;border-radius:999px;font:900 24px var(--fd);letter-spacing:.02em;margin:4px 0 2px}'
   +'#overlay-result:not(.lose) .rbadge{background:linear-gradient(180deg,#ffe08a,#f7c531);color:#5a4a08;box-shadow:0 4px 18px rgba(247,197,49,.35)}'
   +'#overlay-result.lose .rbadge{background:linear-gradient(180deg,#3a465e,#263248);color:#ff9d9d;border:1px solid #ff8f8f66}'
   +'.rsnap{display:grid!important;grid-template-columns:repeat(3,1fr)!important;gap:6px!important;width:100%!important;margin:4px 0!important}'
   +'.rsnap>div{padding:6px 4px!important;border-radius:10px!important;text-align:center!important;min-width:0!important;background:#0d1b2e;border:1px solid #ffffff22}'
   +'.rsnap b{display:block!important;font:900 16px var(--fd)!important;color:#f7c531!important;white-space:nowrap!important}'
   +'.rsnap span{display:block!important;font:600 11px var(--fd)!important;color:#9fb2cc!important;white-space:nowrap!important}'
   +'.r-tabs{display:grid!important;grid-template-columns:1fr 1fr!important;gap:6px!important;width:100%!important;margin:6px 0!important}'
   +'.rtab{width:100%!important;height:32px!important;font-size:12px!important;white-space:nowrap!important}'
   +'#rpane-score{width:100%!important;display:flex!important;flex-direction:column!important;gap:3px!important}'
   +'.rrow{width:100%!important;height:24px!important;padding:2px 8px!important;font-size:11.5px!important;display:flex!important;justify-content:space-between!important;align-items:center!important}'
   +'.rrow span,.rrow b{white-space:nowrap!important}'
   +'#r-actions,.rbrow{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important;width:100%!important;margin-top:6px!important}'
   +'#btn-again,#btn-home,#btn-main{width:100%!important;height:42px!important;margin:0!important;padding:0 8px!important;font-size:14px!important;font-weight:800!important;border-radius:10px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;white-space:nowrap!important}'
   +'#btn-main{background:transparent!important;border:2px solid #ffffff44!important;color:#cfe0ff!important}'
   +'#overlay-result [id^=rt-]{font-variant-numeric:tabular-nums}'
   +'@keyframes rfIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}'
   +'#overlay-result>div>*{animation:rfIn .34s ease both}'
   +'#overlay-result>div>*:nth-child(2){animation-delay:.06s}#overlay-result>div>*:nth-child(3){animation-delay:.12s}#overlay-result>div>*:nth-child(4){animation-delay:.18s}#overlay-result>div>*:nth-child(5){animation-delay:.24s}';
  document.head.appendChild(st);
  var panel=ov.querySelector('div');
  var tit=document.getElementById('r-title');
  if(tit&&!document.getElementById('rf-badge')){ var bd=document.createElement('div'); bd.id='rf-badge'; bd.className='rbadge'; bd.textContent=tit.textContent;
    tit.style.display='none'; tit.parentNode.insertBefore(bd,tit); }
  var bd=document.getElementById('rf-badge'); if(bd) bd.textContent=(S.winner==='blue')?'승리!':(S.winner==='red')?'패배':'무승부';
  if(panel&&!document.getElementById('rf-snap')){ var sn=document.createElement('div'); sn.id='rf-snap'; sn.className='rsnap';
    var cr=(S.crowns&&S.crowns.blue)||0,crR=(S.crowns&&S.crowns.red)||0;
    var tp=document.getElementById('rt-trophy'),sm=document.getElementById('rt-sum');
    sn.innerHTML='<div><b>'+cr+' : '+crR+'</b><span>왕관</span></div><div><b>'+(sm?sm.textContent:'0')+'</b><span>총점</span></div><div><b>'+(tp?tp.textContent:'+0')+'</b><span>트로피</span></div>';
    var sub=document.getElementById('r-sub'); (sub||bd).parentNode.insertBefore(sn,(sub||bd).nextSibling); if(sub) sub.style.display='none'; }
  var ba=document.getElementById('btn-again'),bm=document.getElementById('btn-main');
  if(ba&&bm&&!ba.parentNode.classList.contains('rbrow')){ var row=document.createElement('div'); row.className='rbrow';
    ba.parentNode.insertBefore(row,ba); row.appendChild(ba); row.appendChild(bm); }
  var bd2=document.getElementById('rf-badge'); if(bd2&&bd2.parentNode) bd2.parentNode.classList.toggle('lose',S.winner!=='blue');
}catch(e){} };
const PARTS={};let __pvN=0;for(const kk in ART_PARTS){const im=new Image();im.src=ART_PARTS[kk];im.onload=function(){try{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4){if(d[i]>10)n++;}im.__valid=n>40;if(im.__valid)__pvN++;}catch(e){im.__valid=false;}};PARTS[kk]=im;}const PSPR={};for(const kk in ART_PROJ){const im=new Image();im.src=ART_PROJ[kk];PSPR[kk]=im;}
PSPR.kingshot=PSPR.cannon;
const LAVA_IM=new Image();LAVA_IM.src='assets/img_182.webp';
const ICE_IM=new Image();
ICE_IM.src='assets/img_183.webp';
BRIDGE_IM.src='assets/img_184.webp';
const RIVER_IM={classic:new Image(),lava:new Image(),ice:new Image()};RIVER_IM.classic.src='assets/img_185.webp';RIVER_IM.lava.src='assets/img_186.webp';RIVER_IM.ice.src='assets/img_187.webp';

const ART_ATK={valk:"assets/img_188.webp",boar:"assets/img_189.webp",bomber:"assets/img_190.webp",knight:"assets/img_191.webp",archers:"assets/img_192.webp",giant:"assets/img_193.webp",minions:"assets/img_194.webp",musketeer:"assets/img_195.webp",wizard:"assets/img_196.webp",skarmy:"assets/img_197.webp",prince:"assets/img_198.webp",sniper:"assets/img_199.webp",cannon:"assets/img_200.webp"};


'use strict';
const ART_DIE={knight:"assets/img_201.webp",archers:"assets/img_202.webp",giant:"assets/img_203.webp",minions:"assets/img_204.webp",musketeer:"assets/img_205.webp",wizard:"assets/img_206.webp",skarmy:"assets/img_207.webp",prince:"assets/img_208.webp",sniper:"assets/img_209.webp",cannon:"assets/img_210.webp"};const ASPR={},DIESPR={};for(const kk in ART_ATK){const im=new Image();im.src=ART_ATK[kk];ASPR[kk]=im;}for(const kk in ART_DIE){const im=new Image();im.src=ART_DIE[kk];DIESPR[kk]=im;}

/* ---------- 전역 상태 ---------- */
const DECO={ // 테마별 아레나 데코 배치(용암 분출구·얼음 결정) — 다리·타워·강 회피
  lava:[{x:1.9,y:12.6,s:1.10,rot:0.25,f:0},{x:16.1,y:19.3,s:0.95,rot:-0.7,f:1},{x:11.8,y:25.6,s:0.80,rot:1.4,f:0},{x:6.4,y:6.6,s:0.85,rot:2.2,f:1}],
  ice:[{x:1.9,y:12.6,s:1.05,rot:-0.4,f:1},{x:16.1,y:19.3,s:0.90,rot:0.6,f:0},{x:11.8,y:25.6,s:0.85,rot:2.0,f:1},{x:6.4,y:6.6,s:0.80,rot:0.9,f:0}]};
const DECOC=[{x:1.9,y:12.6,k:'t1',s:1.05,rot:0.06,f:0},{x:16.1,y:19.3,k:'t1',s:1.00,rot:-0.05,f:1},
  {x:1.2,y:19.6,k:'t2',s:0.95,rot:0.04,f:0},{x:16.8,y:12.7,k:'t2',s:0.90,rot:-0.03,f:1},
  {x:11.8,y:25.6,k:'rk',s:0.62,rot:0.15,f:0},{x:6.4,y:6.6,k:'rk',s:0.58,rot:-0.20,f:1},
  {x:8.9,y:14.5,k:'bs',s:0.50,rot:0,f:0},{x:5.2,y:14.3,k:'bs',s:0.45,rot:0,f:1},{x:12.8,y:17.7,k:'bs',s:0.45,rot:0,f:0}];
const S={scene:'title', over:false, shown:false, winner:null, t:300, overtime:false, double:false,
         crowns:{blue:0,red:0}, kills:{blue:0,red:0}, endTimer:0, slow:0, muted:(function(){ try{ return localStorage.getItem('ra_muted')==='1'; }catch(e){ return false; } })(), shake:0, theme:(function(){ try{ var t=localStorage.getItem('ra_theme_v1'); return (t&&window.THEMES&&THEMES[t])?t:'classic'; }catch(e){ return 'classic'; } })(), pre:0};   /* v222: 테마 선택 기억 */
const ELX_MAX=15;   /* v676: A안 — 상한 15(회복률 2.8 유지, 경기 총량 107 불변) */
const HAND_N=4;      /* v676: 손패 4→5 */
/* v678: 유물 다중 착용(승수에 따라 1~2칸) + 8종 헬퍼 — 모든 적용 지점은 이 함수만 참조 */
function __rlList(){ try{ return String(localStorage.getItem('ra_relic_v1')||'').split(',').filter(Boolean); }catch(e){ return []; } }
function __rlHas(id){ try{ if(typeof S!=='undefined'&&S&&S.relicList&&S.relicList.length) return S.relicList.indexOf(id)>=0; return __rlList().indexOf(id)>=0; }catch(e){ return false; } }
function __rlSlots(){ try{ var w=Math.max(0,parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0); return w>=6?2:1; }catch(e){ return 1; } }

const OVC_MIN=12;    /* v677: 과충전 — 엘릭서 12 이상이면 배치 코스트 -1(최소 2코 카드부터) */
function __effCost(side,key){ try{ var c=CARDS[key]; if(!c) return 0; var e=side&&typeof side.elixir==='number'?side.elixir:0; return (e>=OVC_MIN-1e-9&&c.cost>=2)?c.cost-1:c.cost; }catch(e){ return 0; } }      /* v676: 손패 4→5 */   /* v326: 엘릭서 맥스 상수화 — 확장 시 이 값 1곳만 변경(게이지·AI·만원 UX 전파) */
const P={elixir:5, hand:[], queue:[], sel:null};        // 플레이어(파랑)
const A={elixir:5, hand:[], queue:[], timer:2.0};       // AI(빨강)
let units=[], towers=[], projs=[], fx=[], floats=[], parts=[];
const AUTO=false; // 테스트용 자동 시작 플래그 (?auto=1로도 활성화)

/* ---------- 사운드 (WebAudio 합성 — v376 전면 재구축: game-audio-synth-system 아키텍처, 제스처 지연 생성+복수 복구 경로) ---------- */
const RA_AUDIO=(function(){
  let ctx=null, master=null;
  function build(){ try{
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    master=ctx.createGain(); master.gain.value=1.0;
    const comp=ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-20,ctx.currentTime); comp.knee.setValueAtTime(40,ctx.currentTime);
    comp.ratio.setValueAtTime(12,ctx.currentTime); comp.attack.setValueAtTime(0,ctx.currentTime); comp.release.setValueAtTime(0.25,ctx.currentTime);
    master.connect(comp); comp.connect(ctx.destination);
  }catch(e){ ctx=null; } }
  function unlock(){ try{ if(!ctx) build(); if(ctx&&ctx.state==='suspended'){ const __pr=ctx.resume(); if(__pr&&__pr.catch) __pr.catch(()=>{}); } }catch(e){} }
  window.addEventListener('pointerdown',unlock,true);
  window.addEventListener('pointerup',unlock,true);
  window.addEventListener('touchstart',unlock,true);
  window.addEventListener('touchend',unlock,true);
  document.addEventListener('visibilitychange',function(){ try{ if(!document.hidden&&ctx&&ctx.state==='suspended') ctx.resume(); }catch(e){} });
  return { unlock:unlock, getCtx:function(){return ctx;}, getMaster:function(){return master;}, state:function(){ return ctx?ctx.state:'null'; } };
})();
window.__RA_AUDIO=RA_AUDIO;
function ensureAudio(){ RA_AUDIO.unlock(); }
function tone(f,d,type,v,slide){ try{ const C=RA_AUDIO.getCtx(); if(!C||S.muted) return; if(C.state==='suspended') RA_AUDIO.unlock(); const o=C.createOscillator(), g=C.createGain(); o.type=type||'sine'; o.frequency.setValueAtTime(f,C.currentTime); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(20,f+slide),C.currentTime+d); g.gain.setValueAtTime(v,C.currentTime); g.gain.exponentialRampToValueAtTime(0.001,C.currentTime+d); o.connect(g); g.connect(RA_AUDIO.getMaster()); o.start(); o.stop(C.currentTime+d); }catch(e){} }
function noiseBurst(d,v){ try{ const C=RA_AUDIO.getCtx(); if(!C||S.muted) return; if(C.state==='suspended') RA_AUDIO.unlock(); const n=C.sampleRate*d, buf=C.createBuffer(1,n,C.sampleRate), ch=buf.getChannelData(0); for(let i=0;i<n;i++) ch[i]=(Math.random()*2-1)*(1-i/n); const src=C.createBufferSource(); src.buffer=buf; const g=C.createGain(); g.gain.value=v; src.connect(g); g.connect(RA_AUDIO.getMaster()); src.start(); }catch(e){} }
function sfxBP(d,v,f0,f1){ try{ const C=RA_AUDIO.getCtx(); if(!C||S.muted) return; if(C.state==='suspended') RA_AUDIO.unlock(); const n=C.sampleRate*d, buf=C.createBuffer(1,n,C.sampleRate), ch=buf.getChannelData(0); for(let i=0;i<n;i++) ch[i]=(Math.random()*2-1)*(1-i/n); const src=C.createBufferSource(); src.buffer=buf; const bp=C.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=1.1; bp.frequency.setValueAtTime(f0,C.currentTime); bp.frequency.linearRampToValueAtTime(f1,C.currentTime+d); const g=C.createGain(); g.gain.value=v; src.connect(bp); bp.connect(g); g.connect(RA_AUDIO.getMaster()); src.start(); }catch(e){} }
function sfx(k){
  try{ const __n=performance.now(); if(!window.__sfxT) window.__sfxT={}; if(__n-(window.__sfxT[k]||0)<25) return; window.__sfxT[k]=__n; }catch(e){}   /* v194: 25ms 전역 스로틀 */
  try{ if(!sfx._t) sfx._t={}; const __n2=performance.now(); if((k==='hit'||k==='shoot'||k==='thud'||k==='spark'||k==='bow'||k==='musket'||k==='clank'||k==='heavy'||k==='tick'||k==='impact'||k==='thudL'||k==='xbow'||k==='cannon')&&__n2-(sfx._t[k]||0)<30) return; sfx._t[k]=__n2; }catch(e){}   /* v163+ */
  if(k==='deploy'){ tone(500,.12,'triangle',.10,140); }
  else if(k==='shoot'){ tone(900,.06,'square',.03); }
  else if(k==='hit'){ const __d=1+(Math.random()*.16-.08); tone(210*__d,.05,'square',.05); }
  else if(k==='cast'){ tone(300,.3,'sawtooth',.06,260); }
  else if(k==='zap'){ tone(1500,.14,'square',.06,-1250); tone(2230,.12,'square',.045,-1900); noiseBurst(.07,.05); }
  else if(k==='boom'){ noiseBurst(.4,.18); tone(70,.45,'sine',.22,-40); tone(45,.5,'sine',.14,-15); }
  else if(k==='crown'){ tone(1100,.05,'square',.07,-200); [262,330,392,523].forEach((f,i)=>setTimeout(()=>tone(f,.22,'triangle',.10),90+i*120)); }
  else if(k==='win'){ [523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.24,'triangle',.13),i*170)); }
  else if(k==='lose'){ [392,311,262].forEach((f,i)=>setTimeout(()=>tone(f,.3,'sawtooth',.07),i*210)); }
  else if(k==='bow'){ tone(420,.06,'triangle',.045,-140); noiseBurst(.04,.015); }
  else if(k==='musket'){ noiseBurst(.08,.09); tone(170,.07,'square',.05,-70); }
  else if(k==='firel'){ noiseBurst(.16,.045); tone(210,.18,'sawtooth',.035,110); }
  else if(k==='toss'){ tone(300,.12,'sine',.04,180); }
  else if(k==='icel'){ tone(1200,.08,'triangle',.04,380); }
  else if(k==='cannon'){ noiseBurst(.14,.13); tone(110,.2,'sine',.15,-50); }
  else if(k==='thud'){ const __d=1+(Math.random()*.16-.08); tone(180*__d,.05,'square',.05,-60); }
  else if(k==='spark'){ tone(1400,.05,'sawtooth',.03,-900); }
  else if(k==='icehit'){ [1800,2400,3200].forEach((f,i)=>tone(f,.07,'sine',.03-i*0.006,120)); noiseBurst(.05,.04); }
  else if(k==='fwhit'){ sfxBP(.2,.05,300,1400); tone(120,.16,'sine',.07,-30); }
  else if(k==='boomL'){ noiseBurst(.26,.16); tone(95,.26,'sine',.14,-40); }
  else if(k==='clank'){ const __d=1+(Math.random()*.16-.08); sfxBP(.09,.08,2200*__d,700*__d); tone(1318*__d,.06,'square',.055,-400); noiseBurst(.05,.045); }
  else if(k==='heavy'){ const __d=1+(Math.random()*.16-.08); tone(110*__d,.09,'sine',.13,-30); noiseBurst(.05,.055); }
  else if(k==='tick'){ const __d=1+(Math.random()*.2-.1); tone(1900*__d,.03,'square',.05,-500); }
  else if(k==='impact'){ const __d=1+(Math.random()*.16-.08); tone(1500*__d,.045,'square',.07,-700); noiseBurst(.035,.05); }
  else if(k==='thudL'){ const __d=1+(Math.random()*.16-.08); tone(150*__d,.07,'square',.075,-40); noiseBurst(.04,.05); }
  else if(k==='xbow'){ const __d=1+(Math.random()*.16-.08); tone(700*__d,.05,'square',.055,-300); noiseBurst(.03,.035); }
}
/* ---------- v379: 타격음 신시사이저 (playHit — 속성별 절차 합성, 외부 파일 0) ---------- */
function __raNoise(C,d,pink){ const n=Math.max(1,Math.floor(C.sampleRate*d)), buf=C.createBuffer(1,n,C.sampleRate), ch=buf.getChannelData(0); let b0=0; for(let i=0;i<n;i++){ const w=Math.random()*2-1; if(pink){ b0=b0*0.94+w*0.06; ch[i]=b0*2.2; } else ch[i]=w; } return buf; }
function playHit(type,isCritical){
  try{
    type=type||'physical';
    if(!window.__raHitT) window.__raHitT={}; const __n=performance.now();
    if(__n-(window.__raHitT[type]||0)<25) return;   /* v379: 타격음 25ms 타입별 스로틀(버퍼 오버플로우 방지) */
    window.__raHitT[type]=__n;
    const C=RA_AUDIO.getCtx(); if(!C||S.muted) return; if(C.state==='suspended') RA_AUDIO.unlock();
    const M=RA_AUDIO.getMaster(); const t=C.currentTime;
    const ng=(d,pink)=>{ const src=C.createBufferSource(); src.buffer=__raNoise(C,d,pink); return src; };
    const g=(v,d)=>{ const x=C.createGain(); x.gain.setValueAtTime(v,t); x.gain.exponentialRampToValueAtTime(0.001,t+(d||0.14)); x.connect(M); return x; };
    if(type==='swing'){   /* v517: 근접 휘두름 후시 — 상승→하강 밴드패스 스윕 */
      const nz=ng(0.13), bp=C.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=2.2; bp.frequency.setValueAtTime(700,t); bp.frequency.linearRampToValueAtTime(2300,t+0.05); bp.frequency.exponentialRampToValueAtTime(300,t+0.12);
      const g1=g(0.07,0.13); nz.connect(bp); bp.connect(g1); nz.start();
    } else if(type==='bow'){   /* v517: 활 시현 — 트윙 플럭+에어 클릭 */
      const o=C.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(330*(1+(Math.random()*.1-.05)),t); o.frequency.exponentialRampToValueAtTime(80,t+0.09);
      const g1=g(0.06,0.1); o.connect(g1); o.start(); o.stop(t+0.1);
      const nz=ng(0.03), hp=C.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=3000;
      const g2=g(0.03,0.04); nz.connect(hp); hp.connect(g2); nz.start();
    } else if(type==='magic'){   /* v517: 주문 시전 — 시내 신스 스윕+소프트 샤머 */
      const o=C.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(880,t); o.frequency.linearRampToValueAtTime(2100,t+0.14);
      const g1=g(0.05,0.18); o.connect(g1); o.start(); o.stop(t+0.18);
      const nz=ng(0.14,true), hp=C.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=4500;
      const g2=g(0.02,0.16); nz.connect(hp); hp.connect(g2); nz.start();
    } else     if(type==='physical'){   /* 밴드패스 노이즈 팝+피치 드롭 트랜지언트 — 날카로운 관통음 */
      const d1=Math.random()*.16-.08;
      const nz=ng(0.07), bp=C.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=1.4; bp.frequency.setValueAtTime(2400*(1+d1),t); bp.frequency.exponentialRampToValueAtTime(600,t+0.07);
      const g1=g(0.10); nz.connect(bp); bp.connect(g1); nz.start();
      const o=C.createOscillator(); o.type='triangle'; o.frequency.setValueAtTime(950*(1+d1),t); o.frequency.exponentialRampToValueAtTime(160,t+0.06);
      const g2=g(0.075); o.connect(g2); o.start(); o.stop(t+0.07);
    } else if(type==='flame'){   /* 노이즈+로우패스 스위프 — 불꽃 소각·파열음 */
      const nz=ng(0.28), lp=C.createBiquadFilter(); lp.type='lowpass'; lp.frequency.setValueAtTime(2600,t); lp.frequency.exponentialRampToValueAtTime(180,t+0.26); lp.Q.value=0.8;
      const g1=g(0.085); nz.connect(lp); lp.connect(g1); nz.start();
      const o=C.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(190,t); o.frequency.exponentialRampToValueAtTime(70,t+0.24);
      const g2=g(0.05,0.26); o.connect(g2); o.start(); o.stop(t+0.26);
    } else if(type==='frost'){   /* 고주파 사인 클러스터+파쇄 노이즈 — 크리스탈 파쇄음 */
      [2093,2637,3136].forEach((f,i)=>{ const o=C.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(f*(1+(Math.random()*.04-.02)),t); const gg=g(0.045-i*0.008); o.connect(gg); o.start(t+i*0.012); o.stop(t+0.14); });
      const nz=ng(0.06), hp=C.createBiquadFilter(); hp.type='highpass'; hp.frequency.setValueAtTime(3800,t);
      const g1=g(0.055); nz.connect(hp); hp.connect(g1); nz.start();
    } else if(type==='lightning'){   /* 사각파 FM 변조+급 디케이 — 전기 아크 방전음 */
      const car=C.createOscillator(); car.type='square'; car.frequency.setValueAtTime(1600,t);
      const mod=C.createOscillator(); mod.type='sine'; mod.frequency.setValueAtTime(140,t);
      const mg=C.createGain(); mg.gain.setValueAtTime(900,t); mg.gain.exponentialRampToValueAtTime(60,t+0.12);
      mod.connect(mg); mg.connect(car.frequency);
      const g1=g(0.06); car.connect(g1); car.start(); mod.start(); car.stop(t+0.14); mod.stop(t+0.14);
      const nz=ng(0.05); const g2=g(0.045); nz.connect(g2); nz.start();
    } else if(type==='cannon'){   /* 서브베이스 럼블 드롭+핑크 노이즈 — 대지 분쇄 폭발음 */
      const o=C.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(78,t); o.frequency.exponentialRampToValueAtTime(38,t+0.34);
      const g1=g(0.20,0.36); o.connect(g1); o.start(); o.stop(t+0.36);
      const nz=ng(0.22,true); const lp=C.createBiquadFilter(); lp.type='lowpass'; lp.frequency.setValueAtTime(500,t); lp.frequency.exponentialRampToValueAtTime(120,t+0.2);
      const g2=g(0.12); nz.connect(lp); lp.connect(g2); nz.start();
    } else if(type==='boss'){   /* 서브 럼블+글로켄 옥타브 반짝임+앰비언트 공명 */
      const o=C.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(72,t); o.frequency.exponentialRampToValueAtTime(34,t+0.42);
      const g1=g(0.22,0.45); o.connect(g1); o.start(); o.stop(t+0.45);
      [1046,2093,4186].forEach((f,i)=>{ const o2=C.createOscillator(); o2.type='sine'; o2.frequency.setValueAtTime(f,t+i*0.055); const gg=g(0.075-i*0.018); o2.connect(gg); o2.start(t+i*0.055); o2.stop(t+i*0.055+0.3); });
      const amb=C.createOscillator(); amb.type='sawtooth'; amb.frequency.setValueAtTime(55,t);
      const af=C.createBiquadFilter(); af.type='lowpass'; af.frequency.setValueAtTime(240,t);
      const g3=g(0.06,0.4); amb.connect(af); af.connect(g3); amb.start(); amb.stop(t+0.4);
    } else { playHit('physical',isCritical); return; }
    if(isCritical){   /* 크리티컬 레이어: 서브 펑치+금속 핑 */
      const o=C.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(95,t); o.frequency.exponentialRampToValueAtTime(40,t+0.16);
      const g1=g(0.16); o.connect(g1); o.start(); o.stop(t+0.18);
      const p=C.createOscillator(); p.type='sine'; p.frequency.setValueAtTime(2093,t); const g2=g(0.06); p.connect(g2); p.start(t+0.02); p.stop(t+0.2);
    }
  }catch(e){}
}
let bgmTimer=null;
function bgmStart(){ }   /* v379: BGM 제거(사용자 지시) — 호출부 호환 no-op */
function bgmStop(){ if(typeof window!=='undefined') window.__RA_BGM=false; }   /* v379 */
/* ---------- 배너/토스트 ---------- */
let bannerTO=null, toastTO=null;
function banner(txt,ms){
  const b=$('#banner'); b.textContent=txt; b.classList.remove('show'); void b.offsetWidth;
  b.classList.add('show'); if(typeof __raPlaceBattleBanner==='function')__raPlaceBattleBanner(); clearTimeout(bannerTO); bannerTO=setTimeout(()=>b.classList.remove('show'), ms||1700);
}
function toast(txt,ms){
  const t=$('#toast'); t.textContent=txt; t.classList.add('show');
  clearTimeout(toastTO); toastTO=setTimeout(()=>t.classList.remove('show'), ms||1700);
}

/* ---------- 덱 사이클 ---------- */
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; [a[i],a[j]]=[a[j],a[i]]; } return a; }
const DECK_SLOTS=['ra_deck_slot1','ra_deck_slot2'];   /* v794: 슬롯 2개 원복 */
const DECK_DEFAULTS=[['knight','archers','giant','minions','musketeer','fireball','skarmy','cannon'],
                     ['prince','wizard','sniper','valk','boar','bomber','babyd','cleric']];
function loadDeckSlot(n){ try{ if(typeof localStorage==='undefined') return null;
  if(window.__RA_DECK_OWNER) return window.__raDeckLoad(n);   /* v720: g19 단일 소유 */
  const s=JSON.parse(localStorage.getItem(DECK_SLOTS[n])||'null');
  if(!Array.isArray(s)) return DECK_DEFAULTS[n];
  const ok=s.filter(k=>CARDS[k]);
  ok=ok.filter(function(k){ return k!=='fort'; });   /* v706: 최전방 요새 카드 삭제 — 저장된 덱에서도 제거 */
  if(ok.length<8){ DECK_DEFAULTS[n].forEach(function(k){ if(ok.length<8&&ok.indexOf(k)<0) ok.push(k); }); }
  return (ok.length>=8)?ok.slice(0,8):DECK_DEFAULTS[n];   /* v794: 8장 기준(구버전 9~10장은 절단) */ }catch(e){ return DECK_DEFAULTS[n]; } }
function activeSlot(){ try{ if(typeof localStorage==='undefined') return 0;
  return parseInt(localStorage.getItem('ra_deck_active')||'0',10)===1?1:0; }catch(e){ return 0; } }
function getActiveDeck(){ if(typeof localStorage==='undefined') return null; return loadDeckSlot(activeSlot()); }
function initDeck(p,rd){ if(!rd){ const q=shuffle([...(getActiveDeck()||DECK)]); p.hand=q.slice(0,HAND_N); p.queue=q.slice(HAND_N); return; }
  var __df=0; try{ __df=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0; }catch(e){}
  var __bias=1+0.35*__df, __pool=DECK.slice(), __q=[];
  while(__q.length<8&&__pool.length){   /* v794: 전투 랜덤 덱도 8장 */ var __bi=0,__bsc=-1; for(var __i=0;__i<__pool.length;__i++){ var __sc=Math.random()+CARDS[__pool[__i]].cost*0.09*__bias; if(__sc>__bsc){__bsc=__sc;__bi=__i;} } __q.push(__pool.splice(__bi,1)[0]); }
  p.hand=__q.slice(0,HAND_N); p.queue=__q.slice(HAND_N); }   /* v192 랜덤 → v218: 난이도 고코스트 가중치 */
/* v72: 덱 편성 오버레이 — 덱 슬롯 2개 + 카드 교체 */
function openDeckEditor(){
  if(document.getElementById('deck-edit')) return;
  let slot=activeSlot(); let deck=(loadDeckSlot(slot)||DECK.slice(0,8)).slice();   /* v414: 슬롯 빈 기본 10장 */
  const ov=document.createElement('div'); ov.id='deck-edit';
  ov.style.cssText='position:fixed;inset:0;z-index:80;background:rgba(5,8,18,.94);display:flex;flex-direction:column;align-items:center;padding:12px 12px 46px;overflow-y:auto;';
  const style=document.createElement('style');
  style.textContent='.dk{background:#101a30;border:2px solid #2a3f6e;border-radius:12px;padding:6px;margin:3px;cursor:pointer;min-width:64px;text-align:center;font-family:Jua,sans-serif}'+
   '.dk.on{border-color:#f7c531;box-shadow:0 0 10px rgba(247,197,49,.5)}'+
   '.dk .dke{font-size:26px;line-height:1.1}.dk .dkn{font-size:11px;color:#dfe8ff}.dk .dkc{font-size:10px;color:#c77dff}.dkw .dk{min-width:0}html body button#dk-save,html body button.dk-act{background:url(assets/ra_btn_gold.webp)!important;background-size:100% 100%!important;color:#3a2400!important;border:1px solid #c89b3c!important;box-shadow:inset 0 0 8px rgba(255,215,120,.4),0 0 10px rgba(247,197,49,.35);font-family:Jua,sans-serif}html body button#btn-deck-random,html body button#dk-close,html body button.dk-sub{background:url(assets/ra_btn_navy.webp)!important;background-size:100% 100%!important;color:#ffe9b8!important;border:1px solid #6a7ea8!important;box-shadow:inset 0 0 8px rgba(120,150,220,.28);font-family:Jua,sans-serif}html body button#dk-save:active,html body button#btn-deck-random:active,html body button#dk-close:active,html body button.dk-act:active,html body button.dk-sub:active{filter:brightness(1.18);outline:2px solid #ffd76a}html body #deck-edit{padding:12px 12px 46px!important}#deck-edit .dkw{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;grid-auto-rows:auto!important;gap:4px!important;width:100%!important;max-width:430px!important}   /* v685: 5장×2행 고정 */';
  document.head.appendChild(style);
  /* v641: B1 덱 진단 — 5축 역할 커버리지·평균 코스트·경고문 (CARDS에서 자동 파생) */
  function __deckDiag(dk){
    var ax={tank:0,air:0,splash:0,spell:0,build:0};
    for(var i=0;i<dk.length;i++){ var k=dk[i], c=CARDS[k]; if(!c) continue;
      if(c.kind==='spell'){ ax.spell++; continue; }
      if(c.kind==='building'){ ax.build++; if(c.splash) ax.splash++; continue; }
      if((c.hitsAir||c.flying)&&!(c.targets==='buildings')) ax.air++;
      if(c.splash) ax.splash++;
      if((c.hp||0)>=2000) ax.tank++;   /* v641: 자이언트·요새 등 고HP는 건물 공격형도 화력 흡수 탱커로 인정 */
    }
    var cost=dk.length?Math.round(dk.reduce(function(a,k){return a+(CARDS[k]?CARDS[k].cost:0);},0)/dk.length*10)/10:0;
    var warn=[];
    if(!ax.air) warn.push('대공 카드 없음 — 공중 유닛에 무방비');
    if(!ax.spell) warn.push('주문 없음 — 무리 정리에 약함');
    if(!ax.tank) warn.push('탱커 없음 — 화력 흡수 불가');
    if(!ax.splash) warn.push('광역 없음 — 다수 유닛에 취약');
    if(!ax.build) warn.push('건물 없음 — 방어선 유지 약함');
    if(cost>=5.2) warn.push('평균 코스트 높음('+cost+') — 손패 막힘 위험');
    return {ax:ax,cost:cost,warn:warn};
  }
  function __deckDiagHTML(dg){
    var rows=[['tank','🛡 탱커',3],['air','🦅 대공',3],['splash','💥 광역',3],['spell','✨ 주문',2],['build','🏰 건물',2]];
    var bars=rows.map(function(r){ var v=dg.ax[r[0]], pct=Math.min(100,Math.round(v/r[2]*100)), col=v?'#67d98a':'#e05c6e';
      return '<div style="display:flex;align-items:center;gap:6px;font-size:11px;margin-top:3px;font-family:Jua,sans-serif">'
        +'<span style="width:52px;color:'+col+';white-space:nowrap">'+r[1]+'</span>'
        +'<span style="flex:1;height:7px;background:rgba(255,255,255,.10);border-radius:4px;overflow:hidden"><span style="display:block;height:100%;width:'+pct+'%;background:'+col+'"></span></span>'
        +'<b style="width:20px;text-align:right;color:'+(v?'#dfe8ff':'#ff8f8f')+'">'+v+'/'+r[2]+'</b></div>'; }).join('');
    var wn=dg.warn.length?dg.warn.map(function(w){ return '<div style="font-size:10.5px;line-height:1.35;color:#ffd7a0;background:rgba(224,92,110,.14);border:1px solid rgba(224,92,110,.40);border-radius:6px;padding:3px 6px;margin-top:3px;text-align:left">⚠ '+w+'</div>'; }).join('')
      :'<div style="font-size:10.5px;color:#8fe0a8;background:rgba(103,217,138,.12);border:1px solid rgba(103,217,138,.35);border-radius:6px;padding:3px 6px;text-align:left">✅ 5축 균형 — 결점 없음</div>';
    return '<div id="deck-diag" style="width:100%;max-width:430px;margin-top:6px;padding:7px 9px;border-radius:10px;background:rgba(14,22,40,.86);border:1px solid rgba(255,179,0,.28);text-align:left">'
      +'<div style="font-family:Jua,sans-serif;font-size:12px;color:#f7c531;margin-bottom:2px">🃏 덱 진단 · 평균 코스트 '+dg.cost+'</div>'+bars+'<div style="margin-top:5px">'+wn+'</div></div>';
  }
  /* v644: B2 카드 상성 태그 — CARDS에서 자동 파생(수기 표기 금지) */
  function __cardAff(k){
    var c=CARDS[k]; if(!c) return {s:[],w:[]};
    var s=[];
    if(c.kind==='spell'){ if(c.radius) s.push('광역'); if(c.towerDmg) s.push('타워 타격'); }
    if(c.hitsAir||c.flying) s.push('대공');
    if(c.splash && s.indexOf('광역')<0) s.push('광역');
    if(c.stun) s.push('기절');
    else if(c.slow) s.push('둔화');
    if(c.heal) s.push('회복');
    if((c.hp||0)>=2000) s.push('탱커');
    if(c.targets==='buildings') s.push('건물공격');
    if((c.range||0)>=5) s.push('원거리');
    if(c.life) s.push('수명'+c.life+'s');
    var w=[];
    if(!c.kind){ if(c.targets!=='buildings') w.push('건물 무력'); if(!(c.hitsAir||c.flying)) w.push('대공 불가'); }
    else if(c.kind==='spell'){ if(!c.towerDmg) w.push('건물 약함'); }
    else if(c.kind==='building'){ if(!c.hitsAir) w.push('대공 불가'); }
    return {s:s.slice(0,2), w:w.slice(0,2)};
  }
  function __affHTML(k){
    var a=__cardAff(k); if(!a.s.length && !a.w.length) return '';
    var l1=a.s.length?'<div style="font-size:8.5px;line-height:1.15;color:#8fe0a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">강 '+a.s.join('·')+'</div>':'';
    var l2=a.w.length?'<div style="font-size:8.5px;line-height:1.15;color:#ff9d9d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">약 '+a.w.join('·')+'</div>':'';
    return '<div title="강점 '+(a.s.join('/')||'-')+' · 약점 '+(a.w.join('/')||'없음')+'" style="width:100%">'+l1+l2+'</div>';
  }
  function render(){
    const cost=Math.round(deck.reduce((a,k)=>a+CARDS[k].cost,0)/deck.length*10)/10; const dpsAvg=Math.round(deck.reduce((a,k)=>{const c2=CARDS[k]; return a+((c2.dmg&&c2.hs)?(c2.dmg/c2.hs):0);},0)/deck.length);
    ov.innerHTML=
   '<div style="text-align:center;margin-top:2px"><span style="font-family:Jua,sans-serif;font-size:21px;color:#f7c531;white-space:nowrap">🃏 덱 편성</span></div>'+
   '<div style="display:flex;justify-content:center;margin-top:5px">'
     +'<button id="dk-fold" type="button" style="background:rgba(20,32,56,.9);border:1px solid #4a6fa5;color:#c3d2f2;border-radius:10px;padding:4px 14px;font-family:Jua,sans-serif;font-size:12px;box-shadow:0 2px 6px rgba(0,0,0,.35)">📊 덱 진단·시너지 보기 ▾</button></div>'+   /* v711: 상단 요약 접기 */
   '<div style="display:flex;gap:8px;align-items:stretch;justify-content:center;margin-top:4px">'+
      DECK_SLOTS.map((_,n)=>'<button class="dk'+(n===slot?' on':'')+'" data-slot="'+n+'"><div class="dke">'+(n===0?'🅰':(n===1?'🅱':'🅲'))+'</div><div class="dkn">덱 슬롯 '+(n+1)+'</div></button>').join('')+'</div>'+

   '<div style="font-family:Jua,sans-serif;color:#c3d2f2;font-size:13px;margin-top:6px;padding-bottom:3px;line-height:1.45;text-align:center">평균 엘릭서 '+cost+' · 평균 DPS '+dpsAvg+' · 슬롯 '+(slot+1)+' 편집 중</div>'+
   '<div id="dk-diag-wrap">'+__deckDiagHTML(__deckDiag(deck))+'</div>'+
      
      
     '<div style="font-family:Jua,sans-serif;color:#dfe8ff;font-size:14px;margin-top:10px">전투 덱 '+deck.length+'/8 — 카드를 누르면 빠짐</div>'+
     '<div class="dkw" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;width:100%;max-width:430px">'+deck.map(k=>
       '<div class="dk" data-rm="'+k+'"><div class="dke">'+(ART[k]?'<img class="art" style="width:34px" src="'+ART[k]+'">':CARDS[k].emoji)+'</div><div class="dkn">'+CARDS[k].name+'</div><div style="font-size:9.5px;color:#9fb0d0;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+(function(c2){ if(c2.dmg&&c2.hs) return 'DPS '+Math.round(c2.dmg/c2.hs); if(c2.dmg) return '즉발 '+c2.dmg; if(c2.heal) return '힐 '+c2.heal; return '—'; })(CARDS[k])+'</div>'+__affHTML(k)+'<div class="dkc">'+CARDS[k].cost+'</div></div>').join('')+'</div>'+
     '<div style="font-family:Jua,sans-serif;color:#c3d2f2;font-size:13px;margin-top:10px;word-break:keep-all;line-height:1.45;text-align:center">보유 카드 풀 — 카드를 누르면 추가<br><span style="font-size:11.5px;color:#a9bce6">(8장이면 마지막 카드와 교체)</span></div>'+
     '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;width:100%;max-width:430px">'+Object.keys(CARDS).filter(k=>!deck.includes(k)).map(k=>
       '<div class="dk" '+(typeof __raOwned==='function'&&!__raOwned(k)?'style="opacity:.35;filter:grayscale(1);pointer-events:none" ':'')+'data-add="'+k+'"><div class="dke">'+(ART[k]?'<img class="art" style="width:34px" src="'+ART[k]+'">':CARDS[k].emoji)+'</div><div class="dkn">'+CARDS[k].name+'</div><div style="font-size:9.5px;color:#9fb0d0;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+(function(c2){ if(c2.dmg&&c2.hs) return 'DPS '+Math.round(c2.dmg/c2.hs); if(c2.dmg) return '즉발 '+c2.dmg; if(c2.heal) return '힐 '+c2.heal; return '—'; })(CARDS[k])+'</div>'+__affHTML(k)+'<div class="dkc">'+CARDS[k].cost+'</div></div>').join('')+'</div>'+
     '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px auto 0;width:100%;max-width:300px">'+
      '<button id="dk-save" class="dk-act">💾 저장</button>'+
      '<button id="btn-deck-random" class="dk-sub">🎲 랜덤</button>'+
      '<button id="dk-close" class="dk-sub">닫기</button></div>';
    ov.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{ slot=parseInt(b.dataset.slot,10); deck=(loadDeckSlot(slot)||DECK.slice(0,8)).slice();   /* v414: 슬롯 빈 기본 10장 */ render(); });
    ov.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ deck=deck.filter(k=>k!==b.dataset.rm); render(); });
    ov.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{ if(deck.includes(b.dataset.add)) return;
      if(deck.length>=8) deck.shift(); deck.push(b.dataset.add); render(); });
    (function(){   /* v711: 접기 토글 — 기본 접힘으로 카드·버튼 공간 확보 */
      var fb=ov.querySelector('#dk-fold'); var fold=true;
      function paint(){
        var dg=ov.querySelector('#dk-diag-wrap'), sy=document.getElementById('deck-syn');
        [dg,sy].forEach(function(el){ if(!el) return; el.style.display=fold?'none':''; });
        if(fb) fb.textContent=(fold?'📊 덱 진단·시너지 보기 ▾':'📊 덱 진단·시너지 접기 ▴');
      }
      if(fb) fb.onclick=function(){ fold=!fold; paint(); try{ sfx('tap'); }catch(e){} };
      var t0=setInterval(function(){ if(!document.getElementById('deck-edit')){ clearInterval(t0); return; }
        var sy=document.getElementById('deck-syn'); if(sy&&sy.dataset.foldSync!=='1'){ sy.dataset.foldSync='1'; paint(); } },400);
      paint();
      window.__dkFold=paint;
    })();
    ov.querySelector('#dk-close').onclick=()=>{ ov.remove(); style.remove(); };
    var __rb=ov.querySelector('#btn-deck-random'); if(__rb) __rb.onclick=function(){ var q=shuffle([...DECK]).slice(0,8);   /* v794: 랜덤 버튼 8장 */ try{ localStorage.setItem(DECK_SLOTS[slot],JSON.stringify(q)); }catch(e){} deck=q.slice(); render(); try{ toast('덱을 랜덤으로 구성했어요'); }catch(e){} try{ sfx('tap'); }catch(e){} };   /* v267: 랜덤 버튼 빌더 내장 — 렌더 후에도 생존·편집 슬롯에 저장 */
    ov.querySelector('#dk-save').onclick=()=>{   /* v711: 8~10장 모두 저장(구버전은 10장 아니면 무반응 = "저장 안 됨" 원인) */
      if(deck.length<8){ try{ toast('카드가 8장 이상이어야 저장됩니다 ('+deck.length+'/8)'); sfx('tap'); }catch(e){} return; }
      try{
        localStorage.setItem(DECK_SLOTS[slot],JSON.stringify(deck));
        localStorage.setItem('ra_deck_active',String(slot));
        var __chk=JSON.parse(localStorage.getItem(DECK_SLOTS[slot])||'null');
        if(!Array.isArray(__chk)||__chk.length!==deck.length) throw new Error('verify');
        sfx('crown'); try{ banner('💾 덱 슬롯 '+(slot+1)+' · '+deck.length+'장 저장 완료',1800); }catch(e2){}
        try{ window.__raDeckSaved=(window.__raDeckSaved||0)+1; document.dispatchEvent(new CustomEvent('ra:deck-saved',{detail:{slot:slot,deck:deck.slice()}})); if(typeof window.__deckPick==='function') window.__deckPick(); }catch(e5){}
        try{ toast('덱 슬롯 '+(slot+1)+'에 저장했어요'); }catch(e3){}
        ov.remove(); style.remove();
        try{ if(typeof updateDeckChip==='function') updateDeckChip(); }catch(e4){}
      }catch(e){ try{ toast('저장 실패 — 저장 공간을 확인하세요'); }catch(e2){} }
    };
    /* v716: 저장 3중 바인딩(클릭·포인터업·터치엔드) + 10장 자동 패딩 + 편집 자동저장 — render()마다 재바인딩되므로 innerHTML 재생성에도 살아남는다 */
    function __persist(){ try{ localStorage.setItem(DECK_SLOTS[slot],JSON.stringify(deck)); localStorage.setItem('ra_deck_active',String(slot)); return true; }catch(e){ return false; } }
    function __pad10(){ var pool=Object.keys(CARDS).filter(function(k){ return deck.indexOf(k)<0; }); while(deck.length<10 && pool.length) deck.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]); return deck.length; }
    function __autoSave(){ try{ __pad10(); __persist(); }catch(e){} }
    function __doSave(){
      if(window.__raSaveAt && Date.now()-window.__raSaveAt<450) return; window.__raSaveAt=Date.now();
      __pad10();
      var ok=__persist(), chk=null; try{ chk=JSON.parse(localStorage.getItem(DECK_SLOTS[slot])||'null'); }catch(e){}
      if(ok && Array.isArray(chk) && chk.length===deck.length){
        try{ toast('덱 슬롯 '+(slot+1)+'에 '+deck.length+'장 저장했어요'); }catch(e){}
        try{ banner('덱 슬롯 '+(slot+1)+' · '+deck.length+'장 저장 완료',1800); }catch(e){}
        try{ if(typeof window.__deckPick==='function') window.__deckPick(); }catch(e){}
        try{ document.dispatchEvent(new CustomEvent('ra:deck-saved',{detail:{slot:slot,deck:deck.slice()}})); }catch(e){}
        ov.remove(); style.remove();
      } else { try{ toast('저장 실패'); }catch(e){} }
    }
    window.__raDeckSaveNow=__doSave;
    (function(){
      var sv=ov.querySelector('#dk-save');
      if(sv){ sv.onclick=function(){ __doSave(); };
        sv.onpointerup=function(ev){ if(!ev||ev.pointerType!=='mouse') __doSave(); };
        sv.ontouchend=function(){ __doSave(); }; }
      var cv=ov.querySelector('#dk-close'); if(cv) cv.onclick=function(){ __autoSave(); ov.remove(); style.remove(); };
      ov.querySelectorAll('[data-rm]').forEach(function(b){ var old=b.onclick; b.onclick=function(){ if(old) old.call(b); __autoSave(); }; });
      ov.querySelectorAll('[data-add]').forEach(function(b){ var old=b.onclick; b.onclick=function(){ if(old) old.call(b); __autoSave(); }; });
      ov.querySelectorAll('[data-slot]').forEach(function(b){ var old=b.onclick; b.onclick=function(){ if(old) old.call(b); try{ sfx('tap'); }catch(e){} }; });
    })();

  }
  render(); document.body.appendChild(ov);
}
try{ (function(){ const __db=document.createElement('button'); __db.id='btn-deck';
  __db.textContent='🃏 덱 편성';
  __db.style.marginTop='12px';
  __db.onclick=function(){ ensureAudio(); openDeckEditor(); };
  const __ac=document.getElementById('title-actions'); const __st=document.getElementById('screen-title'); if(__ac) __ac.appendChild(__db); else if(__st) __st.appendChild(__db); })(); }catch(e){}

/* v207: 결과 화면 전적 집계 바(P8) — 킬·데스·주문 사용 요약 */
try{ (function(){ var iv=setInterval(function(){
  var ov=document.getElementById('overlay-result'); if(!ov) return;
  if(ov.classList.contains('hidden')){ var x=document.getElementById('ra-stats'); if(x) x.remove(); return; }
  if(document.getElementById('ra-stats')) return;
  var bar=document.createElement('div'); bar.id='ra-stats';
  var k=(window.S&&S.kills)?S.kills:{}, d=(window.S&&S.deaths)?S.deaths:{}, sp=(window.S&&S.spells)?S.spells:{};
  var kb=(k.blue||0),kr=(k.red||0),db=(d.blue||0),dr=(d.red||0),sb=(sp.blue||0);
  bar.style.cssText='margin:8px auto 0;padding:6px 12px;border-radius:10px;background:rgba(18,24,43,.85);border:1px solid rgba(255,179,0,.4);font-size:12px;color:#ffd54f;font-weight:700;text-align:center;max-width:340px';
  bar.textContent='⚔ 킬 '+kb+' : '+kr+' · 💀 데스 '+db+' : '+dr+' · ✨ 주문 '+sb+'회';
  try{ var __w=(parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0)+(S.winner==='blue'?1:0), __l=(parseInt(localStorage.getItem('ra_losses_v1')||'0',10)||0)+(S.winner!=='blue'?1:0), __st=parseInt(localStorage.getItem('ra_streak_v1')||'0',10)||0; var __rt=((__w+__l)>0)?Math.round(__w/(__w+__l)*100):0; bar.textContent+=' · 🏆 '+__w+'승 '+__l+'패('+__rt+'%)'+(__st>=2?' · 🔥 '+__st+'연승':'');
  var __sb=parseInt(localStorage.getItem('ra_streak_best_v1')||'0',10)||0; if(__st>__sb){ __sb=__st; try{ localStorage.setItem('ra_streak_best_v1',String(__sb)); }catch(e2){} } if(__sb>=2) bar.textContent+=' · 🥇 최고 '+__sb+'연승';   /* v214: 최고 연승 */
  var __td=new Date().toISOString().slice(0,10); bar.textContent+=' · 🌅 첫승 보너스 '+(localStorage.getItem('ra_daily_v1')===__td?'소진':'대기');   /* v214: 첫승 상태 */
  var __lv=localStorage.getItem('ra_lvup_v1'); if(__lv) bar.textContent+=' · 🆙 Lv.UP '+(CARDS[__lv.split(',')[0]]||{}).name;
  var __dd=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0; bar.textContent+=' · ⚔ '+(window.__raDIFF?__raDIFF.name[__dd]:__dd)+' · 💀 보스 '+(S.__bossWave||0)+'/5';
  var __xg2=localStorage.getItem('ra_xp_gain_v1'); if(__xg2) bar.textContent+=' · ⭐ XP +'+__xg2; var __spg2=localStorage.getItem('ra_sp_gain_v1'); if(__spg2) bar.textContent+=' · 🎓 SP +'+__spg2;   /* v220 */
  var __tb={lava:'⚔ 공격 +2%',ice:'🛡 체력 +2%',wasteland:'⭐ XP +1',abyss:'📦 이벤트 +15%',sky:'🛡 체력 +2%',tomb:'📦 이벤트 +15%',dusk:'⚔ 공격 +2%',divine:'⭐ XP +1'}[S.theme]; if(__tb) bar.textContent+=' · 🗺 '+__tb;   /* v222: 테마 보너스 */   /* v214: Lv.UP 카드 표시 */
 }catch(e){}   /* v213~214: 누적 승률·연승·첫승·Lv.UP */
  ov.insertBefore(bar, ov.firstChild.nextSibling||ov.firstChild);
 },600); })(); }catch(e){}

/* v220: HOF 기록 바 + 게임방법 신규 시스템 안내 */
try{ (function(){ var iv4=setInterval(function(){
  var hw=document.getElementById('overlay-hof'); if(hw&&!hw.classList.contains('hidden')&&!document.getElementById('ra-hstats')){
    var __w=parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0, __l=parseInt(localStorage.getItem('ra_losses_v1')||'0',10)||0, __sb=parseInt(localStorage.getItem('ra_streak_best_v1')||'0',10)||0;
    var d1=document.createElement('div'); d1.id='ra-hstats'; d1.style.cssText='margin:8px auto;padding:6px 10px;border-radius:10px;background:rgba(18,24,43,.85);border:1px solid rgba(255,179,0,.4);font-size:12px;color:#ffd54f;font-weight:700;text-align:center;max-width:320px';
    d1.textContent='🥇 최고 '+__sb+'연승 · 🏆 '+__w+'승 '+__l+'패'; hw.insertBefore(d1, hw.firstChild); }
  var iw=document.getElementById('overlay-info'); if(iw&&!iw.classList.contains('hidden')&&!document.getElementById('ra-inote')){
    var d2=document.createElement('div'); d2.id='ra-inote'; d2.style.cssText='margin:6px auto;padding:6px 10px;border-radius:10px;background:rgba(18,24,43,.85);border:1px solid rgba(255,179,0,.4);font-size:11.5px;color:#ffd54f;font-weight:700;text-align:center;max-width:340px';
    d2.textContent='';
    iw.insertBefore(d2, iw.firstChild); }
  if(hw&&hw.classList.contains('hidden')){ var x1=document.getElementById('ra-hstats'); if(x1) x1.remove(); }
  if(iw&&iw.classList.contains('hidden')){ var x2=document.getElementById('ra-inote'); if(x2) x2.remove(); }
 },700); })(); }catch(e){}

/* v218: 프로필 통계 주입(승/패/승률/최고연승/트로피) */
try{ (function(){ var iv3=setInterval(function(){
  var ov=document.getElementById('overlay-profile'); if(!ov) return;
  if(ov.classList.contains('hidden')){ var x0=ov.querySelector('[data-ra-pstats]'); if(x0) x0.remove(); return; }
  if(ov.querySelector('[data-ra-pstats]')) return;   /* v428: v218 가드가 존재하지 않는 id를 봐 개방 중 매 700ms 숨김 스트립 중복 생성되던 것 수복 */
  var __w=parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0, __l=parseInt(localStorage.getItem('ra_losses_v1')||'0',10)||0;
  var __sb=parseInt(localStorage.getItem('ra_streak_best_v1')||'0',10)||0, __tp=(typeof loadTrophies==='function')?loadTrophies():0;
  var __d=document.createElement('div'); __d.setAttribute('data-ra-pstats','1');
  __d.style.cssText='margin:8px auto;padding:6px 10px;border-radius:10px;background:rgba(18,24,43,.85);border:1px solid rgba(255,179,0,.4);font-size:12px;color:#ffd54f;font-weight:700;text-align:center;max-width:min(94%,560px)';
  var __hist=(function(){ try{ return (JSON.parse(localStorage.getItem('ra_hist_v1')||'[]')||[]).map(function(x){ return x==='W'?'승':(x==='L'?'패':'무'); }).join(' ')||'기록 없음'; }catch(e){ return '기록 없음'; } })();
  __d.id='ra-title-strip';__d.textContent='🏆 '+__w+'승 '+__l+'패('+((__w+__l)?Math.round(__w/(__w+__l)*100):0)+'%) · 🥇 최고 '+__sb+'연승 · 👑 '+__tp+'트로피';
  var __d2=document.createElement('div'); __d2.style.cssText='font-size:11px;color:#c3d2f2;margin-top:2px'; __d2.textContent='최근 5전: '+__hist; __d.appendChild(__d2);   /* v222 */
  ov.insertBefore(__d, ov.firstChild);
 },700); })(); }catch(e){}

/* v221 긴급: 엘릭서 실시간 카드 상태 — 흐림 고착 수복(회복 시 즉시 해제) */
try{ setInterval(function(){ try{
  if(typeof P==='undefined'||!P||!window.cardEls) return;
  for(var __di=0;__di<HAND_N;__di++){ var __de=cardEls[__di], __dk=P.hand?P.hand[__di]:null, __dc=__dk?CARDS[__dk]:null;
    if(__de) __de.classList.toggle('ra-noelx', !!(__dc&&__dc.cost>(typeof __effCost==='function'?__effCost(P,__dk):__dc.cost)));   /* v677: 과충전 반영 */ }
 }catch(e){} },300); }catch(e){}

/* v505: 선택형 이벤트 노드(보물 상자·서리 주술사 등 오버레이 팝업) 폐기 — 사용자 요청. 인런 렐릭은 전술연구소 경로로만 */

/* v208: 난이도 3단계(영구 저장) + P13 배치 구역 하이라이트 */
try{ (function(){
  window.__raDIFF={name:['보통','악몽','지옥'],col:['#67d98a','#e0a13c','#e05c6e'],hp:[1.10,1.30,1.60],dmg:[1.10,1.22,1.42],aelix:[1.18,1.22,1.35]};   /* v505: 노멀 무보정이 너무 쉬움 — 보통 hp1.10·dmg1.10·적엘릭서(스폰 속도)1.18 상향, 악몽·지옥 격차 유지 상향(사다리 단조) */
  window.__raMAPS=[{id:'royal',name:'로얄 클래식',boss:'왕국 성기사장',sprite:'assets/ra_boss_royal.webp?v=556',mult:1,dmgMul:1,ult:null},{id:'frost',name:'서리 호수',boss:'서리 날개 군주',sprite:'assets/ra_boss_frost.webp?v=556',mult:1.08,dmgMul:1.03,ult:'frost'},{id:'lava',name:'용암 협곡',boss:'화염 골렘',sprite:'assets/ra_boss_lava.webp?v=556',mult:1.16,dmgMul:1.06,ult:'lava'},{id:'waste',name:'황야 유적',boss:'사암 미라 군주',sprite:'assets/ra_boss_waste.webp?v=556',mult:1.24,dmgMul:1.09,ult:'waste'},{id:'abyss',name:'심연의 소굴',boss:'심연 군주',sprite:'assets/ra_boss_abyss.webp?v=556',mult:1.32,dmgMul:1.12,ult:'abyss'},{id:'sky',name:'천공 정원',boss:'폭풍 정령왕',sprite:'assets/ra_boss_sky.webp?v=556',mult:1.40,dmgMul:1.15,ult:'shock'}   /* v519: 감전 전용 존 — frost 재사용 폐지 */,{id:'tomb',name:'봉인 묘지',boss:'백골 대군주',sprite:'assets/ra_boss_tomb.webp?v=556',mult:1.44,dmgMul:1.18,ult:'rot'}   /* v521: 부패 전용 존 — abyss 재사용 폐지 */,{id:'dusk',name:'황혼 신전',boss:'시간의 파수왕',sprite:'assets/ra_boss_dusk.webp?v=556',mult:1.50,dmgMul:1.21,ult:'warp'}   /* v521: 시간 감속 전용 존 — crater 재사용 폐지 */,{id:'divine',name:'잠든 신계',boss:'왕좌 수호신',sprite:'assets/ra_boss_divine.webp?v=556',mult:1.60,dmgMul:1.24,ult:'lava'}];   /* v434: 4맵 일괄 추가 — mult 오름차순 단계 사다리(맵-ladder-mapping 규약) */   /* v419: 지도 사다리 단일 진실원 — 스테이지 hp 배율·맵별 보스 스프라이트/이름/파멸기 효과 */
  window.__raMapIdx=function(){ try{ var __v=Math.max(0,Math.min(__raMAPS.length-1,parseInt(localStorage.getItem('ra_map_v1')||'0',10)||0)); return (window.__raUnlock&&__raUnlock.dispToMap)?__raUnlock.dispToMap(__v):__v; }catch(e){ return 0; } };   /* v515: ra_map_v1=표시 idx — 보스·배율 진실원은 dispToMap 경유 */
  window.__raMapHp=function(){ return __raMAPS[__raMapIdx()].mult; };   /* v419: 난이도 배율과 곱셈 결합 */   /* v402: 적 엘릭서 충전 배율 — 스폰 속도 레벨링(단일 진실원) */   /* v210: 단일 진실원 통합 */
  window.__raDiffHp=function(){ var d=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0; return __raDIFF.hp[d]||1; };
  window.__raDiffDmg=function(){ var d=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0; return __raDIFF.dmg[d]||1; };
  window.__raAel=function(){ var d=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0; return __raDIFF.aelix[d]||1; };   /* v402 */
  window.__raClearLv=function(){ try{ return Math.max(0,parseInt(localStorage.getItem('ra_diff_clear_v1')||'-1',10)+1); }catch(e){ return 0; } };   /* v218 */
  window.__raWaveHp=function(el){ try{ if(typeof el!=='number'){ var S0=(typeof S!=='undefined'&&S)?S:0; el=S0?Math.max(0,180-(S0.t||180)):0; } return 1+0.10*Math.pow(el/60,1.8); }catch(e){ return 1; } };   /* v212: 웨이브 HP 이중 곡선 — 경과 180s 최대 ×1.9 */
  var DN=__raDIFF.name, DC=__raDIFF.col;
  var iv=setInterval(function(){ var ta=document.getElementById('title-actions'); if(!ta) return; clearInterval(iv);
    var b=document.createElement('button'); b.id='btn-diff';
    var __cl0=parseInt(localStorage.getItem('ra_diff_clear_v1')||'-1',10)+1; var d=Math.max(0,Math.min(2,Math.min(parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0,__cl0)));   /* v209: 미해금 난이도 저장값 클램프 */
    b.textContent='⚔ 난이도: '+DN[d]; b.style.marginTop='12px'; b.style.color=DC[d]; b.title='난이도 배율은 적 유닛·보스·적 타워 체력에 동일 적용(A안)·토벌 단계당 아군 성벽 HP +6%·처치 시 엘릭서 +4%×단계'; if(__cl0>0) b.textContent+=' 🏆'+__cl0;   /* v211: 토벌 단계 표시 */
    b.onclick=function(){ var __cl=parseInt(localStorage.getItem('ra_diff_clear_v1')||'-1',10)+1; var __nd=(d+1)%3; if(__nd===1&&(__cl<1||(parseInt(localStorage.getItem('ra_map_clear_v1')||'-1',10))<4)){ toast('잠금 — 보통에서 지도 5개 토벌 후 악몽 해금'); sfx('tap'); return; } if(__nd===2&&__cl<2){ toast('잠금 — 악몽 토벌 후 지옥 해금'); sfx('tap'); return; } if(__nd>__cl){ toast('잠금 — 이전 난이도 토벌(왕 타워 파괴) 후 해금'); sfx('tap'); return; } d=__nd; localStorage.setItem('ra_diff_v1',String(d));try{ window.dispatchEvent(new Event('ra-diff-changed')); }catch(__e){}   /* v431: 난이도 전환 시 텍스처 즉시 갱신 */ b.textContent='⚔ 난이도: '+DN[d]; b.style.color=DC[d]; sfx('tap'); toast('난이도: '+DN[d]+' — 적 체력×'+__raDIFF.hp[d]+'(타워·보스 포함) 공격×'+__raDIFF.dmg[d]+' 충전×'+__raDIFF.aelix[d]); };   /* v209: 토벌 해금 게이트 */
    ta.appendChild(b); },300);
  window.__raZoneHL=function(on){ try{
    var w=document.getElementById('arena-wrap'); if(!w) return;
    var z=document.getElementById('ra-zone-hl');
    if(on){ if(!z){ z=document.createElement('div'); z.id='ra-zone-hl'; w.appendChild(z); } z.style.display='block'; }
    else if(z) z.style.display='none';
  }catch(e){} };
})(); }catch(e){}

/* ---------- 타워 생성 (REA 설계도 §2) ---------- */
function mkTower(team,kind,x,y){
  const st= kind==='king' ? {hp:2900,dmg:84,hs:1.0,range:7.0,r:1.6} : {hp:1600,dmg:78,hs:0.8,range:7.5,r:1.3};   /* v380: 유닛 파워크리프(에픽 hp3200~5200·dps100~169) 대비 타워 기준선 재정가 — dmg+hp 미세 상향(승패 페이스 +12% 이내) */
  if(team==='blue'){ try{ var __cl2=parseInt(localStorage.getItem('ra_diff_clear_v1')||'-1',10)+1; if(__cl2>0) st.hp=Math.round(st.hp*(1+0.06*__cl2)); if(S&&S.__rin==='relic_bulwark') st.hp=Math.round(st.hp*1.3*(S.__rinMul||1));   /* v218 증폭 */ if(S&&S.__rin==='relic_frenzy') st.hp=Math.round(st.hp*0.9); }catch(__e){} }   /* v209 영구 강화 + v212 인런 방벽·공세 */
  if(team==='red'){ try{ st.hp=Math.round(st.hp*(window.__raDiffHp?__raDiffHp():1)*(window.__raMapHp?__raMapHp():1)); }catch(__e){} }   /* v642: 적 타워 체력에 난이도·지도 배율 결합(난이도별 체력맵 단일 진실원) */
  return {isTower:true, kind, team, x, y, hp:st.hp, maxHp:st.hp, dmg:st.dmg, hs:st.hs, range:st.range, r:st.r, cd:0, dead:false, active:kind!=='king'};
}
function spawnBossNow(){ if(S.bossSpawned||S.over) return; S.bossSpawned=true;
    const kt=towers.find(t=>t.team==='blue'&&t.kind==='king'&&!t.dead);
    if(kt){ var __mp=__raMAPS[__raMapIdx()]; try{ if(__mp&&SPR.boss&&__mp.sprite) SPR.boss.src=__mp.sprite;
      var __bm=(__mp.sprite.match(/ra_boss_(\w+)\.webp/)||[])[1];
      if(__bm){   /* v543: 지도별 보스 형상 — idle·공격 프레임을 지도 전용 에셋으로 교체(기존엔 공용 프레임이 항상 승재해 모든 보스가 동일 형상) */
        try{ var __F=(typeof FRAMES!=='undefined')?FRAMES:null; if(__F){ var __bi=new Image(); __bi.src='assets/ra_boss_'+__bm+'.webp'; __F['boss_idle']=__bi; } }catch(__e1){}   /* v544: window.FRAMES 게이트 제거 — const 전역은 window 속성이 아니어 v543 스왑이 무음 스킵됨 */
        try{ var __K=(typeof ATK3!=='undefined')?ATK3:null; if(__K){ var __mk=['atk1','atk_mid','atk2','atk3']   /* v546: 보간 프레임 삽입 — 4단 스윙 */, __arr=[]; for(var __ai=0;__ai<3;__ai++){ var __im=new Image(); __im.src='assets/ra_boss_'+__bm+'_'+__mk[__ai]+'.webp'; __arr.push(__im); } __K.boss=__arr; } }catch(__e2){} }try{var __th=(__mp&&__mp.sprite&&(__mp.sprite.match(/ra_boss_(\w+)\.webp/)||[])[1])||null;var __AF=(typeof ART_FRAMES!=='undefined')&&ART_FRAMES;if(__th&&__AF&&__AF.boss_atk&&__AF.boss_atk.src!==undefined)__AF.boss_atk.src='assets/ra_boss_'+__th+'_atk1.webp';}catch(e){} }catch(e){} try{ S.__bossName=__mp?__mp.boss:null; }catch(e){} var __bw=(S.__bossWave||0), __bh=Math.round(BOSS_STATS.hp*__raDiffHp()*__raMapHp()*(1+(__raMapIdx()>=6?0.42:0.35)*__bw))   /* v889: P4 상위 3맵 웨이브 hp 스케일 */, __bs2=Object.assign({},BOSS_STATS,{dmg:Math.round(BOSS_STATS.dmg*(1+(__raMapIdx()>=6?0.20:0.15)*__bw))})   /* v889: P4 웨이브 dmg 스케일 */; const BU={key:'boss',team:'red',x:9,y:3.2,c:__bs2,hp:__bh,maxHp:__bh,shield:900,cd:1.2,dir:Math.PI/2,dead:false,swing:0,bob:1,spawnFx:0.45,doom:0,chargeT:0};
      BU.target=kt; units.push(BU); S.boss=BU; ensureKsBtn(); try{ fx.push({x:kt.x,y:kt.y-0.5,t:0,dur:1.3,kind:'bossgate'}); }catch(__bge){}   /* v545: 강림 문 연출 */ banner('💀 부활한 왕이 강림했다!',2200);try{ if(__bw===4&&__raMapIdx()===8){ var __bt='👑 최종 수호신 강림!'; if(typeof banner==='function'){ banner(__bt,2600); } else { var __bn=document.getElementById('banner'); if(__bn){ __bn.textContent=__bt; __bn.classList.remove('show'); void __bn.offsetWidth; __bn.classList.add('show'); setTimeout(function(){ __bn.classList.remove('show'); },2600); } } if(typeof sfx==='function') sfx('boomL'); } }catch(e){}   /* v891: divine 최종 보스 배너 */ sfx('boomL'); } }   /* v192: 보스 강림(최상위 — 타워 파괴·타이머 폴백 공용) */


function __raHudInline(){ try{   /* v202: HUD 4요소+DPS 인라인 !important — 시트 경쟁(잘림·정렬) 근절 */
  var q=function(s){ return document.querySelector(s); };
  function st(el,p,v){ if(el) el.style.setProperty(p,v,'important'); }
  var tm=q('#timer'); if(tm){ st(tm,'position','absolute'); st(tm,'top','calc(12px + env(safe-area-inset-top,0px))'); st(tm,'left','12px'); st(tm,'height','36px'); st(tm,'line-height','36px'); st(tm,'padding','0 14px'); st(tm,'border-radius','999px'); st(tm,'background','rgba(10,18,34,.88)'); st(tm,'border','1.5px solid rgba(255,202,40,.65)'); st(tm,'color','#ffd54f'); st(tm,'font-weight','800'); st(tm,'font-size','16px'); st(tm,'white-space','nowrap'); st(tm,'overflow','visible'); st(tm,'display','inline-flex'); st(tm,'align-items','center'); st(tm,'justify-content','center'); st(tm,'opacity','.92'); }
  var so=q('#btn-sound'); if(so){ st(so,'position','absolute'); st(so,'top','calc(12px + env(safe-area-inset-top,0px))'); st(so,'right','12px'); st(so,'height','36px'); st(so,'min-width','46px'); st(so,'padding','0 10px'); st(so,'border-radius','999px'); st(so,'background','rgba(10,18,34,.88)'); st(so,'border','1.5px solid rgba(255,202,40,.65)'); st(so,'color','#ffd54f'); st(so,'font-size','16px'); st(so,'opacity','.92'); st(so,'display','inline-flex'); st(so,'align-items','center'); st(so,'justify-content','center'); }
  ['ks-btn','btn-kingshot','repair-btn','btn-repair'].forEach(function(id){ var el=q('#'+id); if(!el) return; st(el,'position','absolute'); st(el,'bottom','calc(12px + env(safe-area-inset-bottom,0px))'); st(el,'height','36px'); st(el,'border-radius','999px'); st(el,'padding','0 14px'); st(el,'background','rgba(12,22,42,.88)'); st(el,'border','1.5px solid rgba(255,202,40,.55)'); st(el,'color','#ffd54f'); st(el,'font-weight','700'); st(el,'font-size','13px'); });
  var ks=q('#ks-btn')||q('.kingshot-btn'); if(ks) st(ks,'left','14px');
  var rp=q('#repair-btn')||q('.repair-btn'); if(rp) st(rp,'right','14px');
  var dp=q('#dpsw'); if(dp){ st(dp,'top','var(--ra-dps-top,calc(38% - 50px))');   /* v508: 전장 액션/카메라 행과 충돌하지 않는 실측 상한 */ st(dp,'right','8px'); st(dp,'width','96px'); st(dp,'opacity','.7'); st(dp,'pointer-events','none'); }
}catch(e){ } }
function buildTowers(){
  /* v859: 성·타워를 중앙쪽으로 1타일(390px 기기 기준 약 18px) 인셋 — 상단 시계/칩 바와 하단 수리·킹샷 버튼에
     가리지 않도록. 프린세스 y는 g15 TOWY(테마별)가 덮으므로 그쪽도 같은 값만큼 이동(24.5/25.2/24.4). */
  var TI=1.0, TK=2.0;
  /* v866: 적 타워 3기(성·프린세스)를 아래(강 쪽)로 내려 상단 시계·칩 바에 가리지 않게 한다(사용자 지시).
     화면이 작을수록 캔버스 배율이 줄어 HUD 가 타일을 더 많이 덮으므로, 실제 상단바 하단(css px)과
     캔버스 배율을 읽어 필요한 타일 수를 계산한다(HP 바·숫자까지 보이도록 상단바 +20css 여유, 2.0~3.2타일). */
  var RY=2.0;
  function __redShiftNeed(){
    try{
      var cv=document.getElementById('arena')||document.querySelector('canvas');
      var bar=document.getElementById('topbar');
      if(!cv||!bar) return 0;
      var rc=cv.getBoundingClientRect(), sc=(rc.height||0)/H;
      if(!(sc>0.08)) return 0;
      var els=bar.querySelectorAll('*'), hb=0, i, r;
      for(i=0;i<els.length;i++){ r=els[i].getBoundingClientRect(); if(r.width>0&&r.height>0&&r.bottom>hb) hb=r.bottom; }
      if(!(hb>0)) return 0;
      return Math.min(3.2,Math.max(2.0,Math.round((((hb+20)/sc+114)/34-4.4)*10)/10));
    }catch(e){ return 0; }
  }
  try{ var __n0=__redShiftNeed(); if(__n0>RY) RY=__n0; }catch(e){}
  try{ window.__raRedShift=RY; }catch(e){}   /* v860: 프린세스 1타일 · 성(킹타워) 2타일 인셋 — 성 스프라이트가 세로로 커서 1타일로는 상단 시계 바에 윗부분이 가렸다(실측 캡처) */
  towers=[
    mkTower('blue','king',9,29.6-TK), mkTower('blue','princess',3.5,25.5-TI), mkTower('blue','princess',14.5,25.5-TI),
    mkTower('red','king',9,2.4+TK+RY),   mkTower('red','princess',3.5,6.5+TI+RY),   mkTower('red','princess',14.5,6.5+TI+RY)
  ];
  /* v866: startMatch 시점에는 타이틀 화면이 아직 떠 있어 캔버스 크기가 0 일 수 있다 — 레이아웃이 잡힌 뒤
     다시 계산해 적 타워만 같은 오프셋만큼 보정한다(회전·리사이즈에도 1회 훅). */
  try{
    var __applyRed=function(){ try{
      var need=__redShiftNeed(); if(!need) return;
      var cur=(typeof window.__raRedShift==='number')?window.__raRedShift:RY;
      var d=Math.round((need-cur)*10)/10; if(!d) return;
      window.__raRedShift=need;
      for(var __j=0;__j<towers.length;__j++){ if(towers[__j].team==='red') towers[__j].y=+(towers[__j].y+d).toFixed(3); }
    }catch(e){} };
    window.__raRedShiftApply=__applyRed;
    requestAnimationFrame(__applyRed); setTimeout(__applyRed,250); setTimeout(__applyRed,900);
    if(!window.__raRedShiftHooked){ window.__raRedShiftHooked=1; window.addEventListener('resize',function(){ try{ if(window.__raRedShiftApply) window.__raRedShiftApply(); }catch(e){} }); }
  }catch(e){}
}

/* ---------- 유닛 생성 ---------- */
function formation(n){
  if(n===1) return [[0,0]];
  if(n===2) return [[-0.45,0],[0.45,0]];
  if(n===3) return [[0,-0.5],[-0.55,0.35],[0.55,0.35]];
  const out=[];
  for(let i=0;i<n;i++) out.push([-0.6+(i%3)*0.6, -0.45+Math.floor(i/3)*0.6]);
  return out;
}
function spawnCard(key,team,x,y){ try{ tutOnSpawn(key,team); }catch(e){}   /* v147 */ try{ if(team==='blue') DPSW.cnt[key]=(DPSW.cnt[key]||0)+1; }catch(e){}   /* v148: 배치수 */
  const c=CARDS[key];
  if(c.kind==='spell'){ castSpell(key,team,x,y); return; }
  try{ if(team==='blue'){ S.__used=S.__used||{}; S.__used[key]=1; if(!S.__usedN) S.__usedN={}; S.__usedN[key]=(S.__usedN[key]||0)+1; } }catch(__e){}   /* v650: C3 사용 횟수 집계(표시 전용) */   /* v185: 사용 카드 추적(전투 후 XP) */
  var __cL=1; try{ __cL=(team==='blue')?__cLv(key):1; }catch(__e){}   /* v185: 카드 레벨 시스템 */
  var __m=1+0.04*(__cL-1);
  const cc=(__m>1)?Object.assign({},c,{hp:Math.round(c.hp*__m),dmg:Math.round((c.dmg||0)*__m)}):c;   /* CARDS 원본 보존 — 유닛별 클론 */
  if(team==='blue'&&(S.theme==='ice'||S.theme==='sky')) cc.hp=Math.round(cc.hp*1.02);
  if(team==='blue'&&(S.theme==='lava'||S.theme==='dusk')&&cc.dmg) cc.dmg=Math.round(cc.dmg*1.02);   /* v435: dusk(황혼) — lava 공격 체인 재사용 · lava·wasteland 표기 전용 해소(전면 연결) */   /* v434: sky(천공) — ice 체인 재사용 */   /* v220: 서리 테마 보너스 — 아군 HP +2% */
  var __dm=(team==='red')?__raDiffHp()*__raWaveHp()*__raMapHp():1;   /* v208 난이도 + v212 웨이브 곡선 */
  var __sh=0,__hl=false,__sp=false; if(team==='red'&&!c.kind&&key!=='boss'){ var __tq=Math.random(); if(__tq<0.08){ __sh=Math.round(cc.hp*0.3); } else if(__tq<0.15){ __hl=true; } else if(__tq<0.22){ __sp=true; } }   /* v209: 적 특성 패턴 — 실드·힐러·분열 */
  for(const o of formation(c.count||1)){
    let ux=clamp(x+o[0],0.7,COLS-0.7), uy=clamp(y+o[1],0.7,ROWS-0.7);
    if(!c.flying && uy>RIVER_Y0-0.2 && uy<RIVER_Y1+0.2) uy = team==='blue'? RIVER_Y1+0.25 : RIVER_Y0-0.25;
    units.push({id:uid++, key, team, c:cc, r:cc.r, x:ux, y:uy, hp:Math.round(cc.hp*__dm), maxHp:Math.round(cc.hp*__dm), shield:(cc.shield||0),   /* v894: 보호막 스폰 초기화 */ cd:0.35, swing:0, bob:Math.random()*6.28,
                target:null, spawnFx:0.45, building:c.kind==='building', life:c.life||0, dead:false,
                stun:0, slowT:0, frozenT:0, chargeT:0, charging:false, shield:__sh, healer:__hl, split:__sp, dir:team==='blue'?-Math.PI/2:Math.PI/2});
  }
  if(__sh) floats.push({dx:0,dy:0,x,y:y-0.6,txt:'실드!',t:0.8,col:'#7fe6ff',big:false}); else if(__hl) floats.push({dx:0,dy:0,x,y:y-0.6,txt:'힐러',t:0.8,col:'#8fe6a8',big:false}); else if(__sp) floats.push({dx:0,dy:0,x,y:y-0.6,txt:'분열체',t:0.8,col:'#e0a1ff',big:false});   /* v209: 특성 알림 */
  fx.push({x,y,t:0,dur:0.45,kind:'pillar',col:team==='blue'?'#9cc4ff':'#ff9d9d'});
  fx.push({x,y,t:0,dur:0.5,kind:'ring',col:team==='blue'?'#7fb0ff':'#ff9d9d'});
  addParts(x,y,8,team==='blue'?'#9cc4ff':'#ff9d9d',2.4,0.4,-30);
}
/* ---------- 타겟팅 규칙 (REA 설계도 §4) ---------- */
const enemyOf=t=>t==='blue'?'red':'blue';
function allEnemies(team){
  const et=enemyOf(team), list=[];
  for(const u of units) if(!u.dead&&u.team===et) list.push(u);
  for(const t of towers) if(!t.dead&&t.team===et) list.push(t);
  return list;
}
function acquire(u){
  const et=enemyOf(u.team);
  if(u.building){ // 캐논: 사거리 내 지상 유닛만
    let best=null,bd=1e9;
    for(const e of units){ if(e.dead||e.team!==et||e.c.flying) continue;
      const d=dist(u,e); if(d<=u.c.range+0.3&&d<bd){bd=d;best=e;} }
    return best;
  }
  let best=null,bd=1e9;
  for(const e of allEnemies(u.team)){
    if(u.c.targets==='buildings'&&!(e.isTower||e.building)) continue;   // 자이언트: 건물만
    if(!e.isTower&&e.c.flying&&!u.c.hitsAir) continue;                  // 대공 불가 유닛 처리
    const d=dist(u,e)+(e.isTower?4:0);                                  // 유닛 우선 타격
    if(d<bd){bd=d;best=e;}
  }
  if(!best){ for(const t of towers){ if(t.dead||t.team!==et) continue;
    const d=dist(u,t); if(d<bd){bd=d;best=t;} } }
  return best;
}
function nearestUnitInRange(u,range){
  const et=enemyOf(u.team); let best=null,bd=1e9;
  for(const e of units){ if(e.dead||e.team!==et) continue;
    if(e.c.flying&&(u.building||!u.c.hitsAir)) continue;
    const d=dist(u,e); if(d<=range&&d<bd){bd=d;best=e;} }
  return best;
}

/* ---------- 이동 & 다리 우회 (REA 설계도 §3) ---------- */
function moveUnit(u,dt){
  const tx=u.target.x, ty=u.target.y;
  let gx=tx, gy=ty;
  const crossing=(u.y<RIVER_MID)!==(ty<RIVER_MID);
  if(!u.c.flying&&crossing){
    let bx=BRIDGES[0]; for(let _bi=1;_bi<BRIDGES.length;_bi++){ if(Math.abs(u.x-BRIDGES[_bi])<Math.abs(u.x-bx)) bx=BRIDGES[_bi]; }   /* v844: 전체 다리 중 최근접 — 3다리 모드 오른쪽 다리 수복 */;
    if(Math.abs(u.x-bx)<0.55){ gx=bx; gy=ty; }
    else { gx=bx; gy=u.y<RIVER_MID? RIVER_Y0-0.7 : RIVER_Y1+0.7; }
  }
  const a=Math.atan2(gy-u.y,gx-u.x); u.dir=a;
  const sp=u.c.spd*(u.charging?1.7:1)*(u.slowT>0?0.55:1)*(u.warpT>0?0.7:1)*(typeof window.__raWeatherMove==='function'?window.__raWeatherMove(u):1)   /* v871: 날씨별 이동 배율 */   /* v521: 시간 감속 — 이동 30% 감소 */*(u.team==='blue'&&S.__rin==='relic_sprint'?1.15:1)*(u.team==='red'&&S.__rin==='relic_frost'?0.9:1)*(u.team==='blue'&&S.relic==='relic_speed'?1.06:1);   /* v476: 유물 바람 깃털 */   /* v297: 서리의 인장 */   /* v212: 기동의 인장 */
  let nx=u.x+Math.cos(a)*sp*dt, ny=u.y+Math.sin(a)*sp*dt;
  if(!u.c.flying&&ny>RIVER_Y0-0.25&&ny<RIVER_Y1+0.25){
    const onB=BRIDGES.some(b=>Math.abs(nx-b)<0.75);
    if(!onB){
      let bx=BRIDGES[0]; for(let _bi=1;_bi<BRIDGES.length;_bi++){ if(Math.abs(u.x-BRIDGES[_bi])<Math.abs(u.x-bx)) bx=BRIDGES[_bi]; }   /* v844: 전체 다리 중 최근접 — 3다리 모드 오른쪽 다리 수복 */;
      nx=u.x+Math.sign(bx-u.x||1)*sp*dt; ny=u.y;
    }
  }
  u.x=clamp(nx,0.6,COLS-0.6); u.y=clamp(ny,0.6,ROWS-0.6);
  if(!u.c.flying&&u.y>RIVER_Y0-1.2&&u.y<RIVER_Y1+1.2){
    u._stk=(u._stk||0)+dt; if(u._lx===undefined) u._lx=u.x;
    if(Math.abs(u.x-u._lx)>0.15){ u._stk=0; u._lx=u.x; }
    else if(u._stk>1.2){ let bb=BRIDGES[0]; for(let _bi=1;_bi<BRIDGES.length;_bi++){ if(Math.abs(u.x-BRIDGES[_bi])<Math.abs(u.x-bb)) bb=BRIDGES[_bi]; }   /* v844: 전체 다리 중 최근접 — 3다리 모드 오른쪽 다리 수복 */; u.x+=(bb>u.x?1:-1)*0.3; u._stk=0; }
  } else { u._stk=0; u._lx=undefined; }
}

/* ---------- 전투 ---------- */

/* ---------- v53: 유닛별 투사체 그래픽·사운드 ---------- */
const UMOT={_def:{},babyd:{flut:1},minions:{flut:1},cleric:{halo:1},boar:{dust:1},giant:{dust:1},valk:{dust:1},knight:{dust:1},skarmy:{dust:1}};
const TRAIL={kingshot:'rgba(255,215,94,.9)',arrow:'rgba(232,226,200,.9)',bullet:'#ffe9a8',bomb:'#ffcf7a',wizfb:'#ffb14d',dragon:'#ff9d3c',ice:'#9cdcff',cannon:'#cfd6e0',bolt:'#e8f0fa'};   /* v332: 볼트 꼬리 추가 */
const PROJ_SFX_LAUNCH={arrow:'bow',bullet:'musket',bolt:'xbow',wizfb:'firel',dragon:'firel',bomb:'toss',ice:'icel',cannon:'cannon'};   /* v321 */
/* v324: 프린세스 타워 테마 스킨 게터 — 현재 테마 전용 아트(TSPR 자동 로딩) */
function __towSkinImg(theme,isKing,team){ try{
  if(!theme) return null;
  if(isKing){ var kk=window.__KT_IM&&window.__KT_IM[theme+'_'+(team||'n')]; return (kk&&kk.complete&&kk.naturalWidth>0)?kk:null; }
  var s=TSPR['t_princess_'+theme]; return (s&&s.complete&&s.naturalWidth>0&&s.__valid!==false)?s:null; }catch(e){ return null; } }
window.__KT_IM={};['ice','lava','wasteland','abyss'].forEach(function(th){['b','r','n'].forEach(function(tm){var im=new Image();im.src='assets/ra_kt_'+th+(tm==='n'?'':'_'+tm)+'.webp?v=483';window.__KT_IM[th+'_'+tm]=im;});});   /* v483: 킹타워 테마 스킨 4지대×3톤 */
/* v324: 원소 콤보 엔진 — 4초 내 이종 원소 재적중 보너스 */
const ELEM_OF={wizard:'fire',babyd:'fire',flamer:'fire',bomber:'fire',prince:'fire',boar:'fire',boss:'fire',icem:'ice',golem:'ice',giant:'ice',musketeer:'thunder',sniper:'thunder',xbow:'thunder',minions:'thunder',lordknight:'thunder',greed:'poison',scarecrow:'poison',skarmy:'poison',thunderdrake:'thunder',duskseer:'shadow'};   /* v894: 신규 3종 원소 */
const RA_COMBOS={'fire|ice':['증발',0.25,'#ffd9a8','#ffb14d'],'ice|fire':['증발',0.25,'#ffd9a8','#ffb14d'],'fire|poison':['폭발',0.20,'#ffb14d','#ff8a3c'],'poison|fire':['폭발',0.20,'#ffb14d','#ff8a3c'],'thunder|ice':['감전',0.20,'#ffe95e','#fff2a8'],'ice|thunder':['감전',0.20,'#ffe95e','#fff2a8'],'ice|poison':['부식',0.10,'#a5e85c','#c8f09a'],'poison|ice':['부식',0.10,'#a5e85c','#c8f09a'],'thunder|poison':['격발',0.10,'#cf9dff','#ffe95e'],'poison|thunder':['격발',0.10,'#cf9dff','#ffe95e'],'thunder|fire':['융합',0.10,'#ffcf7a','#ffe08a'],'fire|thunder':['융합',0.10,'#ffcf7a','#ffe08a']};
window.__raCombo=function(el,tgt,dmg,team){
  try{
    if(!el||!tgt||tgt.dead||!tgt.key||tgt.isTower) return;
    var nowS=performance.now()/1000, prev=tgt.__lastEl;
    if(prev&&prev.el!==el&&(nowS-prev.t)<4&&(tgt.comboCd||0)<=0){
      var cb=RA_COMBOS[prev.el+'|'+el];
      if(cb){ tgt.comboCd=1.0; tgt.__lastEl=null;
        var bd=Math.max(1,Math.round((dmg||40)*cb[1]));
        dealDamage(tgt,bd,team,true);
        floats.push({dx:(Math.random()*10-5),dy:0,x:tgt.x,y:tgt.y-1.6,txt:cb[0]+' 콤보! +'+bd,t:1.0,col:cb[2],big:true});
        fx.push({x:tgt.x,y:tgt.y,t:0,dur:0.45,kind:'ring',col:cb[2]}); addParts(tgt.x,tgt.y,8,cb[3],2.6,0.5,45); sfx('spark');
        if(cb[0]==='감전') tgt.stun=Math.max(tgt.stun||0,0.4);
        if(cb[0]==='부식') tgt.slowT=Math.max(tgt.slowT||0,2);
      }
    }
    tgt.__lastEl={el:el,t:nowS};
  }catch(__ec){}
};
window.__ROCKS=[1,2].map(function(n){ var im=new Image(); im.src='assets/ra_rock_'+n+'.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; });   /* v324: 바위 이미지 로더 */
window.__FXIMG={frost:(function(){var im=new Image(); im.src='assets/ra_fx_frost.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(), crater:(function(){var im=new Image(); im.src='assets/ra_fx_crater.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(), slash360:(function(){var im=new Image(); im.src='assets/ra_fx_slash360.webp?v=469'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })()};   /* v328: 주문 지역 프리렌더 스프라이트 */
Object.assign(window.__FXIMG,{hitburst:(function(){var im=new Image(); im.src='assets/ra_fx_hit.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(),boom:(function(){var im=new Image(); im.src='assets/ra_fx_boom.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(),slash:(function(){var im=new Image(); im.src='assets/ra_fx_slash.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(),shockring:(function(){var im=new Image(); im.src='assets/ra_fx_shock.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(),heal:(function(){var im=new Image(); im.src='assets/ra_fx_heal.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(),venomfog:(function(){var im=new Image(); im.src='assets/ra_fx_venom.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })()});   /* v329: 공격·광역 이펙트 스프라이트 */
function impactProj(p,tgt){
  try{ if(p.elem&&tgt&&!tgt.dead&&tgt.key&&!tgt.isTower) window.__raCombo(p.elem,tgt,p.dmg,p.team); }catch(__ec){}
      try{ if(p.elem==='shadow'&&!p.__dotDone&&tgt&&!tgt.dead&&!tgt.isTower){ p.__dotDone=1; tgt.venT=Math.max(tgt.venT||0,2); tgt.venDps=Math.max(tgt.venDps||0,15); tgt.venAcc=0; if(tgt.curseT>0) dealDamage(tgt,Math.round(p.dmg*0.15),p.team,true); } }catch(e){}   /* v894: 그림자 예언자 도트(콤보 훅 site, 가드 중복방지) */   /* v324: 원거리 원소 콤보 */
  if(p.kind==='tornado'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.55,kind:'ring',col:'rgba(126,222,212,.8)'}); addParts(p.tx,p.ty,10,'#9fe8dc',2.6,0.5,20); sfx('thudL'); var __et=enemyOf(p.team); for(var __ui=0;__ui<units.length;__ui++){ var __tu=units[__ui]; if(!__tu||__tu.dead||__tu.team!==__et) continue; if(!p.hitsAir&&__tu.flying) continue; if(Math.hypot(__tu.x-p.tx,__tu.y-p.y)<=(p.splash||0.1)+0.35){ __tu.stun=Math.max(__tu.stun||0,0.6); floats.push({dx:0,dy:0,x:__tu.x,y:__tu.y-1.1,txt:'\uD83C\uDF2A 멈춤',t:0.6,col:'#9fe8dc',big:false}); } } }   /* v599: 폭풍 회오리 적중 — 스플래시 순간멈춤 0.6s */
  if(p.kind==='kingshot'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.35,kind:'flash'}); fx.push({x:p.tx,y:p.ty,t:0,dur:0.5,kind:'ring',col:'rgba(255,215,94,.95)'}); fx.push({x:p.tx,y:p.ty,t:0,dur:0.45,kind:'boom'}); addParts(p.tx,p.ty,14,'#ffe08a',3,0.5,40); sfx('boomL');
    const bs=S.boss;
    if(bs&&!bs.dead&&Math.hypot(bs.x-p.tx,bs.y-p.ty)<=1.3){ bs.doom=0; bs.stun=3; bs.shield=(bs.shield||0)*0.4; dealDamage(bs,250,'blue'); banner('🎯 킹샷 명중! 파멸기 캔슬 · 그로기 3s',1700); }
    return; }
  if(p.kind==='bullet'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.16,kind:'hit',tier:'s'}); addParts(p.tx,p.ty,3,'#ffe9a8',2.2,0.25,0); sfx('impact'); }
  else if(p.kind==='bolt'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.16,kind:'hit',tier:'m'}); addParts(p.tx,p.ty,2,'#d7e3f4',1.8,0.25,0); sfx('thudL'); }   /* v321 */
  else if(p.kind==='arrow'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.16,kind:'hit',tier:'s'}); sfx('thudL'); } else if(p.kind==='net'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.35,kind:'ring',col:'rgba(196,150,90,.85)'}); sfx('thudL'); }   /* v468: 그물 적중 링 */
  else if(p.kind==='bomb'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.4,kind:'boom'}); addParts(p.tx,p.ty,10,'#ffcf7a',2.8,0.5,50); S.shake=Math.max(S.shake||0,0.18); sfx('boom'); }
  else if(p.kind==='wizfb'||p.kind==='dragon'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.18,kind:'flash'}); addParts(p.tx,p.ty,7,'#ffb14d',2.4,0.4,30); sfx('fwhit');
    if(tgt&&!tgt.dead&&!tgt.isTower){ tgt.burnT=3; tgt.burnDps=22; tgt.burnAcc=0; } }
  else if(p.kind==='ice'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.3,kind:'ring',col:'rgba(156,220,255,.85)'}); addParts(p.tx,p.ty,8,'#9cdcff',2.6,0.45,40); sfx('icehit'); }
  else if(p.kind==='cannon'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.3,kind:'boom'}); addParts(p.tx,p.ty,6,'#cfd6e0',2.2,0.4,40); S.shake=Math.max(S.shake||0,0.12); sfx('boomL'); }
  if(p.kind==='cannon'||p.kind==='stone'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.5,kind:'ring',col:'rgba(214,205,190,.55)'}); }   /* v469: 착탄 포연 링 잔류 0.5s */
  else { fx.push({x:p.tx,y:p.ty,t:0,dur:0.16,kind:'hit',tier:'m',elem:(p.kind==='fireball'||p.kind==='wizfb'||p.kind==='dragon')?'fire':(p.kind==='ice'?'frost':((p.kind==='zap'||p.kind==='plasmabolt')?'thunder':undefined))}); }
}
function shoot(src,tgt,dmg,kind,splash){
  kind=kind||'arrow';
  if(src&&!src.isTower&&src.key==='mtamer') kind='tornado';   /* v599: 폭풍 조련사 전용 탄환 — 폭풍 회오리 */
  const d0=Math.hypot(tgt.x-src.x,tgt.y-src.y);
  const v=kind==='bullet'?2.75:(kind==='bolt'?3.0:(kind==='bomb'?1.45:(kind==='tornado'?1.5:2.25)));   /* v321: 볼트 최속 */
  try{ fx.push({x:src.x+(tgt.x-src.x)*0.3,y:src.y+(tgt.y-src.y)*0.3,t:0,dur:0.16,kind:'star',col:'#ffd754',n:5}); }catch(e){ }   /* v195: 포구 방향 오프셋 */
  projs.push({x:src.x, y:src.y-(src.isTower?0.8:0.3), target:tgt, tx:tgt.x, ty:tgt.y,
              spd:v, dmg, source:src, team:src.team, kind, splash:splash||0,   /* v508-camera: 투사체 출처 보존 */ slow:src.c?src.c.slow:0, hitsAir:src.c?!!src.c.hitsAir:true, fromTower:!!src.isTower, elem:ELEM_OF[src.key]||null, chain:(src.key==='thunderdrake'),   /* v894: 원소·연쇄 플래그 (이 site 보강) */   /* v405: 탄환 스플래시 비행 필터용 — 발사자 대공 여부 적재 */ elem:ELEM_OF[src.key]||null, chain:(src.key==='thunderdrake'),   /* v894: 스톰 드레이크 연쇄 플래그 */
              arc:(kind==='bomb'||kind==='cannon'), t:0, dur:Math.max(0.12,d0/v)});
  if(!src.isTower){
    var __ma=Math.atan2(tgt.y-src.y,tgt.x-src.x); 
    if(!(src.c&&src.c.kind==='building')){ src.recoilT=0.14; src.recoilA=__ma; }   /* v645: 건물 발사 반동 제외 */
    if(kind!=='arrow'&&kind!=='ice') fx.push({x:src.x+Math.cos(__ma)*0.5,y:src.y-0.3+Math.sin(__ma)*0.5,t:0,dur:0.12,kind:'muzzle',a:__ma});
    if(kind==='cannon') addParts(src.x+Math.cos(__ma)*0.5,src.y-0.5+Math.sin(__ma)*0.5,3,'#ffcf7a',2.0,0.3,-30);
    else if(kind==='bullet'||kind==='arrow') addParts(src.x+Math.cos(__ma)*0.5,src.y-0.3+Math.sin(__ma)*0.5,2,'#cfd6e0',1.0,0.35,-12);
  }
  sfx(PROJ_SFX_LAUNCH[kind]||'shoot');
}
function unitAtkFx(u,t){   // v135: 유닛별 컨셉 공격 이펙트(디펜스히어로즈식 타격 VFX) — 근접 강화·원거리 발동 액센트
  try{ if(u&&t&&u.key&&u.c&&u.c.range<=1.6&&t.key&&!t.isTower&&!t.dead) window.__raCombo(ELEM_OF[u.key]||null,t,u.c.dmg,u.team); }catch(__ec){}   /* v324: 근접 원소 콤보 */
  try{
    const k=u.key, tx=t.x, ty=t.y, melee=u.c.range<=1.6;
    if(k==='knight'&&melee){ fx.push({x:tx,y:ty,t:0,dur:0.24,kind:'ring',col:'rgba(223,232,255,.8)'}); addParts(tx,ty,4,'#dfe8ff',2.2,0.3,30); playHit('swing'); playHit('physical');   /* v517: 검 휘두름+타격 이중음 */ }
    else if(k==='giant'&&melee){ S.shake=Math.max(S.shake||0,0.10); fx.push({x:tx,y:ty,t:0,dur:0.35,kind:'ring',col:'rgba(217,185,138,.75)'}); addParts(tx,ty,7,'#d9b98a',2.6,0.5,60); playHit('cannon'); }
    else if(k==='minions'&&melee){ addParts(tx,ty,4,'#b388ff',2.2,0.35,40); playHit('physical'); }
    else if(k==='skarmy'&&melee){ addParts(tx,ty,3,'#eceff1',1.8,0.3,50); playHit('physical'); }
    else if(k==='prince'&&melee){ fx.push({x:tx,y:ty,t:0,dur:0.3,kind:'ring',col:'rgba(255,213,79,.9)'}); addParts(tx,ty,6,'#ffd54f',2.8,0.45,40); if(u.charging) S.shake=Math.max(S.shake||0,0.08); playHit('swing'); playHit('physical');   /* v517 */ }
    else if(k==='valk'&&melee){ fx.push({x:tx,y:ty,t:0,dur:0.35,kind:'slash360'}); addParts(tx,ty,5,'#ffb74d',2.4,0.4,40); playHit('cannon'); }   /* v469: 360도 도끼 참격 스프라이트 */
    else if(k==='boar'&&melee){ addParts(tx,ty,6,'#e0c9a6',2.4,0.4,50); S.shake=Math.max(S.shake||0,0.05); playHit('cannon'); }
    else if(k==='flamer'){ fx.push({x:tx,y:ty,t:0,dur:0.38,kind:'flamegrow'}); addParts(tx,ty,4,'#ff9d3c',2.2,0.35,-60); addParts(tx,ty,2,'#ffd54f',1.6,0.3,-90); playHit('flame'); }   /* v322: 화염방사병 — 커지는 화염(속사라 경량) */
    else if(k==='lordknight'&&melee){ fx.push({x:tx,y:ty,t:0,dur:0.32,kind:'ring',col:'rgba(255,213,79,.9)'}); fx.push({x:tx,y:ty,t:0.06,dur:0.32,kind:'ring',col:'rgba(207,109,245,.75)'}); addParts(tx,ty,7,'#ffd54f',2.8,0.45,50); S.shake=Math.max(S.shake||0,0.12); playHit('boss'); }   /* v322: 기사단장 — 에픽 광역 일격 */
    else if(k==='greed'&&melee){ fx.push({x:tx,y:ty,t:0,dur:0.22,kind:'slash',col:'rgba(207,109,245,.85)',a:Math.atan2(ty-u.y,tx-u.x)}); addParts(tx,ty,4,'#cf6df5',2.0,0.32,30); playHit('physical'); }   /* v322: 탐욕 정령 — 보라 잔상 베기 */
    else if(k==='golem'&&melee){ S.shake=Math.max(S.shake||0,0.20); fx.push({x:tx,y:ty,t:0,dur:0.4,kind:'ring',col:'rgba(140,220,255,.8)'}); addParts(tx,ty,9,'#8cdcff',3.0,0.55,70); playHit('cannon'); }   /* v322: 수정 골렘 — 수정 파편 강타 */
    else if(k==='scarecrow'&&melee){ addParts(tx,ty,3,'#d9c46b',1.8,0.35,60); playHit('physical'); }   /* v322: 허수아비 — 짚 파편 */
    else if(k==='musketeer'&&!melee){ addParts(u.x,u.y-0.3,2,'#ffe9a8',1.6,0.2,-10); playHit('bow'); }   /* v517: 머스켓 발화음 */
    else if(k==='sniper'&&!melee){ fx.push({x:u.x,y:u.y-0.3,t:0,dur:0.12,kind:'flash'}); addParts(u.x,u.y-0.3,3,'#9cdcff',1.8,0.25,0); playHit('bow'); }   /* v517: 저격총발은 bow 클릭 대신 cannon 소형이 낫다 — 유지 후 아래 교체 */
    else if(k==='wizard'&&!melee){ fx.push({x:u.x,y:u.y-0.3,t:0,dur:0.15,kind:'ring',col:'rgba(255,177,77,.8)'}); playHit('magic'); }   /* v517 */
    else if(k==='babyd'&&!melee){ addParts(u.x,u.y-0.35,3,'#ff9d3c',1.8,0.3,-10); }
    else if(k==='icem'&&!melee){ fx.push({x:u.x,y:u.y-0.3,t:0,dur:0.2,kind:'ring',col:'rgba(156,220,255,.8)'}); playHit('magic'); }   /* v517 */
    else if(k==='cleric'){ fx.push({x:u.x,y:u.y-0.3,t:0,dur:0.3,kind:'ring',col:'rgba(125,255,168,.7)'}); }
  }catch(e){}
}
function hitTarget(u,t,dm){ try{ if(u&&u.team==='blue'&&u.key) DPSW.acc[u.key]=(DPSW.acc[u.key]||0)+dm; }catch(e){}   /* v148: 피해 귀속 */
  dm=dm||u.c.dmg; unitAtkFx(u,t);
  if(u.c.range>1.6){ const __pk=(u.key==='musketeer'||u.key==='sniper')?'bullet':(u.key==='xbow'?'bolt':(u.key==='wizard'?'wizfb':(u.key==='bomber'?'bomb':(u.key==='babyd'?'dragon':(u.key==='icem'?'ice':(u.key==='netter'?'net':(u.key==='catapult'?'stone':'arrow'))))))); shoot(u,t,dm,__pk,u.c.splash); }   /* v321: 석궁병 볼트 컨셉 탄환 */
  else { dealDamage(t,dm,u.team,false,u); fx.push({x:t.x,y:t.y,t:0,dur:0.18,kind:'hit',tier:(u.key==='boss'||(t.maxHp||0)>=3000)?'crit':'m'}); try{ if(u.key==='boss'||(t.maxHp||0)>=3000){ window.__raHitstop=Math.max(window.__raHitstop||0,0.08); S.shake=Math.max(S.shake||0,0.25); addParts(t.x,t.y,(u.key==='boss'?9:6),u.team==='blue'?'#ffe08a':'#ffb3b3',3.4,0.42,0,true); } }catch(__e928){}   /* v928: 크리티컬 히트스톱+스파크 */ fx.push({x:t.x,y:t.y,t:0,dur:0.16,kind:'slash',boss:u.key==='boss',a:Math.atan2(t.y-u.y,t.x-u.x),col:u.team==='blue'?'rgba(159,201,255,.95)':'rgba(255,150,150,.95)'}); addParts(t.x,t.y,3,'#fff2c8',2.0,0.25,0); playHit('physical');
    if(u.c.splash){ for(const s2 of units){ if(s2.dead||s2.team===u.team||s2===t||(s2.flying&&!u.c.hitsAir)) continue;   /* v405: 근접 스플래시 비행 필터 — 대공 불가 공격자 파장은 공중 무피해 */
      if(Math.hypot(s2.x-t.x,s2.y-t.y)<=u.c.splash) dealDamage(s2,Math.round(dm*0.6),u.team,false,u); } } }
    if(u.key==='buzzer'){ fx.push({x:u.x,y:u.y,t:0,dur:0.4,kind:'boom'}); fx.push({x:u.x,y:u.y,t:0,dur:0.35,kind:'ring',col:'rgba(170,255,120,.8)'}); addParts(u.x,u.y,10,'#b6ff6e',2.6,0.4,40); S.shake=0.15; sfx('boom'); for(const s3 of units){ if(s3.dead||s3.team===u.team||s3===t) continue; if(Math.hypot(s3.x-u.x,s3.y-u.y)<=1.6) dealDamage(s3,Math.round(dm*0.5),u.team,false,u); } killUnit(u,true); }   /* v411: 자폭 벌레 — 최초 타격 시 광역 폭발·소멸(직격 100%+주변 50%) */
}

try{ if(typeof Image!=='undefined'){ window.__raTornadoImg=new Image(); window.__raTornadoImg.src='assets/ra_fx_tornado.webp?v=599'; } }catch(e){}   /* v599: 폭풍 회오리 전용 아트(jsdom 게이트 Image 가드) */

/* ================= v648: C1 일일 3과제 ================= */
try{ (function(){
  var KEY='ra_daily_v2';
  function today(){ var d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
  var DEF=[{id:'play',name:'전투 2판',icon:'⚔',t:2},{id:'spell',name:'주문 3회',icon:'✨',t:3},{id:'crown',name:'왕관 2개',icon:'👑',t:2}];
  function load(){ var o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){ o=null; }
    if(!o||o.d!==today()||!o.q){ o={d:today(),q:{play:0,spell:0,crown:0},claimed:0}; save(o); }
    DEF.forEach(function(x){ if(typeof o.q[x.id]!=='number') o.q[x.id]=0; });
    return o; }
  function save(o){ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} }
  function done(o){ return DEF.every(function(x){ return o.q[x.id]>=x.t; }); }
  function grant(o){
    if(o.claimed||!done(o)) return false;   /* v648: 전 항목 달성 전 지급 금지 */
    o.claimed=1; save(o);
    try{ var tr=Math.max(0,parseInt(localStorage.getItem('ra_trophies_v1')||'0',10)||0)+5; localStorage.setItem('ra_trophies_v1',String(tr)); }catch(e){}
    try{ if(typeof spState==='function'&&typeof spSave==='function'){ var st=spState(); st.sp=(st.sp||0)+1; st.total=(st.total||0)+1; spSave(st); localStorage.setItem('ra_sp_gain_v1','1'); } }catch(e){}
    try{ banner('🎯 오늘의 과제 완료! 트로피 +5 · SP +1',2600); sfx('crown'); }catch(e){}
    return true;
  }
  window.__dqb=function(){   /* 전투 종료 1회 기록 */
    var S0=(typeof S!=='undefined')?S:null; if(!S0||S0.__dqbDone) return; S0.__dqbDone=1;
    var o=load();
    o.q.play=Math.min(99,o.q.play+1);
    o.q.spell=Math.min(99,o.q.spell+((S0.spells&&S0.spells.blue)||0));
    o.q.crown=Math.min(99,o.q.crown+((S0.crowns&&S0.crowns.blue)||0));
    save(o); grant(o); paint(); paintResult();
  };
  function row(x,o){
    var v=Math.min(x.t,o.q[x.id]), pct=Math.round(v/x.t*100), fin=v>=x.t;
    return '<div style="display:flex;align-items:center;gap:6px;margin-top:4px">'
      +'<span style="width:13px;text-align:center;font-size:11px">'+x.icon+'</span>'
      +'<span style="flex:0 0 62px;font-size:10.5px;color:'+(fin?'#8fe0a8':'#c3d2f2')+';white-space:nowrap">'+x.name+'</span>'
      +'<span style="flex:1;height:6px;background:rgba(255,255,255,.10);border-radius:4px;overflow:hidden"><span style="display:block;height:100%;width:'+pct+'%;background:'+(fin?'#67d98a':'#f7c531')+'"></span></span>'
      +'<b style="font-size:10px;color:'+(fin?'#8fe0a8':'#dfe8ff')+';white-space:nowrap">'+v+'/'+x.t+'</b></div>';
  }
  function paint(){
    var o=load(), el=document.getElementById('dq-card');
    var st=document.getElementById('screen-title'); if(!st) return;
    if(!el){ el=document.createElement('div'); el.id='dq-card';
      el.style.cssText='margin:8px auto 0;width:100%;max-width:320px;padding:7px 10px 8px;border-radius:11px;background:rgba(14,22,40,.86);border:1px solid rgba(255,179,0,.30);text-align:left';
      var ta=document.getElementById('title-actions'); if(ta&&ta.parentNode) ta.parentNode.insertBefore(el,ta.nextSibling); else st.appendChild(el); }
    var all=done(o);
    el.innerHTML='<div style="font-family:Jua,sans-serif;font-size:12px;color:#f7c531;display:flex;justify-content:space-between;align-items:center">'
      +'<span>🎯 오늘의 과제</span><span style="font-size:9.5px;color:'+(o.claimed?'#8fe0a8':'#a9bce6')+'">'+(o.claimed?'완료 · 보상 지급됨':'보상 트로피 +5 · SP +1')+'</span></div>'
      +DEF.map(function(x){ return row(x,o); }).join('')
      +(all&&!o.claimed?'<div style="font-size:10px;color:#8fe0a8;margin-top:5px">✅ 전부 완료 — 다음 판 종료 시 보상 지급</div>':'');
  }
  function paintResult(){
    var ov=document.getElementById('overlay-result'); if(!ov||ov.classList.contains('hidden')) return;
    var o=load(), anchor=document.getElementById('rt-tags')||document.getElementById('rt-brief'); if(!anchor) return;
    var el=document.getElementById('rt-daily');
    if(!el){ el=document.createElement('div'); el.id='rt-daily'; anchor.parentNode.insertBefore(el,anchor.nextSibling); }
    el.innerHTML='<div style="font-size:10px;color:#a9bce6;margin-top:6px;text-align:left">🎯 오늘의 과제 '
      +DEF.map(function(x){ var v=Math.min(x.t,o.q[x.id]); return x.icon+v+'/'+x.t; }).join(' · ')
      +' <b style="color:'+(o.claimed?'#8fe0a8':'#ffd76a')+'">'+(o.claimed?'보상 완료':'')+'</b></div>';
  }
  window.__dqPaint=paint; window.__dqLoad=load;
  try{ setInterval(function(){ paint(); paintResult(); },900); }catch(e){}
  try{ document.addEventListener('ra-diff-changed',function(){ setTimeout(paint,60); }); }catch(e){}
  try{ paint(); }catch(e){}
})(); }catch(e){}

/* ================= v650: C3 카드 숙련도 배지(표시 전용) ================= */
try{ (function(){
  var KEY='ra_carduse_v1', TIERS=[10,50,200];
  function load(){ try{ var o=JSON.parse(localStorage.getItem(KEY)||'{}'); return (o&&typeof o==='object')?o:{}; }catch(e){ return {}; } }
  function save(o){ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} }
  function tier(n){ return n>=200?3:(n>=50?2:(n>=10?1:0)); }
  function badge(n){ var t=tier(n); if(!t) return ''; var m=['','🥉','🥈','🥇'][t];
    return '<span class="ra-mas" title="숙련 '+n+'판 · '+TIERS[t-1]+'판 달성" style="display:inline-block;margin-left:3px;font-size:9px;line-height:1;vertical-align:middle">'+m+'</span>'; }
  window.__raUse=function(k,n){ if(!k) return; var o=load(); o[k]=(o[k]||0)+(n||1); save(o); };
  window.__raUseGet=function(k){ var o=load(); return o[k]||0; };
  window.__raUseTier=tier;
  window.__raMasPaint=function(){ try{
    if(typeof cardEls!=='undefined'&&cardEls&&cardEls.length){ cardEls.forEach(function(c){
      var nm=c.querySelector('.nm'); if(!nm) return; var __kb=window.__raNK||(window.__raNK=(function(){ var m={}; for(var kk in CARDS){ m[CARDS[kk].name]=kk; } return m; })());
      var k=__kb[nm.textContent.trim()]; if(!k) return;   /* v650b: 카드명→키 매핑(독 타일은 한글 이름만 노출) */
      var t=tier(load()[k]||0), b=c.querySelector('.ra-mas');
      if(!t){ if(b) b.remove(); return; }
      if(!b){ var sp=document.createElement('span'); sp.className='ra-mas'; sp.style.cssText='position:absolute;top:1px;right:2px;font-size:10px;line-height:1'; c.appendChild(sp); b=sp; if(getComputedStyle(c).position==='static') c.style.position='relative'; }
      b.textContent=['','🥉','🥈','🥇'][t]; b.title='숙련 '+((load()[k])||0)+'판';
    }); }
    var cx=document.querySelectorAll('#codex .cx');
    if(cx.length&&window.__N2K){ cx.forEach(function(el){
      var nm=el.querySelector('.n'); if(!nm) return; var k=window.__N2K[(nm.textContent||'').trim()]; if(!k) return;
      var t=tier(load()[k]||0), b=el.querySelector('.ra-mas');
      if(!t){ if(b) b.remove(); return; }
      if(!b){ b=document.createElement('span'); b.className='ra-mas'; b.style.cssText='margin-left:3px;font-size:10px'; nm.appendChild(b); }
      b.textContent=['','🥉','🥈','🥇'][t];
    }); }
  }catch(e){} };
  try{ setInterval(function(){ window.__raMasPaint(); },1200); }catch(e){}
  try{ window.__raMasPaint(); }catch(e){}
})(); }catch(e){}
