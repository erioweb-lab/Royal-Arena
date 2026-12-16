#!/usr/bin/env python3
"""v846 — 보스 약점 표시가 '보스 속성'이 아니라 '약점 원소'를 적는지 검증

사용자 보고(2026-12-17, 캡처): "약점 🔥 냉기" — 아이콘은 화염(약점)인데
글자는 냉기(보스 속성). 약점 표시에 공격 속성이 아니라 약점이 나와야 한다.

계약
 1. weakOf(boss) 는 상성표 M 에서 1.5배 공격 원소를 돌려준다(손으로 적은 표 금지)
 2. 칩 문구는 **약점 원소 이름·아이콘**을 앞에 쓰고, 보스 속성은 '·보스' 뒤에만 쓴다
 3. 실제 전투에서 칩 문구가 같은 계약을 만족한다(보스 원소 ≠ 약점 원소)
"""
import asyncio, os, socket, subprocess, sys, time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA=os.path.join(ROOT,'royal-arena'); PORT=4318

CHECK = r"""()=>{
  const T=window.__raAffTable, ICO=window.__raAffIco, WEAK=window.__raAffWeakOf, TXT=window.__raAffChipText;
  const KO={fire:'화염',ice:'냉기',thunder:'번개',earth:'대지',poison:'맹독',holy:'신성',shadow:'망령',time:'시간',physical:'물리'};
  if(!WEAK||!TXT||!ICO) return {missing:String([!!WEAK,!!TXT,!!ICO])};
  const bosses=['fire','ice','thunder','earth','poison','holy','shadow','time'];
  const rows=[];
  for(const b of bosses){
    let best=null, hi=0;
    for(const a in T){ const v=(T[a]&&typeof T[a][b]==='number')?T[a][b]:1; if(v>hi){hi=v;best=a;} }
    const txt=TXT(b), wk=WEAK(b);
    rows.push({boss:b, want:best, mul:hi, got:wk, text:txt,
               ico:ICO[wk]||'', ko:KO[wk]||'', bossKo:KO[b]||'',
               weakFirst:(txt.indexOf('·보스')>0 ? txt.slice(0,txt.indexOf('·보스')).indexOf(KO[wk]||'')>=0 : txt.indexOf(KO[wk]||'')>=0)});
  }
  return {rows:rows};
}"""

LIVE = r"""()=>{
  const c=document.getElementById('ra-aff-chip');
  const w=window.__raAffBossElem?window.__raAffBossElem():null;
  return {shown: !!(c && getComputedStyle(c).display!=='none'),
          text: c? (c.textContent||''):null,
          weak: c? c.getAttribute('data-weak'):null,
          boss: c? c.getAttribute('data-boss'):null,
          expect: (window.__raAffChipText? window.__raAffChipText(w):null),
          bossElem: w};
}"""

async def main():
    bad, log = [], []
    def chk(cond, msg):
        if not cond: bad.append(msg)

    srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--directory',ARENA],
                         stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for _ in range(60):
        try: s=socket.create_connection(('127.0.0.1',PORT),0.3); s.close(); break
        except OSError: time.sleep(0.1)
    from playwright.async_api import async_playwright
    try:
        async with async_playwright() as pw:
            br=await pw.chromium.launch(args=['--no-sandbox'])
            c=await br.new_context(viewport={'width':390,'height':844},service_workers='block',
                                   has_touch=True,is_mobile=True)
            pg=await c.new_page(); errs=[]
            pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
            await pg.goto(f'http://127.0.0.1:{PORT}/index.html',wait_until='load')
            await pg.wait_for_timeout(4200)

            r=await pg.evaluate(CHECK)
            rows=r.get('rows') or []
            chk(bool(rows), 'API 없음/비어 있음 ' + str(r.get('missing')))
            for x in rows:
                log.append(f"· 보스 {x['boss']:7s} → 약점 {str(x['got']):7s}(×{x['mul']})  문구 '{x['text']}'")
                chk(x['got']==x['want'], f"{x['boss']}: 약점 계산 {x['got']} ≠ 표 최대 {x['want']}")
                chk(x['got']!=x['boss'], f"{x['boss']}: 약점이 보스 속성과 같음(라벨 오류 재발)")
                chk((x['ko'] or 'x') in (x['text'] or ''), f"{x['boss']}: 문구에 약점 이름 '{x['ko']}' 없음 — '{x['text']}'")
                chk((x['ico'] or 'x') in (x['text'] or ''), f"{x['boss']}: 문구에 약점 아이콘 없음 — '{x['text']}'")
                chk(x['weakFirst'], f"{x['boss']}: 약점 이름이 보스 속성 뒤에 있음 — '{x['text']}'")

            # 실제 전투 — 기본(로얄) 맵은 보스 원소 holy, 약점은 맹독
            # 실제 전투 화면에서 표시 계약 확인 — 보스 스폰은 자동 진행(수 분)이라
            # 표시 경로만 검증하기 위해 최소 보스 스텁을 넣는다(표시 로직은 보스 객체 존재만 본다).
            await pg.evaluate("()=>{ try{ document.getElementById('btn-start').click(); }catch(e){} }")
            await pg.wait_for_timeout(2500)
            stub=await pg.evaluate("""()=>{ const S2=(typeof S!=='undefined'&&S)||window.S; if(!S2) return 'noS';
              if(!S2.boss) S2.boss={dead:false,hp:100,maxHp:100,x:9,y:4,team:'red',key:'boss',isTower:false,r:0.6};
              return 'stub'; }""")
            log.append('· 보스 스텁 '+str(stub))
            live=await pg.evaluate(LIVE)
            for _ in range(20):
                if live.get('shown') is True: break
                await pg.wait_for_timeout(400)
                live=await pg.evaluate(LIVE)
            log.append(f"· 라이브 칩 shown={live['shown']} weak={live['weak']} text='{live['text']}'")
            chk(live['shown'] is True, '라이브: 전투 중인데 약점 칩이 안 보임')
            chk(live['text']==live['expect'], f"라이브 문구가 계약과 다름 '{live['text']}' vs '{live['expect']}'")
            chk(live['weak'] is not None and live['weak']!=live['boss'],
                f"라이브: data-weak({live['weak']}) 가 보스({live['boss']})와 같음")
            if errs: log.append('· pageerror '+str(errs[:2]))
            chk(not errs, 'pageerror '+str(errs[:2]))
            await c.close(); await br.close()
    finally:
        srv.terminate()
    print('\n'.join(log))
    if bad:
        print('AFF_CHIP_LABEL:FAIL')
        for x in bad[:12]: print('  '+x)
        sys.exit(1)
    print('AFF_CHIP_LABEL:OK')
asyncio.run(main())
