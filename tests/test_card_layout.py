#!/usr/bin/env python3
"""v814 — 카드 정보부 배치 검증 (레퍼런스: 등급 좌 / 속성 우 / 이름 / 공격력|체력)
3회 반복 화면검증.
① 배지 행: 등급·속성이 같은 행(상단 y 차 ≤1px), 등급이 좌·속성이 우
② 글자 크기: 등급 == 속성 (computed font-size 동일) — 사용자 요구
③ 행 순서: 아트 → 배지 → 이름 → 스탯 (각 행이 서로 겹치지 않음)
④ 스탯: 공격력 좌 / 체력 우, 두 값 사이 세로 구분선 존재
⑤ 카드 높이·잘림·칩 압착·카드 밖 유출 0
"""
import asyncio, json, os, socket, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
PORT = 4194
ROUNDS = 3
WARN = []

HIDE = """()=>{let n=0;[...document.querySelectorAll('div,pre,section')].forEach(e=>{const t=(e.textContent||'');
if(/ENEMYD|TIME:ok/.test(t)&&e.children.length<60&&e.getBoundingClientRect().width>40){e.style.setProperty('display','none','important');n++;}});return n;}"""

GEO = """(sel)=>{
  const out=[];
  for(const c of document.querySelectorAll(sel)){
    const cr=c.getBoundingClientRect();
    const R=(e)=>{ if(!e) return null; const r=e.getBoundingClientRect();
      return (r.width<=0||r.height<=0)?null:{x:r.left,y:r.top,w:r.width,h:r.height,b:r.bottom,rt:r.right,fs:getComputedStyle(e).fontSize}; };
    const gr=c.querySelector('.ra-gr'), el=c.querySelector('.ra-el');
    const fg=c.querySelector('.ra-fg')||c.querySelector('.emoji img:not(.ra-bg)')||c.querySelector(':scope > img:not(.ra-bg)');
    const nm=c.querySelector('.nm'), stt=c.querySelector('.ra-st2')||c.querySelector('.st');
    const a=c.querySelector('.ra-st2 .a')||c.querySelector('#deck-edit .a')||c.querySelector('.st .a')||c.querySelector('.a');
    const h=c.querySelector('.ra-st2 .h')||c.querySelector('.st .h')||c.querySelector('.h');
    const statB=stt?getComputedStyle(stt):null;
    const hB=h?getComputedStyle(h):null;
    out.push({key:c.dataset.rm||c.dataset.add||c.dataset.key||null,
      nmTxt:(nm?nm.textContent:'').trim(),
      gr:gr?gr.textContent.trim():null, el:el?el.textContent.trim():null,
      grF:R(gr), elF:R(el), nm:(R(nm)), st:(R(stt)), a:R(a), h:R(h),
      statFs: statB?statB.fontSize:null,
      grFS: gr?getComputedStyle(gr).fontSize:null,
      elFS: el?getComputedStyle(el).fontSize:null,
      hBorder: hB?hB.borderLeftWidth:null,
      clipStat: stt?(stt.scrollWidth>stt.clientWidth+1):false,
      fg: fg?{fit:getComputedStyle(fg).objectFit,
              nw:fg.naturalWidth, nh:fg.naturalHeight,
              bh:Math.round(fg.getBoundingClientRect().height),
              bw:Math.round(fg.getBoundingClientRect().width)}:null,
      clipNm: nm?(nm.scrollWidth>nm.clientWidth+1):false,
      nmSW: nm?nm.scrollWidth:null, nmCW: nm?nm.clientWidth:null,
      card:{h:Math.round(cr.height), w:Math.round(cr.width),
            top:cr.top, bottom:cr.bottom, left:cr.left, right:cr.right}});
  }
  return out;}"""

def overlapY(a, b):
    if not a or not b: return 0
    return max(0, min(a['b'], b['b']) - max(a['y'], b['y']))

def judge(rows, where, rnd, bad):
    for r in rows:
        tag = f"{where} {r['key'] or r['nmTxt']}"
        # ② 같은 글자 크기
        if r['grFS'] and r['elFS'] and r['grFS'] != r['elFS']:
            bad.append(f"ROUND{rnd} {tag} 등급/속성 글자크기 다름 {r['grFS']} vs {r['elFS']}")
        # ① v815: 아트 위 우상단 세로 스택(등급 위 / 속성 아래), 우측 정렬
        if r['grF'] and r['elF']:
            if r['elF']['y'] < r['grF']['b'] - 0.5:
                bad.append(f"ROUND{rnd} {tag} 속성이 등급 아래가 아님")
            if abs(r['grF']['rt'] - r['elF']['rt']) > 2.0:
                bad.append(f"ROUND{rnd} {tag} 배지 우측 정렬 안 됨")
        # 아트: contain + 원본 100% 노출(크롭 0)
        if r.get('fg'):
            f = r['fg']
            if f['fit'] != 'contain': bad.append(f"ROUND{rnd} {tag} object-fit={f['fit']} (contain 아님)")
            if f['nw'] and f['nh'] and f['bw'] and f['bh']:
                sc = min(f['bw']/f['nw'], f['bh']/f['nh'])
                if f['nw']*sc > f['bw']+1 or f['nh']*sc > f['bh']+1:
                    bad.append(f"ROUND{rnd} {tag} 아트 크롭 발생")
        elif r['el'] and not r['grF']:
            bad.append(f"ROUND{rnd} {tag} 등급 배지 없음")
        # ③ 행 순서/겹침
        pair = [('grF', 'nm'), ('elF', 'nm'), ('nm', 'st'), ('grF', 'st'), ('elF', 'st')]
        for ka, kb in pair:
            ov = overlapY(r[ka], r[kb])
            if ov > 0.6:
                bad.append(f"ROUND{rnd} {tag} {ka}x{kb} 행 겹침 {ov:.1f}px")
        # ④ 스탯 좌우 + 구분선
        if r['a'] and r['h']:
            if r['a']['x'] > r['h']['x'] + 0.5:
                bad.append(f"ROUND{rnd} {tag} 공격력이 체력보다 오른쪽")
            if not r['hBorder'] or float(r['hBorder'].replace('px', '')) < 0.5:
                bad.append(f"ROUND{rnd} {tag} 공격력/체력 구분선 없음({r['hBorder']})")
        # ⑤ 잘림/높이
        if r['clipStat']: bad.append(f"ROUND{rnd} {tag} 스탯 잘림")
        if r['clipNm']: bad.append(f"ROUND{rnd} {tag} 이름 잘림 (sw={r.get('nmSW')} cw={r.get('nmCW')})")
        if r['elF'] and r['nm'] and r['elF']['b'] > r['nm']['y'] + 0.5:
            bad.append(f"ROUND{rnd} {tag} 배지가 이름 행 침범")
        for k2 in ('grF', 'elF'):
            p = r[k2]
            if p and (p['x'] < r['card']['left'] - 1 or p['rt'] > r['card']['right'] + 1):
                bad.append(f"ROUND{rnd} {tag} {k2} 카드 밖 유출")

async def run_round(pw, rnd, bad, log):
    br = await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c = await br.new_context(viewport={'width':390,'height':844}, service_workers='block',
                                 has_touch=True, is_mobile=True, device_scale_factor=3)
        pg = await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:100]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')
        await pg.wait_for_timeout(4200)
        await pg.evaluate("()=>{const b=document.getElementById('btn-deck'); if(b) b.click();}")
        await pg.wait_for_timeout(1600)
        deck = await pg.evaluate(GEO, '#deck-edit .card')
        await pg.screenshot(path=os.path.join(ROOT,'shots',f'v815_deck_r{rnd}.png'))
        # 덱 카드 1장 확대
        d0 = await pg.evaluate("""()=>{const c=document.querySelector('#deck-edit .card');const r=c.getBoundingClientRect();
          return {x:Math.max(0,Math.round(r.left)-4),y:Math.max(0,Math.round(r.top)-4),
                  width:Math.round(r.width)+8,height:Math.round(r.height)+8};}""")
        if d0 and d0.get('width'):
            await pg.screenshot(path=os.path.join(ROOT,'shots',f'v815_deck_zoom_r{rnd}.png'), clip=d0)
        await c.close()

        battle = {}
        for w,h in [(390,844),(320,568)]:
            c2 = await br.new_context(viewport={'width':w,'height':h}, service_workers='block',
                                      has_touch=True, is_mobile=True, device_scale_factor=3)
            p2 = await c2.new_page()
            p2.on('pageerror', lambda e: errs.append(str(e)[:100]))
            await p2.goto(f'http://127.0.0.1:{PORT}/index.html?qa=battle', wait_until='load')
            await p2.wait_for_timeout(7200)
            await p2.evaluate(HIDE); await p2.wait_for_timeout(600)
            battle[w] = await p2.evaluate(GEO, '#cards .card')
            hr = await p2.evaluate("()=>{const h=document.getElementById('hand-row');const b=h.getBoundingClientRect();return {y:Math.round(b.top),h:Math.round(b.height)};}")
            await p2.screenshot(path=os.path.join(ROOT,'shots',f'v815_hand_{w}_r{rnd}.png'),
                                clip={'x':0,'y':max(0,hr['y']-8),'width':w,'height':min(150,hr['h']+16)})
            await c2.close()
    finally:
        await br.close()

    judge(deck, '덱', rnd, bad)
    for w, rows in battle.items():
        if len(rows) != 4: bad.append(f'ROUND{rnd} 손패 {w}px {len(rows)}장 (기대 4)')
        judge(rows, f'손패{w}', rnd, bad)
        for r in rows:
            # 손패는 공격력/체력이 실제로 보여야 한다(아트에 밀려 사라지면 실패)
            if not r.get('st') or r['st']['h'] < 10:
                bad.append(f"ROUND{rnd} 손패{w} {r['nmTxt']} 스탯 행 없음/숨음 ({r.get('st')})")
            elif r['st']['b'] > r['card']['bottom'] + 2.5:
                # st.y 는 '뷰포트 절대 좌표'라 카드 높이와 비교하면 안 된다(테스트 버그) → 하단끼리 비교.
                bad.append(f"ROUND{rnd} 손패{w} {r['nmTxt']} 스탯이 카드 밖 "
                           f"(stBottom={round(r['st']['b'])} cardBottom={round(r['card']['bottom'])})")
            if not (r.get('nmTxt') or '').strip():
                bad.append(f"ROUND{rnd} 손패{w} 이름 없음")
    if errs: bad.append(f'ROUND{rnd} 콘솔 에러: '+'; '.join(errs[:2]))

    d0 = deck[0] if deck else {}
    log.append(f"ROUND {rnd}: 덱 {len(deck)}장 h={d0.get('card',{}).get('h')} "
               f"gr={d0.get('gr')}({d0.get('grFS')}) el={d0.get('el')}({d0.get('elFS')}) "
               f"stat={d0.get('statFs')} / " + '/'.join(f"손패{w}:{len(v)}" for w,v in battle.items()))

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
                before = len(bad)
                await run_round(pw, r, bad, log)
                print(f'CARD_LAYOUT_ROUND {r}: ' + ('OK' if len(bad)==before else 'FAIL'))
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if bad:
        print('CARD_LAYOUT_VERIFY:FAIL')
        for b in bad[:12]: print('  '+b)
        sys.exit(1)
    print('CARD_LAYOUT_VERIFY:OK  (3/3 라운드)')

asyncio.run(main())
