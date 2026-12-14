#!/usr/bin/env python3
"""v836 — 버튼 활성/비활성 4단 구분 검증 (3회 × 2시나리오)

A. '−' 버튼에 ra-b-ready(금색) 0개 — + 와 구분된다
B. 가능(금색) 채움 밝기 >= 150, 불가 채움 <= 70, 차 >= 90
C. 사유별 테두리 형태: 불가=실선 / SP부족=점선(dotted) / 잠금=점선(dashed)
D. 범례(.ra-legend) 존재, 버전칩이 오버레이 열림 시 숨겨짐(겹침 0)
E. 비활성 카드 + 투자 가능 시 배지에 ra-can 표시
"""
import asyncio, io, os, socket, subprocess, sys, time

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA=os.path.join(ROOT,'royal-arena'); OUT=os.path.join(ROOT,'shots')
PORT=4254; ROUNDS=3; SCALE=3

M="""()=>{
  const ov=document.getElementById('overlay-skill'); if(!ov) return {err:'no overlay'};
  const btns=[];
  [...ov.querySelectorAll('.sk-item')].forEach((e,ci)=>{
    [...e.querySelectorAll('button')].forEach(b=>{
      const cs=getComputedStyle(b), r=b.getBoundingClientRect();
      if(r.height<5) return;
      btns.push({ci:ci, sk:e.dataset.sk, t:b.textContent.trim(),
        cls:[...b.classList].filter(c=>c.indexOf('ra-b-')===0).join(','),
        bs:cs.borderTopStyle, bc:cs.borderTopColor, fg:cs.color,
        x:r.left,y:r.top,w:r.width,h:r.height});
    });
  });
  const chip=document.getElementById('verchip');
  const sv=document.getElementById('btn-skill-save');
  const cr=chip?chip.getBoundingClientRect():null, sr=sv?sv.getBoundingClientRect():null;
  const inter=(a,b)=>{if(!a||!b)return 0;const w=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left));const h=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));return Math.round(Math.max(0,w)*Math.max(0,h));};
  const legend=ov.querySelector('.ra-legend');
  return {btns:btns, legend: legend?legend.textContent:null,
    chipHidden: chip?getComputedStyle(chip).display==='none':null,
    chipOverlap: (chip&&getComputedStyle(chip).display!=='none')?inter(cr,sr):0,
    canBadge: ov.querySelectorAll('.ra-sk.ra-can').length,
    readyOnMinus: btns.filter(b=>b.t==='\\u2212'&&b.cls.indexOf('ra-b-ready')>=0).length};
}"""

def lum(px,W,H,x,y,w,h):
    x0,y0=max(0,int(x*SCALE)),max(0,int(y*SCALE)); x1,y1=min(W,int((x+w)*SCALE)),min(H,int((y+h)*SCALE))
    v=[px[i,j] for j in range(y0,y1) for i in range(x0,x1)]
    return sum(v)/len(v) if v else 0

async def sc(pw,rnd,tag,skills,sp,bad,log,shoot=None):
    from PIL import Image
    br=await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c=await br.new_context(viewport={'width':390,'height':844},service_workers='block',
                               has_touch=True,is_mobile=True,device_scale_factor=SCALE)
        pg=await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html',wait_until='load'); await pg.wait_for_timeout(4200)
        await pg.evaluate("a=>{try{localStorage.setItem('ra_skills_v1',JSON.stringify(a[0]));"
                          "localStorage.setItem('ra_sp_v1',JSON.stringify({sp:a[1],total:9}));"
                          "localStorage.setItem('ra_sp_mig_v2','1');}catch(e){}}",[skills,sp])
        await pg.wait_for_timeout(120)
        await pg.evaluate("()=>{const b=document.getElementById('btn-skill'); if(b) b.click();}")
        await pg.wait_for_timeout(2400)
        d=await pg.evaluate(M)
        if d.get('err'): bad.append(f'{tag} 오버레이 없음'); return
        img=Image.open(io.BytesIO(await pg.screenshot())).convert('L'); W,H=img.size; px=img.load()

        if d['readyOnMinus']>0: bad.append(f"{tag} '−'에 금색 ra-b-ready {d['readyOnMinus']}개")
        if not d['legend'] or '가능' not in (d['legend'] or ''): bad.append(f'{tag} 범례 없음')
        if not d['chipHidden']: bad.append(f'{tag} 오버레이 열렸는데 버전칩 미숨김')
        if d['chipOverlap']>0: bad.append(f"{tag} 버전칩↔저장버튼 겹침 {d['chipOverlap']}px²")

        golds=[]; offs=[]; nosp=[]; lock=[]; refund=[]
        for b in d['btns']:
            if b['y']<2 or b['y']+b['h']>780: continue
            L=lum(px,W,H,b['x']+5,b['y']+6,b['w']-10,b['h']-12)
            cls=b['cls']
            if 'ra-b-ready' in cls: golds.append(L)
            elif 'ra-b-refund' in cls: refund.append(L)
            elif 'ra-b-nosp' in cls: nosp.append((b,L))
            elif 'ra-b-lock' in cls: lock.append((b,L))
            else: offs.append((b,L))
        if golds:
            if min(golds)<150: bad.append(f'{tag} 금색 채움 밝기 {min(golds):.0f} (기대 150+)')
            if offs and max(L for _,L in offs)>70: bad.append(f"{tag} 불가 채움 밝기 {max(L for _,L in offs):.0f} (기대 70-)")
            if offs and min(golds)-max(L for _,L in offs)<90:
                bad.append(f'{tag} 가능/불가 밝기 차 {min(golds)-max(L for _,L in offs):.0f} (기대 90+)')
        for b,L in offs:
            if b['bs'] not in ('solid',): bad.append(f"{tag} 불가 '{b['t']}' 테두리 {b['bs']} (실선 기대)")
        for b,L in nosp:
            if b['bs']!='dotted': bad.append(f"{tag} SP부족 '{b['t']}' 테두리 {b['bs']} (dotted 기대)")
        for b,L in lock:
            if b['bs']!='dashed': bad.append(f"{tag} 잠금 '{b['t']}' 테두리 {b['bs']} (dashed 기대)")
        if sp>0 and d['canBadge']<1: bad.append(f"{tag} 투자 가능 표시(ra-can) 없음")

        log.append(f"{tag}: 금색 {len(golds)}({min(golds) if golds else 0:.0f}) · 불가 {len(offs)}({max([L for _,L in offs],default=0):.0f}) · 환불 {len(refund)} · 범례 {bool(d['legend'])} · 칩숨김 {d['chipHidden']}")
        if shoot:
            rp=await pg.evaluate("()=>{const o=document.getElementById('overlay-skill').querySelector('.rpanel');const r=o.getBoundingClientRect();return {x:Math.max(0,Math.round(r.left)),y:Math.max(0,Math.round(r.top)),width:Math.round(r.width),height:Math.min(844-Math.round(r.top),Math.round(r.height))};}")
            await pg.screenshot(path=os.path.join(OUT,shoot),clip=rp)
            z=await pg.evaluate("()=>{const e=document.querySelectorAll('#overlay-skill .sk-item');const a=e[0].getBoundingClientRect();const b=e[2].getBoundingClientRect();return {x:Math.max(0,Math.round(a.left)-6),y:Math.max(0,Math.round(a.top)-6),width:Math.round(b.right-a.left)+12,height:Math.round(a.height)+12};}")
            await pg.screenshot(path=os.path.join(OUT,shoot.replace('_lab_','_zoom_')),clip=z)
        if errs: bad.append(f'{tag} 콘솔 에러: '+' ; '.join(errs[:2]))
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
                b0=len(bad)
                await sc(pw,r,f'R{r}-sp0',{},0,bad,log, shoot=('v836_lab_390.png' if r==1 else None))
                await sc(pw,r,f'R{r}-sp5',{'off1':2},5,bad,log)
                print(f'BTN_STATE_ROUND {r}: '+('OK' if len(bad)==b0 else 'FAIL'))
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('BTN_STATE_VERIFY:FAIL')
        for x in bad[:12]: print('  '+x)
        sys.exit(1)
    print('BTN_STATE_VERIFY:OK  (3/3 라운드 × 2시나리오)')

asyncio.run(main())
