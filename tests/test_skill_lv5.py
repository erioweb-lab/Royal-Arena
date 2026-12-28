"""v881 — 전술연구소 스킬 5레벨 확장 검증
① 레벨 상한 5 (Lv n/5 표기 · 5에서 + 비활성 · 배지 '최대 활성화')
② T5 캡스톤 비용 2 SP/레벨 (실제 차감 · __raSkillCost(id) 조회)
③ 소비 SP 감사 가중치(T5=2) → sp + spent == total
④ 연쇄 환불 폐지 — − 를 눌러도 다른 칸은 유지
⑤ 계열 헤더 '/30' · 패널 카운터 '개방 n/15' · __raSkillTree totalMax 90 / maxLv 5
⑥ 죽은 T4·T5 효과 연결(소스 계약): off7·off8·def7·def8·mag7 소비처 + mag8·def2 레벨 스케일
"""
import os, sys, json, asyncio
from playwright.async_api import async_playwright

BASE = os.environ.get('CARD_BASE', 'http://127.0.0.1:4183/index.html')
ARENA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'royal-arena')
fails = []
def chk(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)

async def main():
    # ⑥ 소스 계약 — 죽은 스킬 복구·스케일
    g37 = open(os.path.join(ARENA, 'js/g37-skills-v771.js'), encoding='utf-8').read()
    g47 = open(os.path.join(ARENA, 'js/g47-lab-art.js'), encoding='utf-8').read()
    g1b = open(os.path.join(ARENA, 'js/g1b-art-assets.js'), encoding='utf-8').read()
    g16 = open(os.path.join(ARENA, 'js/g16-relics.js'), encoding='utf-8').read()
    g10 = open(os.path.join(ARENA, 'js/g10-techtree.js'), encoding='utf-8').read()
    g12 = open(os.path.join(ARENA, 'js/g12-skills-v608.js'), encoding='utf-8').read()
    chk('var MAXLV = 5;' in g37 and "lvOf(o,id)>=MAXLV" in g37 and "wLv(d.id)>=MAXLV" in g37, '⑥ g37 레벨 상한 MAXLV=5 (canBuySkill·wCanBuy)')
    chk(g37.count("'/3'") == 0 and "'/'+MAXLV" in g37, '⑥ g37 Lv 표기 동적(/MAXLV) — 레거시 /3 잔존 없음')
    chk("out.totalMax=COLMAX*3" in g37 and "max:COLMAX" in g37 and "var COLMAX = 30;" in g37, '⑥ g37 __raSkillTree 30/90')
    chk("Math.min(6, 1+skillLv('mag8'))" in g37, '⑥ g37 mag8 레벨 스케일(1+레벨, 최대 6)')
    chk("연쇄 환불 폐지" in g37 and "colSkill(d.col,d.tier+1)" not in g37, '⑥ g37 연쇄 환불 폐지')
    chk("lv>=5" in g47 and "Lv 5/5" in g47 and "(\\d+)\\s*\\/\\s*(\\d+)" in g47 and "(\\d+)\\s*\\/\\s*3" not in g47, '⑥ g47 배지·레벨 5 및 domLvOf 정규식 일반화')
    chk("_skCost" in g47 and "_lv*_cost" not in g47 and "spent += (+sk[k]||0)*_skCost(k)" in g47, '⑥ g47 __raSpAudit 비용 가중')
    chk("'개방 '+n+'/'+tot" in g47, '⑥ g47 카운터 문구 개방 n/15')
    chk("0.12+0.05*(((S._sk&&S._sk.skc1)||0))" in g1b, '⑥ g1b off7 치명적 일격 연결')
    chk("u.cd=u.c.hs*(1-0.04*Math.min(5,((u.team==='blue'&&S._sk&&S._sk.skc2)||0)))" in g1b, '⑥ g1b off8 공격 속도 연결')
    chk("S._sk.skf1" in g1b and "-0.03*Math.min(5,S._sk.skf1)" in g1b, '⑥ g1b def7 피해 감소 연결')
    chk("S._sk.skr1" in g1b and "15*Math.min(5,S._sk.skr1)*dt" in g1b, '⑥ g1b def8 타워 재생 연결')
    chk("skm1:skillLv('mag7')" in g12 and "0.08*(((typeof S!=='undefined'&&S&&S._sk)&&S._sk.skm1)||0)" in g16, '⑥ mag7 광휘의 인장 연결(g12 매핑 + g16 주문 피해)')
    chk("Math.max(1,3-(sk.def2||0))" in g10 and "0.10*(sk.def2||0)" in g10, '⑥ g10 def2 수리 비용·수리량 레벨 스케일')

    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        c = await b.new_context(viewport={'width':390,'height':844}, service_workers='block', has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = await c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto(BASE, wait_until='load'); await pg.wait_for_timeout(3600)
        await pg.evaluate("""()=>{ localStorage.setItem('ra_sp_v1', JSON.stringify({sp:95,total:95})); localStorage.setItem('ra_skills_v1','{}'); localStorage.removeItem('ra_sp_map_v1'); }""")
        await pg.reload(wait_until='load'); await pg.wait_for_timeout(3600)
        await pg.evaluate("""()=>{ const b=[...document.querySelectorAll('button')].find(x=>/연구소/.test(x.textContent||'')&&x.offsetParent); if(b) b.click(); }""")
        await pg.wait_for_timeout(1300)
        r = await pg.evaluate("""async ()=>{
          const out={};
          out.tree = window.__raSkillTree ? window.__raSkillTree() : null;
          out.costT5 = window.__raSkillCost ? window.__raSkillCost('off8') : null;
          out.costT1 = window.__raSkillCost ? window.__raSkillCost('off1') : null;
          out.lv0 = [...document.querySelectorAll('#sk-grid .sk-lv')].map(e=>e.textContent.trim());
          out.heads = [...document.querySelectorAll('#sk-grid > div')].slice(0,3).map(e=>e.textContent.trim());
          out.counter = (document.getElementById('ra-act-count')||{}).textContent||null;
          const card = id => [...document.querySelectorAll('#sk-grid .sk-item')].find(it=>it.dataset.sk===id);
          const btn = (it,ch) => [...it.querySelectorAll('button')].find(b=>(b.textContent||'').trim()===ch);
          const spNow = () => (document.querySelector('#sk-sp .ra-sp-a b')||{}).textContent;
          out.sp0 = spNow();
          const c1 = card('off1');
          for(let i=0;i<6;i++){ const p=btn(c1,'+'); if(p && !p.disabled) p.click(); await new Promise(r=>setTimeout(r,60)); }
          out.lv1 = (c1.querySelector('.sk-lv')||{}).textContent;
          const p1 = btn(c1,'+');
          out.plus_disabled_at5 = p1 ? p1.disabled : null;
          out.plus_title_at5 = p1 ? (p1.title||'') : null;
          out.badge_at5 = ((c1.querySelector('.ra-sk-badge')||{}).textContent||'').trim();
          out.sp1 = spNow();
          const c5 = card('off8'); const p5 = btn(c5,'+');
          out.t5_disabled = p5 ? p5.disabled : null;
          if(p5 && !p5.disabled){ p5.click(); await new Promise(r=>setTimeout(r,140)); }
          out.lv5 = (c5.querySelector('.sk-lv')||{}).textContent;
          out.sp2 = spNow();
          const c2 = card('off2'); const p2 = btn(c2,'+'); if(p2 && !p2.disabled){ p2.click(); await new Promise(r=>setTimeout(r,100)); }
          const m1 = btn(c1,'−'); if(m1 && !m1.disabled){ m1.click(); await new Promise(r=>setTimeout(r,140)); }
          out.lv1_after_minus = (c1.querySelector('.sk-lv')||{}).textContent;
          out.lv2_after_minus = (c2.querySelector('.sk-lv')||{}).textContent;
          out.sp3 = spNow();
          const sv = document.getElementById('btn-skill-save'); if(sv) sv.click(); await new Promise(r=>setTimeout(r,320));
          out.saved = JSON.parse(localStorage.getItem('ra_skills_v1')||'{}');
          out.spSaved = JSON.parse(localStorage.getItem('ra_sp_v1')||'{}');
          out.audit = window.__raSpAudit ? window.__raSpAudit() : null;
          out.audit2 = window.__raSpAudit2 ? window.__raSpAudit2() : null;
          return out;
        }""")
        chk(r['tree'] and r['tree'].get('totalMax') == 90 and r['tree'].get('maxLv') == 5 and r['tree'].get('cols', {}).get('⚔️', {}).get('max') == 30, f"⑤ __raSkillTree totalMax=90 maxLv=5 계열 max=30 {r['tree'] and (r['tree'].get('totalMax'), r['tree'].get('maxLv'), r['tree'].get('cols'))}")
        chk(r.get('costT5') == 2 and r.get('costT1') == 1, f"② __raSkillCost('off8')=2 · ('off1')=1 {r.get('costT5')}/{r.get('costT1')}")
        chk(all(x == 'Lv 0/5' for x in r['lv0']) and len(r['lv0']) == 15, f"① 초기 레벨 표기 15장 전부 'Lv 0/5' {r['lv0'][:3]} n={len(r['lv0'])}")
        chk(all(h.endswith('/30') for h in r['heads']), f"⑤ 계열 헤더 '/30' {r['heads']}")
        chk((r.get('counter') or '').startswith('개방 '), f"⑤ 패널 카운터 '개방 n/15' {r.get('counter')!r}")
        chk(r['lv1'] == 'Lv 5/5', f"① T1 6회 클릭 후 상한 5 정지 — {r['lv1']}")
        chk(r['plus_disabled_at5'] is True and (r.get('plus_title_at5') or '') == '최대 레벨', f"① Lv5에서 + 비활성·title '최대 레벨' {r.get('plus_disabled_at5')}/{r.get('plus_title_at5')!r}")
        chk(r.get('badge_at5') == '최대 활성화', f"① Lv5 배지 '최대 활성화' {r.get('badge_at5')!r}")
        chk(r['sp1'] == '90', f"② T1 5레벨 = 5 SP 차감 95→90 {r['sp0']}→{r['sp1']}")
        chk(r['lv5'] == 'Lv 1/5' and r['sp2'] == '88', f"② T5 1레벨 = 2 SP 차감 90→88 {r['lv5']} {r['sp2']}")
        chk(r['lv1_after_minus'] == 'Lv 0/5' and r['lv2_after_minus'] == 'Lv 1/5', f"④ T1 − 가 T2(off2)를 건드리지 않음 {r['lv1_after_minus']} / {r['lv2_after_minus']}")
        chk(r['sp3'] == '92', f"④ 환불 5 SP 반환 87→92 (off1 5 + off8 2 + off2 1 = 8 소비, 95−3=92) {r['sp3']}")
        chk(r['saved'] == {'off2': 1, 'off8': 1}, f"② 저장 결과 {r['saved']}")
        chk(r['spSaved'] == {'sp': 92, 'total': 95}, f"③ 저장 SP {r['spSaved']}")
        chk(r['audit'] and r['audit'].get('spent') == 3 and r['audit'].get('invariantOk') is True, f"③ __raSpAudit 비용 가중 spent=3 invariantOk=True {r['audit']}")
        chk(r['audit2'] and r['audit2'].get('ok') is True and r['audit2'].get('spent') == 3, f"③ __raSpAudit2 ok=True spent=3 {r['audit2']}")
        chk(len(errs) == 0, f"런타임 오류 없음 errs={errs[:3]}")
        await b.close()
    if fails:
        print('SKILL_LV5:FAIL'); sys.exit(1)
    print('SKILL_LV5:OK')

def test_skill_lv5():
    asyncio.run(main())

if __name__ == '__main__':
    test_skill_lv5()
