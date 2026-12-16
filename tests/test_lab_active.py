#!/usr/bin/env python3
"""v831 — 활성화 문구·배경·연동 요소 검증 (3회 × 2시나리오)

A. 배지 문구: 행 개방 → '활성화'(Lv 무관), 행 미개방 → '비활성' (v841)
B. 픽셀: 활성화 카드 배경이 비활성 카드 배경보다 확실히 밝다 (>= 8)
C. 연동: 보유 SP 패널의 '활성화 n/15' 카운터가 실제 활성 수와 일치
D. 연동: 미저장 변경 시 저장 버튼에 ra-dirty 점등
E. 연동: 선행 투자로 잠금이 풀린다 (def1 Lv2 → def2 ra-lock 해제)
"""
import asyncio, io, os, socket, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
OUT = os.path.join(ROOT, 'shots')
PORT = 4226
ROUNDS = 3
def _nb(t):
    return (t or '').replace('\u25cf','').replace('\u00a0','').strip()
SCALE = 3

DIAG = """()=>{
  const ov=document.getElementById('overlay-skill'); if(!ov) return {err:'no overlay'};
  const cards=[...ov.querySelectorAll('.sk-item')];
  const get=id=>cards.find(c=>c.dataset.sk===id);
  const info=e=>{ if(!e) return null; const r=e.getBoundingClientRect();
    const bd=e.querySelector('.ra-sk-badge');
    return {sk:e.dataset.sk, cls:e.className, badge:bd?bd.textContent.trim():null,
      x:r.left,y:r.top,w:r.width,h:r.height,
      lv:(e.querySelector('.sk-lv')||{}).textContent||''}; };
  const sv=document.getElementById('btn-skill-save');
  const cnt=document.getElementById('ra-act-count');
  return {rows:cards.map(info),
    counter: cnt?cnt.textContent:null,
    dirty: sv?sv.classList.contains('ra-dirty'):null,
    nAct: (document.getElementById('ra-act-count')||{}).textContent||null,
    ver:(document.getElementById('verchip')||{}).textContent||''};
}"""

def bri(px,W,H,x,y,w,h):
    x0,y0=max(0,int(x*SCALE)),max(0,int(y*SCALE)); x1,y1=min(W,int((x+w)*SCALE)),min(H,int((y+h)*SCALE))
    v=[px[xx,yy] for yy in range(y0,y1) for xx in range(x0,x1)]
    return sum(v)/len(v) if v else 0

async def run(pw, rnd, tag, skills, sp, bad, log, shoot=None, click_sk=None, click_n=1):
    from PIL import Image
    br = await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c = await br.new_context(viewport={'width':390,'height':844}, service_workers='block',
                                 has_touch=True, is_mobile=True, device_scale_factor=SCALE)
        pg = await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')
        await pg.wait_for_timeout(4200)
        await pg.evaluate("a=>{try{localStorage.setItem('ra_skills_v1',JSON.stringify(a[0]));"
                          "localStorage.setItem('ra_sp_v1',JSON.stringify({sp:a[1],total:9}));"
                          "localStorage.setItem('ra_sp_mig_v2','1');}catch(e){}}", [skills, sp])
        await pg.wait_for_timeout(120)
        await pg.evaluate("()=>{const b=document.getElementById('btn-skill'); if(b) b.click();}")
        await pg.wait_for_timeout(2400)
        if click_sk:
            await click_plus(pg, click_sk, click_n)
            await pg.wait_for_timeout(500)
        d = await pg.evaluate(DIAG)
        if d.get('err'): bad.append(f'{tag} 오버레이 없음'); return
        img = Image.open(io.BytesIO(await pg.screenshot())).convert('L')
        W,H = img.size; px = img.load()
        rows = {r['sk']: r for r in d['rows'] if r}

        # A. 배지 문구
        for sk,(exp) in tag_expect(tag).items():
            r = rows.get(sk)
            if not r: bad.append(f'{tag} {sk} 카드 없음'); continue
            if _nb(r['badge']) != exp:
                bad.append(f"{tag} {sk} 배지 '{r['badge']}' (기대 '{exp}')")

        # B. 활성화 배경 밝기
        if 'active' in tag:
            a, o = rows.get('off1'), rows.get('mag1')
            if a and o:
                ab = bri(px,W,H, a['x']+a['w']-20, a['y']+26, 14, 12)
                ob = bri(px,W,H, o['x']+o['w']-20, o['y']+26, 14, 12)
                if ab - ob < 8:
                    bad.append(f'{tag} 활성화 배경이 비활성보다 밝지 않음 ({ab:.0f} vs {ob:.0f}, 차 {ab-ob:.0f})')
                else:
                    log.append(f'{tag}: 활성화 배경 {ab:.0f} vs 비활성 {ob:.0f} (차 {ab-ob:.0f})')

        # C. 카운터
        cnt = d.get('counter') or ''
        nact = sum(1 for r in d['rows'] if r and ('ra-on' in r['cls'] or 'ra-max' in r['cls'] or 'ra-open' in r['cls']))
        if not cnt.startswith('활성화'):
            bad.append(f"{tag} 카운터 없음/형식 오류 '{cnt}'")
        elif cnt.split('/')[0].strip() != f'활성화 {nact}':
            bad.append(f"{tag} 카운터 '{cnt}' vs 실제 활성 {nact}")

        # D. 저장 버튼 점등 (시나리오 B에서 + 클릭 후)
        if 'dirty' in tag:
            if not d.get('dirty'): bad.append(f'{tag} 미저장 변경인데 저장 버튼 미점등')

        # E. 잠금 해제
        if 'unlock' in tag:
            r2 = rows.get('def2')
            if r2 and 'ra-lock' in r2['cls']:
                bad.append(f'{tag} 선행 Lv2 인데 def2 가 아직 잠금')
            else:
                log.append(f'{tag}: def2 잠금 해제 확인')

        if errs: bad.append(f'{tag} 콘솔 에러: ' + '; '.join(errs[:2]))
        if shoot:
            rp = await pg.evaluate("()=>{const o=document.getElementById('overlay-skill').querySelector('.rpanel');const r=o.getBoundingClientRect();return {x:Math.max(0,Math.round(r.left)),y:Math.max(0,Math.round(r.top)),width:Math.round(r.width),height:Math.min(844-Math.round(r.top),Math.round(r.height))};}")
            await pg.screenshot(path=os.path.join(OUT, shoot), clip=rp)
            z = await pg.evaluate("()=>{const es=document.querySelectorAll('#overlay-skill .sk-item');const a=es[0].getBoundingClientRect();const b=es[2].getBoundingClientRect();return {x:Math.max(0,Math.round(a.left)-6),y:Math.max(0,Math.round(a.top)-6),width:Math.round(b.right-a.left)+12,height:Math.round(a.height)+12};}")
            await pg.screenshot(path=os.path.join(OUT, shoot.replace('_lab_','_zoom_')), clip=z)
        await c.close()
    finally:
        await br.close()

def tag_expect(tag):
    if 'active' in tag:
        return {'off1':'최대 활성화', 'def1':'활성화', 'mag1':'활성화'}
    if 'dirty' in tag:
        return {'mag1':'활성화', 'def1':'활성화'}
    if 'unlock' in tag:
        return {'def1':'활성화'}
    return {}

async def click_plus(pg, sk, times=1):
    for _ in range(times):
        await pg.evaluate("sk=>{const e=[...document.querySelectorAll('#overlay-skill .sk-item')].find(x=>x.dataset.sk===sk);"
                          "const b=[...e.querySelectorAll('button')].find(x=>x.textContent.trim()==='+'); b.click();}", sk)
        await pg.wait_for_timeout(450)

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
                before = len(bad)
                await run(pw, r, f'R{r}-active', {'off1':3,'def1':1,'mag1':0}, 3, bad, log,
                          shoot=('v831_lab_390.png' if r==1 else None))
                await run(pw, r, f'R{r}-dirty', {'mag1':0}, 3, bad, log, click_sk='mag1')
                await run(pw, r, f'R{r}-unlock', {'def1':0}, 5, bad, log, click_sk='def1', click_n=2)
                print(f'ACTIVE_ROUND {r}: ' + ('OK' if len(bad)==before else 'FAIL'))
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('ACTIVE_VERIFY:FAIL')
        for b in bad[:12]: print('  '+b)
        sys.exit(1)
    print('ACTIVE_VERIFY:OK  (3/3 라운드)')

asyncio.run(main())
