#!/usr/bin/env python3
"""명예의 전당 배경/버튼 아트 계측 (v803 5회 검증용)
사용: python3 scripts/hof_art.py <round>
"""
import asyncio, json, os, sys, statistics
from PIL import Image
from playwright.async_api import async_playwright

ROUND = sys.argv[1] if len(sys.argv) > 1 else 'a1'
EMPTY = os.environ.get('EMPTY') == '1'
BASE = 'http://127.0.0.1:4183/index.html'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'shots')
os.makedirs(OUT, exist_ok=True)
SEED = json.dumps([{"n":"붉은사자","s":1284500,"w":1,"d":"2026.12.11","t":1},
 {"n":"지휘관","s":982300,"w":1,"d":"2026.12.10","t":2},
 {"n":"서리검객","s":764200,"w":0,"d":"2026.12.09","t":3},
 {"n":"황금왕관","s":512900,"w":1,"d":"2026.12.08","t":4},
 {"n":"심연사냥꾼","s":301400,"w":0,"d":"2026.12.07","t":5}], ensure_ascii=False)

MEAS = """()=>{
  const card=document.querySelector('#overlay-hof .hof-card'); if(!card) return {err:'no card'};
  const cs=getComputedStyle(card), oh=document.getElementById('overlay-hof'), os_=getComputedStyle(oh);
  const R=e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),b:Math.round(r.bottom)};};
  const cr=R(card);
  const kid=s=>{const e=card.querySelector(s); return e?{...R(e),art:/url\\(/.test(getComputedStyle(e).backgroundImage),
    clip:e.scrollWidth>e.clientWidth+2, txt:(e.textContent||'').trim().slice(0,16)}:null;};
  const rows=[...card.querySelectorAll('#hof-rows .hof-row')].map(r=>({...R(r),art:/url\\(/.test(getComputedStyle(r).backgroundImage)}));
  // 배경 아트 URL 적용 여부·레이어 수
  const layers=(cs.backgroundImage.match(/url\\(/g)||[]).length;
  return {vw:innerWidth, vh:innerHeight, card:cr,
    fits: cr.y>=-1 && cr.b<=innerHeight+1 && cr.x>=-1 && (cr.x+cr.w)<=innerWidth+1,
    ovY: card.scrollHeight-card.clientHeight,
    bg:{layers, url:/ra_hof_panel/.test(cs.backgroundImage), size:cs.backgroundSize, pos:cs.backgroundPosition,
        color:cs.backgroundColor, border:cs.borderTopWidth+' '+cs.borderTopColor, radius:cs.borderRadius,
        shadowCount:(cs.boxShadow||'').split('rgba').length-1},
    overlay:{bg:(os_.backgroundImage||'').slice(0,60), layers:(os_.backgroundImage.match(/gradient/g)||[]).length, color:os_.backgroundColor},
    title:kid('.hof-title'), sub:kid('.hof-sub'), close:kid('#btn-hof-close'),
    pods:[...card.querySelectorAll('#hof-pod .pod')].map(p=>{const r=R(p);
      return {...r, art:/url\\(/.test(getComputedStyle(p).backgroundImage),
        txtClip:(()=>{let mb=0;const pr=p.getBoundingClientRect();
          p.querySelectorAll('.pod-rank,.pod-name,.pod-score,.pod-date').forEach(e=>{const b=e.getBoundingClientRect(); if(b.bottom>mb) mb=b.bottom;});
          return Math.round((mb-(pr.bottom-1))*10)/10;})()};}),
    rows, podArt:[...card.querySelectorAll('#hof-pod .pod')].filter(p=>/url\\(/.test(getComputedStyle(p).backgroundImage)).length,
    rowArt:rows.filter(r=>r.art).length, rowChip:[...card.querySelectorAll('.hr-rank')].filter(e=>/url\\(/.test(getComputedStyle(e).backgroundImage)).length,
    empty: !!card.querySelector('.hof-empty')};}"""


def strips(path):
    """카드 캡처에서 (좌/우/상단 테두리 밴드 밝기 분산) vs (중앙 텍스트 영역 평균) 측정"""
    im = Image.open(path).convert('L'); w, h = im.size; px = im.load()
    def stat(x0, y0, x1, y1):
        vals = [px[x, y] for y in range(y0, y1, 2) for x in range(x0, x1, 2)]
        return (round(statistics.mean(vals), 1), round(statistics.pstdev(vals), 1),
                round(100.0 * sum(1 for v in vals if v > 90) / max(1, len(vals)), 1))
    band = max(6, int(w * 0.05))
    edge = [stat(0, int(h*0.2), band, int(h*0.8)), stat(w-band, int(h*0.2), w, int(h*0.8)), stat(int(w*0.2), 0, int(w*0.8), int(h*0.05))]
    center = stat(int(w*0.28), int(h*0.34), int(w*0.72), int(h*0.62))
    return {'edge': edge, 'center': center,
            'edgeBright': round(statistics.mean([e[2] for e in edge]), 1),
            'edgeVar': round(statistics.mean([e[1] for e in edge]), 1)}


async def main():
    out = {}
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        for w, h in [(390, 844), (360, 601), (320, 568)]:
            c = await b.new_context(viewport={'width': w, 'height': h}, service_workers='block', has_touch=True, is_mobile=True, device_scale_factor=2)
            if not EMPTY:
                await c.add_init_script("try{localStorage.setItem('ra_hof_v1', %s);}catch(e){}" % json.dumps(SEED))
            pg = await c.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
            await pg.goto(BASE, wait_until='load'); await pg.wait_for_timeout(3600)
            pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
            await pg.click('#btn-hof'); await pg.wait_for_timeout(900)
            m = await pg.evaluate(MEAS)
            m['errs'] = errs[:2]
            shot = f'{OUT}/{ROUND}_{w}.png'
            await pg.screenshot(path=shot)
            cr = m.get('card') or {}
            if cr:
                im = Image.open(shot)
                s = 2
                im.crop((cr['x']*s, cr['y']*s, (cr['x']+cr['w'])*s, (cr['b'])*s)).save(f'{OUT}/{ROUND}_{w}_card.png')
                m['pix'] = strips(f'{OUT}/{ROUND}_{w}_card.png')
            m['shot'] = shot
            out[w] = m
            print('M ' + json.dumps(m, ensure_ascii=False))
            await c.close()
        await b.close()
    ok = all(v.get('bg', {}).get('layers', 0) >= 1 and v.get('bg', {}).get('url') and v.get('fits') and v.get('ovY', 1) == 0
             and v.get('podArt') == 3 and v.get('rowArt', 0) >= 0 and not v.get('errs') for v in out.values())
    print('HOF_ART_BASE:' + ('OK' if ok else 'FAIL'))
    sys.exit(0 if ok else 1)

asyncio.run(main())
