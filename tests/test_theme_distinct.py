#!/usr/bin/env python3
"""v877 — 지도 테마 별칭 폐지(9지도 1:1) + 천공 정원 뇌운 테마 게이트
① 9개 지도 타일 각각 startMatch → S.theme == 타일 테마 · __mapTheme.key() == 기대 키(mapId → 테마)
② 별칭 폐지 소스 계약: g25 MID · index.html MID 에 sky:'ice'/tomb:'abyss'/dusk:'lava'/divine:'classic' 없음
③ THEMES.sky 뇌운 팔레트: ice 와 채널차 ≥ 60 · amb='rain'(눈 아님)
④ sky 지면·썸네일 재생성: ground_sky vs ground_ice · ra_map_sky vs ra_map_ice 평균채널차 ≥ 40
⑤ 존/원소 테이블 도달 가능: g13 ZONE sky=stormzone·tomb=rotzone·dusk=timewarp·divine=healzone, g54 THEME_ELEM sky=thunder·tomb=shadow·dusk=time
⑥ 4개 복원 지도(sky/tomb/dusk/divine) 실제 전투 1.4초 무오류
"""
import asyncio, os
from PIL import Image
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
BASE = os.environ.get('CARD_BASE') or 'http://127.0.0.1:4183/index.html'

TILES = ['classic', 'lava', 'ice', 'wasteland', 'abyss', 'sky', 'tomb', 'dusk', 'divine']
KEY = {'classic': 'royal', 'lava': 'lava', 'ice': 'frost', 'wasteland': 'waste', 'abyss': 'abyss',
       'sky': 'sky', 'tomb': 'tomb', 'dusk': 'dusk', 'divine': 'divine'}

PREP = """(i)=>{ localStorage.setItem('ra_map_v1',String(i)); localStorage.setItem('ra_diff_v1','0');
  localStorage.setItem('ra_map_clear_d0','8'); localStorage.setItem('ra_map_clear_d1','8'); localStorage.setItem('ra_map_clear_d2','8');
  const bs=[...document.querySelectorAll('.theme-row .t-btn')]; const tile=bs[i]?bs[i].dataset.theme:null;
  try{ if(bs[i]) bs[i].click(); }catch(e){}
  try{ S.over=true; }catch(e){}
  startMatch('classic');
  return {tile, theme:S.theme, key:(window.__mapTheme&&__mapTheme.key)?__mapTheme.key():null, name:(window.__raMapName?__raMapName():null), mapV1:localStorage.getItem('ra_map_v1')};
}"""

PAL = """()=>{ const T=(typeof THEMES==='object')?THEMES:null; if(!T||!T.sky||!T.ice) return {err:'no THEMES'};
  const hex=h=>{h=String(h).replace('#',''); return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];};
  const d=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);
  const s=T.sky, i=T.ice;
  return {diff:Math.round((d(hex(s.g1),hex(i.g1))+d(hex(s.g2),hex(i.g2))+d(hex(s.bush),hex(i.bush)))/3),
          ambSky:s.amb, ambIce:i.amb, g1:s.g1, g2:s.g2, bush:s.bush}; }"""


def mad(p1, p2):
    a = Image.open(p1).convert('RGB').resize((64, 64)); b = Image.open(p2).convert('RGB').resize((64, 64))
    pa = list(a.getdata()); pb = list(b.getdata())
    return sum(abs(x[i] - y[i]) for x, y in zip(pa, pb) for i in range(3)) / (len(pa) * 3)


async def main():
    fail = []
    def chk(cond, msg):
        if not cond: fail.append(msg)
        print(('PASS ' if cond else 'FAIL ') + msg)

    g25 = open(os.path.join(ARENA, 'js/g25-map-theme-sync.js'), encoding='utf-8').read()
    idx = open(os.path.join(ARENA, 'index.html'), encoding='utf-8').read()
    g13 = open(os.path.join(ARENA, 'js/g13-map-themes.js'), encoding='utf-8').read()
    g54 = open(os.path.join(ARENA, 'js/g54-weather-v868.js'), encoding='utf-8').read()

    chk(("sky:'sky'" in g25) and ("sky:'ice'" not in g25) and ("tomb:'tomb'" in g25) and ("dusk:'dusk'" in g25) and ("divine:'divine'" in g25),
        "② g25 MID 별칭 폐지(sky/tomb/dusk/divine 자기 테마)")
    chk(("sky:'sky',tomb:'tomb',dusk:'dusk',divine:'divine'" in idx) and ("sky:'ice',tomb:'abyss'" not in idx),
        "② index.html 다음스테이지 MID 별칭 폐지")
    chk("sky:'stormzone'" in g13 and "tomb:'rotzone'" in g13 and "dusk:'timewarp'" in g13 and "divine:'healzone'" in g13,
        "⑤ g13 ZONE 4테마 정의")
    chk("sky:'thunder'" in g54 and "tomb:'shadow'" in g54 and "dusk:'time'" in g54, "⑤ g54 THEME_ELEM 4테마 정의")
    chk("sky:{n:10,c:'rgba(255,238,150,.55)'" in g13, "③ g13 PCFG sky 번개 불티 설정")

    gd = mad(os.path.join(ARENA, 'assets/ground_sky.webp'), os.path.join(ARENA, 'assets/ground_ice.webp'))
    md = mad(os.path.join(ARENA, 'assets/ra_map_sky.webp'), os.path.join(ARENA, 'assets/ra_map_ice.webp'))
    chk(gd >= 40, f"④ ground_sky vs ground_ice 평균채널차 {gd:.1f} ≥ 40")
    chk(md >= 40, f"④ ra_map_sky vs ra_map_ice 평균채널차 {md:.1f} ≥ 40")
    for t in TILES:
        for f in (f'assets/ground_{t}.webp', f'assets/ra_map_{t}.webp'):
            if not os.path.exists(os.path.join(ARENA, f)): chk(False, f"④ 에셋 누락 {f}")

    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        c = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block', has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = await c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        await pg.goto(BASE, wait_until='load'); await pg.wait_for_timeout(4200)

        pal = await pg.evaluate(PAL)
        chk(pal.get('err') is None and pal['diff'] >= 60, f"③ THEMES.sky vs ice 팔레트 채널차 {pal}")
        chk(pal.get('ambSky') == 'rain', f"③ THEMES.sky amb='rain' (현재 {pal.get('ambSky')})")

        for i, t in enumerate(TILES):
            r = await pg.evaluate(PREP, i)
            await pg.wait_for_timeout(1400 if t in ('sky', 'tomb', 'dusk', 'divine') else 350)
            chk(r['tile'] == t and r['theme'] == t and r['key'] == KEY[t],
                f"① {i} {t} → theme={r['theme']} key={r['key']} name={r['name']} (기대 {t}/{KEY[t]})")
            if t == 'sky':
                await pg.screenshot(path=os.path.join(ROOT, 'shots/v877_sky_battle.png'))
            await pg.evaluate("()=>{ try{ S.over=true; }catch(e){} }")

        chk(not errs, f"⑥ 9지도 전투 무오류 (errs={errs[:3]})")
        await b.close()

    if fail:
        print('THEME_DISTINCT:FAIL'); raise SystemExit(1)
    print('THEME_DISTINCT:OK')


def test_theme_distinct():
    asyncio.run(main())
