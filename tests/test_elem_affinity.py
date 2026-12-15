#!/usr/bin/env python3
"""v806: 원소 상성(Damage Affinity) 검증 — 기획서 §5.3 예시값 + 실제 dealDamage 경유 배율
게이트에 포함되지 않는 독립 검증 스크립트(run_gates.sh 에 추가 시 자동 실행).
사용: python3 tests/test_elem_affinity.py
"""
import asyncio, os, sys, statistics
from playwright.async_api import async_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:4183/index.html')
ok = True


def chk(cond, label):
    global ok
    if not cond:
        ok = False
    print(('PASS ' if cond else 'FAIL ') + label)


PURE = """()=>{
  const M=window.__raAffMul; if(!M) return {err:'no api'};
  return {
    ice_fire: M('ice','fire'),      /* 냉기 → 화염 보스 = 1.5 */
    ice_ice:  M('ice','ice'),       /* 냉기 → 냉기 보스 = 0.6 */
    fire_ice: M('fire','ice'),      /* 화염 → 냉기 보스 = 1.5 */
    fire_fire:M('fire','fire'),     /* 화염 → 화염 보스 = 0.6 */
    phys_holy:M('physical','holy'), /* 물리 → 신성 = 1.2 */
    poison_holy:M('poison','holy'), /* 맹독 → 신성 = 1.5 */
    earth_shadow:M('earth','shadow'),
    thunder_earth:M('thunder','earth'),
    holy_time:M('holy','time'),
    neutral: M('ice','thunder'),
    wrapped: !!(window.dealDamage && window.dealDamage.__aff),
    bossElem: window.__raAffBossElem()
  };}"""

# 실제 dealDamage 경유 — 가짜 보스에 같은 피해를 원소만 바꿔 5회씩 주고 중앙값 비교
INTEG = """()=>{
  /* S 는 전역 렉시컬 바인딩일 수 있어 window.S 로만 판정하지 않는다. 보스 원소는 화염으로 고정해 결정론 확보 */
  const __saveB=window.__bossElemInfo; window.__bossElemInfo=function(){return {id:'burn',map:'lava'};};
  const mk=()=>({key:'boss',team:'red',isTower:false,isBoss:true,hp:1e9,maxHp:1e9,r:0.62,x:9,y:3.2,
                 shield:0,dead:false,slowT:0,stun:0,frozenT:0,burnT:0,rotT:0,warpT:0});
  const run=(srcKey)=>{
    const out=[];
    /* v838d: 원본 dealDamage 내부 크리티컬(12%+, dmg×2)이 중앙값을 오염시킨다.
       5표본 중 3개에만 크리가 떠도 중앙값이 2배가 되어 상성 비교(화염<물리)가 뒤집힌다.
       측정 구간에서 Math.random 을 고정해 크리를 배제한다(spell_aura 와 동일 조치). */
    const MR=Math.random;
    for(let i=0;i<5;i++){
      const e=mk(); const h0=e.hp;
      Math.random=function(){return 0.99;};
      try{ window.dealDamage(e, 100, 'blue', false, {key:srcKey}); }
      catch(err){ return {err:String(err).slice(0,60)}; }
      finally{ Math.random=MR; }
      out.push(Math.round(h0-e.hp));
    }
    out.sort((a,b)=>a-b);
    return {med:out[2], all:out};
  };
  const __out={ice:run('icem'), fire:run('wizard'), phys:run('knight'), bossElem: window.__raAffBossElem()};
  window.__bossElemInfo=__saveB; return __out;}"""


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        c = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block',
                                has_touch=True, is_mobile=True)
        pg = await c.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:140]))
        await pg.goto(BASE + '?qa=battle', wait_until='load')
        await pg.wait_for_timeout(7000)

        p = await pg.evaluate(PURE)
        if p.get('err'):
            chk(False, '원소 상성 API 로드 ' + str(p))
        else:
            chk(abs(p['ice_fire'] - 1.5) < 1e-9, '냉기→화염 1.5 (기획 §5.3)')
            chk(abs(p['ice_ice'] - 0.6) < 1e-9, '냉기→냉기 0.6 (저항)')
            chk(abs(p['fire_ice'] - 1.5) < 1e-9, '화염→냉기 1.5 (요청 예시)')
            chk(abs(p['fire_fire'] - 0.6) < 1e-9, '화염→화염 0.6')
            chk(abs(p['phys_holy'] - 1.2) < 1e-9, '물리→신성 1.2')
            chk(abs(p['poison_holy'] - 1.5) < 1e-9, '맹독→신성 1.5')
            chk(abs(p['earth_shadow'] - 1.5) < 1e-9, '대지→망령 1.5')
            chk(abs(p['thunder_earth'] - 1.5) < 1e-9, '번개→대지 1.5')
            chk(abs(p['holy_time'] - 1.5) < 1e-9, '신성→시간 1.5')
            chk(p['neutral'] == 1.0, '냉기→번개 중립 1.0')
            chk(p['wrapped'] is True, 'dealDamage 래핑 활성')
            print('  bossElem=' + str(p['bossElem']))

        it = await pg.evaluate(INTEG)
        if it.get('err'):
            chk(False, '통합 검증 실행 ' + str(it))
        else:
            if it['ice'].get('err') or it['fire'].get('err') or it['phys'].get('err'):
                chk(False, 'dealDamage 호출 실패 ' + str(it))
            else:
                be = it['bossElem']
                print('  실측 피해(중앙값) ice=%s fire=%s phys=%s bossElem=%s'
                      % (it['ice']['med'], it['fire']['med'], it['phys']['med'], be))
                if be == 'fire':
                    chk(it['ice']['med'] > it['phys']['med'], '화염 보스: 냉기가 물리보다 강함')
                    chk(it['fire']['med'] < it['phys']['med'], '화염 보스: 화염이 물리보다 약함')
                elif be == 'ice':
                    chk(it['fire']['med'] > it['phys']['med'], '냉기 보스: 화염이 물리보다 강함')
                    chk(it['ice']['med'] < it['phys']['med'], '냉기 보스: 냉기가 물리보다 약함')
                else:
                    chk(True, '보스 원소 %s — 상대 비교 생략(중립)' % be)

        d = await pg.evaluate("()=>window.__raAffDiag?window.__raAffDiag():{err:'no diag'}")
        chk(d.get('wrapped') is True, '진단: 래핑')
        chk(d.get('chipRect') is None or (d['chipRect']['w'] > 40 and d['chipRect']['x'] >= 0),
            '진단: 약점 칩 배치 %s' % str(d.get('chipRect')))
        chk(len(errs) == 0, '콘솔 에러 0 %s' % errs[:2])
        await c.close()
        await b.close()
    print('ELEM_AFFINITY:' + ('OK' if ok else 'FAIL'))
    sys.exit(0 if ok else 1)


asyncio.run(main())
