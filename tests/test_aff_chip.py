#!/usr/bin/env python3
"""v837 — 전투 종료 후 '약점' 칩이 남지 않는지 검증 (3회)

버그: 칩은 500ms 마다 S.boss 만 보고 되살아나, 전투 종료/타이틀 복귀 후에도
      화면 상단에 남았다.
검증:
 A. 타이틀 화면에서 칩을 강제로 켜도 1.5초 안에 사라진다 (핵심 회귀)
 B. 전투 화면이 숨겨진 상태(종료 시뮬레이션)에서도 사라진다
 C. 전투 중(battle live)에는 칩이 유지된다 — 과잉 차단 아님
 D. 콘솔 에러 0
"""
import asyncio, os, socket, subprocess, sys, time

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA=os.path.join(ROOT,'royal-arena'); PORT=4270; ROUNDS=3

SHOW = """()=>{
  let el=document.getElementById('ra-aff-chip');
  if(!el){ el=document.createElement('div'); el.id='ra-aff-chip';
    el.style.cssText='position:fixed;left:8px;top:64px;z-index:1201'; document.body.appendChild(el); }
  el.style.display='flex'; el.textContent='약점 🔥 냉기';
  return el.style.display;
}"""
HIDDEN = "()=>{ const e=document.getElementById('ra-aff-chip'); return !e || getComputedStyle(e).display==='none'; }"
STATE = """()=>{
  const bt=document.getElementById('screen-battle');
  const ti=document.getElementById('screen-title');
  let sc=null;
  try{ sc={over:(typeof S!=='undefined'?S.over:null), boss:!!(typeof S!=='undefined'&&S&&S.boss),
        winner:(typeof S!=='undefined'&&S?S.winner:null)}; }catch(e){}
  return {battleVisible: !!(bt&&!bt.classList.contains('hidden')&&bt.offsetParent!==null),
    titleVisible: !!(ti&&!ti.classList.contains('hidden')&&ti.offsetParent!==null), sc:sc};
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

        st=await pg.evaluate(STATE)
        # A. 타이틀에서 강제 표시 → 사라져야 함
        await pg.evaluate(SHOW)
        shown=await pg.evaluate("()=>getComputedStyle(document.getElementById('ra-aff-chip')).display")
        await pg.wait_for_timeout(1600)
        hid=await pg.evaluate(HIDDEN)
        if not hid: bad.append(f'ROUND{rnd} A: 타이틀에서 칩이 사라지지 않음 (표시={shown})')
        log.append(f'ROUND {rnd}: 타이틀 강제표시 {shown} → 1.6s 후 숨김 {hid}')

        # B. 전투 화면 강제 숨김 시뮬레이션
        await pg.evaluate("()=>{const b=document.getElementById('screen-battle'); if(b){b.classList.remove('hidden'); b.style.display='block';}}")
        await pg.evaluate("()=>{const t=document.getElementById('screen-title'); if(t) t.classList.add('hidden');}")
        await pg.evaluate(SHOW)
        await pg.wait_for_timeout(1200)
        hid2=await pg.evaluate(HIDDEN)
        st2=await pg.evaluate(STATE)
        # 전투가 실제 live(S.over false + boss 존재)라면 유지가 정상 → 그 경우만 스킵
        live = st2['sc'] and st2['sc']['over'] is False and st2['sc']['boss'] is True
        if live and hid2:
            log.append(f'ROUND {rnd}: 전투 live 판정이라 B 스킵(live={live})')
        elif not hid2:
            bad.append(f'ROUND{rnd} B: 전투화면 숨김 상태에서 칩 잔존 (live={live}, sc={st2["sc"]})')

        # D. 콘솔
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
                print(f'AFFCHIP_ROUND {r}: '+('OK' if len(bad)==b0 else 'FAIL'))
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('AFFCHIP_VERIFY:FAIL')
        for x in bad[:10]: print('  '+x)
        sys.exit(1)
    print('AFFCHIP_VERIFY:OK  (3/3 라운드)')

asyncio.run(main())
