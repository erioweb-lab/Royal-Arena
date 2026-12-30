#!/usr/bin/env python3
"""단위 레이아웃 검증 — 게임방법(overlay-info) 실측 게이트(매 구현 시 실행).
실측: 텍스트 잘림, hw2 박스 수·높이 편차, 버튼 라벨·높이, 타원 장식 숨김, 전체화면, 인접 간격, 페이지 오류.
사용: python3 scripts/layout_check.py [res.json] [shot.png] — exit 0=PASS 1=FAIL (결과 JSON 저장)"""
import sys, json, time, subprocess, socket, os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRV  = os.path.join(ROOT, 'royal-arena')
RES  = sys.argv[1] if len(sys.argv) > 1 else '/tmp/layout_check.json'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/layout_check.png'
EXPECT = {'hw2N': 4, 'btnLabel': '닫기'}

def probe():
    sock = socket.socket(); sock.bind(('127.0.0.1', 0)); port = sock.getsockname()[1]; sock.close()
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(port), '--directory', SRV],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--no-sandbox'])
            pg = br.new_context(viewport={'width': 390, 'height': 780}, is_mobile=True, has_touch=True).new_page()
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:80]))
            pg.goto("http://127.0.0.1:%d/index.html?cb=%d" % (port, int(time.time() * 1000)), wait_until='load')
            pg.wait_for_timeout(3500)
            pg.evaluate("()=>{const ov=document.getElementById('overlay-info'); if(ov) ov.classList.remove('hidden');}")
            pg.wait_for_timeout(1200)  # g59 가드 1주기 — 자동수정 반영 후 실측
            st = pg.evaluate("""()=>{
              const ov=document.getElementById('overlay-info');
              if(!ov) return {err:'no-overlay'};
              const box=ov.querySelector('.info-box');
              const rc=box.getBoundingClientRect();
              const btn=document.getElementById('btn-info-close');
              const cs=btn?getComputedStyle(btn):null;
              const brc=btn?btn.getBoundingClientRect():null;
              const bg=cs?((cs.backgroundImage||'')+'|'+(cs.backgroundColor||'')):'';
              const pb=getComputedStyle(box,'::before'), pa=getComputedStyle(box,'::after'), pob=getComputedStyle(ov,'::before');
              const hw2=ov.querySelectorAll('.hw-grid.hw2 .step');
              let maxDev=0;
              const hs=Array.from(hw2).map(e=>e.getBoundingClientRect().height);
              if(hs.length>1){ const mx=Math.max.apply(null,hs), mn=Math.min.apply(null,hs); maxDev=Math.round((mx-mn)*10)/10; }
              const ds=Array.from(ov.querySelectorAll('.step .d')).map(e=>{
                const r2=e.getBoundingClientRect(); return r2.height<e.scrollHeight-1; });
              const kids=Array.from(box.children).filter(e=>{const r=e.getBoundingClientRect(); return r.height>4;});
              kids.sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top);
              let maxGap=0;
              for(let i=1;i<kids.length;i++){ const g=kids[i].getBoundingClientRect().top-kids[i-1].getBoundingClientRect().bottom; if(g>maxGap) maxGap=g; }
              return {w:+rc.width.toFixed(0), h:+rc.height.toFixed(0), vw:innerWidth, vh:innerHeight,
                      hw2N:hw2.length, hw2MaxDev:maxDev,
                      clippedN:ds.filter(Boolean).length, maxGap:Math.round(maxGap),
                      btnLabel:btn?btn.textContent.trim():null,
                      btnBgHasBossArt:bg.indexOf('ra_boss_royal')>=0,
                      btnBgHasPlaque:bg.indexOf('ra_btn_plaque')>=0,
                      btnH:brc?Math.round(brc.height):null,
                      ovalHidden:(pb.display==='none'||pb.content==='none')&&(pa.display==='none'||pa.content==='none')&&(pob.display==='none'||pob.content==='none'),
                      guardActive:!!window.__RA_LAYOUT_GUARD,
                      guardAudit:window.__RA_LAYOUT_AUDIT||null,
                  boxTop:+rc.top.toFixed(0),
                  btnTop:brc?Math.round(brc.top):null, btnLeft:brc?Math.round(brc.left):null, btnW:brc?Math.round(brc.width):null,
                  pseudoScan:(function(){var n=0,els=document.querySelectorAll('#overlay-info, #overlay-info *');for(var i=0;i<els.length;i++){var e=els[i];if(e.classList&&e.classList.contains('t-note'))continue;var pb=getComputedStyle(e,'::before'),pa=getComputedStyle(e,'::after');var c1=(pb.content||'none'),c2=(pa.content||'none');if(c1!=='none'&&c1!=='normal'&&pb.display!=='none')n++;if(c2!=='none'&&c2!=='normal'&&pa.display!=='none')n++;}return n;})(),
                  ovalCandidates:(function(){var out=[],br=box.getBoundingClientRect(),els=document.querySelectorAll('body *');for(var i=0;i<els.length;i++){var el=els[i],r=el.getBoundingClientRect();if(r.width<40||r.width>160||r.height<6||r.height>44)continue;if(r.width<r.height*1.6)continue;if(r.bottom<br.top-6||r.top>br.top+24)continue;var cx2=(r.left+r.right)/2;if(Math.abs(cx2-(br.left+br.right)/2)>70)continue;var cs2=getComputedStyle(el);if(cs2.position!=='absolute'&&cs2.position!=='fixed')continue;if(el.textContent&&el.textContent.trim())continue;out.push(el.tagName+'.'+(el.className||''));}return out.slice(0,5);})(),
                  raNoteVisible:(function(){var e=document.getElementById('ra-inote');return e?getComputedStyle(e).display!=='none':false;})()}; }""")
            st['errs'] = errs[:3]
            pg.screenshot(path=SHOT)
            pg.close(); br.close()
            return st
    finally:
        srv.terminate()

def probe_overflow():
    sock = socket.socket(); sock.bind(('127.0.0.1', 0)); port = sock.getsockname()[1]; sock.close()
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(port), '--directory', SRV],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--no-sandbox'])
            pg = br.new_context(viewport={'width': 390, 'height': 620}, is_mobile=True, has_touch=True).new_page()
            pg.goto("http://127.0.0.1:%d/index.html?cb=%d" % (port, int(time.time() * 1000)), wait_until='load')
            pg.wait_for_timeout(3000)
            pg.evaluate("()=>{const ov=document.getElementById('overlay-info'); if(ov) ov.classList.remove('hidden');}")
            pg.wait_for_timeout(1000)
            js = "()=>{const ov=document.getElementById('overlay-info'), box=ov.querySelector('.info-box'); var wrp=document.getElementById('v918-scroll')||box; const br0=box.getBoundingClientRect(); const brc0=document.getElementById('btn-info-close').getBoundingClientRect(); const btnVisNS=(brc0.bottom<=br0.bottom+1&&brc0.top>=br0.top-1); wrp.scrollTop=wrp.scrollHeight; const br2=box.getBoundingClientRect(); const steps=Array.from(ov.querySelectorAll('.hw-grid.hw2 .step')).map(function(e){return e.getBoundingClientRect();}); const hw2=ov.querySelector('.hw-grid.hw2').getBoundingClientRect();const btn=document.getElementById('btn-info-close'); const brc=btn.getBoundingClientRect();const clippedN=(function(){var n2=0,els=ov.querySelectorAll('*');for(var i=0;i<els.length;i++){var e=els[i];if(e.children.length||!(e.textContent||'').trim())continue;var r=e.getBoundingClientRect();if(r.height>0&&r.height<e.scrollHeight-1)n2++;}return n2;})(); return {boxTop:+br2.top.toFixed(0), boxBottom:+br2.bottom.toFixed(0), lastRowBottom:+Math.max.apply(null,steps.map(function(s){return s.bottom;})).toFixed(0), hw2Bottom:+hw2.bottom.toFixed(0), btnTop:+brc.top.toFixed(0), btnBottom:+brc.bottom.toFixed(0), btnReachable:(brc.bottom<=br2.bottom+1&&brc.top>=br2.top-1), btnVisNS:btnVisNS, btnH:Math.round(brc.height), clippedN:clippedN}; }"
            st = pg.evaluate(js)
            pg.close(); br.close()
            return st
    finally:
        srv.terminate()
def probe_fontstress():
    sock = socket.socket(); sock.bind(('127.0.0.1', 0)); port = sock.getsockname()[1]; sock.close()
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(port), '--directory', SRV],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--no-sandbox'])
            pg = br.new_context(viewport={'width': 390, 'height': 620}, is_mobile=True, has_touch=True).new_page()
            pg.goto("http://127.0.0.1:%d/index.html?cb=%d" % (port, int(time.time() * 1000)), wait_until='load')
            pg.wait_for_timeout(3000)
            pg.evaluate("()=>{const ov=document.getElementById('overlay-info'); if(ov) ov.classList.remove('hidden');}")
            pg.wait_for_timeout(800)
            grow = "()=>{var els=document.querySelectorAll('#overlay-info .step .d, #overlay-info .t-note, #overlay-info .info-title');for(var i=0;i<els.length;i++){var cs=getComputedStyle(els[i]);els[i].style.setProperty('font-size',(parseFloat(cs.fontSize)*1.15).toFixed(1)+'px','important');}}"
            pg.evaluate(grow)
            pg.wait_for_timeout(700)
            js = "()=>{const ov=document.getElementById('overlay-info'),box=ov.querySelector('.info-box'),btn=document.getElementById('btn-info-close');const wrp=document.getElementById('v918-scroll')||box;const br0=box.getBoundingClientRect();const b0=btn.getBoundingClientRect();const visNS=(b0.bottom<=br0.bottom+1&&b0.top>=br0.top-1);wrp.scrollTop=wrp.scrollHeight;const clipped=[];ov.querySelectorAll('*').forEach(function(e){if(e.children.length||!(e.textContent||'').trim())return;const r=e.getBoundingClientRect();if(r.height>0&&r.height<e.scrollHeight-1)clipped.push((e.textContent||'').trim().slice(0,10));});return {visNS:visNS,clippedN:clipped.length,clipped:clipped.slice(0,6),scrollFit:(wrp.scrollHeight<=wrp.clientHeight+1),sh:wrp.scrollHeight,ch:wrp.clientHeight};}"
            st = pg.evaluate(js)
            pg.close(); br.close()
            return st
    finally:
        srv.terminate()
res = None
for attempt in range(3):
    try:
        res = probe(); break
    except Exception as e:
        print('RETRY', attempt, str(e)[:60]); time.sleep(1.5)
res_ov = None
try:
    res_ov = probe_overflow()
except Exception as e:
    print('OV_RETRY', str(e)[:60])
res_fs = None
try:
    res_fs = probe_fontstress()
except Exception as e:
    print('FS_RETRY', str(e)[:60])

ok = False
if res and not res.get('err'):
# 전체화면 h 허용오차 24px: 헤드리스에서 대기 후 계산 dvh/zoom 드리프트(진단: 동일 설정 780/472/758 요동) —
# 실기기 전체화면은 사용자 캡처(v908)로 정상 확인. 실기기 회귀 대비는 캡처 판독이 담당.
    ok = (res.get('guardActive')
          and res.get('hw2N') == EXPECT['hw2N'] and res.get('hw2MaxDev', 99) <= 2
          and res.get('clippedN') == 0
          and res.get('btnLabel') == EXPECT['btnLabel']
          and not res.get('btnBgHasBossArt') and res.get('btnBgHasPlaque') and (res.get('btnH') or 0) >= 45
          and res.get('ovalHidden') and res.get('pseudoScan')==0 and not res.get('ovalCandidates') and not res.get('raNoteVisible') and res.get('maxGap', 999) <= 140
          and res_ov is not None and res_ov['lastRowBottom'] <= res_ov['boxBottom'] - 1 and res_ov['hw2Bottom'] <= res_ov['boxBottom'] - 1 and res_ov['btnReachable'] and res_ov['btnVisNS'] and res_ov['clippedN']==0 and res_fs is not None and res_fs['visNS'] and res_fs['clippedN']==0 and res_fs['scrollFit']
          and res.get('h', 0) >= res.get('vh', 0) - 24 and res.get('w', 0) >= res.get('vw', 0) - 18
          and not res.get('errs'))
print('MEASURED:', json.dumps(res, ensure_ascii=False) if res else 'FAIL3x')
print('FONTSTRESS_PROBE:', json.dumps(res_fs, ensure_ascii=False) if res_fs else 'FAIL')
print('OVERFLOW_PROBE:', json.dumps(res_ov, ensure_ascii=False) if res_ov else 'FAIL')
print('LAYOUT_CHECK:' + ('PASS' if ok else 'FAIL'))
json.dump(res or {}, open(RES, 'w'), ensure_ascii=False)
sys.exit(0 if ok else 1)
