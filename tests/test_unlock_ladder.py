import asyncio,os
from playwright.async_api import async_playwright
BASE=os.environ.get('BASE','http://127.0.0.1:4183/index.html')
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(args=['--no-sandbox'])
  c=await b.new_context(viewport={'width':360,'height':600},service_workers='block');page=await c.new_page()
  await page.goto(BASE+'?ut=1',wait_until='load');await page.wait_for_timeout(4000)
  r=await page.evaluate('''()=>{const U=window.__raUnlock;if(!U)return{fail:'no module'};const out={};
   localStorage.clear();U.mig();
   const btns=[...document.querySelectorAll('.theme-row .t-btn')];
   const frost=btns.find(b=>b.textContent.includes('서리')||(b.getAttribute('data-theme')||'').includes('ice'));
   const lava=btns.find(b=>b.textContent.includes('용암')||(b.getAttribute('data-theme')||'').includes('lava'));
   out.frostLI=U.dispIdx(frost);out.lavaLI=U.dispIdx(lava);out.d2m1=U.dispToMap(1);out.d2m2=U.dispToMap(2);
   lava.click();out.lavaBlocked=localStorage.getItem('ra_map_v1');
   U.record(0,0);lava.click();out.lavaAllowed=localStorage.getItem('ra_map_v1');
   U.record(0,1);frost.click();out.frostAllowed=localStorage.getItem('ra_map_v1');
   out.gates=[U.diffUn(0),U.diffUn(1),U.diffUn(2)];
   for(let i=2;i<=8;i++) U.record(0,i);   /* v845: record 는 프론티어까지만 허용 — 잠긴 idx 점프(오염 경로) 대신 순차 기록 */
   out.nmAt8=U.diffUn(1);out.hellAt8=U.diffUn(2);
   for(let i=0;i<=8;i++) U.record(1,i);
   out.hellFull=U.diffUn(2);
   return out;}''')
  ok=True
  def chk(k,want,label):
   nonlocal ok
   good=r.get(k)==want; print(('PASS ' if good else 'FAIL ')+label)
   if not good: ok=False
  chk('frostLI',2,'서리 표시idx'); chk('lavaLI',1,'용암 표시idx')
  chk('d2m1',2,'표시1→MAPS[2] 용암'); chk('d2m2',1,'표시2→MAPS[1] 서리')
  chk('lavaBlocked',None,'0맵 용암 차단'); chk('lavaAllowed','1','1맵(로얄승) 후 용암 허용·기록')
  chk('frostAllowed','2','2맵(용암승) 후 서리 허용·기록'); chk('gates',[True,False,False],'초기 게이트')
  chk('nmAt8',True,'악몽=노멀전맵'); chk('hellAt8',False,'지옥 잠금'); chk('hellFull',True,'지옥=악몽전맵')
  await b.close(); raise SystemExit(0 if ok else 1)
asyncio.run(main())
