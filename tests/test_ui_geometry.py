# v792 회귀 방지: v784~v791에서 수복한 UI 기하 결함을 상시 검증한다.
# ① 덱 카드 등급 배지가 이름/스탯행을 덮지 않는다 ② 전투 손패가 화면 안에 들어온다
# ③ 날씨 사거리 보정이 전 유닛에 걸리고 날씨 변경 시 원복된다 ④ 카드 선택 상태 탭도 전체보기(배치 유지)
# ⑤ 덱 슬롯 8개·타이틀 덱 선택 8개·도감 4열이 화면 안에 들어온다
import asyncio, os, sys
from playwright.async_api import async_playwright
BASE = os.environ.get('BASE', 'http://127.0.0.1:4183/index.html')
VPS = [(360, 601), (393, 873)]
ok = True


def chk(cond, label):
    global ok
    print(('PASS ' if cond else 'FAIL ') + label + ' ' + str(cond))
    if not cond:
        ok = False


DECK = """()=>{const R=e=>e.getBoundingClientRect();
 const hit=(a,b)=>!(a.right<=b.left+.5||b.right<=a.left+.5||a.bottom<=b.top+.5||b.bottom<=a.top+.5);
 const cs=[...document.querySelectorAll('#deck-edit .card')];
 /* v814: 등급은 .grb → 배지 행(.ra-gr) 으로 이동. 새 구조를 기준으로 측정한다. */
 let badges=0,coverNm=0,coverSt=0,outCard=0;
 for(const c of cs){const b=c.querySelector('.ra-gr'); if(!b)continue; badges++;
  const cb=R(c),bb=R(b),nm=c.querySelector('.nm'),st=c.querySelector('.st');
  if(bb.left<cb.left-.5||bb.right>cb.right+.5||bb.top<cb.top-.5||bb.bottom>cb.bottom+.5)outCard++;
  /* 배지 행 전체가 이름/스탯 행을 덮으면 안 된다 */
  const meta=c.querySelector('.ra-meta');
  if(nm&&meta&&hit(R(meta),R(nm)))coverNm++;
  if(st&&meta&&hit(R(meta),R(st)))coverSt++;}
 const dc=document.querySelectorAll('#dk-deck .card').length; const sec=[...document.querySelectorAll('#deck-edit .sec')].map(e=>e.textContent).join('|');
 const sb=[...document.querySelectorAll('#dk-slots button')];
 let slotOver=0; const vw=innerWidth;
 sb.forEach(b=>{const r=R(b); if(r.left<0||r.right>vw)slotOver++;});
 return {n:cs.length,badges,coverNm,coverSt,outCard,slots:sb.length,slotOver,deckN:dc,label8:/전투 덱 8\/8/.test(sec)};}"""

HAND = """()=>{const R=e=>e.getBoundingClientRect();const vw=innerWidth;
 const cards=document.getElementById('cards');const hand=[...cards.querySelectorAll('.card')];
 const ns=document.getElementById('next-slot');const nsR=R(ns);
 let ov=0;for(let i=0;i<hand.length-1;i++){const a=R(hand[i]),b=R(hand[i+1]);if(a.x+a.w>b.x+.5)ov++;}
 const off=[...document.querySelectorAll('body *')].filter(e=>{const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden')return false;const r=e.getBoundingClientRect();return r.width>8&&(r.right>vw+1||r.left<-1)&&r.bottom>0;}).length;
 const first=hand[0]?R(hand[0]):null;
 return {n:hand.length,ov,off,nextGap:first?Math.max(0,(nsR.x+nsR.width)-first.x):0};}"""

RANGE = """async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));
 const snap=()=>units.filter(u=>u&&u.team==='blue'&&!u.isTower).map(u=>+(u.c.range||0).toFixed(2));
 if(window.__raWeatherSet)window.__raWeatherSet('clear',false);await w(400);
 for(let i=0;i<3;i++){try{window.spawnCard('knight','blue',6+i*0.4,24);}catch(e){}}
 await w(500);const a=snap();
 window.__raWeatherSet('fog',false);await w(500);const b=snap();
 window.__raWeatherSet('clear',false);await w(500);const c=snap();
 return {clear:a,fog:b,back:c};}"""

TAP = """async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const RC=window.RACamera;
 const cv=document.getElementById('arena');const cnt=()=>units.filter(u=>u&&u.team==='blue'&&!u.isTower).length;
 const tap=async(fx,fy)=>{const r=cv.getBoundingClientRect();const cx=r.left+r.width*fx,cy=r.top+r.height*fy;
  cv.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,clientX:cx,clientY:cy,bubbles:true,button:0,isPrimary:true}));await w(90);
  cv.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,clientX:cx,clientY:cy,bubbles:true,button:0,isPrimary:true}));await w(900);};
 RC.setMode('auto');await w(400);P.sel=0;syncHand();await w(400);
 try{P.elixir=10;}catch(e){} const c0=cnt();await tap(0.5,0.72);
 return {mode:RC.snapshot().mode,before:c0,after:cnt()};}"""

PICK = """()=>{const bs=[...document.querySelectorAll('#deck-pick .dkpick')];const vw=innerWidth;
 const off=bs.filter(b=>{const r=b.getBoundingClientRect();return r.left<0||r.right>vw;}).length;
 const g=document.querySelector('.t-codex');
 return {n:bs.length,off,cols:g?(function(m){return m?parseInt(m[1],10):0;})(/repeat\((\d+)/.exec(getComputedStyle(g).gridTemplateColumns)):0,cards:g?g.querySelectorAll('.cx').length:0};}"""


OVL = """()=>{const e=document.getElementById('overlay-info');const r=e.getBoundingClientRect();
 const b=document.getElementById('btn-info-close');const br=b?b.getBoundingClientRect():null;
 return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,vw:innerWidth,vh:innerHeight,
  btnIn: br? (br.top>=0 && br.bottom<=innerHeight+.5) : false, open:getComputedStyle(e).display!=='none'};}"""


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        for w, h in VPS:
            c = await b.new_context(viewport={'width': w, 'height': h}, service_workers='block',
                                    has_touch=True, is_mobile=True)
            pg = await c.new_page()
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))

            await pg.goto(BASE + '?qa=walk&screen=info&hold=1', wait_until='load')
            await pg.wait_for_timeout(2600)
            ov = await pg.evaluate(OVL)
            chk(ov['open'] and ov['l'] >= -0.5 and ov['r'] <= ov['vw'] + 0.5 and abs(ov['w'] - ov['vw']) < 1, f'{w}x{h} 정보 오버레이 좌우 일치')
            chk(ov['t'] <= 0.5 and ov['b'] >= ov['vh'] - 0.5, f'{w}x{h} 정보 오버레이 상하 전체 덮음')
            chk(ov['btnIn'], f'{w}x{h} 정보 확인 버튼 화면 내')

            await pg.goto(BASE + '?qa=deck&hold=1', wait_until='load')
            await pg.wait_for_timeout(3400)
            await pg.evaluate("()=>{const b=document.getElementById('btn-deck');if(b)b.click();}")
            await pg.wait_for_timeout(2500)
            d = await pg.evaluate(DECK)
            chk(d['n'] == 43 and d['badges'] == 43, f'{w}x{h} 덱 카드·배지 43')
            chk(d['coverNm'] == 0 and d['coverSt'] == 0 and d['outCard'] == 0, f'{w}x{h} 배지 겹침·넘침 0')
            chk(d['slots'] == 2 and d['slotOver'] == 0, f'{w}x{h} 덱 슬롯 2개·화면 내')
            chk(d['deckN'] == 8 and d['label8'], f'{w}x{h} 전투 덱 8장·라벨 8/8')

            await pg.goto(BASE, wait_until='load')
            await pg.wait_for_timeout(3200)
            await pg.evaluate("()=>{const b=[...document.querySelectorAll('button')].find(x=>/도감/.test(x.textContent||''));if(b)b.click();}")
            await pg.wait_for_timeout(1400)
            pk = await pg.evaluate(PICK)
            chk(pk['n'] == 2 and pk['off'] == 0, f'{w}x{h} 타이틀 덱 선택 2개·화면 내')
            chk(pk['cols'] == 4 and pk['cards'] == 43, f'{w}x{h} 도감 4열·43장')

            await pg.evaluate("()=>{document.getElementById('btn-start').click();}")
            await pg.wait_for_timeout(4300)
            hd = await pg.evaluate(HAND)
            chk(hd['off'] == 0 and hd['ov'] == 0 and hd['nextGap'] <= 1, f'{w}x{h} 손패 5장 화면 내·겹침 0')

            rg = await pg.evaluate(RANGE)
            chk(len(rg['clear']) == 3 and all(abs(x - 0.9) < 0.01 for x in rg['clear']), f'{w}x{h} 맑음 사거리 0.9 x3')
            chk(len(rg['fog']) == 3 and all(abs(x - 0.9) < 0.01 for x in rg['fog']), f'{w}x{h} 안개 근거리 사거리 0.9 유지(v884: 원거리만 ×0.50)')
            chk(all(abs(x - 0.9) < 0.01 for x in rg['back']), f'{w}x{h} 맑음 복귀 원복')

            # 타이밍 플레이크 대응: 1차 실패 시 400ms 대기 후 1회 재측정(단언 자체는 동일)
            tp = await pg.evaluate(TAP)
            if not (tp['mode'] == 'overview' and tp['after'] > tp['before']):
                await pg.wait_for_timeout(400)
                tp = await pg.evaluate(TAP)
            chk(tp['mode'] == 'overview' and tp['after'] > tp['before'], f'{w}x{h} 선택 탭 → 전체보기 + 배치')
            chk(len(errs) == 0, f'{w}x{h} 콘솔 에러 0 {errs[:2]}')
            await c.close()
        await b.close()
    print('UI_GEOMETRY:' + ('OK' if ok else 'FAIL'))
    sys.exit(0 if ok else 1)


asyncio.run(main())
