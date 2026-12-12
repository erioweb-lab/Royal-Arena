#!/usr/bin/env python3
"""명예의 전당 아트 계측 + 캡처 (v801 반복 검증용)
사용: python3 scripts/hof_shot.py <round> [--empty]
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

ROUND = sys.argv[1] if len(sys.argv) > 1 else 'h1'
EMPTY = '--empty' in sys.argv
BASE = os.environ.get('BASE', 'http://127.0.0.1:4183/index.html')
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'shots')
os.makedirs(OUT, exist_ok=True)

SEED = json.dumps([
    {"n": "붉은사자", "s": 1284500, "w": 1, "d": "2026.12.11", "t": 1},
    {"n": "지휘관",   "s": 982300,  "w": 1, "d": "2026.12.10", "t": 2},
    {"n": "서리검객", "s": 764200,  "w": 0, "d": "2026.12.09", "t": 3},
    {"n": "황금왕관", "s": 512900,  "w": 1, "d": "2026.12.08", "t": 4},
    {"n": "심연사냥꾼","s": 301400, "w": 0, "d": "2026.12.07", "t": 5},
], ensure_ascii=False)

MEAS = """()=>{
  const card=document.querySelector('#overlay-hof .hof-card'); if(!card) return {err:'no card'};
  const R=e=>{ if(!e) return null; const r=e.getBoundingClientRect();
    return {x:Math.round(r.left*10)/10,y:Math.round(r.top*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10,b:Math.round(r.bottom*10)/10}; };
  const pods=[...card.querySelectorAll('#hof-pod .pod')].map(p=>{const s=getComputedStyle(p);
    const nm=p.querySelector('.pod-name'), sc=p.querySelector('.pod-score'), rk=p.querySelector('.pod-rank');
    return {cls:(p.className||'').replace('pod ',''),...R(p),art:/url\\(/.test(s.backgroundImage),size:s.backgroundSize,
      medal:(p.querySelector('.pa-medal')||{}).textContent||'-',
      clipX:p.scrollWidth>p.clientWidth+2, clipY:p.scrollHeight>p.clientHeight+2,
      name:nm?nm.textContent.trim():'-', score:sc?sc.textContent.trim():'-',
      rkClip: rk? rk.scrollWidth>rk.clientWidth+2 : false,
      nmClip: nm? nm.scrollWidth>nm.clientWidth+2 : false,
      txtClip: (()=>{const pr=p.getBoundingClientRect(); let mb=0;
        p.querySelectorAll('.pod-rank,.pod-name,.pod-score,.pod-date').forEach(e=>{const b=e.getBoundingClientRect(); if(b.bottom>mb) mb=b.bottom;});
        return Math.round((mb-(pr.bottom-1))*10)/10;})()};});
  const rows=[...card.querySelectorAll('#hof-rows .hof-row')].map(r=>{const s=getComputedStyle(r);const hr=r.querySelector('.hr-rank');
    return {...R(r),art:/url\\(/.test(s.backgroundImage),chip:hr?/url\\(/.test(getComputedStyle(hr).backgroundImage):false,
      clipX:r.scrollWidth>r.clientWidth+2,txt:r.textContent.replace(/\\s+/g,' ').trim().slice(0,34)};});
  const t=card.querySelector('.hof-title'), cl=document.getElementById('btn-hof-close'), cr=R(card);
  const cs=getComputedStyle(card);
  return {vw:innerWidth,vh:innerHeight,card:cr,
    cardFits: cr.y>=-1 && cr.b<=innerHeight+1 && cr.x>=-1 && (cr.x+cr.w)<=innerWidth+1,
    cardOverflowY: card.scrollHeight-card.clientHeight,
    title:{...R(t),art:/url\\(/.test(getComputedStyle(t).backgroundImage),clipY:t.scrollHeight>t.clientHeight+2,fs:getComputedStyle(t).fontSize},
    close:{...R(cl),art:/url\\(/.test(getComputedStyle(cl).backgroundImage),
      inside: R(cl) && R(cl).b<=cr.b+1 && R(cl).y>=cr.y-1},
    pods, rows, podArt:pods.filter(p=>p.art).length, medal:pods.filter(p=>p.medal!=='-').length,
    rowArt:rows.filter(r=>r.art).length, rowChip:rows.filter(r=>r.chip).length,
    clip: pods.filter(p=>p.clipX||p.clipY||p.rkClip||p.nmClip).length + rows.filter(r=>r.clipX).length,
    empty: !!card.querySelector('.hof-empty'), emptyIcon: !!card.querySelector('.pa-ice'),
    bgCard: cs.backgroundImage.slice(0,60) };}"""


async def one(b, w, h):
    c = await b.new_context(viewport={'width': w, 'height': h}, service_workers='block', has_touch=True, is_mobile=True)
    if not EMPTY:
        await c.add_init_script("try{localStorage.setItem('ra_hof_v1', %s);}catch(e){}" % json.dumps(SEED))
    pg = await c.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:140]))
    await pg.goto(BASE, wait_until='load')
    await pg.wait_for_timeout(3600)
    await pg.evaluate("()=>{const b=document.getElementById('btn-hof'); if(b) b.click();}")
    await pg.wait_for_timeout(1000)
    m = await pg.evaluate(MEAS)
    m['errs'] = errs[:3]
    tag = 'empty' if EMPTY else 'top'
    shot = os.path.join(OUT, f'{ROUND}_{tag}_{w}.png')
    await pg.screenshot(path=shot)
    m['shot'] = shot
    await c.close()
    return m


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        for w, h in [(390, 844), (360, 601), (320, 568)]:
            m = await one(b, w, h)
            print(w, 'x', h, json.dumps(m, ensure_ascii=False))
        await b.close()


asyncio.run(main())
