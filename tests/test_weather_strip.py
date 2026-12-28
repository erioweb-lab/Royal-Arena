#!/usr/bin/env python3
"""v875 — 날씨 효과 슬림 스트립(시안 C) 게이트
① 전투 전 숨김 · 매치 시작 직후 표시  ② 약 5초 후 자동 숨김
③ __raWeatherSet 변경: 4날씨 문구(WDMG 최대▲/최소▼ · WMOVE 지상/중형/비행, 맑음 이동 생략) + 5초 후 숨김
④ 칩(#ra-weather-chip) 탭 → 재표시, 5초 내 재탭 → 연장, 이후 숨김  ⑤ 칩 접근성 속성
⑥ 390·360 좌표: 뷰포트 내 · 상단바(≤36) 아래 · 약점칩(≥64) 위 · 겹침 0 · 넘침 0 · 높이 24
"""
import asyncio, os
from playwright.async_api import async_playwright

BASE = os.environ.get('CARD_BASE') or 'http://127.0.0.1:4183/index.html'

EXPECT = {
    'clear': {'atk': [('화염', '1.15'), ('냉기', '0.85')], 'mov': None},
    'rain':  {'atk': [('번개', '1.50'), ('화염', '0.50')], 'mov': ['0.87', '0.80', '0.93']},
    'cold':  {'atk': [('냉기', '1.40'), ('화염', '0.70')], 'mov': ['0.84', '0.78', '0.90']},
    'fog':   {'atk': [('망령', '1.30'), ('신성', '0.80')], 'mov': ['0.92', '0.88', '0.86']},
}

STATE = """()=>{const e=document.getElementById('ra-weather-strip');
  if(!e) return {there:false, disp:'none', txt:'', h:0};
  const cs=getComputedStyle(e); const r=e.getBoundingClientRect();
  return {there:true, disp:cs.display, txt:(e.innerText||'').replace(/\\s+/g,' ').trim(), h:Math.round(r.height)};}"""

GEO = """()=>{const e=document.getElementById('ra-weather-strip'); const r=e.getBoundingClientRect(); const vw=innerWidth;
  const ids=['timer','ra-weather-chip','camera-zoom-out','camera-status','camera-zoom-in','camera-settings','btn-sound','ra-aff-chip'];
  const ov=[]; for(const id of ids){ const x=document.getElementById(id); if(!x) continue; const q=x.getBoundingClientRect(); if(q.width<=0||q.height<=0) continue;
    const ox=Math.min(r.right,q.right)-Math.max(r.left,q.left), oy=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top); if(ox>0&&oy>0) ov.push([id,Math.round(ox),Math.round(oy)]); }
  return {l:Math.round(r.left),t:Math.round(r.top),rr:Math.round(r.right),b:Math.round(r.bottom),h:Math.round(r.height),vw,sw:e.scrollWidth,cw:e.clientWidth,ov,
          disp:getComputedStyle(e).display, txt:(e.innerText||'').replace(/\\s+/g,' ').trim()};}"""


def chk(fail, cond, msg):
    if not cond:
        fail.append(msg)
    print(('PASS ' if cond else 'FAIL ') + msg)


async def main():
    fail = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        c = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block', has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = await c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        await pg.goto(BASE, wait_until='load'); await pg.wait_for_timeout(4200)
        st = await pg.evaluate(STATE)
        chk(fail, st['disp'] == 'none', f"전투 전 스트립 숨김 (disp={st['disp']})")

        await pg.evaluate("()=>{ try{ startMatch('classic'); }catch(e){} }")
        await pg.wait_for_timeout(2600)
        st = await pg.evaluate(STATE)
        chk(fail, st['disp'] == 'flex' and st['h'] == 24, f"매치 시작 직후 표시 (disp={st['disp']} h={st['h']})")
        chk(fail, '공격' in st['txt'], f"매치 시작 문구 (txt={st['txt'][:70]})")

        await pg.wait_for_timeout(3200)   # 시작 후 약 5.8초
        st = await pg.evaluate(STATE)
        chk(fail, st['disp'] == 'none', f"약 5초 후 자동 숨김 (disp={st['disp']})")

        for w in ('rain', 'cold', 'fog', 'clear'):
            await pg.evaluate("(w)=>window.__raWeatherSet(w,false)", w)
            await pg.wait_for_timeout(350)
            st = await pg.evaluate(STATE); txt = st['txt']; e = EXPECT[w]
            chk(fail, st['disp'] == 'flex', f"{w}: 변경 직후 표시")
            for nm, val in e['atk']:
                chk(fail, (nm + ' ' + val) in txt, f"{w}: 공격 {nm} {val} (txt={txt[:80]})")
            if e['mov']:
                chk(fail, ('이동' in txt) and all(v in txt for v in e['mov']) and ('지상' in txt) and ('중형' in txt) and ('비행' in txt),
                    f"{w}: 이동 {e['mov']} (txt={txt[:80]})")
            else:
                chk(fail, '이동' not in txt, f"{w}: 맑음 이동 그룹 생략 (txt={txt[:80]})")

        await pg.wait_for_timeout(5600)
        st = await pg.evaluate(STATE)
        chk(fail, st['disp'] == 'none', f"마지막 변경 후 5초 경과 → 숨김 (disp={st['disp']})")

        aria = await pg.evaluate("()=>{const e=document.getElementById('ra-weather-chip'); return {role:e&&e.getAttribute('role'), tab:e&&e.getAttribute('tabindex'), al:e&&e.getAttribute('aria-label')}}")
        chk(fail, aria.get('role') == 'button' and aria.get('tab') == '0' and bool(aria.get('al')), f"칩 접근성 속성 {aria}")

        await pg.locator('#ra-weather-chip').click(); await pg.wait_for_timeout(300)
        st = await pg.evaluate(STATE)
        chk(fail, st['disp'] == 'flex', f"칩 탭 → 재표시 (disp={st['disp']})")
        await pg.wait_for_timeout(3000)
        await pg.locator('#ra-weather-chip').click(); await pg.wait_for_timeout(2600)   # 재탭 +2.6s (첫 탭 +5.9s)
        st = await pg.evaluate(STATE)
        chk(fail, st['disp'] == 'flex', f"5초 내 재탭 → 연장 표시 (disp={st['disp']})")
        await pg.wait_for_timeout(2700)   # 재탭 +5.3s
        st = await pg.evaluate(STATE)
        chk(fail, st['disp'] == 'none', f"재탭 후 5초 경과 → 숨김 (disp={st['disp']})")
        chk(fail, not errs, f"콘솔 에러 0 {errs[:2]}")
        await c.close()

        async def geo(w, h):
            c2 = await b.new_context(viewport={'width': w, 'height': h}, service_workers='block', has_touch=True, is_mobile=True, device_scale_factor=2)
            p2 = await c2.new_page()
            await p2.goto(BASE, wait_until='load'); await p2.wait_for_timeout(4200)
            await p2.evaluate("()=>{ try{ startMatch('classic'); }catch(e){} }"); await p2.wait_for_timeout(2600)
            await p2.evaluate("()=>{ try{ window.__raWeatherSet('rain',false); }catch(e){} }"); await p2.wait_for_timeout(400)
            g = await p2.evaluate(GEO)
            await c2.close(); return g

        for tag, w, h in (('390', 390, 844), ('360', 360, 600)):
            g = await geo(w, h)
            chk(fail, g['disp'] == 'flex', f"{tag}: rain 스트립 표시")
            chk(fail, g['l'] >= 0 and g['rr'] <= g['vw'], f"{tag}: 뷰포트 내 ({g['l']}..{g['rr']}/{g['vw']})")
            chk(fail, g['t'] >= 37 and g['b'] <= 63, f"{tag}: 상단바 아래·약점칩 위 ({g['t']}..{g['b']})")
            chk(fail, not g['ov'], f"{tag}: 겹침 없음 ({g['ov']})")
            chk(fail, g['sw'] <= g['cw'] + 1, f"{tag}: 넘침 없음 ({g['sw']}/{g['cw']})")
            chk(fail, g['h'] == 24, f"{tag}: 높이 24 ({g['h']})")
        await b.close()

    if fail:
        print('WEATHER_STRIP:FAIL')
        raise SystemExit(1)
    print('WEATHER_STRIP:OK')


def test_weather_strip():
    asyncio.run(main())
