#!/usr/bin/env python3
"""프로필 버튼 아트 계측 + 캡처 (v797 반복 검증용)
사용: python3 scripts/btn_shot.py <round> [w] [h]
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

ROUND = sys.argv[1] if len(sys.argv) > 1 else 'b1'
W = int(sys.argv[2]) if len(sys.argv) > 2 else 390
H = int(sys.argv[3]) if len(sys.argv) > 3 else 844
BASE = os.environ.get('BASE', 'http://127.0.0.1:4183/index.html')
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'shots')
os.makedirs(OUT, exist_ok=True)

MEAS = """()=>{
  const R = e => { if(!e) return null; const r = e.getBoundingClientRect();
    return {x:Math.round(r.left*10)/10, y:Math.round(r.top*10)/10, w:Math.round(r.width*10)/10, h:Math.round(r.height*10)/10}; };
  const p = document.querySelector('#overlay-profile .pa-panel'); if(!p) return {err:'no panel'};
  const pick = ids => ids.map(id => { const b = p.querySelector('#'+id); if(!b) return {id, miss:true};
    const s = getComputedStyle(b); const br = b.getBoundingClientRect();
    return {id, r:R(b), bgImg:s.backgroundImage.slice(0,70), bgSize:s.backgroundSize, bgPos:s.backgroundPosition,
            br:s.borderTopWidth+' '+s.borderTopColor, rd:s.borderRadius, col:s.color, fs:s.fontSize, ff:s.fontFamily.split(',')[0],
            txt:(b.textContent||'').trim().slice(0,12),
            clipX:b.scrollWidth>b.clientWidth+2, clipY:b.scrollHeight>b.clientHeight+2,
            hit: (()=>{ const el = document.elementFromPoint(br.left+br.width/2, br.top+br.height/2); return el===b||b.contains(el); })() };
  });
  const btns = [...p.querySelectorAll('button')];
  const noArt = btns.filter(b=>{const s=getComputedStyle(b); return !/url\(/.test(s.backgroundImage);}).map(b=>b.id||b.textContent.trim().slice(0,8));
  const heights = btns.map(b=>Math.round(b.getBoundingClientRect().height));
  return {
    vw:innerWidth, vh:innerHeight, n:btns.length,
    main: pick(['pa-apply','pa-new','pa-newok','pa-renameok','pa-reset','pa-undo','pa-del','pa-close']),
    noArt, heights, distinctH:[...new Set(heights)].sort((a,b)=>a-b),
    panel:R(p)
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
        await pg.wait_for_timeout(1200)
        m = await pg.evaluate(MEAS)
        m['errs'] = errs[:3]
        shot = os.path.join(OUT, f'{ROUND}_{W}x{H}_buttons.png')
        await pg.screenshot(path=shot)
        m['shot'] = shot
        print(json.dumps(m, ensure_ascii=False))
        await b.close()


asyncio.run(main())
