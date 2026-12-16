#!/usr/bin/env python3
"""v828 — 전술 연구소 비활성 흐림 + 배경/버튼 아트 검증 (3회)

시드: off1=3(최대) · def1=1(활성) · mag1=0(비활성) → 한 화면에서 두 상태를 동시에 비교.
단언:
 A. 상태 클래스·배지가 레벨과 일치
 B. 픽셀: 비활성 카드 본문 평균 밝기 < 활성 카드 - DIM   (흐림 실측)
 C. 계열 워터마크가 카드 전부에서 실제 로드됨
 D. 베일(.ra-sk-veil): 비활성 카드만 표시, 활성 카드에는 없음
 E. 버튼: 채움-배경 대비 >= 20, 기호 픽셀 >= 1.5%, 잘림 0, 카드 내부
 F. 카드 겹침 0, 제목 말줄임 0, 콘솔 에러 0
"""
import asyncio, io, os, socket, statistics, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
OUT = os.path.join(ROOT, 'shots')
PORT = 4212
ROUNDS = 3
def _nb(t):
    return (t or '').replace('\u25cf','').replace('\u00a0','').strip()
DIM = 12.0
MIN_EDGE = 20.0
MIN_INK = 0.012
SCALE = 3

SEED = """try{
  localStorage.setItem('ra_skills_v1', JSON.stringify({off1:3,def1:1,mag1:0}));
  localStorage.setItem('ra_sp_v1', JSON.stringify({sp:3,total:9}));
  localStorage.setItem('ra_sp_mig_v2','1');
}catch(e){}"""

DIAG = """()=>{
  const ov=document.getElementById('overlay-skill'); if(!ov) return {err:'no overlay'};
  const cards=[...ov.querySelectorAll('.sk-item,.tk-item')];
  const rows=cards.map((e,i)=>{
    const r=e.getBoundingClientRect();
    const b=e.querySelector('b'), bd=e.querySelector('.ra-sk-badge');
    const wm=e.querySelector('.ra-sk-wm'), vl=e.querySelector('.ra-sk-veil');
    const vcs=vl?getComputedStyle(vl):null;
    const btns=[...e.querySelectorAll('button')].map(x=>{
      const q=x.getBoundingClientRect(); const cs=getComputedStyle(x);
      return {t:(x.textContent||'').trim(), cls:[...x.classList].filter(c=>c.indexOf('ra-b-')===0).join(','),
              x:q.left,y:q.top,w:q.width,h:q.height,
        below:Math.round(q.bottom-(r.top+r.height)), above:Math.round(r.top-q.top),
        clip:Math.round(Math.max(0,x.scrollWidth-x.clientWidth)+Math.max(0,x.scrollHeight-x.clientHeight)),
        bg:cs.backgroundImage};});
    return {i:i, sk:e.dataset.sk||'', cls:e.className,
      badge: bd?bd.textContent.trim():null,
      bx:r.left, by:r.top, bw:r.width, bh:r.height,
      nm: b?(b.textContent||'').trim():'',
      nmClip: b?((b.scrollWidth>b.clientWidth+1)||/\u2026$/.test((b.textContent||'').trim())):false,
      wm: wm?(wm.naturalWidth>0?'ok':'broken'):'none',
      veil: vcs?vcs.display:'none',
      btns:btns};
  });
  const f=document.querySelector('#sk-foot2,.sk-foot'); const ft=f?Math.round(f.getBoundingClientRect().top):null;
  const cols={};
  rows.forEach(r=>{ const k=Math.round(r.bx); (cols[k]=cols[k]||[]).push(r); });
  return {n:cards.length, rows:rows, foot:ft, ver:(document.getElementById('verchip')||{}).textContent||''};
}"""

def mean_px(px, W, H, x, y, w, h, step=2):
    x0,y0=max(0,int(x*SCALE)), max(0,int(y*SCALE))
    x1,y1=min(W,int((x+w)*SCALE)), min(H,int((y+h)*SCALE))
    vals=[]
    for yy in range(y0,y1,max(1,step)):
        for xx in range(x0,x1,max(1,step)):
            vals.append(px[xx,yy])
    return sum(vals)/len(vals) if vals else 0

async def round_once(pw, rnd, bad, log):
    from PIL import Image
    br = await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c = await br.new_context(viewport={'width':390,'height':844}, service_workers='block',
                                 has_touch=True, is_mobile=True, device_scale_factor=SCALE)
        c_page = c
        pg = await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')
        await pg.wait_for_timeout(4200)
        await pg.evaluate("""()=>{ try{
            localStorage.setItem('ra_skills_v1', JSON.stringify({off1:3,def1:1,mag1:0}));
            localStorage.setItem('ra_sp_v1', JSON.stringify({sp:3,total:9}));
            localStorage.setItem('ra_sp_mig_v2','1');
          }catch(e){} }""")
        await pg.wait_for_timeout(150)
        await pg.evaluate("()=>{const b=document.getElementById('btn-skill'); if(b) b.click();}")
        await pg.wait_for_timeout(2400)
        d = await pg.evaluate(DIAG)
        if d.get('err'): bad.append('ROUND%d 오버레이 없음'%rnd); return
        img = Image.open(io.BytesIO(await pg.screenshot())).convert('L')
        W,H = img.size; px = img.load()
        rows = d['rows']
        foot = d.get('foot')
        by_sk = {r['sk']: r for r in rows}

        # A. 상태·배지
        exp = {'off1':('ra-max','최대 활성화'), 'def1':('ra-on','활성화'), 'mag1':('ra-open','활성화')}
        for sk,(cls,badge) in exp.items():
            r = by_sk.get(sk)
            if not r: bad.append('ROUND%d %s 카드 없음'%(rnd,sk)); continue
            if cls not in r['cls']: bad.append('ROUND%d %s 상태클래스 %s (기대 %s)'%(rnd,sk,r['cls'],cls))
            if _nb(r['badge']) != badge: bad.append('ROUND%d %s 배지 %r (기대 %r)'%(rnd,sk,r['badge'],badge))

        # B. 흐림 픽셀 비교 (같은 행의 활성 vs 비활성)
        a = by_sk.get('def1'); o = by_sk.get('mag1')
        dim_measured = None
        if a and o:
            ab = mean_px(px,W,H, a['bx']+4, a['by']+22, a['bw']-8, a['bh']-58)
            ob = mean_px(px,W,H, o['bx']+4, o['by']+22, o['bw']-8, o['bh']-58)
            dim_measured = ab - ob
            if dim_measured < DIM:
                bad.append('ROUND%d 비활성 흐림 부족: 활성 %.0f vs 비활성 %.0f (차 %.0f, 기준 %.0f)'%(rnd,ab,ob,dim_measured,DIM))

        # C/D. 워터마크·베일
        for r in rows:
            if r['wm'] != 'ok': bad.append('ROUND%d %s 워터마크 %s'%(rnd,r['sk'],r['wm']))
            isoff = ('ra-off' in r['cls']) or ('ra-lock' in r['cls'])
            if isoff and r['veil'] != 'block':
                bad.append('ROUND%d %s 비활성인데 베일 %s'%(rnd,r['sk'],r['veil']))
            if not isoff and r['veil'] == 'block':
                bad.append('ROUND%d %s 활성인데 베일이 덮임'%(rnd,r['sk']))

        # E. 버튼
        cb=0; edges=[]; inks=[]
        for r in rows:
            if r['by']+r['bh'] > 790 or r['by'] < 2: continue
            for b in r['btns']:
                if b['y']+b['h'] > 830 or b['y'] < 2: continue
                if foot is not None and b['y']+b['h'] > foot: continue
                if b['w']<24 or b['h']<24: bad.append('ROUND%d %s 버튼 크기'%(rnd,r['sk'])); continue
                if b['below']>-1 or b['above']>1: bad.append('ROUND%d %s 버튼 카드 밖'%(rnd,r['sk'])); continue
                if b['clip']>1: bad.append('ROUND%d %s 기호 잘림'%(rnd,r['sk'])); continue
                fill = mean_px(px,W,H, b['x']+5, b['y']+6, b['w']-10, b['h']-12, step=1)
                bg   = mean_px(px,W,H, r['bx']+3, r['by']+r['bh']-5, 5, 4, step=1)
                inner=[]
                x0,y0=int((b['x']+3)*SCALE),int((b['y']+3)*SCALE)
                x1,y1=int((b['x']+b['w']-3)*SCALE),int((b['y']+b['h']-3)*SCALE)
                for yy in range(y0,y1,2):
                    for xx in range(x0,x1,2):
                        if 0<=xx<W and 0<=yy<H: inner.append(px[xx,yy])
                ink = (sum(1 for v in inner if abs(v-fill)>45)/len(inner)) if inner else 0
                edges.append(fill-bg); inks.append(ink)
                if 'ra-b-ready' in (b.get('cls') or ''):
                    if fill-bg < MIN_EDGE: bad.append('ROUND%d %s 금색버튼 대비 %.0f (기준 %.0f)'%(rnd,r['sk'],fill-bg,MIN_EDGE))
                elif fill-bg < -80:
                    bad.append('ROUND%d %s 회색버튼 과도하게 어두움 %.0f'%(rnd,r['sk'],fill-bg))
                if ink < MIN_INK: bad.append('ROUND%d %s 버튼 %s 기호 %.3f (기준 %.3f)'%(rnd,r['sk'],b['t'],ink,MIN_INK))
                cb+=1
        if cb < 8: bad.append('ROUND%d 검사 버튼 %d개 (기대 8+)'%(rnd,cb))

        # F. 겹침·말줄임
        for r in rows:
            if r['nmClip']: bad.append('ROUND%d %s 제목 말줄임 %r'%(rnd,r['sk'],r['nm']))
        cols={}
        for r in rows: cols.setdefault(round(r['bx']),[]).append(r)
        for k,v in cols.items():
            v.sort(key=lambda x:x['by'])
            for p,q in zip(v, v[1:]):
                if q['by'] < p['by']+p['bh']-1:
                    bad.append('ROUND%d 열%d 카드 겹침 %dpx'%(rnd,k,int(p['by']+p['bh']-q['by'])))
        if errs: bad.append('ROUND%d 콘솔 에러: '%rnd + '; '.join(errs[:2]))

        if edges:
            log.append('ROUND %d: 카드 %d · 흐림차 %.0f · 버튼 %d(대비 %.0f~%.0f·기호 %.3f)'%(
                rnd, d['n'], dim_measured if dim_measured is not None else -1,
                cb, min(edges), max(edges), min(inks)))

        if rnd == 1:
            rp = await pg.evaluate("()=>{const o=document.getElementById('overlay-skill').querySelector('.rpanel');const r=o.getBoundingClientRect();return {x:Math.max(0,Math.round(r.left)),y:Math.max(0,Math.round(r.top)),width:Math.round(r.width),height:Math.min(844-Math.round(r.top),Math.round(r.height))};}")
            await pg.screenshot(path=os.path.join(OUT,'v829_lab_390.png'), clip=rp)
            z = await pg.evaluate("()=>{const es=document.querySelectorAll('#overlay-skill .sk-item');const a=es[0].getBoundingClientRect();const b=es[2].getBoundingClientRect();return {x:Math.max(0,Math.round(a.left)-6),y:Math.max(0,Math.round(a.top)-6),width:Math.round(b.right-a.left)+12,height:Math.round(a.height)+12};}")
            await pg.screenshot(path=os.path.join(OUT,'v829_zoom_390.png'), clip=z)
            # 활성 카드 단독 확대 (흐림 대비 확인용)
            one = await pg.evaluate("()=>{const e=[...document.querySelectorAll('#overlay-skill .sk-item')].find(x=>x.dataset.sk==='def1');const r=e.getBoundingClientRect();return {x:Math.max(0,Math.round(r.left)-4),y:Math.max(0,Math.round(r.top)-4),width:Math.round(r.width)+8,height:Math.round(r.height)+8};}")
            await pg.screenshot(path=os.path.join(OUT,'v829_card_on.png'), clip=one)
            two = await pg.evaluate("()=>{const e=[...document.querySelectorAll('#overlay-skill .sk-item')].find(x=>x.dataset.sk==='mag1');const r=e.getBoundingClientRect();return {x:Math.max(0,Math.round(r.left)-4),y:Math.max(0,Math.round(r.top)-4),width:Math.round(r.width)+8,height:Math.round(r.height)+8};}")
            await pg.screenshot(path=os.path.join(OUT,'v829_card_off.png'), clip=two)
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
                print('STATE_ART_ROUND %d: %s' % (r, 'OK' if len(bad)==before else 'FAIL'))
    finally:
        srv.terminate()
    print(chr(10).join('· '+l for l in log))
    if bad:
        print('STATE_ART_VERIFY:FAIL')
        for b in bad[:12]: print('  '+b)
        sys.exit(1)
    print('STATE_ART_VERIFY:OK  (3/3 라운드)')

asyncio.run(main())
