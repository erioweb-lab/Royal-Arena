#!/usr/bin/env python3
"""v832 — 전술 연구소 스크롤이 '전체화면'인지 검증 (3회)

덱 선택(#screen-title)은 화면 전체가 스크롤된다. 전술 연구소도 같아야 한다.
A. 오버레이 자신이 스크롤 컨테이너 (scrollHeight > clientHeight, overflow-y auto/scroll)
B. 패널(.rpanel)은 자체 스크롤 없음 (overflow visible, max-height none)
C. 실제 휠 스크롤 시 패널 'top'이 위로 올라간다 = 전체가 함께 스크롤
D. 하단 버튼 줄은 스크롤 후에도 화면 안에 남는다(sticky)
E. 카드 겹침 0 · 콘솔 에러 0
"""
import asyncio, os, socket, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
OUT = os.path.join(ROOT, 'shots')
PORT = 4230
ROUNDS = 3

M = """()=>{
  const ov=document.getElementById('overlay-skill'); if(!ov) return {err:'no overlay'};
  const rp=ov.querySelector('.rpanel');
  const cs=getComputedStyle(ov), rs=getComputedStyle(rp);
  const foot=document.getElementById('sk-foot2')||ov.querySelector('.sk-foot');
  const r=rp.getBoundingClientRect();
  return {ovOverflow:cs.overflowY, scrollable:ov.scrollHeight>ov.clientHeight+2,
    sh:ov.scrollHeight, ch:ov.clientHeight,
    rpOverflow:rs.overflowY, rpMax:rs.maxHeight,
    rpTop:Math.round(r.top), rpBottom:Math.round(r.bottom),
    footPos:foot?getComputedStyle(foot).position:null,
    footBg:foot?getComputedStyle(foot).backgroundColor:null,
    footTop:foot?Math.round(foot.getBoundingClientRect().top):null,
    footBottom:foot?Math.round(foot.getBoundingClientRect().bottom):null,
    cards:[...ov.querySelectorAll('.sk-item')].map(c=>{const q=c.getBoundingClientRect();return {l:Math.round(q.left),t:q.top,b:q.bottom};}),
    ver:(document.getElementById('verchip')||{}).textContent||''};
}"""

async def once(pw, rnd, bad, log):
    br = await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c = await br.new_context(viewport={'width':390,'height':844}, service_workers='block',
                                 has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')
        await pg.wait_for_timeout(4200)
        await pg.evaluate("()=>{try{localStorage.setItem('ra_skills_v1',JSON.stringify({off1:3,def1:1}));"
                          "localStorage.setItem('ra_sp_v1',JSON.stringify({sp:3,total:9}));}catch(e){}}")
        await pg.evaluate("()=>{const b=document.getElementById('btn-skill'); if(b) b.click();}")
        await pg.wait_for_timeout(2400)
        a = await pg.evaluate(M)
        if a.get('err'): bad.append(f'ROUND{rnd} 오버레이 없음'); return

        if a['ovOverflow'] not in ('auto','scroll'):
            bad.append(f"ROUND{rnd} 오버레이 overflow-y={a['ovOverflow']} (auto 기대)")
        if not a['scrollable']:
            bad.append(f"ROUND{rnd} 오버레이 스크롤 불가 ({a['sh']} <= {a['ch']})")
        if a['rpOverflow'] not in ('visible',):
            bad.append(f"ROUND{rnd} 패널이 자체 스크롤(overflow={a['rpOverflow']})")
        if a['rpMax'] not in ('none',''):
            bad.append(f"ROUND{rnd} 패널 max-height={a['rpMax']} (제한 없어야 함)")
        bg = a.get('footBg') or ''
        if 'rgba(0, 0, 0, 0)' == bg or bg == 'transparent':
            bad.append(f"ROUND{rnd} 하단바 배경 투명({bg}) — 뒤 내용이 비친다")
        if a['footPos'] not in ('fixed','sticky'):
            bad.append(f"ROUND{rnd} 하단버튼 position={a['footPos']} (fixed 기대)")

        # C. 실제 스크롤 → 패널이 함께 올라감
        before_top = a['rpTop']
        await pg.evaluate("()=>{const ov=document.getElementById('overlay-skill'); ov.scrollTop=260;}")
        await pg.wait_for_timeout(450)
        b2 = await pg.evaluate(M)
        moved = before_top - b2['rpTop']
        if moved < 100:
            bad.append(f"ROUND{rnd} 전체 스크롤 아님 — 패널 이동 {moved}px")
        # D. 스크롤 후에도 하단 버튼이 화면 안
        if b2['footBottom'] and not (0 < b2['footBottom'] <= 850):
            bad.append(f"ROUND{rnd} 하단버튼이 화면 밖 (bottom={b2['footBottom']})")
        if b2['footBottom'] is not None and b2['footBottom'] < 835:
            bad.append(f"ROUND{rnd} 하단바가 뷰포트 하단에 붙지 않음 (bottom={b2['footBottom']}, 844 기대)")
        if b2['footTop'] is not None and b2['footTop'] < 0:
            bad.append(f"ROUND{rnd} 하단버튼이 위로 사라짐 (top={b2['footTop']})")

        # E. 겹침
        cols={}
        for cd in b2['cards']: cols.setdefault(cd['l'],[]).append(cd)
        for k,v in cols.items():
            v.sort(key=lambda x:x['t'])
            for p,q in zip(v, v[1:]):
                if q['t'] < p['b']-1: bad.append(f'ROUND{rnd} 카드 겹침 {int(p["b"]-q["t"])}px')
        if errs: bad.append(f'ROUND{rnd} 콘솔 에러: ' + '; '.join(errs[:2]))

        log.append(f"ROUND {rnd}: 오버레이 {a['sh']}/{a['ch']} · 패널이동 {moved}px · 하단버튼 top {b2['footTop']}~{b2['footBottom']}")
        if rnd == 1:
            await pg.evaluate("()=>{document.getElementById('overlay-skill').scrollTop=0;}")
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=os.path.join(OUT,'v835_scroll_top.png'))
            await pg.evaluate("()=>{document.getElementById('overlay-skill').scrollTop=99999;}")
            await pg.wait_for_timeout(400)
            await pg.screenshot(path=os.path.join(OUT,'v835_scroll_bottom.png'))
        await c.close()
    finally:
        await br.close()

async def main():
    srv = subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--directory',ARENA],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try:
            s=socket.create_connection(('127.0.0.1',PORT),0.3); s.close(); break
        except OSError: time.sleep(0.1)
    from playwright.async_api import async_playwright
    bad, log = [], []
    try:
        async with async_playwright() as pw:
            for r in range(1, ROUNDS+1):
                before=len(bad)
                await once(pw, r, bad, log)
                print(f'SCROLL_ROUND {r}: ' + ('OK' if len(bad)==before else 'FAIL'))
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('SCROLL_VERIFY:FAIL')
        for b in bad[:12]: print('  '+b)
        sys.exit(1)
    print('SCROLL_VERIFY:OK  (3/3 라운드)')

asyncio.run(main())
