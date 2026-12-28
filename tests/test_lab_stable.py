#!/usr/bin/env python3
"""v878 — 전술 연구소 ± 화면 흔들림 제거 + 저장/닫기 후 주소창·높이 붕괴 수복 게이트
① index.html 높이 규칙: #app dvh 최종(svh 없음) · #screen-battle 규칙 svh 없음 · svh 잔존은 #screen-title 계열과 __vp 계측 프로브뿐
② g51 소스 계약: scrollTo(0,2) 스크롤 트릭·body height calc(100%+2px)·overflowY='auto' 제거,
   __vvh 재계산·html overflow hidden·touch-action(pan-y/manipulation) 적용
③ 런타임: 연구소 열기 → 스크롤 260 → '+' 클릭 rAF 40프레임 itemTop/gridTop/gridH/spH/scrollTop 불변, '−' 도 동일
④ 저장 → 닫기 직후 window.scrollY 0 · de.scrollTop 0 · body.style.height/de.style.overflowY 잔존 없음 · doc.scrollHeight <= innerHeight
⑤ 실 가시높이 추종: 뷰포트 700→740 확대 후 #app.height == viewport · #screen-battle.height == viewport-12 (남는 띠 12px 이하)
"""
import asyncio, os
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
BASE = os.environ.get('CARD_BASE') or 'http://127.0.0.1:4183/index.html'

FRAME = """()=>{
  const ov=document.getElementById('overlay-skill'), box=document.getElementById('sk-grid'), sp=document.getElementById('sk-sp');
  const gr=box?box.getBoundingClientRect():null;
  const it=box&&box.querySelector('.sk-item')?box.querySelector('.sk-item').getBoundingClientRect():null;
  const spR=sp?sp.getBoundingClientRect():null;
  return {itemTop:it?Math.round(it.top):null, gridTop:gr?Math.round(gr.top):null, gridH:gr?Math.round(gr.height):null,
          spH:spR?Math.round(spR.height):null, scrollTop:ov?Math.round(ov.scrollTop):null};
}"""

CLICK_RECORD = """async (sign)=>{
  const ov=document.getElementById('overlay-skill'), box=document.getElementById('sk-grid');
  const btns=[...ov.querySelectorAll('.sk-item button, .tk-item button')].filter(b=>(b.textContent||'').trim()===sign && !b.disabled && !b.classList.contains('ra-b-dis'));
  const target=btns.find(b=>{ const r=b.getBoundingClientRect(); return r.top>80 && r.bottom<innerHeight-80; }) || btns[0];
  if(!target) return {err:'no-button '+sign, n:btns.length};
  const items0=[...box.querySelectorAll('.sk-item')];
  const item0=target.closest('.sk-item');
  const idx=items0.indexOf(item0);
  const lvBefore=(item0.querySelector('.sk-lv')||{}).textContent||null;
  window.__n0=items0;
  const snap=()=>{ const sp=document.getElementById('sk-sp');
    const gr=box.getBoundingClientRect(); const it=box.querySelector('.sk-item').getBoundingClientRect(); const spR=sp.getBoundingClientRect();
    return {itemTop:Math.round(it.top), gridTop:Math.round(gr.top), gridH:Math.round(gr.height), spH:Math.round(spR.height), scrollTop:Math.round(ov.scrollTop)}; };
  const frames=[]; let on=true;
  const tick=()=>{ if(!on) return; frames.push(snap()); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  await new Promise(r=>setTimeout(r,80));
  target.click();
  await new Promise(r=>setTimeout(r,700));
  on=false;
  const uniq=k=>[...new Set(frames.map(f=>f[k]))];
  const its=[...box.querySelectorAll('.sk-item')];
  const same=its.length===window.__n0.length && its.every((el,i)=>el===window.__n0[i]);
  const it2=its[idx]||null;
  const bd=it2?it2.querySelector('.ra-sk-badge'):null;
  return {n:frames.length, itemTops:uniq('itemTop'), gridTops:uniq('gridTop'), gridHeights:uniq('gridH'),
          spHeights:uniq('spH'), scrollTops:uniq('scrollTop'), sk:(item0.dataset||{}).sk||null, same:same,
          lvBefore:lvBefore, lvAfter:it2?(it2.querySelector('.sk-lv')||{}).textContent:null,
          badge:bd?bd.textContent:null, ghost:!!document.getElementById('ra-skgrid-ghost')};
}"""


async def main():
    fail = []
    def chk(cond, msg):
        if not cond: fail.append(msg)
        print(('PASS ' if cond else 'FAIL ') + msg)

    import re as _re
    idx = open(os.path.join(ARENA, 'index.html'), encoding='utf-8').read()
    g37 = open(os.path.join(ARENA, 'js/g37-skills-v771.js'), encoding='utf-8').read()
    g51_raw = open(os.path.join(ARENA, 'js/g51-lab-still-v862.js'), encoding='utf-8').read()
    g51 = _re.sub(r'/\*.*?\*/', '', g51_raw, flags=_re.S)   # 주석 제외 — 실제 코드만 검사

    chk('#app{height:100vh;height:100dvh;display:flex' in idx and 'height:100svh;display:flex' not in idx,
        '① #app dvh 최종 (svh 최종값 없음)')
    battle_lines = [l for l in idx.split('\n') if 'screen-battle' in l and '100svh' in l and '__vp' not in l]
    chk(not battle_lines, f'① #screen-battle 규칙에 svh 없음 (잔존 {len(battle_lines)})')
    chk('min(calc(100dvh - 12px),760px)' in idx, '① v691 배틀 760 캡 규칙 dvh 기준')
    stray = [l for l in idx.split('\n') if '100svh' in l and '#screen-title' not in l and '__vp' not in l and 'height:100svh;width:1px' not in l]
    chk(not stray, f'① svh 잔존은 타이틀·계측 프로브뿐 (기타 {len(stray)})')

    chk('scrollTo(0,2)' not in g51 and 'calc(100% + 2px)' not in g51 and "overflowY='auto'" not in g51,
        '② g51 2px 스크롤 트릭 완전 제거')
    chk("typeof window.__vvh==='function'" in g51 and 'window.__vvh()' in g51, '② g51 rootReset 은 __vvh 재계산만')
    chk('html{overflow:hidden !important;overscroll-behavior:none !important}' in g51, '② html 루트 스크롤 원천 차단')
    chk('touch-action:pan-y !important' in g51 and 'touch-action:manipulation !important' in g51,
        '② ± 버튼 touch-action (더블탭 줌·핀치 차단)')
    chk('blurActive' in g51 and "a.blur()" in g51, '② ± 클릭 후 포커스 해제(포커스 스크롤 차단)')
    chk('setTimeout(rs,90)' not in g37 and '__g37UserT' in g37, '② g37 예약 스크롤 복원(90/320/700/1100ms) 폐기 + 사용자 입력 우선')
    g53 = open(os.path.join(ARENA, 'js/g53-lab-scrolllock-v867.js'), encoding='utf-8').read()
    chk('var USER_T=0;' in g53 and 'now()-USER_T<500' in g53 and 'bindUser()' in g53, '② g53 잠금 틱은 사용자 스크롤(touchmove/wheel) 우선')
    chk('function patchGrid(box, spEl)' in g37 and 'if(patchGrid(box, spEl)) return;' in g37
        and g37.index('if(patchGrid(box, spEl)) return;') < g37.index("box.innerHTML='';"),
        '② g37 인플레이스 패치 경로가 innerHTML 재구축보다 먼저(±/저장 시 재구축 없음)')

    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        c = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block', has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = await c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        await pg.goto(BASE, wait_until='load'); await pg.wait_for_timeout(3800)
        # SP 지급은 최초 로드(마이그레이션 완료) 뒤 저장 → 리로드해야 유지된다(실측)
        await pg.evaluate("()=>{ try{ localStorage.setItem('ra_sp_v1', JSON.stringify({sp:40,total:60})); }catch(e){} }")
        await pg.reload(wait_until='load'); await pg.wait_for_timeout(4000)

        sp = await pg.evaluate("()=>({sp:(window.__raSkillTree? __raSkillTree().sp : null)})")
        chk(sp.get('sp') and sp['sp'].get('sp', 0) >= 5, f"② 테스트 전제 SP 보유 {sp}")

        opened = await pg.evaluate("""()=>{ const bs=[...document.querySelectorAll('button')];
          const b=bs.find(x=>/연구소/.test(x.textContent||'')&&x.offsetParent); if(!b) return null; b.click(); return b.textContent.trim().slice(0,20); }""")
        await pg.wait_for_timeout(1000)
        info = await pg.evaluate("""()=>{ const ov=document.getElementById('overlay-skill'); if(!ov) return {ov:false};
          return {hidden:ov.classList.contains('hidden'), items:ov.querySelectorAll('.sk-item').length,
                  scrollH:ov.scrollHeight, clientH:ov.clientHeight}; }""")
        chk(opened and info.get('hidden') is False and info.get('items', 0) > 3,
            f"③ 연구소 열림 ({opened}) items={info.get('items')} scrollH={info.get('scrollH')} clientH={info.get('clientH')}")

        await pg.evaluate("()=>{ const ov=document.getElementById('overlay-skill'); ov.scrollTop=260; }")
        await pg.wait_for_timeout(200)

        for sign in ('+', '\u2212'):
            r = await pg.evaluate(CLICK_RECORD, sign)
            if r.get('err'):
                chk(False, f"③ '{sign}' 클릭 대상 없음 {r}")
            else:
                chk(r['n'] >= 30 and all(len(r[k]) == 1 for k in ('itemTops', 'gridTops', 'gridHeights', 'spHeights', 'scrollTops')),
                    f"③ '{sign}' 클릭 42프레임 불변 sk={r.get('sk')} n={r['n']} itemTops={r.get('itemTops')} gridTops={r.get('gridTops')} gridH={r.get('gridHeights')} spH={r.get('spHeights')} scrollTop={r.get('scrollTops')}")
                exp_lv = ('Lv 0/3', 'Lv 1/3') if sign == '+' else ('Lv 1/3', 'Lv 0/3')
                chk(r.get('same') is True, f"③ '{sign}' 인플레이스 갱신 — 카드 DOM 노드 15장 동일(재구축 없음) sk={r.get('sk')}")
                chk((r.get('lvBefore'), r.get('lvAfter')) == exp_lv, f"③ '{sign}' 레벨 텍스트 {r.get('lvBefore')} → {r.get('lvAfter')} (기대 {exp_lv})")
                if sign == '+':
                    chk(bool(r.get('badge')) and '활성화' in r.get('badge'), f"③ '+' 후 배지 갱신 '{r.get('badge')}'")
                chk(r.get('ghost') is False, f"③ '{sign}' 클릭 후 고스트 잔존 없음")

        # ⑥ v880: 투자 직후 사용자 스크롤이 예약·고정 복원에 의해 위로 되돌아가지 않아야 한다
        jump = await pg.evaluate("""async ()=>{
          const ov=document.getElementById('overlay-skill'), box=document.getElementById('sk-grid');
          const btns=[...box.querySelectorAll('button')].filter(b=>(b.textContent||'').trim()==='+' && !b.disabled && !b.classList.contains('ra-b-dis'));
          const t=btns.find(b=>{const r=b.getBoundingClientRect(); return r.top>80 && r.bottom<innerHeight-80;})||btns[0];
          if(!t) return {err:'no btn'};
          ov.scrollTop=260; await new Promise(r=>setTimeout(r,150));
          const rec=[]; let on=true; const tick=()=>{ if(!on) return; rec.push(Math.round(ov.scrollTop)); requestAnimationFrame(tick); };
          requestAnimationFrame(tick);
          await new Promise(r=>setTimeout(r,60));
          t.click();
          await new Promise(r=>setTimeout(r,120));
          ov.dispatchEvent(new TouchEvent('touchstart',{bubbles:true}));
          ov.dispatchEvent(new TouchEvent('touchmove',{bubbles:true}));
          const tgt=Math.min(560, ov.scrollHeight-ov.clientHeight);
          const from=rec.length;   /* 스크롤 이동 이후 프레임만 판정 */
          ov.scrollTop=tgt;
          await new Promise(r=>setTimeout(r,1300));
          on=false;
          const after=rec.slice(from+1);
          return {frames:rec.length, uniq:[...new Set(after)], target:Math.round(tgt), final:Math.round(ov.scrollTop)};
        }""")
        chk(jump.get('err') is None and jump.get('uniq') == [jump.get('target')],
            f"⑥ 투자 후 스크롤 유지 — scrollTop {jump.get('target')} 고정(예약 복원으로 되돌아가지 않음) {jump}")

        save_chk = await pg.evaluate("""async ()=>{
          const box=document.getElementById('sk-grid'), ov=document.getElementById('overlay-skill');
          const before=[...box.querySelectorAll('.sk-item')];
          let sc=0; const h=()=>{ sc++; }; ov.addEventListener('scroll', h, {passive:true});
          const rr=Math.round(ov.scrollTop);
          document.getElementById('btn-skill-save').click();
          await new Promise(r=>setTimeout(r,400));
          ov.removeEventListener('scroll', h);
          const its=[...box.querySelectorAll('.sk-item')];
          return {same: its.length===before.length && its.every((el,i)=>el===before[i]), sc: sc, scrollTop: Math.round(ov.scrollTop), before: rr}; }""")
        chk(save_chk['same'] is True and save_chk['sc'] == 0, f"④ 저장 시 카드 재구축·내부 스크롤 이벤트 0 {save_chk}")

        close = await pg.evaluate("""async ()=>{
          const de=document.documentElement, b=document.body;
          document.getElementById('btn-skill-save').click();
          await new Promise(r=>setTimeout(r,500));
          document.getElementById('btn-skill-close').click();
          await new Promise(r=>setTimeout(r,0));
          const now={hid:document.getElementById('overlay-skill').classList.contains('hidden'), sy:window.scrollY, deTop:de.scrollTop,
            bodyH:b.style.height, deOv:de.style.overflowY, docH:de.scrollHeight, ih:innerHeight, bodyScroll:b.scrollTop};
          await new Promise(r=>setTimeout(r,200));
          const later={sy:window.scrollY, deTop:de.scrollTop, bodyH:b.style.height, deOv:de.style.overflowY, docH:de.scrollHeight, ih:innerHeight};
          return {now, later}; }""")
        n0, n1 = close['now'], close['later']
        chk(n0['hid'] and n0['sy'] == 0 and n0['deTop'] == 0 and n0['bodyScroll'] == 0, f"④ 닫기 직후 루트 스크롤 0 {n0}")
        chk(n0['bodyH'] == '' and n0['deOv'] == '', f"④ 스크롤 트릭 잔존 없음 bodyH='{n0['bodyH']}' overflowY='{n0['deOv']}'")
        chk(n1['sy'] == 0 and n1['deTop'] == 0 and n1['docH'] <= n1['ih'], f"④ 200ms 후 루트 무스크롤 docH={n1['docH']} ih={n1['ih']}")

        await pg.evaluate("()=>{ try{ const o=document.getElementById('overlay-result'); if(o) o.classList.add('hidden'); startMatch('classic'); }catch(e){} }")
        await pg.wait_for_timeout(1600)
        for vh in (700, 740):
            await pg.set_viewport_size({'width': 390, 'height': vh})
            await pg.wait_for_timeout(350)
            m = await pg.evaluate("""()=>{ const a=document.getElementById('app').getBoundingClientRect();
              const sb=document.getElementById('screen-battle'); const r=sb?sb.getBoundingClientRect():null;
              return {appH:Math.round(a.height), battleH:r?Math.round(r.height):null, battleBottom:r?Math.round(r.bottom):null,
                      ih:innerHeight, docH:document.documentElement.scrollHeight, sy:window.scrollY}; }""")
            gap = (m['ih'] - m['battleBottom']) if m['battleBottom'] else None
            chk(m['appH'] == vh and m['battleH'] is not None and m['battleH'] >= vh - 12 - 1 and gap is not None and gap <= 12,
                f"⑤ 뷰포트 {vh}: appH={m['appH']} battleH={m['battleH']} 아래여백={gap} ih={m['ih']} docH={m['docH']} sy={m['sy']}")

        chk(not errs, f"런타임 오류 없음 errs={errs[:3]}")
        await b.close()

    if fail:
        print('LAB_STABLE:FAIL'); raise SystemExit(1)
    print('LAB_STABLE:OK')


def test_lab_stable():
    asyncio.run(main())
