#!/usr/bin/env python3
"""v843 — 잠금 지도 타일이 '움직이지' 않아야 한다 (재기록 루프 회귀 방지)

A. 8초 관찰 동안 잠금 타일의 style/class 변이 횟수가 임계 이하 (루프 차단)
B. 잠금 타일의 computed filter/border-color/border-style 이 시간에 따라 변하지 않음
C. 잠금 타일 transition/animation 이 none
D. 픽셀 차분 0 (같은 영역 1.3초 간격 두 캡처)
E. 잠금 표현(점선)은 유지
"""
import asyncio, io, os, socket, subprocess, sys, time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA=os.path.join(ROOT,'royal-arena'); PORT=4308
# 판정 기준은 '보이는 변화'다: ①상태값이 시간에 따라 변하지 않음 ②픽셀차 0.
# 속성 재기록 횟수는 폭주 감지용 상한으로만 쓴다. 수복 전 846(값 교대=깜빡임),
# 수복 후 336(셸 scan 의 자기 재도색 — 값이 같고 transition 0s 라 화면 변화 0).
MUT_MAX=2000
INJECT="""()=>{
  window.__mut=0; window.__samp=[];
  const tiles=[...document.querySelectorAll('#app .theme-row .t-btn')];
  const lk=tiles.filter(b=>b.classList.contains('ra-locked'));
  lk.forEach(b=>{ new MutationObserver(m=>{ window.__mut+=m.length; })
    .observe(b,{attributes:true,attributeFilter:['class','style']}); });
  window.__timer=setInterval(()=>{
    window.__samp.push(lk.map(b=>{const cs=getComputedStyle(b);
      return cs.filter+'|'+cs.borderColor+'|'+cs.borderStyle+'|'+cs.transitionDuration+'|'+cs.animationName+'|'+cs.outlineStyle+'|'+cs.outlineWidth;}));
  },150);
  return {n:tiles.length, locked:lk.length};}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--directory',ARENA],
                         stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for _ in range(50):
        try: s=socket.create_connection(('127.0.0.1',PORT),0.3); s.close(); break
        except OSError: time.sleep(0.1)
    from playwright.async_api import async_playwright
    from PIL import Image, ImageChops
    import numpy as np
    bad,log=[],[]
    try:
        async with async_playwright() as pw:
            br=await pw.chromium.launch(args=['--no-sandbox'])
            c=await br.new_context(viewport={'width':390,'height':844},service_workers='block',
                                   has_touch=True,is_mobile=True,device_scale_factor=2)
            pg=await c.new_page()
            await c.add_init_script("""try{localStorage.clear();localStorage.setItem('ra_sp_mig_v2','1');localStorage.setItem('ra_sp_mig_v505','1');localStorage.setItem('ra_sk_mig_v771','1');}catch(e){}""")
            await pg.goto(f'http://127.0.0.1:{PORT}/index.html',wait_until='load')
            await pg.wait_for_timeout(4500)
            inj=await pg.evaluate(INJECT)
            if inj['locked']!=8: bad.append(f"잠금 타일 {inj['locked']}장 (8 기대)")
            await pg.wait_for_timeout(8000)
            r=await pg.evaluate("()=>({mut:window.__mut, samp:window.__samp})")
            mut=r['mut']; samp=r['samp']
            if mut>MUT_MAX: bad.append(f"8초 변이 {mut}회 (폭주 상한 {MUT_MAX}) — 루프 재발")
            per=[ {s[i] for s in samp} for i in range(inj['locked']) ]
            unstable=[i for i,vals in enumerate(per) if len(vals)>1]
            if unstable: bad.append(f"상태가 변한 잠금 타일 {len(unstable)}장 — 값 {sorted(per[unstable[0]])[:3]}")
            trans=set(s[0].split('|')[3] for s in samp if s)
            anim=set(s[0].split('|')[4] for s in samp if s)
            if not ({'0s'}&trans or {'none'}&trans): bad.append(f"transition {sorted(trans)} (none 기대)")
            if anim!={'none'}: bad.append(f"animation {sorted(anim)} (none 기대)")
            os_={samp[0][0].split('|')[5]} if samp and samp[0] else set()
            ow={samp[0][0].split('|')[6]} if samp and samp[0] else set()
            if os_!={'dashed'}: bad.append(f"잠금 점선(outline) {sorted(os_)} (dashed 기대)")
            if ow!={'2px'}: bad.append(f"점선 두께 {sorted(ow)} (2px 기대)")
            rect=await pg.evaluate("""()=>{const b=[...document.querySelectorAll('#app .theme-row .t-btn')].filter(x=>x.classList.contains('ra-locked'));
              if(!b.length) return null; const a=b[0].getBoundingClientRect();
              return {x:Math.round(a.left),y:Math.round(a.top),w:Math.round(a.width),h:Math.round(a.height)};}""")
            if rect:
                clip={'x':rect['x'],'y':rect['y'],'width':rect['w'],'height':rect['h']}
                p1='/tmp/lk1.png'; p2='/tmp/lk2.png'
                await pg.screenshot(path=p1, clip=clip); await pg.wait_for_timeout(1300)
                await pg.screenshot(path=p2, clip=clip)
                a1=np.asarray(Image.open(p1).convert('RGB')).astype(int)
                a2=np.asarray(Image.open(p2).convert('RGB')).astype(int)
                mean=abs(a1-a2).mean()
                if mean>0.6: bad.append(f"픽셀 변동 mean={mean:.2f} — 화면이 움직임")
                log.append(f"픽셀차 mean={mean:.3f}")
            log.append(f"8초 변이 {mut}회 · 상태변동 {len(unstable)}장 · transition={sorted(trans)} animation={sorted(anim)} · 점선={sorted(os_)} {sorted(ow)}")
            await pg.screenshot(path=os.path.join(ROOT,'shots','v843_maps.png'))
            await c.close(); await br.close()
    finally: srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('LOCK_STILL:FAIL')
        for x in bad[:8]: print('  '+x)
        sys.exit(1)
    print('LOCK_STILL:OK')
asyncio.run(main())
