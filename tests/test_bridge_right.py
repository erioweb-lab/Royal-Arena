#!/usr/bin/env python3
"""v844 — 3다리 모드에서 오른쪽 다리로 유닛이 건너는지 (사용자 보고: 오른쪽 다리 통행 불가)

원인 가설: 이동/스냅 코드가 `BRIDGES[0]`·`BRIDGES[1]` **두 개만** 비교해 최근접 다리를 고른다.
3다리 모드 [3.5, 9, 14.5] 에서 오른쪽(14.5)은 절대 선택되지 않고 가운데(9)로 끌려간다.

판정:
 A. 3다리 모드 · 오른쪽(14.5)에서 출발 → 강을 건너고 **x 이탈(drift) 1.0 미만**
 B. 3다리 모드 · 가운데(9)에서 출발 → 정상 통행(대조군)
 C. 2다리 모드 · 오른쪽(14.5)에서 출발 → 정상 통행(회귀 대조군)
"""
import asyncio, json, os, socket, subprocess, sys, time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA=os.path.join(ROOT,'royal-arena'); PORT=4310

CASE="""(a)=>{
  BRIDGES.length=0; a.bxs.forEach(v=>BRIDGES.push(v));
  const R0=(typeof RIVER_Y0==='number')?RIVER_Y0:15, R1=(typeof RIVER_Y1==='number')?RIVER_Y1:17;
  const u={key:'knight',team:'blue',isTower:false,hp:900,maxHp:900,dead:false,r:0.4,
    c:{spd:1.8,r:0.4,flying:false,range:0.8,dmg:50,cd:1},
    x:a.x, y:R1+1.2, cd:0, swing:0, bob:0, target:null, stun:0, slowT:0, frozenT:0,
    burnT:0, warpT:0, spawnFx:0, building:false, life:0, dir:0, charging:false};
  u.target={x:a.x, y:R0-6, r:0.5, team:'red'};
  let drift=0;
  for(let i=0;i<240;i++){ moveUnit(u,0.05);
    const d=Math.abs(u.x-a.x); if(d>drift) drift=d; }
  return {finalY:+u.y.toFixed(2), finalX:+u.x.toFixed(2), drift:+drift.toFixed(2),
          crossed:(u.y<R0-0.4), stayed:(drift<1.0), R0:R0, R1:R1};
}"""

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
            br=await pw.chromium.launch(args=['--no-sandbox'])
            c=await br.new_context(viewport={'width':390,'height':844},service_workers='block',
                                   has_touch=True,is_mobile=True)
            pg=await c.new_page(); errs=[]
            pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
            await pg.goto(f'http://127.0.0.1:{PORT}/index.html?qa=battle',wait_until='load')
            await pg.wait_for_timeout(6500)
            cases=[('A 3다리/오른쪽',{'bxs':[3.5,9,14.5],'x':14.5}),
                   ('B 3다리/가운데',{'bxs':[3.5,9,14.5],'x':9}),
                   ('C 2다리/오른쪽',{'bxs':[3.5,14.5],'x':14.5})]
            for name,args in cases:
                r=await pg.evaluate(CASE,args)
                if r.get('err'): bad.append(f"{name}: moveUnit 오류 {r['err']}"); continue
                ok = r['crossed'] and r['stayed']
                log.append(f"{name}: 건넘={r['crossed']} 유지={r['stayed']} drift={r['drift']} "
                           f"최종=({r['finalX']},{r['finalY']}) 강={r['R0']}~{r['R1']}")
                if not ok:
                    bad.append(f"{name} 실패 — drift {r['drift']} (강 못 건넘 또는 다른 다리로 끌려감)")
            if errs: bad.append(f"콘솔 {errs[:2]}")
            await c.close(); await br.close()
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('BRIDGE_RIGHT:FAIL')
        for x in bad[:6]: print('  '+x)
        sys.exit(1)
    print('BRIDGE_RIGHT:OK')
asyncio.run(main())
