#!/usr/bin/env python3
"""v809 검증 — ① 주문 원소 브리지(표기=실제 배율) ② 보스 근접 오라(화염) ③ 손패 카드 3행 표기
자체 완결형: 로컬 서버를 띄우고 playwright 로 실측한다. 실패 시 exit 1.
"""
import asyncio, json, os, socket, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
PORT = 4199
HIDE = """()=>{let n=0;[...document.querySelectorAll('div,pre,section')].forEach(e=>{const t=(e.textContent||'');
if(/ENEMYD|TIME:ok/.test(t)&&e.children.length<60&&e.getBoundingClientRect().width>40){e.style.setProperty('display','none','important');n++;}});return n;}"""

# 주문 부작용(번개 연쇄·지속 존)이 배율 측정을 오염시키므로,
# 원소 브리지 경로(__raSpellKey + fromSpell)를 직접 호출해 배율만 분리 측정한다.
CAST = """(status)=>{
  const U=(typeof units!=='undefined')?units:null;
  if(!U) return {err:'no units'};
  window.__bossElemInfo=function(){ return {id:status}; };
  const b={key:'boss',team:'red',isTower:false,isBoss:true,hp:1e9,maxHp:1e9,r:0.62,x:9,y:3.2,shield:0,
           dead:false,slowT:0,stun:0,frozenT:0,burnT:0,rotT:0,warpT:0,burnDps:0,burnAcc:0};
  U.push(b);
  const h0=b.hp, prev=window.__raSpellKey;
  window.__raSpellKey='thunder';            /* 번개 주문 피해와 같은 조건 */
  try{ window.dealDamage(b, 500, 'blue', true); }catch(e){ window.__raSpellKey=prev;
        const i=U.indexOf(b); if(i>=0) U.splice(i,1); return {err:String(e).slice(0,80)}; }
  window.__raSpellKey=prev;
  const dmg=Math.round(h0-b.hp);
  const i=U.indexOf(b); if(i>=0) U.splice(i,1);
  return {dmg:dmg, bossElem:window.__raAffBossElem?window.__raAffBossElem():null};
}"""

# v838b 결정화: 실패 시 비율이 정확히 3.00 = 1.5(원소) × 2(크리티컬).
# 원본 dealDamage 내부의 크리티컬 판정(12% ×2)이 측정을 오염시킨다.
# 진단: 래퍼 체인 진입 횟수 = 1 (중첩 아님) / Math.random 고정 시 1.0·2.0 로 결정적.
# → 캐스트 동안 Math.random 을 고정해 크리티컬을 배제한다.
DET = "(s)=>{ const MR=Math.random; Math.random=function(){return 0.99;}; try{ return (" + CAST + ")(s); } finally { Math.random=MR; } }"

async def main():
    srv = subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--directory',ARENA],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try:
            s = socket.create_connection(('127.0.0.1',PORT), 0.3); s.close(); break
        except OSError: time.sleep(0.1)
    from playwright.async_api import async_playwright
    fails, notes = [], []
    try:
        async with async_playwright() as pw:
            br = await pw.chromium.launch(args=['--no-sandbox'])
            c = await br.new_context(viewport={'width':390,'height':844}, service_workers='block',
                                     has_touch=True, is_mobile=True, device_scale_factor=2)
            pg = await c.new_page(); errs=[]
            pg.on('pageerror', lambda e: errs.append(str(e)[:110]))
            await pg.goto(f'http://127.0.0.1:{PORT}/index.html?qa=battle', wait_until='load')
            await pg.wait_for_timeout(7000)
            await pg.evaluate(HIDE); await pg.wait_for_timeout(300)

            # ── ① 주문 원소 ── 번개(1.0 vs 대지 1.5) 대조
            base = await pg.evaluate("()=>({bridge:!!(window.castSpellBase&&window.castSpellBase.__elemBridge)})")
            if not base.get('bridge'): fails.append('주문 원소 브리지 미설치')
            f = await pg.evaluate(DET, 'burn')      # 화염 보스 ← 번개 = 1.0배
            e = await pg.evaluate(DET, 'sand')      # 대지 보스 ← 번개 = 1.5배
            notes.append(f"주문(번개) 피해 — 화염보스 {f.get('dmg')} / 대지보스 {e.get('dmg')}")
            if not (isinstance(f.get('dmg'),int) and f['dmg']>0): fails.append(f"주문 피해 0 (화염보스) {f}")
            if not (isinstance(e.get('dmg'),int) and e['dmg']>0): fails.append(f"주문 피해 0 (대지보스) {e}")
            if isinstance(f.get('dmg'),int) and isinstance(e.get('dmg'),int) and f['dmg']>0:
                ratio = e['dmg']/f['dmg']
                notes.append(f'배율비 대지/화염 = {ratio:.2f} (기대 1.5)')
                if not (1.35 <= ratio <= 1.75): fails.append(f'원소 배율 미적용 — 비율 {ratio:.2f}')

                        # ── ①b 래퍼 체인 중첩 감시(v838b) — 1회 호출 = 1회 진입이어야 한다.
            #      중첩되면 같은 피해가 2~3배로 들어가 실제 전투 밸런스가 깨진다.
            ch = await pg.evaluate("""()=>{
              const U=(typeof units!=='undefined')?units:null; if(!U) return {err:'no units'};
              const b={key:'boss',team:'red',isTower:false,isBoss:true,hp:1e9,maxHp:1e9,r:0.62,x:9,y:3.2,shield:0,
                       dead:false,slowT:0,stun:0,frozenT:0,burnT:0,rotT:0,warpT:0,burnDps:0,burnAcc:0};
              U.push(b);
              let n=0; const o=window.dealDamage;
              window.dealDamage=function(){ n++; return o.apply(this,arguments); };
              let dmg=0;
              try{ const h0=b.hp; window.dealDamage(b,100,'blue',false); dmg=h0-b.hp; }catch(e){}
              finally{ window.dealDamage=o; }
              U.pop();
              return {calls:n, dmg:dmg};
            }""")
            notes.append('래퍼 체인 '+json.dumps(ch, ensure_ascii=False))
            if ch.get('calls') != 1:
                fails.append(f"dealDamage 래퍼 중첩 — 1회 호출에 {ch.get('calls')}회 진입")

# ── ② 근접 오라 ──
            st = await pg.evaluate("""()=>{ const U=(typeof units!=='undefined')?units:null;
              try{ if(typeof S!=='undefined'&&S){ S.boss={key:'boss',team:'red',isTower:false,isBoss:true,hp:9000,maxHp:9000,dead:false,x:9,y:3.2,r:0.62}; } }catch(e){}
              if(!U) return {err:'no units'};
              window.__bossElemInfo=function(){ return {id:'burn'}; };
              const u={key:'knight',team:'blue',isTower:false,hp:5000,maxHp:5000,dead:false,x:9.7,y:3.2,r:0.4,
                       burnT:0,burnDps:0,burnAcc:0,slowT:0,stun:0,frozenT:0};
              U.push(u); window.__v809_u=u; return {ok:true};}""")
            if st.get('err'): fails.append('오라 대상 생성 실패: '+st['err'])
            await pg.wait_for_timeout(2400)
            a = await pg.evaluate("""()=>{ const d=window.__raAuraDiag?window.__raAuraDiag():{};
              d.hpDrop=window.__v809_u?Math.round(5000-window.__v809_u.hp):null; return d; }""")
            notes.append('오라 '+json.dumps({k:a.get(k) for k in ('active','elem','ticks','applied','unitsInRadius','hpDrop')}, ensure_ascii=False))
            if not a.get('active'): fails.append('오라 비활성')
            if not (a.get('ticks') or 0) > 0: fails.append('오라 틱 0')
            if not (a.get('hpDrop') or 0) > 0: fails.append(f"오라 피해 0 (hpDrop={a.get('hpDrop')})")

            # ── ③ 손패 카드 표기/높이 ──
            lay = await pg.evaluate("""()=>{const cs=[...document.querySelectorAll('#cards .card')];
              return {n:cs.length, rows:cs.map(e=>{const r=e.getBoundingClientRect(), st=e.querySelector('.ra-st2'),
                nm=e.querySelector('.nm'), em=e.querySelector('.emoji'), el=e.querySelector('.ra-el');
                const R=x=>x?x.getBoundingClientRect():null; const sn=R(st), nn=R(nm), en=R(em);
                return {h:Math.round(r.height), st:st?st.textContent:'-', el:el?el.textContent:'-',
                  stH:sn?Math.round(sn.height):null, artH:en?Math.round(en.height):null,
                  clip:st?(st.scrollWidth>st.clientWidth+1):false,
                  gap:(sn&&nn)?Math.round((sn.top-nn.bottom)*10)/10:null};})};}""")
            notes.append('손패 '+json.dumps(lay, ensure_ascii=False))
            if lay.get('n') != 4: fails.append(f"손패 {lay.get('n')}장 (기대 4)")
            for r in lay.get('rows') or []:
                if r['h'] < 84: fails.append(f"카드 높이 {r['h']}px — 3행 레이아웃 미적용")
                if r['clip']: fails.append(f"스탯 잘림: {r['st']}")
                if not r['st'] or r['st'] == '-': fails.append('스탯 스트립 없음')
                if not r['el'] or r['el'] == '-': fails.append('원소 칩 없음')
            if errs: fails.append('콘솔 에러: '+'; '.join(errs[:2]))
            await br.close()
    finally:
        srv.terminate()
    print('\n'.join('· '+n for n in notes))
    if fails:
        print('SPELL_AURA_VERIFY:FAIL')
        for f_ in fails: print('  FAIL - '+f_)
        sys.exit(1)
    print('SPELL_AURA_VERIFY:OK')

asyncio.run(main())
