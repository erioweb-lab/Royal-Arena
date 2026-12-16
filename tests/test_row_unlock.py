#!/usr/bin/env python3
"""v841 — 행(Row) 단위 활성화: 누적 SP 사다리로 3칸이 함께 열린다.

A. 누적 0   → T1 3칸 활성화 / T2~T5 12칸 비활성
B. 누적 3   → T1·T2 6칸 활성화 / 9칸 비활성
C. 누적 7   → T1~T3 9칸 활성화 / 6칸 비활성
D. 누적 12  → T1~T4 12칸 활성화 / 3칸 비활성
E. 누적 18  → 15칸 전부 활성화
F. 같은 행 3칸은 배지 문구가 동일(행 단위 묶임) · 개방행의 + 는 눌린다(SP 보유 시)
"""
import asyncio, json, os, socket, subprocess, sys, time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA=os.path.join(ROOT,'royal-arena'); PORT=4301
CASES=[(0,3),(3,6),(7,9),(12,12),(18,15)]
BASE=("localStorage.clear();localStorage.setItem('ra_sp_mig_v2','1');"
      "localStorage.setItem('ra_sp_mig_v505','1');localStorage.setItem('ra_sk_mig_v771','1');")
STATE="""()=>{
  const cards=[...document.querySelectorAll('#sk-grid .sk-item')];
  const cnt=(document.getElementById('ra-act-count')||{}).textContent||null;
  const rows={};
  cards.forEach(c=>{ const t=c.dataset.tier||'?';
    (rows[t]=rows[t]||[]).push({
      sk:c.dataset.sk, lv:(c.querySelector('.sk-lv')||{}).textContent||'',
      badge:(c.querySelector('.ra-sk-badge')||{}).textContent||'',
      cls:c.className,
      plus:(()=>{const b=[...c.querySelectorAll('button')].find(x=>(x.textContent||'').trim()==='+');
                 return b?{dis:b.disabled,cls:b.className}:null;})()
    });
  });
  return {n:cards.length, cnt:cnt, rows:rows,
    active:cards.filter(c=>c.classList.contains('ra-open')||c.classList.contains('ra-on')||c.classList.contains('ra-max')).length};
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
            for cum,exp in CASES:
                c=await br.new_context(viewport={'width':390,'height':844},service_workers='block',
                                       has_touch=True,is_mobile=True,device_scale_factor=2)
                pg=await c.new_page(); errs=[]
                pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
                await c.add_init_script(BASE+"localStorage.setItem('ra_sp_v1',JSON.stringify({sp:5,total:%d}));localStorage.setItem('ra_skills_v1','{}');"%cum)
                await pg.goto(f'http://127.0.0.1:{PORT}/index.html',wait_until='load')
                await pg.wait_for_timeout(4300)
                await pg.evaluate("()=>{const b=document.getElementById('btn-skill'); if(b) b.click();}")
                await pg.wait_for_timeout(1400)
                st=await pg.evaluate(STATE)
                if st['n']!=15: bad.append(f"cum{cum} 카드 {st['n']}장")
                if st['active']!=exp: bad.append(f"cum{cum} 활성 {st['active']}칸 (기대 {exp})")
                # 행 단위 묶임: 같은 행 3칸의 배지 문구 동일
                for t in sorted(st['rows']):
                    bs={b.split(' ')[0] for b in (x['badge'] for x in st['rows'][t])}
                    if len(bs)!=1: bad.append(f"cum{cum} T{t} 배지 불일치 {sorted(bs)}")
                # 개방행은 비활성 문구가 없어야 한다
                for t in sorted(st['rows']):
                    openN=sum(1 for x in st['rows'][t] if '비활성' not in x['badge'])
                    if openN not in (0,3): bad.append(f"cum{cum} T{t} 개방 {openN}/3 (전부 아니면 전무여야)")
                if st['cnt'] and st['cnt'].strip()!=f'활성화 {exp}/15':
                    bad.append(f"cum{cum} 카운터 '{st['cnt']}' (활성화 {exp}/15 기대)")
                # 개방행 + 는 눌릴 수 있어야(SP 5 보유)
                if exp>=3:
                    t1p=st['rows']['1'][0]['plus']
                    if t1p and t1p['dis']: bad.append(f"cum{cum} T1 + 가 비활성 (SP 5 보유·개방행)")
                if errs: bad.append(f"cum{cum} 콘솔 {errs[:2]}")
                log.append(f"cum{cum}: 활성 {st['active']}/15 · {st['cnt']} · T1={[x['badge'] for x in st['rows']['1']]} T5={[x['badge'] for x in st['rows']['5']]}")
                await c.close()
            await br.close()
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('ROW_UNLOCK:FAIL')
        for x in bad[:12]: print('  '+x)
        sys.exit(1)
    print('ROW_UNLOCK:OK')
asyncio.run(main())
