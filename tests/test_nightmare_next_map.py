import asyncio,os
from playwright.async_api import async_playwright
BASE=os.environ.get('BASE','http://127.0.0.1:4183/index.html')

# v783 개정: v738에서 지도 진행 키가 프로필 버킷(ra_prof_<이름>.mp)으로 분리됐고,
# v738 마이그레이션 v2는 "tro=0 && wins=0 인 프로필의 지도 잠금 키를 초기화"한다.
# 따라서 픽스처는 ①플랫 키 + ②프로필 버킷 mp(승리 기록 tro/wins 포함)를 함께 심어야 한다.
# (이전 픽스처는 플랫 키만 심어 profApply가 즉시 지워버렸다 — 상시 FAIL 원인)
FIX = """()=>{
  const flat={'ra_map_clear_d0':'8','ra_map_clear_d1':'-1','ra_map_clear_d2':'-1','ra_diff_v1':'1','ra_map_v1':'0'};
  localStorage.clear();
  for(const k in flat) localStorage.setItem(k,flat[k]);
  const key='ra_prof_'+encodeURIComponent('지휘관');
  const b={tro:20,wins:9,sp:0,sk:{},rel:[],mp:{}};
  for(const k in flat) b.mp[k]=flat[k];
  localStorage.setItem(key,JSON.stringify(b));
  window.__raUnlock&&window.__raUnlock.record(1,0);
}"""

STATE = """()=>{const bs=[...document.querySelectorAll('.theme-row .t-btn')];
 return bs.map(b=>(b.classList.contains('ra-locked')||b.dataset.locked==='1'?'1':'0')+(b.textContent.includes('🔒')?'L':'-'));}"""

async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(args=['--no-sandbox'])
  c=await b.new_context(viewport={'width':360,'height':600},service_workers='block');page=await c.new_page()
  await page.goto(BASE+'?nm=1',wait_until='load');await page.wait_for_timeout(2500)
  await page.evaluate(FIX)
  await page.goto(BASE+'?nm=2',wait_until='load');await page.wait_for_timeout(3000)
  states=[]
  for _ in range(8):
   states.append(''.join(await page.evaluate(STATE)));await page.wait_for_timeout(400)
  uniq=set(states); first=states[0]; nlock=first.count('1')
  # 해금된(잠금 아님) 지도 클릭 → ra_map_v1 기록 / 잠금 지도 클릭 → 무효
  unlocked=[i for i,s in enumerate(first if False else [first[j*2:j*2+2] for j in range(len(first)//2)]) if s[0]=='0']
  locked=[i for i,s in enumerate([first[j*2:j*2+2] for j in range(len(first)//2)]) if s[0]=='1']
  ok=True
  def chk(cond,label):
   nonlocal ok
   print(('PASS ' if cond else 'FAIL ')+label+' '+str(cond)); ok=ok and cond
  chk(len(uniq)==1,f'8샘플 상태 불변(깜빡임 0): {len(uniq)}종')
  # v510 사다리 이후 난이도별 진행은 각 난이도에서 로얄부터 다시 시작한다.
  # 악몽 0클리어 픽스처에서는 로얄 1개만 해금 = 나머지 전부 잠금이 정상
  # (구 기대값 7은 사다리 도입 이전 의미 — test_unlock_ladder.py가 승리 후 해금을 별도 검증)
  total=len(first)//2
  chk(nlock==total-1,f'악몽 0클리어: 로얄만 해금({total-1}개 잠금): {nlock}')
  chk(first[0:2]=='0-',f'로얄 클래식 해금 유지: {first[:2]}')
  # v743/v744 잠금 선택 차단 규칙까지 함께 검증
  pick=unlocked[1] if len(unlocked)>1 else unlocked[0]
  await page.goto(BASE+'?nm=2',wait_until='load');await page.wait_for_timeout(1500)
  sel=await page.evaluate("""(i)=>{const bs=[...document.querySelectorAll('.theme-row .t-btn')];localStorage.removeItem('ra_map_v1');bs[i].click();return localStorage.getItem('ra_map_v1')}""",pick)
  chk(sel==str(pick),f'해금 지도(#{pick}) 클릭 선택 기록(ra_map_v1): {sel}')
  blocked=None
  if locked:
   await page.goto(BASE+'?nm=2',wait_until='load');await page.wait_for_timeout(1500)
   blocked=await page.evaluate("""(i)=>{const bs=[...document.querySelectorAll('.theme-row .t-btn')];localStorage.setItem('ra_map_v1','0');bs[i].click();return localStorage.getItem('ra_map_v1')}""",locked[0])
  chk(blocked in (None,'0'),f'잠금 지도(#{locked[0] if locked else "-"}) 클릭 무효: {blocked}')
  await b.close(); raise SystemExit(0 if ok else 1)
asyncio.run(main())
