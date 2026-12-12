#!/usr/bin/env python3
"""프로필 화면 캡처 + 정렬 계측 (v795 반복 검증용)
사용: python3 scripts/prof_shot.py <round> [width] [height]
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

ROUND = sys.argv[1] if len(sys.argv) > 1 else 'r1'
W = int(sys.argv[2]) if len(sys.argv) > 2 else 390
H = int(sys.argv[3]) if len(sys.argv) > 3 else 844
BASE = os.environ.get('BASE', 'http://127.0.0.1:4183/index.html')
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'shots')
os.makedirs(OUT, exist_ok=True)

MEAS = """()=>{
  const R = e => { if(!e) return null; const r = e.getBoundingClientRect();
    return {x:Math.round(r.left*10)/10, y:Math.round(r.top*10)/10, w:Math.round(r.width*10)/10, h:Math.round(r.height*10)/10,
            r:Math.round(r.right*10)/10, b:Math.round(r.bottom*10)/10}; };
  const ov = document.getElementById('overlay-profile'); if(!ov) return {err:'no overlay'};
  const p = ov.querySelector('.pa-panel'); if(!p) return {err:'no panel'};
  const px = getComputedStyle(p);
  const tiles = [...p.querySelectorAll('.pa-tile')].map(t=>({r:R(t), k:(t.querySelector('.k')||{}).textContent||'', v:(t.querySelector('.v')||{}).textContent||''}));
  const rows = [...p.querySelectorAll('.pa-row')].map(t=>({r:R(t), nm:(t.querySelector('.pa-rname')||{}).textContent||''}));
  const hero = p.querySelector('.pa-hero'), himg = p.querySelector('.pa-heroArt');
  const fn = e => { if(!e) return null; const s = getComputedStyle(e); return {ff:s.fontFamily.split(',')[0], fs:s.fontSize, fw:s.fontWeight, col:s.color, bg:s.backgroundImage.slice(0,44)}; };
  const over = [...p.querySelectorAll('*')].filter(e=>e.scrollWidth > e.clientWidth+2).length;
  return {
    vw:innerWidth, vh:innerHeight,
    panel: R(p), panelStyle:{maxH:px.maxHeight, pad:px.padding, br:px.borderRadius, bg:px.backgroundImage.slice(0,50), border:px.borderTop,
                             scroll:p.scrollHeight>p.clientHeight+2, sh:p.scrollHeight, ch:p.clientHeight},
    hero: R(hero), heroImg: himg?{nw:himg.naturalWidth, nh:himg.naturalHeight, fit:getComputedStyle(himg).objectFit}:null,
    title: fn(p.querySelector('.pa-title')), hname: fn(p.querySelector('.pa-hname')), hsub: fn(p.querySelector('.pa-hgrade')), head: fn(p.querySelector('.pa-head')),
    tileTxt: fn(p.querySelector('.pa-tile .k')), tileVal: fn(p.querySelector('.pa-tile .v')),
    apply: R(p.querySelector('#pa-apply')), applyBg: fn(p.querySelector('#pa-apply')),
    tiles, rows,
    tileGapX: tiles.length>1 ? Math.round((tiles[1].r.x-(tiles[0].r.x+tiles[0].r.w))*10)/10 : null,
    tileGapY: tiles.length>3 ? Math.round((tiles[3].r.y-(tiles[0].r.y+tiles[0].r.h))*10)/10 : null,
    rowGap: rows.length>1 ? Math.round((rows[1].r.y-(rows[0].r.y+rows[0].r.h))*10)/10 : null,
    innerOverflow: over,
    texts:[...p.querySelectorAll('.pa-title,.pa-hname,.pa-hgrade,.pa-tile .k,.pa-tile .v,.pa-rname,.pa-rmeta')].map(e=>({t:(e.textContent||'').trim().slice(0,14), clip:e.scrollWidth>e.clientWidth+2}))
  };}"""


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        c = await b.new_context(viewport={'width': W, 'height': H}, service_workers='block', has_touch=True, is_mobile=True)
        pg = await c.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:140]))
        await pg.goto(BASE, wait_until='load')
        await pg.wait_for_timeout(3400)
        await pg.evaluate("()=>{const b=document.getElementById('btn-profile'); if(b) b.click();}")
        await pg.wait_for_timeout(1100)
        m = await pg.evaluate(MEAS)
        m['errs'] = errs[:3]
        shot = os.path.join(OUT, f'{ROUND}_{W}x{H}_profile.png')
        await pg.screenshot(path=shot, full_page=False)
        m['shot'] = shot
        print(json.dumps(m, ensure_ascii=False))
        await b.close()


asyncio.run(main())
