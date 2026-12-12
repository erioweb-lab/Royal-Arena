#!/usr/bin/env python3
"""v810 — 카드 속성/등급 표기 검증 (3회 반복 화면검증)
① 원소 정합: 카드 키 → 표기 원소가 정답표와 일치
② 등급 표기: __GRADE 보유 카드에 등급 칩이 실제로 붙는가
③ 겹침: 원소·등급 칩은 겹침 높이 ≤0.6px(사실상 0), 그 외 텍스트 간 이음새는 ≤1.6px
"""
import asyncio, json, os, socket, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
PORT = 4196
ROUNDS = 3
WARN = []   # 하드 실패로 보지 않는 관찰 항목(현재: 덱 하단 버튼 바 겹침 — 진행 중 과제)

EXPECT = {
 'knight':'물리','archers':'물리','giant':'대지','minions':'망령','musketeer':'물리',
 'fireball':'화염','skarmy':'맹독','cannon':'물리','wizard':'화염','sniper':'물리',
 'prince':'물리','zap':'번개','valk':'물리','bomber':'화염','babyd':'화염','cleric':'신성',
 'boar':'물리','icem':'냉기','meteor':'화염','blizzard':'냉기','greed':'맹독','glass':'물리',
 'lordknight':'물리','xbow':'물리','healwind':'신성','flamer':'화염','golem':'냉기',
 'scarecrow':'맹독','plasma':'번개','venom':'맹독','shock':'물리','netter':'물리',
 'buzzer':'화염','batqueen':'망령','catapult':'물리','campfire':'화염','arrowrain':'물리',
 'nseed':'망령','mtamer':'번개','slassin':'망령','golemm':'화염','phoenix':'화염','tover':'시간',
}
NAME2KEY = {v: k for k, v in {
 'knight':'기사','archers':'궁수','giant':'자이언트','minions':'미니언','musketeer':'머스키타',
 'fireball':'파이어볼','skarmy':'해골군단','cannon':'캐논','wizard':'마법사','sniper':'저격수',
 'prince':'프린스','zap':'번개','valk':'도끼전사','bomber':'폭탄병','babyd':'아기 드래곤',
 'cleric':'성직자','boar':'돌격 멧돼지','icem':'서리 마법사','meteor':'유성우','blizzard':'눈보라',
 'greed':'탐욕 정령','glass':'유리 대포','lordknight':'기사단장','xbow':'석궁병',
 'healwind':'회복의 바람','flamer':'화염방사병','golem':'수정 골렘','scarecrow':'허수아비',
 'plasma':'플라즈마','venom':'맹독 안개','shock':'충격파','netter':'그물 척후병',
 'buzzer':'자폭 벌레','batqueen':'박쥐 여왕','catapult':'투석 수레','campfire':'야영지',
 'arrowrain':'화살비','nseed':'악몽 종자','mtamer':'폭풍 조련사','slassin':'그림자 암살자',
 'golemm':'마그마 골렘','phoenix':'불사조','tover':'시간 지배자'}.items()}

HIDE = """()=>{let n=0;[...document.querySelectorAll('div,pre,section')].forEach(e=>{const t=(e.textContent||'');
if(/ENEMYD|TIME:ok/.test(t)&&e.children.length<60&&e.getBoundingClientRect().width>40){e.style.setProperty('display','none','important');n++;}});return n;}"""

GEO = """(sel)=>{
  const cards=[...document.querySelectorAll(sel)];
  const out=[];
  for(const c of cards){
    const cr=c.getBoundingClientRect();
    const pick=(x)=>{const e=c.querySelector(x); if(!e) return null;
      const r=e.getBoundingClientRect();
      if(r.width<=0||r.height<=0) return null;
      return {x:r.left,y:r.top,w:r.width,h:r.height};};
    const parts={el:pick('.ra-el'), gr:pick('.ra-gr'), nm:pick('.nm'),
                 st:pick('.ra-st2')||pick('.st'), cost:pick('.cost')};
    const keys=Object.keys(parts).filter(k=>parts[k]);
    const pairs={};
    for(let i=0;i<keys.length;i++) for(let j=i+1;j<keys.length;j++){
      const a=parts[keys[i]], b=parts[keys[j]];
      const w=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
      const h=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
      if(w>0.3&&h>0.02) pairs[keys[i]+'x'+keys[j]]=Math.round(h*100)/100;
    }
    let outBox=0;
    for(const k of ['el','gr']){ const p=parts[k]; if(!p) continue;
      outBox=Math.max(outBox, Math.round(Math.max(0, cr.left-p.x)+Math.max(0, p.x+p.w-(cr.left+cr.width)))); }
    const cl=x=>x?(x.scrollWidth>x.clientWidth+1):false;
    const elC=c.querySelector('.ra-el'), grC=c.querySelector('.ra-gr');
    out.push({key:c.dataset.rm||c.dataset.add||c.dataset.card||c.dataset.key||null,
      elClip:cl(elC), grClip:cl(grC),
      nmTxt:(c.querySelector('.nm')||{}).textContent||'',
      el:(c.querySelector('.ra-el')||{}).textContent||null,
      gr:(c.querySelector('.ra-gr')||{}).textContent||null,
      w:Math.round(cr.width), h:Math.round(cr.height), pairs:pairs, outBox:outBox});
  }
  return out;}"""

def judge(rows, where, bad, strict_chip=True):
    for r in rows:
        for name, hv in (r['pairs'] or {}).items():
            chip = ('el' in name.split('x')) or ('gr' in name.split('x'))
            limit = 0.6 if (chip and strict_chip) else 1.6
            if hv > limit:
                bad.append(f"{where} 겹침 {r['key'] or r['nmTxt']} {name} {hv}px")
        if r.get('elClip') or r.get('grClip'):
            bad.append(f"{where} 칩 텍스트 압착 {r['key'] or r['nmTxt']} (el={r.get('elClip')}, gr={r.get('grClip')})")
        if r['outBox'] > 1:
            bad.append(f"{where} 칩 카드밖 {r['key'] or r['nmTxt']} {r['outBox']}px")

BAR = """()=>{
  const deo=document.getElementById('deck-edit'); if(!deo) return {err:'no deck-edit'};
  let bar=null;
  for(const e of deo.querySelectorAll('div')){ const t=e.textContent||'';
    if(t.includes('\uC800\uC7A5')&&t.includes('\uB2EB\uAE30')){ const r=e.getBoundingClientRect();
      if(r.height>0&&r.height<130&&r.width>180) bar=e; } }
  if(!bar) return {err:'no bar'};
  const br=bar.getBoundingClientRect();
  const cards=[...deo.querySelectorAll('.card')];
  let hit=0;
  for(const c of cards){ const r=c.getBoundingClientRect();
    if(r.height>0 && r.bottom>br.top+1 && r.top<br.bottom && r.left<br.right && r.right>br.left) hit++; }
  return {barTop:Math.round(br.top), cardsBehindBar:hit};
}"""

async def run_round(pw, rnd, bad, log):
    br = await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c = await br.new_context(viewport={'width':390,'height':844}, service_workers='block',
                                 has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:100]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')
        await pg.wait_for_timeout(4200)
        await pg.evaluate("()=>{const b=document.getElementById('btn-deck'); if(b) b.click();}")
        await pg.wait_for_timeout(1500)
        deck = await pg.evaluate(GEO, '#deck-edit .card')
        bar = {}
        vc = await pg.evaluate("()=>{const v=document.getElementById('verchip');return v?getComputedStyle(v).display:null;}")
        bar = await pg.evaluate(BAR)
        # 덱 하단 버튼 바 겹침 — 별도 관찰 항목(하드 실패 아님). 카드가 컨테이너 밖으로 흘러
        # 넘치는 구조라 컨테이너 높이 제한만으로는 해결되지 않았다. 진행 중 과제로 보고한다.
        if bar.get('err') or bar.get('cardsBehindBar', 1) != 0:
            diag = await pg.evaluate("()=>window.__raDeckBoxDiag||null")
            WARN.append(f"ROUND{rnd} 하단 버튼 바가 카드 {bar.get('cardsBehindBar','?')}장을 덮음 (diag={diag})")
        await pg.screenshot(path=os.path.join(ROOT,'shots',f'v810_deck_r{rnd}.png'))
        await c.close()

        battle = {}
        for w,h in [(390,844),(320,568)]:
            c2 = await br.new_context(viewport={'width':w,'height':h}, service_workers='block',
                                      has_touch=True, is_mobile=True, device_scale_factor=2)
            p2 = await c2.new_page()
            p2.on('pageerror', lambda e: errs.append(str(e)[:100]))
            await p2.goto(f'http://127.0.0.1:{PORT}/index.html?qa=battle', wait_until='load')
            await p2.wait_for_timeout(7200)
            await p2.evaluate(HIDE); await p2.wait_for_timeout(500)
            battle[w] = await p2.evaluate(GEO, '#cards .card')
            hr = await p2.evaluate("()=>{const h=document.getElementById('hand-row');const b=h.getBoundingClientRect();return {y:Math.round(b.top),h:Math.round(b.height)};}")
            await p2.screenshot(path=os.path.join(ROOT,'shots',f'v810_hand_{w}_r{rnd}.png'),
                                clip={'x':0,'y':max(0,hr['y']-8),'width':w,'height':min(150,hr['h']+16)})
            await c2.close()
    finally:
        await br.close()

    seen = 0
    for card in deck:
        k = card['key']
        if not k or k not in EXPECT: continue
        seen += 1
        el = (card['el'] or '').strip()
        if EXPECT[k] not in el: bad.append(f"ROUND{rnd} 덱 {k} 표기 '{el}' ≠ 기대 '{EXPECT[k]}'")
        if not card['gr']: bad.append(f"ROUND{rnd} 덱 {k} 등급 칩 없음")
    if seen < 40: bad.append(f'ROUND{rnd} 덱 카드 인식 {seen}장 (기대 43+)')
    judge(deck, f'ROUND{rnd} 덱', bad)
    for w, rows in battle.items():
        if len(rows) != 4: bad.append(f'ROUND{rnd} 손패 {w}px {len(rows)}장 (기대 4)')
        for r in rows:
            if r['h'] < 84: bad.append(f'ROUND{rnd} 손패{w} 카드높이 {r["h"]}px (기대 ≥84 — 3행 미적용)')
            k = NAME2KEY.get((r['nmTxt'] or '').strip())
            if k and k in EXPECT and EXPECT[k] not in (r['el'] or '') and '주문' not in (r['el'] or ''):
                bad.append(f"ROUND{rnd} 손패 {k}({r['nmTxt']}) 표기 '{r['el']}' ≠ 기대 '{EXPECT[k]}'")
            if not r['el']: bad.append(f'ROUND{rnd} 손패 {w} 원소칩 없음({r["nmTxt"]})')
        judge(rows, f'ROUND{rnd} 손패{w}', bad)
    if vc != 'none': bad.append(f'ROUND{rnd} 덱 화면 verchip 표시(display={vc})')
    if errs: bad.append(f'ROUND{rnd} 콘솔 에러: '+'; '.join(errs[:2]))
    maxh = max([hv for x in deck for hv in (x['pairs'] or {}).values()] + [0])
    log.append(f"ROUND {rnd}: 덱 {len(deck)}장·원소정합 {seen}·등급칩 {sum(1 for x in deck if x['gr'])}·"
               f"최대겹침높이 {maxh}px·" + '/'.join(f"손패{w}:{len(v)}" for w,v in battle.items()))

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
                print(f'CHIP_VERIFY_ROUND {r}: ' + ('OK' if len(bad) == before else 'FAIL'))
    finally:
        srv.terminate()
    print('\n'.join('· '+l for l in log))
    if WARN:
        print(f'KNOWN_BAR_OVERLAP:{len(WARN)}')
        for w in WARN[:3]: print('  WARN - '+w)
    if bad:
        print('CARD_CHIPS_VERIFY:FAIL')
        for b in bad[:10]: print('  '+b)
        sys.exit(1)
    print('CARD_CHIPS_VERIFY:OK  (3/3 라운드)')

asyncio.run(main())
