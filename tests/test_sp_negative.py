#!/usr/bin/env python3
"""v848 — 보유 SP 가 음수로 표시/저장되지 않는지 (사용자 캡처 '보유 SP -1')

원인: 표시 폴백 labSp()=st.sp-Σ(미저장 증가분) 이 하한 없이 음수를 그렸다.
수복: 폴백을 '누적 − 투자합'(총량 기준) 으로 바꾸고 하한 0, 저장값 음수는 부팅 시 복구.
"""
import asyncio, os, re, socket, subprocess, sys, time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA=os.path.join(ROOT,'royal-arena'); PORT=4331

M="""()=>{
  const el=document.getElementById('sk-sp');
  let st=null,sk=null;
  try{ st=JSON.parse(localStorage.getItem('ra_sp_v1')||'null'); }catch(e){}
  try{ sk=JSON.parse(localStorage.getItem('ra_skills_v1')||'null'); }catch(e){}
  const items=[...document.querySelectorAll('.sk-item,.tk-item')];
  return {panel:el?(el.textContent||'').replace(/\\s+/g,' '):null, sp:st, sk:sk, n:items.length,
          audit:(window.__raSpAudit2?window.__raSpAudit2():null), ver:(document.getElementById('verchip')||{}).textContent};
}"""

async def run(pw, seed_sp, seed_sk, clicks):
    br=await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c=await br.new_context(viewport={'width':390,'height':844},service_workers='block',has_touch=True,is_mobile=True)
        pg=await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html',wait_until='load'); await pg.wait_for_timeout(4200)
        await pg.evaluate("(a)=>{ localStorage.setItem('ra_sp_v1', JSON.stringify({sp:a.s,total:9})); localStorage.setItem('ra_skills_v1', JSON.stringify(a.k)); }",
                          {'s':seed_sp,'k':seed_sk})
        await pg.reload(wait_until='load'); await pg.wait_for_timeout(4800)
        await pg.evaluate("()=>{ const ov=document.getElementById('overlay-skill'); if(ov) ov.classList.remove('hidden'); try{ renderSkillList(); }catch(e){} }")
        await pg.wait_for_timeout(2400)
        r=await pg.evaluate(M)
        for _ in range(clicks):
            await pg.evaluate("""()=>{ const it=[...document.querySelectorAll('.sk-item,.tk-item')];
              for(const c2 of it){ const b=[...c2.querySelectorAll('button')].filter(x=>(x.textContent||'').trim()==='+')[0];
                if(b && !b.disabled){ b.click(); return true; } } return false; }""")
            await pg.wait_for_timeout(700)
        r2=await pg.evaluate(M)
        r2['errs']=errs[:2]
        await c.close(); return r, r2
    finally:
        await br.close()

async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--directory',ARENA],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for _ in range(60):
        try: s=socket.create_connection(('127.0.0.1',PORT),0.3); s.close(); break
        except OSError: time.sleep(0.1)
    from playwright.async_api import async_playwright
    bad,log=[],[]
    def chk(cond,msg):
        if not cond: bad.append(msg)
    FULL={'off1':3,'def1':2,'mag1':2,'off2':1,'mag2':1}   # 9 SP 소진
    try:
        async with async_playwright() as pw:
            # 1 저장값이 음수여도 부팅 복구 후 표시가 0
            a,b=await run(pw,-1,FULL,0)
            log.append('· 시드 sp=-1 → 표시 "%s" / 저장 %s'%((a['panel'] or '')[:26], a['sp']))
            chk(a['sp']['sp']>=0, '1: 부팅 복구 실패 — 저장 sp=%s'%a['sp'])
            chk('-1' not in (a['panel'] or '').replace('누적 9',''), '1: 패널에 음수 표시')
            chk(a['audit'] and a['audit'].get('ok'), '1: SP 정합 실패 %s'%a['audit'])
            # 2 완전 소진 상태에서 + 연타해도 음수/음수표시 없음
            a2,b2=await run(pw,0,FULL,6)
            log.append('· sp=0 전액투자 +연타 → 표시 "%s" / 저장 %s'%((b2['panel'] or '')[:26], b2['sp']))
            chk(b2['sp']['sp']>=0, '2: 연타 후 저장 sp=%s'%b2['sp'])
            chk(not re.search(r'-\d', (b2['panel'] or '')), '2: 패널에 음수 표시 "%s"'%b2['panel'])
            chk(b2['audit'] and b2['audit'].get('ok'), '2: 정합 실패 %s'%b2['audit'])
            # 3 음수 표시용 문자열 sanity (소스)
            src=open(os.path.join(ARENA,'js','g47-lab-art.js'),encoding='utf-8').read()
            chk('Math.max(0, s - used)' in src, '3: labSp 하한 0 미적용')
            chk('SP 부족: + 감광' in src, '3: 범례 문구가 갱신되지 않음')
    finally:
        srv.terminate()
    print('\n'.join(log))
    if bad:
        print('SP_NEGATIVE:FAIL')
        for x in bad[:10]: print('  '+x)
        sys.exit(1)
    print('SP_NEGATIVE:OK')
asyncio.run(main())
