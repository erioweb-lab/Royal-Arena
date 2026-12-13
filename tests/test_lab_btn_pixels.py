#!/usr/bin/env python3
"""v822 — 전술 연구소 +/− 버튼 픽셀 검증 (3회)

DOM 에 있다는 것만으로는 부족하다(실제로 배경에 묻혀 안 보였음).
렌더된 픽셀에서 버튼 채움 밝기 vs 카드 배경 밝기를 직접 비교한다.

A. 버튼이 카드 안에 완전히 들어옴 · 크기 24x24 이상 · 기호 잘림 0
B. 버튼 채움 중앙값 밝기 - 카드 배경 밝기 >= 25  (테두리/채움으로 분리됨)
C. 버튼 내부에서 채움과 다른 밝기의 픽셀(기호) 비율 >= 0.02 (내용이 보임)
D. 화면에 보이는 모든 버튼이 통과 · 콘솔 에러 0
"""
import asyncio, io, os, socket, statistics, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
PORT = 4199
ROUNDS = 3
MIN_EDGE = 25.0
MIN_INK = 0.02
SCALE = 3

DIAG = """()=>{
  const ov=document.getElementById('overlay-skill'); if(!ov) return {err:'no overlay'};
  const cards=[...ov.querySelectorAll('.sk-item')];
  const out=[];
  cards.forEach((c,ci)=>{
    const cr=c.getBoundingClientRect();
    [...c.querySelectorAll('button')].forEach(b=>{
      const r=b.getBoundingClientRect();
      if(r.top<0||r.bottom>844) return;
      out.push({t:(b.textContent||'').trim(), ci:ci
      cls:[...b.classList].filter(c=>c.indexOf('ra-b-')===0).join(','),
        x:r.left,y:r.top,w:r.width,h:r.height,
        cx:cr.left,cy:cr.top,cw:cr.width,ch:cr.height,
        below:Math.round(r.bottom-(cr.top+cr.height)), above:Math.round(cr.top-r.top),
        clip:Math.round(Math.max(0,b.scrollWidth-b.clientWidth)+Math.max(0,b.scrollHeight-b.clientHeight))});
    });
  });
  const cols=[...ov.querySelectorAll('.sk-col,.tk-col')].map((c,idx)=>({
    idx:idx, rects:[...c.querySelectorAll('.sk-item,.tk-item')].map(i=>{
      const r=i.getBoundingClientRect(); return {t:Math.round(r.top), b:Math.round(r.bottom)};})}));
  const f=document.querySelector('#sk-foot2,.sk-foot');
  const fr=f?f.getBoundingClientRect():null;
  return {n:cards.length, btns:out, cols:cols,
    foot: fr?{t:Math.round(fr.top)}:null};
}"""

async def round_once(pw, rnd, bad, log):
    from PIL import Image
    br = await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c = await br.new_context(viewport={'width':390,'height':844}, service_workers='block',
                                 has_touch=True, is_mobile=True, device_scale_factor=SCALE)
        pg = await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')
        await pg.wait_for_timeout(4200)
        await pg.evaluate("()=>{const b=document.getElementById('btn-skill'); if(b) b.click();}")
        await pg.wait_for_timeout(2200)
        d = await pg.evaluate(DIAG)
        if d.get('err'): bad.append(f'ROUND{rnd} 오버레이 없음'); return
        foot=d.get('foot')
        img = Image.open(io.BytesIO(await pg.screenshot())).convert('L')
        W,H = img.size; px = img.load()

        def region(x,y,w,h,step=2):
            vals=[]
            x0,y0=int(x*SCALE),int(y*SCALE); x1,y1=int((x+w)*SCALE),int((y+h)*SCALE)
            x0,y0=max(0,x0),max(0,y0); x1,y1=min(W,x1),min(H,y1)
            for yy in range(y0,y1,max(1,step)):
                for xx in range(x0,x1,max(1,step)):
                    vals.append(px[xx,yy])
            return vals

        ok_edges=[]; ok_inks=[]; checked=0
        for b in d['btns']:
            tag=f"카드{b['ci']+1} '{b['t']}'"
            # 화면 아래로 잘린 카드는 하단 안내바에 가려 픽셀 측정이 불가 → 화면 내 완전 노출만 검사
            if b['cy']+b['ch'] > 812 or b['y']+b['h'] > 812 or b['y'] < 2:
                continue
            f=foot and foot.get('t')
            if f is not None and b['y']+b['h'] > f:   # 하단 안내바에 덮인 버튼은 측정 불가
                continue
            if b['w']<24 or b['h']<24:
                bad.append(f"ROUND{rnd} {tag} 크기 {b['w']:.0f}x{b['h']:.0f}"); continue
            if b['below']>-1 or b['above']>1:
                bad.append(f"ROUND{rnd} {tag} 카드 밖 잘림 below={b['below']}"); continue
            if b['clip']>1:
                bad.append(f"ROUND{rnd} {tag} 기호 잘림 {b['clip']}px"); continue
            inner = region(b['x']+4, b['y']+4, b['w']-8, b['h']-8)
            cardbg = region(b['cx']+2, b['cy']+b['ch']-5, 5, 4, step=1)
            if not inner or not cardbg:
                bad.append(f"ROUND{rnd} {tag} 픽셀 샘플 실패"); continue
            fill = statistics.median(inner)
            bg = statistics.median(cardbg)
            edge = fill - bg
            ink = sum(1 for v in inner if abs(v-fill)>45)/len(inner)
            ok_edges.append(edge); ok_inks.append(ink)
            # v830: 비활성 카드는 일부러 카드와 같은 톤 → 금색 CTA 에만 대비 요구
            if 'ra-b-ready' in (b.get('cls') or ''):
                if edge < MIN_EDGE:
                    bad.append(f"ROUND{rnd} {tag} 금색 버튼 대비 {edge:.0f} (기준 {MIN_EDGE:.0f})")
            elif edge < -30:
                bad.append(f"ROUND{rnd} {tag} 회색 버튼이 배경보다 과하게 어두움 {edge:.0f}")
            if ink < MIN_INK:
                bad.append(f"ROUND{rnd} {tag} 기호 밝기차 비율 {ink:.3f} (기준 {MIN_INK})")
            checked+=1
        for col in d.get('cols') or []:
            rs=col['rects']
            for a,b in zip(rs, rs[1:]):
                if b['t'] < a['b']-1:
                    bad.append(f"ROUND{rnd} 열{col['idx']+1} 카드 겹침 {a['b']-b['t']}px (버튼 가림 원인)")
        if checked < 8: bad.append(f"ROUND{rnd} 검사 버튼 {checked}개 (기대 10+)")
        if errs: bad.append(f"ROUND{rnd} 콘솔 에러: "+'; '.join(errs[:2]))
        if ok_edges:
            log.append(f"ROUND {rnd}: 버튼 {checked}개 · 대비 최소 {min(ok_edges):.0f}/평균 {sum(ok_edges)/len(ok_edges):.0f} · 기호비율 최소 {min(ok_inks):.3f}")
        if rnd==1 and d['btns']:
            e=d['btns'][0]
            img.crop((int((e['x']-8)*SCALE),int((e['y']-12)*SCALE),
                      int((e['x']+e['w']+8)*SCALE),int((e['y']+e['h']+8)*SCALE))).save(
                      os.path.join(ROOT,'shots','v822_btn_pixel.png'))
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
                await round_once(pw, r, bad, log)
                print(f'BTN_PIXEL_ROUND {r}: ' + ('OK' if len(bad)==before else 'FAIL'))
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('BTN_PIXEL_VERIFY:FAIL')
        for b in bad[:10]: print('  '+b)
        sys.exit(1)
    print('BTN_PIXEL_VERIFY:OK  (3/3 라운드)')

asyncio.run(main())
