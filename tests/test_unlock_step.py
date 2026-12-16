#!/usr/bin/env python3
"""v845 — 난이도·지도 해금 사다리 '한 칸씩' 계약 검증

사용자 보고: 보통 잠든 신계 완료 후 악몽 전체 선택 가능 / 지옥 로얄 클래식 선택 가능.

실측된 근본 원인: 난이도를 바꿔도 선택 인덱스(ra_map_v1)가 클램프되지 않아
잠긴 지도로 배틀이 시작되고, 그 승리가 상위 난이도 사다리를 오염시킨다
(record(curDiff, 8) → d1=8 → 악몽 9/9 + 지옥 해금).

판정 항목
 1. 초기 상태 — 보통만, 지도 1/9
 2. 난이도 전환 시 잠긴 지도가 선택값으로 남지 않는다(선택 클램프)
 3. 잠긴 인덱스로 승리를 기록해도 사다리가 오염되지 않는다(기록 가드)
 4. 사다리 불변식 I1·I2 위반이 자동 정정된다(하위 진행은 보존)
 5. 초기화 목록에 사다리 키가 포함되고, 초기화 후 1/9 로 돌아온다
 6. 지옥 진입 시 지도 테마 매핑이 로얄 클래식(classic)인지 실측
"""
import asyncio, os, socket, subprocess, sys, time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA=os.path.join(ROOT,'royal-arena'); PORT=4317
SETTLE=3000

ST="""()=>{
  const U=window.__raUnlock;
  const t=[...document.querySelectorAll('.theme-row .t-btn')];
  const d=[...document.querySelectorAll('#diff-row .ra-dbtn')];
  const num=k=>{const v=parseInt(localStorage.getItem(k)||'',10);return isNaN(v)?null:v;};
  return {diff:U.curDiff(), d0:num('ra_map_clear_d0'), d1:num('ra_map_clear_d1'), d2:num('ra_map_clear_d2'),
    sel:num('ra_map_v1'), mapUn:U.mapUn(U.curDiff()),
    unlocked:[...t].filter(b=>!b.classList.contains('ra-locked')).length,
    lockedSel:(t[num('ra_map_v1')]? t[num('ra_map_v1')].classList.contains('ra-locked') : null),
    diffLock:[...d].map(b=>b.classList.contains('ra-locked')),
    gates:[U.diffUn(0),U.diffUn(1),U.diffUn(2)]};
}"""
REC="""(a)=>{ const U=window.__raUnlock; U.record(a.d, a.i);
  const num=k=>{const v=parseInt(localStorage.getItem(k)||'',10);return isNaN(v)?null:v;};
  return {d0:num('ra_map_clear_d0'), d1:num('ra_map_clear_d1'), d2:num('ra_map_clear_d2'),
          hell:U.diffUn(2)}; }"""

async def case(pw, seed, extra=None, post=1500):
    br=await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c=await br.new_context(viewport={'width':390,'height':844},service_workers='block',
                               has_touch=True,is_mobile=True)
        pg=await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html',wait_until='load')
        await pg.wait_for_timeout(4200)
        await pg.evaluate("(s)=>{ for(const k in s) localStorage.setItem(k,s[k]); }", seed)
        await pg.wait_for_timeout(SETTLE)
        r=await pg.evaluate(ST)
        r['errs']=errs[:2]
        if extra:
            r['extra']=await pg.evaluate(extra[0], extra[1])
            await pg.wait_for_timeout(post)
            r['after']=await pg.evaluate(ST)
        await c.close()
        return r
    finally:
        await br.close()

async def main():
    bad,log=[],[]
    def chk(cond, msg):
        if not cond: bad.append(msg)

    # 5a 정적 계약 — 초기화 목록에 사다리 키가 있어야 한다
    src=open(os.path.join(ARENA,'js','g2-sprite-assets.js'),encoding='utf-8').read()
    line=[l for l in src.split('\n') if 'function __raWipeMapProgress' in l]
    listline=line[0] if line else ''
    for k in ('ra_map_clear_d0','ra_map_clear_d1','ra_map_clear_d2'):
        chk(("'%s'"%k) in listline, f"5a: 초기화 목록에 {k} 없음")
    hdr=[l for l in open(os.path.join(ARENA,'index.html'),encoding='utf-8') if 'g48-unlock-clamp' in l]
    log.append(f"5a 초기화목록 사다리키 3종 + g48 등록 {len(hdr)}건")

    srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--directory',ARENA],
                         stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for _ in range(50):
        try: s=socket.create_connection(('127.0.0.1',PORT),0.3); s.close(); break
        except OSError: time.sleep(0.1)
    from playwright.async_api import async_playwright
    try:
        async with async_playwright() as pw:
            # 1 초기
            r=await case(pw, {'ra_map_clear_d0':'-1','ra_map_clear_d1':'-1','ra_map_clear_d2':'-1',
                              'ra_map_clear_v1':'-1','ra_diff_v1':'0','ra_map_v1':'0'})
            log.append(f"1 초기: gates={r['gates']} 해금={r['unlocked']}/9 sel={r['sel']}")
            chk(r['gates']==[True,False,False], '1: 게이트 [O,X,X] 아님 '+str(r['gates']))
            chk(r['unlocked']==1, f"1: 초기 해금 {r['unlocked']}/9 (1 기대)")

            # 2 보통 완주 후 악몽 — 선택값 8 이 잠금이면 클램프
            r=await case(pw, {'ra_map_clear_d0':'8','ra_map_clear_d1':'-1','ra_map_clear_d2':'-1',
                              'ra_map_clear_v1':'8','ra_diff_v1':'1','ra_map_v1':'8'})
            log.append(f"2 보통완주→악몽: d1={r['d1']} sel={r['sel']} 해금={r['unlocked']}/9 "
                       f"잠긴곳선택={r['lockedSel']} gates={r['gates']}")
            chk(r['d1']==-1, f"2: d1 {r['d1']} (-1 기대)")
            chk(r['gates']==[True,True,False], '2: 게이트 [O,O,X] 아님 '+str(r['gates']))
            chk(r['unlocked']==1, f"2: 악몽 해금 {r['unlocked']}/9 (1 기대) — 전체해금 재발")
            chk(r['sel'] is not None and r['sel']<=0, f"2: 선택 클램프 안 됨 sel={r['sel']}")
            chk(r['lockedSel'] is False, '2: 선택된 타일이 잠금 상태')

            # 3 잠긴 인덱스 승리 기록 시도 → 지옥이 열리면 안 된다
            r=await case(pw, {'ra_map_clear_d0':'8','ra_map_clear_d1':'-1','ra_map_clear_d2':'-1',
                              'ra_map_clear_v1':'8','ra_diff_v1':'1','ra_map_v1':'0'},
                         (REC,{'d':1,'i':8}))
            ex=r.get('extra') or {}
            log.append(f"3 기록가드: record(1,8) → d1={ex.get('d1')} hell={ex.get('hell')}")
            chk(ex.get('hell') is False, f"3: 잠긴 idx 기록으로 지옥이 열림 (d1={ex.get('d1')})")
            chk(ex.get('d1') is not None and ex.get('d1')<=0, f"3: 기록값이 프론티어로 접히지 않음 d1={ex.get('d1')}")

            # 4 불변식 위반(d0=3 인데 d1=8·d2=5) → 상위만 무효화, 하위 보존
            r=await case(pw, {'ra_map_clear_d0':'3','ra_map_clear_d1':'8','ra_map_clear_d2':'5',
                              'ra_map_clear_v1':'3','ra_diff_v1':'0','ra_map_v1':'0'})
            log.append(f"4 불변식정정: d0={r['d0']} d1={r['d1']} d2={r['d2']} diff={r['diff']} gates={r['gates']}")
            chk(r['d0']==3, f"4: 하위 진행이 깎임 d0={r['d0']} (3 기대)")
            chk(r['d1']==-1, f"4: d1 {r['d1']} (-1 기대)")
            chk(r['d2']==-1, f"4: d2 {r['d2']} (-1 기대)")

            # 5 초기화(셸·프로필 리셋과 같은 키 제거) 후 1/9 복귀
            r=await case(pw, {'ra_map_clear_d0':'8','ra_map_clear_d1':'3','ra_map_clear_d2':'-1',
                              'ra_map_clear_v1':'8','ra_diff_v1':'1','ra_map_v1':'4'},
                         ("()=>{ ['ra_map_clear_d0','ra_map_clear_d1','ra_map_clear_d2','ra_map_clear_v1','ra_diff_v1','ra_map_v1'].forEach(function(k){ localStorage.removeItem(k); }); return 'wiped'; }", None),
                         post=1600)
            af=r.get('after') or {}
            log.append(f"5 초기화: d0={af.get('d0')} d1={af.get('d1')} diff={af.get('diff')} 해금={af.get('unlocked')}/9")
            chk(af.get('d0') in (None,-1), f"5: 초기화 후 d0 {af.get('d0')}")
            chk(af.get('d1') in (None,-1), f"5: 초기화 후 d1 {af.get('d1')}")
            chk(af.get('unlocked')==1, f"5: 초기화 후 해금 {af.get('unlocked')}/9 (1 기대)")

            # 6 지옥 진입 — 지도 테마 매핑 실측(증상 ③ 확인)
            r=await case(pw, {'ra_map_clear_d0':'8','ra_map_clear_d1':'8','ra_map_clear_d2':'-1',
                              'ra_map_clear_v1':'8','ra_diff_v1':'2','ra_map_v1':'0'},
                         ("()=>{ try{ var mid=null; try{ mid=__raUnlock.dispToMap(0); }catch(e){}\n"
                          "  return {diff:__raUnlock.curDiff(), sel:parseInt(localStorage.getItem('ra_map_v1')||'0',10),\n"
                          "          theme:(typeof S!=='undefined'&&S?S.theme:null), mapId:(window.__raMAPS&&mid!=null)?__raMAPS[mid].id:null}; }catch(e){ return {err:String(e).slice(0,80)}; } }", None))
            ex=r.get('extra') or {}
            log.append(f"6 지옥: diff={ex.get('diff')} sel={ex.get('sel')} theme={ex.get('theme')} "
                       f"mapId={ex.get('mapId')} 해금={r['unlocked']}/9")
            chk(r['unlocked']==1, f"6: 지옥 해금 {r['unlocked']}/9 (1 기대)")
            chk(ex.get('mapId')=='royal', f"6: 지옥 선택 idx 가 로얄 클래식이 아님 mapId={ex.get('mapId')}")

            for r in []: pass
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('UNLOCK_STEP:FAIL')
        for x in bad[:12]: print('  '+x)
        sys.exit(1)
    print('UNLOCK_STEP:OK')
asyncio.run(main())
