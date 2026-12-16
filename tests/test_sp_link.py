#!/usr/bin/env python3
"""v839 — ①T5 캡스톤 영구잠금 수복(선행 티어 판정) ②보유SP·활성화 표시가 g12 작업본과 연동
③SP 정합(누적 = 보유 + 투자합) ④비활성(실선)/잠금(점선) 구분
"""
import asyncio, json, os, socket, subprocess, sys, time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA=os.path.join(ROOT,'royal-arena'); PORT=4293
BASE="localStorage.clear();localStorage.setItem('ra_sp_mig_v2','1');localStorage.setItem('ra_sp_mig_v505','1');localStorage.setItem('ra_sk_mig_v771','1');localStorage.setItem('ra_map_seen_v1','{}');"
# A: 모든 선행 티어를 Lv2 로 채움 → 잠금 카드 0장이어야 한다(T5 포함)
SEED_A="localStorage.setItem('ra_sp_v1',JSON.stringify({sp:3,total:39}));localStorage.setItem('ra_skills_v1',JSON.stringify(" + \
 json.dumps({"off1":3,"off2":3,"off3":3,"off7":3,"def1":3,"def2":3,"def3":3,"def7":3,"mag1":3,"mag2":3,"mag3":3,"mag7":3}) + "));"
# B: 보유 SP 5 · 투자 0 → + 1회 후 보유 4 · Lv1 · 활성화 6/15
SEED_B="localStorage.setItem('ra_sp_v1',JSON.stringify({sp:5,total:5}));localStorage.setItem('ra_skills_v1','{}');"
OPEN="""()=>{ for(const s of ['#btn-skill','#btn-lab']){ const b=document.querySelector(s); if(b){ b.click(); return s; } }
 const ov=document.getElementById('overlay-skill'); if(ov) ov.classList.remove('hidden');
 try{ if(typeof renderSkillList==='function') renderSkillList(); }catch(e){} return 'forced'; }"""
READ="""()=>{
 const cards=[...document.querySelectorAll('#sk-grid .sk-item')];
 const spEl=document.getElementById('sk-sp'); const spTxt=spEl?spEl.textContent:'';
 const holder=[...spEl.querySelectorAll('.ra-sp-a')].map(e=>e.textContent).join('|');
 const nums=t=>[...String(t||'').matchAll(/(\\d+)/g)].map(m=>+m[1]);
 const first=nums(spTxt)[0];
 let st={},sk={};
 try{st=JSON.parse(localStorage.getItem('ra_sp_v1')||'{}');}catch(e){}
 try{sk=JSON.parse(localStorage.getItem('ra_skills_v1')||'{}');}catch(e){}
 let spent=0; for(const k in sk) spent+=(+sk[k]||0);
 return {n:cards.length, locks:cards.filter(c=>c.classList.contains('ra-lock')).length,
   act:(document.getElementById('ra-act-count')||{}).textContent||null,
   firstSp:first, holderNums:[...new Set(nums(holder))],
   audit:(window.__raSpAudit?window.__raSpAudit():null),
   storedSp:st, spent:spent,
   cards:cards.map(c=>({lv:(c.querySelector('.sk-lv')||{}).textContent||null,
     bd:(c.querySelector('.ra-sk-badge')||{}).textContent||null, cls:c.className})) };
}"""
async def run(pw, seed, buy, rnd, bad, log):
    br=await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c=await br.new_context(viewport={'width':390,'height':844},service_workers='block',
                               has_touch=True,is_mobile=True,device_scale_factor=2)
        pg=await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
        await c.add_init_script("try{"+BASE+seed+"}catch(e){}")
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html',wait_until='load')
        await pg.wait_for_timeout(4300)
        await pg.evaluate(OPEN); await pg.wait_for_timeout(1200)
        a=await pg.evaluate(READ)
        if a['n']!=15: bad.append(f"R{rnd} 카드 {a['n']}장 (15 기대)")
        if not buy:
            if a['locks']!=0:
                bad.append(f"R{rnd} 선행 충족인데 잠금 {a['locks']}장 유지 (T5 캡스톤 영구잠금 재발)")
            t5=[c2 for c2 in a['cards'] if 't5' in c2['cls']]
            if len(t5)!=3: bad.append(f"R{rnd} T5 카드 {len(t5)}장 (3 기대)")
            off=[c2['bd'] for c2 in t5 if c2['bd'] and '잠금' in c2['bd']]
            if off: bad.append(f"R{rnd} T5 캡스톤이 잠금 표시 {off}")
            log.append(f"R{rnd} A: 잠금 {a['locks']}/15 · T5={[c2['bd'] for c2 in t5]} · {a['act']}")
        else:
            hit=await pg.evaluate("""()=>{ const cs=[...document.querySelectorAll('#sk-grid .sk-item')];
              for(const c of cs){ const b=[...c.querySelectorAll('button')].find(x=>(x.textContent||'').trim()==='+');
                if(b && !b.disabled){ b.click(); return (c.querySelector('b')||{}).textContent; } } return null; }""")
            if not hit: bad.append(f"R{rnd} + 버튼을 누를 수 있는 카드가 없음(SP 5 보유)")
            await pg.wait_for_timeout(1300)
            b=await pg.evaluate(READ)
            tgt=[c2 for c2 in b['cards'] if c2['lv'] and c2['lv'].strip()=='Lv 1/3']
            if not tgt: bad.append(f"R{rnd} + 후 Lv 1/3 카드 없음")
            else:
                if '활성화' not in (tgt[0]['bd'] or '') or 'off' in (tgt[0]['bd'] or ''):
                    bad.append(f"R{rnd} Lv1 인데 배지 '{tgt[0]['bd']}' — 활성화 미연동")
            if b['act']!='활성화 6/15': bad.append(f"R{rnd} 카운트 '{b['act']}' (활성화 6/15 기대)")
            if b['firstSp']!=4: bad.append(f"R{rnd} 보유SP {b['firstSp']} (4 기대)")
            if b['holderNums'] and b['holderNums']!=[4]:
                bad.append(f"R{rnd} 패널 보유SP 표기 {b['holderNums']} (4 기대) — 덮어쓰기 재발")
            await pg.evaluate("()=>{const b=document.getElementById('btn-skill-save'); if(b) b.click();}")
            await pg.wait_for_timeout(2600)
            d=await pg.evaluate(READ)
            if d['spent']==0:            # v839: 커밋 타이밍 여유 1회 재확인
                await pg.wait_for_timeout(1500); d=await pg.evaluate(READ)
            if d['storedSp'].get('sp')!=4: bad.append(f"R{rnd} 저장 후 SP {d['storedSp']} (sp 4 기대)")
            if d['spent']!=1: bad.append(f"R{rnd} 저장 후 투자합 {d['spent']} (1 기대)")
            au=d['audit'] or {}
            if au and not au.get('invariantOk'):
                bad.append(f"R{rnd} SP 정합 실패 total={au.get('total')} sp={au.get('sp')} spent={au.get('spent')}")
            log.append(f"R{rnd} B: + 후 {b['act']} · 보유{b['firstSp']} · 저장후 sp={d['storedSp'].get('sp')} 투자={d['spent']} 정합={au.get('invariantOk')}")
        if errs: bad.append(f"R{rnd} 콘솔 {errs[:2]}")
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
            for r in range(1,4):
                b0=len(bad); await run(pw,SEED_A,False,r,bad,log)
                print(f'SP_ROUND {r}A: '+('OK' if len(bad)==b0 else 'FAIL'))
                b1=len(bad); await run(pw,SEED_B,True,r,bad,log)
                print(f'SP_ROUND {r}B: '+('OK' if len(bad)==b1 else 'FAIL'))
    finally: srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('SP_LINK:FAIL')
        for x in bad[:10]: print('  '+x)
        sys.exit(1)
    print('SP_LINK:OK')
asyncio.run(main())
