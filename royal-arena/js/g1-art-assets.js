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
  archers:  {name:'궁수',     emoji:'🏹', cost:3, count:2, hp:260,  dmg:45,  hs:1.2, range:5.0, spd:1.2, flying:false, hitsAir:true,  targets:'any',       r:0.40, desc:'2명 · 대공 원거리'},
  giant:    {name:'자이언트', emoji:'🗿', cost:5, count:1, hp:4200, dmg:130, hs:1.5, range:1.0, spd:0.9, flying:false, hitsAir:false, targets:'buildings', r:0.65, desc:'건물만 공격 탱커'},
  minions:  {name:'미니언',   emoji:'👾', cost:3, count:3, hp:200,  dmg:45,  hs:1.0, range:0.8, spd:1.8, flying:true,  hitsAir:true,  targets:'any',       r:0.38, desc:'공중 유닛 3마리'},
  musketeer:{name:'머스키타', emoji:'🔫', cost:4, count:1, hp:720,  dmg:110, hs:1.1, range:6.5, spd:1.2, flying:false, hitsAir:true,  targets:'any',       r:0.42, desc:'장거리 속사 · 대공'},
  fireball: {name:'파이어볼', emoji:'🔥', cost:4, kind:'spell', dmg:300, towerDmg:110, radius:2.2, desc:'광역 폭발 주문'},
  skarmy:   {name:'해골군단', emoji:'💀', cost:3, count:9, hp:96,   dmg:40,  hs:1.0, range:0.7, spd:1.8, flying:false, hitsAir:false, targets:'any',       r:0.32, desc:'9마리 떼전술'},
  cannon:   {name:'캐논',     emoji:'💣', cost:3, kind:'building', count:1, hp:800, dmg:85, hs:0.9, range:5.5, hitsAir:false, targets:'ground', r:0.70, life:30, splash:1.3, desc:'지상 포탑 30초 · 원형 포격'},
  wizard:   {name:'마법사',   emoji:'🔮', cost:5, count:1, hp:960,  dmg:150, hs:1.4, range:5.0, spd:1.0, flying:false, hitsAir:true,  targets:'any',       r:0.45, splash:1.5, desc:'광역 폭발 · 대공'},
  sniper:   {name:'저격수',   emoji:'🎯', cost:4, count:1, hp:480,  dmg:260, hs:2.6, range:8.5, spd:1.1, flying:false, hitsAir:true,  targets:'any',       r:0.42, desc:'최장 사거리 일격'},
  prince:   {name:'프린스',   emoji:'🐎', cost:5, count:1, hp:2400, dmg:180, hs:1.4, range:1.0, spd:1.3, flying:false, hitsAir:false, targets:'any',       r:0.55, charge:true, desc:'돌진 후 피해 2배'},
  zap:      {name:'번개',     emoji:'⚡', cost:3, kind:'spell', dmg:140, towerDmg:40, radius:1.6, stun:0.8, desc:'기절 0.8초+번개 폭풍 3.5초'}   /* v408: 지속 번개 존 리워드(1안) — 코스트 2→3, 틱 6dps+진입 미니기절 0.3s */,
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
  fort:     {name:'최전방 요새', emoji:'🏰', cost:5, kind:'building', count:1, hp:2600, dmg:45, hs:1.8, range:4.5, hitsAir:true, targets:'any', r:0.75, life:40, desc:'트레이드오프 — 견고한 방벽·약한 화력'},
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
const DECK=['knight','archers','giant','minions','musketeer','fireball','skarmy','cannon','wizard','sniper','prince','zap','valk','bomber','babyd','cleric','boar','icem','meteor','blizzard','greed','glass','fort','lordknight','xbow','healwind','flamer','golem','scarecrow','plasma','venom','shock','netter','buzzer','batqueen','catapult'];   /* v411: 신규 4종 — 그물·자폭·소환사·투석 */   /* v214: 29종 — 화염방사병·수정 골렘·허수아비 */   /* v324: 주문 3종 추가 — 32종 */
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
    bush:'#3a3a6e',flower:'#9f8fff',stone:'#5a5f7d',stoneHi:'#767c9d',stoneEdge:'rgba(20,20,45,.6)',amb:null}
};
const RARC={c:['#8fa6bd','#4a5f85','#22304f'], r:['#e8b053','#916022','#4e2f10'], e:['#cf6df5','#7233a8','#2e1150']};
const RKEY={giant:'r',musketeer:'r',wizard:'r',fireball:'r',sniper:'r',prince:'e',zap:'e',valk:'r',babyd:'r',cleric:'e',boar:'r',icem:'r'};
const RAR={knight:'c',archers:'c',minions:'c',cannon:'c',zap:'c',giant:'r',musketeer:'r',fireball:'r',wizard:'r',sniper:'r',skarmy:'e',prince:'e',valk:'r',bomber:'c',babyd:'r',cleric:'e',boar:'r',icem:'r'};
const ART={knight:"assets/img_017.webp",archers:"assets/img_018.webp",giant:"assets/img_019.webp",minions:"assets/img_020.webp",musketeer:"assets/img_021.webp",fireball:"assets/img_022.webp",skarmy:"assets/img_023.webp",cannon:"assets/img_024.webp",wizard:"assets/img_025.webp",sniper:"assets/img_026.webp",prince:"assets/img_027.webp",zap:"assets/img_028.webp",boss:"assets/img_029.webp",valk:"assets/ra_card_valk.webp",cleric:"assets/ra_card_cleric.webp",icem:"assets/ra_card_icem.webp",bomber:"assets/ra_card_bomber.webp",boar:"assets/ra_card_boar.webp",babyd:"assets/ra_card_babyd.webp"};   /* v299: 신규 유닛 카드 아트 */


'use strict';
const ART_SPR={knight:"assets/img_030.webp",archers:"assets/img_031.webp",giant:"assets/img_032.webp",minions:"assets/img_033.webp",musketeer:"assets/img_034.webp",wizard:"assets/img_035.webp",skarmy:"assets/img_036.webp",prince:"assets/img_037.webp",sniper:"assets/img_038.webp",cannon:"assets/img_039.webp"};


'use strict';
const ART_TOW={t_princess_b:"assets/img_040.webp",t_princess_r:"assets/img_041.webp",t_king_b:"assets/img_042.webp",t_king_r:"assets/img_043.webp",t_rubble:"assets/img_044.webp",t_princess_lava:"assets/ra_tow_princess_lava.webp",t_princess_ice:"assets/ra_tow_princess_ice.webp",t_princess_wasteland:"assets/ra_tow_princess_wasteland.webp",t_princess_abyss:"assets/ra_tow_princess_abyss.webp"};   /* v324: 프린세스 타워 테마 스킨 */
const ART_NEW={valk:"assets/img_045.webp",bomber:"assets/img_046.webp",babyd:"assets/img_047.webp",cleric:"assets/img_048.webp",boar:"assets/img_049.webp",icem:"assets/img_050.webp",lordknight:"assets/ra_card_lordknight.webp",scarecrow:"assets/ra_card_scarecrow.webp",meteor:"assets/ra_card_meteor.webp",blizzard:"assets/ra_card_blizzard.webp",greed:"assets/ra_card_greed.webp",glass:"assets/ra_card_glass.webp",fort:"assets/ra_card_fort.webp",xbow:"assets/ra_card_xbow.webp",healwind:"assets/ra_card_healwind.webp",flamer:"assets/ra_card_flamer.webp",golem:"assets/ra_card_golem.webp",plasma:"assets/ra_card_plasma.webp",venom:"assets/ra_card_venom.webp",shock:"assets/ra_card_shock.webp",netter:"assets/ra_card_netter.webp?v=411",buzzer:"assets/ra_card_buzzer.webp?v=411",batqueen:"assets/ra_card_batqueen.webp?v=411",catapult:"assets/ra_card_catapult.webp?v=411"}   /* v411: 신규 4종 카드 아트 */;   /* v300: 이모지 카드 아트 + 무프레임 재생성 */


'use strict';
const ART_SPR_NEW={valk:"assets/img_051.webp",bomber:"assets/img_052.webp",babyd:"assets/img_053.webp",cleric:"assets/img_054.webp",boar:"assets/img_055.webp",icem:"assets/img_056.webp",xbow:"assets/ra_spr_xbow.webp",flamer:"assets/ra_spr_flamer.webp",golem:"assets/ra_spr_golem.webp",greed:"assets/ra_spr_greed.webp",lordknight:"assets/ra_spr_lordknight.webp",scarecrow:"assets/ra_spr_scarecrow.webp",fort:"assets/ra_spr_fort.webp",glass:"assets/ra_spr_glass.webp"};   /* v304: 확장 유닛 필드 스프라이트 */
for(const nk in ART_NEW) ART[nk]=ART_NEW[nk];
for(const nk in ART_SPR_NEW) ART_SPR[nk]=ART_SPR_NEW[nk];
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
const ART_PROJ={fireball:"assets/img_071.webp",zap:"assets/img_072.webp","arrow":"assets/img_073.webp","bullet":"assets/img_074.webp","bomb":"assets/img_075.webp","wizfb":"assets/img_076.webp","dragon":"assets/img_077.webp","ice":"assets/img_078.webp","cannon":"assets/img_079.webp",bolt:"assets/ra_proj_bolt.webp",kingshot:"assets/ra_proj_kingshot.webp"};   /* v334: 석궁 볼트·킹샷 스프라이트 — 캔버스 폴백 해소(화풍 통일) */


'use strict';
const ART_PARTS={wizard_head:"assets/img_080.webp",valk_head:"assets/img_081.webp",sniper_head:"assets/img_082.webp",skarmy_head:"assets/img_083.webp",prince_head:"assets/img_084.webp",musketeer_head:"assets/img_085.webp",minions_head:"assets/img_086.webp",knight_head:"assets/img_087.webp",icem_head:"assets/img_088.webp",giant_head:"assets/img_089.webp",cleric_head:"assets/img_090.webp",boss_head:"assets/img_091.webp",bomber_head:"assets/img_092.webp",boar_head:"assets/img_093.webp",babyd_head:"assets/img_094.webp",archers_head:"assets/img_095.webp",archers_arm:"assets/img_096.webp",archers_leg:"assets/img_097.webp",arrow:"assets/img_098.webp",boar_leg:"assets/img_099.webp",bomber_arm:"assets/img_100.webp",bomber_leg:"assets/img_101.webp",boss_arm:"assets/img_102.webp",boss_leg:"assets/img_103.webp",cleric_arm:"assets/img_104.webp",cleric_leg:"assets/img_105.webp",giant_arm:"assets/img_106.webp",giant_leg:"assets/img_107.webp",icem_arm:"assets/img_108.webp",icem_leg:"assets/img_109.webp",knight_arm:"assets/img_110.webp",knight_leg:"assets/img_111.webp",musketeer_arm:"assets/img_112.webp",musketeer_leg:"assets/img_113.webp",prince_arm:"assets/img_114.webp",prince_leg:"assets/img_115.webp",skarmy_arm:"assets/img_116.webp",skarmy_leg:"assets/img_117.webp",sniper_arm:"assets/img_118.webp",sniper_leg:"assets/img_119.webp",valk_arm:"assets/img_120.webp",valk_leg:"assets/img_121.webp",w_axe:"assets/img_122.webp",w_bomb:"assets/img_123.webp",w_bow:"assets/img_124.webp",w_dagger:"assets/img_125.webp",w_greatsword:"assets/img_126.webp",w_musket:"assets/img_127.webp",w_sniper:"assets/img_128.webp",w_staff:"assets/img_129.webp",w_sword:"assets/img_130.webp",wing_babyd:"assets/img_131.webp",wing_minion:"assets/img_132.webp",wizard_arm:"assets/img_133.webp",wizard_leg:"assets/img_134.webp"};


'use strict';
const ART_CORE={archers:"assets/img_135.webp",babyd:"assets/img_136.webp",boar:"assets/img_137.webp",bomber:"assets/img_138.webp",boss:"assets/img_139.webp",cleric:"assets/img_140.webp",giant:"assets/img_141.webp",icem:"assets/img_142.webp",knight:"assets/img_143.webp",minions:"assets/img_144.webp",musketeer:"assets/img_145.webp",prince:"assets/img_146.webp",skarmy:"assets/img_147.webp",sniper:"assets/img_148.webp",valk:"assets/img_149.webp",wizard:"assets/img_150.webp",netter:"assets/ra_spr_netter.webp?v=411",buzzer:"assets/ra_spr_buzzer.webp?v=411",batqueen:"assets/ra_spr_batqueen.webp?v=411",catapult:"assets/ra_spr_catapult.webp?v=411"}   /* v411: 신규 본체 */;


'use strict';
const ART_FRAMES={knight_idle:"assets/img_151.webp",knight_atk:"assets/img_152.webp",prince_idle:"assets/img_153.webp",prince_atk:"assets/img_154.webp",valk_idle:"assets/img_155.webp",valk_atk:"assets/img_156.webp",skarmy_idle:"assets/img_157.webp",skarmy_atk:"assets/img_158.webp",archers_idle:"assets/img_159.webp",archers_atk:"assets/img_160.webp",musketeer_idle:"assets/img_161.webp",musketeer_atk:"assets/img_162.webp",sniper_idle:"assets/img_163.webp",sniper_atk:"assets/img_164.webp",wizard_idle:"assets/img_165.webp",wizard_atk:"assets/img_166.webp",cleric_idle:"assets/img_167.webp",cleric_atk:"assets/img_168.webp",icem_idle:"assets/img_169.webp",icem_atk:"assets/img_170.webp",bomber_idle:"assets/img_171.webp",bomber_atk:"assets/img_172.webp",giant_idle:"assets/img_173.webp",giant_atk:"assets/img_174.webp",boar_idle:"assets/img_175.webp",boar_atk:"assets/img_176.webp",minions_idle:"assets/img_177.webp",minions_atk:"assets/img_178.webp",babyd_idle:"assets/img_179.webp",babyd_atk:"assets/img_180.webp",boss_idle:"assets/img_181.webp",boss_atk:"assets/ra_frame_boss_atk.webp",boss_sky_atk1:"assets/ra_boss_sky_atk1.webp",boss_sky_atk2:"assets/ra_boss_sky_atk2.webp",boss_sky_atk3:"assets/ra_boss_sky_atk3.webp",boss_tomb_atk1:"assets/ra_boss_tomb_atk1.webp",boss_tomb_atk2:"assets/ra_boss_tomb_atk2.webp",boss_tomb_atk3:"assets/ra_boss_tomb_atk3.webp",boss_divine_atk1:"assets/ra_boss_divine_atk1.webp",boss_divine_atk2:"assets/ra_boss_divine_atk2.webp",boss_divine_atk3:"assets/ra_boss_divine_atk3.webp",boss_abyss_atk1:"assets/ra_boss_abyss_atk1.webp",boss_abyss_atk2:"assets/ra_boss_abyss_atk2.webp",boss_abyss_atk3:"assets/ra_boss_abyss_atk3.webp",cleric_atk2:"assets/ra_pose_cleric_1.webp",cleric_atk3:"assets/ra_pose_cleric_2.webp",icem_atk2:"assets/ra_pose_icem_1.webp",icem_atk3:"assets/ra_pose_icem_2.webp",babyd_atk2:"assets/ra_pose_babyd_1.webp",babyd_atk3:"assets/ra_pose_babyd_2.webp",knight_walk:"assets/ra_walk_knight.webp",prince_walk:"assets/ra_walk_prince.webp",valk_walk:"assets/ra_walk_valk.webp",skarmy_walk:"assets/ra_walk_skarmy.webp",archers_walk:"assets/ra_walk_archers.webp",musketeer_walk:"assets/ra_walk_musketeer.webp",sniper_walk:"assets/ra_walk_sniper.webp",wizard_walk:"assets/ra_walk_wizard.webp",cleric_walk:"assets/ra_walk_cleric.webp",icem_walk:"assets/ra_walk_icem.webp",bomber_walk:"assets/ra_walk_bomber.webp",giant_walk:"assets/ra_walk_giant.webp",boar_walk:"assets/ra_walk_boar.webp",flamer_walk:"assets/ra_walk_flamer.webp",xbow_walk:"assets/ra_walk_xbow.webp",golem_walk:"assets/ra_walk_golem.webp",greed_walk:"assets/ra_walk_greed.webp",lordknight_walk:"assets/ra_walk_lordknight.webp",scarecrow_walk:"assets/ra_walk_scarecrow.webp",xbow_idle:"assets/ra_spr_xbow.webp",xbow_atk:"assets/ra_fat_xbow.webp",flamer_idle:"assets/ra_spr_flamer.webp",flamer_atk:"assets/ra_fat_flamer.webp",golem_idle:"assets/ra_spr_golem.webp",golem_atk:"assets/ra_fat_golem.webp",greed_idle:"assets/ra_spr_greed.webp",greed_atk:"assets/ra_fat_greed.webp",lordknight_idle:"assets/ra_spr_lordknight.webp",lordknight_atk:"assets/ra_fat_lordknight.webp",scarecrow_idle:"assets/ra_spr_scarecrow.webp",scarecrow_atk:"assets/ra_fat_scarecrow.webp",fort_idle:"assets/ra_spr_fort.webp",glass_idle:"assets/ra_spr_glass.webp",netter_idle:"assets/ra_spr_netter.webp?v=411",netter_atk:"assets/ra_atk_netter.webp?v=411",netter_walk:"assets/ra_walk_netter.webp?v=411",netter_atk2:"assets/ra_pose_netter_1.webp",netter_atk3:"assets/ra_pose_netter_2.webp",buzzer_idle:"assets/ra_spr_buzzer.webp?v=411",buzzer_walk:"assets/ra_walk_buzzer.webp?v=411",buzzer_atk:"assets/ra_atk_buzzer.webp",buzzer_atk2:"assets/ra_pose_buzzer_1.webp",buzzer_atk3:"assets/ra_pose_buzzer_2.webp",batqueen_idle:"assets/ra_spr_batqueen.webp?v=411",batqueen_atk:"assets/ra_atk_batqueen.webp?v=411",batqueen_walk:"assets/ra_walk_batqueen.webp?v=411",batqueen_atk2:"assets/ra_pose_batqueen_1.webp",batqueen_atk3:"assets/ra_pose_batqueen_2.webp",catapult_idle:"assets/ra_spr_catapult.webp?v=411"}   /* v411: 신규 포즈 세트 — 자폭 벌레 atk는 폭발 fx 대체 */;   /* v304: 확장 유닛 포즈 */   /* v303: 이동 포즈 */   /* v302: 공격 3단 포즈(경년·타격·마무리) */   /* v302: 공격 시퀀스 포즈 */   /* v299: 보스 공격 프레임 */


'use strict';
(function(){function __ac(){for(const kk in ART_CORE){const im=SPR[kk];if(!im)continue;im.addEventListener('load',function(){try{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4){if(d[i]>10)n++;}im.__valid=n>40;}catch(e){}});im.src=ART_CORE[kk];}}if(document.readyState==='complete') try{__ac();}catch(e){} else window.addEventListener('load',__ac);})();const RIG_RATIO={"knight":{"kind":"humanoid","p1":1.143,"p2":0.798,"p3":0.845},"prince":{"kind":"mounted","p1":0.825,"p2":0.448,"p3":0.234},"valk":{"kind":"humanoid","p1":0.918,"p2":0.735,"p3":0.663},"skarmy":{"kind":"humanoid","p1":0.985,"p2":0.836,"p3":1.03},"archers":{"kind":"humanoid","p1":1.266,"p2":0.872,"p3":0.574},"musketeer":{"kind":"humanoid","p1":0.97,"p2":0.683,"p3":0.545},"sniper":{"kind":"humanoid","p1":0.697,"p2":0.934,"p3":0.697},"wizard":{"kind":"humanoid","p1":1.655,"p2":0.691,"p3":0.582},"cleric":{"kind":"humanoid","p1":1.436,"p2":0.864,"p3":0.418},"icem":{"kind":"humanoid","p1":1.336,"p2":0.727,"p3":0.491},"bomber":{"kind":"humanoid","p1":1.076,"p2":0.823,"p3":0.899},"giant":{"kind":"humanoid","p1":1.124,"p2":0.91,"p3":0.607},"boar":{"kind":"boar","p1":0.0,"p2":0.337,"p3":0.331},"minions":{"kind":"flyer","p1":0.879,"p2":0.0,"p3":0.766},"babyd":{"kind":"flyer","p1":0.559,"p2":0.0,"p3":0.793},"boss":{"kind":"humanoid","p1":1.16,"p2":0.681,"p3":0.326}};const RIG_R=k=>(RIG_RATIO[k]||{p1:0.5,p2:0.5});const WEMBED={knight:1,prince:1,valk:1,skarmy:1,archers:1,musketeer:1,sniper:1,wizard:1,cleric:1,icem:1,bomber:1,boss:1};const FRAMES={};if(typeof ART_FRAMES!=='undefined'){for(const kk in ART_FRAMES){const im=new Image();im.src=ART_FRAMES[kk];FRAMES[kk]=im;im.onload=function(){try{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let a=0;for(let i=3;i<d.length;i+=4)a+=d[i];im.__valid=a>0;}catch(e){im.__valid=false;}};}}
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
const ELX_MAX=10;   /* v326: 엘릭서 맥스 상수화 — 확장 시 이 값 1곳만 변경(게이지·AI·만원 UX 전파) */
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
    if(type==='physical'){   /* 밴드패스 노이즈 팝+피치 드롭 트랜지언트 — 날카로운 관통음 */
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
  b.classList.add('show'); clearTimeout(bannerTO); bannerTO=setTimeout(()=>b.classList.remove('show'), ms||1700);
}
function toast(txt,ms){
  const t=$('#toast'); t.textContent=txt; t.classList.add('show');
  clearTimeout(toastTO); toastTO=setTimeout(()=>t.classList.remove('show'), ms||1700);
}

/* ---------- 덱 사이클 ---------- */
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; [a[i],a[j]]=[a[j],a[i]]; } return a; }
const DECK_SLOTS=['ra_deck_slot1','ra_deck_slot2'];   /* v262: 슬롯 3 제거 — activeSlot()이 1·2만 사용하는 유령 슬롯 */
const DECK_DEFAULTS=[['knight','archers','giant','minions','musketeer','fireball','skarmy','cannon'],
                     ['prince','wizard','sniper','valk','boar','bomber','babyd','cleric']];
function loadDeckSlot(n){ try{ if(typeof localStorage==='undefined') return null;
  const s=JSON.parse(localStorage.getItem(DECK_SLOTS[n])||'null');
  if(!Array.isArray(s)) return DECK_DEFAULTS[n];
  const ok=s.filter(k=>CARDS[k]);
  return (ok.length>=8&&ok.length<=10)?ok:DECK_DEFAULTS[n];   /* v414: 8~10장 모두 수용 — 10장 저장이 검증 실패로 기본 8장 폴백하던 근원 수복 */ }catch(e){ return DECK_DEFAULTS[n]; } }
function activeSlot(){ try{ if(typeof localStorage==='undefined') return 0;
  return parseInt(localStorage.getItem('ra_deck_active')||'0',10)===1?1:0; }catch(e){ return 0; } }
function getActiveDeck(){ if(typeof localStorage==='undefined') return null; return loadDeckSlot(activeSlot()); }
function initDeck(p,rd){ if(!rd){ const q=shuffle([...(getActiveDeck()||DECK)]); p.hand=q.slice(0,4); p.queue=q.slice(4); return; }
  var __df=0; try{ __df=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0; }catch(e){}
  var __bias=1+0.35*__df, __pool=DECK.slice(), __q=[];
  while(__q.length<10&&__pool.length){   /* v414: 잔여 8리밋 수복 — 전투 랜덤 덱도 10장 */ var __bi=0,__bsc=-1; for(var __i=0;__i<__pool.length;__i++){ var __sc=Math.random()+CARDS[__pool[__i]].cost*0.09*__bias; if(__sc>__bsc){__bsc=__sc;__bi=__i;} } __q.push(__pool.splice(__bi,1)[0]); }
  p.hand=__q.slice(0,4); p.queue=__q.slice(4); }   /* v192 랜덤 → v218: 난이도 고코스트 가중치 */
/* v72: 덱 편성 오버레이 — 덱 슬롯 2개 + 카드 교체 */
function openDeckEditor(){
  if(document.getElementById('deck-edit')) return;
  let slot=activeSlot(); let deck=(loadDeckSlot(slot)||DECK.slice(0,10)).slice();   /* v414: 슬롯 빈 기본 10장 */
  const ov=document.createElement('div'); ov.id='deck-edit';
  ov.style.cssText='position:fixed;inset:0;z-index:80;background:rgba(5,8,18,.94);display:flex;flex-direction:column;align-items:center;padding:12px 12px 46px;overflow-y:auto;';
  const style=document.createElement('style');
  style.textContent='.dk{background:#101a30;border:2px solid #2a3f6e;border-radius:12px;padding:6px;margin:3px;cursor:pointer;min-width:64px;text-align:center;font-family:Jua,sans-serif}'+
   '.dk.on{border-color:#f7c531;box-shadow:0 0 10px rgba(247,197,49,.5)}'+
   '.dk .dke{font-size:26px;line-height:1.1}.dk .dkn{font-size:11px;color:#dfe8ff}.dk .dkc{font-size:10px;color:#c77dff}.dkw .dk{min-width:0}html body button#dk-save,html body button.dk-act{background:url(assets/ra_btn_gold.webp)!important;background-size:100% 100%!important;color:#3a2400!important;border:1px solid #c89b3c!important;box-shadow:inset 0 0 8px rgba(255,215,120,.4),0 0 10px rgba(247,197,49,.35);font-family:Jua,sans-serif}html body button#btn-deck-random,html body button#dk-close,html body button.dk-sub{background:url(assets/ra_btn_navy.webp)!important;background-size:100% 100%!important;color:#ffe9b8!important;border:1px solid #6a7ea8!important;box-shadow:inset 0 0 8px rgba(120,150,220,.28);font-family:Jua,sans-serif}html body button#dk-save:active,html body button#btn-deck-random:active,html body button#dk-close:active,html body button.dk-act:active,html body button.dk-sub:active{filter:brightness(1.18);outline:2px solid #ffd76a}html body #deck-edit{padding:12px 12px 46px!important}';
  document.head.appendChild(style);
  function render(){
    const cost=Math.round(deck.reduce((a,k)=>a+CARDS[k].cost,0)/deck.length*10)/10; const dpsAvg=Math.round(deck.reduce((a,k)=>{const c2=CARDS[k]; return a+((c2.dmg&&c2.hs)?(c2.dmg/c2.hs):0);},0)/deck.length);
    ov.innerHTML=
   '<div style="text-align:center;margin-top:2px"><span style="font-family:Jua,sans-serif;font-size:21px;color:#f7c531;white-space:nowrap">🃏 덱 편성</span></div>'+
   '<div style="display:flex;gap:8px;align-items:stretch;justify-content:center;margin-top:4px">'+
      DECK_SLOTS.map((_,n)=>'<button class="dk'+(n===slot?' on':'')+'" data-slot="'+n+'"><div class="dke">'+(n===0?'🅰':(n===1?'🅱':'🅲'))+'</div><div class="dkn">덱 슬롯 '+(n+1)+'</div></button>').join('')+'</div>'+

   '<div style="font-family:Jua,sans-serif;color:#c3d2f2;font-size:13px;margin-top:6px;padding-bottom:3px;line-height:1.45;text-align:center">평균 엘릭서 '+cost+' · 평균 DPS '+dpsAvg+' · 슬롯 '+(slot+1)+' 편집 중</div>'+
      
      
     '<div style="font-family:Jua,sans-serif;color:#dfe8ff;font-size:14px;margin-top:10px">전투 덱 '+deck.length+'/10 — 카드를 누르면 빠짐</div>'+
     '<div class="dkw" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;width:100%;max-width:430px">'+deck.map(k=>
       '<div class="dk" data-rm="'+k+'"><div class="dke">'+(ART[k]?'<img class="art" style="width:34px" src="'+ART[k]+'">':CARDS[k].emoji)+'</div><div class="dkn">'+CARDS[k].name+'</div><div style="font-size:9.5px;color:#9fb0d0;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+(function(c2){ if(c2.dmg&&c2.hs) return 'DPS '+Math.round(c2.dmg/c2.hs); if(c2.dmg) return '즉발 '+c2.dmg; if(c2.heal) return '힐 '+c2.heal; return '—'; })(CARDS[k])+'</div><div class="dkc">'+CARDS[k].cost+'</div></div>').join('')+'</div>'+
     '<div style="font-family:Jua,sans-serif;color:#c3d2f2;font-size:13px;margin-top:10px;word-break:keep-all;line-height:1.45;text-align:center">보유 카드 풀 — 카드를 누르면 추가<br><span style="font-size:11.5px;color:#a9bce6">(10장이면 마지막 카드와 교체)</span></div>'+
     '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;width:100%;max-width:430px">'+Object.keys(CARDS).filter(k=>!deck.includes(k)).map(k=>
       '<div class="dk" data-add="'+k+'"><div class="dke">'+(ART[k]?'<img class="art" style="width:34px" src="'+ART[k]+'">':CARDS[k].emoji)+'</div><div class="dkn">'+CARDS[k].name+'</div><div style="font-size:9.5px;color:#9fb0d0;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+(function(c2){ if(c2.dmg&&c2.hs) return 'DPS '+Math.round(c2.dmg/c2.hs); if(c2.dmg) return '즉발 '+c2.dmg; if(c2.heal) return '힐 '+c2.heal; return '—'; })(CARDS[k])+'</div><div class="dkc">'+CARDS[k].cost+'</div></div>').join('')+'</div>'+
     '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px auto 0;width:100%;max-width:300px">'+
      '<button id="dk-save" class="dk-act">💾 저장</button>'+
      '<button id="btn-deck-random" class="dk-sub">🎲 랜덤</button>'+
      '<button id="dk-close" class="dk-sub">닫기</button></div>';
    ov.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{ slot=parseInt(b.dataset.slot,10); deck=(loadDeckSlot(slot)||DECK.slice(0,10)).slice();   /* v414: 슬롯 빈 기본 10장 */ render(); });
    ov.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ deck=deck.filter(k=>k!==b.dataset.rm); render(); });
    ov.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{ if(deck.includes(b.dataset.add)) return;
      if(deck.length>=10) deck.shift(); deck.push(b.dataset.add); render(); });
    ov.querySelector('#dk-close').onclick=()=>{ ov.remove(); style.remove(); };
    var __rb=ov.querySelector('#btn-deck-random'); if(__rb) __rb.onclick=function(){ var q=shuffle([...DECK]).slice(0,10);   /* v414: 랜덤 버튼 10장 */ try{ localStorage.setItem(DECK_SLOTS[slot],JSON.stringify(q)); }catch(e){} deck=q.slice(); render(); try{ toast('덱을 랜덤으로 구성했어요'); }catch(e){} try{ sfx('tap'); }catch(e){} };   /* v267: 랜덤 버튼 빌더 내장 — 렌더 후에도 생존·편집 슬롯에 저장 */
    ov.querySelector('#dk-save').onclick=()=>{ if(deck.length!==10) return;
      try{ localStorage.setItem(DECK_SLOTS[slot],JSON.stringify(deck)); localStorage.setItem('ra_deck_active',String(slot)); }catch(e){}
      sfx('crown'); toast('덱 슬롯 '+(slot+1)+'에 저장했어요'); ov.remove(); style.remove(); };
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
  var __tb={lava:'⚔ 공격 +2%',ice:'🛡 체력 +2%',wasteland:'⭐ XP +1',abyss:'📦 이벤트 +15%'}[S.theme]; if(__tb) bar.textContent+=' · 🗺 '+__tb;   /* v222: 테마 보너스 */   /* v214: Lv.UP 카드 표시 */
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
    d2.textContent='🆕 난이도 3단계(토벌 해금) · 인런 렐릭(승리 후 이벤트 보상·다음 배틀 1회) · 연승·첫승 보너스 · 테마별 보너스(용암 공격/서리 체력/황야 XP/심연 이벤트)';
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
  for(var __di=0;__di<4;__di++){ var __de=cardEls[__di], __dk=P.hand?P.hand[__di]:null, __dc=__dk?CARDS[__dk]:null;
    if(__de) __de.classList.toggle('ra-noelx', !!(__dc&&__dc.cost>P.elixir)); }
 }catch(e){} },300); }catch(e){}

/* v212: 선택형 이벤트 노드 + 인런 렐릭(다음 배틀 1회) */
try{ (function(){ var EV=[
 {t:'📦 보물 상자', d:'나무 상자가 반짝인다.', a:['안전 회수 — 금고','relic_hoard'], b:['도박 — 확률 강화','relic_gamble']},
 {t:'🧙 전술 상담', d:'노병이 전술서를 내민다.', a:['공세 중시','relic_frenzy'], b:['방벽 중시','relic_bulwark']},
 {t:'🏕️ 급행 훈련', d:'훈련관이 두 코스를 제안한다.', a:['기동 중시','relic_sprint'], b:['재생 중시','relic_mend']},
 {t:'💰 왕실 세금관', d:'세금관이 금화 자루를 내민다.', a:['재정 확충','relic_gravy'], b:['번영 계약','relic_boom']},
 {t:'❄️ 서리 주술사', d:'주술사가 룬을 내밀며 거래를 청한다.', a:['서리 계약','relic_frost'], b:['수호 룬','relic_guard']}];   /* v297: 신규 렐릭 노드 */
 var iv2=setInterval(function(){ var ov=document.getElementById('overlay-result'); if(!ov) return;
  if(!ov.classList.contains('hidden')){ window.__raEvSeen=false; return; }   /* v401: 결과 카드(승리 화면) 표시 중엔 이벤트 보류 — 카드 가림 제거, 카드가 닫힌 뒤 타이틀에서 표시 */
  if(window.__raEvSeen) return; window.__raEvSeen=true; var __ec=(window.S&&S.theme==='abyss')?0.45:0.30; if(Math.random()>=__ec) return;   /* v220: 심연 테마 — 이벤트 확률 +15%p */
  var ev=EV[Math.floor(Math.random()*EV.length)];
  var m=document.createElement('div'); m.id='overlay-event'; m.style.cssText='position:fixed;inset:0;z-index:120;background:rgba(5,8,18,.9);display:flex;align-items:center;justify-content:center';
  var box=document.createElement('div'); box.style.cssText='width:min(340px,88vw);background:linear-gradient(180deg,#152544,#0b1426);border:1.5px solid rgba(255,202,40,.65);border-radius:16px;padding:16px;text-align:center;font-family:Jua,sans-serif';
  box.innerHTML='<div style="font-size:19px;color:#f7c531;margin-bottom:6px">'+ev.t+'</div><div style="font-size:12.5px;color:#c3d2f2;margin-bottom:10px">'+ev.d+'</div><div style="font-size:11px;color:#9fb3dd;margin-bottom:10px">선택 시 다음 배틀 1회에만 적용</div>';
  [['a'],['b']].forEach(function(p){ var opt=ev[p[0]], btn=document.createElement('button'); btn.textContent=opt[0]; btn.className='dk-act'; btn.style.cssText='display:block;width:100%;margin:6px 0;font-family:Jua,sans-serif';
   btn.onclick=function(){ if(opt[1]!=='null'){ try{ localStorage.setItem('ra_relic_inrun_v1',opt[1]); }catch(e){} toast('인런 렐릭: '+opt[0]); } sfx('tap'); m.remove(); }; box.appendChild(btn); });
  m.appendChild(box); document.body.appendChild(m);
 },700); })(); }catch(e){}

/* v208: 난이도 3단계(영구 저장) + P13 배치 구역 하이라이트 */
try{ (function(){
  window.__raDIFF={name:['보통','악몽','지옥'],col:['#67d98a','#e0a13c','#e05c6e'],hp:[1,1.25,1.55],dmg:[1,1.15,1.35],aelix:[1,1.12,1.28]};
  window.__raMAPS=[{id:'royal',name:'로얄 클래식',boss:'왕국 성기사장',sprite:'assets/ra_boss_royal.webp',mult:1,ult:null},{id:'frost',name:'서리 호수',boss:'서리 날개 군주',sprite:'assets/ra_boss_frost.webp',mult:1.08,ult:'frost'},{id:'lava',name:'용암 협곡',boss:'화염 골렘',sprite:'assets/ra_boss_lava.webp',mult:1.16,ult:'lava'},{id:'waste',name:'황야 유적',boss:'사암 미라 군주',sprite:'assets/ra_boss_waste.webp',mult:1.24,ult:'waste'},{id:'abyss',name:'심연의 소굴',boss:'심연 군주',sprite:'assets/ra_boss_abyss.webp',mult:1.32,ult:'abyss'}];   /* v419: 지도 사다리 단일 진실원 — 스테이지 hp 배율·맵별 보스 스프라이트/이름/파멸기 효과 */
  window.__raMapIdx=function(){ try{ return Math.max(0,Math.min(4,parseInt(localStorage.getItem('ra_map_v1')||'0',10)||0)); }catch(e){ return 0; } };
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
    b.onclick=function(){ var __cl=parseInt(localStorage.getItem('ra_diff_clear_v1')||'-1',10)+1; var __nd=(d+1)%3; if(__nd>__cl){ toast('잠금 — 이전 난이도 토벌(왕 타워 파괴) 후 해금'); sfx('tap'); return; } d=__nd; localStorage.setItem('ra_diff_v1',String(d)); b.textContent='⚔ 난이도: '+DN[d]; b.style.color=DC[d]; sfx('tap'); toast('난이도: '+DN[d]+' — 적 체력×'+__raDIFF.hp[d]+'(타워·보스 포함) 공격×'+__raDIFF.dmg[d]+' 충전×'+__raDIFF.aelix[d]); };   /* v209: 토벌 해금 게이트 */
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
  /* v642: 맵 배율은 아래 난이도·지도 결합 라인으로 일원화(중복 곱셈 제거) */   /* v609: 상대 타워 체력에 맵 사다리 배율(1.0~1.32) 적용 — 난이도 배율은 승패 페이스 보호로 미적용(v496 원칙) */
  if(team==='blue'){ try{ var __cl2=parseInt(localStorage.getItem('ra_diff_clear_v1')||'-1',10)+1; if(__cl2>0) st.hp=Math.round(st.hp*(1+0.06*__cl2)); if(S&&S.__rin==='relic_bulwark') st.hp=Math.round(st.hp*1.3*(S.__rinMul||1));   /* v218 증폭 */ if(S&&S.__rin==='relic_frenzy') st.hp=Math.round(st.hp*0.9); }catch(__e){} }   /* v209 영구 강화 + v212 인런 방벽·공세 */
  if(team==='red'){ try{ st.hp=Math.round(st.hp*(window.__raDiffHp?__raDiffHp():1)*(window.__raMapHp?__raMapHp():1)); }catch(__e){} }   /* v642: 적 타워 체력에 난이도·지도 배율 결합(난이도별 체력맵 단일 진실원) */
  return {isTower:true, kind, team, x, y, hp:st.hp, maxHp:st.hp, dmg:st.dmg, hs:st.hs, range:st.range, r:st.r, cd:0, dead:false, active:kind!=='king'};
}
function spawnBossNow(){ if(S.bossSpawned||S.over) return; S.bossSpawned=true;
    const kt=towers.find(t=>t.team==='blue'&&t.kind==='king'&&!t.dead);
    if(kt){ var __mp=__raMAPS[__raMapIdx()]; try{ if(__mp&&SPR.boss&&__mp.sprite) SPR.boss.src=__mp.sprite;try{var __th=(__mp&&__mp.sprite&&(__mp.sprite.match(/ra_boss_(\w+)\.webp/)||[])[1])||null;var __AF=(typeof ART_FRAMES!=='undefined')&&ART_FRAMES;if(__th&&__AF&&__AF.boss_atk&&__AF.boss_atk.src!==undefined)__AF.boss_atk.src='assets/ra_boss_'+__th+'_atk1.webp';}catch(e){} }catch(e){} try{ S.__bossName=__mp?__mp.boss:null; }catch(e){} var __bw=(S.__bossWave||0), __bh=Math.round(BOSS_STATS.hp*__raDiffHp()*__raMapHp()*(1+0.35*__bw)), __bs2=Object.assign({},BOSS_STATS,{dmg:Math.round(BOSS_STATS.dmg*(1+0.15*__bw))}); const BU={key:'boss',team:'red',x:9,y:3.2,c:__bs2,hp:__bh,maxHp:__bh,shield:900,cd:1.2,dir:Math.PI/2,dead:false,swing:0,bob:1,spawnFx:0.45,doom:0,chargeT:0};
      BU.target=kt; units.push(BU); S.boss=BU; ensureKsBtn(); banner('💀 부활한 왕이 강림했다!',2200); sfx('boomL'); } }   /* v192: 보스 강림(최상위 — 타워 파괴·타이머 폴백 공용) */


function __raHudInline(){ try{   /* v202: HUD 4요소+DPS 인라인 !important — 시트 경쟁(잘림·정렬) 근절 */
  var q=function(s){ return document.querySelector(s); };
  function st(el,p,v){ if(el) el.style.setProperty(p,v,'important'); }
  var tm=q('#timer'); if(tm){ st(tm,'position','absolute'); st(tm,'top','calc(12px + env(safe-area-inset-top,0px))'); st(tm,'left','12px'); st(tm,'height','36px'); st(tm,'line-height','36px'); st(tm,'padding','0 14px'); st(tm,'border-radius','999px'); st(tm,'background','rgba(10,18,34,.88)'); st(tm,'border','1.5px solid rgba(255,202,40,.65)'); st(tm,'color','#ffd54f'); st(tm,'font-weight','800'); st(tm,'font-size','16px'); st(tm,'white-space','nowrap'); st(tm,'overflow','visible'); st(tm,'display','inline-flex'); st(tm,'align-items','center'); st(tm,'justify-content','center'); st(tm,'opacity','.92'); }
  var so=q('#btn-sound'); if(so){ st(so,'position','absolute'); st(so,'top','calc(12px + env(safe-area-inset-top,0px))'); st(so,'right','12px'); st(so,'height','36px'); st(so,'min-width','46px'); st(so,'padding','0 10px'); st(so,'border-radius','999px'); st(so,'background','rgba(10,18,34,.88)'); st(so,'border','1.5px solid rgba(255,202,40,.65)'); st(so,'color','#ffd54f'); st(so,'font-size','16px'); st(so,'opacity','.92'); st(so,'display','inline-flex'); st(so,'align-items','center'); st(so,'justify-content','center'); }
  ['ks-btn','btn-kingshot','repair-btn','btn-repair'].forEach(function(id){ var el=q('#'+id); if(!el) return; st(el,'position','absolute'); st(el,'bottom','calc(12px + env(safe-area-inset-bottom,0px))'); st(el,'height','36px'); st(el,'border-radius','999px'); st(el,'padding','0 14px'); st(el,'background','rgba(12,22,42,.88)'); st(el,'border','1.5px solid rgba(255,202,40,.55)'); st(el,'color','#ffd54f'); st(el,'font-weight','700'); st(el,'font-size','13px'); });
  var ks=q('#ks-btn')||q('.kingshot-btn'); if(ks) st(ks,'left','14px');
  var rp=q('#repair-btn')||q('.repair-btn'); if(rp) st(rp,'right','14px');
  var dp=q('#dpsw'); if(dp){ st(dp,'top','38%'); st(dp,'right','8px'); st(dp,'width','96px'); st(dp,'opacity','.7'); st(dp,'pointer-events','none'); }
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
  try{ if(team==='blue'){ S.__used=S.__used||{}; S.__used[key]=1; } }catch(__e){}   /* v185: 사용 카드 추적(전투 후 XP) */
  var __cL=1; try{ __cL=(team==='blue')?__cLv(key):1; }catch(__e){}   /* v185: 카드 레벨 시스템 */
  var __m=1+0.04*(__cL-1);
  const cc=(__m>1)?Object.assign({},c,{hp:Math.round(c.hp*__m),dmg:Math.round((c.dmg||0)*__m)}):c;   /* CARDS 원본 보존 — 유닛별 클론 */
  if(team==='blue'&&S.theme==='ice') cc.hp=Math.round(cc.hp*1.02);   /* v220: 서리 테마 보너스 — 아군 HP +2% */
  var __dm=(team==='red')?__raDiffHp()*__raWaveHp()*__raMapHp():1;   /* v208 난이도 + v212 웨이브 곡선 */
  var __sh=0,__hl=false,__sp=false; if(team==='red'&&!c.kind&&key!=='boss'){ var __tq=Math.random(); if(__tq<0.08){ __sh=Math.round(cc.hp*0.3); } else if(__tq<0.15){ __hl=true; } else if(__tq<0.22){ __sp=true; } }   /* v209: 적 특성 패턴 — 실드·힐러·분열 */
  for(const o of formation(c.count||1)){
    let ux=clamp(x+o[0],0.7,COLS-0.7), uy=clamp(y+o[1],0.7,ROWS-0.7);
    if(!c.flying && uy>RIVER_Y0-0.2 && uy<RIVER_Y1+0.2) uy = team==='blue'? RIVER_Y1+0.25 : RIVER_Y0-0.25;
    units.push({id:uid++, key, team, c:cc, r:cc.r, x:ux, y:uy, hp:Math.round(cc.hp*__dm), maxHp:Math.round(cc.hp*__dm), cd:0.35, swing:0, bob:Math.random()*6.28,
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
    const bx=Math.abs(u.x-BRIDGES[0])<Math.abs(u.x-BRIDGES[1])?BRIDGES[0]:BRIDGES[1];
    if(Math.abs(u.x-bx)<0.55){ gx=bx; gy=ty; }
    else { gx=bx; gy=u.y<RIVER_MID? RIVER_Y0-0.7 : RIVER_Y1+0.7; }
  }
  const a=Math.atan2(gy-u.y,gx-u.x); u.dir=a;
  const sp=u.c.spd*(u.charging?1.7:1)*(u.slowT>0?0.55:1)*(u.team==='blue'&&S.__rin==='relic_sprint'?1.15:1)*(u.team==='red'&&S.__rin==='relic_frost'?0.9:1);   /* v297: 서리의 인장 */   /* v212: 기동의 인장 */
  let nx=u.x+Math.cos(a)*sp*dt, ny=u.y+Math.sin(a)*sp*dt;
  if(!u.c.flying&&ny>RIVER_Y0-0.25&&ny<RIVER_Y1+0.25){
    const onB=BRIDGES.some(b=>Math.abs(nx-b)<0.75);
    if(!onB){
      const bx=Math.abs(u.x-BRIDGES[0])<Math.abs(u.x-BRIDGES[1])?BRIDGES[0]:BRIDGES[1];
      nx=u.x+Math.sign(bx-u.x||1)*sp*dt; ny=u.y;
    }
  }
  u.x=clamp(nx,0.6,COLS-0.6); u.y=clamp(ny,0.6,ROWS-0.6);
  if(!u.c.flying&&u.y>RIVER_Y0-1.2&&u.y<RIVER_Y1+1.2){
    u._stk=(u._stk||0)+dt; if(u._lx===undefined) u._lx=u.x;
    if(Math.abs(u.x-u._lx)>0.15){ u._stk=0; u._lx=u.x; }
    else if(u._stk>1.2){ const bb=Math.abs(u.x-BRIDGES[0])<Math.abs(u.x-BRIDGES[1])?BRIDGES[0]:BRIDGES[1]; u.x+=(bb>u.x?1:-1)*0.12; u._stk=0.6; }   /* v660: 정체 탈출 넛지 0.3→0.12(순간이동 완화) */
  } else { u._stk=0; u._lx=undefined; }
}

/* ---------- 전투 ---------- */

/* ---------- v53: 유닛별 투사체 그래픽·사운드 ---------- */
const UMOT={_def:{},babyd:{flut:1},minions:{flut:1},cleric:{halo:1},boar:{dust:1},giant:{dust:1},valk:{dust:1},knight:{dust:1},skarmy:{dust:1}};
const TRAIL={kingshot:'rgba(255,215,94,.9)',arrow:'rgba(232,226,200,.9)',bullet:'#ffe9a8',bomb:'#ffcf7a',wizfb:'#ffb14d',dragon:'#ff9d3c',ice:'#9cdcff',cannon:'#cfd6e0',bolt:'#e8f0fa'};   /* v332: 볼트 꼬리 추가 */
const PROJ_SFX_LAUNCH={arrow:'bow',bullet:'musket',bolt:'xbow',wizfb:'firel',dragon:'firel',bomb:'toss',ice:'icel',cannon:'cannon'};   /* v321 */
/* v324: 프린세스 타워 테마 스킨 게터 — 현재 테마 전용 아트(TSPR 자동 로딩) */
function __towSkinImg(theme){ try{ if(!theme) return null; var s=TSPR['t_princess_'+theme]; return (s&&s.complete&&s.naturalWidth>0&&s.__valid!==false)?s:null; }catch(e){ return null; } }
/* v324: 원소 콤보 엔진 — 4초 내 이종 원소 재적중 보너스 */
const ELEM_OF={wizard:'fire',babyd:'fire',flamer:'fire',bomber:'fire',prince:'fire',boar:'fire',boss:'fire',icem:'ice',golem:'ice',giant:'ice',musketeer:'thunder',sniper:'thunder',xbow:'thunder',minions:'thunder',lordknight:'thunder',greed:'poison',scarecrow:'poison',skarmy:'poison'};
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
window.__FXIMG={frost:(function(){var im=new Image(); im.src='assets/ra_fx_frost.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(), crater:(function(){var im=new Image(); im.src='assets/ra_fx_crater.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })()};   /* v328: 주문 지역 프리렌더 스프라이트 */
Object.assign(window.__FXIMG,{hitburst:(function(){var im=new Image(); im.src='assets/ra_fx_hit.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(),boom:(function(){var im=new Image(); im.src='assets/ra_fx_boom.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(),slash:(function(){var im=new Image(); im.src='assets/ra_fx_slash.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(),shockring:(function(){var im=new Image(); im.src='assets/ra_fx_shock.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(),heal:(function(){var im=new Image(); im.src='assets/ra_fx_heal.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })(),venomfog:(function(){var im=new Image(); im.src='assets/ra_fx_venom.webp'; im.onload=function(){ im.__valid=true; }; im.onerror=function(){ im.__valid=false; }; return im; })()});   /* v329: 공격·광역 이펙트 스프라이트 */
function impactProj(p,tgt){
  try{ if(p.elem&&tgt&&!tgt.dead&&tgt.key&&!tgt.isTower) window.__raCombo(p.elem,tgt,p.dmg,p.team); }catch(__ec){}   /* v324: 원거리 원소 콤보 */
  if(p.kind==='kingshot'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.35,kind:'flash'}); fx.push({x:p.tx,y:p.ty,t:0,dur:0.5,kind:'ring',col:'rgba(255,215,94,.95)'}); fx.push({x:p.tx,y:p.ty,t:0,dur:0.45,kind:'boom'}); addParts(p.tx,p.ty,14,'#ffe08a',3,0.5,40); sfx('boomL');
    const bs=S.boss;
    if(bs&&!bs.dead&&Math.hypot(bs.x-p.tx,bs.y-p.ty)<=1.3){ bs.doom=0; bs.stun=3; bs.shield=(bs.shield||0)*0.4; dealDamage(bs,250,'blue'); banner('🎯 킹샷 명중! 파멸기 캔슬 · 그로기 3s',1700); }
    return; }
  if(p.kind==='bullet'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.16,kind:'hit'}); addParts(p.tx,p.ty,3,'#ffe9a8',2.2,0.25,0); sfx('impact'); }
  else if(p.kind==='bolt'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.16,kind:'hit'}); addParts(p.tx,p.ty,2,'#d7e3f4',1.8,0.25,0); sfx('thudL'); }   /* v321 */
  else if(p.kind==='arrow'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.16,kind:'hit'}); sfx('thudL'); }
  else if(p.kind==='bomb'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.4,kind:'boom'}); addParts(p.tx,p.ty,10,'#ffcf7a',2.8,0.5,50); S.shake=Math.max(S.shake||0,0.18); sfx('boom'); }
  else if(p.kind==='wizfb'||p.kind==='dragon'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.18,kind:'flash'}); addParts(p.tx,p.ty,7,'#ffb14d',2.4,0.4,30); sfx('fwhit');
    if(tgt&&!tgt.dead&&!tgt.isTower){ tgt.burnT=3; tgt.burnDps=22; tgt.burnAcc=0; } }
  else if(p.kind==='ice'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.3,kind:'ring',col:'rgba(156,220,255,.85)'}); addParts(p.tx,p.ty,8,'#9cdcff',2.6,0.45,40); sfx('icehit'); }
  else if(p.kind==='cannon'){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.3,kind:'boom'}); addParts(p.tx,p.ty,6,'#cfd6e0',2.2,0.4,40); S.shake=Math.max(S.shake||0,0.12); sfx('boomL'); }
  else { fx.push({x:p.tx,y:p.ty,t:0,dur:0.16,kind:'hit'}); }
}
function shoot(src,tgt,dmg,kind,splash){
  kind=kind||'arrow';
  const d0=Math.hypot(tgt.x-src.x,tgt.y-src.y);
  const v=kind==='bullet'?2.75:(kind==='bolt'?3.0:(kind==='bomb'?1.45:2.25));   /* v321: 볼트 최속 */
  try{ fx.push({x:src.x+(tgt.x-src.x)*0.3,y:src.y+(tgt.y-src.y)*0.3,t:0,dur:0.16,kind:'star',col:'#ffd754',n:5}); }catch(e){ }   /* v195: 포구 방향 오프셋 */
  projs.push({x:src.x, y:src.y-(src.isTower?0.8:0.3), target:tgt, tx:tgt.x, ty:tgt.y,
              spd:v, dmg, team:src.team, kind, splash:splash||0, slow:src.c?src.c.slow:0, hitsAir:src.c?!!src.c.hitsAir:true, fromTower:!!src.isTower,   /* v405: 탄환 스플래시 비행 필터용 — 발사자 대공 여부 적재 */ elem:ELEM_OF[src.key]||null,
              arc:(kind==='bomb'||kind==='cannon'), t:0, dur:Math.max(0.12,d0/v)});
  if(!src.isTower){
    var __ma=Math.atan2(tgt.y-src.y,tgt.x-src.x); 
    src.recoilT=0.14; src.recoilA=__ma;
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
    if(k==='knight'&&melee){ fx.push({x:tx,y:ty,t:0,dur:0.24,kind:'ring',col:'rgba(223,232,255,.8)'}); addParts(tx,ty,4,'#dfe8ff',2.2,0.3,30); playHit('physical'); }
    else if(k==='giant'&&melee){ S.shake=Math.max(S.shake||0,0.10); fx.push({x:tx,y:ty,t:0,dur:0.35,kind:'ring',col:'rgba(217,185,138,.75)'}); addParts(tx,ty,7,'#d9b98a',2.6,0.5,60); playHit('cannon'); }
    else if(k==='minions'&&melee){ addParts(tx,ty,4,'#b388ff',2.2,0.35,40); playHit('physical'); }
    else if(k==='skarmy'&&melee){ addParts(tx,ty,3,'#eceff1',1.8,0.3,50); playHit('physical'); }
    else if(k==='prince'&&melee){ fx.push({x:tx,y:ty,t:0,dur:0.3,kind:'ring',col:'rgba(255,213,79,.9)'}); addParts(tx,ty,6,'#ffd54f',2.8,0.45,40); if(u.charging) S.shake=Math.max(S.shake||0,0.08); playHit('physical'); }
    else if(k==='valk'&&melee){ fx.push({x:tx,y:ty,t:0,dur:0.3,kind:'ring',col:'rgba(255,183,77,.85)'}); fx.push({x:tx,y:ty,t:0.08,dur:0.3,kind:'ring',col:'rgba(255,224,138,.7)'}); addParts(tx,ty,5,'#ffb74d',2.4,0.4,40); playHit('cannon'); }
    else if(k==='boar'&&melee){ addParts(tx,ty,6,'#e0c9a6',2.4,0.4,50); S.shake=Math.max(S.shake||0,0.05); playHit('cannon'); }
    else if(k==='flamer'){ fx.push({x:tx,y:ty,t:0,dur:0.38,kind:'flamegrow'}); addParts(tx,ty,4,'#ff9d3c',2.2,0.35,-60); addParts(tx,ty,2,'#ffd54f',1.6,0.3,-90); playHit('flame'); }   /* v322: 화염방사병 — 커지는 화염(속사라 경량) */
    else if(k==='lordknight'&&melee){ fx.push({x:tx,y:ty,t:0,dur:0.32,kind:'ring',col:'rgba(255,213,79,.9)'}); fx.push({x:tx,y:ty,t:0.06,dur:0.32,kind:'ring',col:'rgba(207,109,245,.75)'}); addParts(tx,ty,7,'#ffd54f',2.8,0.45,50); S.shake=Math.max(S.shake||0,0.12); playHit('boss'); }   /* v322: 기사단장 — 에픽 광역 일격 */
    else if(k==='greed'&&melee){ fx.push({x:tx,y:ty,t:0,dur:0.22,kind:'slash',col:'rgba(207,109,245,.85)',a:Math.atan2(ty-u.y,tx-u.x)}); addParts(tx,ty,4,'#cf6df5',2.0,0.32,30); playHit('physical'); }   /* v322: 탐욕 정령 — 보라 잔상 베기 */
    else if(k==='golem'&&melee){ S.shake=Math.max(S.shake||0,0.20); fx.push({x:tx,y:ty,t:0,dur:0.4,kind:'ring',col:'rgba(140,220,255,.8)'}); addParts(tx,ty,9,'#8cdcff',3.0,0.55,70); playHit('cannon'); }   /* v322: 수정 골렘 — 수정 파편 강타 */
    else if(k==='scarecrow'&&melee){ addParts(tx,ty,3,'#d9c46b',1.8,0.35,60); playHit('physical'); }   /* v322: 허수아비 — 짚 파편 */
    else if(k==='musketeer'&&!melee){ addParts(u.x,u.y-0.3,2,'#ffe9a8',1.6,0.2,-10); }
    else if(k==='sniper'&&!melee){ fx.push({x:u.x,y:u.y-0.3,t:0,dur:0.12,kind:'flash'}); addParts(u.x,u.y-0.3,3,'#9cdcff',1.8,0.25,0); }
    else if(k==='wizard'&&!melee){ fx.push({x:u.x,y:u.y-0.3,t:0,dur:0.15,kind:'ring',col:'rgba(255,177,77,.8)'}); }
    else if(k==='babyd'&&!melee){ addParts(u.x,u.y-0.35,3,'#ff9d3c',1.8,0.3,-10); }
    else if(k==='icem'&&!melee){ fx.push({x:u.x,y:u.y-0.3,t:0,dur:0.2,kind:'ring',col:'rgba(156,220,255,.8)'}); }
    else if(k==='cleric'){ fx.push({x:u.x,y:u.y-0.3,t:0,dur:0.3,kind:'ring',col:'rgba(125,255,168,.7)'}); }
  }catch(e){}
}
function hitTarget(u,t,dm){ try{ if(u&&u.team==='blue'&&u.key) DPSW.acc[u.key]=(DPSW.acc[u.key]||0)+dm; }catch(e){}   /* v148: 피해 귀속 */
  dm=dm||u.c.dmg; unitAtkFx(u,t);
  if(u.c.range>1.6){ const __pk=(u.key==='musketeer'||u.key==='sniper')?'bullet':(u.key==='xbow'?'bolt':(u.key==='wizard'?'wizfb':(u.key==='bomber'?'bomb':(u.key==='babyd'?'dragon':(u.key==='icem'?'ice':'arrow'))))); shoot(u,t,dm,__pk,u.c.splash); }   /* v321: 석궁병 볼트 컨셉 탄환 */
  else { dealDamage(t,dm,u.team); fx.push({x:t.x,y:t.y,t:0,dur:0.18,kind:'hit'}); fx.push({x:t.x,y:t.y,t:0,dur:0.16,kind:'slash',a:Math.atan2(t.y-u.y,t.x-u.x),col:u.team==='blue'?'rgba(159,201,255,.95)':'rgba(255,150,150,.95)'}); addParts(t.x,t.y,3,'#fff2c8',2.0,0.25,0); playHit('physical');
    if(u.c.splash){ for(const s2 of units){ if(s2.dead||s2.team===u.team||s2===t||(s2.flying&&!u.c.hitsAir)) continue;   /* v405: 근접 스플래시 비행 필터 — 대공 불가 공격자 파장은 공중 무피해 */
      if(Math.hypot(s2.x-t.x,s2.y-t.y)<=u.c.splash) dealDamage(s2,Math.round(dm*0.6),u.team); } } }
    if(u.key==='buzzer'){ fx.push({x:u.x,y:u.y,t:0,dur:0.4,kind:'boom'}); fx.push({x:u.x,y:u.y,t:0,dur:0.35,kind:'ring',col:'rgba(170,255,120,.8)'}); addParts(u.x,u.y,10,'#b6ff6e',2.6,0.4,40); S.shake=0.15; sfx('boom'); for(const s3 of units){ if(s3.dead||s3.team===u.team||s3===t) continue; if(Math.hypot(s3.x-u.x,s3.y-u.y)<=1.6) dealDamage(s3,Math.round(dm*0.5),u.team); } killUnit(u,true); }   /* v411: 자폭 벌레 — 최초 타격 시 광역 폭발·소멸(직격 100%+주변 50%) */
}
function updateUnit(u,dt){
  if(!isFinite(u.x)||!isFinite(u.y)){ u.x=9; u.y=u.team==='blue'?20:12; }
  if(!isFinite(u.cd)) u.cd=0.1;
  if(u.spawnFx>0){ u.spawnFx-=dt; return; }
  if(u.comboCd>0) u.comboCd-=dt;
  if(u.key==='batqueen'&&!u.dead){ u._batCd=(u._batCd===undefined?5:u._batCd)-dt; if(u._batCd<=0){ u._batCd=5; var __bn=0; for(const b2 of units){ if(b2._bat===1&&!b2.dead) __bn++; } if(__bn<3){ var __bc=Object.assign({},CARDS.minions,{hp:180,dmg:35,count:1}); var __nb={id:uid++, key:'minions', team:u.team, c:__bc, r:0.34, x:clamp(u.x+0.3,0.7,COLS-0.7), y:clamp(u.y+(u.team==='blue'?-0.4:0.4),0.7,ROWS-0.7), hp:180, maxHp:180, cd:0.4, swing:0, bob:Math.random()*6.28, target:null, spawnFx:0.45, building:false, life:0, dead:false, stun:0, slowT:0, frozenT:0, chargeT:0, charging:false, dir:u.team==='blue'?-Math.PI/2:Math.PI/2}; __nb._bat=1; units.push(__nb); fx.push({x:u.x,y:u.y,t:0,dur:0.3,kind:'ring',col:'rgba(190,140,255,.7)'}); sfx('cast'); } } }   /* v411: 박쥐 여왕 — 5초마다 아기 박쥐 소환(동시 3기 상한·미니언 스프라이트 재사용) */
  if(u.burnT>0){ u.burnT-=dt; u.burnAcc+=dt;
    if(Math.random()<0.25) addParts(u.x,u.y-0.3,1,'#ff9d3c',0.8,0.3,-30);
    if(u.burnAcc>=0.5){ const __bd=Math.round(u.burnDps*u.burnAcc*(window.__raBurnDotMul?window.__raBurnDotMul():1)); u.burnAcc=0; u.hp-=__bd; u.hurt=0.06; addParts(u.x,u.y-0.4,2,'#ff9d3c',1.4,0.4,-30);   /* v195: 화염 연출 */
      floats.push({dx:(Math.random()*14-7),dy:(Math.random()*6-3),x:u.x+(Math.random()-0.5)*0.5,y:u.y-0.9,txt:__bd,t:0.55,col:'#ff9d3c',big:false});
      if(u.hp<=0){ u.hp=0; u.dead=true; killUnit(u,false); return; } } }
  if(u.venT>0){ u.venT-=dt; u.venAcc+=dt;   /* v324: 맹독 중독 틱 — 화상과 병렬 */
    if(Math.random()<0.25) addParts(u.x,u.y-0.3,1,'#a5e85c',0.8,0.3,-30);
    if(u.venAcc>=0.5){ const __vd=Math.round((u.venDps||0)*u.venAcc); u.venAcc=0;
      if(__vd>0){ u.hp-=__vd; u.hurt=0.06; addParts(u.x,u.y-0.4,2,'#a5e85c',1.4,0.4,-30);
        floats.push({dx:(Math.random()*14-7),dy:(Math.random()*6-3),x:u.x+(Math.random()-0.5)*0.5,y:u.y-0.9,txt:__vd,t:0.55,col:'#a5e85c',big:false});
        if(u.hp<=0){ u.hp=0; u.dead=true; killUnit(u,false); return; } } } }
  if(u.slowT>0) u.slowT-=dt;
  if(u.healer&&!u.dead&&u.hp<u.maxHp) u.hp=Math.min(u.maxHp,u.hp+10*dt);   /* v209: 힐러 특성 — 자가 재생 10/s */
  if(u.team==='blue'&&S.__rin==='relic_mend'&&!u.dead&&u.hp<u.maxHp) u.hp=Math.min(u.maxHp,u.hp+2*(S.__rinMul||1)*dt);   /* v218 증폭 */   /* v212: 재생의 인장 */
  if(u.stun>0){ u.stun-=dt; u.swing=0; return; }
  if(u.frozenT>0){ u.frozenT-=dt; u.swing=0; if(Math.random()<0.15) addParts(u.x,u.y-0.3,1,'#b4ebff',1.0,0.5,-15);   /* v195: 빙결 파편 */ return; }   /* v138: 빙결 — 이동·공격 불가, 콤보 원소 1로 계수 */
  if(u.building){ // 캐논(건물): 고정, 수명 있음
    u.life-=dt; if(u.life<=0){ killUnit(u,true); return; }
    u.cd-=dt; u.swing=Math.max(0,u.swing-dt);
    if(!u.target||u.target.dead){ u.target=null; let nbd=1e9;
      for(const e2 of units){ if(e2.dead||e2.team===u.team||e2.c.flying) continue;
        const nd=Math.hypot(e2.x-u.x,e2.y-u.y); if(nd<=u.c.range+0.3&&nd<nbd){ nbd=nd; u.target=e2; } } }
    if(u.target&&!u.target.dead&&u.cd<=0){ u.cd=u.c.hs*(1-0.04*Math.min(3,((S._sk&&S._sk.skc2)||0))); u.swing=0.3;
      shoot(u,u.target,u.c.dmg,'cannon',u.c.splash); }
    return;
  }
  if(u.c.heal){   /* v195: 성직자 이동 — 부상 아군 추적, 없으면 전진 */
    var __w=null,__wm=0.999; for(const a3 of units){ if(a3.dead||a3.team!==u.team||a3===u||a3.isTower) continue; var __r3=a3.hp/a3.maxHp; if(__r3<__wm){__wm=__r3;__w=a3;} }
    if(__w&&__wm<0.92&&dist(u,__w)>1.6){ u.x+=Math.sign(__w.x-u.x)*u.c.spd*dt*0.55; u.y+=Math.sign(__w.y-u.y)*u.c.spd*dt*0.55; }
    else if(__wm>=0.999){ u.y+=(u.team==='blue'?-1:1)*u.c.spd*dt*0.45; }
    u.x=Math.max(0.7,Math.min(COLS-0.7,u.x)); u.y=Math.max(0.7,Math.min(ROWS-0.7,u.y));
    u.cd-=dt;
    if(u.cd<=0){ u.cd=1.4; let healed=false;
      for(const a2 of units){ if(a2.dead||a2.team!==u.team||a2.hp>=a2.maxHp) continue;
        if(Math.hypot(a2.x-u.x,a2.y-u.y)<=2.5){ a2.hp=Math.min(a2.maxHp,a2.hp+u.c.heal); healed=true;
          floats.push({dx:(Math.random()*14-7),dy:(Math.random()*6-3),x:a2.x,y:a2.y-0.8,txt:'+'+u.c.heal,t:0.7,col:'#7dffa8',big:false});
          fx.push({x:a2.x,y:a2.y,t:0,dur:0.4,kind:'ring',col:'rgba(125,255,168,.8)'}); addParts(a2.x,a2.y,3,'#7dffa8',1.2,0.5,-20); } }
      if(healed) sfx('deploy'); }
    return; }
  if(!u.target||u.target.dead) u.target=acquire(u);
  if(!u.target) return;
  if(u.target.isTower&&u.c.targets!=='buildings'){ // 타워 행군 중 근접 적 우회 전환
    const near=nearestUnitInRange(u,3.5); if(near&&(!u._tgtAt||performance.now()-u._tgtAt>900)){ u.target=near; u._tgtAt=performance.now(); }   /* v660: 타겟 전환 0.9초 쿨다운 — 매 프레임 재선택으로 위치·타겟이 튀는 현상 방지 */
  }
  const d=dist(u,u.target);
  if(d<=u.c.range+(u.target.r||((u.target.c&&u.target.c.r)||0.5))){
    u.cd-=dt;
    if(u.cd<=0){ u.cd=u.c.hs*(1-0.04*Math.min(3,((S._sk&&S._sk.skc2)||0))); u.swing=(u.c.range>1.6?0.3:0.45); u._swd=u.swing;
      hitTarget(u,u.target, u.charging? u.c.dmg*2 : u.c.dmg);
      u.chargeT=0; u.charging=false; }
  } else {
    if(u.c.charge){ u.chargeT+=dt; u.charging=u.chargeT>1.1;
      if(u.charging&&Math.random()<0.35) addParts(u.x,u.y-0.3,1,'#ff9d3c',0.9,0.3,-20); }
    moveUnit(u,dt);
  }
  u.swing=Math.max(0,u.swing-dt);
}
function updateTower(t,dt){
  if(t.kind==='king'&&!t.active) return;
  t.cd-=dt; if(t.cd>0) return;
  const et=enemyOf(t.team);
  let best=t.target&&!t.target.dead&&dist(t,t.target)<=t.range*1.15?t.target:null; // 타겟 기억
  if(!best){ let bd=1e9;
    for(const u of units){ if(u.dead||u.team!==et||u.spawnFx>0.3) continue;
      const d=dist(t,u); if(d<=t.range&&d<bd){bd=d;best=u;} } }
  if(best){ t.target=best; t.cd=t.hs; shoot(t,best,t.dmg,'cannon'); muzzleStar(t,best);   /* v136 P14: 타워 포구 스타 버스트 머즐 플래시 */ }
  else t.target=null;
}

/* ---------- 투사체 & 파이어볼 ---------- */
function muzzleStar(t,tg){   // v136 P14: 타워 포구 스타 버스트 머즐 플래시(§5 파이프라인 4)
  try{ const a=Math.atan2(tg.y-t.y,tg.x-t.x), bx=t.x+Math.cos(a)*0.85, by=t.y+Math.sin(a)*0.85;
    fx.push({x:bx,y:by,t:0,dur:0.18,kind:'stmuz',a:a,rot:Math.random()*1.2});
    addParts(bx,by,3,'#ffe08a',2.0,0.25,0); }catch(e){}
}
function updateProjs(dt){
  for(const p of projs){
    if(p.kind==='meteorbit'){ if(p.delay>0){ p.delay-=dt; continue; } p.t+=dt/p.T; const _k2=Math.min(1,Math.max(0,p.t)); p.x=lerp(p.x0,p.x1,_k2); p.y=lerp(p.y0,p.y1,_k2); if(Math.random()<0.7) addParts(p.x,p.y,1,'#ff9d3c',0.8,0.3,0); if(_k2>=1){ p.done=true; explodeMeteorBit(p); } continue; }   /* v380: 파편 유성 비행 */
    if(p.kind==='plasmabolt'){ p.t+=dt/p.T; const _k3=Math.min(1,Math.max(0,p.t)); p.x=lerp(p.x0,p.x1,_k3); p.y=lerp(p.y0,p.y1,_k3); if(Math.random()<0.8) addParts(p.x,p.y,1,'#cf9dff',0.9,0.3,0); if(_k3>=1){ p.done=true; explodePlasma(p); } continue; }   /* v380: 플라즈마탄 비행 */
    if(p.kind==='fireball'){
      p.t+=dt/p.T; const k=Math.min(1,p.t);
      p.x=lerp(p.x0,p.x1,k); p.y=lerp(p.y0,p.y1,k);
      if(Math.random()<0.6) addParts(p.x,p.y,1,'#ffb14d',0.7,0.3,0);
      if(k>=1){ p.done=true; explodeFireball(p); }
      continue;
    }
    const tgt=p.target;
    if(tgt&&!tgt.dead){ p.tx=tgt.x; p.ty=tgt.y-((tgt.c&&tgt.c.flying)?0.5:0.2); }
    const dx=p.tx-p.x, dy=p.ty-p.y, d=Math.hypot(dx,dy), step=p.spd*dt;
    if(d<=step+0.05){ p.done=true;
      impactProj(p,tgt);
      if(tgt&&!tgt.dead) dealDamage(tgt,p.dmg,p.team);
      if(p.splash){ fx.push({x:p.tx,y:p.ty,t:0,dur:0.3,kind:'ring',col:'#ffb14d'});
        for(const s2 of units){ if(s2.dead||s2.team===p.team||s2===tgt||(s2.flying&&!p.hitsAir)) continue;   /* v405: 탄환 스플래시 비행 필터 */
          if(Math.hypot(s2.x-p.tx,s2.y-p.ty)<=p.splash) dealDamage(s2,Math.round(p.dmg*0.7),p.team); }
      if(p.slow){ for(const s2 of units){ if(s2.dead||s2.team===p.team||(s2.flying&&!p.hitsAir)) continue;   /* v405: 둔화 전파도 대공 여부 준수 */
        if(Math.hypot(s2.x-p.tx,s2.y-p.ty)<=p.splash){ s2.slowT=p.slow; floats.push({dx:(Math.random()*10-5),dy:0,x:s2.x,y:s2.y-1.2,txt:'❄ 둔화',t:0.7,col:'#7fe6ff',big:false}); } }
        if(tgt&&!tgt.dead&&Math.random()<0.25){ tgt.frozenT=1.2; fx.push({x:tgt.x,y:tgt.y,t:0,dur:0.5,kind:'ring',col:'rgba(180,235,255,.9)'}); addParts(tgt.x,tgt.y,5,'#b4ebff',2.0,0.4,-40); }   /* v138: 빙결 확정 부여(직격 25%) */ } } }
    else { p.x+=dx/d*step; p.y+=dy/d*step;
      if(p.dur) p.t+=dt;
      if(Math.random()<0.5) addParts(p.x,p.y,1,p.team==='blue'?'rgba(120,180,255,.9)':'rgba(255,140,140,.9)',0.4,0.22,0); }
  }
  projs=projs.filter(p=>!p.done);
}
/* v900: 화살비 전용 시전 — 폴백 castFireball 클론 오작동 수복 */
function castArrowrain(team,x,y){ const c=CARDS.arrowrain, et=enemyOf(team);
  fx.push({x,y,t:0,dur:0.5,kind:'warnring'}); fx.push({x,y,t:0,dur:0.45,kind:'ring',col:'rgba(255,236,180,.9)'}); addParts(x,y,18,'#ffecb4',3.0,0.5,70); addParts(x,y,10,'#d8c9a3',2.4,0.65,-70); sfx('cast'); S.spellQuiet=1.5;
  for(const u of units){ if(u.dead||u.team!==et) continue; if(Math.hypot(u.x-x,u.y-y)<=c.radius) dealDamage(u,spellDmg(c.dmg),team,true); }
  for(const t of towers){ if(t.dead||t.team!==et) continue; if(Math.hypot(t.x-x,t.y-y)<=c.radius+0.4) dealDamage(t,spellDmg(c.towerDmg),team); } }

function castSpellBase(key,team,x,y){ if(S.spells) S.spells[team]=(S.spells[team]||0)+1;   // v99 P8: 주문 사용 집계
  if(key==='healwind') castHealWind(team,x,y); else if(key==='meteor') castMeteor(team,x,y); else if(key==='blizzard') castBlizzard(team,x,y); else if(key==='zap') castZap(team,x,y); else if(key==='plasma') castPlasma(team,x,y); else if(key==='venom') castVenom(team,x,y); else if(key==='shock') castShock(team,x,y); else if(key==='arrowrain') castArrowrain(team,x,y); else castFireball(team,x,y);
}
/* v213: 회복의 바람 — 아군 광역 회복 */
function castHealWind(team,x,y){ var c=CARDS.healwind; if(window.__raSpellRangeMul){ var __rr=window.__raSpellRangeMul(); if(__rr&&__rr!==1&&c&&c.radius){ c=Object.assign({},c,{radius:c.radius*__rr}); } }
  fx.push({x,y,t:0,dur:0.6,kind:'ring',col:'rgba(143,230,168,.9)'}); fx.push({x,y,t:0,dur:3,kind:'healzone',r:c.radius,team:team}); addParts(x,y,12,'#8fe6a8',2.6,0.5,35); sfx('cast'); S.spellQuiet=1.2;   /* v409: 시전 플래시를 잔류 회복 존으로 통합 — 틱 힐 10dps(3초 총 30) */
  for(const u of units){ if(u.dead||u.team!==team||u.isTower) continue; if(Math.hypot(u.x-x,u.y-y)<=c.radius&&u.hp<u.maxHp){ var __hv=Math.min(c.heal,u.maxHp-u.hp); u.hp+=__hv; floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.1,txt:'+'+Math.round(__hv),t:0.8,col:'#8fe6a8',big:false}); } } }
/* v208: 유성우 — 즉시 착탄 광역+화상 3초 */
function castMeteor(team,x,y){ var c=CARDS.meteor, et=enemyOf(team); if(window.__raSpellRangeMul){ var __rr=window.__raSpellRangeMul(); if(__rr&&__rr!==1&&c&&c.radius){ c=Object.assign({},c,{radius:c.radius*__rr}); } }
  fx.push({x,y,t:0,dur:0.55,kind:'warnring'}); fx.push({x,y,t:0,dur:0.5,kind:'boom'}); fx.push({x,y,t:0,dur:0.35,kind:'flash'}); S.shake=0.6; S.spellQuiet=2.2; sfx('boom');
  addParts(x,y,26,'#ff9d3c',3.6,0.6,70); fx.push({x,y,t:0,dur:8,kind:'crater',r:c.radius,team:team});   /* v407: 틱 데미지 팀 필터용 */ fx.push({x,y,t:0,dur:4.5,kind:'burnzone',r:c.radius,team:team});   /* v326: 화염 분화구 8초+잔열 지역 4.5초(반경 내 화염 지속) */
  { const _kt2=towers.find(t=>t.team===team&&t.kind==='king'&&!t.dead)||{x:9,y:team==='blue'?29:3};   /* v380: 유성우 다발 — 본 낙하+유도 파편 유성 4발(파이어볼 계통 발사) */
    for(let _i=0;_i<4;_i++){ const _ma=Math.random()*6.2832, _mr=Math.sqrt(Math.random())*c.radius*0.85;
      const _mx=clamp(x+Math.cos(_ma)*_mr,0.4,COLS-0.4), _my=clamp(y+Math.sin(_ma)*_mr*0.55,0.4,ROWS-0.4);
      projs.push({kind:'meteorbit',team,x0:_kt2.x,y0:_kt2.y,x1:_mx,y1:_my,x:_kt2.x,y:_kt2.y,t:0,T:0.62+Math.random()*0.3,delay:_i*0.07,dmg:Math.round(spellDmg(c.dmg)*0.32)}); } }
  for(const u of units){ if(u.dead||u.team!==et) continue; if(Math.hypot(u.x-x,u.y-y)<=c.radius){ u.burnT=Math.max(u.burnT||0,3); u.burnDps=24; u.burnAcc=0; floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.2,txt:'🔥 화상',t:0.7,col:'#ff9d3c',big:false}); dealDamage(u,spellDmg(c.dmg),team,true); } }
  for(const t of towers){ if(t.dead||t.team!==et) continue; if(Math.hypot(t.x-x,t.y-y)<=c.radius+0.5) dealDamage(t,spellDmg(c.towerDmg),team); } }
/* v208: 눈보라 — 광역 둔화 3초 */
function castBlizzard(team,x,y){ var c=CARDS.blizzard, et=enemyOf(team); if(window.__raSpellRangeMul){ var __rr=window.__raSpellRangeMul(); if(__rr&&__rr!==1&&c&&c.radius){ c=Object.assign({},c,{radius:c.radius*__rr}); } }
  fx.push({x,y,t:0,dur:0.6,kind:'zap'}); fx.push({x,y,t:0,dur:0.5,kind:'ring',col:'rgba(160,220,255,.9)'}); addParts(x,y,16,'#bfe4ff',2.8,0.55,40); addParts(x,y,10,'#ffffff',2.2,0.7,-55); sfx('cast'); S.spellQuiet=1.6; fx.push({x,y,t:0,dur:6,kind:'snowzone',r:c.radius,team:team});   /* v326: 지속 눈 지역 — 6초간 반경 내 적 둔화 유지 */
  for(const u of units){ if(u.dead||u.team!==et) continue; if(Math.hypot(u.x-x,u.y-y)<=c.radius){ u.slowT=Math.max(u.slowT||0,c.slow); dealDamage(u,spellDmg(c.dmg),team,true); } }
  for(const t of towers){ if(t.dead||t.team!==et) continue; if(Math.hypot(t.x-x,t.y-y)<=c.radius+0.4) dealDamage(t,spellDmg(c.towerDmg),team); } }
function castZap(team,x,y){
  var c=CARDS.zap, et=enemyOf(team); if(window.__raSpellRangeMul){ var __rr=window.__raSpellRangeMul(); if(__rr&&__rr!==1&&c&&c.radius){ c=Object.assign({},c,{radius:c.radius*__rr}); } }
  fx.push({x,y,t:0,dur:0.4,kind:'zap'}); fx.push({x,y,t:0,dur:0.4,kind:'zapx'}); fx.push({x,y,t:0,dur:0.5,kind:'shockring'}); S.shake=0.3; S.spellQuiet=2.6; sfx('zap');   // v118: 자패 진정 기간
  fx.push({x,y,t:0,dur:0.3,kind:'flash'});
  addParts(x,y,14,'#ffe95e',3.6,0.45,50); fx.push({x,y,t:0,dur:3.5,kind:'stormzone',r:c.radius,team:team});   /* v408: 지속 번개 폭풍 존 */
  for(const u of units){ if(u.dead||u.team!==et) continue;
    if(Math.hypot(u.x-x,u.y-y)<=c.radius){ u.stun=c.stun; floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.2,txt:'⚡ 기절',t:0.7,col:'#ffe95e',big:false}); dealDamage(u,spellDmg(c.dmg),team,true); } }
  var __ch=null,__chd=1e9;
  for(const u2 of units){ if(u2.dead||u2.team!==et||u2.stun>0) continue; var __d2=Math.hypot(u2.x-x,u2.y-y); if(__d2>c.radius&&__d2<=c.radius+2.2&&__d2<__chd){ __chd=__d2; __ch=u2; } }
  if(__ch){ __ch.stun=c.stun*0.8; dealDamage(__ch,Math.round(spellDmg(c.dmg)*0.4),team,true); fx.push({x:x,y:y,tx:__ch.x,ty:__ch.y,t:0,dur:0.22,kind:'bolt'}); addParts(__ch.x,__ch.y,6,'#ffe95e',2.4,0.3,30); }   /* v138: 전기 연쇄 번개 — 반경 밖 최근접 1기 */
  for(const t of towers){ if(t.dead||t.team!==et) continue;
    if(Math.hypot(t.x-x,t.y-y)<=c.radius+0.4) dealDamage(t,spellDmg(c.towerDmg),team); }
}
function castFireball(team,x,y){
  const kt=towers.find(t=>t.team===team&&t.kind==='king'&&!t.dead)||{x:9,y:team==='blue'?29:3};
  const d=Math.hypot(x-kt.x,y-kt.y);
  { const x1c=clamp(x,0.4,COLS-0.4), y1c=clamp(y,0.4,ROWS-0.4), T0=Math.max(0.5,d/9);
    projs.push({kind:'fireball',team,x0:kt.x,y0:kt.y,x1:x1c,y1:y1c,x:kt.x,y:kt.y,t:0,T:T0});
    fx.push({x:x1c,y:y1c,t:0,dur:T0+0.2,kind:'warnring'});S.spellQuiet=T0+2.6; }   // v118: 파이어볼 진정 기간 — 비행·여진 동안 신규 줌인 억제(일반 전투 피해 포함)
  sfx('cast');
}
function explodeFireball(p){
  const c=CARDS.fireball, et=enemyOf(p.team);
  fx.push({x:p.x1,y:p.y1,t:0,dur:0.7,kind:'boom'}); S.shake=0.5; sfx('boom'); fx.push({x:p.x1,y:p.y1,t:0,dur:5,kind:'crater',r:1.4,team:p.team});   /* v407: 틱 데미지 팀 필터용 */
  addParts(p.x1,p.y1,22,'#ffb14d',3.4,0.6,60); addParts(p.x1,p.y1,9,'#ffd27a',2.8,0.75,-85);
  fx.push({x:p.x1,y:p.y1,t:0,dur:0.3,kind:'flash'});
  fx.push({x:p.x1,y:p.y1,t:0,dur:0.5,kind:'ring',col:'rgba(255,177,77,.9)'});
  fx.push({x:p.x1,y:p.y1,t:0,dur:0.2,kind:'flash'});
  for(const u3 of units){ if(u3.dead||u3.team!==et) continue; if(Math.hypot(u3.x-p.x1,u3.y-p.y1)<=c.radius){ u3.burnT=Math.max(u3.burnT||0,2); u3.burnDps=18; u3.burnAcc=0; } }   /* v138: 지속 화염 — 폭발 지점 적 2초 도트 */
  for(const u of units){ if(u.dead||u.team!==et) continue;
    if(Math.hypot(u.x-p.x1,u.y-p.y1)<=c.radius) dealDamage(u,spellDmg(c.dmg),p.team,true); }
  for(const t of towers){ if(t.dead||t.team!==et) continue;
    if(Math.hypot(t.x-p.x1,t.y-p.y1)<=c.radius+0.5) dealDamage(t,spellDmg(c.towerDmg),p.team); }
}

/* v380: 파편 유성 착탄 — 소형 폭발+부분 피해(화상은 본 낙하 전담, 중복 부여 없음) */
function explodeMeteorBit(p){
  fx.push({x:p.x1,y:p.y1,t:0,dur:0.4,kind:'boom'}); fx.push({x:p.x1,y:p.y1,t:0,dur:0.25,kind:'flash'}); fx.push({x:p.x1,y:p.y1,t:0,dur:0.45,kind:'ring',col:'rgba(255,177,77,.85)'});
  addParts(p.x1,p.y1,10,'#ffb14d',2.6,0.5,45);
  const et=enemyOf(p.team);
  for(const u of units){ if(u.dead||u.team===p.team) continue; if(Math.hypot(u.x-p.x1,u.y-p.y1)<=1.0) dealDamage(u,p.dmg,p.team,true); }
}
/* v324+380: 플라즈마 — 플라즈마탄 발사(착탄 단일 대상 280+화상 3초)+잔류 존 4.2초 */
function castPlasma(team,x,y){ var c=CARDS.plasma; if(window.__raSpellRangeMul){ var __rr=window.__raSpellRangeMul(); if(__rr&&__rr!==1&&c&&c.radius){ c=Object.assign({},c,{radius:c.radius*__rr}); } }
  const _kt=towers.find(t=>t.team===team&&t.kind==='king'&&!t.dead)||{x:9,y:team==='blue'?29:3};
  const x1c=clamp(x,0.4,COLS-0.4), y1c=clamp(y,0.4,ROWS-0.4), _T0=Math.max(0.5,Math.hypot(x-_kt.x,y-_kt.y)/10);
  projs.push({kind:'plasmabolt',team,x0:_kt.x,y0:_kt.y,x1:x1c,y1:y1c,x:_kt.x,y:_kt.y,t:0,T:_T0});
  fx.push({x:x1c,y:y1c,t:0,dur:_T0+0.2,kind:'beam',x0:_kt.x,y0:_kt.y,T:_T0});   /* v406: 타워 발사 빔 — 생성형 그래픽 */
  fx.push({x:x1c,y:y1c,t:0,dur:_T0+0.25,kind:'warnring'}); S.spellQuiet=_T0+2.0; sfx('cast'); }
function explodePlasma(p){ const c=CARDS.plasma, et=enemyOf(p.team), x=p.x1, y=p.y1, team=p.team;
  fx.push({x,y,t:0,dur:0.35,kind:'flash'}); fx.push({x,y,t:0,dur:0.5,kind:'ring',col:'rgba(207,157,255,.9)'}); fx.push({x,y,t:0,dur:0.55,kind:'shockring'}); addParts(x,y,12,'#cf9dff',3.0,0.5,45); S.shake=0.35; sfx('zap');
  fx.push({x,y,t:0,dur:4.2,kind:'plasmazone',r:c.radius,team:team});   /* v380: 공격지역 지속 그래픽 존(시각 전용 — 밸런스 불변) */
  var __bt=null,__bd=1e9;
  for(const u of units){ if(u.dead||u.team!==et||u.isTower) continue; var __d3=Math.hypot(u.x-x,u.y-y); if(__d3<=c.radius&&__d3<__bd){ __bd=__d3; __bt=u; } }
  if(__bt){ __bt.burnT=Math.max(__bt.burnT||0,3); __bt.burnDps=20; __bt.burnAcc=0; dealDamage(__bt,spellDmg(c.dmg),team,true); floats.push({dx:(Math.random()*10-5),dy:0,x:__bt.x,y:__bt.y-1.4,txt:'🌀 '+Math.round(spellDmg(c.dmg)),t:0.8,col:'#cf9dff',big:true}); fx.push({x:__bt.x,y:__bt.y,t:0,dur:0.4,kind:'ring',col:'rgba(230,210,255,.95)'}); addParts(__bt.x,__bt.y,10,'#e6d2ff',2.6,0.5,35); }
  for(const t of towers){ if(t.dead||t.team!==et) continue; if(Math.hypot(t.x-x,t.y-y)<=c.radius+0.5) dealDamage(t,spellDmg(c.towerDmg),team); } }
/* v324: 맹독 안개 — 광역 중독 틱 6초 */
function castVenom(team,x,y){ var c=CARDS.venom, et=enemyOf(team); if(window.__raSpellRangeMul){ var __rr=window.__raSpellRangeMul(); if(__rr&&__rr!==1&&c&&c.radius){ c=Object.assign({},c,{radius:c.radius*__rr}); } }
  fx.push({x,y,t:0,dur:0.7,kind:'ring',col:'rgba(165,232,92,.85)'}); fx.push({x,y,t:0.15,dur:0.9,kind:'ring',col:'rgba(165,232,92,.5)'}); fx.push({x,y,t:0,dur:6,kind:'venomzone',r:c.radius,team:team});   /* v409: 존 틱 팀 필터용 */ addParts(x,y,16,'#a5e85c',2.8,0.6,25); sfx('cast'); S.spellQuiet=1.6;
  for(const u of units){ if(u.dead||u.team!==et) continue; if(Math.hypot(u.x-x,u.y-y)<=c.radius){ u.venT=Math.max(u.venT||0,6); u.venDps=30; u.venAcc=0; floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.2,txt:'☠ 중독',t:0.7,col:'#a5e85c',big:false}); dealDamage(u,spellDmg(c.dmg),team,true); } }
  for(const t of towers){ if(t.dead||t.team!==et) continue; if(Math.hypot(t.x-x,t.y-y)<=c.radius+0.4) dealDamage(t,spellDmg(c.towerDmg),team); } }
/* v324: 충격파 — 광역 기절 0.5초 */
function castShock(team,x,y){ var c=CARDS.shock, et=enemyOf(team); if(window.__raSpellRangeMul){ var __rr=window.__raSpellRangeMul(); if(__rr&&__rr!==1&&c&&c.radius){ c=Object.assign({},c,{radius:c.radius*__rr}); } }
  fx.push({x,y,t:0,dur:0.45,kind:'zapx'}); fx.push({x,y,t:0,dur:0.55,kind:'ring',col:'rgba(255,233,94,.9)'}); fx.push({x,y,t:0,dur:0.6,kind:'shockring'}); addParts(x,y,18,'#ffe95e',3.2,0.55,55); S.shake=0.5; S.spellQuiet=2.4; sfx('boomL');
  for(const u of units){ if(u.dead||u.team!==et) continue; if(Math.hypot(u.x-x,u.y-y)<=c.radius){ u.stun=Math.max(u.stun||0,c.stun); floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.2,txt:'💫 기절',t:0.7,col:'#ffe95e',big:false}); dealDamage(u,spellDmg(c.dmg),team,true); } }
    for(const u of units){ if(u.dead||u.team!==et) continue; var __kd=Math.hypot(u.x-x,u.y-y); if(__kd<=c.radius&&__kd>0.01){ var __kx=(u.x-x)/__kd*0.8, __ky=(u.y-y)/__kd*0.8; u.x=Math.max(0.7,Math.min(COLS-0.7,u.x+__kx)); u.y=Math.max(0.7,Math.min(ROWS-0.7,u.y+__ky)); } }   /* v409: 넉백 0.8타일 — 중심 방사형·필드 클램프 */

  for(const t of towers){ if(t.dead||t.team!==et) continue; if(Math.hypot(t.x-x,t.y-y)<=c.radius+0.4) dealDamage(t,spellDmg(c.towerDmg),team); } }

/* ---------- 피해 / 파괴 / 승패 (REA 설계도 §2·§6) ---------- */
function dealDamage(e,dmg,fromTeam,fromSpell){
  try{ if(e&&!e.isTower) tutCombat(); }catch(e2){}   /* v147: 첫 교전 관전 훅 */
   // v114: fromSpell — 주문(파이어볼·자패) 피해는 줌인 유발 없음, 일반 유닛 교전만 줌인
  if(S&&S.relic==='relic_atk'&&fromTeam==='blue'&&e&&e.team==='red'&&!e.isTower) dmg=Math.round(dmg*1.1);   // v109 #13: 유물 — 전투 문장
  if(fromTeam==='blue'&&e&&e.team==='red'&&!e.isTower&&fromSpell!==true) dmg=Math.round(dmg*(1+0.08*((S._sk&&S._sk.off1)||0)+0.06*((S._sk&&S._sk.off2)||0)+0.12*((S._sk&&S._sk.off3)||0)));   // v119: 스킬트리 공세 계통 — 일반 유닛 공격만(주문 제외)
  if(e&&e.team==='blue'){ dmg=Math.max(1,Math.round(dmg*(1-0.03*Math.min(3,((S._sk&&S._sk.skf1)||0))))); }   /* v627 가호의 문양 — 아군(유닛·타워) 피해 감소 */
  if(fromTeam==='blue'&&S.theme==='lava'&&!e.isTower) dmg=Math.round(dmg*1.02);   /* v220: 용암 테마 보너스 — 아군 공격 +2% */
  var __rinM=1; if(S.__rin==='relic_frenzy') __rinM*=1.15*(S.__rinMul||1);   /* v218 증폭 */ if(S.__rin==='relic_bulwark') __rinM*=0.9; if(S.__rin==='relic_gamble') __rinM*=(S.__rinRoll||1); if(fromTeam==='blue'&&e&&!e.isTower&&__rinM!==1) dmg=Math.round(dmg*__rinM); if(fromTeam==='red'&&S.__rin==='relic_guard') dmg=Math.round(dmg*0.92);   /* v297: 수호 룬 */   /* v212: 인런 렐릭 — 공세·방벽·도박 */
  if(e.dead) return;
  try{ if(fromTeam==='red'&&e&&e.team==='blue'&&S._diag){ if(e.isTower){ S._diag.td.push({at:(S._diag.clk||0),d:dmg}); } else { S._diag.all=(S._diag.all||0)+dmg; if(source&&source.c&&source.c.flying) S._diag.air=(S._diag.air||0)+dmg; } } }catch(__dge){}   /* v637: \ud328\ubc30 \ubcf4\uace0\uc11c \uc9c4\ub2e8 \uc218\uc9d1 */
  if(fromTeam==='red'&&e&&!e.isTower) dmg=Math.round(dmg*__raDiffDmg());   /* v208: 난이도 — 적 공격력 배율 */
  var __st=((e.burnT>0)?1:0)+((e.slowT>0)?1:0)+((e.stun>0)?1:0)+((e.frozenT>0)?1:0);
  var __mult=__st>=4?2.5:(__st>=3?2:(__st===2?1.4:1));   /* v211: 4원소 궁극 quad_arcane ×2.5 */
  dmg=Math.round(dmg*__mult);
  var __weak=(e.slowT>0||e.stun>0||e.frozenT>0)?1.25:1;   /* v208: 약점 강타 — 상태이상 노출 대상 +25% */
  if(__weak>1){ dmg=Math.round(dmg*__weak); if(!(e.comboCd>0)){ e.comboCd=1.2; floats.push({dx:(Math.random()*10-5),dy:(Math.random()*4-2),x:e.x,y:e.y-(e.r||0.45)-1.6,txt:'약점 강타!',t:0.75,col:'#7fe6ff',big:false}); } }
  if(fromTeam==='blue'&&e&&!e.isTower&&Math.random()<(0.12+0.05*Math.min(3,((S._sk&&S._sk.skc1)||0)))){ dmg=Math.round(dmg*2); floats.push({dx:(Math.random()*14-7),dy:(Math.random()*6-3),x:e.x,y:e.y-(e.r||0.45)-1.9,txt:'치명타!',t:0.9,col:'#ffd54f',big:true}); sfx('crown'); }   /* v208: 크리티컬 12% ×2 — 아군 공격 한정 */
  if(__st>=2&&!(e.comboCd>0)){
    e.comboCd=1.2;
    var __ck=(e.burnT>0?'b':'')+(e.slowT>0?'s':'')+(e.stun>0?'t':'')+(e.frozenT>0?'f':'');
    var __cn=__st>=3?'3원소 대콤보 ×2!':((({bs:'증기 폭발',bt:'용암 감전',bf:'서리 화염',st:'감전 빙결',sf:'혹한 서리',tf:'파쇄 얼음'})[__ck]||'2원소 콤보')+' +40%');   /* v210: 명명된 2원소 콤보 6종 */
    floats.push({dx:(Math.random()*14-7),dy:(Math.random()*6-3),x:e.x,y:e.y-(e.r||0.45)-1.1,txt:(__st>=4?'4원소 붕괴 ×2.5!':__cn),t:0.9,col:__st>=4?'#c77dff':(__st>=3?'#ff9d3c':'#ffe95e'),big:true});
    if(__st>=3) addParts(e.x,e.y,__st>=4?20:12,__st>=4?'#c77dff':'#ff9d3c',3,0.5,60); if(__st>=3) addParts(e.x,e.y,__st>=4?14:8,'#7fe6ff',2.6,0.45,45); if(__st>=4) sfx('boomL');   /* v211 파티클 + v214: 4원소 궁극 사운드 */
    fx.push({x:e.x,y:e.y,t:0,dur:0.35,kind:'ring',col:__st>=3?'rgba(255,157,60,.9)':'rgba(255,233,94,.9)'});
  }
  if((e.shield||0)>0){ const ab=Math.min(e.shield,dmg); e.shield-=ab; dmg-=ab; }
  e.hp-=dmg; e.hurt=0.09;
  if(!(e===S.boss)&&!(e.isTower)&&fromSpell!==true&&!(S.focusGap>0)&&!(S.spellQuiet>0)&&S.cam){ if(S.focus){ if((S._now>=(S._rTg||0))&&Math.hypot(e.x*TILE-S.focus.x,e.y*TILE-S.focus.y)>2.5*TILE){ raFocus(e.x*TILE,e.y*TILE,1.9,e,true); S._rTg=S._now+0.8; } }   /* v178: 줌 중 신규 교전 → 줌 이동(0.8s 스로틀·2.5타일 이상) */
  else if(S.cam.z<=1.05&&!(S._zSpot&&S._now<S._zSpot.exp&&Math.abs(e.x*TILE-S._zSpot.x)<3*TILE&&Math.abs(e.y*TILE-S._zSpot.y)<3*TILE)){ raFocus(e.x*TILE,e.y*TILE,1.9,e); } }   /* v175 P2: 감시견 해제 지점 동일교전 재점화 억제(6s) */   // v113 완전복귀 게이트 + v114 주문 피해 제외   // v113: 카메라가 1배로 완전 복귀한 뒤에만 신규 줌인 허용 — 줌인·복귀 중 화염병 등 추가 피해로 재점화되는 것 차단   // v112: 타워 피격은 줌인 유발하지 않음 — 유닛 교전만(왕관 파괴 강제 줌인은 유지)   // v111: 신 포커스 시스템 — 단일 생성자 경유(좌표 즉시 확정)   // v91: 줌 펄스 쿨다운 — 지속 교전 중 1.6배 고정 방지
  const big=dmg>=150;
  floats.push({dx:(Math.random()*14-7),dy:(Math.random()*6-3),x:e.x+(Math.random()-0.5)*0.7,y:e.y-(e.r||0.45)-0.35-Math.random()*0.5,txt:Math.round(dmg)+(big?'!':''),t:big?0.9:0.7,col:big?'#ff9d3c':(fromTeam==='blue'?'#bfe0ff':'#ffd2d2'),big});
  if(e.isTower&&e.kind==='king') e.active=true;   // 킹타워 피격 시 각성
  if(e.isTower&&e.kind==='king'&&e.team==='blue'&&e.hp<e.maxHp*0.3&&!S.__kingWarn){ S.__kingWarn=1; banner('⚠ 왕 타워 위험!',2000); sfx('boomL'); }   /* v214: 왕타워 위험 경고 1회 */
  if(e.hp<=0){ e.hp=0; e.dead=true;
    if(fromTeam&&S.kills&&!e.isTower) S.kills[fromTeam]++;
    if(!e.isTower&&S.deaths&&e.team) S.deaths[e.team]=(S.deaths[e.team]||0)+1;   // v99 P8: 데스 집계
  if(e.isTower&&e.kind==='king'&&fromTeam==='blue'){ try{ var __mi0=(window.__raMapIdx?__raMapIdx():0); if(__mi0>(parseInt(localStorage.getItem('ra_map_clear_v1')||'-1',10))) localStorage.setItem('ra_map_clear_v1',String(__mi0)); }catch(__e){} try{ var __cd0=parseInt(localStorage.getItem('ra_diff_clear_v1')||'-1',10)||-1; var __dc0=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0; if(__dc0>__cd0) localStorage.setItem('ra_diff_clear_v1',String(__dc0)); }catch(__e){} }   /* v209: 난이도 토벌 기록 — 다음 난이도 해금 */
  if(fromTeam==='blue'&&!e.isTower){ try{ var __kg=parseInt(localStorage.getItem('ra_diff_clear_v1')||'-1',10)+1; if(typeof P!=='undefined'&&P&&typeof P.elixir==='number') P.elixir=Math.min(ELX_MAX,P.elixir+0.04*(1+Math.max(0,__kg))*(S&&S.__rin==='relic_hoard'?2*(S.__rinMul||1):1)   /* v218 증폭 */);   /* v212: 금고의 인장 — 보상 2배 */ }catch(__e){} }   /* v209: 처치 보상 — 킬 엘릭서(토벌 단계 계수, killGoldBonus 프레임) */
  if(!e.isTower&&e.split&&e.team==='red'){ setTimeout(function(){ try{ if(S.over) return; var __sc=Object.assign({},CARDS.minions,{hp:70,dmg:22,name:'분열체',count:1}); for(var __si=0;__si<2;__si++){ units.push({id:uid++, key:'minions', team:'red', c:__sc, r:0.32, x:clamp(e.x+(__si?0.35:-0.35),0.7,COLS-0.7), y:clamp(e.y+0.3,0.7,ROWS-0.7), hp:70, maxHp:70, cd:0.4, swing:0, bob:Math.random()*6.28, target:null, spawnFx:0.45, building:false, life:0, dead:false, stun:0, slowT:0, frozenT:0, chargeT:0, charging:false, dir:Math.PI/2}); } }catch(__e){} },60); }   /* v209: 분열 특성 — 사망 시 소형 2체 */
    if(e.isTower) destroyTower(e,fromTeam); else killUnit(e,false); }
}
function killUnit(u,expire){
  u.dead=true;
  fx.push({x:u.x,y:u.y,t:0,dur:0.4,kind:'poof'});
  if(DIESPR[u.key]) fx.push({x:u.x,y:u.y,t:0,dur:0.55,kind:'die',key:u.key,team:u.team});
  addParts(u.x,u.y,u.maxHp>=900?16:7,u.maxHp>=900?'#ffe08a':'#cfd6e0',u.maxHp>=900?3:2.2,0.5,-40);
  if(!expire&&u.maxHp>=900){ S.slow=0.45; S.clash={x:u.x,y:u.y,a:1}; }  // 대형 킬 하이라이트
  if(!expire) sfx('hit');
}
function destroyTower(t,fromTeam){
  fx.push({x:t.x,y:t.y,t:0,dur:0.9,kind:'boom'});
  S.shake=0.8; S.slow=0.6; S.clash={x:t.x,y:t.y,a:1};  // 타워 파괴 클로즈업
  sfx('boom');
  addParts(t.x,t.y,24,'#d8dee8',3.6,0.9,90);
  if(fromTeam) fx.push({x:t.x,y:t.y,tx:9*TILE,ty:fromTeam==='blue'?H+30:-30,t:0,dur:0.95,kind:'crownfly'});
  const kt=towers.find(k=>k.team===t.team&&k.kind==='king'); if(kt) kt.active=true;
  if(!fromTeam) return;
  if(t.kind==='king'){
    S.crowns[fromTeam]=3;
    banner(fromTeam==='blue'?'킹타워 파괴! 👑👑👑':'킹타워가 무너졌어요…');
    finish(fromTeam);
  } else {
    S.crowns[fromTeam]++; try{ tutCrown(fromTeam); }catch(e){}   /* v147 */
    if(fromTeam==='blue'&&!S.bossSpawned&&!S.over){ spawnBossNow(); }   /* v192: 첫 적군 타워 파괴 즉시 강림 */
    banner(fromTeam==='blue'?'타워 파괴! 왕관 획득 👑':'아군 타워가 파괴됐어요…');
    S.slow=3.0;   // v116: 타워 파괴 줌인 삭제(사용자 지정) — 슬로모·왕관 연출은 유지   // v113: 이미 줌인 중이면 강제 대체하지 않음(슬로모는 유지)   // v102 #9 슬로모 + v111: 강제 포커스(진행 중 포커스 대체)   // v102 #9: 마지막 왕관 순간 3초 슬로모 하이라이트(고정 클로즈업)
    sfx('crown');
    if(typeof showEmote==='function' && Math.random()<0.5) setTimeout(()=>showEmote(fromTeam==='red'?'😂':'😭','red'),700);
    if(S.overtime) finish(fromTeam);   // 서든데스: 왕관 즉시 승부
  }
}
function finish(winner){
  try{ document.getElementById('screen-battle').classList.remove('sd-mode'); }catch(e){ }   /* v194 */
  if(S.over) return;
  S.over=true; S.winner=winner; try{ var __xu=S.__used||{}; var __mx=__cXpMap(); var __lvB={}; Object.keys(__xu).forEach(function(k){ __lvB[k]=__cLv(k); }); var __dfb=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0; var __today=new Date().toISOString().slice(0,10); var __firstw=(winner==='blue'&&localStorage.getItem('ra_daily_v1')!==__today); var __tb=(winner==='blue'&&S.theme==='wasteland')?1:0; var __xg=0; Object.keys(__xu).forEach(function(k){ var __add=(winner==='blue'?2:1)+__dfb+(__firstw?2:0)+__tb; if(S&&S.__rin==='relic_boom') __add*=2;   /* v297: 번영 — 보상 2배 */ __mx[k]=(__mx[k]||0)+__add; __xg+=__add; }); try{ localStorage.setItem('ra_xp_gain_v1',String(__xg)); }catch(__e){}   /* v213 + v220: 황야 XP+1·획득량 기록 */ if(winner==='blue'){ try{ localStorage.setItem('ra_daily_v1',__today); }catch(__e){} } if(__firstw) setTimeout(function(){ try{ banner('🌅 첫 승 보너스 XP +2!',2200); sfx('crown'); }catch(e){} },1600);   /* v218 */ try{ localStorage.setItem('ra_cardxp_v1',JSON.stringify(__mx)); }catch(__e){}   /* v213: 난이도 XP +첫승 가산 */ var __ups=Object.keys(__xu).filter(function(k){ return __cLv(k)>__lvB[k]; }); if(__ups.length){ var __un=__ups.map(function(k){ return (CARDS[k]||{}).name||k; }).join(', '); try{ localStorage.setItem('ra_lvup_v1',__ups.join(',')); }catch(__e){} setTimeout(function(){ try{ banner('🆙 카드 Lv.UP! '+__un,2400); sfx('crown'); }catch(e){} },500); }   /* v212 P17: Lv.UP 배너 팝업 */ }catch(__e){} if(winner==='blue'){ var __dfv=(function(){try{return Math.max(0,Math.min(2,parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0))}catch(e){return 0}})(), __spm=(1+__dfv)*(S&&S.__rin==='relic_boom'?2:1),   /* v297: 번영 — SP 2배 */ __sts=(typeof spState==='function')?spState():{sp:0,total:0}; __sts.sp+=__spm; __sts.total+=__spm; try{ if(typeof spSave==='function') spSave(__sts); else localStorage.setItem('ra_sp_v1',JSON.stringify(__sts)); }catch(e){} try{ localStorage.setItem('ra_sp_gain_v1',String(__spm)); }catch(e){} setTimeout(function(){ try{ banner('🎓 SP +'+__spm+' 획득 (난이도 보너스 ×'+__spm+')',2200); sfx('crown'); }catch(e){} },2200); }   /* v296: 난이도별 SP 배율 */ try{ var __win=(S.winner==='blue'); if(__win){ var __w1=(parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0)+1, __s1=(parseInt(localStorage.getItem('ra_streak_v1')||'0',10)||0)+1; localStorage.setItem('ra_wins_v1',String(__w1)); localStorage.setItem('ra_streak_v1',String(__s1)); try{ if(__s1>(parseInt(localStorage.getItem('ra_streak_best_v1')||'0',10)||0)) localStorage.setItem('ra_streak_best_v1',String(__s1)); }catch(e){} if(__s1%3===0) setTimeout(function(){ try{ banner('🔥 '+__s1+'연승!',2200); sfx('crown'); }catch(e){} },3200); } else { localStorage.setItem('ra_losses_v1',String((parseInt(localStorage.getItem('ra_losses_v1')||'0',10)||0)+1)); localStorage.setItem('ra_streak_v1','0'); } }catch(__e){} try{ var __su=(function(){try{return Math.max(0,Math.min(1,parseInt(localStorage.getItem('ra_slot_used_v1')||'0',10)||0))}catch(e){return 0}})(), __ss=(function(){try{var x=JSON.parse(localStorage.getItem('ra_slot_stats_v1')||'[]');return (Array.isArray(x)&&x.length>=2)?x:[{w:0,l:0},{w:0,l:0}]}catch(e){return [{w:0,l:0},{w:0,l:0}]}})(); if(S.winner==='blue')__ss[__su].w++; else __ss[__su].l++; localStorage.setItem('ra_slot_stats_v1',JSON.stringify(__ss)); }catch(e){}   /* v298: 덱 슬롯별 전적 */   /* v213: 전적 카운터·연승 */
    try{ var __st=spState(); var __g=(winner==='blue')?3:1; __st.sp+=__g; __st.total+=__g; spSave(__st); setTimeout(function(){ toast('🎓 전술 SP +'+__g); },900); }catch(e){}   // v119: 승리 보상 SP — 승리 +3·패배 +1, 영구 저장 S.endTimer=1.4; P.sel=null; syncHand();
  if(winner==='blue') sfx('win'); else if(winner==='red') sfx('lose');
  bgmStop();
}
function fwVictory(){   /* v140: 승리 연출 — 결과 패널 위 폭죽 파티클+왕관 낙하(DOM/CSS — 루프 정지와 무관·모바일 저부담, 파티클 예산 26발) */
  var ov=document.getElementById('overlay-result'); if(!ov) return;
  var fc=document.createElement('div'); fc.className='fw-layer';
  var cols=['#FFD54F','#FF9D3C','#7FB0FF','#F87171','#B4EBFF'];
  for(var i=0;i<26;i++){ var s=document.createElement('span'); s.className='fw-p';
    var ang=Math.random()*6.283, d=40+Math.random()*90;
    s.style.setProperty('--dx',(Math.cos(ang)*d).toFixed(0)+'px');
    s.style.setProperty('--dy',(Math.sin(ang)*d-30).toFixed(0)+'px');
    s.style.setProperty('--dd',(0.7+Math.random()*0.9).toFixed(2)+'s');
    s.style.setProperty('--dl',(Math.random()*0.5).toFixed(2)+'s');
    s.style.left=(38+Math.random()*24)+'%'; s.style.top=(30+Math.random()*20)+'%';
    s.style.background=cols[i%cols.length];
    fc.appendChild(s); }
  var cr=document.createElement('div'); cr.className='fw-crown'; cr.textContent='\uD83D\uDC51'; fc.appendChild(cr);
  ov.appendChild(fc); setTimeout(function(){ try{ fc.remove(); }catch(e){} },4200);
}
function showResult(){
  const w=S.winner;
  const crowns=S.crowns.blue, crownR=S.crowns.red;
  const tHp=towers.filter(t=>t.team==='blue'&&!t.dead).reduce((a,t)=>a+t.hp,0);
  const tMax=towers.filter(t=>t.team==='blue').reduce((a,t)=>a+t.maxHp,0)||1;
  const tPct=Math.round(tHp/tMax*100);
  const timeLeft=Math.max(0,Math.round(S.t||0));
  const killsB=(S.kills&&S.kills.blue)||0;
  const score=crowns*300+killsB*15+Math.round(tPct*2)+timeLeft;
  const ranks=[['SSS',1600],['SS',1200],['S',850],['A',550],['B',0]];
  let ri=(w==='blue')?ranks.findIndex(r=>score>=r[1]):4;
  if(ri<0) ri=4;
  $('#r-title').textContent = w==='blue'?'승리!':w==='red'?'패배…':'무승부';
  if(w==='blue'){ try{ fwVictory(); }catch(e){} }   /* v140: 승리 연출 — 폭죽 파티클+왕관 낙하 */
  $('#r-title').style.color = w==='blue'?'#f7c531':w==='red'?'#ff8f8f':'#cfe0ff';
  $('#r-art').src = w==='blue'? RART.win : w==='red'? RART.lose : RART.win;
  $('#r-crowns').textContent = '👑'.repeat(crowns)+' ⚔️ '+'👑'.repeat(crownR);
  $('#r-sub').innerHTML = `최종 왕관 <b>${crowns} : ${crownR}</b>${S.overtime?' · 연장전':''}<br>총점 <b>${score}</b>`;
  $('#rt-crown').textContent=crowns*300;
  $('#rt-kill').textContent=killsB*15;
  $('#rt-kd').textContent=killsB+' / '+((S.deaths&&S.deaths.blue)||0);
  $('#rt-spell').textContent=((S.spells&&S.spells.blue)||0)+'회';
  $('#rt-hp').textContent=tPct*2;
  $('#rt-time').textContent=timeLeft;
  try{ var __e1=document.getElementById('rt-sbest'); if(__e1) __e1.textContent=(localStorage.getItem('ra_streak_best_v1')||'0')+'연승'; }catch(e){}
  try{ var __td2=new Date().toISOString().slice(0,10); var __e2=document.getElementById('rt-first'); if(__e2) __e2.textContent=localStorage.getItem('ra_daily_v1')===__td2?'소진':'대기'; }catch(e){}
  try{ var __e3=document.getElementById('rt-xp'); var __xg3=localStorage.getItem('ra_xp_gain_v1'); if(__e3) __e3.textContent=__xg3?('+'+__xg3):'-'; }catch(e){}
  try{ var __e4=document.getElementById('rt-sp'); var __sg3=localStorage.getItem('ra_sp_gain_v1'); if(__e4) __e4.textContent=__sg3?('+'+__sg3):'-'; }catch(e){}
  try{ var __mirT=setInterval(function(){ try{ var __bar2=document.getElementById('ra-stats'); var __mir=document.getElementById('rt-mirror'); if(!__mir){ clearInterval(__mirT); return; } if(__bar2&&__bar2.textContent){ var __bt=__bar2.textContent.replace(/ · /g,'\n'); if(__bt&&__bt!==__mir.textContent) __mir.textContent=__bt; if(__bt) clearInterval(__mirT); } }catch(e){ try{ clearInterval(__mirT); }catch(e2){} } },200); setTimeout(function(){ try{ clearInterval(__mirT); }catch(e){} },8000); }catch(e){}
  $('#rt-sum').textContent=score;
  try{ hofRecord(score); }catch(e){}
  if(!S._tp){ S._tp=1; try{ var __d=applyTrophyDelta(S.winner); var __te=document.getElementById('rt-trophy'); if(__te){ __te.textContent=(__d>=0?'+':'')+__d; __te.style.color=__d>=0?'#ffe08a':'#ff8f8f'; } }catch(e){} }   // v105 #11: 트로피 증감
  $('#rt-emblem').textContent=['👑SSS','🎖️SS','⚔️S','🛡️A','🔰B'][ri];
  const next=ranks[ri-1];
  $('#rt-barfill').style.width = next? Math.min(100,Math.round(score/next[1]*100))+'%' : '100%';
  $('#rt-brief').textContent = ['사령부 최고 전술 평가 — 완벽한 정복!','훌륭한 지휘! 조금만 더 다듬으면 SSS입니다.','정예 지휘관의 모습입니다.','무난한 승리 — 왕관을 더 빨리 뽑아보세요.','기본에 충실한 전투였습니다.'][ri];
  if(!window.__rtabInit){ window.__rtabInit=1;
    $('#rtab-score').addEventListener('click',function(){ $('#rpane-score').classList.remove('hidden'); $('#rpane-rank').classList.add('hidden'); $('#rtab-score').classList.add('on'); $('#rtab-rank').classList.remove('on'); });
    $('#rtab-rank').addEventListener('click',function(){ $('#rpane-rank').classList.remove('hidden'); $('#rpane-score').classList.add('hidden'); $('#rtab-rank').classList.add('on'); $('#rtab-score').classList.remove('on'); });
  }
  try{   /* v637: A3 패배 브리핑 — 원인 태그 3종 */
    var __dg=S._diag||{}, __tags=[]; var __all=__dg.all||0, __air=__dg.air||0;
    if(__all>0&&__air/__all>0.35) __tags.push(['\ud83e\udd85 \ub300\uacf5 \ubd80\uc7ac','\uacf5\uc911 \ud53c\ud574 '+Math.round(__air/__all*100)+'% \u2014 \ub300\uacf5 \uce74\ub4dc \ubcf4\uac15']);
    if((__dg.elx||0)>=8) __tags.push(['\ud83e\uddea \uc5d8\ub9ad\uc11c \uc815\uccb4','\ub9cc\uc6d0 \uc0c1\ud0dc '+Math.round(__dg.elx)+'\ucd08 \u2014 \uce74\ub4dc \uc21c\ud658 \uc9c0\uc5f0']);
    var __clk=__dg.clk||0, __td60=(__dg.td||[]).filter(function(r){return __clk-r.at<=60;}).reduce(function(a,r){return a+r.d;},0);
    if(tMax>0&&__td60/tMax>0.4) __tags.push(['\ud83c\udff0 \ud0c0\uc6cc \ubc29\uce58','\ub9c8\uc9c0\ub9c9 60\ucd08 \ud0c0\uc6cc \ud53c\ud574 '+Math.round(__td60/tMax*100)+'%']);
    var __hb=document.getElementById('rt-brief'); var __bx=document.getElementById('rt-tags');
    if(__hb&&!__bx){ __bx=document.createElement('div'); __bx.id='rt-tags'; __hb.parentNode.insertBefore(__bx,__hb.nextSibling); }
    if(__bx&&w!=='blue'){ if(!__tags.length) __tags=[['\u2705 \ud070 \uacb0\uc810 \uc5c6\uc74c','\ub2e4\uc74c \ud310\uc5d0\ub294 \uc655\uad00 \ud0c0\uc774\ubc0d\uc744 \ub178\ub824\ubcf4\uc138\uc694']];
      __bx.innerHTML=__tags.map(function(t){ return '<div style="display:flex;gap:6px;align-items:baseline;font-size:11px;line-height:1.35;background:rgba(255,143,143,.10);border:1px solid rgba(255,143,143,.35);border-radius:6px;padding:4px 7px;margin-top:4px;text-align:left"><b style="color:#ffd76a;white-space:nowrap">'+t[0]+'</b><span style="color:#e8eefc">'+t[1]+'</span></div>'; }).join('');
    } else if(__bx) __bx.innerHTML='';
  }catch(__tge){}
  $('#overlay-result').classList.toggle('lose',S.winner!=='blue');
  try{ var __sb=document.getElementById('screen-battle'); if(__sb) __sb.classList.add('ended'); }catch(e){}
  try{ var __dw=document.getElementById('dpsw'); if(__dw) __dw.classList.add('hidden'); }catch(e){} try{ window.__rFix(); }catch(e){} ambient=[]; parts=[];$('#overlay-result').classList.remove('hidden');   /* v151 결과모달 최적화: 결과 모달 위 위젯 충돌 제거 */
  var __fw=$('#fw-wrap');
  if(__fw){ __fw.innerHTML='';
    if(w==='blue'){
      var cols=['#f7c531','#ff9d3c','#7fb0ff','#ffe95e','#ffffff'];
      for(var b2=0;b2<3;b2++){ (function(bn){
        setTimeout(function(){
          for(var i2=0;i2<26;i2++){
            var sp=document.createElement('span'); sp.className='fw';
            var a2=Math.random()*6.283, dd=40+Math.random()*130;
            sp.style.left=(15+Math.random()*70)+'%'; sp.style.top=(8+Math.random()*40)+'%';
            sp.style.setProperty('--tx',Math.cos(a2)*dd+'px'); sp.style.setProperty('--ty',Math.sin(a2)*dd+'px');
            sp.style.background=cols[(Math.random()*cols.length)|0];
            sp.style.animationDelay=(bn*0.06)+'s';
            __fw.appendChild(sp);
            (function(node){ setTimeout(function(){ if(node.parentNode) node.parentNode.removeChild(node); },1400); })(sp);
          }
        }, bn*280);
      })(b2); }
      var cd=$('#crown-drop'); if(cd){ cd.classList.remove('hidden'); setTimeout(function(){ cd.classList.add('hidden'); },2800); }
    }
  }
}

function aiMeta(){   // v143: 승패 이력 기반 메타 난이도 -0.5(자비)~+1(가혹) — 최근 5전 연승/연패·트로피 등급 반영
  try{
    var h=JSON.parse(localStorage.getItem('ra_hist_v1')||'[]');
    if(!Array.isArray(h)) h=[];
    var streak=0;
    for(var i=h.length-1;i>=0;i--){ if(h[i]==='W') streak++; else if(h[i]==='L') streak--; else break; }
    var tp=Math.max(0,Math.min(1,(loadTrophies?loadTrophies():0)/600));
    return Math.max(-0.5,Math.min(1, streak*0.2 + tp*0.6 - 0.3));
  }catch(e){ return 0; }
}
function aiDiff(){   // v73: 동적 난이도 -1(자비)~+1(가혹) — 플레이어가 앞서면 AI 강화, 뒤처지면 완화
  const lead=S.crowns.blue-S.crowns.red;
  const hpB=towers.reduce((a,t)=>t.team==='blue'&&!t.dead?a+t.hp/t.maxHp:a,0);
  const hpR=towers.reduce((a,t)=>t.team==='red'&&!t.dead?a+t.hp/t.maxHp:a,0);
  const d=lead*0.5+(hpB-hpR)*0.5;
  return Math.max(-1,Math.min(1,d));
}
function regenElixir(dt){
  try{ if(S&&S._diag) S._diag.elx=(S._diag.elx||0)+((P.elixir>=ELX_MAX-0.02)?dt:0); }catch(__ege){}   /* v637: \uc5d8\ub9ad\uc11c\uc815\uc0b4 \uc9c4\ub2e8 */
  const rate=(1/2.8)*(S.double?2:1);
  P.elixir=Math.min(ELX_MAX,P.elixir+rate*(S&&S.__rin==='relic_gravy'?1.15:1)*(S&&S.relic==='relic_gold'?1.1:1)   /* v297: 재정의 인장 */*(1+0.06*((S._sk&&S._sk.mag1)||0)+0.06*((S._sk&&S._sk.mag3)||0))*dt);   // v119: 스킬트리 엘릭서 회복   // v109 #13: 유물 — 황금 엘릭서 통
  if(P.elixir>=ELX_MAX-0.02){ S.overq=Math.min(1,(S.overq||0)+rate*dt); if((S.overq||0)>=1&&!S.overReady){ S.overReady=true; S.overq=0; try{ toast('⚡ 과충전! 다음 주문 1.5배'); }catch(e){} } }   /* v901: 엘릭서 과충전 — 풀 유지 시 충전, 완료 시 다음 주문 피해 1.5배 */
  A.elixir=Math.min(ELX_MAX,A.elixir+rate*0.95*__raAel()*(1+0.18*(aiDiff()*0.7+aiMeta()*0.3))*dt);   /* v143: 승패 이력 메타 난이도 혼합 */
}
function updateFx(dt){
  updateAmbient(dt);
  updateParts(dt);
  for(const f of fx){   /* v326: 지역 지속 이펙트 틱 */
    if(f.kind==='snowzone'){ f._acc=(f._acc||0)+dt; const __zt=f._acc>=0.5; if(__zt) f._acc=0;   /* v407: 눈보라 냉기 틱 — 둔화 유지+10dps(0.5s마다 5) */
      for(const u of units){ if(u.dead||u.isTower||u.team===f.team) continue; if(Math.hypot(u.x-f.x,u.y-f.y)<=f.r){ u.slowT=Math.max(u.slowT||0,0.6); if(__zt){ dealDamage(u,spellDmg(5),f.team,true); if(Math.random()<0.35) floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.1,txt:'❄',t:0.45,col:'#bfe4ff',big:false}); } } } }
    else if(f.kind==='plasmazone'||f.kind==='crater'){ f._acc=(f._acc||0)+dt; const __zt=f._acc>=0.5; if(__zt) f._acc=0;   /* v407: 존 틱 데미지 — 플라즈마 8dps·분화구 6dps(0.5s마다) */
      if(__zt) for(const u of units){ if(u.dead||u.isTower||u.team===f.team) continue; if(Math.hypot(u.x-f.x,u.y-f.y)<=f.r){ dealDamage(u,spellDmg(f.kind==='plasmazone'?4:3),f.team,true); if(Math.random()<0.35) floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.1,txt:f.kind==='plasmazone'?'⚡':'🔥',t:0.45,col:f.kind==='plasmazone'?'#cf9dff':'#ff9d3c',big:false}); } } }
    else if(f.kind==='healzone'){ f._acc=(f._acc||0)+dt; const __zt=f._acc>=0.5; if(__zt) f._acc=0;   /* v409: 잔류 회복 존 — 0.5s마다 아군 +5(10dps) */
      if(__zt) for(const u of units){ if(u.dead||u.isTower||u.team!==f.team||u.hp>=u.maxHp) continue; if(Math.hypot(u.x-f.x,u.y-f.y)<=f.r){ u.hp=Math.min(u.maxHp,u.hp+5); if(Math.random()<0.5) floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.1,txt:'+5',t:0.5,col:'#8fe6a8',big:false}); } } }    else if(f.kind==='venomzone'){ f._acc2=(f._acc2||0)+dt; const __vt=f._acc2>=0.5; if(__vt) f._acc2=0;   /* v409: 맹독 존 재진입 재부여 — 존 내 적은 중독 6s 유지 갱신(venDps 30 유지) */
      if(__vt) for(const u of units){ if(u.dead||u.isTower||u.team===f.team) continue; if(Math.hypot(u.x-f.x,u.y-f.y)<=f.r){ u.venT=Math.max(u.venT||0,6); u.venDps=Math.max(u.venDps||0,30); } } }
    else if(f.kind==='stormzone'){ f._acc=(f._acc||0)+dt; const __zt=f._acc>=0.5; if(__zt) f._acc=0;   /* v408: 번개 폭풍 틱 — 6dps(0.5s마다 3)+진입 미니기절(존당 1회·재진입 재부여) */
      for(const u of units){ if(u.dead||u.isTower||u.team===f.team) continue; if(Math.hypot(u.x-f.x,u.y-f.y)<=f.r){ if(u._stormId!==f){ u._stormId=f; u.stun=Math.max(u.stun||0,0.3); floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.2,txt:'⚡ 기절',t:0.6,col:'#ffe95e',big:false}); }
        if(__zt){ dealDamage(u,spellDmg(3),f.team,true); if(Math.random()<0.35) floats.push({dx:(Math.random()*10-5),dy:0,x:u.x,y:u.y-1.1,txt:'⚡',t:0.45,col:'#ffe95e',big:false}); } } } }
    else if(f.kind==='burnzone'){ f._acc=(f._acc||0)+dt; if(f._acc>=0.5){ f._acc=0;
      for(const u of units){ if(u.dead||u.isTower||u.team===f.team) continue; if(Math.hypot(u.x-f.x,u.y-f.y)<=f.r){ u.burnT=Math.max(u.burnT||0,1.5); u.burnDps=Math.max(u.burnDps||0,14); u.burnAcc=0; } } } }
  }
  for(const f of fx) f.t+=dt;
  fx=fx.filter(f=>f.t<f.dur);
  for(const f of floats) f.t-=dt;
  floats=floats.filter(f=>f.t>0);
}
function update(dt){
  try{ if(TUT.on&&P.elixir<6) P.elixir=6; }catch(e){}   /* v147: 튜토리얼 중 엘릭서 하한 보장(플로어 6) */
  try{ if(S.pre===0&&!S.over){ DPSW.time+=dt; DPSW._c++; if(DPSW._c%30===0) dpswRender(); } }catch(e){}   /* v148: 경과 가산·위젯 갱신(0.5초) */
  if(S.scene!=='battle') return;
  if(S.over){
    S.endTimer-=dt;
    if(S.endTimer<=0&&!S.shown){ S.shown=true; showResult(); }
    updateProjs(dt); updateFx(dt);
    return;
  }
  if(S.pre>0){
    const b4=Math.ceil(S.pre-0.6); S.pre-=dt; const af=Math.ceil(S.pre-0.6);
    if(af!==b4&&af>=0) banner(af>0?'⏰ '+af:'⚔ 전투 시작!', af>0?650:1200);
    if(S.pre<=0){ S.pre=0; sfx('crown'); }
    updateFx(dt); return;
  }
  S.t-=dt; if(!S._diag||(S.t>=299.5&&S._diag.clk>0.5)) S._diag={air:0,all:0,elx:0,td:[],clk:0}; S._diag.clk+=dt;
  if(!S.overtime&&!S.double&&S.t<=60){ S.double=true; banner('⏱ 엘릭서 2배!'); }
  if(S.t<=0){
    if(!S.overtime){
      if(S.crowns.blue!==S.crowns.red) finish(S.crowns.blue>S.crowns.red?'blue':'red');
      else { S.overtime=true; S.double=true; S.t=60; banner('⚔ 연장전 — 먼저 왕관을 뽑는 팀이 승리!',2200); try{ document.getElementById('screen-battle').classList.add('sd-mode'); }catch(e){ } }   /* v194: 서든데스 붉은 펄스 */
    } else finish('draw');
  }
  regenElixir(dt);
  if(!S.bossSpawned&&S.t<=90&&!S.over){ spawnBossNow(); }   /* v192 폴백: 잔여 90초 */
  aiTick(dt);
  if(S.t>297) S.__airWarn=false;   /* v636: 경기 시작 시 리셋 */ if(!S.__airWarn&&units.some(function(u){return u.team==='red'&&!u.dead&&u.c&&u.c.flying;})){ S.__airWarn=true; var __dk=(typeof getActiveDeck==='function'&&getActiveDeck())||[]; var __aa=__dk.filter(function(k){return CARDS[k]&&CARDS[k].hitsAir;}).length; banner(__aa?'\ud83e\udd85 \uc801 \uacf5\uc911 \uc720\ub2db \ucd9c\ud604 \u2014 \ub300\uacf5 \uce74\ub4dc\ub85c \uc694\uaca9!':'\u26a0\ufe0f \uc801 \uacf5\uc911 \uc720\ub2db \ucd9c\ud604 \u2014 \uc774 \ub371\uc5d0\ub294 \ub300\uacf5 \uce74\ub4dc\uac00 \uc5c6\uc2b5\ub2c8\ub2e4!',2400); } 
  if(S.ksCd>0) S.ksCd-=dt;
  if(S.repCd>0) S.repCd-=dt;   // v106 #12: 수리 쿨다운
  if(S._sk&&S._sk.skr1){ for(var __ri=0;__ri<towers.length;__ri++){ var __rt=towers[__ri]; if(__rt.team==='blue'&&!__rt.dead&&__rt.hp>0&&__rt.hp<__rt.maxHp){ __rt.hp=Math.min(__rt.maxHp,__rt.hp+15*S._sk.skr1*dt); } } }   /* v627 재생의 룬 — 아군 타워 초당 수리 */
  if(S.boss&&!S.boss.dead){ const b=S.boss; b.doom+=dt;
    if(b.doom>=10&&b.doom<12&&!b.__uw){ b.__uw=true; const __k0=towers.find(t=>t.team==='blue'&&t.kind==='king'&&!t.dead); if(__k0){ try{ fx.push({x:__k0.x,y:__k0.y,t:0,dur:2,kind:'ultwarn',r:2.2,team:'red'}); fx.push({x:__k0.x,y:__k0.y,t:0,dur:2,kind:'ultwarnnum',r:2.2,team:'red'}); }catch(__uwe){} banner('\u26a0\ufe0f \ud30c\uba78\uae30 \uc608\uace0 \u2014 2\ucd08 \ub4a4 \ud3ed\ubc1c!',1600); sfx('spark'); } } if(b.doom>=12){ b.doom=0; b.__uw=false; const kt=towers.find(t=>t.team==='blue'&&t.kind==='king'&&!t.dead);
      if(kt){ var __dd=Math.round(500*0.3);   /* v497: 파멸기 피해 70% 감축(500→150), 대신 보조타워 포함 아군 타워 전체 + 유닛(반경 2.2)에 광역 적용 */ for(const __dt2 of towers){ if(__dt2.team==='blue'&&!__dt2.dead) dealDamage(__dt2,__dd,'red'); } for(const __du2 of units){ if(__du2.team==='blue'&&!__du2.dead&&Math.hypot(__du2.x-kt.x,__du2.y-kt.y)<=2.2) dealDamage(__du2,__dd,'red'); } fx.push({x:kt.x,y:kt.y,t:0,dur:0.7,kind:'boom'}); var __mu=__raMAPS[__raMapIdx()], __uz=__mu?__mu.ult:null, __ur=2.2; if(__uz==='lava'){ fx.push({x:kt.x,y:kt.y,t:0,dur:4.5,kind:'burnzone',r:__ur,team:'red'}); } else if(__uz==='frost'){ fx.push({x:kt.x,y:kt.y,t:0,dur:6,kind:'snowzone',r:__ur,team:'red'}); } else if(__uz==='abyss'){ fx.push({x:kt.x,y:kt.y,t:0,dur:6,kind:'venomzone',r:__ur,team:'red'}); } else if(__uz==='waste'){ fx.push({x:kt.x,y:kt.y,t:0,dur:8,kind:'crater',r:__ur,team:'red'}); } S.shake=0.6; banner('💥 파멸기 폭발!'+(__mu?' — '+__mu.boss:''),1800); } } }
  if(S.boss&&S.boss.dead){ S.kills.blue+=5; P.elixir=ELX_MAX; P._full=false;
    S.focus=null; S.focusGap=1.5;   // v116: 보스 격파 줌인 삭제(사용자 지정) — 즉시 해제 + 1.5s 신규 포커스 억제
    banner('💀 보스 토벌! 엘릭서 만땅 · 킬 +5',2200); sfx('crown');
    if((S.__bossWave||0)<5){ S.__bossWave=(S.__bossWave||0)+1;   /* v220 P9: 5웨이브 확장 */ setTimeout(function(){ try{ if(S.over) return; S.bossSpawned=false; spawnBossNow(); banner('💀 보스 웨이브 '+(S.__bossWave+1)+' 강림!',2200); }catch(e){} },60000); }   /* v214 P9: 보스 레이드 — 최대 4웨이브·60s 주기 */
    fx.push({x:S.boss.x,y:S.boss.y,t:0,dur:0.9,kind:'ring',col:'rgba(247,197,49,.95)'});
    S.boss=null; const kb=document.getElementById('ks-btn'); if(kb) kb.classList.add('hidden'); }
  for(const u of units) if(!u.dead){ try{ updateUnit(u,dt); }catch(err){ u.target=null; } }
  var __pre=units.map(function(q){ return {u:q,x:q.x,y:q.y}; });   /* v668: 분리 루프 총 변위 상한용 스냅샷 */
  for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++){
    const a=units[i],b=units[j];
    if(a.c.flying!==b.c.flying) continue;
    const dx=b.x-a.x, dy=b.y-a.y, dd=Math.hypot(dx,dy)||0.01, min=(a.c.r+b.c.r)*0.92;
    if(dd<min){ const push=(min-dd)*0.5, ux=dx/dd, uy=dy/dd;
      const aF=!!(a.building||a.c.kind==='building'), bF=!!(b.building||b.c.kind==='building');
      if(aF&&bF) continue;   /* v660: 건물끼리는 서로 밀지 않음 */
      if(aF){ var __q=Math.min(0.02,push*0.35); b.x=clamp(b.x+ux*__q,0.6,COLS-0.6); if(b.c.flying) b.y=clamp(b.y+uy*__q,0.6,ROWS-0.6); }
      else if(bF){ var __q2=Math.min(0.02,push*0.35); a.x=clamp(a.x-ux*__q2,0.6,COLS-0.6); if(a.c.flying) a.y=clamp(a.y-uy*__q2,0.6,ROWS-0.6); }
      else { var __uq=Math.min(0.035,push); a.x=clamp(a.x-ux*__uq,0.6,COLS-0.6); b.x=clamp(b.x+ux*__uq,0.6,COLS-0.6);
        if(a.c.flying){ a.y=clamp(a.y-uy*__uq,0.6,ROWS-0.6); b.y=clamp(b.y+uy*__uq,0.6,ROWS-0.6); } } }   /* v666: 유닛-유닛 분리도 프레임당 0.035 상한 — 밀집 스폰 시 한 프레임 0.39타일 튐 제거 */ }   /* v660: 요새 등 건물은 고정 — 움직이는 쪽만 밀어냄(건물 좌표 드리프트·유닛 순간이동 방지) */
  for(var __pi=0;__pi<__pre.length;__pi++){ var __pp=__pre[__pi], __u2=__pp.u; if(__u2.dead) continue;
    var __dx2=__u2.x-__pp.x, __dy2=__u2.y-__pp.y, __dl2=Math.sqrt(__dx2*__dx2+__dy2*__dy2);
    if(__dl2>0.05){ var __sc=0.05/__dl2; __u2.x=__pp.x+__dx2*__sc; __u2.y=__pp.y+__dy2*__sc; } }
  /* v668: 분리 루프가 여러 이웃과 동시에 겹칠 때 쌍별 상한(0.035×N)이 누적돼 한 프레임에 0.1타일 넘게 튀던 문제 → 총 변위를 0.05타일로 강제 */
  for(const u of units){ // 밀어내기 후 강 복귀 방지: 지상 유닛은 다리 밖 밴드 진입 시 X축으로만 재정렬
    if(u.c.flying||u.building) continue;
    if(u.y>RIVER_Y0-0.25&&u.y<RIVER_Y1+0.25){
      const bx=Math.abs(u.x-BRIDGES[0])<Math.abs(u.x-BRIDGES[1])?BRIDGES[0]:BRIDGES[1];
      if(Math.abs(u.x-bx)>=0.75){ var __ty=(u.y>=RIVER_MID)?(RIVER_Y1+0.3):(RIVER_Y0-0.3); u.y+=Math.sign(__ty-u.y)*Math.min(0.14,Math.abs(__ty-u.y)); } } }   /* v660: 강 밴드 스냅(최대 1.5타일=30타일/초 순간이동) → 프레임당 0.14타일 보정 */
  for(const t of towers) if(!t.dead) updateTower(t,dt);
  updateProjs(dt); updateFx(dt);
  units=units.filter(u=>!u.dead);
  { // 전투 하이라이트: 격전 군집화 — 동시 2곳이면 '최근 전투 우선'(현재 추적 격전이 살아있는 한 유지, 블렌딩 없음)
    const fights=[];
    for(const u of units){ if(u.target&&!u.target.dead&&!u.building&&u.spawnFx<=0){
      const rr=u.c.range+(u.target.r||(u.target.c&&u.target.c.r)||0.5);
      if(dist(u,u.target)<=rr) fights.push({x:(u.x+u.target.x)/2,y:(u.y+u.target.y)/2,w:u.target.isTower?2:1}); } }   // 타원 공성 1기도 발화
    for(const p of projs){ const pt=p.target; if(p.kind!=='fireball'&&pt&&!pt.dead)
      fights.push({x:(p.x+pt.x)/2,y:(p.y+pt.y)/2,w:1}); }   // 타워 방어 사격 포함
    const cls=[];
    for(const f of fights){
      let best=null,bd=1e9;
      for(const c of cls){ const d=Math.hypot(c.x-f.x,c.y-f.y); if(d<bd){bd=d;best=c;} }
      if(best&&bd<4.0){ best.x=(best.x*best.n+f.x)/(best.n+1); best.y=(best.y*best.n+f.y)/(best.n+1); best.n++; best.w+=f.w; }
      else cls.push({x:f.x,y:f.y,n:1,w:f.w});
    }
    let pick=null;
    if(S.clash){ let bc=null,bw=0;   // 히스테리시스: 현재 추적 격전 군집이 살아있으면 그쪽 유지
      for(const c of cls){ const d=Math.hypot(c.x-S.clash.x,c.y-S.clash.y);
        if(d<4.5&&c.w>bw){ bw=c.w; bc=c; } }
      pick=bc;
    }
    if(!pick){ let mw=0; for(const c of cls) if(c.w>mw){ mw=c.w; pick=c; } }
    if(pick&&pick.w>=2){
      if(!S.clash) S.clash={x:pick.x,y:pick.y,a:0};
      S.clash.x=lerp(S.clash.x,pick.x,0.1); S.clash.y=lerp(S.clash.y,pick.y,0.1);
      S.clash.a=Math.min(1,S.clash.a+0.08);
    } else if(S.clash){ S.clash.a=Math.max(0,S.clash.a-0.06); if(S.clash.a<=0) S.clash=null; }
  }
}

/* ---------- 적 AI (REA 설계도 §7) ---------- */
function firstIn(hand,prio){ for(const k of prio) if(hand.includes(k)) return k; return null; }
function bestCluster(list,rad){
  let best=null;
  for(const a of list){
    let hp=0,cx=0,cy=0,n=0;
    for(const b of list){ if(Math.hypot(a.x-b.x,a.y-b.y)<=rad){ hp+=b.hp; cx+=b.x; cy+=b.y; n++; } }
    if(n>=3&&(!best||hp>best.hp)) best={x:cx/n,y:cy/n,hp,n};
  }
  return best;
}
function aiTick(dt){
  A.timer-=dt; if(A.timer>0) return;
  A.timer=(1.0+Math.random()*0.8)/(1+0.25*(aiDiff()*0.7+aiMeta()*0.3));   /* v143 */
  const hand=A.hand;
  if(!A._opened){ A._opened=1; var __fp=firstIn(hand,['knight','valk','musketeer','archers','skarmy','minions'])||hand[0]; playCard(A,hand.indexOf(__fp),Math.random()<0.5?BRIDGES[0]:BRIDGES[1],3.2); return; }   /* v403: 개전 5초 첫 배치 보장 — 코스트≤5 확정 스폰 */
  const threats=units.filter(u=>u.team==='blue'&&!u.dead&&u.spawnFx<=0&&u.y<17.5);
  let pick=null,px=9,py=6;
  if(threats.length){
    let main=threats[0]; for(const t of threats) if(t.hp>main.hp) main=t;
    const anyFly=threats.some(t=>t.c.flying), tank=main.hp>=900;
    const prio= anyFly?['musketeer','wizard','babyd','sniper','archers','minions']
             : tank?['skarmy','minions','cannon','valk','boar','bomber','wizard','knight','archers']
             :['knight','valk','archers','skarmy','musketeer','bomber','icem','cleric','wizard','minions'];
    pick=firstIn(hand,prio);
    px=clamp(main.x,2,16); py=clamp(main.y-3.2,2.5,14.5);
    if(pick==='cannon') py=clamp(main.y-5,3,12);
  } else {
    const cl=bestCluster(units.filter(u=>u.team==='blue'),1.9);
    if(cl&&cl.hp>=330&&hand.includes('fireball')){ pick='fireball'; px=cl.x; py=cl.y; }
    else if(cl&&cl.n>=4&&cl.hp<=620&&hand.includes('zap')){ pick='zap'; px=cl.x; py=cl.y; }
    else if(A.elixir>=ELX_MAX-1-2*Math.max(0,aiMeta())){   /* v143: 카운터푸시 강도 — 연승·상위 등급일수록 낮은 엘릭서에서 선제 푸시 */
      pick=firstIn(hand,['giant','prince','knight','wizard','musketeer','archers','minions','skarmy'])||hand[0];
      px=Math.random()<0.5?BRIDGES[0]:BRIDGES[1]; py=3.2;
    } else if(A.elixir>=6&&Math.random()<0.55){
      pick=firstIn(hand,['musketeer','wizard','sniper','archers','minions','knight','skarmy']);
      const pusher=units.find(u=>u.team==='red'&&!u.dead&&u.y>16.5);
      if(pusher){ px=clamp(pusher.x,2,16); py=clamp(pusher.y-2.5,2.5,14.5); } // 카운터푸시 합류
      else { px=9+(Math.random()*6-3); py=5+Math.random()*4; }
    }
  }
  if(!pick&&S.boss&&!S.boss.dead&&A.elixir>=ELX_MAX-1){ pick=firstIn(hand,['knight','archers','musketeer','skarmy','minions'])||hand[0]; px=Math.random()<0.5?BRIDGES[0]:BRIDGES[1]; py=3.2; }   /* v402: 보스 중 스폰 보장 — 엘릭서 만접이면 교전 무관 배치 */
  if(!pick) return;
  playCard(A,hand.indexOf(pick),px,py);
}
function playCard(side,idx,x,y){
  const key=side.hand[idx]; if(!key) return false;
  const c=CARDS[key]; if(c.cost>side.elixir) return false;
  side.elixir-=c.cost;
  spawnCard(key, side===P?'blue':'red', x, y);
  side.hand[idx]=side.queue.shift(); side.queue.push(key);
  if(side===P) syncHand();
  sfx('deploy');
  return true;
}

/* ---------- 파티클 ---------- */
function addParts(x,y,n,col,spd,life,grav){
  if(parts.length>380) return;
  for(let i=0;i<n;i++){ const a=Math.random()*6.283, v=spd*(0.4+Math.random()*0.6);
    parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(grav?24:0),t:life*(0.7+Math.random()*0.6),max:life,col,grav:grav||0,r:1.5+Math.random()*2.2}); }
}
function updateParts(dt){
  for(const p of parts){ p.t-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; if(p.grav) p.vy+=p.grav*dt; }
  parts=parts.filter(p=>p.t>0);
}
function drawParts(){
  for(const p of parts){
    ctx.globalAlpha=Math.max(0,p.t/p.max);
    ctx.fillStyle=p.col;
    ctx.beginPath(); ctx.arc(p.x*TILE,p.y*TILE,p.r,0,7); ctx.fill();
  }
  ctx.globalAlpha=1;
}
let ambient=[];
function updateAmbient(dt){
  const T=THEMES[S.theme];
  if(!T||!T.amb||S.scene!=='battle') return;
  if(ambient.length<50&&Math.random()<0.45){
    if(T.amb==='ember') ambient.push({x:Math.random()*COLS,y:ROWS+0.5,vy:-(1.6+Math.random()*1.6),vx:(Math.random()-0.5)*0.5,t:0,max:5+Math.random()*3});
    else ambient.push({x:Math.random()*COLS,y:-0.6,vy:0.9+Math.random()*0.9,vx:(Math.random()-0.5)*0.6,t:0,max:7+Math.random()*4});
  }
  for(const a of ambient){ a.t+=dt; a.y+=a.vy*dt; a.x+=a.vx*dt; }
  ambient=ambient.filter(a=>a.t<a.max&&a.y>-1&&a.y<ROWS+1.5);
}
function drawAmbient(){
  for(const a of ambient){
    const px=a.x*TILE, py=a.y*TILE, fade=Math.min(1,a.t*2,(a.max-a.t)*2);
    if(S.theme==='wasteland'){ try{ ctx.globalAlpha=fade*0.55; ctx.fillStyle='rgba(225,205,140,.85)'; ctx.fillRect(((a.x*VW/COLS)+now*46)%VW, a.y*H, 16, 1.6); ctx.fillStyle='rgba(200,180,120,.6)'; ctx.fillRect(((a.x*VW/COLS)+now*28+60)%VW, a.y*H+5, 10, 1.2); }catch(e){} }   /* v222: 황야 모래바람 */
  if(S.theme==='abyss'){ try{ ctx.globalAlpha=fade*(0.4+0.3*Math.sin(now*5+a.y*9)); ctx.fillStyle='#a893ff'; ctx.beginPath(); ctx.arc(a.x*VW/COLS, a.y*H-((now*14)%40), 2.1, 0, 7); ctx.fill(); }catch(e){} }   /* v222: 심연 아케인 스파크 */
  if(S.theme==='lava'){ ctx.globalAlpha=fade*(0.55+0.4*Math.sin(now*6+a.x*7));
      ctx.fillStyle='#ff9d3c'; ctx.beginPath(); ctx.arc(px,py,2.2,0,7); ctx.fill();
      ctx.globalAlpha=fade*0.3; ctx.fillStyle='#ffd75e'; ctx.beginPath(); ctx.arc(px,py,4.5,0,7); ctx.fill(); }
    else { ctx.globalAlpha=fade*0.8; ctx.fillStyle='#fff';
      ctx.beginPath(); ctx.arc(px,py,1.8,0,7); ctx.fill(); }
  }
  ctx.globalAlpha=1;
}
let vig=null;
function drawVignette(){
  if(!vig){ vig=ctx.createRadialGradient(VW/2,VH/2,VH*0.42,VW/2,VH/2,VH*0.75);
    vig.addColorStop(0,'rgba(0,0,0,0)'); vig.addColorStop(1,'rgba(8,14,26,.35)'); }
  ctx.fillStyle=vig; ctx.fillRect(-BAND,-VBAND,VW,VH);
}

/* ---------- 렌더링 ---------- */
const canvas=$('#arena'), ctx=canvas.getContext('2d');
const BSCALE=2;
canvas.width=W*BSCALE; canvas.height=H*BSCALE; ctx.scale(BSCALE,BSCALE);
const bgc=document.createElement('canvas'); bgc.width=W*BSCALE; bgc.height=H*BSCALE;
function roundRect(x,y,w,h,r){
  ctx.beginPath(); ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function drawStatic(){
  const T=THEMES[S.theme];
  const g=bgc.getContext('2d');
  g.setTransform(BSCALE,0,0,BSCALE,BAND*BSCALE,0);
  g.fillStyle=T.g1; g.fillRect(-BAND,-VBAND,VW,VH);   /* v394: 단색 지면 풀핏 — 이미지 의존 0 */
  const __gt=(typeof GT_IM!=='undefined')&&GT_IM[S.theme];
  if(__gt&&__gt.complete&&__gt.naturalWidth){ g.drawImage(__gt,-BAND,-VBAND,VW,VH); }   /* v396: 텍스처 지면 복원 — GT 미로딩 시 단색 폴백 */
  g.fillStyle='rgba(15,23,42,'+((S.theme==='lava')?0.50:(S.theme==='ice')?0.56:0.54)+')'; g.fillRect(-BAND,-VBAND,VW,VH);   /* v145b 베일 */
  g.fillStyle=S.theme==='lava'?'rgba(255,90,30,.16)':S.theme==='ice'?'rgba(140,200,255,.22)':'rgba(63,123,245,.13)';
  g.fillRect(-BAND,RIVER_Y1*TILE,VW,VH-RIVER_Y1*TILE);
  g.fillStyle='rgba(230,76,76,.14)'; g.fillRect(-BAND,-VBAND,VW,RIVER_Y0*TILE+VBAND);
  g.fillStyle=T.road;
  for(const bx of BRIDGES){
    g.fillRect((bx-0.45)*TILE, RIVER_Y1*TILE, 0.9*TILE, 9.2*TILE);
    g.fillRect((bx-0.45)*TILE, RIVER_Y0*TILE-9.2*TILE, 0.9*TILE, 9.2*TILE);
  }
  g.strokeStyle='rgba(255,255,255,.15)'; g.setLineDash([7,9]); g.lineWidth=2;
  g.beginPath(); g.moveTo(-BAND,BLUE_DEPLOY_MIN*TILE); g.lineTo(VW-BAND,BLUE_DEPLOY_MIN*TILE);
  g.moveTo(-BAND,RED_DEPLOY_MAX*TILE); g.lineTo(VW-BAND,RED_DEPLOY_MAX*TILE); g.stroke(); g.setLineDash([]);
  g.fillStyle='#c9b27a';
  g.fillRect(-BAND,RIVER_Y0*TILE-6,VW,6); g.fillRect(-BAND,RIVER_Y1*TILE,VW,6);
  const __rim=RIVER_IM[S.theme];
  if(__rim&&__rim.complete&&__rim.naturalWidth){ g.drawImage(__rim,-BAND,RIVER_Y0*TILE,VW,(RIVER_Y1-RIVER_Y0)*TILE); }
  else{
    g.fillStyle=T.riverA; g.fillRect(-BAND,RIVER_Y0*TILE,VW,(RIVER_Y1-RIVER_Y0)*TILE);
    g.fillStyle=T.riverB; g.fillRect(-BAND,RIVER_Y0*TILE+4,VW,(RIVER_Y1-RIVER_Y0)*TILE-8);
    g.fillStyle='rgba(255,255,255,.20)'; g.fillRect(-BAND,RIVER_Y0*TILE,VW,3); g.fillRect(-BAND,RIVER_Y1*TILE-3,VW,3);
  }
  for(const b of BRIDGES){
    if(BRIDGE_IM.complete&&BRIDGE_IM.naturalWidth){ const bx2=(b-0.8)*TILE, bw2=1.6*TILE; g.save(); const __bh=BRIDGE_IM.naturalHeight/BRIDGE_IM.naturalWidth*bw2; g.drawImage(BRIDGE_IM,bx2,RIVER_Y0*TILE-7,bw2,__bh); g.restore(); continue; }
    const bx=(b-0.8)*TILE, bw=1.6*TILE, bh=(RIVER_Y1-RIVER_Y0)*TILE+16;
    g.fillStyle='rgba(0,0,0,.20)'; g.fillRect(bx-3,RIVER_Y0*TILE-9,bw+6,bh+7);
    g.fillStyle='#8a5a2b'; g.fillRect(bx,RIVER_Y0*TILE-8,bw,bh);
    g.fillStyle='#a06a33';
    for(let i=0;i<7;i++) g.fillRect(bx+3,RIVER_Y0*TILE-6+i*(bh-6)/7,bw-6,5);
    g.fillStyle='#6d441c'; g.fillRect(bx,RIVER_Y0*TILE-8,5,bh); g.fillRect(bx+bw-5,RIVER_Y0*TILE-8,5,bh);
    g.fillStyle='#5a3a17'; g.fillRect(bx,RIVER_Y0*TILE-11,bw,4); g.fillRect(bx,RIVER_Y0*TILE+bh+3,bw,4);
  }
  for(const t of towers){
    const R=t.kind==='king'?54:44;
    g.fillStyle='rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(t.x*TILE,t.y*TILE+10,R+6,(R+6)*0.42,0,0,7); g.fill();
    g.fillStyle=T.stone; g.beginPath(); g.ellipse(t.x*TILE,t.y*TILE+8,R,R*0.40,0,0,7); g.fill();
    g.fillStyle=T.stoneHi; g.beginPath(); g.ellipse(t.x*TILE,t.y*TILE+6,R,R*0.40,0,0,7); g.fill();
    g.strokeStyle=T.stoneEdge; g.lineWidth=2; g.stroke();
  }
  const deco=S.theme==='classic'?[]:[[0.9,13.2,'b'],[17.1,18.8,'b'],[0.9,19.4,'b'],[17.1,12.8,'b'],[8.9,14.5,'f'],[5.2,14.4,'f'],[12.8,17.6,'f']];
  for(const d of deco){
    const dx=d[0]*TILE, dy=d[1]*TILE;
    if(d[2]==='b'){ g.fillStyle=T.bush; g.beginPath(); g.arc(dx-6,dy,8,0,7); g.arc(dx+5,dy-3,10,0,7); g.arc(dx+1,dy+5,7,0,7); g.fill();
      g.fillStyle='rgba(255,255,255,.14)'; g.beginPath(); g.arc(dx+3,dy-6,4,0,7); g.fill(); }
    else { g.fillStyle=T.flower; g.beginPath(); g.arc(dx,dy,3.5,0,7); g.fill();
      g.fillStyle='rgba(255,255,255,.7)'; g.beginPath(); g.arc(dx-1,dy-1,1.4,0,7); g.fill(); }
  }
  if(WALL_IM.complete&&WALL_IM.naturalWidth){
    g.drawImage(WALL_IM,BAND,-VBAND,VW,22); g.save(); g.translate(BAND+VW,VH-VBAND); g.rotate(Math.PI); g.drawImage(WALL_IM,BAND,0,VW,22); g.restore();
  }
  g.fillStyle='rgba(255,255,255,.25)'; g.fillRect(BAND,-VBAND,VW,2);
  g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(BAND,VH-VBAND-2,VW,2);
}
function flagPole(px,py,col){
  ctx.strokeStyle='#5a4632'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px,py-22); ctx.stroke();
  const wv=Math.sin(now*5+px*0.13)*2.5;
  ctx.fillStyle=col; ctx.beginPath();
  ctx.moveTo(px,py-22); ctx.quadraticCurveTo(px+10,py-21+wv,px+18,py-18+wv);
  ctx.lineTo(px,py-13); ctx.closePath(); ctx.fill();
}
function towSkin(k,im){   /* v144: 타워 테마 스킨 — 용암/서리 틴트 캐시(팀 식별은 깃발·HP바 색 유지) */
  try{
    if(S.theme==='classic'||!im||!im.complete||!im.naturalWidth) return im;
    towSkin.c=towSkin.c||{}; var key=S.theme+'|'+k;
    if(towSkin.c[key]) return towSkin.c[key];
    var cv=document.createElement('canvas'); cv.width=im.naturalWidth; cv.height=im.naturalHeight;
    var c2=cv.getContext('2d'); c2.drawImage(im,0,0);
    c2.globalCompositeOperation='source-atop'; c2.globalAlpha=(S.theme==='lava')?0.52:0.46;   /* v144b: 가시 틴트 강도 */
    c2.fillStyle=(S.theme==='lava')?'#ff8a3c':'#9cdcff'; c2.fillRect(0,0,cv.width,cv.height);
    towSkin.c[key]=cv; return cv;
  }catch(e){ return im; }
}
function drawTower(t){try{
      var __tc=(t.kind==='king'?'t_king':'t_princess')+(t.team==='blue'?'_b':'_r');
      var __im=(typeof TSPR!=='undefined')?TSPR[__tc]:null; if(__im) __im=towSkin(__tc,__im);   /* v144: 테마 스킨 적용 */
      var __tsk=(t.kind!=='king')?__towSkinImg(S.theme):null; if(__tsk) __im=__tsk;   /* v324: 프린세스 타워 테마 스킨 */
      if(!(__im&&((__im.getContext)||(__im.complete&&__im.naturalWidth>0&&__im.__valid!==false)))){   /* v144: 틴트 캔버스 허용 */
        var x=t.x*TILE,y=t.y*TILE,king=t.kind==='king';
        var hs=king?128:100,ytop=Math.max(y+14-hs,6);
        ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(x,Math.min(y+10,ytop+hs-6),hs*0.42,hs*0.16,0,0,7);ctx.fill();
        var bw=king?86:70;
        ctx.fillStyle=t.team==='blue'?'#7d97c9':'#c97d7d';ctx.fillRect(x-bw/2,ytop+hs*0.35,bw,hs*0.6);
        ctx.strokeStyle='rgba(20,26,40,.6)';ctx.lineWidth=3;ctx.strokeRect(x-bw/2,ytop+hs*0.35,bw,hs*0.6);
        ctx.fillStyle=t.team==='blue'?'#5c74a8':'#a85c5c';
        for(var i2=0;i2<4;i2++)ctx.fillRect(x-bw/2+i2*(bw/4)+2,ytop+hs*0.22,bw/4-4,hs*0.16);
        ctx.fillStyle=t.team==='blue'?'#3f5f96':'#963f3f';
        ctx.beginPath();ctx.moveTo(x-bw/2-4,ytop+hs*0.36);ctx.lineTo(x+bw/2+4,ytop+hs*0.36);ctx.lineTo(x,ytop+hs*0.06);ctx.closePath();ctx.fill();
        if(king){ctx.fillStyle='#ffd75e';ctx.beginPath();ctx.moveTo(x-14,ytop+hs*0.02);ctx.lineTo(x-7,ytop+hs*0.10);ctx.lineTo(x,ytop);ctx.lineTo(x+7,ytop+hs*0.10);ctx.lineTo(x+14,ytop+hs*0.02);ctx.lineTo(x+10,ytop+hs*0.14);ctx.lineTo(x-10,ytop+hs*0.14);ctx.closePath();ctx.fill();}
        var hr=Math.max(0,t.hp/t.maxHp),bw3=king?80:62,bx=x-bw3/2,by=ytop+hs+8;
        ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(bx-2,by-2,bw3+4,12);
        ctx.fillStyle='#20293a';ctx.fillRect(bx,by,bw3,8);
        ctx.fillStyle=t.team==='blue'?'#4ade80':'#ff7b6b';ctx.fillRect(bx,by,bw3*hr,8);
        ctx.font=" + FD + ";ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(8,12,22,.95)';
        ctx.strokeText(Math.ceil(t.hp),clamp(x,26,W-26),by-6); ctx.fillStyle='#ffe08a'; ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';ctx.strokeText(Math.ceil(t.hp),clamp(x,26,W-26),by-6);ctx.fillText(Math.ceil(t.hp),clamp(x,26,W-26),by-6);
        return;
      }
    }catch(__pe){ if(!window.__pe1)window.__pe1='towerFb:'+__pe.message; }try{
  const x=t.x*TILE, y=t.y*TILE, king=t.kind==='king';
  const tw=king?'t_king':'t_princess', tc=tw+(t.team==='blue'?'_b':'_r');
  if(TSPR[tc]&&TSPR[tc].complete&&TSPR[tc].naturalWidth>0&&TSPR[tc].__valid!==false){
    const hr=t.hp/t.maxHp, hs=king?128:100, ytop=Math.max(y+14-hs,6), by0=Math.max(ytop-18,10);
    ctx.fillStyle='rgba(0,0,0,.22)'; ctx.beginPath();
    ctx.ellipse(x,Math.min(y+10,ytop+hs-6),hs*0.42,hs*0.16,0,0,7); ctx.fill();
    var __tsk2=(king?null:__towSkinImg(S.theme)); if(__tsk2) ctx.drawImage(__tsk2,x-hs/2,ytop,hs,hs); else ctx.drawImage(TSPR[tc],x-hs/2,ytop,hs,hs);   /* v324: 프린세스 타워 테마 스킨 */
    if(hr<0.55){ ctx.strokeStyle='rgba(25,30,42,.7)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(x-hs*0.2,ytop+hs*0.45); ctx.lineTo(x-hs*0.1,ytop+hs*0.62); ctx.lineTo(x-hs*0.17,ytop+hs*0.8); ctx.stroke(); }
    if(hr<0.25){ for(let i=0;i<3;i++){ const sy=((now*22+i*26)%50);
      ctx.fillStyle='rgba(90,90,95,'+(0.30-sy*0.005)+')';
      ctx.beginPath(); ctx.arc(x+hs*0.22,ytop+hs*0.1-sy,5+sy*0.14,0,7); ctx.fill(); } }
    if(king&&!t.active){ ctx.font='14px sans-serif'; ctx.textAlign='center'; ctx.fillText('💤',x-hs*0.3,ytop+18); }
    const bw=king?80:62, bx=x-bw/2, by=by0<14?ytop+hs+8:by0;
    ctx.fillStyle='rgba(0,0,0,.6)'; roundRect(bx-2,by-2,bw+4,12,5); ctx.fill();
    ctx.fillStyle='#20293a'; roundRect(bx,by,bw,8,4); ctx.fill();
    ctx.fillStyle=t.team==='blue'?'#4ade80':'#ff7b6b';
    roundRect(bx,by,bw*Math.max(0,hr),8,4); ctx.fill();
    ctx.font="'Pretendard Variable','Noto Sans KR',sans-serif"; ctx.textAlign='center';
    ctx.strokeStyle='rgba(0,0,0,.8)'; ctx.lineWidth=3;
    ctx.font=" + FD + "; ctx.lineWidth=3; ctx.strokeStyle='rgba(8,12,22,.95)';  ctx.strokeText(Math.ceil(t.hp),clamp(x,26,W-26),by-6); ctx.fillStyle='#ffe08a'; ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';ctx.strokeText(Math.ceil(t.hp),clamp(x,26,W-26),by-6);ctx.fillText(Math.ceil(t.hp),clamp(x,26,W-26),by-6);
    return;
  }
  const w=king?108:82, h=king?84:68, top=y-h/2+4;
  const teamCol=t.team==='blue'?'#3f7bf5':'#e64545';
  const roofHi=t.team==='blue'?'#6f9ff8':'#f27a7a', roofLo=t.team==='blue'?'#2c55b0':'#a82e2e';
  const hr=t.hp/t.maxHp;
  const body=ctx.createLinearGradient(x-w/2,0,x+w/2,0);
  body.addColorStop(0,'#cdd4dd'); body.addColorStop(.45,'#aeb8c4'); body.addColorStop(1,'#8b96a4');
  ctx.fillStyle=body; roundRect(x-w/2,y-h/2+6,w,h,6); ctx.fill();
  ctx.strokeStyle='rgba(40,50,65,.6)'; ctx.lineWidth=2; roundRect(x-w/2,y-h/2+6,w,h,6); ctx.stroke();
  ctx.strokeStyle='rgba(60,72,88,.3)'; ctx.lineWidth=1;
  for(let i=1;i<4;i++){ ctx.beginPath(); ctx.moveTo(x-w/2+3,y-h/2+6+i*h/4); ctx.lineTo(x+w/2-3,y-h/2+6+i*h/4); ctx.stroke(); }
  ctx.fillStyle='#39415a'; ctx.beginPath();
  ctx.moveTo(x-w*0.13,y+h*0.3); ctx.lineTo(x-w*0.13,y-h*0.02);
  ctx.arc(x,y-h*0.02,w*0.13,Math.PI,0); ctx.lineTo(x+w*0.13,y+h*0.3); ctx.closePath(); ctx.fill();
  ctx.fillStyle=teamCol; ctx.fillRect(x-w/2,y-h/2+6,w,9);
  ctx.fillStyle='rgba(255,255,255,.3)'; ctx.fillRect(x-w/2,y-h/2+6,w,3);
  ctx.fillStyle='#9aa5b2';
  const nc=king?7:5;
  for(let i=0;i<nc;i++) ctx.fillRect(x-w/2+i*(w/nc)+2,top-7,w/nc-4,7);
  if(!king){
    const roof=ctx.createLinearGradient(x-w*0.5,0,x+w*0.5,0);
    roof.addColorStop(0,roofLo); roof.addColorStop(.5,roofHi); roof.addColorStop(1,roofLo);
    ctx.fillStyle=roof; ctx.beginPath();
    ctx.moveTo(x-w*0.5,top-6); ctx.lineTo(x+w*0.5,top-6); ctx.lineTo(x,top-h*0.6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(40,50,65,.5)'; ctx.lineWidth=1.5; ctx.stroke();
    ctx.fillStyle='#f7c531'; ctx.beginPath(); ctx.arc(x,top-h*0.6,3.5,0,7); ctx.fill();
    flagPole(x+4,top-h*0.6-4,teamCol);
  } else {
    ctx.fillStyle=teamCol; ctx.fillRect(x-w/2,top-13,w,6);
    ctx.font='20px sans-serif'; ctx.textAlign='center'; ctx.fillText('👑',x,top-16);
    flagPole(x-w*0.4,top-22,teamCol); flagPole(x+w*0.4,top-22,teamCol);
  }
  if(hr<0.55){ ctx.strokeStyle='rgba(25,30,42,.7)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(x-w*0.3,y-h*0.08); ctx.lineTo(x-w*0.18,y+h*0.14); ctx.lineTo(x-w*0.26,y+h*0.3); ctx.stroke();
    if(hr<0.3){ ctx.beginPath(); ctx.moveTo(x+w*0.28,y-h*0.14); ctx.lineTo(x+w*0.16,y+h*0.1); ctx.lineTo(x+w*0.24,y+h*0.3); ctx.stroke(); } }
  if(hr<0.25){ for(let i=0;i<3;i++){ const sy=((now*22+i*26)%50);
    ctx.fillStyle='rgba(90,90,95,'+(0.30-sy*0.005)+')';
    ctx.beginPath(); ctx.arc(x+w*0.26,top-16-sy,5+sy*0.14,0,7); ctx.fill(); } }
  if(king&&!t.active){ ctx.fillStyle='rgba(13,27,46,.30)'; roundRect(x-w/2,y-h/2+6,w,h,6); ctx.fill();
    ctx.font='13px sans-serif'; ctx.textAlign='center'; ctx.fillText('💤',x-w*0.32,y-h/2+26); }
  const bw=king?80:62, bx=x-bw/2, by=top-36;
  ctx.fillStyle='rgba(0,0,0,.6)'; roundRect(bx-2,by-2,bw+4,12,5); ctx.fill();
  ctx.fillStyle='#20293a'; roundRect(bx,by,bw,8,4); ctx.fill();
  ctx.fillStyle=t.team==='blue'?'#4ade80':'#ff7b6b';
  roundRect(bx,by,bw*Math.max(0,hr),8,4); ctx.fill();
  ctx.font="'Pretendard Variable','Noto Sans KR',sans-serif"; ctx.textAlign='center';
  ctx.strokeStyle='rgba(0,0,0,.8)'; ctx.lineWidth=3;
  ctx.font=" + FD + "; ctx.lineWidth=3; ctx.strokeStyle='rgba(8,12,22,.95)';  ctx.strokeText(Math.ceil(t.hp),clamp(x,26,W-26),by-6); ctx.fillStyle='#ffe08a'; ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';ctx.strokeText(Math.ceil(t.hp),clamp(x,26,W-26),by-6);ctx.fillText(Math.ceil(t.hp),clamp(x,26,W-26),by-6);
}catch(__pe){ if(!window.__pe1)window.__pe1=__pe.message; }}
function drawRubble(t){
  if(TSPR.t_rubble&&TSPR.t_rubble.complete){
    const rx=t.x*TILE, ry=t.y*TILE, rs=t.kind==='king'?118:94;
    ctx.fillStyle='rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(rx,ry+8,rs*0.40,rs*0.15,0,0,7); ctx.fill();
    ctx.drawImage(TSPR.t_rubble,rx-rs/2,ry+10-rs,rs,rs);
    for(let i=0;i<2;i++){ const sy=((now*18+i*30)%44);
      ctx.fillStyle='rgba(120,120,125,'+(0.25-sy*0.005)+')';
      ctx.beginPath(); ctx.arc(rx+((i*23)%20)-10,ry-4-sy,5+sy*0.12,0,7); ctx.fill(); }
    return;
  }
  const x=t.x*TILE, y=t.y*TILE;
  ctx.fillStyle='rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x,y+8,44,17,0,0,7); ctx.fill();
  const stones=[[0,0,13],[-20,6,9],[18,4,10],[-8,-8,7],[10,-7,8]];
  for(const s of stones){
    ctx.fillStyle='#98a1ac'; ctx.beginPath(); ctx.ellipse(x+s[0],y+s[1],s[2],s[2]*0.72,0.3,0,7); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(x+s[0]-2,y+s[1]-3,s[2]*0.45,s[2]*0.3,0.3,0,7); ctx.fill();
  }
  for(let i=0;i<2;i++){ const sy=((now*18+i*30)%44);
    ctx.fillStyle='rgba(120,120,125,'+(0.25-sy*0.005)+')';
    ctx.beginPath(); ctx.arc(x+((i*23)%20)-10,y-6-sy,5+sy*0.12,0,7); ctx.fill(); }
}
const ATK3={};


'use strict';
(function(){ var RAW={"knight":["assets/img_211.webp","assets/img_212.webp","assets/img_213.webp"],"giant":["assets/img_214.webp","assets/img_215.webp","assets/img_216.webp"],"skarmy":["assets/img_217.webp","assets/img_218.webp","assets/img_219.webp"],"prince":["assets/img_220.webp","assets/img_221.webp","assets/img_222.webp"],"minions":["assets/img_223.webp","assets/img_224.webp","assets/img_225.webp"],"valk":["assets/img_226.webp","assets/img_227.webp","assets/img_228.webp"],"boar":["assets/img_229.webp","assets/img_230.webp","assets/img_231.webp"],"bomber":["assets/img_232.webp","assets/img_233.webp","assets/img_234.webp"]}; const RAW_BOSSATK=["assets/img_235.webp","assets/img_236.webp","assets/img_237.webp"]; for(var k in RAW){ ATK3[k]=RAW[k].map(function(s){ var im=new Image(); im.src=s; return im; }); } try{ ATK3.boss=RAW_BOSSATK.map(function(s){ var im=new Image(); im.src=s; return im; }); }catch(e){} })();
function drawUnit(u){try{
  const px=u.x*TILE, py=u.y*TILE;
  const fly=u.c.flying, bob=fly?Math.sin(now*5+u.bob)*2.5:0, dy=fly?-15+bob:0;
  if(u.spawnFx>0.28&&Math.random()<0.22) addParts(px,py+3,1,'#cfc3a8',1.4,0.3,-20);   /* v202: 소환 파츠 중첩 완화 */
  const scale=u.spawnFx>0?1-(u.spawnFx/0.45)*0.7:1;
  const r=Math.max(8,(u.c.r*TILE*0.92+9)*scale);
  const la=u.target?Math.atan2(u.target.y-u.y,u.target.x-u.x):u.dir;
  const sx=Math.cos(la)>=0?1:-1;
  /* v674: 공격 전진(lunge)을 즉시값→프레임 감쇠값으로 — swing=0.3이 순간 세팅돼 10px 튀었다가 선형 복귀하던 '인접 유닛 순간이동' 제거 */
  const __lungeT=(u.swing>0&&!u.building&&u.c.kind!=='building')?Math.min(9,u.swing*30):0;
  u._lg=(u._lg||0)+((__lungeT-(u._lg||0))*0.22);
  if(u._lg<0.02) u._lg=0;
  const lunge=u._lg;   /* v662: 건물 발사 전진(lunge) 제거 — 요새가 탄 발사마다 앞으로 튀어 보이던 원인 */
  const cx0=px+Math.cos(la)*lunge, cy0=py+dy+Math.sin(la)*lunge*0.5;
  ctx.fillStyle='rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(px,py+5,r*0.8,r*0.36,0,0,7); ctx.fill();
  if(u.team!=='blue'){ ctx.fillStyle='rgba(255,45,45,.18)'; ctx.beginPath(); ctx.ellipse(px,py+5,r*0.95,r*0.45,0,0,7); ctx.fill(); }   /* v181: 적군 지상 링 강화 */
  ctx.strokeStyle=u.team==='blue'?'rgba(96,158,255,1)':'rgba(255,45,45,.95)';
  ctx.lineWidth=u.team==='blue'?4.5:5.5; ctx.beginPath(); ctx.ellipse(px,py+5,r*0.95,r*0.45,0,0,7); ctx.stroke();
  ctx.strokeStyle=u.team==='blue'?'rgba(96,158,255,.4)':'rgba(255,45,45,.5)';
  ctx.lineWidth=u.team==='blue'?2:2.5; ctx.beginPath(); ctx.ellipse(px,py+5,r*1.3,r*0.62,0,0,7); ctx.stroke();
  if(fly){ ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.setLineDash([3,3]); ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(px,py+2); ctx.lineTo(px,py+dy+r-2); ctx.stroke(); ctx.setLineDash([]); }
  if(u.charging){ ctx.strokeStyle='rgba(255,215,94,.9)'; ctx.lineWidth=2.5;
    for(let s3=-1;s3<=1;s3++){ const a3=u.dir+Math.PI+s3*0.35;
      ctx.beginPath(); ctx.moveTo(cx0+Math.cos(a3)*(r+3),cy0+Math.sin(a3)*(r+3));
      ctx.lineTo(cx0+Math.cos(a3)*(r+15),cy0+Math.sin(a3)*(r+15)); ctx.stroke(); }
    if(Math.random()<0.4) addParts(px,py+3,1,'#e8d9a0',1.8,0.35,-20); }
  const __sp=(typeof SPR!=='undefined')?SPR[u.key]:null;const sprOK=__sp&&__sp.complete&&__sp.naturalWidth>0&&__sp.__valid!==false;
   const __fI=(typeof FRAMES!=='undefined')?FRAMES[u.key+'_idle']:null;const __fA=(typeof FRAMES!=='undefined')?FRAMES[u.key+'_atk']:null;const fOK=__fI&&__fI.complete&&__fI.naturalWidth>0&&__fI.__valid!==false;   /* v174: C안 전신 프레임 */var __ff=(u.swing>0)?((u.key==='boss'&&typeof ATK3!=='undefined'&&ATK3.boss&&ATK3.boss[1]&&ATK3.boss[1].complete&&ATK3.boss[1].naturalWidth>0)?ATK3.boss[1]:((__fA&&__fA.complete&&__fA.naturalWidth>0&&__fA.__valid!==false)?__fA:__fI)):__fI; var __seqOn=false; try{ if(u.swing>0&&u.key!=='boss'){ var __s2=FRAMES[u.key+'_atk2'], __s3=FRAMES[u.key+'_atk3']; var __ok2=__s2&&__s2.complete&&__s2.naturalWidth>0&&__s2.__valid!==false, __ok3=__s3&&__s3.complete&&__s3.naturalWidth>0&&__s3.__valid!==false; if(__ok2||__ok3){ __seqOn=true; var __pS=1-u.swing/(u._swd||0.3); __ff=__pS<0.34?(__ok2?__s2:__fI):(__pS<0.67?((__fA&&__fA.complete&&__fA.naturalWidth>0&&__fA.__valid!==false)?__fA:__fI):(__ok3?__s3:__fI)); } } }catch(e){} try{ if(!__seqOn&&!u.swing&&u.key!=='boss'){ var __w1=FRAMES[u.key+'_walk'], __mw=(!u.c.flying&&u.target&&dist(u,u.target)>u.c.range+u.target.r); if(__mw&&__w1&&__w1.complete&&__w1.naturalWidth>0&&__w1.__valid!==false) __ff=__w1; } }catch(e){}   /* v303: 이동 포즈 — 공격 중 우선, 부재분 idle 폴백 */
  ctx.save(); ctx.translate(cx0,cy0);
  var __face=u.team==='blue'?-Math.PI/2:Math.PI/2, __tw=0;
  if(u.target){ var __df=la-__face; __df=Math.atan2(Math.sin(__df),Math.cos(__df)); __tw=Math.max(-0.55,Math.min(0.55,__df)); }   // v71: Z축=타워 직립, 조준은 상체만
  if(u.recoilT>0){ u.recoilT-=0.017;
    var rb=Math.max(0,Math.sin(Math.min(1,u.recoilT/0.14)*Math.PI))*5.5, ra=(typeof u.recoilA==='number')?u.recoilA:u.dir;
    ctx.translate(-Math.cos(ra)*rb*0.7,-Math.sin(ra)*rb*0.35);
    ctx.rotate((sx>0?-1:1)*rb*0.055); }
  if(u.swing>0&&(u.key==='wizard'||u.key==='icem'||u.key==='babyd')){
    var __cg=u.key==='icem'?'rgba(156,220,255,':u.key==='babyd'?'rgba(255,157,60,':'rgba(255,177,77,';
    ctx.fillStyle=__cg+(0.5*Math.min(1,u.swing/0.2)+0.15)+')';
    ctx.beginPath(); ctx.arc(Math.cos(u.dir)*r*0.9,-r*0.75+Math.sin(u.dir)*r*0.4,r*(0.5+0.3*Math.sin(u.swing*10)),0,7); ctx.fill(); }
  if(u.hurt>0) u.hurt=Math.max(0,u.hurt-0.017);
  const moving=(!u.c.flying&&u.target&&dist(u,u.target)>u.c.range+u.target.r);
  const step=Math.sin(now*7.5+u.bob);
  const __mv=UMOT[u.key]||UMOT._def;
  if(__mv.flut) ctx.translate(0,Math.sin(now*11+u.bob)*1.6);
  if(__mv.halo){ ctx.strokeStyle='rgba(247,207,90,'+(0.35+0.2*Math.sin(now*3+u.bob))+')'; ctx.lineWidth=2.5;
    ctx.beginPath(); ctx.ellipse(0,-r*1.75,r*0.55,r*0.22,0,0,7); ctx.stroke(); }
  if(__mv.dust&&!fly&&moving&&Math.random()<0.22) addParts(px-Math.cos(la)*r*0.5,py+4,1,'#c9b27a',1.1,0.3,-16);
  if(!fly&&moving){ const __sg=(step>=0)?1:-1; if(u._stl!==__sg){ u._stl=__sg; addParts(px-Math.cos(la)*r*0.35,py+4,1,'#c9b27a',1.0,0.28,-14); } }   /* v160: 발착 먼지 — 보행 위상 반전마다 */
  if(moving&&!u.building&&u.c.kind!=='building'){ ctx.rotate(step*0.06); ctx.scale(1,1-Math.abs(step)*0.035); }   /* v662: 건물(요새·캐논)은 사거리 밖 대상 추격 시에도 흔들림 금지 */
  { const shL=r*(u.key==='cannon'?2.55:3.6); if(!fOK) limbLegs(u,moving,shL); }   /* v157: 다리 스윙 — 스프라이트 뒤 */
  const hop=(!u.c.flying&&u.target&&dist(u,u.target)>u.c.range+u.target.r)?Math.abs(Math.sin(now*7.5+u.bob))*2.6:0;
  if(sprOK){ const sh=r*(u.key==='cannon'?2.55:3.6), __rig=(typeof PARTS!=='undefined')&&(PARTS[u.key+'_arm']&&PARTS[u.key+'_arm'].__valid!==false||PARTS[u.key+'_leg']&&PARTS[u.key+'_leg'].__valid!==false), aimF=(!__rig)&&(u.swing>0)&&ASPR[u.key]&&ASPR[u.key].complete;
    if(!moving&&!u.c.flying){ const br=1+Math.sin(now*2.6+u.bob)*0.018; ctx.scale(br,2-br); }
    const punch=u.swing>0?1+Math.sin(u.swing*Math.PI)*0.16:1;
    ctx.save(); ctx.scale(punch,punch);
    if(aimF&&u.key==='boss'&&ATK3.boss&&ATK3.boss[0]&&ATK3.boss[0].complete&&ATK3.boss[0].naturalWidth>0){ var __pB=1-u.swing/(u._swd||0.45), __fiB=__pB<0.33?0:(__pB<0.66?1:2), __bf=ATK3.boss[__fiB]; ctx.drawImage(raTint(__bf,u.team,u.key),-sh/2,-sh*0.82-hop,sh,sh); if(u.hurt>0){ ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=Math.min(1,u.hurt/0.09)*0.75; ctx.drawImage(raTint(__bf,u.team,u.key),-sh/2,-sh*0.82-hop,sh,sh); ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1; } } else if(aimF){ var __IM=SPR[u.key], __AU=ASPR[u.key], __wy=-sh*0.30-hop;
      ctx.drawImage(__IM,0,__IM.naturalHeight*0.44,__IM.naturalWidth,__IM.naturalHeight*0.56,-sh/2,-sh*0.38-hop,sh,sh*0.56);
      ctx.translate(0,__wy);
      var __p=1-u.swing/(u._swd||0.45), __fr=ATK3[u.key], __imU=__AU, __crop=true;
      if(__fr&&__fr[0]&&__fr[0].complete&&__fr[0].naturalWidth>0){ var __fi=__p<0.33?0:(__p<0.66?1:2); __imU=__fr[__fi]; __crop=false; }
      var __ang=(__crop)?Math.sin(__p*Math.PI)*0.30:(__p<0.33?-0.34*(__p/0.33):0.30*Math.sin(Math.min(1,(__p-0.33)/0.67)*Math.PI));
      ctx.rotate(__tw+__ang);
      if(__crop) ctx.drawImage(__AU,0,0,__AU.naturalWidth,__AU.naturalHeight*0.66,-sh/2,-sh*0.32,sh,sh*0.66);
      else ctx.drawImage(__imU,-sh/2,-sh*0.32,sh,sh*0.66);
      if(u.hurt>0){ ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=Math.min(1,u.hurt/0.09)*0.75;
        ctx.drawImage(__IM,0,__IM.naturalHeight*0.44,__IM.naturalWidth,__IM.naturalHeight*0.56,-sh/2,-sh*0.38-hop,sh,sh*0.56);
        if(__crop) ctx.drawImage(__AU,0,0,__AU.naturalWidth,__AU.naturalHeight*0.66,-sh/2,-sh*0.32,sh,sh*0.66);
        else ctx.drawImage(__imU,-sh/2,-sh*0.32,sh,sh*0.66);
        ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1; }
    } else {
      if(u.swing>0) ctx.rotate(Math.sin((1-u.swing/(u._swd||0.3))*Math.PI)*(__seqOn?0.12:0.30));   /* v302: 포즈 시퀀스 시 회전 댐핑 */
      ctx.drawImage(fOK?raTint(__ff,u.team,u.key):raTint(SPR[u.key],u.team,u.key),-sh/2,-sh*0.82-hop,sh,sh);
      if(u.hurt>0){ ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=Math.min(1,u.hurt/0.09)*0.75;
        ctx.drawImage(fOK?raTint(__ff,u.team,u.key):raTint(SPR[u.key],u.team,u.key),-sh/2,-sh*0.82-hop,sh,sh);
        ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1; }
    }
    { const shL=r*(u.key==='cannon'?2.55:3.6); if(!fOK){ limbArm(u,moving,shL,sx,la); limbHead(u,sh,shL,hop); limbWings(u,shL); } }   /* v158 팔 스윙·공격 뻗기 / v159 비행 날갯짓 */
    ctx.restore(); }
  else { drawBody(u,r,la);
    if(u.swing>0){ ctx.strokeStyle='rgba(255,255,255,.8)'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(0,-r*0.6,r*1.1,-0.5,0.9); ctx.stroke(); } }
  ctx.restore();
  if(u.frozenT>0){ ctx.font='12px sans-serif'; ctx.textAlign='center'; ctx.fillText('🧊',cx0,py+dy-r-8); }
  else if(u.stun>0){ ctx.font='12px sans-serif'; ctx.textAlign='center'; ctx.fillText('💫',cx0,py+dy-r-8); }
  else if(u.burnT>0){ ctx.font='11px sans-serif'; ctx.textAlign='center'; ctx.fillText('🔥',cx0,py+dy-r-8); }
  else if(u.slowT>0){ ctx.font='11px sans-serif'; ctx.textAlign='center'; ctx.fillText('❄️',cx0,py+dy-r-8); }
  const bw=Math.max(24,r*1.5), bx=px-bw/2, by=py+dy-(sprOK?r*2.05:r)-8;
  ctx.fillStyle=u.team==='blue'?'rgba(63,123,245,.55)':'rgba(230,69,69,.55)'; roundRect(bx-1,by-1,bw+2,6,3); ctx.fill();
  const k=Math.max(0,u.hp/u.maxHp);
  ctx.fillStyle=u.team==='blue'?(k>0.5?'#4ade80':k>0.25?'#facc15':'#f87171'):(k>0.5?'#ff5252':k>0.25?'#ff7a45':'#ffb020');   /* v181: 팀별 HP바 — 아군 그린/적군 레드(저체력 경고는 계열 내 완화) */
  roundRect(bx,by,bw*k,4,2); ctx.fill();
  if(HPFR_IM.complete&&HPFR_IM.naturalWidth) ctx.drawImage(HPFR_IM,bx-6,by-7,bw+12,19);
  if(HPFR_IM.complete&&HPFR_IM.naturalWidth) ctx.drawImage(HPFR_IM,bx-4,by-5,bw+8,15);
  if(u.building){ ctx.strokeStyle='rgba(255,255,255,.6)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(px,py+dy-3,r+4,-Math.PI/2,-Math.PI/2+6.283*(u.life/30)); ctx.stroke(); }
}catch(__pe){ if(!window.__pe1)window.__pe1=__pe.message; }}
function drawBody(u,r,la){
  const K=u.key, team=u.team, skin='#f2c9a0', outline='#1c2436';
  ctx.lineWidth=2; ctx.strokeStyle=outline; ctx.textAlign='center';
  const eye=(ex,ey,er)=>{ ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(ex,ey,er,0,7); ctx.fill();
    ctx.fillStyle='#152238'; ctx.beginPath(); ctx.arc(ex+er*0.3,ey,er*0.5,0,7); ctx.fill(); };
  if(K==='knight'){
    ctx.fillStyle='#8f9bab'; ctx.beginPath(); ctx.arc(-r*0.55,-r*0.55,r*0.42,0,7); ctx.fill();
    ctx.fillStyle=team==='blue'?'#3f7bf5':'#e64545'; ctx.beginPath(); ctx.arc(-r*0.55,-r*0.55,r*0.18,0,7); ctx.fill();
    ctx.fillStyle='#cdd5e0'; roundRect(-r*0.45,-r*1.05,r*0.9,r*0.95,4); ctx.fill(); ctx.stroke();
    ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(0,-r*1.45,r*0.42,0,7); ctx.fill();
    ctx.fillStyle='#aab6c4'; ctx.beginPath(); ctx.arc(0,-r*1.52,r*0.44,Math.PI,0); ctx.fill();
    ctx.fillStyle=team==='blue'?'#5a9cff':'#ff7a7a';
    ctx.beginPath(); ctx.moveTo(-r*0.05,-r*1.95); ctx.quadraticCurveTo(r*0.25,-r*2.3,r*0.3,-r*1.9); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.rotate(u.swing>0?-0.9+u.swing*4:0.35);
    ctx.strokeStyle='#e6ecf5'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(r*0.35,-r*0.7); ctx.lineTo(r*1.15,-r*1.35); ctx.stroke();
    ctx.strokeStyle='#c9a227'; ctx.lineWidth=3.5; ctx.beginPath(); ctx.moveTo(r*0.22,-r*0.58); ctx.lineTo(r*0.42,-r*0.76); ctx.stroke();
    ctx.restore();
  } else if(K==='archers'){
    ctx.fillStyle='#e26ea0'; ctx.beginPath();
    ctx.moveTo(-r*0.5,0); ctx.quadraticCurveTo(0,-r*1.3,r*0.5,0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(0,-r*1.35,r*0.36,0,7); ctx.fill();
    ctx.fillStyle='#d8578f'; ctx.beginPath(); ctx.arc(0,-r*1.42,r*0.4,Math.PI*1.05,Math.PI*1.95); ctx.fill();
    eye(r*0.16,-r*1.32,r*0.09);
    ctx.strokeStyle='#8a5a2b'; ctx.lineWidth=2.5;
    ctx.beginPath(); ctx.arc(r*0.55,-r*0.8,r*0.5,-1.2,1.2); ctx.stroke();
    ctx.strokeStyle='#f4e9c8'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(r*0.55+Math.cos(-1.2)*r*0.5,-r*0.8+Math.sin(-1.2)*r*0.5);
    ctx.lineTo(r*0.55+Math.cos(1.2)*r*0.5,-r*0.8+Math.sin(1.2)*r*0.5); ctx.stroke();
  } else if(K==='giant'){
    ctx.fillStyle='#d9a066'; ctx.beginPath(); ctx.arc(0,-r*0.75,r*0.95,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#c78d52'; ctx.beginPath(); ctx.ellipse(0,-r*0.55,r*0.6,r*0.45,0,0,7); ctx.fill();
    ctx.fillStyle='#b57e46';
    ctx.beginPath(); ctx.arc(-r*0.85,-r*0.7,r*0.28,0,7); ctx.fill();
    ctx.beginPath(); ctx.arc(r*0.85,-r*0.7,r*0.28,0,7); ctx.fill();
    ctx.fillStyle='#d9a066'; ctx.beginPath(); ctx.arc(0,-r*1.55,r*0.48,0,7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle='#6b4a26'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(-r*0.3,-r*1.7); ctx.lineTo(-r*0.08,-r*1.64); ctx.moveTo(r*0.3,-r*1.7); ctx.lineTo(r*0.08,-r*1.64); ctx.stroke();
    ctx.fillStyle='#8a5a2b'; ctx.beginPath(); ctx.arc(0,-r*1.32,r*0.3,0,Math.PI); ctx.fill();
  } else if(K==='minions'){
    const flap=Math.sin(now*11+u.bob)*8;
    ctx.fillStyle='#3a6cc0';
    for(const s of [-1,1]){ ctx.save(); ctx.scale(s,1);
      ctx.beginPath(); ctx.moveTo(r*0.5,-r*0.9);
      ctx.quadraticCurveTo(r*1.3,-r*1.4-flap,r*1.15,-r*0.5);
      ctx.quadraticCurveTo(r*0.9,-r*0.55,r*0.5,-r*0.7); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.fillStyle='#4a7bd0'; ctx.beginPath(); ctx.arc(0,-r*0.85,r*0.62,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#6d9cf8'; ctx.beginPath(); ctx.ellipse(0,-r*0.6,r*0.35,r*0.28,0,0,7); ctx.fill();
    ctx.strokeStyle=outline; ctx.lineWidth=2;
    for(const s of [-1,1]){ ctx.beginPath(); ctx.moveTo(s*r*0.22,-r*1.42); ctx.lineTo(s*r*0.34,-r*1.66); ctx.stroke(); }
    eye(-r*0.22,-r*0.92,r*0.16); eye(r*0.22,-r*0.92,r*0.16);
    ctx.strokeStyle='#152238'; ctx.beginPath(); ctx.arc(0,-r*0.62,r*0.16,0.2,Math.PI-0.2); ctx.stroke();
  } else if(K==='musketeer'){
    ctx.fillStyle='#3a4d8f'; ctx.beginPath();
    ctx.moveTo(-r*0.5,0); ctx.lineTo(r*0.5,0); ctx.lineTo(r*0.35,-r*1.1); ctx.lineTo(-r*0.35,-r*1.1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(0,-r*1.35,r*0.34,0,7); ctx.fill();
    ctx.fillStyle='#2c3a6e'; ctx.beginPath(); ctx.ellipse(0,-r*1.58,r*0.55,r*0.14,0,0,7); ctx.fill();
    ctx.beginPath(); ctx.arc(0,-r*1.58,r*0.3,Math.PI,0); ctx.fill();
    ctx.strokeStyle='#4a3020'; ctx.lineWidth=3.2; ctx.beginPath(); ctx.moveTo(r*0.2,-r*0.75); ctx.lineTo(r*1.35,-r*0.95); ctx.stroke();
    ctx.fillStyle='#8892a0'; ctx.beginPath(); ctx.arc(r*1.38,-r*0.96,2.6,0,7); ctx.fill();
    if(u.swing>0){ ctx.fillStyle='#ffe9a8'; ctx.beginPath(); ctx.arc(r*1.4,-r*0.96,4,0,7); ctx.fill(); }
  } else if(K==='wizard'){
    ctx.fillStyle='#7a3fd0'; ctx.beginPath();
    ctx.moveTo(-r*0.55,0); ctx.lineTo(r*0.55,0); ctx.lineTo(0,-r*1.25); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(0,-r*1.4,r*0.34,0,7); ctx.fill();
    ctx.fillStyle='#e8e8f0'; ctx.beginPath(); ctx.arc(0,-r*1.22,r*0.26,0,Math.PI); ctx.fill();
    ctx.fillStyle='#5a2ba0'; ctx.beginPath(); ctx.moveTo(-r*0.4,-r*1.6); ctx.lineTo(r*0.4,-r*1.6); ctx.lineTo(0,-r*2.05); ctx.closePath(); ctx.fill();
    const gl=0.6+0.4*Math.sin(now*8);
    ctx.fillStyle='rgba(255,140,40,'+gl+')'; ctx.beginPath(); ctx.arc(r*0.7,-r*0.95,r*0.3,0,7); ctx.fill();
    ctx.fillStyle='#ffd75e'; ctx.beginPath(); ctx.arc(r*0.7,-r*0.95,r*0.16,0,7); ctx.fill();
    if(Math.random()<0.3) addParts(u.x+0.5,u.y-1,1,'#ffb14d',1,0.3,0);
  } else if(K==='skarmy'){
    ctx.fillStyle='#f0f0ea'; ctx.beginPath(); ctx.arc(0,-r*0.7,r*0.55,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#152238';
    ctx.beginPath(); ctx.arc(-r*0.2,-r*0.75,r*0.13,0,7); ctx.fill();
    ctx.beginPath(); ctx.arc(r*0.2,-r*0.75,r*0.13,0,7); ctx.fill();
    ctx.fillRect(-r*0.16,-r*0.42,r*0.32,2);
    ctx.strokeStyle='#f0f0ea'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(-r*0.5,-r*0.2); ctx.lineTo(-r*0.5,0); ctx.moveTo(r*0.5,-r*0.2); ctx.lineTo(r*0.5,0); ctx.stroke();
    } else if(K==='valk'){
    ctx.fillStyle=team==='blue'?'#3f7bf5':'#e64545'; ctx.beginPath(); ctx.arc(0,-r*0.95,r*0.62,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(0,-r*1.5,r*0.4,0,7); ctx.fill();
    ctx.fillStyle='#b5502e'; ctx.beginPath(); ctx.arc(0,-r*1.6,r*0.44,Math.PI,0); ctx.fill();
    ctx.strokeStyle='#d8dee8'; ctx.lineWidth=3;
    for(const s5 of [-1,1]){ ctx.beginPath(); ctx.moveTo(s5*r*0.7,-r*0.9); ctx.lineTo(s5*r*1.3,-r*1.4); ctx.stroke(); }
  } else if(K==='bomber'){
    ctx.fillStyle='#5a6b4a'; ctx.beginPath(); ctx.moveTo(-r*0.5,0); ctx.quadraticCurveTo(0,-r*1.35,r*0.5,0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#7fce5a'; ctx.beginPath(); ctx.arc(0,-r*1.3,r*0.34,0,7); ctx.fill();
    ctx.fillStyle='#232830'; ctx.beginPath(); ctx.arc(r*0.75,-r*1.2,r*0.42,0,7); ctx.fill();
    ctx.strokeStyle='#c9a227'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(r*0.9,-r*1.6); ctx.quadraticCurveTo(r*1.1,-r*1.8,r*1.0,-r*2.0); ctx.stroke();
  } else if(K==='babyd'){
    ctx.fillStyle='#9a5fd0'; ctx.beginPath(); ctx.arc(0,-r*0.9,r*0.7,0,7); ctx.fill(); ctx.stroke();
    const flap2=Math.sin(now*9+u.bob)*7;
    for(const s5 of [-1,1]){ ctx.save(); ctx.scale(s5,1); ctx.fillStyle='#7a3fd0';
      ctx.beginPath(); ctx.moveTo(r*0.5,-r*1.0); ctx.quadraticCurveTo(r*1.25,-r*1.5-flap2,r*1.0,-r*0.55); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.fillStyle='#b57ee8'; ctx.beginPath(); ctx.ellipse(0,-r*0.65,r*0.4,r*0.3,0,0,7); ctx.fill();
    ctx.fillStyle='#ffd75e'; ctx.beginPath(); ctx.arc(0,-r*1.75,r*0.3,0,7); ctx.fill();
  } else if(K==='cleric'){
    ctx.fillStyle='#f0ead8'; ctx.beginPath(); ctx.moveTo(-r*0.5,0); ctx.quadraticCurveTo(0,-r*1.4,r*0.5,0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(0,-r*1.35,r*0.36,0,7); ctx.fill();
    ctx.fillStyle='#e8c95a'; ctx.beginPath(); ctx.ellipse(0,-r*1.62,r*0.5,r*0.13,0,0,7); ctx.fill();
    ctx.strokeStyle='#7dffa8'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(r*0.4,-r*1.0); ctx.lineTo(r*0.7,-r*1.9); ctx.stroke();
    ctx.fillStyle='#7dffa8'; ctx.beginPath(); ctx.arc(r*0.7,-r*1.95,4,0,7); ctx.fill();
    } else if(K==='valk'){
    ctx.fillStyle=team==='blue'?'#3f7bf5':'#e64545'; ctx.beginPath(); ctx.arc(0,-r*0.95,r*0.62,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(0,-r*1.5,r*0.4,0,7); ctx.fill();
    ctx.fillStyle='#b5502e'; ctx.beginPath(); ctx.arc(0,-r*1.6,r*0.44,Math.PI,0); ctx.fill();
    ctx.strokeStyle='#d8dee8'; ctx.lineWidth=3;
    for(const s5 of [-1,1]){ ctx.beginPath(); ctx.moveTo(s5*r*0.7,-r*0.9); ctx.lineTo(s5*r*1.3,-r*1.4); ctx.stroke(); }
  } else if(K==='bomber'){
    ctx.fillStyle='#5a6b4a'; ctx.beginPath(); ctx.moveTo(-r*0.5,0); ctx.quadraticCurveTo(0,-r*1.35,r*0.5,0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#7fce5a'; ctx.beginPath(); ctx.arc(0,-r*1.3,r*0.34,0,7); ctx.fill();
    ctx.fillStyle='#232830'; ctx.beginPath(); ctx.arc(r*0.75,-r*1.2,r*0.42,0,7); ctx.fill();
    ctx.strokeStyle='#c9a227'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(r*0.9,-r*1.6); ctx.quadraticCurveTo(r*1.1,-r*1.8,r*1.0,-r*2.0); ctx.stroke();
  } else if(K==='babyd'){
    ctx.fillStyle='#9a5fd0'; ctx.beginPath(); ctx.arc(0,-r*0.9,r*0.7,0,7); ctx.fill(); ctx.stroke();
    const flap2=Math.sin(now*9+u.bob)*7;
    for(const s5 of [-1,1]){ ctx.save(); ctx.scale(s5,1); ctx.fillStyle='#7a3fd0';
      ctx.beginPath(); ctx.moveTo(r*0.5,-r*1.0); ctx.quadraticCurveTo(r*1.25,-r*1.5-flap2,r*1.0,-r*0.55); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.fillStyle='#b57ee8'; ctx.beginPath(); ctx.ellipse(0,-r*0.65,r*0.4,r*0.3,0,0,7); ctx.fill();
    ctx.fillStyle='#ffd75e'; ctx.beginPath(); ctx.arc(0,-r*1.75,r*0.3,0,7); ctx.fill();
  } else if(K==='cleric'){
    ctx.fillStyle='#f0ead8'; ctx.beginPath(); ctx.moveTo(-r*0.5,0); ctx.quadraticCurveTo(0,-r*1.4,r*0.5,0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(0,-r*1.35,r*0.36,0,7); ctx.fill();
    ctx.fillStyle='#e8c95a'; ctx.beginPath(); ctx.ellipse(0,-r*1.62,r*0.5,r*0.13,0,0,7); ctx.fill();
    ctx.strokeStyle='#7dffa8'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(r*0.4,-r*1.0); ctx.lineTo(r*0.7,-r*1.9); ctx.stroke();
    ctx.fillStyle='#7dffa8'; ctx.beginPath(); ctx.arc(r*0.7,-r*1.95,4,0,7); ctx.fill();
  } else if(K==='boar'){
    ctx.fillStyle='#6b4a2f'; ctx.beginPath(); ctx.ellipse(0,-r*0.55,r*0.85,r*0.55,0,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#8a6242'; ctx.beginPath(); ctx.ellipse(-r*0.1,-r*0.5,r*0.6,r*0.4,0,0,7); ctx.fill();
    ctx.fillStyle='#54381f'; ctx.beginPath(); ctx.arc(-r*0.8,-r*0.45,r*0.22,0,7); ctx.fill();
    ctx.strokeStyle='#d8dee8'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(-r*0.75,-r*0.3); ctx.lineTo(-r*0.9,-r*0.7); ctx.stroke();
    ctx.fillStyle=team==='blue'?'#3f7bf5':'#e64545'; ctx.beginPath(); ctx.arc(r*0.15,-r*1.15,r*0.34,0,7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle='#8a5a2b'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.moveTo(r*0.4,-r*1.0); ctx.lineTo(r*1.05,-r*1.45); ctx.stroke();
  } else if(K==='icem'){
    ctx.fillStyle='#7fb6e8'; ctx.beginPath(); ctx.moveTo(-r*0.5,0); ctx.quadraticCurveTo(0,-r*1.35,r*0.5,0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(0,-r*1.3,r*0.34,0,7); ctx.fill();
    ctx.fillStyle='#cfe8ff'; ctx.beginPath(); ctx.ellipse(0,-r*1.55,r*0.5,r*0.13,0,0,7); ctx.fill();
    ctx.strokeStyle='#a8d8ff'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(r*0.35,-r*0.95); ctx.lineTo(r*0.75,-r*1.9); ctx.stroke();
    ctx.fillStyle='#e8f6ff'; ctx.beginPath(); ctx.arc(r*0.75,-r*1.95,4.5,0,7); ctx.fill();
  } else if(K==='cannon'){
    ctx.fillStyle='#3f4550'; ctx.beginPath(); ctx.ellipse(0,0,r*0.85,r*0.4,0,0,7); ctx.fill();
    ctx.save(); ctx.rotate(Math.cos(la)>=0?0:Math.PI);
    ctx.fillStyle='#6d441c'; roundRect(-r*0.9,-r*0.42,r*1.7,r*0.84,6); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#3a2a14'; ctx.fillRect(-r*0.62,-r*0.42,4,r*0.84); ctx.fillRect(r*0.28,-r*0.42,4,r*0.84);
    ctx.fillStyle='#2a2f3a'; ctx.beginPath(); ctx.arc(r*0.82,0,r*0.3,0,7); ctx.fill();
    ctx.fillStyle='#111820'; ctx.beginPath(); ctx.arc(r*0.86,0,r*0.18,0,7); ctx.fill();
    ctx.restore();
  } else if(K==='prince'){
    ctx.fillStyle='#7a4a26';
    ctx.beginPath(); ctx.ellipse(0,-r*0.55,r*0.9,r*0.5,0,0,7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle='#5a3418'; ctx.lineWidth=3;
    for(const L of [-0.6,-0.35,0.35,0.6]){ ctx.beginPath(); ctx.moveTo(L*r,-r*0.25); ctx.lineTo(L*r,0); ctx.stroke(); }
    ctx.fillStyle='#7a4a26'; ctx.beginPath(); ctx.ellipse(r*0.85,-r*0.95,r*0.4,r*0.3,0.4,0,7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle='#5a3418'; ctx.beginPath(); ctx.moveTo(r*1.05,-r*1.15); ctx.lineTo(r*1.15,-r*1.45); ctx.stroke();
    ctx.fillStyle='#c05df0'; ctx.beginPath();
    ctx.moveTo(-r*0.95,-r*0.8); ctx.quadraticCurveTo(-r*1.3,-r*0.6,-r*1.15,-r*0.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#3a4d8f'; roundRect(-r*0.25,-r*1.5,r*0.55,r*0.7,4); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#f2c9a0'; ctx.beginPath(); ctx.arc(0,-r*1.7,r*0.26,0,7); ctx.fill();
    ctx.fillStyle='#e8b93a'; ctx.beginPath(); ctx.arc(0,-r*1.82,r*0.28,Math.PI,0); ctx.fill();
    ctx.strokeStyle='#8892a0'; ctx.lineWidth=3.5;
    ctx.beginPath(); ctx.moveTo(r*0.2,-r*1.35); ctx.lineTo(r*1.55,-r*1.6); ctx.stroke();
    ctx.fillStyle='#d8dee8'; ctx.beginPath();
    ctx.moveTo(r*1.5,-r*1.72); ctx.lineTo(r*1.85,-r*1.55); ctx.lineTo(r*1.5,-r*1.48); ctx.closePath(); ctx.fill();
  } else if(K==='sniper'){
    ctx.fillStyle='#4a6a4a'; ctx.beginPath();
    ctx.moveTo(-r*0.45,0); ctx.lineTo(r*0.45,0); ctx.lineTo(r*0.3,-r*1.0); ctx.lineTo(-r*0.3,-r*1.0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(0,-r*1.22,r*0.32,0,7); ctx.fill();
    ctx.fillStyle='#33502f'; ctx.beginPath(); ctx.ellipse(0,-r*1.4,r*0.5,r*0.16,0,0,7); ctx.fill();
    ctx.beginPath(); ctx.arc(0,-r*1.4,r*0.26,Math.PI,0); ctx.fill();
    ctx.fillStyle='#152238'; ctx.beginPath(); ctx.arc(r*0.1,-r*1.2,r*0.08,0,7); ctx.fill();
    ctx.strokeStyle='#2a2f3a'; ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.moveTo(r*0.15,-r*0.7); ctx.lineTo(r*1.6,-r*0.88); ctx.stroke();
    ctx.fillStyle='#8892a0'; ctx.fillRect(r*1.0,-r*1.02,5,5);
    if(u.swing>0){ ctx.fillStyle='#ffe9a8'; ctx.beginPath(); ctx.arc(r*1.62,-r*0.88,4,0,7); ctx.fill(); }
  } else {
    ctx.fillStyle=team==='blue'?'#3f7bf5':'#e64545';
    ctx.beginPath(); ctx.arc(0,-r*0.7,r*0.6,0,7); ctx.fill(); ctx.stroke();
    ctx.font=Math.max(11,r*0.9)+'px sans-serif'; ctx.fillText(u.c.emoji,0,-r*0.6);
  }
}
const FIREARC={kingshot:30,arrow:10,bullet:3,wizfb:18,dragon:14,ice:16,bomb:34,cannon:46};
const PROJ_BASE={arrow:2.3562,bomb:0,bullet:0,cannon:3.1416,dragon:1.5708,fireball:0,ice:1.5708,kingshot:0,wizfb:2.3562,zap:0};
const PROJ16={};
function cv16(fn){ const c=document.createElement('canvas'); c.width=64; c.height=64; fn(c.getContext('2d')); return c; }
function pArrow(g){
  const grd=g.createLinearGradient(-24,0,18,0); grd.addColorStop(0,'#7c5228'); grd.addColorStop(.45,'#c09a58'); grd.addColorStop(1,'#7c5228');
  g.strokeStyle=grd; g.lineWidth=4; g.lineCap='round'; g.beginPath(); g.moveTo(-23,0); g.lineTo(15,0); g.stroke();
  g.fillStyle='#e8eef6'; g.beginPath(); g.moveTo(30,0); g.lineTo(13,-6.5); g.lineTo(17,0); g.lineTo(13,6.5); g.closePath(); g.fill();
  g.strokeStyle='#8f9cab'; g.lineWidth=1.2; g.stroke();
  g.fillStyle='rgba(232,238,246,.95)';
  g.beginPath(); g.moveTo(-23,0); g.lineTo(-31,-8); g.lineTo(-18,-2.5); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-23,0); g.lineTo(-31,8); g.lineTo(-18,2.5); g.closePath(); g.fill();
  g.strokeStyle='rgba(120,90,40,.8)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(-19,-2.5); g.lineTo(-19,2.5); g.stroke();
}
function pBolt(g,core,glow){
  const grd=g.createLinearGradient(-26,0,14,0); grd.addColorStop(0,'rgba(255,120,30,0)'); grd.addColorStop(.55,glow); grd.addColorStop(1,core);
  g.fillStyle=grd; g.beginPath(); g.moveTo(-27,0); g.quadraticCurveTo(-6,-8,13,0); g.quadraticCurveTo(-6,8,-27,0); g.fill();
  const rg=g.createRadialGradient(12,-2,1,12,0,11); rg.addColorStop(0,'#fff8dc'); rg.addColorStop(.55,core); rg.addColorStop(1,glow);
  g.fillStyle=rg; g.beginPath(); g.arc(12,0,10,0,7); g.fill();
}
function pIce(g){
  g.fillStyle='rgba(156,220,255,.9)'; g.beginPath(); g.moveTo(30,0); g.lineTo(6,-7); g.lineTo(-24,-3); g.lineTo(-28,0); g.lineTo(-24,3); g.lineTo(6,7); g.closePath(); g.fill();
  g.fillStyle='rgba(240,252,255,.95)'; g.beginPath(); g.moveTo(30,0); g.lineTo(2,-2.5); g.lineTo(-20,-1); g.lineTo(-20,1); g.lineTo(2,2.5); g.closePath(); g.fill();
  g.strokeStyle='rgba(110,180,230,.9)'; g.lineWidth=1.2;
  g.beginPath(); g.moveTo(30,0); g.lineTo(6,-7); g.lineTo(-24,-3); g.stroke();
  g.beginPath(); g.moveTo(30,0); g.lineTo(6,7); g.lineTo(-24,3); g.stroke();
}
function pBall(g,base,hi){
  const rg=g.createRadialGradient(4,-5,2,0,0,15); rg.addColorStop(0,hi); rg.addColorStop(1,base);
  g.fillStyle=rg; g.beginPath(); g.arc(0,0,14,0,7); g.fill();
  g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=1.5; g.stroke();
}
function pBomb(g){ pBall(g,'#23262e','#8a93a6'); g.strokeStyle='#6b4a26'; g.lineWidth=3; g.beginPath(); g.moveTo(2,-13); g.quadraticCurveTo(8,-22,14,-20); g.stroke(); g.fillStyle='#ffb84d'; g.beginPath(); g.arc(14,-20,2.6,0,7); g.fill(); }
function pBullet(g){ pBall(g,'#c9a24a','#ffe9a8'); g.fillStyle='#8f9cab'; g.beginPath(); g.moveTo(29,0); g.lineTo(10,-5); g.lineTo(10,5); g.closePath(); g.fill(); }
function bake16(){
  if(window.__p16) return;
  let pend=0;
  for(const k in PSPR){ if(PROJ16[k]) continue; const im=PSPR[k];
    if(!im||!im.complete||!im.naturalWidth||im.__valid===false){ pend++; continue; }
    const arr=[];
    for(let i=0;i<16;i++){ const c=document.createElement('canvas'); c.width=64; c.height=64; const g2=c.getContext('2d');
      g2.translate(32,32); g2.rotate(i*Math.PI/8-(PROJ_BASE[k]||0)); g2.drawImage(im,-32,-32,64,64); arr.push(c); }
    PROJ16[k]=arr; }
  if(!pend) window.__p16=true;
}
function visAngle(p,px,py2){ let va; if(p._lx!=null&&(px!==p._lx||py2!==p._ly)) va=Math.atan2(py2-p._ly,px-p._lx); else va=Math.atan2(p.ty-p.y,p.tx-p.x); p._lx=px; p._ly=py2; return va; }
function drawProj(p){
  const px=p.x*TILE, py=p.y*TILE;
  if(p.kind==='plasmabolt'){ const _pl=Math.sin(Math.min(1,Math.max(0,p.t))*Math.PI)*12, _py3=py-_pl;   /* v380: 플라즈마탄 — 발광 코어+바이올렛 트레일 */
    const _pa=Math.atan2(p.y1-p.y0,p.x1-p.x0), _tsx=px-Math.cos(_pa)*26, _tsy=_py3-Math.sin(_pa)*26;
    const _tg=ctx.createLinearGradient(_tsx,_tsy,px,_py3); _tg.addColorStop(0,'rgba(207,157,255,0)'); _tg.addColorStop(1,'rgba(230,210,255,.95)');
    ctx.strokeStyle=_tg; ctx.lineWidth=3.2; ctx.beginPath(); ctx.moveTo(_tsx,_tsy); ctx.lineTo(px,_py3); ctx.stroke();
    const _pg=ctx.createRadialGradient(px,_py3,1,px,_py3,22); _pg.addColorStop(0,'rgba(230,210,255,.85)'); _pg.addColorStop(0.5,'rgba(175,120,255,.45)'); _pg.addColorStop(1,'rgba(175,120,255,0)');
    ctx.fillStyle=_pg; ctx.beginPath(); ctx.arc(px,_py3,22,0,7); ctx.fill();
    ctx.fillStyle='#f4ecff'; ctx.beginPath(); ctx.arc(px,_py3,4.6,0,7); ctx.fill();
    return; }
  if(p.kind==='fireball'||p.kind==='meteorbit'){
    const lift=Math.sin(Math.min(1,Math.max(0,p.t))*Math.PI)*(p.kind==='meteorbit'?10:14), sz=p.kind==='meteorbit'?36:54, _gr2=p.kind==='meteorbit'?22:36;   /* v380: 파편 유성 — 소형 계열 */
    const gl=ctx.createRadialGradient(px,py-lift,2,px,py-lift,_gr2);
    gl.addColorStop(0,'rgba(255,140,40,.5)'); gl.addColorStop(1,'rgba(255,140,40,0)');
    ctx.fillStyle=gl; ctx.beginPath(); ctx.arc(px,py-lift,_gr2,0,7); ctx.fill();
    const fim=(typeof PSPR!=='undefined')?PSPR.fireball:null;
    if(fim&&fim.complete){ ctx.save();
      bake16(); const ff=PROJ16.fireball; const va2=visAngle(p,px,py-lift);
      if(ff){ const fi2=((Math.round(va2/(Math.PI/8))%16)+16)%16; ctx.drawImage(ff[fi2],px-sz/2,py-lift-sz/2,sz,sz); }
      else{ ctx.translate(px,py-lift); ctx.rotate(va2); ctx.drawImage(fim,-sz/2,-sz/2,sz,sz); }
      ctx.restore(); }
    else{ ctx.fillStyle='#ff7b1c'; ctx.beginPath(); ctx.arc(px,py-lift,9,0,7); ctx.fill();
      ctx.fillStyle='#ffd75e'; ctx.beginPath(); ctx.arc(px,py-lift,4.5,0,7); ctx.fill(); }
    return;
  }
  const a=Math.atan2(p.ty-p.y,p.tx-p.x);
  const tc=p.team==='blue'?'96,158,255':'255,110,110';
  const LIFT=(p.arc&&p.dur)?Math.sin(Math.min(1,p.t/p.dur)*Math.PI)*(FIREARC[p.kind]||16):0;
  const py2=py-LIFT;
  const SZ={kingshot:40,arrow:46,bullet:30,bomb:40,wizfb:46,dragon:44,ice:38,cannon:34}[p.kind]||44;

  const va=visAngle(p,px,py2);

  bake16();
  const fr=PROJ16[p.kind];
  if(fr){ const fi=((Math.round(va/(Math.PI/8))%16)+16)%16; ctx.drawImage(fr[fi],px-SZ/2,py2-SZ/2,SZ,SZ); }
  else if(p.kind==='bullet'){ var __ba=Math.atan2(p.ty-p.y,p.tx-p.x), __sx=px-Math.cos(__ba)*15, __sy=py2-Math.sin(__ba)*15;   /* v321: 머스키타이어 추적 탄환 — 꼬리 스트릭+발광탄두 */
    var __gr=ctx.createLinearGradient(__sx,__sy,px,py2); __gr.addColorStop(0,'rgba(255,233,168,0)'); __gr.addColorStop(1,'rgba(255,233,168,.95)');
    ctx.strokeStyle=__gr; ctx.lineWidth=2.6; ctx.beginPath(); ctx.moveTo(__sx,__sy); ctx.lineTo(px,py2); ctx.stroke();
    ctx.fillStyle='#fff6d8'; ctx.beginPath(); ctx.arc(px,py2,3.4,0,7); ctx.fill(); }
  else if(p.kind==='bolt'){ var __b2=Math.atan2(p.ty-p.y,p.tx-p.x); ctx.save(); ctx.translate(px,py2); ctx.rotate(__b2);   /* v332: 석궁병 볼트 — 가시성 강화(발광 촉·밝은 강철 몸통·확대) */
    ctx.shadowColor='rgba(214,232,255,.95)'; ctx.shadowBlur=6;
    ctx.strokeStyle='#e8f0fa'; ctx.lineWidth=3.2; ctx.beginPath(); ctx.moveTo(-11,0); ctx.lineTo(6,0); ctx.stroke();
    ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.moveTo(10,0); ctx.lineTo(2,-3.2); ctx.lineTo(2,3.2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#9fb4d4'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-11,-3); ctx.lineTo(-6,0); ctx.lineTo(-11,3); ctx.stroke();
    ctx.shadowBlur=0; ctx.restore(); }
  else { ctx.strokeStyle='#f4e9c8'; ctx.lineWidth=2.5; ctx.beginPath();
    ctx.moveTo(px-Math.cos(va)*8,py2-Math.sin(va)*8); ctx.lineTo(px+Math.cos(va)*5,py2+Math.sin(va)*5); ctx.stroke(); }
}
const ZK=new Set(['snowzone','crater','venomzone','burnzone','plasmazone','stormzone','healzone']);   /* v404: 지면 지속 존 종류 — 렌더 순서 분리용 */
const FXBEAM={img:null,ok:false}; try{ const __bi=new Image(); __bi.onload=function(){FXBEAM.ok=true;}; __bi.src='assets/ra_fx_plasma_beam.webp'; FXBEAM.img=__bi; }catch(e){}   /* v406: 플라즈마 발사 빔 생성 스프라이트(실패 시 캔버스 폴백) */
function drawFx(f){
  const k=f.t/f.dur, px=f.x*TILE, py=f.y*TILE;
  ctx.globalAlpha=Math.max(0,1-k);
  if(f.kind==='beam'){   /* v406: 플라즈마 타워 발사 빔 — 생성 스프라이트 신축(폴백 그라디언트 내장) */
    const bx0=f.x0*TILE, by0=f.y0*TILE, bl=Math.hypot(px-bx0,py-by0), ba=Math.atan2(py-by0,px-bx0);
    const bp=Math.min(1,f.t/(f.T||0.2)), bw=TILE*0.55, fd=Math.max(0,Math.min(1,f.t*8))*Math.max(0,Math.min(1,(f.dur-f.t)*4));
    ctx.save(); ctx.translate(bx0,by0); ctx.rotate(ba); ctx.globalAlpha=fd;
    if(FXBEAM.ok&&FXBEAM.img&&FXBEAM.img.naturalWidth){ ctx.shadowColor='#b47cff'; ctx.shadowBlur=18; ctx.drawImage(FXBEAM.img,0,-bw/2,Math.max(1,bl*bp),bw); }
    else { const bg=ctx.createLinearGradient(0,0,Math.max(1,bl*bp),0); bg.addColorStop(0,'rgba(207,157,255,0)'); bg.addColorStop(0.55,'rgba(207,157,255,.9)'); bg.addColorStop(1,'rgba(255,255,255,.95)'); ctx.strokeStyle=bg; ctx.lineWidth=bw*0.4; ctx.lineCap='round'; ctx.shadowColor='#cf9dff'; ctx.shadowBlur=22; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(bl*bp,0); ctx.stroke(); }
    ctx.restore(); return; }

  if(f.kind==='hit'){ var __hb=window.__FXIMG&&window.__FXIMG.hitburst; if(__hb&&__hb.complete&&__hb.naturalWidth>0&&__hb.__valid!==false){ var _hx=f.x*TILE,_hy=f.y*TILE,_hw=TILE*1.25; ctx.save(); ctx.globalAlpha=0.92; ctx.drawImage(__hb,_hx-_hw/2,_hy-_hw*0.6,_hw,_hw); ctx.restore(); }   /* v329: 타격 버스트 스프라이트(타워 화살 포함) */
   ctx.fillStyle='#fff';
    for(let i=0;i<4;i++){ const a=i*1.57+0.6;
      ctx.fillRect(px+Math.cos(a)*6*(1+k*2)-1.5,py+Math.sin(a)*6*(1+k*2)-1.5,3,3); } }
    else if(f.kind==='slash'){ var __sl=window.__FXIMG&&window.__FXIMG.slash; if(__sl&&__sl.complete&&__sl.naturalWidth>0&&__sl.__valid!==false){ ctx.save(); ctx.translate(f.x*TILE,f.y*TILE); ctx.rotate(f.a||0); var _sw2=TILE*1.5; ctx.globalAlpha=0.9; ctx.drawImage(__sl,-_sw2/2,-_sw2/2,_sw2,_sw2); ctx.restore(); }   /* v329: 근접 베기 스프라이트(보스 포함) */
    ctx.strokeStyle=f.col; ctx.lineWidth=3.5; ctx.beginPath();
    ctx.arc(px,py,TILE*0.42,(f.a||0)-0.9+(1-k)*0.4,(f.a||0)+0.9+(1-k)*0.4); ctx.stroke();
  }
  else if(f.kind==='muzzle'){ ctx.fillStyle='#ffe9a8'; ctx.beginPath(); ctx.arc(px,py-10,5+k*9,0,7); ctx.fill(); ctx.fillStyle='#ff9d3c'; ctx.beginPath(); ctx.arc(px,py-10,3+k*5,0,7); ctx.fill(); }
  else if(f.kind==='stmuz'){ const r1=6+k*18, r0=r1*0.42; ctx.save(); ctx.translate(px,py); ctx.rotate((f.rot||0)+(1-k)*0.9); ctx.fillStyle='rgba(255,233,168,.95)'; ctx.beginPath(); for(let si=0;si<10;si++){ const rr=(si%2)?r0:r1, an=si*Math.PI/5; ctx.lineTo(Math.cos(an)*rr,Math.sin(an)*rr); } ctx.closePath(); ctx.fill(); ctx.fillStyle='#ff9d3c'; ctx.beginPath(); ctx.arc(0,0,Math.max(2,r0*0.8),0,7); ctx.fill(); ctx.restore(); }
  else if(f.kind==='bolt'){ const qx=f.tx*TILE,qy=f.ty*TILE; ctx.strokeStyle='#fff59d'; ctx.lineWidth=3; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(px,py);
    for(let bi2=1;bi2<=3;bi2++){ const tt=bi2/3; ctx.lineTo(px+(qx-px)*tt+(bi2<3?(Math.random()-0.5)*16:0), py+(qy-py)*tt+(bi2<3?(Math.random()-0.5)*16:0)); }
    ctx.stroke(); ctx.lineWidth=1.4; ctx.strokeStyle='#fffde7'; ctx.stroke(); }
  else if(f.kind==='poof'){ ctx.fillStyle='#cfd6e0'; ctx.beginPath(); ctx.arc(px,py,4+k*14,0,7); ctx.fill(); }
  else if(f.kind==='die'){ const im2=DIESPR[f.key]?raTint(DIESPR[f.key],f.team,f.key):null;
    if(im2&&im2.complete){ ctx.save(); ctx.translate(px,py); ctx.rotate((f.team==='blue'?-1:1)*k*0.9);
      const dsz=TILE*3.2*(1-k*0.15); ctx.globalAlpha=Math.max(0,1-k);
      ctx.globalAlpha=Math.max(0,1-(f.t/f.dur)*0.75);ctx.drawImage(im2,-dsz/2,-dsz*0.8,dsz,dsz); ctx.restore(); } }
  else if(f.kind==='star'){ const p=f.t/f.dur, r1=4+k*9, r0=r1*0.45; ctx.save(); ctx.translate(px,py); ctx.rotate(p*1.1); ctx.globalAlpha=1-p; ctx.fillStyle=f.col; ctx.beginPath(); for(let i=0;i<10;i++){ const rr=(i%2)?r0:r1, an=i*Math.PI/5; ctx.lineTo(Math.cos(an)*rr,Math.sin(an)*rr); } ctx.closePath(); ctx.fill(); ctx.restore(); }   /* v195: 픽셀 좌표·소형 수복 */
  else if(f.kind==='ring'){ ctx.strokeStyle=f.col; ctx.lineWidth=3; ctx.beginPath();
    ctx.ellipse(px,py,8+k*26,(8+k*26)*0.5,0,0,7); ctx.stroke(); }
  else if(f.kind==='flamegrow'){ var __p2=f.t/f.dur, __r=TILE*(0.18+__p2*0.62), __fl=0.75+Math.random()*0.25;   /* v322: 커지는 화염 — 3층 확산+플리커 */
    ctx.globalAlpha=Math.max(0,(1-__p2)*0.9);
    ctx.fillStyle='rgba(255,110,40,'+(0.75*__fl).toFixed(3)+')'; ctx.beginPath(); ctx.ellipse(px,py-__r*0.15,__r,__r*0.72,0,0,7); ctx.fill();
    ctx.fillStyle='rgba(255,170,60,'+(0.8*__fl).toFixed(3)+')'; ctx.beginPath(); ctx.ellipse(px,py-__r*0.1,__r*0.66,__r*0.5,0,0,7); ctx.fill();
    ctx.fillStyle='rgba(255,235,150,'+(0.9*__fl).toFixed(3)+')'; ctx.beginPath(); ctx.ellipse(px,py,__r*0.36,__r*0.28,0,0,7); ctx.fill();
    ctx.globalAlpha=Math.max(0,1-k); }
  else if(f.kind==='snowzone'){   /* v327: 눈보라 지역 — 게임 화풍(서리 그라디언트+반짝이 눈송이+차가운 림) */
    const _px=f.x*TILE, _py=f.y*TILE, _rr=f.r*TILE, _a0=Math.min(1,f.t*2)*Math.min(1,(f.dur-f.t)*2);
    ctx.save();
    var __fim=(window.__FXIMG&&window.__FXIMG.frost&&window.__FXIMG.frost.complete&&window.__FXIMG.frost.naturalWidth>0&&window.__FXIMG.frost.__valid!==false)?window.__FXIMG.frost:null;
    if(__fim){ ctx.globalAlpha=0.95*_a0; ctx.drawImage(__fim,_px-_rr*1.02,_py-_rr*0.55,_rr*2.04,_rr*1.1); }   /* v328: 서리 스프라이트 */
    const _gr=ctx.createRadialGradient(_px,_py,_rr*0.1,_px,_py,_rr);
    _gr.addColorStop(0,'rgba(228,243,255,'+((__fim?0.16:0.44)*_a0)+')');
    _gr.addColorStop(0.65,'rgba(206,231,252,'+(0.27*_a0)+')');
    _gr.addColorStop(1,'rgba(206,231,252,0)');
    ctx.fillStyle=_gr; ctx.beginPath(); ctx.ellipse(_px,_py,_rr,_rr*0.52,0,0,7); ctx.fill();
    ctx.globalAlpha=0.5*_a0; ctx.fillStyle='#ffffff';   /* 서리 반점 */
    for(let i=0;i<5;i++){ const _fx2=_px+Math.sin(i*2.4+f.x*7)*_rr*0.55, _fy2=_py+Math.cos(i*1.9+f.y*5)*_rr*0.22;
      ctx.beginPath(); ctx.ellipse(_fx2,_fy2,_rr*0.15,_rr*0.06,0,0,7); ctx.fill(); }
    ctx.shadowColor='rgba(214,238,255,.95)'; ctx.shadowBlur=5; ctx.fillStyle='#ffffff';   /* v380: 랜덤 낙설 — 원 균일분포(√r)·개별 낙속/드리프트/크기(시드 결정형, 무플리커) */
    for(let i=0;i<20;i++){ const _s1=Math.sin(i*127.1+f.x*13.7+f.y*7.3)*43758.5453, _r1=_s1-Math.floor(_s1);
      const _s2=Math.sin(i*311.7+f.y*5.1+1.7)*12543.21, _r2=_s2-Math.floor(_s2);
      const _ang=_r1*6.2832, _rd=Math.sqrt(_r2)*0.92;
      const _bx=_px+Math.cos(_ang)*_rd*_rr, _by=_py+Math.sin(_ang)*_rd*_rr*0.5;
      const _sy=((f.t*(0.5+_r1*0.55)+_r2*9)%1);
      const _cx=_bx+Math.sin(f.t*(1.1+_r1*1.4)+i)*_rr*0.05, _cy=_by-_rr*0.52+_sy*_rr*1.05;
      const _tw=0.55+0.45*Math.sin(now*6+i*2.3);
      ctx.globalAlpha=(0.45+0.55*_tw)*_a0;
      ctx.beginPath(); ctx.arc(_cx,_cy,1.5+_r2*2.3,0,7); ctx.fill(); }
    for(let i=0;i<6;i++){ const _s3=Math.sin(i*91.3+f.x*3.3+0.9)*999.77, _g3=_s3-Math.floor(_s3);   /* v380: 지면 반짝임 글린트 */
      const _tw2=0.5+0.5*Math.sin(now*5+i*2.9+_g3*6);
      ctx.globalAlpha=(0.25+0.55*_tw2)*_a0;
      ctx.beginPath(); ctx.arc(_px+(Math.sin(i*2.7+f.x*11)*0.8)*_rr, _py+(Math.cos(i*1.9+f.y*7)*0.3)*_rr, 1.2+_g3*1.6, 0, 7); ctx.fill(); }
    ctx.shadowBlur=0;
    ctx.globalAlpha=0.4*_a0; ctx.strokeStyle='#eaf6ff'; ctx.lineWidth=1.5;   /* 차가운 림 */
    ctx.beginPath(); ctx.ellipse(_px,_py,_rr,_rr*0.52,0,0,7); ctx.stroke();
    ctx.restore();
  }
  else if(f.kind==='stormzone'){   /* v408: 번개 폭풍 존 — 발광 원판+낙뢰 지그재그 오버레이(페이드 인아웃·v327 화풍 표준) */
    const _sx=f.x*TILE, _sy=f.y*TILE, _sr=f.r*TILE, _sa0=Math.min(1,f.t*2.5)*Math.min(1,(f.dur-f.t)*2);
    ctx.save();
    const _sg=ctx.createRadialGradient(_sx,_sy,_sr*0.05,_sx,_sy,_sr);
    _sg.addColorStop(0,'rgba(70,50,110,0.55)'); _sg.addColorStop(0.65,'rgba(45,32,80,0.42)'); _sg.addColorStop(1,'rgba(80,60,140,0)');
    ctx.globalAlpha=_sa0; ctx.fillStyle=_sg; ctx.beginPath(); ctx.arc(_sx,_sy,_sr,0,7); ctx.fill();
    ctx.shadowColor='#ffe95e'; ctx.shadowBlur=14;
    for(let i=0;i<3;i++){   /* 낙뢰 지그재그 — 위상 오프셋 페이즈 */
      const _ph=now*1.9+i*2.09, _lx=_sx+Math.cos(_ph)*_sr*0.5, _ly=_sy+Math.sin(_ph)*_sr*0.28;
      ctx.globalAlpha=_sa0*(0.55+0.45*Math.sin(now*7+i*2.6));
      ctx.strokeStyle='#ffe95e'; ctx.lineWidth=2; ctx.beginPath();
      let _jx=_lx, _jy=_ly-_sr*0.85; ctx.moveTo(_jx,_jy);
      for(let s2=1;s2<=4;s2++){ _jx=_lx+Math.sin(now*9+i*3+s2*2.2)*7; _jy=_ly-_sr*0.85+_sr*0.85*(s2/4); ctx.lineTo(_jx,_jy); }
      ctx.stroke(); }
    ctx.shadowBlur=0; ctx.restore(); }
  else if(f.kind==='healzone'){   /* v409: 잔류 회복 존 — 연녹색 발광 원판+상승 글린트(v327 화풍 표준) */
    const _hx=f.x*TILE, _hy=f.y*TILE, _hr=f.r*TILE, _ha0=Math.min(1,f.t*2.5)*Math.min(1,(f.dur-f.t)*2);
    ctx.save();
    const _hg=ctx.createRadialGradient(_hx,_hy,_hr*0.05,_hx,_hy,_hr);
    _hg.addColorStop(0,'rgba(80,160,110,0.5)'); _hg.addColorStop(0.65,'rgba(60,130,90,0.38)'); _hg.addColorStop(1,'rgba(100,200,140,0)');
    ctx.globalAlpha=_ha0; ctx.fillStyle=_hg; ctx.beginPath(); ctx.arc(_hx,_hy,_hr,0,7); ctx.fill();
    ctx.shadowColor='#8fe6a8'; ctx.shadowBlur=12;
    for(let i=0;i<5;i++){ const _gs=Math.sin(i*77.7+f.x*5.1)*999.9, _gq=_gs-Math.floor(_gs);
      const _gx=_hx+(_gq-0.5)*_hr*1.5, _gy=_hy+_hr*0.4-((now*0.35+_gq)%1)*_hr*0.9;
      ctx.globalAlpha=_ha0*(0.3+0.5*Math.sin(now*5+i*2.2)); ctx.fillStyle='#bdf0cf';
      ctx.beginPath(); ctx.arc(_gx,_gy,1.4+((now+i*0.7)%1)*1.8,0,7); ctx.fill(); }
    ctx.shadowBlur=0; ctx.restore(); }
  else if(f.kind==='plasmazone'){   /* v380: 플라즈마 잔류 존 — 전기 아크+상승 스파크(시각 전용·페이드 인아웃) */
    const _px=f.x*TILE, _py=f.y*TILE, _rr=f.r*TILE, _a0=Math.min(1,f.t*2.5)*Math.min(1,(f.dur-f.t)*2);
    ctx.save();
    const _pg=ctx.createRadialGradient(_px,_py,_rr*0.05,_px,_py,_rr);
    _pg.addColorStop(0,'rgba(120,80,200,'+(0.30*_a0)+')'); _pg.addColorStop(0.6,'rgba(160,110,255,'+(0.20*_a0)+')'); _pg.addColorStop(1,'rgba(160,110,255,0)');
    ctx.fillStyle=_pg; ctx.beginPath(); ctx.ellipse(_px,_py,_rr,_rr*0.52,0,0,7); ctx.fill();
    ctx.strokeStyle='rgba(225,205,255,'+(0.85*_a0)+')'; ctx.lineWidth=1.8; ctx.shadowColor='rgba(190,150,255,.9)'; ctx.shadowBlur=6; ctx.globalAlpha=_a0;   /* 전기 아크 2선 — 0.12초마다 재생성(위상 시드) */
    for(let i=0;i<2;i++){ const _seed=Math.floor(f.t*8)*3.7+i*11.3;
      ctx.beginPath(); let _ax=_px+(Math.sin(_seed)*0.8)*_rr, _ay=_py+(Math.cos(_seed*1.7)*0.35)*_rr; ctx.moveTo(_ax,_ay);
      for(let s2=1;s2<=4;s2++){ const _ss=_seed+s2*2.3; _ax=_px+(Math.sin(_ss)*0.85)*_rr; _ay=_py+(Math.cos(_ss*1.3)*0.42)*_rr; ctx.lineTo(_ax,_ay); }
      ctx.stroke(); }
    ctx.shadowBlur=0;
    for(let i=0;i<8;i++){ const _sd=Math.sin(i*53.7+f.x*3.1)*777.7, _g=_sd-Math.floor(_sd); const _gp=((f.t*(0.7+_g*0.8)+_g)%1);   /* 상승 스파크 */
      ctx.globalAlpha=(1-_gp)*0.8*_a0; ctx.fillStyle='#e6d2ff';
      ctx.beginPath(); ctx.arc(_px+Math.sin(i*4.1+_g*9)*_rr*0.6, _py-_gp*_rr*0.6, 1.7, 0, 7); ctx.fill(); }
    ctx.globalAlpha=0.5*_a0; ctx.strokeStyle='#d9c2ff'; ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.ellipse(_px,_py,_rr,_rr*0.52,0,0,7); ctx.stroke();
    ctx.restore();
  }
  else if(f.kind==='crater'){   /* v327: 화염 분화구 — 게임 화풍(깊이 그라디언트+융기 림+발광 균열+상승 잔불·연기) */
    const _px=f.x*TILE, _py=f.y*TILE, _rr=f.r*TILE, _a0=Math.min(1,f.t*3)*Math.min(1,(f.dur-f.t)*1.2), _pu=0.6+0.4*Math.abs(Math.sin(now*5+f.y*2));
    ctx.save();
    var __cim=(window.__FXIMG&&window.__FXIMG.crater&&window.__FXIMG.crater.complete&&window.__FXIMG.crater.naturalWidth>0&&window.__FXIMG.crater.__valid!==false)?window.__FXIMG.crater:null;
    if(__cim){ ctx.globalAlpha=0.96*_a0; ctx.drawImage(__cim,_px-_rr*1.0,_py-_rr*0.56,_rr*2.0,_rr*1.12); }   /* v328: 분화구 스프라이트 */
    const _gg=ctx.createRadialGradient(_px,_py,1,_px,_py,_rr*0.85);   /* 그을린 움푹함 */
    _gg.addColorStop(0,'rgba(22,11,8,'+((__cim?0.10:0.92)*_a0)+')');
    _gg.addColorStop(0.6,'rgba(48,26,18,'+(0.75*_a0)+')');
    _gg.addColorStop(1,'rgba(70,40,26,0)');
    ctx.fillStyle=_gg; ctx.beginPath(); ctx.ellipse(_px,_py,_rr*0.85,_rr*0.46,0,0,7); ctx.fill();
    if(!__cim){ ctx.globalAlpha=0.8*_a0; ctx.strokeStyle='#6b4527'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.ellipse(_px,_py,_rr*0.85,_rr*0.46,0,Math.PI*1.05,Math.PI*1.95); ctx.stroke(); }   /* v328: 스프라이트 부재 시 폴백 림 */
    for(let i=0;i<7;i++){ const _an=now*0.9+i*0.9, _rd=_rr*(0.2+((i*0.19)%0.4));   /* 잔불 펄스 */
      ctx.globalAlpha=(0.4+0.35*Math.abs(Math.sin(now*7+i*2)))*_a0; ctx.fillStyle=i%2?'#ffb14d':'#ff8a3c';
      ctx.beginPath(); ctx.arc(_px+Math.cos(_an*1.3)*_rd, _py+Math.sin(_an)*_rd*0.45, 2.6, 0, 7); ctx.fill(); }
    for(let i=0;i<4;i++){ const _rt=((f.t*0.35+i*0.27)%1);   /* 상승 잔불 입자 */
      ctx.globalAlpha=(1-_rt)*0.8*_a0; ctx.fillStyle='#ffd27a';
      ctx.beginPath(); ctx.arc(_px+Math.sin(i*3.1+f.x)*_rr*0.4, _py-_rt*_rr*0.75, 1.8, 0, 7); ctx.fill(); }
    for(let i=0;i<3;i++){ const _st=((f.t*0.16+i*0.37)%1);   /* 연기 */
      ctx.globalAlpha=(1-_st)*0.22*_a0; ctx.fillStyle='#8a8078';
      ctx.beginPath(); ctx.arc(_px+Math.sin(i*2.2)*_rr*0.2, _py-_st*_rr*0.95-_rr*0.1, 4+_st*7, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  else if(f.kind==='shockring'){   /* v329: 전기 충격 링 스프라이트(플라즈마·충격파·자패) */
    var __sk=window.__FXIMG&&window.__FXIMG.shockring;
    var _px=f.x*TILE,_py=f.y*TILE,_sc=TILE*2.4*(0.55+0.5*k);
    if(__sk&&__sk.complete&&__sk.naturalWidth>0&&__sk.__valid!==false){ ctx.save(); ctx.globalAlpha=0.95*(1-k*0.4); ctx.drawImage(__sk,_px-_sc/2,_py-_sc*0.55,_sc,_sc); ctx.restore(); }
  }
  else if(f.kind==='healzone'){   /* v329: 회복 오라 스프라이트(회복의 바람) */
    var __hl=window.__FXIMG&&window.__FXIMG.heal;
    var _px2=f.x*TILE,_py2=f.y*TILE,_sc2=TILE*2.2*(0.85+0.15*Math.sin(now*6));
    if(__hl&&__hl.complete&&__hl.naturalWidth>0&&__hl.__valid!==false){ ctx.save(); ctx.globalAlpha=0.85*(1-k); ctx.drawImage(__hl,_px2-_sc2/2,_py2-_sc2*0.55,_sc2,_sc2); ctx.restore(); }
  }
  else if(f.kind==='venomzone'){   /* v329: 맹독 안개 스프라이트(시전 지역 6초) */
    var __vf=window.__FXIMG&&window.__FXIMG.venomfog;
    var _px3=f.x*TILE,_py3=f.y*TILE,_a0=Math.min(1,f.t*1.5)*Math.min(1,(f.dur-f.t)*1.5);
    if(__vf&&__vf.complete&&__vf.naturalWidth>0&&__vf.__valid!==false){ ctx.save(); ctx.globalAlpha=(0.8+0.12*Math.sin(now*3+f.x))*_a0; var _sc3=TILE*(f.r||2.2)*2; ctx.drawImage(__vf,_px3-_sc3/2,_py3-_sc3*0.55,_sc3,_sc3); ctx.restore(); }
  }
  else if(f.kind==='warnring'){
    const rr=CARDS.fireball.radius*TILE*(0.9+0.1*Math.sin(now*10));
    ctx.globalAlpha=0.55+0.25*Math.sin(now*10);
    ctx.strokeStyle='#ff6b4d'; ctx.lineWidth=3; ctx.setLineDash([8,7]);
    ctx.beginPath(); ctx.ellipse(px,py,rr,rr*0.5,0,0,7); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha=1;
  }
  else if(f.kind==='zapx'){
    for(let bi=0;bi<3;bi++){ const ox=(bi-1)*7;
      ctx.strokeStyle=bi===0?'#fff8c8':'rgba(255,233,94,.8)'; ctx.lineWidth=bi===0?2:1.5;
      ctx.beginPath(); let bx=px+ox, by=py-70;
      ctx.moveTo(bx,by);
      for(let seg=0;seg<5;seg++){ bx+=Math.random()*16-8; by+=14; ctx.lineTo(bx,by); }
      ctx.lineTo(px,py); ctx.stroke(); }
    ctx.globalAlpha=1;
  }
  else if(f.kind==='zap'){
    const zim=PSPR.zap;
    if(zim&&zim.complete){ const zs=88;
      ctx.globalAlpha=Math.max(0,1-k)*(0.8+0.2*Math.sin(now*40));
      ctx.drawImage(zim,px-zs/2,py-zs+12,zs,zs); ctx.globalAlpha=Math.max(0,1-k); }
    else{ ctx.strokeStyle='#ffe95e'; ctx.lineWidth=2.5;
      for(let b=0;b<3;b++){ let lx=px+(b-1)*9, ly=py-64;
        ctx.beginPath(); ctx.moveTo(lx,ly);
        for(let s4=0;s4<4;s4++){ lx+=Math.random()*14-7; ly+=16; ctx.lineTo(lx,ly); }
        ctx.stroke(); } }
    ctx.strokeStyle='rgba(255,233,94,.55)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(px,py,8+k*24,0,7); ctx.stroke();
  }
  else if(f.kind==='pillar'){
    ctx.globalAlpha=(1-k)*0.75;
    const g2=ctx.createLinearGradient(px,py-70,px,py+8);
    g2.addColorStop(0,'rgba(255,255,255,0)'); g2.addColorStop(1,f.col||'#cfe0ff');
    ctx.fillStyle=g2; ctx.fillRect(px-9,py-70,18,78);
    ctx.fillStyle=f.col||'#cfe0ff'; ctx.beginPath(); ctx.ellipse(px,py+2,16*(1-k)+4,7*(1-k)+2,0,0,7); ctx.fill();
  }
  else if(f.kind==='muzzle'){ const mx=px+Math.cos(f.a)*13, my=py+Math.sin(f.a)*13;
      ctx.fillStyle='#ffe9a8'; ctx.beginPath(); ctx.arc(mx,my,4*(1-k)+2,0,7); ctx.fill(); }
  else if(f.kind==='flash'){ ctx.globalAlpha=(1-k)*0.45; ctx.fillStyle='#fff'; ctx.fillRect(-BAND-24,-24,VW+48,VH+48); }
  else if(f.kind==='crownfly'){
    const e=1-Math.pow(1-k,3), cx2=lerp(px,f.tx,e), cy2=lerp(py,f.ty,e)-Math.sin(Math.PI*e)*40;
    ctx.globalAlpha=1; ctx.font='26px sans-serif'; ctx.textAlign='center';
    ctx.fillText('👑',cx2,cy2);
  }
  else if(f.kind==='boom'){ var __bm=window.__FXIMG&&window.__FXIMG.boom; if(__bm&&__bm.complete&&__bm.naturalWidth>0&&__bm.__valid!==false){ var _bw=TILE*1.9*(0.8+0.25*k); ctx.save(); ctx.globalAlpha=0.95*(1-k*0.55); ctx.drawImage(__bm,f.x*TILE-_bw/2,f.y*TILE-_bw*0.6,_bw,_bw); ctx.restore(); }   /* v329: 폭발 스프라이트(성장+페이드) */
    if(k<0.3){ ctx.globalAlpha=(0.3-k)*3.3; ctx.fillStyle='#fff';
      ctx.beginPath(); ctx.arc(px,py,16+k*90,0,7); ctx.fill(); ctx.globalAlpha=Math.max(0,1-k); }
    ctx.fillStyle=k<0.4?'#ffdd55':'#ff7b1c'; ctx.beginPath(); ctx.arc(px,py,10+k*44,0,7); ctx.fill();
    ctx.strokeStyle='#fff'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(px,py,12+k*54,0,7); ctx.stroke(); }
  ctx.globalAlpha=1;
}
function render(){
  if(S.scene!=='battle') return;
  ctx.setTransform(BSCALE,0,0,BSCALE,0,0);   // v117: 프레임 시작마다 절대 기준 변환 고정 — 렌더 도중 예외로 save 잔여분이 스택에 누적돼 확대 배율이 프레임마다 쌓이던 것(칩 1.01x·화면 지속 줌인) 근본 차단
  ctx.save();
  if(S.shake>0){ ctx.translate((Math.random()-0.5)*S.shake*14,(Math.random()-0.5)*S.shake*14); S.shake=Math.max(0,S.shake-0.02); }
  ctx.clearRect(-24,-24,VW+48,VH+48);
  try{ const T0=THEMES[S.theme]; ctx.fillStyle=T0?T0.g1:'#0b1220'; ctx.fillRect(0,0,VW,VH);   /* v393: 베이스 단색 — 배경 절대 노출 금지 */
    const __bg2=(typeof GT_IM!=='undefined')&&GT_IM[S.theme]; if(__bg2&&__bg2.complete&&__bg2.naturalWidth) ctx.drawImage(__bg2,0,0,VW,VH);   /* v396: 텍스처 연장 커버 복원 — bgc 결함 시에도 텍스처가 그 자리를 채움 */
  }catch(__e){}
  { const cam=S.cam||{x:W/2,y:H/2,z:1};
    ctx.translate(VW/2,VH/2); ctx.scale(cam.z,cam.z); ctx.translate(-cam.x,-cam.y); }
  ctx.drawImage(bgc,-BAND,0,VW,VH); try{for(const f of fx) if(ZK.has(f.kind)) drawFx(f);}catch(__e){} tilehlDraw(ctx);   /* v404: 지면 존(눈보라·분화구·맹독 등)은 유닛·타워·보스 아래에서 렌더 — 가림 제거 */   /* v399: 합성 dest x=-BAND — bgc 내부 +BAND 쉬프트 상쇄(지면+2BAND 우편위 해소), 화면 0..BAND 언더레이어 노출(좌측 밝은 올리브 띠) 제거 */   /* v149 */
  const T=THEMES[S.theme];
  ctx.strokeStyle=T.spark; ctx.lineWidth=S.theme==='lava'?3:2;
  if(S.theme==='lava'){ ctx.save(); ctx.shadowColor='#ff8a2a'; ctx.shadowBlur=14; }
  for(let i=0;i<5;i++){
    const yy=(RIVER_Y0+0.35+i*0.4)*TILE, off=(now*36+i*77)%(VW+80)-40;
    ctx.beginPath();
    ctx.moveTo(off-16,yy+Math.sin(now*2.4+i)*1.6);
    ctx.quadraticCurveTo(off-5,yy-3+Math.sin(now*2.4+i)*1.6, off+6,yy+Math.sin(now*2.4+i+1)*1.6);
    ctx.stroke();
  }
  if(S.theme==='lava') ctx.restore();
  { const im=DSPR[S.theme], DEC=DECO[S.theme];
    if(im&&im.complete&&DEC) for(const d of DEC){
      const sz=2.1*TILE*d.s;
      ctx.save(); ctx.translate(d.x*TILE,d.y*TILE); ctx.rotate(d.rot); if(d.f) ctx.scale(-1,1);
      ctx.fillStyle='rgba(0,0,0,.5)'; ctx.beginPath(); ctx.ellipse(0,sz*0.46,sz*0.60,sz*0.15,0,0,7); ctx.fill();
      if(S.theme==='lava'){ const pul=0.5+0.5*Math.sin(now*2.2+d.x*3);
        const gl=ctx.createRadialGradient(0,0,sz*0.15,0,0,sz*0.6);
        gl.addColorStop(0,'rgba(255,122,26,'+(0.30+0.18*pul).toFixed(3)+')'); gl.addColorStop(1,'rgba(255,122,26,0)');
        ctx.fillStyle=gl; ctx.beginPath(); ctx.arc(0,0,sz*0.6,0,7); ctx.fill(); }
      ctx.drawImage(im,-sz/2,-sz/2,sz,sz); ctx.restore(); } }
  if(S.theme==='classic'){ for(const d of DECOC){ const gim=GSPR[d.k];
    if(!gim||!gim.complete||!gim.naturalWidth) continue;
    const gsz=2.1*TILE*d.s;
    ctx.save(); ctx.translate(d.x*TILE,d.y*TILE); if(d.f) ctx.scale(-1,1); if(d.rot) ctx.rotate(d.rot);
    ctx.fillStyle='rgba(0,0,0,.26)'; ctx.beginPath(); ctx.ellipse(2,gsz*0.42,gsz*0.40,gsz*0.12,0,0,7); ctx.fill();
    ctx.drawImage(gim,-gsz/2,-gsz/2,gsz,gsz); ctx.restore(); } }
  if(P.sel!=null&&!S.over){
    try{ ctx.save(); ctx.globalAlpha=0.09+0.05*Math.sin((S._now||0)*5); ctx.fillStyle='#ffd75e'; ctx.fillRect(0,BLUE_DEPLOY_MIN*TILE,W,(ROWS-BLUE_DEPLOY_MIN)*TILE); ctx.restore(); }catch(e){ }   /* v192 P13: 배치 구역 펄스 */
    const c=CARDS[P.hand[P.sel]];
    ctx.fillStyle=c.kind==='spell'?'rgba(199,125,255,.15)':'rgba(63,123,245,.17)';
    if(c.kind==='spell') ctx.fillRect(-BAND,-VBAND,VW,VH);
    else ctx.fillRect(0,BLUE_DEPLOY_MIN*TILE,W,H-BLUE_DEPLOY_MIN*TILE);
    ctx.strokeStyle='rgba(255,255,255,.5)'; ctx.setLineDash([10,7]); ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(-BAND,BLUE_DEPLOY_MIN*TILE); ctx.lineTo(VW-BAND,BLUE_DEPLOY_MIN*TILE); ctx.stroke(); ctx.setLineDash([]);
  }
  try{for(const t of towers) if(t.dead) drawRubble(t);}catch(__e){window.__skip=(window.__skip||0)+1;console.warn("draw-skip",__e.message);}
  try{for(const t of towers) if(!t.dead) drawTower(t);}catch(__e){window.__skip=(window.__skip||0)+1;console.warn("draw-skip",__e.message);}
  try{for(const u of [...units].sort((a,b)=>a.y-b.y)) drawUnit(u);}catch(__e){window.__skip=(window.__skip||0)+1;console.warn("draw-skip",__e.message);}
  try{for(const p of projs) drawProj(p);}catch(__e){window.__skip=(window.__skip||0)+1;console.warn("draw-skip",__e.message);}
  for(const f of fx) if(!ZK.has(f.kind)) drawFx(f);   /* v404: 지면 존은 아래 패스로 이동(순수 렌더 변경 — 틱 데미지 로직 무변경) */
  drawParts();
  drawAmbient();
  /* v883: 황금 교전 링(노란 공격 링) 렌더 제거 — 사용자 요청, clash 추적 로직은 유지 */
  if(S.boss) syncBossHud();
  for(const f of floats){
    const k=1-f.t/0.7;
    ctx.globalAlpha=Math.min(1,f.t*2);
    ctx.font=(f.big?'900 22px':'900 15px')+' Jua, sans-serif';  ctx.textAlign='center';
    ctx.strokeStyle='rgba(0,0,0,.8)'; ctx.lineWidth=3;
    ctx.strokeText(f.txt,f.x*TILE,f.y*TILE-k*18);
    ctx.fillStyle=f.col; ctx.fillText(f.txt,(f.dx||0)+f.x*TILE,(f.dy||0)+f.y*TILE-k*18);
    ctx.globalAlpha=1;
  }
  ctx.restore();
  drawVignette();

  try{ drawFrame(); }catch(e){}   // v123: 프레임 드로우 — 최상위 레이어(스크린 공간)
}

/* ---------- 입력 ---------- */
function evtPos(e){
  const r=canvas.getBoundingClientRect();
  let px=(e.clientX-r.left)*VW/Math.max(1,r.width), py=(e.clientY-r.top)*VH/Math.max(1,r.height);
  const cam=S.cam||{x:W/2,y:H/2,z:1};
  px=(px-VW/2)/cam.z+cam.x; py=(py-VH/2)/cam.z+cam.y;   // 컴뱃 캠 역변환
  return {x:px/TILE, y:py/TILE};
}
function tryDeploy(e){
  if(S.scene!=='battle'||S.over) return;
  if(S.ks){ fireKingShot(evtPos(e)); return; }
  const p=evtPos(e);
  if(P.sel==null){ toast('아래 카드를 먼저 선택하세요'); return; }
  const key=P.hand[P.sel], c=CARDS[key];
  if(c.kind!=='spell'&&p.y<BLUE_DEPLOY_MIN){ toast('아군 진영(아래쪽)에만 배치할 수 있어요'); return; }
  if(c.cost>P.elixir){ toast('엘릭서가 부족해요'); return; }
  playCard(P,P.sel,clamp(p.x,0.7,COLS-0.7), c.kind==='spell'?clamp(p.y,0.7,ROWS-0.7):Math.max(p.y,BLUE_DEPLOY_MIN));
  P.sel=null; dragFrom=-1; syncHand();
}
canvas.addEventListener('pointerdown',e=>{ ensureAudio(); S._pan={x:e.clientX,y:e.clientY,moved:false}; try{ if(canvas.setPointerCapture&&e.pointerId!=null) canvas.setPointerCapture(e.pointerId); }catch(err){} });   // v115: \ud3ec\uc778\ud130 \uce99\cc98 — \uc908\uc778 \uc0c1\ud0dc \ub4dc\ub798\uadf8 \ud3f0 \uc720\uc9c0
window.addEventListener('pointermove',e=>{
  if(!S._pan) return;
  const dx=e.clientX-S._pan.x, dy=e.clientY-S._pan.y;
  if(!S._pan.moved&&Math.hypot(dx,dy)>12&&S.cam&&S.cam.z>1.05) S._pan.moved=true;
  if(S._pan.moved&&S.scene==='battle'){
    const c=S.cam, vw=VW/c.z, vh=VH/c.z;
    c.x=(vw>=W)?W/2:clamp(c.x-dx/c.z,vw/2,W-vw/2); c.y=(vh>=H)?H/2:clamp(c.y-dy/c.z,vh/2,H-vh/2);
    if(S.focus){ S.focus.x=c.x; S.focus.y=c.y; S.focus.v=null; }   // v111: 팬 전환 시 추적 해제(고정 클로즈업 유지)
    S._pan.x=e.clientX; S._pan.y=e.clientY;
  }
});
let dragFrom=-1;
window.addEventListener('pointerup',e=>{
  if(S._pan){ if(!S._pan.moved) tryDeploy(e); S._pan=null; return; }
  if(dragFrom<0) return;
  const r=canvas.getBoundingClientRect();
  const inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
  if(inside&&P.sel!=null) tryDeploy(e);
  dragFrom=-1;
});
canvas.addEventListener('contextmenu',e=>{ e.preventDefault(); if(P.sel!=null){ P.sel=null; syncHand(); } });
document.addEventListener('keydown',e=>{
  if(S.scene!=='battle') return;
  const n=parseInt(e.key,10);
  if(n>=1&&n<=4){ P.sel=(P.sel===n-1?null:n-1); syncHand(); }
  if(e.key==='Escape'){ if(P.sel!=null){ P.sel=null; syncHand(); } if(S.ks){ S.ks=false; syncHUD(); } }
});

/* ---------- HUD ---------- */
let cardEls=[];
window.__raTierCards=function(){ try{
  if(!window.cardEls||!cardEls.length) return;
  cardEls.forEach(function(c){
    var nm=c.querySelector('.nm'); if(!nm) return; var key=nm.textContent.trim();
    var cd=CARDS[key]; if(!cd) return;
    c.classList.remove('ra-t1','ra-t2','ra-t3');
    c.classList.add(cd.cost<=2?'ra-t1':(cd.cost===3?'ra-t2':'ra-t3'));
    var __lv=(typeof __cLv==='function')?__cLv(key):1; var __lb=c.querySelector('.ra-lv'); if(!__lb){ __lb=document.createElement('div'); __lb.className='ra-lv'; c.appendChild(__lb); } __lb.textContent='Lv.'+__lv;   /* v210 P17 */
  });
}catch(e){} };
function buildHandUI(){
  const box=$('#cards'); box.innerHTML=''; cardEls=[];
  try{ if(box&&!box.dataset.dlg310){ box.dataset.dlg310='1'; box.addEventListener('pointerdown',function(ev){   /* v310: 이벤트 위임 — 카드 DOM 재생성과 무관하게 탭 보장 */
    try{ var __t=ev.target&&ev.target.closest?ev.target.closest('.card'):null; if(!__t) return;
      var __list=box.querySelectorAll('.card'), __idx=-1; for(var __i2=0;__i2<__list.length;__i2++){ if(__list[__i2]===__t){ __idx=__i2; break; } }
      if(__idx<0||__idx>3) return;
      try{ ensureAudio(); }catch(e1){}
      if(S.over) return;
      P.sel=__idx; dragFrom=__idx;
      try{ syncHand(); }catch(e2){ try{ P.sel=__idx; }catch(e3){} }
      try{ tutCardTap(__idx); }catch(e4){}
    }catch(e){}
  }); } }catch(e){}
  for(let i=0;i<4;i++){
    const d=document.createElement('div'); d.className='card';
    d.innerHTML='<div class="cost"><span></span></div><div class="emoji"></div><div class="nm"></div>';
    d.addEventListener('pointerdown',()=>{ try{ ensureAudio(); if(S.over) return; }catch(e){}
      try{ P.sel=i; dragFrom=i; syncHand(); try{ tutCardTap(i); }catch(e){} }catch(e2){ P.sel=i; dragFrom=i; } });   /* v307: 선택 등록 무조건 보장 — 오버레이/오디오 예외가 탭을 죽이지 않는다 */
    box.appendChild(d); cardEls.push(d);
  }
  setTimeout(function(){ try{ __raTierCards(); }catch(e){} },0);   /* v207: 등급 프레임 전투 손카드 확장 */
  syncHand();
}
function syncHand(){
  try{ __raZoneHL(dragFrom>=0||P.sel!=null||(TUT.on&&TUT.step===2)); }catch(e){}   /* v208 P13 + v212: 튜토리얼 배치 단계 상시 */
  try{ var __px2=(typeof P!=='undefined'&&P)?P.elixir:0, __tr=document.getElementById('elixir-track'); if(__tr){ var __full=__px2>=ELX_MAX-0.1; __tr.classList.toggle('ra-full',__full); if(__full&&!S.__elxFull){ S.__elxFull=1; toast('엘릭서 만원 — 카드를 배치하세요'); } if(!__full) S.__elxFull=0; } }catch(e){}   /* v214: 엘릭서 만원 UX(게이지 펄스+1회 토스트) */
  try{ if(TUT.on&&(TUT.step===1||TUT.step===4)) setTimeout(tutShow,0); }catch(e){}   /* v147: 핸드 재구성 후 링·디밍 재적용(buildHandUI가 카드 DOM을 재생성하는 결함 수복) */
  for(let i=0;i<4;i++){
    const d=cardEls[i]; if(!d) continue;
    const k=P.hand[i], c=CARDS[k]; if(!c){ continue; }   /* v310: 공백 슬롯 가드 */
    d.classList.remove('rar-c','rar-r','rar-e'); d.classList.add('rar-'+((k&&RAR[k])||'c'));
    if(d.dataset.k!==k){ d.dataset.k=k;
      d.querySelector('.emoji').innerHTML=ART[k]?`<img class="art" src="${ART[k]}" alt="">`:c.emoji;
      d.querySelector('.nm').textContent=c.name;
      d.querySelector('.cost span').textContent=c.cost;
      const rr=RARC[RKEY[k]||'c'];
      d.style.setProperty('--c-top',rr[0]); d.style.setProperty('--c-mid',rr[1]); d.style.setProperty('--c-bot',rr[2]); }
    d.classList.toggle('sel',P.sel===i);
  }
  try{ window.__exSync(); }catch(e){}   /* v319 */
  const nk=P.queue[0];
  $('#next-card').innerHTML= nk?`<span class="emoji">${ART[nk]?`<img class="art" src="${ART[nk]}" alt="">`:CARDS[nk].emoji}</span><span class="nm">${CARDS[nk].name}</span>`:'';
}
function syncHUD(){
  $('#elixir-fill').style.width=(P.elixir/ELX_MAX*100)+'%';
  $('#elixir-num').textContent=Math.floor(P.elixir);
  var __full=P.elixir>=9.999;
  var __ef=document.getElementById('elixir-fill');
  if(__ef){ var __fw=__ef.classList.toggle('exl-full',__full&&!S.over); try{ if(__fw&&!P._warned){ P._warned=true; toast('엘릭서 만땅 — 카드를 사용해 주세요'); } }catch(e2){} if(!__full) P._warned=false; }   /* v139: 만원 낭비 방지 펄스 */
  $('#elixir-fill').classList.toggle('full',__full);
  $('#elixir-track').classList.toggle('full',__full);
  $('#elixir-num').classList.toggle('full',__full);
  try{ if(__full&&!P._full){ tone(620,.09,'sine',.05); setTimeout(function(){ tone(930,.14,'sine',.05); },90); } }catch(e){}   /* v314: 만땅 톤 예외가 syncHUD를 죽이지 않는다 */
  P._full=__full;
  const ksBtn=document.getElementById('ks-btn');
  if(ksBtn){ const bo=!!(S.boss&&!S.boss.dead);
    ksBtn.classList.toggle('dim',!(bo&&P.elixir>=3));   // v497: 보스 부재·엘릭서 부족 dim — 쿨다운 폐지(엘릭서 3)
    if(bo) ksBtn.textContent=S.ks?'🎯 조준 중… 탭=발사':(P.elixir>=3?'🎯 킹샷 3':'🎯 킹샷 3 (엘릭서 부족)'); else ksBtn.textContent='🎯 킹샷 3'; }
  $('#badge-double').classList.toggle('hidden',!S.double);
  try{ syncBossHud(); }catch(e){}   // v104: DOM 보스 상태 HUD
  try{ syncRepairBtn(); }catch(e){}   // v106: 수리 버튼 상태
  const mm=Math.max(0,Math.floor(S.t/60)), ss=Math.max(0,Math.floor(S.t%60));
  const tEl=$('#timer');
  tEl.textContent=(S.overtime?'+':'')+mm+':'+String(ss).padStart(2,'0');
  tEl.classList.toggle('urgent',S.t<=60);
  $('#crowns-blue').textContent=S.crowns.blue;
  $('#crowns-red').textContent=S.crowns.red;
  if(S.scene==='battle') try{ window.__exSync(); }catch(e){}   /* v319: 단일 활성화 갱신 함수 */
}
window.__exSync=function(){ try{   /* v319: 재구현 — ex-off 클래스 하나만 토글(테두리·투명도는 CSS 상시 선언), 슬롯 가드 포함 */
  if(typeof P==='undefined'||!P||!P.hand) return;
  var __cs=document.querySelectorAll('#cards .card');
  for(var __i=0;__i<__cs.length;__i++){
    var __k=P.hand[__i], __c=__k?CARDS[__k]:null;
    __cs[__i].classList.toggle('ex-off',!( __c&&__c.cost<=P.elixir ));
  }
}catch(e){} };
try{ (function(){   /* v310: 핸드 공백 슬롯 자동 치유 — 사이클 불량이 손 전체 동결로 가지 않는다 */
  setInterval(function(){ try{
    if(typeof S==='undefined'||!S||S.scene!=='battle'||typeof P==='undefined'||!P||!P.hand) return;
    for(var __hi=0;__hi<4;__hi++){ if(!P.hand[__hi]||!CARDS[P.hand[__hi]]){ P.hand[__hi]=(P.queue&&P.queue.length)?P.queue.shift():Object.keys(CARDS)[Math.floor(Math.random()*Object.keys(CARDS).length)]; try{ syncHand(); }catch(e2){} } }
  }catch(e){} },800);
})(); }catch(e){}

/* ---------- 화면 전환 & 시작 ---------- */
function show(scene){
  S.scene=scene;
  $('#screen-title').classList.toggle('hidden',scene!=='title');
  $('#screen-battle').classList.toggle('hidden',scene!=='battle');
  if(scene!=='battle') $('#overlay-result').classList.add('hidden');
}

/* v147 인터랙티브 튜토리얼(§4): 첫 실행 전용 FSM 6단계 — 배너·펄스 링·반투명·엘릭서 플로어 */
const TUT={on:false,step:0,comb:false};
const TUT_STEPS=['카드를 선택하세요','아군 진영에 유닛을 배치하세요','첫 교전을 관전하세요','주문을 시전하세요','왕관을 획득하세요','튜토리얼 완료!'];
function tutEnsureUI(){ if(document.getElementById('tutbar')) return; const st=document.createElement('style'); st.id='tutst'; st.textContent='#tutbar{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:1450;background:rgba(13,27,46,.92);border:1px solid #f7c531;border-radius:12px;padding:8px 10px;display:flex;gap:8px;align-items:center;font-family:var(--fd);box-shadow:0 4px 14px rgba(0,0,0,.45)}#tutbar .tt{color:#f7c531;font-weight:800;font-size:12px;white-space:nowrap}#tutbar .ts{background:#e64545;color:#fff;border:0;border-radius:8px;font:800 11px var(--fd);padding:5px 8px}#tutbar{flex-direction:row}#tutbar .tt{color:#f7c531}@keyframes tutring{0%{box-shadow:0 0 0 0 rgba(247,197,49,.9)}100%{box-shadow:0 0 0 12px rgba(247,197,49,0)}}.card.tut-ring{animation:tutring 1s infinite}.card.tut-dim{opacity:.38}'; document.head.appendChild(st); const b=document.createElement('div'); b.id='tutbar'; b.innerHTML='<span class="tt"></span><button class="ts">건너뛰기</button>'; b.querySelector('.ts').addEventListener('pointerdown',function(e){ e.stopPropagation(); tutSkip(); }); document.body.appendChild(b); }
function tutShow(){ tutEnsureUI(); const b=document.getElementById('tutbar'); b.style.display='flex'; b.querySelector('.tt').textContent='Step '+TUT.step+'/6 · '+TUT_STEPS[TUT.step-1]; const cards=document.querySelectorAll('#cards .card'); cards.forEach(function(d,i){ const tgt=TUT.on&&(TUT.step===1||TUT.step===4)&&i===0; d.classList.toggle('tut-ring',tgt); d.classList.toggle('tut-dim',TUT.on&&(TUT.step===1||TUT.step===4)&&i!==0); }); }
function tutBegin(){ try{ if(typeof localStorage==='undefined'||TUT.on) return; if(localStorage.getItem('ra_tut_done')==='1'||localStorage.getItem('ra_hist_v1')) return; tutEnsureUI(); TUT.on=true; TUT.step=1; tutShow(); }catch(e){ TUT.on=false; } }
function tutGo(n){ if(!TUT.on) return; TUT.step=n; tutShow(); if(n===3){ TUT.comb=false; setTimeout(function(){ if(TUT.on&&TUT.step===3) tutGo(4); },6000); } if(n===4){ setTimeout(function(){ if(TUT.on&&TUT.step===4) tutGo(5); },20000); } if(n===5){ setTimeout(function(){ if(TUT.on&&TUT.step===5) tutGo(6); },15000); } if(n===6){ tutModal(); } }
function tutAdvance__unused(){}
function tutCardTap(i){ if(TUT.on&&TUT.step===1) tutGo(2); }
function tutOnSpawn(key,team){ if(!TUT.on||team!=='blue') return; let c=null; try{ c=CARDS[key]||{}; }catch(e){} if(TUT.step===2&&c&&c.kind!=='spell') tutGo(3); if(TUT.step===4&&c&&c.kind==='spell') tutGo(5); }
function tutCombat(){ if(TUT.on&&TUT.step===3&&!TUT.comb){ TUT.comb=true; setTimeout(function(){ if(TUT.on&&TUT.step===3) tutGo(4); },1200); } }
function tutCrown(t){ if(TUT.on&&TUT.step===5&&t==='blue') tutGo(6); }
function tutModal(){ const m=document.createElement('div'); m.id='tutdone'; m.style.cssText='position:fixed;inset:0;z-index:2147483650;background:rgba(8,15,30,.82);display:flex;align-items:center;justify-content:center'; m.innerHTML='<div style="background:#0d1b2e;border:2px solid #f7c531;border-radius:16px;padding:22px 26px;text-align:center;font-family:var(--fd);max-width:78vw"><div style="font-size:26px">🎓</div><div style="color:#f7c531;font-weight:900;font-size:19px;margin:8px 0">튜토리얼 완료!</div><div style="color:#dfe8f5;font-size:12.5px;line-height:1.55">이제 전략대로 싸울 준비가 됐어요.<br>왕관 3개를 모아 승리하세요!</div><button id="tutok" style="margin-top:12px;background:#f7c531;color:#0d1b2e;border:0;border-radius:10px;font:900 14px var(--fd);padding:9px 22px">확인</button></div>'; document.body.appendChild(m); m.querySelector('#tutok').addEventListener('pointerdown',function(){ tutFinish(); }); }
function tutFinish(){ try{ localStorage.setItem('ra_tut_done','1'); }catch(e){} TUT.on=false; TUT.step=0; try{ const b=document.getElementById('tutbar'); if(b) b.style.display='none'; const m=document.getElementById('tutdone'); if(m) m.remove(); document.querySelectorAll('#cards .card').forEach(function(d){ d.classList.remove('tut-ring','tut-dim'); }); }catch(e){} }
function tutSkip(){ tutFinish(); try{ toast('튜토리얼을 건너뛰었어요'); }catch(e){} }


/* v148 실시간 DPS 위젯(§4): 우상단 유닛별 누적 피해/경과 DPS·배치수 브리핑 — 펼침/접기 토글, 표시 전용(배치 영역 비침범) */
const DPSW={acc:{},cnt:{},time:0,open:true,_c:0};
function dpswEnsure(){ if(document.getElementById('dpsw')) return; const st=document.createElement('style'); st.id='dpswst'; st.textContent='#dpsw{position:fixed;right:8px;top:calc(64px + env(safe-area-inset-top,0px));z-index:1400;font-family:var(--fd);pointer-events:none;max-width:118px}#dpsw .dw-t{pointer-events:auto;background:rgba(13,27,46,.74);border:1px solid #f7c531;color:#f7c531;border-radius:10px;font:800 11px var(--fd);padding:4px 8px;box-shadow:0 3px 10px rgba(0,0,0,.4);width:100%;text-align:right}#dpsw .dw-b{margin-top:4px;background:rgba(13,27,46,.74);border:1px solid rgba(247,197,49,.45);border-radius:10px;padding:5px 7px;display:flex;flex-direction:column;gap:3px}#dpsw.hidden{display:none}#dpsw .dw-r{display:flex;align-items:center;gap:4px;color:#dfe8f5;font-size:10px;white-space:nowrap}#dpsw .dw-r b{color:#f7c531;font-size:10px}#dpsw .dw-r .dw-n{overflow:hidden;text-overflow:ellipsis;max-width:54px}'; document.head.appendChild(st); const w=document.createElement('div'); w.id='dpsw'; w.className='hidden'; w.innerHTML='<button class="dw-t">📊 DPS</button><div class="dw-b"></div>'; w.querySelector('.dw-t').addEventListener('pointerdown',function(e){ e.stopPropagation(); DPSW.open=!DPSW.open; dpswRender(); }); document.body.appendChild(w); }
function dpswRender(){ try{ const w=document.getElementById('dpsw'); if(!w||typeof S==='undefined'||!S||S.pre!==0||S.over){ if(w) w.classList.add('hidden'); return; } w.classList.remove('hidden'); const ks=Object.keys(DPSW.cnt).filter(function(k){ return DPSW.cnt[k]>0; }); let tot=0; ks.forEach(function(k){ tot+=DPSW.acc[k]||0; }); const dps=tot/Math.max(1,DPSW.time); var __al=0; if(typeof units!=='undefined'){ for(var __ui=0;__ui<units.length;__ui++){ if(!units[__ui].dead&&units[__ui].team==='blue') __al++; } }   /* v210 P7: 생존 브리핑 */
  w.querySelector('.dw-t').textContent=DPSW.open?('📊 DPS '+Math.round(dps)+' · 🛡 '+__al+' ▾'):'📊 DPS · 🛡 '+__al+' ▸'; const b=w.querySelector('.dw-b'); if(!DPSW.open){ b.style.display='none'; return; } b.style.display='flex'; b.innerHTML=ks.sort(function(a,c){ return (DPSW.acc[c]||0)-(DPSW.acc[a]||0); }).slice(0,5).map(function(k){ const c=CARDS[k]||{}; const d=Math.round((DPSW.acc[k]||0)/Math.max(1,DPSW.time)); return '<div class="dw-r"><b>'+d+'</b><span class="dw-n">'+(c.name||k)+'</span><span>×'+DPSW.cnt[k]+'</span></div>'; }).join('')||'<div class="dw-r"><span>배치 대기 중</span></div>'; }catch(e){} }


/* v149 캔버스 타일 하이라이트(§5-2): 카드 선택 중 배치 가능 타일 점선 회전+펄스 스케일 발광 — 배치 가이드·튜토리얼 겸용 */
const TILEHL={dash:0};
function tilehlDraw(ctx){ try{
  if(S.scene!=='battle'||S.over||S.pre!==0) return;
  if(P.sel==null) return;
  TILEHL.dash=(TILEHL.dash+0.35)%9;
  const ph=Math.sin(performance.now()/300);
  const pulse=(0.30+0.16*ph).toFixed(3);
  const inset=4.5+1.5*ph;
  ctx.save();
  ctx.strokeStyle='rgba(247,197,49,'+pulse+')';
  ctx.lineWidth=1.4; ctx.setLineDash([5,4]); ctx.lineDashOffset=-TILEHL.dash;
  ctx.beginPath();
  for(let r=RIVER_Y1+1;r<ROWS;r++) for(let c2=0;c2<COLS;c2++) ctx.rect(c2*TILE+inset, r*TILE+inset, TILE-inset*2, TILE-inset*2);
  ctx.stroke();
  ctx.restore();
}catch(e){} }


/* v150 히어로 패럴럭스(§4): 타이틀 배경 — 기기 기울기(deviceorientation·iOS 권한 게이트)와 포인터 이동을 융합해 히어로 아트를 스무딩 시프트, 전투 진입 시 리셋 */
const HEROPLX={x:0,y:0,tx:0,ty:0,_t:0,_perm:false};
function heroPlxTarget(){ try{ return document.querySelector('#screen-title .t-hero img')||document.querySelector('#screen-title .t-hero h1')||document.querySelector('#screen-title .t-hero'); }catch(e){ return null; } }
function heroPlxEnsure(){ if(document.getElementById('plxst')) return; const st=document.createElement('style'); st.id='plxst'; st.textContent='#screen-title .t-hero img,#screen-title .t-hero h1,#screen-title .t-hero{transition:transform .18s ease-out;will-change:transform}@keyframes raHeroFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}#screen-title .t-hero h1{animation:raHeroFloat 6s ease-in-out infinite}'; document.head.appendChild(st); }
function heroPlxApply(){ try{ const el=heroPlxTarget(); if(!el) return; el.style.transform='translate3d('+(HEROPLX.tx*16).toFixed(1)+'px,'+(HEROPLX.ty*11).toFixed(1)+'px,0) scale(1.045)'; }catch(e){} }
function heroPlxReset(){ try{ HEROPLX.x=HEROPLX.y=HEROPLX.tx=HEROPLX.ty=0; const el=heroPlxTarget(); if(el) el.style.transform=''; }catch(e){} }
function heroPlxListenOri(){ try{ window.addEventListener('deviceorientation',function(e){ try{ if(e.gamma==null&&e.beta==null) return; if(S.scene==='battle') return; HEROPLX.tx=Math.max(-1,Math.min(1,(e.gamma||0)/28)); HEROPLX.ty=Math.max(-1,Math.min(1,((e.beta||70)-70)/28)); heroPlxApply(); }catch(e2){} }); }catch(e){} }
function heroPlxRequestPerm(){ try{ if(HEROPLX._perm) return; HEROPLX._perm=true; heroPlxEnsure(); if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){ DeviceOrientationEvent.requestPermission().then(function(s){ if(s==='granted') heroPlxListenOri(); }).catch(function(){}); } else heroPlxListenOri(); }catch(e){} }
function heroPlxPointer(e){ try{ if(S.scene==='battle') return; HEROPLX.tx=Math.max(-1,Math.min(1,(e.clientX/window.innerWidth-0.5)*2)); HEROPLX.ty=Math.max(-1,Math.min(1,(e.clientY/window.innerHeight-0.5)*2)); heroPlxApply(); }catch(e){} }
window.addEventListener('pointerdown',heroPlxRequestPerm,true);
window.addEventListener('pointermove',heroPlxPointer,{passive:true});


/* v157 유닛 절차 모션 — 다리 스윙 / v158 팔 스윙·공격 뻗기 / v159 비행 날갯짓 (기존 보행 위상 step·moving 재사용 — 사인파 관절, 스프라이트 뒤 다리·앞 팔) */
/* v167 관절 아트화 — 생성형 그래픽과 동일한 카툰 스타일(외곽선+그라데이션+광택)·유닛별 무기 장착·자이언트 팔 내림 */
const LIMB_OUT='rgba(20,26,46,.94)';
function limbCapsule(hx,hy,fx,fy,c0,c1,lw){
  ctx.strokeStyle=LIMB_OUT; ctx.lineWidth=lw;
  ctx.beginPath(); ctx.moveTo(hx,hy); ctx.quadraticCurveTo((hx+fx)/2,(hy+fy)/2,fx,fy); ctx.stroke();
  const grd=ctx.createLinearGradient(hx,hy,fx,fy); grd.addColorStop(0,c0); grd.addColorStop(1,c1);
  ctx.strokeStyle=grd; ctx.lineWidth=lw*0.60;
  ctx.beginPath(); ctx.moveTo(hx,hy); ctx.quadraticCurveTo((hx+fx)/2,(hy+fy)/2,fx,fy); ctx.stroke();
}
function limbLegs(u,moving,shL){ try{
  if(u.c.flying||u.building) return;
  const mv=moving?1:0.12, ph=now*7.5+u.bob;
  const c0=u.team==='blue'?'#5c86e0':'#e07070', c1=u.team==='blue'?'#39509e':'#9e3c3c';
  const lw=Math.max(5,shL*0.13);
  const __pl=(typeof PARTS!=='undefined')?PARTS[u.key+'_leg']:null;
  const legOK=__pl&&__pl.complete&&__pl.naturalWidth>0&&__pl.__valid!==false;
  ctx.save(); ctx.lineCap='round';
  for(const side of [-1,1]){
    const sw=Math.sin(ph+(side>0?0:Math.PI))*mv;
    const hx=side*shL*0.13, hy=-shL*0.30;
    if(legOK){   /* v168: 생성형 다리 파트 — 힙 피벗 스윙(v167 궤적 등가각), 부츠 포함 */
      const ang=sw*0.55, ll=shL*(RIG_R(u.key).p2||0.5), iw=ll*(__pl.naturalWidth/__pl.naturalHeight);
      ctx.save(); ctx.translate(hx,hy); ctx.rotate(ang);
      ctx.drawImage(__pl,-iw/2,0,iw,ll); ctx.restore();
      continue;
    }
    const kx=hx+sw*shL*0.15, ky=hy+shL*0.26-Math.abs(sw)*shL*0.05;
    const fx=hx+sw*shL*0.30, fy=shL*0.16;
    limbCapsule(hx,hy,fx,fy,c0,c1,lw);
    ctx.fillStyle=u.team==='blue'?'#2c3f77':'#7d3030';
    ctx.beginPath(); ctx.ellipse(fx,fy+2,lw*0.44,lw*0.30,0,0,7); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.28)';
    ctx.beginPath(); ctx.ellipse(hx-side*1.5,hy+shL*0.05,lw*0.16,lw*0.10,0,0,7); ctx.fill();
  }
  ctx.restore();
}catch(e){} }
const WMAP={knight:'sword',prince:'sword',valk:'axe',skarmy:'dagger',archers:'bow',musketeer:'gun',sniper:'gun',wizard:'staff',cleric:'staff',icem:'staff',bomber:'bomb',giant:'',boar:'',minions:'',babyd:'',boss:'greatsword'};
function limbArm(u,moving,shL,sx,la){ try{
  if(u.c.flying||u.building||u.key==='boar') return;   /* v172b: 4족 멧돼지 — 캡슐 팔 억제(무기·팔 파트 없음) */
  const wtype=WMAP[u.key]||'';
  const mv=moving?1:0.2, ph=now*7.5+u.bob;
  const swingF=(u.swing>0)?Math.sin(Math.min(1,u.swing/(u._swd||0.4))*Math.PI):0;
  const hx=sx*shL*0.14, hy=-shL*0.42;
  const ex=hx+sx*(shL*0.10+Math.sin(ph)*mv*shL*0.13)+sx*swingF*shL*0.30;
  const ey=hy+shL*0.30-swingF*shL*0.12;
  const c0=u.team==='blue'?'#6f93e8':'#e88383', c1=u.team==='blue'?'#43589f':'#a04a4a';
  const lw=Math.max(4.5,shL*0.115);
  const __pa=(typeof PARTS!=='undefined')?PARTS[u.key+'_arm']:null;
  const armOK=__pa&&__pa.complete&&__pa.naturalWidth>0&&__pa.__valid!==false;
  if(armOK){   /* v168: 생성형 팔 파트 — 어깨 피벗, 손 좌표(ex,ey)는 v167 수학 그대로 */
    const aa=Math.atan2(ey-hy,ex-hx), al=Math.max(shL*0.2,Math.hypot(ex-hx,ey-hy));
    const iw=al*(__pa.naturalWidth/__pa.naturalHeight);
    ctx.save(); ctx.translate(hx,hy); ctx.rotate(aa-Math.PI/2);
    ctx.drawImage(__pa,-iw/2,0,iw,al); ctx.restore();
  } else {
    limbCapsule(hx,hy,ex,ey,c0,c1,lw);
    ctx.save();
    ctx.fillStyle=LIMB_OUT; ctx.beginPath(); ctx.arc(ex,ey,lw*0.40,0,7); ctx.fill();
    ctx.fillStyle='#f2c9a0'; ctx.beginPath(); ctx.arc(ex,ey,lw*0.30,0,7); ctx.fill();
    ctx.restore();
  }
  if(!wtype||(WEMBED[u.key]&&PARTS[u.key+'_arm']&&PARTS[u.key+'_arm'].__valid)) return;
  const rest=sx>0?0.55:-0.55;
  const aim=(u.target?la:u.dir);
  let dA=aim-rest; dA=Math.atan2(Math.sin(dA),Math.cos(dA));
  const ang=rest+dA*swingF;
  ctx.save(); ctx.translate(ex,ey); ctx.rotate(ang);
  const L=shL;
  const __wmap={sword:'w_sword',axe:'w_axe',dagger:'w_dagger',bow:'w_bow',gun:(u.key==='sniper'?'w_sniper':'w_musket'),staff:'w_staff',bomb:'w_bomb',greatsword:'w_greatsword'};
  const wk=__wmap[wtype];
  const __pw=(wk&&(typeof PARTS!=='undefined'))?PARTS[wk]:null;
  const wOK=__pw&&__pw.complete&&__pw.naturalWidth>0&&__pw.__valid!==false;
  if(wOK){   /* v168: 생성형 무기 파트 — 그립=손 좌표 */
    if(wk==='w_staff'){ const iw=L*0.54, ih=iw*(__pw.naturalHeight/__pw.naturalWidth);
      ctx.drawImage(__pw,-iw*0.22,-ih*0.92,iw,ih); }
    else if(wk==='w_bow'){ const ih=L*0.56, iw=ih*(__pw.naturalWidth/__pw.naturalHeight);
      ctx.drawImage(__pw,-iw*0.1,-ih/2,iw,ih); }
    else if(wk==='w_bomb'){ const ib=L*0.20;
      ctx.drawImage(__pw,-ib/2,-ib/2,ib,ib); }
    else { const bl=((wk==='w_dagger')?L*0.30:(wk==='w_axe')?L*0.38:(wk==='w_sword')?L*0.50:L*0.64);
      const iw=bl*1.12, ih=iw*(__pw.naturalHeight/__pw.naturalWidth);
      ctx.drawImage(__pw,-iw*0.10,-ih*0.50,iw,ih); }
  } else if(wtype==='sword'||wtype==='axe'||wtype==='dagger'){
    const bl=wtype==='dagger'?L*0.34:wtype==='axe'?L*0.44:L*0.58, bw=L*(wtype==='axe'?0.11:0.085);
    ctx.strokeStyle=LIMB_OUT; ctx.lineWidth=3.2;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(bl,0); ctx.stroke();
    const g2=ctx.createLinearGradient(0,-bw/2,0,bw/2); g2.addColorStop(0,'#f0f5fb'); g2.addColorStop(1,'#93a7c4');
    ctx.strokeStyle=g2; ctx.lineWidth=3.2*0.55; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(bl,0); ctx.stroke();
    ctx.fillStyle='#f7c531'; ctx.strokeStyle=LIMB_OUT; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.ellipse(0,0,L*0.035,L*0.075,0,0,7); ctx.fill(); ctx.stroke();
    if(wtype==='axe'){ ctx.fillStyle='#cfd9e6'; ctx.beginPath(); ctx.moveTo(bl*0.82,-L*0.02); ctx.quadraticCurveTo(bl*1.02,-L*0.16,bl*1.06,-L*0.02); ctx.quadraticCurveTo(bl*1.02,L*0.10,bl*0.82,L*0.02); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  } else if(wtype==='gun'){
    const bl=L*(u.key==='sniper'?0.74:0.60);
    ctx.strokeStyle=LIMB_OUT; ctx.lineWidth=6.5; ctx.beginPath(); ctx.moveTo(-L*0.06,0); ctx.lineTo(bl,0); ctx.stroke();
    ctx.strokeStyle='#3a4666'; ctx.lineWidth=3.4; ctx.beginPath(); ctx.moveTo(-L*0.06,0); ctx.lineTo(bl,0); ctx.stroke();
    ctx.strokeStyle=LIMB_OUT; ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(-L*0.08,0); ctx.lineTo(L*0.16,0); ctx.stroke();
    ctx.strokeStyle='#8a5a33'; ctx.lineWidth=3.2; ctx.beginPath(); ctx.moveTo(-L*0.08,0); ctx.lineTo(L*0.16,0); ctx.stroke();
    if(u.key==='sniper'){ ctx.fillStyle='#222c46'; ctx.beginPath(); ctx.arc(bl*0.42,-4,3.4,0,7); ctx.fill(); }
    if(u.swing>0){ ctx.fillStyle='#ffdf8a'; ctx.beginPath(); ctx.arc(bl+3,0,4.2,0,7); ctx.fill(); }
  } else if(wtype==='bow'){
    ctx.strokeStyle=LIMB_OUT; ctx.lineWidth=5; ctx.beginPath(); ctx.arc(0,0,L*0.34,-1.15,1.15); ctx.stroke();
    ctx.strokeStyle='#8a5a33'; ctx.lineWidth=2.8; ctx.beginPath(); ctx.arc(0,0,L*0.34,-1.15,1.15); ctx.stroke();
    ctx.strokeStyle='rgba(235,240,250,.9)'; ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.moveTo(Math.cos(-1.15)*L*0.34,Math.sin(-1.15)*L*0.34); ctx.lineTo(Math.cos(1.15)*L*0.34,Math.sin(1.15)*L*0.34); ctx.stroke();
    if(u.swing>0){ ctx.strokeStyle='#dfe6f0'; ctx.lineWidth=2.6; ctx.beginPath(); ctx.moveTo(-L*0.05,0); ctx.lineTo(L*0.5,0); ctx.stroke(); }
  } else if(wtype==='staff'){
    ctx.strokeStyle=LIMB_OUT; ctx.lineWidth=5.5; ctx.beginPath(); ctx.moveTo(-L*0.10,0); ctx.lineTo(L*0.56,0); ctx.stroke();
    ctx.strokeStyle='#7c5b3a'; ctx.lineWidth=3.2; ctx.beginPath(); ctx.moveTo(-L*0.10,0); ctx.lineTo(L*0.56,0); ctx.stroke();
    const oc=u.key==='wizard'?'#c77dff':u.key==='icem'?'#9fdcff':'#ffd75e';
    const gr=ctx.createRadialGradient(L*0.62,0,1,L*0.62,0,L*0.15); gr.addColorStop(0,oc); gr.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(L*0.62,0,L*0.15,0,7); ctx.fill();
    ctx.fillStyle=oc; ctx.strokeStyle=LIMB_OUT; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.arc(L*0.62,0,L*0.075,0,7); ctx.fill(); ctx.stroke();
  } else if(wtype==='bomb'){
    ctx.fillStyle=LIMB_OUT; ctx.beginPath(); ctx.arc(0,0,L*0.115,0,7); ctx.fill();
    const g3=ctx.createRadialGradient(-L*0.03,-L*0.03,1,0,0,L*0.115); g3.addColorStop(0,'#5a6a94'); g3.addColorStop(1,'#222c46');
    ctx.fillStyle=g3; ctx.beginPath(); ctx.arc(0,0,L*0.095,0,7); ctx.fill();
  }
  ctx.restore();
}catch(e){} }
function limbHead(u,sh,shL,hop){ try{   /* v173: 머리(얼굴) 파트 — 스프라이트 상단 p3 */
  const __ph=(typeof PARTS!=='undefined')?PARTS[u.key+'_head']:null;
  const hOK=__ph&&__ph.complete&&__ph.naturalWidth>0&&__ph.__valid!==false;
  if(!hOK) return;
  const ih=sh*(RIG_R(u.key).p3||0.36), iw=ih*(__ph.naturalWidth/__ph.naturalHeight);
  ctx.drawImage(__ph,-iw/2,-sh*0.82-hop,iw,ih);
}catch(e){} }
function limbWings(u,shL){ try{
  if(!u.c.flying) return;
  const fl=Math.sin(now*13+u.bob);
  const __pw=(typeof PARTS!=='undefined')?PARTS[u.key==='babyd'?'wing_babyd':'wing_minion']:null;
  const wOK=__pw&&__pw.complete&&__pw.naturalWidth>0&&__pw.__valid!==false;
  ctx.save();
  if(!wOK){ ctx.strokeStyle='rgba(255,255,255,.75)'; ctx.lineWidth=Math.max(2,shL*0.06); ctx.lineCap='round';
    for(const side of [-1,1]) ctx.beginPath(), ctx.ellipse(side*shL*0.30,-shL*0.55,shL*0.22,shL*0.10,fl*0.5*side,0,7), ctx.stroke();
  } else {   /* v168: 생성형 날개 파트 — 날갯짓 위상 유지 */
    for(const side of [-1,1]){ const ww=shL*0.48, wh=ww*(__pw.naturalHeight/__pw.naturalWidth);
      ctx.save(); ctx.translate(side*shL*0.30,-shL*0.55); ctx.rotate(fl*0.5*side); if(side<0) ctx.scale(-1,1);
      ctx.drawImage(__pw,-ww*0.12,-wh/2,ww,wh); ctx.restore(); }
  }
  ctx.restore();
}catch(e){} }

function startMatch(){ try{ localStorage.setItem('ra_slot_used_v1',String(activeSlot())); }catch(e){}   /* v298: 사용 슬롯 기록 */
  try{ if(false&&typeof localStorage!=='undefined'&&localStorage.getItem('ra_tut_done')!=='1'&&!localStorage.getItem('ra_hist_v1')) tutBegin();   /* v176: 튜토리얼 모드 일단 제외 — 재활성 시 if(false&&) 제거 */ }catch(e){}   /* v147: 첫 실행(기록 없음)만 활성 */
  units=[];projs=[];fx=[];floats=[];parts=[];ambient=[];
  S.over=false;S.shown=false;S.winner=null;S.t=300;S.overtime=false;S.double=false;S._diag={air:0,all:0,elx:0,td:[],clk:0};   /* v142: 경기 시간 5분 */
  try{ DPSW.acc={}; DPSW.cnt={}; DPSW.time=0; DPSW._c=0; dpswEnsure(); }catch(e){}  try{ heroPlxReset(); }catch(e){}   /* v150: 전투 진입 시 패럴럭스 리셋 */try{ __rollWide(); }catch(__e){}   /* v390 */
  S.crowns={blue:0,red:0};   /* v148: 위젯 리셋 */ S.kills={blue:0,red:0}; S.deaths={blue:0,red:0}; S.spells={blue:0,red:0}; S.shake=0; S.clash=null; S.cam={x:W/2,y:H/2,z:1}; S._home={x:W/2,y:H/2,z:1}; S.focus=null; S.slow=0; S.spellQuiet=0; S._sk={}; S.__rin=(function(){try{var r=localStorage.getItem('ra_relic_inrun_v1'); if(r) localStorage.removeItem('ra_relic_inrun_v1'); return r;}catch(e){return null;}})(); S.__rinRoll=(S.__rin==='relic_gamble')?(Math.random()<0.5?1.25:0.85):1; S.__rinMul=1+0.05*__raClearLv();   /* v212 소비 + v218: 토벌 단계 렐릭 증폭 */ try{ relayoutHud(); }catch(e){}   // v122: 경기 시작 기둥 배치   // v115: 초기 화면 상태 기억 — 강제 복귀 기준점 + v118: 주문 진정 기간 리셋   // v111: 구 추적 객체 2종 폐지(단일 S.focus만) S.boss=null; S.bossSpawned=false; S.ks=false; S.ksCd=0; S.focusGap=0; S.zHold=0; S._tp=0; S.repCd=0; S.__used={}; try{ syncGradeVisual(); }catch(e){} try{ S.relic=(function(){try{return localStorage.getItem('ra_relic_v1')||''}catch(e){return ''}})(); applyRelics(); applySkills(); }catch(e){}   // v119: 스킬트리 반영
  P.elixir=5;A.elixir=5;A.timer=5;A._opened=0;P.sel=null;P._full=false;   /* v403: 적 첫 스폰 5초 보장(A._opened) — 엘릭서 게이트 대기(체감 최악 ~20s) 제거 */
  try{ var __sb2=document.getElementById('screen-battle'); if(__sb2) __sb2.classList.remove('ended'); }catch(e){}
  initDeck(P);initDeck(A,true);   /* v192: 적 덱 = 아군과 무관 랜덤 */
  try{ window.__qaDecks={blue:P.hand.join(','),red:A.hand.join(',')}; }catch(e){ }
  buildTowers(); drawStatic();
  buildHandUI();
  show('battle');
  try{ __raHudInline(); setTimeout(__raHudInline,400); setTimeout(__raHudInline,1200); }catch(e){ }   /* v202: HUD 인라인 */
  bgmStart();
  S.pre=3.6;
  try{ if(typeof localStorage!=='undefined'&&!localStorage.getItem('ra_hint_done')&&!localStorage.getItem('ra_hist_v1')){ banner('🎴 아래 카드를 탭해 선택',2000); setTimeout(function(){ banner('🗺️ 원하는 위치를 탭해 배치!',2200); },2400); setTimeout(function(){ banner('💧 엘릭서가 차오르면 다음 카드!',2000); },5000); localStorage.setItem('ra_hint_done','1'); } }catch(e){ }   /* v195 P1 간이 온보딩 */
  if(window.__auto){
    spawnCard('knight','blue',6,20); spawnCard('archers','blue',9.5,21);
    spawnCard('wizard','blue',12,20.5); spawnCard('prince','red',6,11);
    spawnCard('musketeer','red',9,10.5); spawnCard('minions','red',12.5,10);
    P.elixir=7;A.elixir=7;
  }
}
function buildCodex(){
  const box=$('#codex');
  for(const k of DECK){ const c=CARDS[k];
    const d=document.createElement('div'); d.className='cx';
    d.innerHTML=`<div class="e${(function(){try{var __l=(typeof __cardLv==='function'?__cardLv(k):(__CARD_LV&&__CARD_LV[k])||0);return __l>=9?' g3':__l>=6?' g2':__l>=3?' g1':''}catch(_){return ''}})()}"${ART[k]?`<img class="art" src="${ART[k]}" alt="">`:c.emoji}</div><div class="n">${c.name}</div><div class="s">${c.desc}</div><div class="c">💧${c.cost}</div>`;
    box.appendChild(d); }
}
$('#btn-start').addEventListener('click',()=>{ ensureAudio(); startMatch(); });
$('#btn-again').addEventListener('click',()=>{ $('#overlay-result').classList.add('hidden'); startMatch(); });
document.addEventListener('pointerdown',function(ev){ try{ if(S.scene!=='battle') return; const cc=S.cam; if(!cc||!(cc.z>1.05)) return; if(S.focus||S.zHold>0){ S.zHold=0; S.focus=null; if(!(S.focusGap>0.4)) S.focusGap=0.8; S._hiAge=0; S._zSpot=null; } }catch(e){} },true);   /* v178: 줌 상태 클릭·터치 즉시 해제(원본 동작은 유지) */
window.__uiUp=function(){ try{   /* v178: 메인·게임 내 UI 업그레이드 — 텍스트 타깃·멱등 */
  if(document.getElementById('ui-v178')) return;
  var st=document.createElement('style'); st.id='ui-v178';
  st.textContent='body{font-variant-numeric:tabular-nums}'
   +'.ui-cta{height:58px!important;font-size:21px!important;letter-spacing:.02em;box-shadow:0 6px 22px rgba(247,197,49,.35)!important}'
   +'.ui-nav{height:46px!important;font-size:14px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:5px!important}'
   +'.ui-how{height:42px!important;font-size:13px!important}'
   +'.ui-skill:not([disabled]){box-shadow:0 0 0 3px rgba(247,197,49,.45),0 0 14px rgba(247,197,49,.30)!important;animation:uiPulse 1.6s ease-in-out infinite}'
   +'@keyframes uiPulse{50%{box-shadow:0 0 0 5px rgba(247,197,49,.22),0 0 8px rgba(247,197,49,.18)!important}}'
   +'.card b,.card .nm{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +'.timerchip,.mutechip{backdrop-filter:blur(6px);background:rgba(10,20,38,.55)!important}';
  document.head.appendChild(st);
  var n=0; var __hits=[]; document.querySelectorAll('button,[class*=btn],[class*=nav],[class*=pill],[class*=skill],[class*=card],[class*=menu],[class*=link],[id^="btn-"],[onclick]').forEach(function(b){ var t=(b.textContent||'').trim(); var c=null;
    if(/배틀 시작/.test(t)){ c='ui-cta'; }
    else if(/훈련 캠프|덱 편성|유물|명예의 전당|프로필|전술 연구소/.test(t)){ c='ui-nav'; }
    else if(/게임 방법/.test(t)){ c='ui-how'; }
    else if(/킹샷|수리/.test(t)){ c='ui-skill'; }
    if(c) __hits.push([b,c]);
  });
  __hits.forEach(function(h){ var __inner=__hits.some(function(h2){ return h2[0]!==h[0]&&h[0].contains(h2[0]); }); if(!__inner){ h[0].classList.add(h[1]); if(h[1]==='ui-nav'){ n++; var __t=(h[0].textContent||''); var __map=[['훈련 캠프','nav-camp'],['덱 편성','nav-deck'],['유물','nav-relic'],['명예의 전당','nav-hof'],['프로필','nav-profile'],['전술 연구소','nav-skill']],__i;for(__i=0;__i<__map.length;__i++){if(__t.indexOf(__map[__i][0])>=0){h[0].classList.add(__map[__i][1]);break;}} } } });
  ['ks-btn','repair-btn'].forEach(function(id){ var b=document.getElementById(id); if(b){ b.classList.add('ui-skill'); } });

}catch(e){} };
(function(){ try{ if(!document.getElementById('ui-v179')){ var s2=document.createElement('style'); s2.id='ui-v179'; s2.textContent='#overlay-result #btn-again{display:inline-block!important;width:57%!important;vertical-align:top!important;box-sizing:border-box!important}#overlay-result #btn-home{display:inline-block!important;width:40%!important;margin-left:2%!important;vertical-align:top!important;box-sizing:border-box!important}'; document.head.appendChild(s2); } }catch(e){} })();
(function(){ try{ var stHof=document.getElementById('ui-v182'); if(!stHof){ stHof=document.createElement('style'); stHof.id='ui-v182'; stHof.textContent='#overlay-hof{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column}#overlay-hof.hidden{display:none!important}#overlay-hof .hof-card{display:flex;flex-direction:column;position:relative;height:auto;min-height:340px;max-height:86vh;transform:none!important;animation:none!important}#overlay-hof .hof-card>*{flex:none;position:static!important;height:auto!important;transform:none!important;animation:none!important}#overlay-hof .hof-rows{min-height:0;overflow-y:auto}'; document.head.appendChild(stHof); } }catch(e){} })();
window.__uiUp(); window.addEventListener('load',function(){ try{ window.__uiUp(); }catch(e){} }); setInterval(function(){ try{ window.__uiUp(); }catch(e){} },1000);
$('#btn-home').addEventListener('click',()=>show('title'));
$('#btn-sound').addEventListener('click',()=>{ S.muted=!S.muted; try{ localStorage.setItem('ra_muted',S.muted?'1':'0'); }catch(e){}; $('#btn-sound').textContent=S.muted?'🔇':'🔊'; if(!S.muted){ try{ sfx('deploy'); }catch(e){} } });
$('#btn-info').addEventListener('click',()=>$('#overlay-info').classList.remove('hidden'));
$('#btn-info-close').addEventListener('click',()=>$('#overlay-info').classList.add('hidden'));
(function(){
  const sp=$('#splash'), img=sp?sp.querySelector('img'):null;
  const re=/const ART=\{[\s\S]*?"\};/.exec(document.body.innerHTML)||[''];
  fetch('icon-512.png').then(r=>r.blob()).then(()=>{}).catch(()=>{});
  if(img)img.src=''; /* splash removed */
  window.__SP_ICON='';
})();
(function(){
  setTimeout(()=>{ const _s=$('#splash'); if(_s){ _s.classList.add('hide'); setTimeout(()=>_s.remove(),700); } },1500);
})();
const eb=$('#emote-bubble');
function showEmote(e,team){ return;   // v124: 이모티콘 표시 무효화 — 버튼 제거(사용자 지정)
  eb.textContent=e;
  eb.style.bottom=team==='blue'?'34%':'50%';
  eb.classList.remove('show'); void eb.offsetWidth; eb.classList.add('show');
  clearTimeout(eb._t); eb._t=setTimeout(()=>eb.classList.remove('show'),1300);
}
document.querySelectorAll('.emote-btn').forEach(b=>b.addEventListener('click',()=>{ ensureAudio(); showEmote(b.dataset.e,'blue'); }));
$('#btn-quit').addEventListener('click' ,()=>{ if(!S.over){ banner('기권 — 패배'); finish('red'); } });

/* ---------- v74: P9 보스 레이드 — 부활한 왕 ---------- */
const BOSS_STATS={name:'부활한 왕',cost:0,hp:3200,dmg:200,hs:2.0,range:1.3,spd:0.62,flying:false,hitsAir:true,targets:'any',r:1.05};
function ensureKsBtn(){
  let btn=document.getElementById('ks-btn'); if(btn) return;
  btn=document.createElement('button'); btn.id='ks-btn'; btn.className='';   // v124: 상시 버튼 — dim으로 활성/비활성 표현(나타났다 사라지지 않음)
  btn.textContent='🎯 킹샷';
  btn.style.cssText='position:absolute;left:calc(var(--fx,0px) + 16px) !important;bottom:16px !important;   /* v124e: body 후순위 시트의 !important(left:10px)를 인라인으로 제침 */z-index:56;font-family:var(--fd,\'Pretendard Variable\',\'Noto Sans KR\',sans-serif);font-size:15px;font-weight:800;padding:0 16px;height:44px;background:#4a2d7d;border:2px solid #c77dff;border-radius:14px;color:#fff;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.5)';
  btn.onclick=function(){ ensureAudio(); if(S.boss&&!S.boss.dead){ if(S.ks){ S.ks=false; toast('조준 취소'); } else if(P.elixir<3){ toast('엘릭서 부족 — 킹샷은 3 필요'); } else { P.elixir-=3; S.ks=true; toast('조준할 위치를 탭하세요'); } syncHUD(); } };   /* v497: 킹샷 저지 — 쿨다운 폐지, 엘릭서 3으로 즉시 발동(파멸기 캔슬 수단) */
  var __aw=document.getElementById('arena-wrap'); if(__aw) __aw.appendChild(btn); else if(sc) sc.appendChild(btn);
}
function fireKingShot(p){
  S.ks=false; S.ksCd=0; syncHUD();   /* v497: 재사용 대기시간 폐지 — 엘릭서 비용으로 대체 */
  const kt=towers.find(t=>t.team==='blue'&&t.kind==='king'&&!t.dead)||{x:9,y:29};
  projs.push({kind:'kingshot',team:'blue',x:kt.x,y:kt.y-0.8,tx:clamp(p.x,0.7,COLS-0.7),ty:clamp(p.y,0.7,ROWS-0.7),spd:7,dmg:250,t:0,dur:0.4});
  sfx('cast'); toast('🎯 킹샷 발사');
}
function drawBossHUD(){
  const b=S.boss; if(!b||b.dead) return;
  ctx.save(); ctx.setTransform(BSCALE,0,0,BSCALE,0,0);
  const bw=Math.min(380,VW-60), x=(VW-bw)/2, y=10, h=30;
  ctx.fillStyle='rgba(8,12,24,.88)'; ctx.strokeStyle='#f7c531'; ctx.lineWidth=2;
  ctx.fillRect(x,y,bw,h); ctx.strokeRect(x,y,bw,h);
  const hf=Math.max(0,b.hp/b.maxHp);
  ctx.fillStyle='#8b1d2c'; ctx.fillRect(x+4,y+4,bw-8,11);
  ctx.fillStyle='#e0455a'; ctx.fillRect(x+4,y+4,(bw-8)*hf,11);
  if((b.shield||0)>0){ ctx.fillStyle='rgba(226,236,255,.9)'; ctx.fillRect(x+4,y+4,(bw-8)*hf*Math.min(1,b.shield/900),4); }
  ctx.fillStyle='#7a3d10'; ctx.fillRect(x+4,y+19,bw-8,6);
  ctx.fillStyle='#ffa02e'; ctx.fillRect(x+4,y+19,(bw-8)*Math.min(1,b.doom/12),6);
  ctx.font="'Pretendard Variable','Noto Sans KR',sans-serif"; ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillStyle='#ffe08a'; ctx.fillText('💀 부활한 왕',x+8,y+9);
  ctx.textAlign='right'; ctx.fillStyle='#fff'; ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';ctx.strokeText(Math.ceil(b.hp)+' / '+b.maxHp,x+bw-8,y+9);ctx.fillText(Math.ceil(b.hp)+' / '+b.maxHp,x+bw-8,y+9);
  ctx.textAlign='left'; ctx.fillStyle='#ffd7a8'; ctx.fillText('파멸기 '+Math.min(12,b.doom).toFixed(1)+'s',x+8,y+25);
  ctx.restore();
}

/* ---------- v80: P6 명예의 전당 ---------- */
function __raProfName(){ try{
  var ks=['ra_prof_name','ra_profile_name','ra_pf_name'];   /* v418b: 중첩 배열 버그 수복 — getItem(배열)이 실패해 항상 폴백 '지휘관'이던 것 */
  for(var i=0;i<ks.length;i++){ var v=localStorage.getItem(ks[i]); if(v) return v; }
  try{ var __pd=JSON.parse(localStorage.getItem('ra_profiles_v1')||'null'); if(__pd&&__pd.active) return __pd.active; }catch(__pe){}   /* v427 */
  var pk='ra_prof_v1'; if(pk){ var o=JSON.parse(localStorage.getItem(pk)||'null');
    if(Array.isArray(o)){ var act=o.filter(function(x){return x&&x.active;})[0]||o[o.length-1]; if(act&&(act.name||act.nick)) return act.name||act.nick; }
    else if(o&&typeof o==='object'){ for(var k2 in o){ if(o[k2]&&o[k2].name) return o[k2].name; } } }
}catch(e){} return '지휘관'; }
const HOF_KEY='ra_hof_v1';
function hofLoad(){ try{ const a=JSON.parse(localStorage.getItem(HOF_KEY)||'[]'); if(!Array.isArray(a)) return []; return a.filter(function(e){ return e&&typeof e.s==='number'&&isFinite(e.s); }).slice(0,5); }catch(e){ return []; } }
function hofSave(a){ try{ localStorage.setItem(HOF_KEY,JSON.stringify(a)); }catch(e){} }
function hofRecord(sc){ try{ if(typeof sc!=='number'||!isFinite(sc)||sc<=0) return; const a=hofLoad(); a.push({ n:__raProfName(), s:Math.round(sc), w:(S.winner==='blue')?1:0, d:new Date().toLocaleDateString('ko-KR'), t:Date.now() }); a.sort(function(x,y){ return y.s-x.s||x.t-y.t; }); hofSave(a.slice(0,5)); }catch(e){} }
function fmtScore(n){ n=Math.round(n); return n.toLocaleString('ko-KR'); }   /* v345: 점수 표기 통일(1.4k→1,400) — 포디엄·행 일관 */
function renderHof(){ try{
  const a=hofLoad(), pod=document.getElementById('hof-pod'), rows=document.getElementById('hof-rows');
  if(!pod||!rows) return;
  const cell=function(ri){ const e=a[ri]; const rc=['','r1','r2','r3'][ri+1];
    if(!e) return '<div class="pod p'+(ri+1)+'"><div class="pod-rank '+rc+'">'+(ri+1)+'위</div><div class="pod-score">—</div><div class="pod-date">기록 없음</div></div>';
    return '<div class="pod p'+(ri+1)+'"><div class="pod-rank '+rc+'">'+(ri+1)+'위</div><div class="pod-name">'+(e.n||__raProfName())+'</div><div class="pod-score">'+fmtScore(e.s)+'</div><div class="pod-date">'+e.d+(e.w?' 🏆':'')+'</div></div>'; };
  pod.innerHTML=cell(1)+cell(0)+cell(2);
  rows.innerHTML=a.slice(3).map(function(e,i){ return '<div class="hof-row"><span class="hr-rank">'+(i+4)+'위</span><span class="hr-name">'+(e.n||__raProfName())+'</span><span class="hr-score">'+fmtScore(e.s)+'</span><span class="hr-date">'+e.d+(e.w?' 🏆':'')+'</span></div>'; }).join('')||(a.length?'':'<div class="hof-empty">아직 기록이 없습니다 — 전투에서 최고 스코어를 남겨 보세요!</div>');
}catch(e){} }
(function hofInit(){ let n=0;
  const place=function(par,ref){ try{ const b=document.createElement('button'); b.id='btn-hof'; b.textContent='🏆 명예의 전당';
    b.onclick=function(){ renderHof(); const o=document.getElementById('overlay-hof'); if(o) o.classList.remove('hidden'); };
    par.insertBefore(b,ref); }catch(e){} };
  const tick=function(){ try{ const db=document.getElementById('btn-deck');
    if(db&&db.parentNode){ place(db.parentNode,db.nextSibling); return; }
    const host=document.querySelector('.t-hero'); if(host){ place(host,null); return; } }catch(e){}
    if(++n<40) setTimeout(tick,50); };
  setTimeout(tick,50);
  try{ const xh=document.getElementById('btn-hof-close');
    if(xh) xh.onclick=function(){ const o=document.getElementById('overlay-hof'); if(o) o.classList.add('hidden'); };
    const oh=document.getElementById('overlay-hof');
    if(oh) oh.addEventListener('click',function(ev){ if(ev.target===oh) oh.classList.add('hidden'); }); }catch(e){}
})();

/* ---------- 메인 루프 ---------- */
let last=performance.now();
/* v130: 줌인 2.5배 */
function raFocus(x,y,dur,v,force){   // v111: 카메라 포커스 단일 생성자 — x·y·t·dur·a·v 상시 보유(무좌표 포커스 원천 차단)
  if(!force&&(S.focusGap>0||S.focus)) return;
  S.focus={x:x||0,y:y||0,t:dur,dur:dur,a:0,v:(v&&!v.dead)?v:null};
}
function forceHomeCam(){   // v115: 초기 화면 상태 강제 복귀 — ⟲ 버튼·감시견 공용(즉시 스냅)
  S.focus=null; S.focusGap=0.8; S._hiAge=0;
  var hm=S._home||{x:W/2,y:H/2,z:1};
  if(S.cam){ S.cam.x=hm.x; S.cam.y=hm.y; S.cam.z=hm.z; }
}
function updateCam(dt){
  const c=S.cam||(S.cam={x:W/2,y:H/2,z:1});
  S._now=(S._now||0)+dt;
  if(S.focus){ const f=S.focus; f.t-=dt; f.a=(f.a||0)+dt;
    if(f.v){ if(f.v.dead){ f.v=null; } else { f.x=f.v.x*TILE; f.y=f.v.y*TILE; } }
    const __clash=!!(f.v&&!f.v.dead&&f.v.target); if(__clash) f.t=Math.max(f.t,0.35);   /* v175 P2: 교전 지속 중 만료 억제 — f.t 갱신(연령캡 유예, 감시견 3.5s 캡 유지) */
    if(f.t<=0||(!__clash&&f.a>(((f.dur)||1.6)+1.2))){ if(!(S.zHold>0)) S.zHold=1.0; S.zHold-=dt; if(S.zHold>0){ f.t=Math.max(f.t,0.0001); } else { S.zHold=0; S.focus=null; S.focusGap=2.2; } } }   // v111: 신 포커스 감시 — 단일 상태·전 필드 상시 보유·연령 하드캡(dur+1.2s) + v169: 복귀 전 줌 화면 1초 유지
  if(S.focusGap>0) S.focusGap-=dt; if(S._zSpot&&S._now>S._zSpot.exp) S._zSpot=null;   /* v175 */   // v91: 쿨다운 동안 1배 유지
  if(S.spellQuiet>0) S.spellQuiet-=dt;   // v118: 주문 진정 기간 감소
  if(c.z>1.05){ S._hiAge=(S._hiAge||0)+dt; if(S._hiAge>3.5){ S.focus=null; S.focusGap=1.0; S._hiAge=0; S._zSpot={x:c.x,y:c.y,exp:S._now+6}; }   /* v175: 해제 지점 기억 — 동일 교전 재점화 6s 억제(캡 3.5s 유지) */ } else S._hiAge=0;   // v112: 고정 감시견 — 5s 초과 줌인 지속 강제 해제
  const tgt=S.focus? {x:S.focus.x, y:S.focus.y, z:2.5} : {x:W/2,y:H/2,z:1};
  const k=1-Math.exp(-5.0*dt), kz=1-Math.exp(-3.2*dt);
  c.x=lerp(c.x,tgt.x,k); c.y=lerp(c.y,tgt.y,k); c.z=lerp(c.z,tgt.z,kz);
  const vw=VW/c.z, vh=VH/c.z;
  c.x=(vw>=W)?W/2:clamp(c.x,vw/2,W-vw/2); c.y=(vh>=H)?H/2:clamp(c.y,vh/2,H-vh/2);   // 아레나 밖 노출 방지
  var zc=document.getElementById('zoom-chip');
  if(!zc){ zc=document.createElement('div'); zc.id='zoom-chip';
    zc.style.cssText="z-index:61;font-family:var(--fd,'Pretendard Variable','Noto Sans KR',sans-serif);font-size:14px;font-weight:700;letter-spacing:-.3px;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.8);pointer-events:none;white-space:nowrap";
    var __tb=document.getElementById('topbar'); if(__tb){ __tb.insertBefore(zc, document.getElementById('btn-sound')); } else { var __sc=document.getElementById('arena-wrap'); if(__sc) __sc.appendChild(zc); } } try{ relayoutHud(); }catch(e){}   // v122: 칩 생성 직후 기둥 배치 반영
  var hb=document.getElementById('cam-home-btn');
  if(!hb){ hb=document.createElement('button'); hb.id='cam-home-btn'; hb.textContent='\u27F2'; hb.title='\uc908 \ud574\uc81c\u00b7\ud654\uba74 \uc6d0\uc0c1\ud0dc \ubcf5\uadc0';
    hb.style.cssText="z-index:61;font-family:var(--fd,'Pretendard Variable','Noto Sans KR',sans-serif);font-size:15px;font-weight:800;line-height:1;color:#FFD54F;background:rgba(18,24,43,.88);border:1px solid rgba(255,213,79,.55);border-radius:9px;padding:5px 9px;cursor:pointer;pointer-events:auto";
    hb.addEventListener('click',function(){ ensureAudio(); forceHomeCam(); });
    var __tb2=document.getElementById('topbar'); if(__tb2){ __tb2.insertBefore(hb, document.getElementById('btn-sound')); } else { var __aw2=document.getElementById('arena-wrap'); if(__aw2) __aw2.appendChild(hb); } }
  hb.classList.toggle('hidden',!(c.z>1.05));   // v115: \uc908\uc778 \uc911\uc5d0\ub9cc \uc6d0\uc0c1\ubcf5\uadc0 \ubc84\ud2bc \ub178\ucd9c
  if(zc.__v==null||Math.abs(zc.__v-c.z)>0.009){ zc.__v=c.z; zc.textContent='🔍 '+c.z.toFixed(2)+'x'+(S.focus?(S.focus.v?' · 추적':' · 주시'):''); }
}
function loop(t){
  let dt=Math.min(0.05,(t-last)/1000); last=t; now=t/1000;
  const real=dt;
  if(S.slow>0){ S.slow-=real; dt=real*0.42; }   // 하이라이트 슬로모션
  try{ update(dt); }catch(e){}
  try{ updateCam(real); }catch(e){}   // v112: 카메라 예외 격리 — 루프 사망·프레임 영구 동결 차단
  try{ render(); }catch(e){}
  try{ ctx.setTransform(BSCALE,0,0,BSCALE,0,0); }catch(e){}   // v117: 프레임 말미 절대 변환 고정 — 렌더 예외로 save/restore 불균형이 남아도 누적되지 않음
  try{ syncHUD(); }catch(e){}   // v112: HUD 예외 격리

  requestAnimationFrame(loop);
}
buildCodex();   /* v194: 스탯·레벨 변경 시 도감 강제 동기화 */
function __syncCodex(){ try{ var sig=JSON.stringify(CARDS); for(const k of DECK) sig+='|'+k+':'+(window.__CARD_LV&&__CARD_LV[k]||0); if(window.__cxSig===sig) return; window.__cxSig=sig; var box=document.getElementById('codex'); if(box){ box.innerHTML=''; buildCodex(); } }catch(e){ } }
window.__syncCodex=__syncCodex; window.__qaCodex=function(){ try{ return DECK.length+':'+document.querySelectorAll('#codex .cx').length; }catch(e){ return 'n/a'; } };
$('#elixir-ticks').innerHTML='<i></i>'.repeat(9);
try{ var __st0=localStorage.getItem('ra_theme_v1'); if(__st0) document.querySelectorAll('.t-btn[data-theme]').forEach(function(x){ x.classList.toggle('sel',x.dataset.theme===__st0); }); }catch(e){}
document.querySelectorAll('.t-btn[data-theme]').forEach(b=>b.addEventListener('click',()=>{
  S.theme=b.dataset.theme; drawStatic();   // 지면·강 톤 재페인트
  document.querySelectorAll('.t-btn[data-theme]').forEach(x=>x.classList.toggle('sel',x===b)); try{ localStorage.setItem('ra_theme_v1',S.theme); }catch(e){}   /* v222 */
}));
window.__auto=new URLSearchParams(location.search).has('auto');
if(window.__auto) startMatch();
try{ var __rq=new URLSearchParams(location.search); var __rw=__rq.get('result');
  if(__rw){ S.winner=__rw; S.over=true; if(__rw==='blue'){ S.crowns={blue:2,red:1}; S.kills={blue:14,red:9}; S.deaths={blue:6,red:10}; S.spells={blue:4,red:3}; } S.t=95; showResult(); } }catch(e){}
requestAnimationFrame(loop);


/* v192: 덱 편성 화면 — 🎲 랜덤 선택(18종 풀 → 랜덤 8장 저장·재렌더) */
function __raSaveDeck(q){ localStorage.setItem(DECK_SLOTS[activeSlot()], JSON.stringify(q)); }
function __raAddRandomBtn(){
  var de=document.getElementById('deck-edit'); if(!de||document.getElementById('btn-deck-random')) return;
  var btn=document.createElement('button'); btn.id='btn-deck-random'; btn.textContent='🎲 랜덤';
  btn.style.cssText='flex:0 0 auto!important;height:42px!important;min-height:42px!important;max-height:42px!important;border-radius:12px;font-weight:800;background:linear-gradient(180deg,#2f6d4f,#1c4231);color:#d9fbe8;border:1.5px solid #63d69a';   /* v199b: 인라인 강제 — 시트 규칙 무시 환경 차단 */
  btn.onclick=function(){
    var q=shuffle([...DECK]).slice(0,10);   /* v414: 랜덤 버튼 10장 */
    try{ __raSaveDeck(q); }catch(e){ }
    var cur=document.getElementById('deck-edit'); if(cur) cur.remove();
    openDeckEditor();
    try{ toast('덱을 랜덤으로 구성했어요'); }catch(e){ }
  };
  var saveB=null; [].slice.call(de.querySelectorAll('button')).forEach(function(b){ if(/저장/.test(b.textContent||'')) saveB=b; });
  if(saveB&&saveB.parentNode){ var row=saveB.parentNode, closeB=de.querySelector('#dk-close');
    if(closeB&&closeB.parentNode!==row) row.appendChild(closeB);
    try{ row.style.display='grid'; row.style.gridTemplateColumns='repeat(3,1fr)'; row.style.gap='10px'; row.style.width='100%'; row.style.margin='14px 0 4px'; }catch(e){}
    saveB.parentNode.insertBefore(btn,saveB.nextSibling);
    [saveB,btn,closeB].forEach(function(b){ if(!b) return; b.style.height='42px'; b.style.minHeight='42px'; b.style.maxHeight='42px'; b.style.borderRadius='12px'; b.style.width='100%'; b.style.minWidth='0'; b.style.fontSize='13.5px'; });
  } else de.appendChild(btn);   /* v198: 랜덤 버튼 독립 행 — 저장행 3열 랩 비대칭 해소 */
}
(function(){ var orig=openDeckEditor;
  openDeckEditor=function(){ var r=orig.apply(this,arguments); try{ setTimeout(__raAddRandomBtn,40); }catch(e){ } return r; };
  setInterval(function(){ try{ __raAddRandomBtn(); }catch(e){ } },300);   /* v193: 재시도 보장 */
})();
