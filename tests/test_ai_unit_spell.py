#!/usr/bin/env python3
"""v876 — 적군 유닛(지원) 주문 랜덤 사용 게이트
① castSpellBase('tover') 는 파이어볼을 발사하지 않는다(폴백 오류 수복 회귀) · 일반 화염 주문 경로는 유지
② 적 AI: 손에 회복의 바람이 있고 피해 아군 2기 이상이면 랜덤하게 사용(0 < 선택 < 전체), 아니면 기존처럼 유닛 카드
③ 적 AI: 손에 시간 지배자·아군 밀집이면 랜덤하게 사용
④ 대상 없음(만혈·단일) → 지원 주문 미사용  ⑤ 엘릭서 부족 → 지원 주문 미선택
⑥ 회복의 바람 실효과: red 유닛 회복·blue 불변·healzone fx team=red·S.spells.red 증가
⑦ 시간 지배자 실효과: 반경 red 유닛 _hasteT=5·blue 불변·파이어볼 미발사
⑧ 지원 주문이 없는 손 → 기존 AOE(탱커→유성우) 선택 유지
"""
import asyncio, os
from playwright.async_api import async_playwright

BASE = os.environ.get('CARD_BASE') or 'http://127.0.0.1:4183/index.html'

SETUP = """()=>{
  units.length=0; fx.length=0; projs.length=0;
  spawnCard('knight','blue',9,10);
  spawnCard('knight','red',9,14.5); spawnCard('archers','red',9.6,15.0); spawnCard('musketeer','red',8.8,14.8);
  for(const u of units) u.spawnFx=0;
  return units.length;
}"""

T1_TOVER_CAST = """()=>{
  units.length=0; fx.length=0; projs.length=0;
  spawnCard('knight','red',9,14.5); for(const u of units) u.spawnFx=0;
  const p0=projs.length, f0=fx.length;
  castSpellBase('tover','red',9,15);
  const dpT=projs.length-p0, dfT=fx.length-f0;
  const p1=projs.length;
  castSpellBase('fireball','red',9,15);
  return {dpT, dfT, dpFire:projs.length-p1};
}"""

TRIAL = """(key)=>{
  const picks={}; let total=0;
  for(let i=0;i<200;i++){
    units.length=0; fx.length=0; projs.length=0;
    spawnCard('knight','blue',9,10);
    spawnCard('knight','red',9,14.5); spawnCard('archers','red',9.6,15.0); spawnCard('musketeer','red',8.8,14.8);
    for(const u of units){ u.spawnFx=0; if(u.team==='red') u.hp=Math.round(u.maxHp*0.5); }
    A.hand=[key,'knight','archers','musketeer']; A.queue=['giant','valk','wizard','minions'];
    A.elixir=15; A.timer=0; A._opened=1;
    try{ aiTick(0.02); }catch(e){ picks['ERR '+String(e).slice(0,40)]=(picks['ERR '+String(e).slice(0,40)]||0)+1; continue; }
    const used=A.queue[A.queue.length-1]; picks[used]=(picks[used]||0)+1; total++;
  }
  return {picks,total};
}"""

T_NO_TARGET = """()=>{
  const picks={}; let total=0;
  for(let i=0;i<80;i++){
    units.length=0; fx.length=0; projs.length=0;
    spawnCard('knight','blue',9,10);
    spawnCard('knight','red',9,14.5);                       // 만혈·단일 유닛
    for(const u of units) u.spawnFx=0;
    A.hand=['healwind','tover','knight','archers']; A.queue=['giant','valk','wizard','minions'];
    A.elixir=15; A.timer=0; A._opened=1;
    aiTick(0.02);
    const used=A.queue[A.queue.length-1]; picks[used]=(picks[used]||0)+1; total++;
  }
  return {picks,total};
}"""

T_ELIXIR = """()=>{
  let sp=0, handKept=0;
  for(let i=0;i<60;i++){
    units.length=0; fx.length=0; projs.length=0;
    spawnCard('knight','blue',9,10);
    spawnCard('knight','red',9,14.5); spawnCard('archers','red',9.6,15.0); spawnCard('musketeer','red',8.8,14.8);
    for(const u of units){ u.spawnFx=0; if(u.team==='red') u.hp=Math.round(u.maxHp*0.4); }
    A.hand=['healwind','tover','knight','archers']; A.queue=['giant','valk','wizard','minions'];
    A.elixir=1; A.timer=0; A._opened=1;
    const s0=S.spells.red||0;
    aiTick(0.02);
    if((S.spells.red||0)===s0) sp++;
    if(A.hand.includes('healwind')&&A.hand.includes('tover')) handKept++;
  }
  return {sp, handKept};
}"""

T_HEAL = """()=>{
  units.length=0; fx.length=0;
  spawnCard('knight','blue',9,10);
  spawnCard('knight','red',9,14.5); spawnCard('archers','red',9.6,15.0); spawnCard('musketeer','red',8.8,14.8);
  for(const u of units) u.spawnFx=0;
  for(const u of units){ if(u.team==='red') u.hp=Math.round(u.maxHp*0.4); }
  const blue=units.find(u=>u.team==='blue'), b0=blue.hp;
  const reds=units.filter(u=>u.team==='red').map(u=>({hp:u.hp,max:u.maxHp}));
  A.hand=['healwind','knight','archers','musketeer']; A.queue=['giant','valk','wizard','minions']; A.elixir=15;
  const sp0=S.spells.red||0;
  const ok=playCard(A,0,9,14.9);
  const after=units.filter(u=>u.team==='red').map(u=>Math.round(u.hp));
  return {ok:!!ok, spDelta:(S.spells.red||0)-sp0, heal:CARDS.healwind.heal,
          before:reds.map(r=>Math.round(r.hp)), max:reds.map(r=>r.max), after,
          blueDelta:Math.round(blue.hp-b0),
          hz:fx.filter(f=>f.kind==='healzone').map(f=>f.team)};
}"""

T_HASTE = """()=>{
  units.length=0; fx.length=0; projs.length=0;
  spawnCard('knight','red',9,14.5); spawnCard('archers','red',9.6,15.0); spawnCard('knight','blue',9,10);
  for(const u of units) u.spawnFx=0;
  const reds=units.filter(u=>u.team==='red'), blue=units.find(u=>u.team==='blue');
  A.hand=['tover','knight','archers','musketeer']; A.queue=['giant','valk','wizard','minions']; A.elixir=15;
  const fb0=projs.filter(p=>p.kind==='fireball').length;
  const ok=playCard(A,0,9,14.9);
  return {ok:!!ok, fb:projs.filter(p=>p.kind==='fireball').length-fb0,
          haste:reds.map(u=>u._hasteT||0), blueHaste:(blue._hasteT||0),
          spDelta:0, spellsRed:S.spells.red||0};
}"""

T_AOE = """()=>{
  const picks={};
  for(let i=0;i<40;i++){
    units.length=0; fx.length=0; projs.length=0;
    spawnCard('knight','blue',9,10);           // hp>=900 탱커
    for(const u of units) u.spawnFx=0;
    A.hand=['meteor','knight','archers','musketeer']; A.queue=['giant','valk','wizard','minions'];
    A.elixir=15; A.timer=0; A._opened=1;
    aiTick(0.02);
    const used=A.queue[A.queue.length-1]; picks[used]=(picks[used]||0)+1;
  }
  return picks;
}"""


async def main():
    fail = []
    def chk(cond, msg):
        if not cond: fail.append(msg)
        print(('PASS ' if cond else 'FAIL ') + msg)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        c = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block', has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = await c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        await pg.goto(BASE, wait_until='load'); await pg.wait_for_timeout(4200)
        await pg.evaluate("()=>{ try{ startMatch('classic'); }catch(e){} }"); await pg.wait_for_timeout(2600)

        r1 = await pg.evaluate(T1_TOVER_CAST)
        chk(r1['dpT'] == 0 and r1['dfT'] == 0, f"① castSpellBase('tover') 파이어볼 폴백 없음 {r1}")
        chk(r1['dpFire'] >= 1, f"① castSpellBase('fireball') 투사체 생성 경로 유지 {r1['dpFire']}")

        for key in ('healwind', 'tover'):
            r = await pg.evaluate(TRIAL, key)
            p = r['picks']; n = r['total']
            chk(p.get(key, 0) > 0, f"②③ AI {key} 사용 {p.get(key,0)}/{n} {p}")
            chk(p.get('knight', 0) > 0, f"②③ AI {key} 트라이얼에서 기존 유닛 선택도 유지 {p}")
            chk(not any(k.startswith('ERR') for k in p), f"②③ aiTick 예외 없음 {p}")

        rn = await pg.evaluate(T_NO_TARGET)
        chk(rn['picks'].get('healwind', 0) == 0 and rn['picks'].get('tover', 0) == 0,
            f"④ 대상 없음 → 지원 주문 미사용 {rn['picks']}")
        chk(rn['picks'].get('knight', 0) == rn['total'], f"④ 대신 유닛 카드 선택 {rn['picks']}")

        re_ = await pg.evaluate(T_ELIXIR)
        chk(re_['sp'] == 60 and re_['handKept'] == 60, f"⑤ 엘릭서 부족(1) → 지원 주문 미선택 {re_}")

        rh = await pg.evaluate(T_HEAL)
        chk(rh['ok'] and rh['spDelta'] == 1, f"⑥ playCard healwind 성공·S.spells.red +1 {rh}")
        diffs = [a - b for a, b in zip(rh['after'], rh['before'])]
        chk(all(0 < d <= rh['heal'] for d in diffs) and len(diffs) == 4 and sum(1 for d in diffs if d > 0) == 4,
            f"⑥ red 4기(궁수 2 포함) 전원 회복 (heal={rh['heal']} before={rh['before']} after={rh['after']})")
        chk(rh['blueDelta'] == 0, f"⑥ blue 유닛 불변 (delta={rh['blueDelta']})")
        chk(rh['hz'] and all(t == 'red' for t in rh['hz']), f"⑥ healzone fx team=red {rh['hz']}")

        rt = await pg.evaluate(T_HASTE)
        chk(rt['ok'] and all(h == 5 for h in rt['haste']), f"⑦ tover red 2기 _hasteT=5 {rt['haste']}")
        chk(rt['blueHaste'] == 0, f"⑦ tover 반경 밖 blue 불변 {rt['blueHaste']}")
        chk(rt['fb'] == 0, f"⑦ tover 시 파이어볼 미발사 {rt['fb']}")
        chk(rt['spellsRed'] >= 1, f"⑦ S.spells.red 집계 {rt['spellsRed']}")

        ra = await pg.evaluate(T_AOE)
        chk(ra.get('meteor', 0) == 40, f"⑧ 지원 주문 없는 손: 탱커 위협 → 유성우 선택 {ra}")
        chk(not errs, f"페이지 오류 없음 {errs[:3]}")
        await b.close()

    if fail:
        print('AI_UNIT_SPELL:FAIL')
        raise SystemExit(1)
    print('AI_UNIT_SPELL:OK')


def test_ai_unit_spell():
    asyncio.run(main())
