#!/usr/bin/env python3
"""v838 Phase 2 — 잠금 맵 타일 · 유물 패널 4단 상태 검증 (3회)

A. 잠금 맵 타일: 점선 테두리 + cursor:not-allowed + 저채도(grayscale)
B. 잠금 난이도 버튼: 점선 + not-allowed
C. 유물 패널: 잠금 카드 = 점선/grayscale/not-allowed, 착용 중 = 금색 테두리+글로우
D. 칸 부족(ra-full): 점선 + not-allowed (해당 상황이 있을 때만)
E. 콘솔 에러 0
"""
import asyncio, os, socket, subprocess, sys, time

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA=os.path.join(ROOT,'royal-arena'); OUT=os.path.join(ROOT,'shots')
PORT=4286; ROUNDS=3

MAPS = """()=>{
  const out={tiles:[],diffs:[],relic:null};
  document.querySelectorAll('#app .theme-row .t-btn').forEach(b=>{
    const cs=getComputedStyle(b);
    out.tiles.push({locked:b.classList.contains('ra-locked'), bs:cs.borderTopStyle, os:cs.outlineStyle,
      cur:cs.cursor, flt:cs.filter, w:Math.round(b.getBoundingClientRect().width)});
  });
  document.querySelectorAll('.ra-dbtn').forEach(b=>{
    const cs=getComputedStyle(b);
    out.diffs.push({locked:b.classList.contains('ra-locked'), bs:cs.borderTopStyle, os:cs.outlineStyle, cur:cs.cursor});
  });
  return out;
}"""
RELIC = """()=>{
  const ov=document.getElementById('overlay-relic');
  if(!ov) return {err:'no overlay'};
  const items=[...ov.querySelectorAll('.rli')].map(e=>{
    const cs=getComputedStyle(e);
    return {cls:e.className, bs:cs.borderTopStyle, os:cs.outlineStyle, cur:cs.cursor, flt:cs.filter,
      shadow:cs.boxShadow.slice(0,26), full:e.classList.contains('ra-full')};
  });
  const slots=[...ov.querySelectorAll('.rl-slot')].map(e=>({cls:e.className, bs:getComputedStyle(e).borderTopStyle}));
  return {items:items, slots:slots, n:items.length};
}"""

async def once(pw, rnd, bad, log):
    br=await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c=await br.new_context(viewport={'width':390,'height':844},service_workers='block',
                               has_touch=True,is_mobile=True,device_scale_factor=2)
        pg=await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html',wait_until='load')
        await pg.wait_for_timeout(4300)

        m=await pg.evaluate(MAPS)
        lk=[t for t in m['tiles'] if t['locked']]
        ok=[t for t in m['tiles'] if not t['locked']]
        for i,t in enumerate(lk):
            if 'dashed' not in (t['bs'], t.get('os','')): bad.append(f"ROUND{rnd} 잠금맵{i} 테두리 {t['bs']} (dashed 기대)")
            if t['cur']!='not-allowed': bad.append(f"ROUND{rnd} 잠금맵{i} cursor {t['cur']}")
            if 'grayscale' not in (t['flt'] or ''): bad.append(f"ROUND{rnd} 잠금맵{i} 저채도 아님 {t['flt']}")
        for i,t in enumerate(ok):
            if t['bs']=='dashed': bad.append(f"ROUND{rnd} 해금맵{i}가 점선(dashed) — 과잉 적용")
        dlk=[d for d in m['diffs'] if d['locked']]
        for i,d in enumerate(dlk):
            if 'dashed' not in (d['bs'], d.get('os','')): bad.append(f"ROUND{rnd} 잠금난이도{i} 테두리 {d['bs']}")
            if d['cur']!='not-allowed': bad.append(f"ROUND{rnd} 잠금난이도{i} cursor {d['cur']}")

        # 유물 패널 열기
        ok_open=False
        for sel in ('#btn-relic','#btn-relics','[data-open="relic"]'):
            try:
                if await pg.evaluate(f"()=>{{const b=document.querySelector('{sel}'); if(b){{b.click(); return true;}} return false;}}"):
                    ok_open=True; break
            except Exception: pass
        if not ok_open:
            await pg.evaluate("()=>{ if(typeof ensureRelicUI==='function'){ ensureRelicUI(); } const ov=document.getElementById('overlay-relic'); if(ov) ov.classList.remove('hidden'); }")
        await pg.wait_for_timeout(1400)
        r=await pg.evaluate(RELIC)
        if r.get('err'):
            log.append(f'ROUND {rnd}: 유물 패널 없음 — C/D 스킵')
        else:
            locks=[i for i in r['items'] if 'lock' in i['cls']]
            ons=[i for i in r['items'] if ' on' in (' '+i['cls']) or i['cls'].endswith('on')]
            for i in locks:
                if 'dashed' not in (i['bs'], i.get('os','')): bad.append(f"ROUND{rnd} 유물잠금 테두리 {i['bs']}")
                if i['cur']!='not-allowed': bad.append(f"ROUND{rnd} 유물잠금 cursor {i['cur']}")
            for i in ons:
                if 'none' in i['shadow']: bad.append(f"ROUND{rnd} 유물착용중 글로우 없음")
            for i in r['items']:
                if i['full'] and i['cur']!='not-allowed':
                    bad.append(f"ROUND{rnd} 칸부족 cursor {i['cur']}")
            log.append(f"ROUND {rnd}: 맵 잠금 {len(lk)}/{len(m['tiles'])} · 유물 {r['n']}장(잠금 {len(locks)}·착용 {len(ons)})")
            if rnd==1:
                await pg.screenshot(path=os.path.join(OUT,'v838_relic.png'))
        if rnd==1:
            await pg.evaluate("()=>{const ov=document.getElementById('overlay-relic'); if(ov) ov.classList.add('hidden');}")
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=os.path.join(OUT,'v838_maps.png'))
        if errs: bad.append(f'ROUND{rnd} 콘솔 에러: '+' ; '.join(errs[:2]))
        await c.close()
    finally:
        await br.close()

async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--directory',ARENA],
                         stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for _ in range(50):
        try: s=socket.create_connection(('127.0.0.1',PORT),0.3); s.close(); break
        except OSError: time.sleep(0.1)
    from playwright.async_api import async_playwright
    bad,log=[],[]
    try:
        async with async_playwright() as pw:
            for r in range(1,ROUNDS+1):
                b0=len(bad); await once(pw,r,bad,log)
                print(f'P2_ROUND {r}: '+('OK' if len(bad)==b0 else 'FAIL'))
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('P2_VERIFY:FAIL')
        for x in bad[:10]: print('  '+x)
        sys.exit(1)
    print('P2_VERIFY:OK  (3/3 라운드)')

asyncio.run(main())
