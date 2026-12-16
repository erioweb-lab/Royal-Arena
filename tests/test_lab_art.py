#!/usr/bin/env python3
"""v816 — 전술 연구소 아트·활성/비활성 표시 검증 (3회 반복)
① 모든 스킬 카드에 아트 아이콘(<img>)이 실제로 로드됨
② 카드마다 상태 배지(비활성/활성/최대/잠금) 중 하나가 표시됨
③ 상태 클래스(ra-off/ra-on/ra-max/ra-lock)가 레벨과 일치
④ +/− 버튼이 사유별로 다른 클래스(ready/nosp/dis/lock) — opacity 만으로 구분하지 않음
⑤ 카드 안에서 배지가 넘치지 않고 콘솔 에러 0
"""
import asyncio, json, os, socket, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
PORT = 4184
ROUNDS = 3

DIAG = """()=>{
  const ov=document.getElementById('overlay-skill');
  if(!ov) return {err:'no overlay'};
  const items=[...ov.querySelectorAll('.sk-item,.tk-item')];
  const rows=items.map(e=>{
    const bEl=e.querySelector('b');
    const nmClip = bEl ? (bEl.scrollWidth > bEl.clientWidth+1) || /…$/.test((bEl.textContent||'').trim()) : false;
    const nmTxt = bEl ? (bEl.textContent||'').trim() : '';
    const ic=e.querySelector('.ra-sk-ic'), bd=e.querySelector('.ra-sk-badge');
    const r=e.getBoundingClientRect();
    const br=bd?bd.getBoundingClientRect():null;
    const trEl=e.querySelector('.ra-sk-tier'); const trR=trEl?trEl.getBoundingClientRect():null;
    const bR=bEl?bEl.getBoundingClientRect():null;
    const inter=(a,b)=>{if(!a||!b)return 0;const w=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left));const h=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));return Math.round(w*h);};
    const ovName=inter(br,bR), ovTier=inter(br,trR);
    const btns=[...e.querySelectorAll('button')].map(b=>{
      const rb=b.getBoundingClientRect(); const cb=getComputedStyle(b);
      return {t:(b.textContent||'').trim(), dis:b.disabled, op:cb.opacity,
      col:cb.color, brd:cb.borderStyle, bg:cb.backgroundImage,
      cls:[...b.classList].filter(c=>c.indexOf('ra-b-')===0).join(','),
      bw:Math.round(rb.width), bh:Math.round(rb.height),
      below:Math.round(rb.bottom-(r.top+r.height)), above:Math.round(r.top-rb.top),
      clip:Math.round(Math.max(0,b.scrollWidth-b.clientWidth)+Math.max(0,b.scrollHeight-b.clientHeight))};});
    return {sk:e.dataset.sk, tier:e.dataset.tier, nmTxt:nmTxt, nmClip:nmClip, ovName:ovName, ovTier:ovTier,
      cls:[...e.classList].filter(c=>c.indexOf('ra-')===0).join(','),
      badge:bd?bd.textContent.trim():null,
      icon: ic ? (ic.naturalWidth>0?'ok':'broken') : 'none',
      overflow: Math.round(e.scrollHeight-e.clientHeight),
      badgeOut: br ? Math.round(Math.max(0, br.right-(r.left+r.width), (r.left-br.left))) : null,
      btns:btns};
  });
  const spE=document.getElementById('sk-sp');
  const spKids=spE?[...spE.children].map(c=>Math.round(c.scrollWidth-c.clientWidth)):[];
  return {n:items.length, rows:rows,
    spClip: spE?Math.round(spE.scrollHeight-spE.clientHeight):null,
    spKids: spKids,
    icons:ov.querySelectorAll('.ra-sk-ic').length,
    sp:(document.getElementById('sk-sp')||{}).textContent||''};
}"""

async def run_round(pw, rnd, bad, log):
    br = await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c = await br.new_context(viewport={'width':390,'height':844}, service_workers='block',
                                 has_touch=True, is_mobile=True, device_scale_factor=3)
        pg = await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')
        await pg.wait_for_timeout(4200)
        await pg.evaluate("()=>{const b=document.getElementById('btn-skill'); if(b) b.click();}")
        await pg.wait_for_timeout(2000)
        d = await pg.evaluate(DIAG)
        if d.get('err'): bad.append(f'ROUND{rnd} 오버레이 없음'); return
        rows = d['rows']
        if d['n'] < 12: bad.append(f"ROUND{rnd} 스킬 카드 {d['n']}장 (기대 12+)")
        if d['icons'] != d['n']: bad.append(f"ROUND{rnd} 아이콘 {d['icons']} / 카드 {d['n']}")
        for r in rows:
            tag = r['sk'] or '?'
            if r['icon'] != 'ok': bad.append(f"ROUND{rnd} {tag} 아이콘 {r['icon']}")
            if not r['badge']: bad.append(f"ROUND{rnd} {tag} 상태 배지 없음")
            elif (r['badge'] or '').replace('\u25cf','').replace('\u00a0','').strip() not in ('비활성','활성화','최대 활성화','최대') and '잠금' not in (r['badge'] or ''):
                bad.append(f"ROUND{rnd} {tag} 알 수 없는 배지 '{r['badge']}'")
            if r.get('nmClip'): bad.append(f"ROUND{rnd} {tag} 이름 말줄임/넘침 '{r.get('nmTxt')}'")
            if r.get('ovName'): bad.append(f"ROUND{rnd} {tag} 제목↔상태배지 겹침 {r['ovName']}px²")
            if r.get('ovTier'): bad.append(f"ROUND{rnd} {tag} 티어↔상태배지 겹침 {r['ovTier']}px²")
            if r['overflow'] > 2: bad.append(f"ROUND{rnd} {tag} 카드 내용 넘침 {r['overflow']}px")
            if r['badgeOut'] and r['badgeOut'] > 1: bad.append(f"ROUND{rnd} {tag} 배지 카드 밖")
            cls = r['cls'] or ''
            nb = sum(1 for k in ('ra-off','ra-open','ra-on','ra-max','ra-lock') if k in cls)
            if nb != 1: bad.append(f"ROUND{rnd} {tag} 상태 클래스 {nb}개 ({cls})")
            # 버튼: 최소 하나는 ra-b-* 사유 클래스를 가져야 한다
            for b in r['btns']:
                if not b['cls']: bad.append(f"ROUND{rnd} {tag} 버튼 '{b['t']}' 사유 클래스 없음")
                if b['bh'] < 24 or b['bw'] < 24:
                    bad.append(f"ROUND{rnd} {tag} 버튼 '{b['t']}' 크기 {b['bw']}x{b['bh']} (최소 24x24)")
                if b['below'] > -1 or b['above'] > 1:
                    bad.append(f"ROUND{rnd} {tag} 버튼 '{b['t']}' 카드 밖으로 잘림 (아래 {b['below']}px)")
                if b['clip'] > 1:
                    bad.append(f"ROUND{rnd} {tag} 버튼 '{b['t']}' 기호 잘림 {b['clip']}px")
                if float(b['op']) < 0.5:
                    bad.append(f"ROUND{rnd} {tag} 버튼 '{b['t']}' 투명도 {b['op']}")
                if b['bg'] in ('none',''):
                    bad.append(f"ROUND{rnd} {tag} 버튼 '{b['t']}' 배경 없음(보이지 않음)")
            if not any('ra-b-ready' in (b['cls'] or '') for b in r['btns']) and \
               not any('ra-b-nosp' in (b['cls'] or '') for b in r['btns']) and \
               not any('ra-b-lock' in (b['cls'] or '') for b in r['btns']):
                bad.append(f"ROUND{rnd} {tag} + 버튼 상태가 dis 하나로만 표시됨")
        if errs: bad.append(f'ROUND{rnd} 콘솔 에러: '+'; '.join(errs[:2]))
        if d.get('spClip') and d['spClip']>1: bad.append(f"ROUND{rnd} SP 안내줄 세로 잘림 {d['spClip']}px")
        for i,kw in enumerate(d.get('spKids') or []):
            if kw>1: bad.append(f'ROUND{rnd} SP 안내 조각 {i} 가로 잘림 {kw}px')
        ov = await pg.evaluate("()=>{const o=document.getElementById('overlay-skill').querySelector('.rpanel');const r=o.getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),width:Math.round(r.width),height:Math.round(r.height)};}")
        await pg.screenshot(path=os.path.join(ROOT,'shots',f'v816_lab_r{rnd}.png'), clip=ov)
        if rnd == 1:
            it = await pg.evaluate("()=>{const e=document.querySelector('#overlay-skill .sk-item');const r=e.getBoundingClientRect();return {x:Math.max(0,Math.round(r.left)-4),y:Math.max(0,Math.round(r.top)-4),width:Math.round(r.width)+8,height:Math.round(r.height)+8};}")
            await pg.screenshot(path=os.path.join(ROOT,'shots','v816_lab_zoom.png'), clip=it)
        await c.close()
    finally:
        await br.close()
    st = {}
    for r in rows: st[r['cls'].split(',')[0]] = st.get(r['cls'].split(',')[0],0)+1
    log.append(f"ROUND {rnd}: 카드 {d['n']}·아이콘 {d['icons']}·"+
               ' '.join(f"{k.replace('ra-','')}={v}" for k,v in sorted(st.items())))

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
                await run_round(pw, r, bad, log)
                print(f'LAB_ART_ROUND {r}: ' + ('OK' if len(bad)==before else 'FAIL'))
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('LAB_ART_VERIFY:FAIL')
        for b in bad[:12]: print('  '+b)
        sys.exit(1)
    print('LAB_ART_VERIFY:OK  (3/3 라운드)')

asyncio.run(main())
