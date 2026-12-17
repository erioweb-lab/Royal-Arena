#!/usr/bin/env python3
"""v830/v847 — 버튼 시각 검증 (3회 × 2시나리오

v847 계약 변경: 노란 광택 = '구조적으로 더 투자 가능'(행 개방 + 만렙 전).
  SP 0 이어도 광택은 유지되고 ra-b-wait 로 눌림 불가를 표시한다(사용자 지시).
  따라서 SP0 의 밝기 판정은 잠금·만렙 버튼에만 적용하고, 투자가능 버튼은 disabled+ra-b-wait 로 검증한다.

S1  SP 0 · 전 스킬 Lv0  → 모든 버튼이 회색(무채) · 금색(ra-b-ready) 0개
S2  SP 3 · 전 스킬 Lv0  → 투자 가능한 + 는 금색으로 점등(밝기 높음), 그 외는 회색

단언:
 A. S1: ra-b-ready 0개, 모든 버튼 채움 밝기 < 120 (카드와 같은 톤)
 B. S2: ra-b-ready ≥ 3, 그 채움 밝기 > 150 (금색) — 회색 버튼과 40 이상 차이
 C. 모든 버튼: 카드 내부 · 크기 24x24+ · 기호 잘림 0 · 카드 겹침 0
"""
import asyncio, io, os, socket, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
OUT = os.path.join(ROOT, 'shots')
PORT = 4222
ROUNDS = 3
SCALE = 3

DIAG = """()=>{
  const ov=document.getElementById('overlay-skill'); if(!ov) return {err:'no overlay'};
  const cards=[...ov.querySelectorAll('.sk-item,.tk-item')];
  const f=document.querySelector('#sk-foot2,.sk-foot'); const ft=f?Math.round(f.getBoundingClientRect().top):null;
  const rows=[]; let ready=0;
  cards.forEach((c,ci)=>{
    const cr=c.getBoundingClientRect();
    [...c.querySelectorAll('button')].forEach(b=>{
      const r=b.getBoundingClientRect(); const cs=getComputedStyle(b);
      const cls=[...b.classList].filter(x=>x.indexOf('ra-b-')===0).join(',');
      if(cls.indexOf('ra-b-ready')>=0) ready++;
      rows.push({ci:ci, sk:c.dataset.sk||'', off:c.classList.contains('ra-off')||c.classList.contains('ra-lock'),
        t:(b.textContent||'').trim(), cls:cls,
        x:r.left,y:r.top,w:r.width,h:r.height,
        below:Math.round(r.bottom-(cr.top+cr.height)), above:Math.round(cr.top-r.top),
        clip:Math.round(Math.max(0,b.scrollWidth-b.clientWidth)+Math.max(0,b.scrollHeight-b.clientHeight)),
        bg:cs.backgroundImage});
    });
  });
  const cols={}; cards.forEach(c=>{const r=c.getBoundingClientRect();(cols[Math.round(r.left)]=cols[Math.round(r.left)]||[]).push({t:r.top,b:r.bottom});});
  const ovl=[];
  for(const k in cols){ const v=cols[k].sort((a,b)=>a.t-b.t);
    for(let i=1;i<v.length;i++) if(v[i].t < v[i-1].b-1) ovl.push(Math.round(v[i-1].b-v[i].t)); }
  return {rows:rows, ready:ready, foot:ft, overlaps:ovl, ver:(document.getElementById('verchip')||{}).textContent||''};
}"""

def mean(px,W,H,x,y,w,h):
    x0,y0=max(0,int(x*SCALE)),max(0,int(y*SCALE)); x1,y1=min(W,int((x+w)*SCALE)),min(H,int((y+h)*SCALE))
    v=[px[xx,yy] for yy in range(y0,y1) for xx in range(x0,x1)]
    return sum(v)/len(v) if v else 0

async def scenario(pw, rnd, tag, sp, bad, log):
    from PIL import Image
    br = await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c = await br.new_context(viewport={'width':390,'height':844}, service_workers='block',
                                 has_touch=True, is_mobile=True, device_scale_factor=SCALE)
        pg = await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')
        await pg.wait_for_timeout(4200)
        await pg.evaluate("sp=>{try{localStorage.setItem('ra_skills_v1','{}');"
                          "localStorage.setItem('ra_sp_v1',JSON.stringify({sp:sp,total:9}));"
                          "localStorage.setItem('ra_sp_mig_v2','1');}catch(e){}}", sp)
        await pg.wait_for_timeout(120)
        await pg.evaluate("()=>{const b=document.getElementById('btn-skill'); if(b) b.click();}")
        await pg.wait_for_timeout(2400)
        d = await pg.evaluate(DIAG)
        if d.get('err'): bad.append(f'{tag} 오버레이 없음'); return
        img = Image.open(io.BytesIO(await pg.screenshot())).convert('L')
        W,H = img.size; px = img.load()
        foot = d.get('foot')
        fills = []
        for b in d['rows']:
            if b['y'] < 2 or b['y']+b['h'] > 800: continue
            if foot is not None and b['y']+b['h'] > foot: continue
            if b['w'] < 24 or b['h'] < 24: bad.append(f"{tag} {b['sk']} 크기"); continue
            if b['below'] > -1 or b['above'] > 1: bad.append(f"{tag} {b['sk']} 카드 밖"); continue
            if b['clip'] > 1: bad.append(f"{tag} {b['sk']} 기호 잘림"); continue
            f = mean(px,W,H, b['x']+5, b['y']+6, b['w']-10, b['h']-12)
            fills.append((b, f))
        ready = [(b,f) for b,f in fills if 'ra-b-ready' in (b['cls'] or '')]
        other = [(b,f) for b,f in fills if 'ra-b-ready' not in (b['cls'] or '')]

        if sp == 0:
            wait = [b for b,f in fills if 'ra-b-wait' in (b['cls'] or '')]
            if d['ready'] == 0:
                bad.append(f"{tag} SP0: 투자 가능 표시가 0개 — 개방 행이면 광택이 유지돼야 함")
            hot = [(b,f) for b,f in fills if f >= 135 and 'ra-b-wait' not in (b['cls'] or '')]
            if len(wait) != len(ready):
                bad.append(f"{tag} SP0: 화면 내 금색 {len(ready)}개 중 감광 {len(wait)}개 — SP 부족 표시 누락")
            for b,f in hot:
                bad.append(f"{tag} SP0 인데 {b['sk']} '{b['t']}' 버튼이 밝음 {f:.0f} — 비활성처럼 안 보임")
        else:
            if d['ready'] < 3:
                bad.append(f"{tag} 투자 가능한 + 가 {d['ready']}개 (기대 3+)")
            for b,f in ready:
                if f < 150:
                    bad.append(f"{tag} 금색 + 인데 밝기 {f:.0f} (기대 150+) — 점등 안 됨")
            if ready and other:
                mn = min(f for _,f in ready); mx = max(f for _,f in other)
                if mn - mx < 40:
                    bad.append(f"{tag} 금색 {mn:.0f} vs 회색 {mx:.0f} 차 {mn-mx:.0f} (기대 40+)")
        for b,f in other:
            if f >= 150:
                bad.append(f"{tag} 비활성 카드 {b['sk']} '{b['t']}' 버튼이 아직 밝음 {f:.0f}")
        if d['overlaps']: bad.append(f"{tag} 카드 겹침 {d['overlaps'][:2]}")
        if errs: bad.append(f"{tag} 콘솔 에러: " + '; '.join(errs[:2]))
        log.append(f"{tag}: 버튼 {len(fills)}개 · 금색 {len(ready)} · 회색최대 {max([f for _,f in other], default=0):.0f} · 금색최소 {min([f for _,f in ready], default=0):.0f}")
        if rnd == 1:
            rp = await pg.evaluate("()=>{const o=document.getElementById('overlay-skill').querySelector('.rpanel');const r=o.getBoundingClientRect();return {x:Math.max(0,Math.round(r.left)),y:Math.max(0,Math.round(r.top)),width:Math.round(r.width),height:Math.min(844-Math.round(r.top),Math.round(r.height))};}")
            await pg.screenshot(path=os.path.join(OUT,f'v830_lab_sp{sp}.png'), clip=rp)
            z = await pg.evaluate("()=>{const es=document.querySelectorAll('#overlay-skill .sk-item');const a=es[0].getBoundingClientRect();const b=es[2].getBoundingClientRect();return {x:Math.max(0,Math.round(a.left)-6),y:Math.max(0,Math.round(a.top)-6),width:Math.round(b.right-a.left)+12,height:Math.round(a.height)+12};}")
            await pg.screenshot(path=os.path.join(OUT,f'v830_zoom_sp{sp}.png'), clip=z)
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
                await scenario(pw, r, f'ROUND{r}-SP0', 0, bad, log)
                await scenario(pw, r, f'ROUND{r}-SP3', 3, bad, log)
                print(f'BTN_OFF_ROUND {r}: ' + ('OK' if len(bad)==before else 'FAIL'))
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('BTN_OFF_VERIFY:FAIL')
        for b in bad[:12]: print('  '+b)
        sys.exit(1)
    print('BTN_OFF_VERIFY:OK  (3/3 라운드 × 2시나리오)')

asyncio.run(main())
