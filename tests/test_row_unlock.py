#!/usr/bin/env python3
"""v847 — 행 해금 사다리(승인 A안 0/6/12/18/24) + 개방 행의 + 버튼 계약

사용자 승인(2026-12-17): SP 지급=맵당 1 · 사다리=A안 · 활성화=행 개방 기준(투자해도 유지)
기대: 누적 0→1행(3칸) / 6→2행(6칸) / 12→3행(9칸) / 18→4행(12칸) / 24→5행(15칸)
"""
import asyncio, os, socket, subprocess, sys, time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA=os.path.join(ROOT,'royal-arena'); PORT=4325
LADDER={0:1, 6:2, 12:3, 18:4, 24:5}

ST = """()=>{
  const items=[...document.querySelectorAll('.sk-item,.tk-item')];
  const seen={}, tiles=[];
  for(const el of items){
    const id=el.getAttribute('data-sk')||'';
    if(id && seen[id]) continue;
    if(id) seen[id]=1;
    const m=(el.className||'').match(/(?:^|\\s)t([1-5])(?:\\s|$)/);
    const tier=m?+m[1]:0;
    if(!tier) continue;
    const bd=el.querySelector('.ra-sk-badge');
    const btns=[...el.querySelectorAll('button')];
    const plus=btns.filter(b=>(b.textContent||'').trim()==='+')[0]||null;
    tiles.push({id:id, tier:tier,
      open:(el.classList.contains('ra-open')||el.classList.contains('ra-on')||el.classList.contains('ra-max')),
      dis:plus?plus.disabled:null, title:plus?(plus.title||''):'',
      badge:bd?(bd.textContent||''):''});
  }
  let tot=0; try{ tot=JSON.parse(localStorage.getItem('ra_sp_v1')||'{}').total||0; }catch(e){}
  return {cum:tot, n:tiles.length, tiles:tiles, ladder:(window.__raRowUnlock?window.__raRowUnlock.ladder:null)};
}"""

async def run(pw, cum):
    br=await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c=await br.new_context(viewport={'width':390,'height':844},service_workers='block',has_touch=True,is_mobile=True)
        pg=await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:100]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html',wait_until='load'); await pg.wait_for_timeout(4200)
        await pg.evaluate("(v)=>{ localStorage.setItem('ra_sp_v1', JSON.stringify({sp:v,total:v})); localStorage.setItem('ra_skills_v1','{}'); }", cum)
        await pg.evaluate("()=>{ const ov=document.getElementById('overlay-skill'); if(ov) ov.classList.remove('hidden'); try{ renderSkillList(); }catch(e){} }")
        await pg.wait_for_timeout(2600)
        r=await pg.evaluate(ST); r['errs']=errs[:2]
        await c.close(); return r
    finally:
        await br.close()

async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--directory',ARENA],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for _ in range(60):
        try: s=socket.create_connection(('127.0.0.1',PORT),0.3); s.close(); break
        except OSError: time.sleep(0.1)
    from playwright.async_api import async_playwright
    bad,log=[],[]
    def chk(c,m):
        if not c: bad.append(m)
    try:
        async with async_playwright() as pw:
            for cum,rows in LADDER.items():
                r=await run(pw,cum)
                tiles=r['tiles']; n=len(tiles)
                opened=[t for t in tiles if t['open']]
                tiers=sorted(set(t['tier'] for t in opened))
                log.append('· 누적 %-2d → 개방 %d행(%s) 타일 %d/%d'%(cum,len(tiers),''.join('T%d'%x for x in tiers),len(opened),n))
                chk(n==15,'누적 %d: 타일 %d개(15 기대)'%(cum,n))
                chk(len(tiers)==rows,'누적 %d: 개방 행 %d(%d 기대)'%(cum,len(tiers),rows))
                chk(len(opened)==rows*3,'누적 %d: 개방 타일 %d(%d 기대)'%(cum,len(opened),rows*3))
                if r['errs']: bad.append('누적 %d: pageerror %s'%(cum,r['errs']))
            r=await run(pw,24); tiles=r['tiles']
            dis=[t for t in tiles if t['dis']]
            log.append('· 누적 24: + 비활성 %d개 · 배지 예시=%s'%(len(dis),(tiles[0]['badge'] or '')[:12]))
            chk(len(dis)==0,'누적 24: 개방 15칸 중 + 비활성 %d개 — 행 개방과 버튼 판정 불일치'%len(dis))
            r=await run(pw,6); tiles=r['tiles']
            lock=[t for t in tiles if t['tier']>=3]
            chk(all(t['dis'] for t in lock),'누적 6: T3 이상 + 가 눌림')
            chk(any('12' in (t['title'] or '') for t in lock),'누적 6: 잠금 사유(title)에 필요 누적 SP 없음')
            log.append('· 누적 6: T3 잠금 %d/9 · title 예=%s'%(sum(1 for t in lock if t['dis']),(lock[0]['title'] or '')[:24]))
    finally:
        srv.terminate()
    print('\n'.join(log))
    if bad:
        print('ROW_UNLOCK:FAIL')
        for x in bad[:12]: print('  '+x)
        sys.exit(1)
    print('ROW_UNLOCK:OK')
asyncio.run(main())
