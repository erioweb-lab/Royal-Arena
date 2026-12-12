# v795: 프로필 전환 연동 + 아트 프로필 화면 검증
#  ① 프로필을 바꾸면 지도 해금 키(d0/d1/d2)·보유 카드 컬렉션이 그 프로필 값으로 복원된다
#  ② 덱 편집기 '보유 카드 풀'의 비활성(잠금) 카드 수가 복원된 컬렉션과 일치한다
#  ③ 전환 후 타이틀 프로필 칩이 새 지휘관을 표시한다
#  ④ 프로필 화면이 아트 패널(히어로 아트·6타일·지휘관 행·적용 버튼)로 렌더되고 화면을 넘지 않는다
import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:4183/index.html')
VP = (390, 844)
ok = True


def chk(cond, label):
    global ok
    print(('PASS ' if cond else 'FAIL ') + label + ' ' + str(cond))
    if not cond:
        ok = False


SEED = """(cfg)=>{
  localStorage.clear();
  localStorage.setItem('ra_profiles_v1', JSON.stringify({list:cfg.list, active:cfg.active}));
  // 활성 프로필 A — 지도 2개 클리어, 카드 6종 보유
  localStorage.setItem('ra_prof_'+encodeURIComponent(cfg.active), JSON.stringify(
    {tro:1200, wins:40, sp:{sp:3,total:6}, sk:{}, rel:'',
     mp:{'ra_map_v1':'lava','ra_map_clear_d0':'1'},
     x:{'ra_map_clear_d0':'1','ra_map_clear_d1':'1','ra_cards_v1':'{"c":["knight"]}',
        'ra_collection_v1': JSON.stringify({owned:['knight','archers','giant','minions','musketeer','fireball']})}}));
  // 대상 프로필 B — 지도 0개 클리어, 카드 12종 보유
  localStorage.setItem('ra_prof_'+encodeURIComponent(cfg.target), JSON.stringify(
    {tro:300, wins:9, sp:{sp:1,total:2}, sk:{}, rel:'', mp:{},
     x:{'ra_map_clear_d0':'0','ra_cards_v1':'{"c":[]}',
        'ra_collection_v1': JSON.stringify({owned:['knight','archers','giant','minions','musketeer','fireball','skarmy','cannon','wizard','prince','zap','valk']})}}));
  localStorage.setItem('ra_trophies_v1','1200'); localStorage.setItem('ra_wins_v1','40');
  localStorage.setItem('ra_map_clear_d0','1'); localStorage.setItem('ra_map_clear_d1','1');
  localStorage.setItem('ra_collection_v1', JSON.stringify({owned:['knight','archers','giant','minions','musketeer','fireball']}));
  return true; }"""

OPEN_PROFILE = """()=>{const b=document.getElementById('btn-profile'); if(!b) return {err:'no button'}; b.click(); return {ok:true};}"""

ART = """()=>{const ov=document.getElementById('overlay-profile'); if(!ov) return {err:'no overlay'};
 const p=ov.querySelector('.pa-panel'); if(!p) return {err:'no panel'};
 const r=p.getBoundingClientRect();
 const tiles=ov.querySelectorAll('.pa-tile').length, rows=ov.querySelectorAll('.pa-row').length;
 const hero=ov.querySelector('.pa-hero'); const img=ov.querySelector('.pa-heroArt');
 const hs=(hero?getComputedStyle(hero).backgroundImage:'')+' '+(img?('img:'+img.naturalWidth):'');
 const ap=document.getElementById('pa-apply');
 return {open:getComputedStyle(ov).display!=='none', w:Math.round(r.width), vw:innerWidth, left:Math.round(r.left), right:Math.round(r.right),
   tiles:tiles, rows:rows, heroArt:!!(img&&img.naturalWidth>0), apply:!!ap, applyText:ap?ap.textContent:''};}"""

PICK_TARGET = """(name)=>{const rows=[...document.querySelectorAll('#overlay-profile .pa-row')];
 const row=rows.find(r=>(r.textContent||'').indexOf(name)>=0); if(!row) return {err:'no row'};
 row.click(); const ap=document.getElementById('pa-apply');
 return {sel:row.className, applyEnabled:ap?!(ap.disabled):false, applyText:ap?ap.textContent:''};}"""

STATE = """()=>{const g=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
 return {active:(JSON.parse(g('ra_profiles_v1')||'{}')||{}).active,
  d0:g('ra_map_clear_d0'), d1:g('ra_map_clear_d1'), coll:g('ra_collection_v1'),
  tro:g('ra_trophies_v1'), locked:[...document.querySelectorAll('#screen-title .theme-row .t-btn')].filter(b=>b.classList.contains('ra-locked')).length,
  mapBtns:[...document.querySelectorAll('#screen-title .theme-row .t-btn')].length,
  chip:(document.getElementById('ra-prof-chip')||{}).textContent||''};}"""

DECKPOOL = """()=>{const b=document.getElementById('btn-deck'); if(b) b.click();
 return new Promise(res=>setTimeout(()=>{const pool=[...document.querySelectorAll('#dk-pool .card')];
  const dim=pool.filter(c=>c.className.indexOf('dim')>=0).length;
  const ov=document.getElementById('deck-edit'); if(ov) ov.remove();
  let owned=[]; try{owned=(JSON.parse(localStorage.getItem('ra_collection_v1')||'{}').owned||[]);}catch(e){}
  const keys=pool.map(c=>c.getAttribute('data-add'));
  const expect=keys.filter(k=>owned.indexOf(k)<0).length;   // 풀에 남은 미보유 카드 수(덱에 든 보유 카드는 풀에 없음)
  res({total:pool.length, dim:dim, owned:owned.length, expectDim:expect});},1600));}"""


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        c = await b.new_context(viewport={'width': VP[0], 'height': VP[1]},
                                service_workers='block', has_touch=True, is_mobile=True)
        pg = await c.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE, wait_until='load')
        await pg.wait_for_timeout(2200)
        await pg.evaluate(SEED, {'list': ['본부장', '테스터'], 'active': '본부장', 'target': '테스터'})
        await pg.reload(wait_until='load')
        await pg.wait_for_timeout(3600)

        s0 = await pg.evaluate(STATE)
        chk(s0['active'] == '본부장' and s0['d1'] == '1', '초기 활성 프로필 A 데이터 ' + str(s0['d0']))

        # ④ 아트 프로필 화면
        await pg.evaluate(OPEN_PROFILE)
        await pg.wait_for_timeout(900)
        art = await pg.evaluate(ART)
        chk(art.get('open') is True, '프로필 화면 열림')
        chk(art.get('tiles') == 6 and art.get('rows') == 2, '아트 타일 6·지휘관 행 2 ' + str(art.get('tiles')) + '/' + str(art.get('rows')))
        chk(art.get('heroArt') is True, '히어로 아트 배경 적용')
        chk(art.get('apply') is True, '적용 버튼 존재')
        chk(art.get('left', -99) >= -0.5 and art.get('right', 9999) <= art.get('vw', 0) + 0.5, '프로필 패널 화면 내')

        # ①③ 전환: 선택 → 적용
        pk = await pg.evaluate(PICK_TARGET, '테스터')
        chk(pk.get('applyEnabled') is True, '대상 선택 시 적용 활성 ' + str(pk.get('applyText')))
        async with pg.expect_navigation(timeout=15000):
            await pg.evaluate("()=>{document.getElementById('pa-apply').click();}")
        await pg.wait_for_timeout(3600)

        s1 = await pg.evaluate(STATE)
        expect = await pg.evaluate("()=>JSON.parse(localStorage.getItem('ra_prof_'+encodeURIComponent('테스터'))).x")
        chk(s1['active'] == '테스터', '적용 후 활성 지휘관 = 테스터')
        chk(s1['d0'] == expect.get('ra_map_clear_d0'), '지도 해금 키(d0)·프로필 값 복원 ' + str(s1['d0']))
        coll_b = json.loads(expect['ra_collection_v1'])['owned']
        coll_live = json.loads(s1['coll'])['owned'] if s1['coll'] else []
        chk(coll_live == coll_b, '보유 카드 컬렉션 복원 ' + str(len(coll_live)) + '종')
        chk('테스터' in s1['chip'], '타이틀 프로필 칩 갱신 ' + s1['chip'][:28])

        # ① 지도 화면 반영: 잠금 수 >= A 시점(지도 0클리어 → 더 잠김)
        chk(s1['locked'] >= s0['locked'], '지도 잠금 표시 반영(A ' + str(s0['locked']) + ' → B ' + str(s1['locked']) + ')')
        chk(s1['mapBtns'] == 9, '지도 버튼 9개 유지')

        # ② 카드 활성화: 덱 편집기 풀 잠금 수 = 전체 - 보유
        dp = await pg.evaluate(DECKPOOL)
        chk(dp['owned'] == 12, '복원된 보유 카드 12종')
        chk(dp['dim'] == dp['expectDim'], '덱 풀 잠금 카드 = 풀 내 미보유 (' + str(dp['dim']) + '/' + str(dp['expectDim']) + '/전체 ' + str(dp['total']) + ')')
        chk(len(errs) == 0, '콘솔 에러 0 ' + str(errs[:2]))

        # ⑤ 되돌리기: 테스터 → 본부장
        await pg.evaluate(OPEN_PROFILE)
        await pg.wait_for_timeout(800)
        await pg.evaluate(PICK_TARGET, '본부장')
        async with pg.expect_navigation(timeout=15000):
            await pg.evaluate("()=>{document.getElementById('pa-apply').click();}")
        await pg.wait_for_timeout(3400)
        s2 = await pg.evaluate(STATE)
        chk(s2['active'] == '본부장' and s2['d1'] == '1', 'A 복귀 시 지도 진행(d1) 원복')
        chk(len(json.loads(s2['coll'])['owned']) == 6, 'A 복귀 시 보유 카드 6종 원복')
        await c.close()
        await b.close()
    print('PROFILE_APPLY:' + ('OK' if ok else 'FAIL'))
    sys.exit(0 if ok else 1)


asyncio.run(main())
