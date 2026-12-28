#!/usr/bin/env python3
"""v868 — 날씨 강화 게이트
① WDMG 표 값(폭우 화염 0.50·번개 1.50, 한파 냉기 1.40·화염 0.75, 맑음 화염 1.10)
② 실제 피해 경로: dealDamage 래퍼가 폭우 화염을 0.50(하한, 내림)로, 번개를 1.50으로 적용
③ 안개 사거리(v884): 원거리(range>1.6) 아군·적 유닛 ×0.50, 근거리 불변, 타워 ×0.50(3.50/3.75)
④ 날씨 전환 시 원거리·타워 사거리·피해 배율 즉시 원복
⑤ 전장 아트: render 훅 설치 + 날씨 4종 캔버스 평균색 차이(실제 픽셀 샘플)
"""
import asyncio, os, socket, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARENA = os.path.join(ROOT, 'royal-arena')
OUT = os.path.join(ROOT, 'shots')
BASE = os.environ.get('CARD_BASE') or 'http://127.0.0.1:4183/index.html'
PORT = 4252

def serve():
    s = socket.socket(); s.bind(('127.0.0.1', PORT)); s.close()
    p = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--directory', ARENA],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(40):
        try:
            c = socket.create_connection(('127.0.0.1', PORT), 0.3); c.close(); return p
        except OSError:
            time.sleep(0.25)
    return p

def url():
    # v869: 자체 서버를 띄우지 않는다(재실행 시 EADDRINUSE). 게이트 러너가 4183 서버를 띄워 두고 CARD_BASE 를 준다.
    return BASE

TBL = """()=>{
  const out={};
  for(const w of ['clear','rain','cold','fog']){
    window.__raWeatherSet(w,false);
    out[w]={fire:window.__raWeatherDmg('fire'),ice:window.__raWeatherDmg('ice'),thunder:window.__raWeatherDmg('thunder'),
            poison:window.__raWeatherDmg('poison'),earth:window.__raWeatherDmg('earth'),holy:window.__raWeatherDmg('holy'),
            shadow:window.__raWeatherDmg('shadow'),time:window.__raWeatherDmg('time'),physical:window.__raWeatherDmg('physical')};
  }
  out.apply={fire150_rain:(window.__raWeatherSet('rain',false),window.__raWeatherApplyDmg(150,'fire'))};
  out.apply.thunder110_rain=(window.__raWeatherSet('rain',false),window.__raWeatherApplyDmg(110,'thunder'));
  out.apply.ice100_cold=(window.__raWeatherSet('cold',false),window.__raWeatherApplyDmg(100,'ice'));
  out.patched=window.__raWeatherPatched&&window.__raWeatherPatched();
  out.ver=(document.getElementById('verchip')||{}).textContent||'';
  return out;
}"""

DMG = """()=>{
  const rs={};
  const tw=(towers||[]).find(t=>t.team==='red'&&!t.dead&&t.kind==='princess')||(towers||[]).find(t=>t.team==='red'&&!t.dead);
  if(!tw) return {err:'no red tower'};
  function hit(w,dmg,spell,elem){
    window.__raWeatherSet(w,false);
    const a=tw.hp; tw.shield=0;
    if(elem){ window.dealDamage(tw,dmg,'blue',!!spell,{elem:elem}); }
    else { window.dealDamage(tw,dmg,'blue',!!spell); }
    return Math.round(a-tw.hp);
  }
  rs.fire150_rain = hit('rain',150,true,'fire');
  rs.fire150_clear= hit('clear',150,true,'fire');
  rs.thunder110_rain=hit('rain',110,true,'thunder');
  rs.ice100_cold   = hit('cold',100,true,'ice');
  rs.phys100_rain  = hit('rain',100,true,'physical');
  // 주문 브리지: __raSpellKey 로 원소 판정
  window.__raWeatherSet('rain',false); window.__raSpellKey='fire';
  const a2=tw.hp; tw.shield=0; window.dealDamage(tw,100,'blue',true);
  window.__raSpellKey=null; rs.spellkey_fire_rain=Math.round(a2-tw.hp);
  // 유닛 source 로 원소 판정(마법사=화염)
  const wz={key:'wizard',team:'blue',c:{elem:null}};
  window.__raWeatherSet('rain',false);
  const a3=tw.hp; tw.shield=0; window.dealDamage(tw,100,'blue',false,wz);
  rs.source_wizard_rain=Math.round(a3-tw.hp);
  rs.last=window.__raWxStat&&window.__raWxStat.last;
  return rs;
}"""

RANGE = """()=>{
  const D=document;
  function setW(w){ window.__raWeatherSet(w,false); }
  function mk(key,team,x,y){
    try{ P.elixir=10; spawnCard(key,team,x,y); }catch(e){}
  }
  // 테스트 유닛: 원거리 아군 4종 + 적 2종 + 근거리 1종
  setW('fog');
  mk('sniper','blue',5,24); mk('musketeer','blue',7,24); mk('wizard','blue',9,24); mk('archers','blue',11,24);
  mk('sniper','red',5,8); mk('catapult','red',7,8);
  mk('knight','blue',13,24);
  const out={fog:{}};
  function snap(){
    const r={};
    const pick=[['sniper','blue',24],['musketeer','blue',24],['wizard','blue',24],['archers','blue',24],['sniper','red',8],['catapult','red',8],['knight','blue',24]];
    for(const [k,team,y] of pick){
      const u=(units||[]).filter(q=>!q.dead&&q.key===k&&q.team===team).sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y))[0];
      if(u) r[k+'_'+team]=+(u.c.range).toFixed(3);
    }
    const t=(towers||[]).filter(q=>!q.dead);
    r.tower_king = t.filter(q=>q.kind==='king').map(q=>+q.range.toFixed(3));
    r.tower_princess = t.filter(q=>q.kind==='princess').map(q=>+q.range.toFixed(3));
    return r;
  }
  return {snap:snap, prep:true};
}"""

SNAP = "(snap)=>{ return ("+RANGE+")().snap; }"

PX = """()=>{
  const c=document.getElementById('arena'); if(!c) return null;
  const x=c.getContext('2d'); const W=c.width, H=c.height;
  const d=x.getImageData(0,0,W,H).data;
  let r=0,g=0,b=0,n=0;
  for(let y=0;y<H;y+=17) for(let xx=0;xx<W;xx+=13){ const i=(y*W+xx)*4; r+=d[i]; g+=d[i+1]; b+=d[i+2]; n++; }
  return {r:r/n,g:g/n,b:b/n,n:n,w:W,h:H};
}"""

async def run(pw, bad, info):
    br = await pw.chromium.launch(args=['--no-sandbox'])
    try:
        c = await br.new_context(viewport={'width':390,'height':844}, service_workers='block',
                                 has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = await c.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:140]))
        await pg.goto(url(), wait_until='load')
        await pg.wait_for_timeout(4200)

        t = await pg.evaluate(TBL)
        info['tbl']=t
        FULL = {
          'clear':{'fire':1.15,'ice':0.85,'thunder':1.00,'poison':0.90,'earth':1.05,'holy':1.15,'shadow':0.85,'time':0.95,'physical':1.05},
          'rain' :{'fire':0.50,'ice':1.00,'thunder':1.50,'poison':0.70,'earth':0.80,'holy':1.00,'shadow':1.15,'time':1.10,'physical':0.85},
          'cold' :{'fire':0.70,'ice':1.40,'thunder':0.95,'poison':0.75,'earth':0.90,'holy':1.00,'shadow':1.05,'time':0.85,'physical':0.95},
          'fog'  :{'fire':0.95,'ice':1.00,'thunder':0.90,'poison':1.25,'earth':0.95,'holy':0.80,'shadow':1.30,'time':1.20,'physical':0.80},
        }
        E = {w+'.'+e: FULL[w][e] for w in FULL for e in FULL[w]}
        for k,v in E.items():
            w,e = k.split('.')
            got = t[w][e]
            if abs(got-v) > 1e-9:
                bad.append(f"WDMG {k}={got} (기대 {v})")
        # v870: 날씨가 바뀌면 원소별 피해가 30% 이상 달라져야 한다 (원소별 max/min >= 1.30, 날씨별 내부 스프레드 >= 1.30)
        for e_ in FULL['clear']:
            vv = [FULL[w][e_] for w in FULL]
            if max(vv)/min(vv) < 1.30 - 1e-9:
                bad.append(f'원소 {e_} 날씨 간 차이 {max(vv)/min(vv):.2f} < 1.30 ({vv})')
        for w_ in FULL:
            vv = list(FULL[w_].values())
            if max(vv)/min(vv) < 1.30 - 1e-9:
                bad.append(f'날씨 {w_} 원소 간 스프레드 {max(vv)/min(vv):.2f} < 1.30')
        if t['apply']['fire150_rain'] != 75:
            bad.append(f"폭우 화염 150 → {t['apply']['fire150_rain']} (기대 75)")
        if t['apply']['thunder110_rain'] != 165:
            bad.append(f"폭우 번개 110 → {t['apply']['thunder110_rain']} (기대 165)")
        if t['apply']['ice100_cold'] != 140:
            bad.append(f"한파 냉기 100 → {t['apply']['ice100_cold']} (기대 140)")
        if not t.get('patched'):
            bad.append('dealDamage 래퍼 미설치')
        bld = await pg.evaluate("()=>fetch('version.json?t='+Date.now()).then(r=>r.json()).then(j=>j.build).catch(()=>null)")
        info['build']=bld
        if not bld or (t.get('ver') or '') != 'v'+str(bld).lstrip('v'):
            bad.append(f"verchip={t.get('ver')} version.json={bld}")

        # 전투 시작
        st = await pg.evaluate("()=>{ try{ if(typeof startMatch==='function'){ startMatch('classic'); return 'startMatch'; } }catch(e){} const b=document.getElementById('btn-start'); if(b){ b.click(); return 'click'; } return 'none'; }")
        info['start']=st
        await pg.wait_for_timeout(2600)
        sc = await pg.evaluate("()=>{ try{ return (typeof S!=='undefined'&&S)?S.scene:null; }catch(e){ return null; } }")
        info['scene']=sc
        if sc != 'battle':
            bad.append(f'전투 진입 실패 (scene={sc}, start={st})')
            return

        d = await pg.evaluate(DMG)
        info['dmg']=d
        if d.get('err'):
            bad.append('DMG: '+d['err'])
        else:
            if d['fire150_rain'] != 75: bad.append(f"실측 폭우 화염 150 → {d['fire150_rain']} (기대 75)")
            if d['fire150_clear'] != 173: bad.append(f"실측 맑음 화염 150 → {d['fire150_clear']} (기대 173)")
            if d['thunder110_rain'] != 165: bad.append(f"실측 폭우 번개 110 → {d['thunder110_rain']} (기대 165)")
            if d['ice100_cold'] != 140: bad.append(f"실측 한파 냉기 100 → {d['ice100_cold']} (기대 140)")
            if d['phys100_rain'] != 85: bad.append(f"실측 폭우 물리 100 → {d['phys100_rain']} (기대 85)")
            if d['spellkey_fire_rain'] != 50: bad.append(f"주문브리지 폭우 화염 100 → {d['spellkey_fire_rain']} (기대 50)")
            if d['source_wizard_rain'] != 50: bad.append(f"유닛source 마법사 폭우 100 → {d['source_wizard_rain']} (기대 50)")
        # 타워 공격도 동일 배율 (v869) — 타워 원소 = 맵 원소
        tw = await pg.evaluate("""()=>{ const t=(towers||[]).find(q=>q.team==='blue'&&!q.dead&&q.kind==='princess'); const tw=(towers||[]).find(q=>q.team==='red'&&!q.dead&&q.kind==='princess');
          if(!t||!tw) return {err:'no tower'};
          const el=(window.__raTowerElem?window.__raTowerElem(t):null); if(!el) return {err:'no __raTowerElem'};
          const out={elem:el, map:(window.__mapTheme&&window.__mapTheme.key&&window.__mapTheme.key())||null, res:{}};
          for(const w of ['clear','rain','cold','fog']){
            window.__raWeatherSet(w,false);
            const mul=window.__raWeatherTable[w][el];
            const expect=Math.max(1, mul<1?Math.floor(100*mul):Math.round(100*mul));
            const a=tw.hp; tw.shield=0; window.dealDamage(tw,100,'blue',false,t);
            out.res[w]={mul:mul, expect:expect, got:Math.round(a-tw.hp)};
          }
          return out; }""")
        info['tower']=tw
        if tw.get('err'):
            bad.append('TOWER: '+tw['err'])
        else:
            for w_, v_ in tw['res'].items():
                if v_['got'] != v_['expect']:
                    bad.append(f"타워 공격 {w_} elem={tw['elem']} 100 → {v_['got']} (기대 {v_['expect']}, mul {v_['mul']})")
            if all(abs(v_['mul']-1) < 1e-9 for v_ in tw['res'].values()):
                bad.append(f"타워 원소 {tw['elem']} — 날씨 배율이 전부 1")

        # v870: 유닛 → 타워 공격 실측 (근접 물리·원거리 화염) — 날씨 배율이 그대로 적용돼야 한다
        ut = await pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms));
          const tw=(towers||[]).find(q=>q.team==='red'&&!q.dead&&q.kind==='princess')||(towers||[]).find(q=>q.team==='red'&&!q.dead);
          if(!tw) return {err:'no red tower'};
          const kn={key:'knight',team:'blue',c:{range:0.9,dmg:100,hs:1.1,elem:null},x:tw.x,y:tw.y+0.8,r:0.45,hp:1200,maxHp:1200,dead:false};
          const wiz={key:'wizard',team:'blue',c:{range:5.0,dmg:100,hs:1.0,elem:null},x:tw.x,y:tw.y+3,r:0.4,hp:420,maxHp:420,dead:false};
          units.push(kn); units.push(wiz);
          /* v870: 측정 격리 — 전투 루프를 멈춰(사망 타이머만 유지) AI 유닛의 동시 타격·이동을 차단. 투사체는 계속 날아와 명중한다 */
          const __ov=S.over, __et=S.endTimer; S.over=true; S.endTimer=9999;
          const out={melee:{}, ranged:{}, elemWiz:(window.__raWeatherElemOf?window.__raWeatherElemOf(wiz):null), elemKn:(window.__raWeatherElemOf?window.__raWeatherElemOf(kn):null)};
          for(const w of ['clear','rain','cold','fog']){
            window.__raWeatherSet(w,false);
            if(tw.hp<tw.maxHp*0.3) tw.hp=tw.maxHp;
            tw.shield=0; tw.burnT=0; tw.slowT=0; tw.stun=0; tw.frozenT=0; tw.rotT=0;
            const h0=tw.hp; try{ hitTarget(kn,tw,100); }catch(e){ out.melee[w]='err'; }
            out.melee[w]=Math.round(h0-tw.hp);
            if(tw.hp<tw.maxHp*0.3) tw.hp=tw.maxHp;
            tw.shield=0; tw.burnT=0; tw.slowT=0; tw.stun=0; tw.frozenT=0; tw.rotT=0;
            const h1=tw.hp; try{ hitTarget(wiz,tw,100); }catch(e){ out.ranged[w]='err'; }
            const t0=performance.now(); while(Math.abs(h1-tw.hp)<0.001 && performance.now()-t0<2500){ await W(25); }
            out.ranged[w]=Math.round(h1-tw.hp);
          }
          S.over=__ov; S.endTimer=__et; try{ units.splice(units.indexOf(kn),1); units.splice(units.indexOf(wiz),1); }catch(e){}
          return out; }""")
        info['unit_tower']=ut
        if ut.get('err'): bad.append('UNIT_TOWER: '+ut['err'])
        else:
            for w_,v_ in {'clear':105,'rain':85,'cold':95,'fog':80}.items():
                if ut['melee'].get(w_) != v_: bad.append(f"기사(물리)→타워 {w_} {ut['melee'].get(w_)} (기대 {v_})")
            for w_,v_ in {'clear':115,'rain':50,'cold':70,'fog':95}.items():
                if ut['ranged'].get(w_) != v_: bad.append(f"마법사(화염)→타워 {w_} {ut['ranged'].get(w_)} (기대 {v_})")

        # v871: 날씨별 이동속도 — 지상/중형/비행 3분류 + 냉기 원소의 한파 면제 (배율 API + moveUnit 실이동 비율)
        mv = await pg.evaluate("""()=>{ const mk=(key,flying)=>({key:key,team:'blue',c:{spd:1.2,flying:!!flying},x:9,y:24,dead:false,target:{x:6,y:5}});
          const out={api:{}, ratio:{}};
          for(const [name,o] of [['knight',mk('knight')],['giant',mk('giant')],['minions',mk('minions',true)],['golem',mk('golem')]]){
            out.api[name]={}; const d={};
            for(const w of ['clear','rain','cold','fog']){
              window.__raWeatherSet(w,false);
              out.api[name][w]=+(window.__raWeatherMove(o)).toFixed(3);
              o.x=9; o.y=24; o._stk=0; o._lx=undefined; const x0=o.x, y0=o.y;
              moveUnit(o,1);
              d[w]=Math.hypot(o.x-x0,o.y-y0);
            }
            out.ratio[name]={};
            for(const w of ['rain','cold','fog']) out.ratio[name][w]=+(d[w]/d.clear).toFixed(3);
          }
          return out; }""")
        info['move']=mv
        exp_api={'knight':{'clear':1.0,'rain':0.87,'cold':0.84,'fog':0.92},
                 'giant':{'clear':1.0,'rain':0.80,'cold':0.78,'fog':0.88},
                 'minions':{'clear':1.0,'rain':0.93,'cold':0.90,'fog':0.86},
                 'golem':{'clear':1.0,'rain':0.80,'cold':1.0,'fog':0.88}}
        for name,row in exp_api.items():
            for w_,v_ in row.items():
                got=mv['api'][name].get(w_)
                if got is None or abs(got-v_) > 0.011: bad.append(f"이동배율 {name} {w_} {got} (기대 {v_})")
            for w_ in ('rain','cold','fog'):
                r=mv['ratio'][name].get(w_); e=exp_api[name][w_]
                if r is None or abs(r-e) > 0.02: bad.append(f"실이동 비율 {name} {w_}/clear {r} (기대 {e})")

        async def wait_rng(want_s, want_k, tries=14):
            v = None
            for _ in range(tries):
                await pg.wait_for_timeout(250)
                v = await pg.evaluate("()=>{ const u=(units||[]).filter(q=>!q.dead&&q.key==='sniper'&&q.team==='blue')[0]; const k=(towers||[]).filter(q=>!q.dead&&q.kind==='king').map(q=>+q.range.toFixed(3)); return {s:u?+u.c.range.toFixed(2):null, k:k}; }")
                if v['s'] is not None and v['k'] and abs(v['s']-want_s) < 0.02 and all(abs(x-want_k) < 0.02 for x in v['k']):
                    return v
            return v

        # 사거리 — 안개
        await pg.evaluate("()=>{ window.__raWeatherSet('fog',false); P.elixir=10; }")
        await pg.evaluate("()=>{ P.elixir=10; spawnCard('sniper','blue',5,24); spawnCard('musketeer','blue',7,24); spawnCard('wizard','blue',9,24); spawnCard('archers','blue',11,24); spawnCard('sniper','red',5,8); spawnCard('catapult','red',7,8); spawnCard('knight','blue',13,24); }")
        await pg.wait_for_timeout(600)
        await pg.evaluate("()=>{ window.__raWeatherSet('fog',false); }")
        await wait_rng(4.25, 3.50)
        gf = await pg.evaluate("()=>{ const r={}; const pick=[['sniper','blue'],['musketeer','blue'],['wizard','blue'],['archers','blue'],['sniper','red'],['catapult','red'],['knight','blue']]; for(const [k,team] of pick){ const u=(units||[]).filter(q=>!q.dead&&q.key===k&&q.team===team)[0]; if(u){ r[k+'_'+team]=+u.c.range.toFixed(3); r[k+'_base']=+(u.__wBase!==undefined?u.__wBase:u.c.range).toFixed(3); } } const t=(towers||[]).filter(q=>!q.dead); r.king=t.filter(q=>q.kind==='king').map(q=>+q.range.toFixed(3)); r.princess=t.filter(q=>q.kind==='princess').map(q=>+q.range.toFixed(3)); return r; }")
        info['fog']=gf
        for k in ['sniper_blue','musketeer_blue','wizard_blue','archers_blue','sniper_red','catapult_red']:
            if k not in gf:
                bad.append(f'안개 유닛 누락 {k}')
            else:
                base=gf.get(k.rsplit('_',1)[0]+'_base')   # v887fix: 스냅샷 키는 '카드키_base'
                exp=None if base is None else round(base*0.5,3)   # v884: 안개 원거리 ×0.50
                if exp is None or abs(gf[k]-exp) > 0.011:
                    bad.append(f'안개 {k} range={gf[k]} (기대 base×0.50={exp})')
        if gf.get('knight_blue') is not None and abs(gf['knight_blue']-0.9) > 0.011:
            bad.append(f"안개 근거리 knight range={gf['knight_blue']} (기대 0.9 유지)")
        for kr in (gf.get('king') or []):
            if abs(kr-3.50) > 0.011: bad.append(f'안개 king range={kr} (기대 3.50)')
        for pr in (gf.get('princess') or []):
            if abs(pr-3.75) > 0.011: bad.append(f'안개 princess range={pr} (기대 3.75)')
        if len(gf.get('king') or []) < 2 or len(gf.get('princess') or []) < 2:
            bad.append(f"타워 수 부족 king={gf.get('king')} princess={gf.get('princess')}")

        # 폭우 전환 → 원복 확인(-0.15, 타워 원복)
        await pg.evaluate("()=>{ window.__raWeatherSet('rain',false); }")
        await wait_rng(8.35, 7.0)
        gr = await pg.evaluate("()=>{ const r={}; const u=(units||[]).filter(q=>!q.dead&&q.key==='sniper'&&q.team==='blue')[0]; if(u) r.sniper=+u.c.range.toFixed(3); const t=(towers||[]).filter(q=>!q.dead); r.king=t.filter(q=>q.kind==='king').map(q=>+q.range.toFixed(3)); r.princess=t.filter(q=>q.kind==='princess').map(q=>+q.range.toFixed(3)); return r; }")
        info['rain']=gr
        if gr.get('sniper') is not None and abs(gr['sniper']-8.35) > 0.011: bad.append(f'폭우 sniper range={gr["sniper"]} (기대 8.35)')
        for kr in (gr.get('king') or []):
            if abs(kr-7.0) > 0.011: bad.append(f'폭우 king range={kr} (기대 7.0 원복)')
        # 맑음 전환 → 완전 원복
        await pg.evaluate("()=>{ window.__raWeatherSet('clear',false); }")
        await wait_rng(8.5, 7.0)
        gc = await pg.evaluate("()=>{ const r={}; const u=(units||[]).filter(q=>!q.dead&&q.key==='sniper'&&q.team==='blue')[0]; if(u) r.sniper=+u.c.range.toFixed(3); const u2=(units||[]).filter(q=>!q.dead&&q.key==='musketeer'&&q.team==='blue')[0]; if(u2) r.musketeer=+u2.c.range.toFixed(3); const t=(towers||[]).filter(q=>!q.dead); r.king=t.filter(q=>q.kind==='king').map(q=>+q.range.toFixed(3)); r.princess=t.filter(q=>q.kind==='princess').map(q=>+q.range.toFixed(3)); return r; }")
        info['clear']=gc
        if gc.get('sniper') is not None and abs(gc['sniper']-8.5) > 0.011: bad.append(f'맑음 sniper range={gc["sniper"]} (기대 8.5)')
        if gc.get('musketeer') is not None and abs(gc['musketeer']-6.5) > 0.011: bad.append(f'맑음 musketeer range={gc["musketeer"]} (기대 6.5)')
        for kr in (gc.get('king') or []):
            if abs(kr-7.0) > 0.011: bad.append(f'맑음 king range={kr} (기대 7.0)')

        # 아트 훅 + 캔버스 평균색 4종 차이
        hook = await pg.evaluate("()=>({wx:!!window.__RA_WX868, hk:!!(window.render&&window.render.__wx868), err:window.__wxErr||0})")
        info['hook']=hook
        if not (hook['wx'] and hook['hk']): bad.append(f"render 훅 미설치 {hook}")
        cols={}
        for w in ['clear','rain','cold','fog']:
            await pg.evaluate("(w)=>{ window.__raWeatherSet(w,false); }", w)
            await pg.wait_for_timeout(1500)
            px = await pg.evaluate(PX)
            cols[w]=px
            await pg.screenshot(path=os.path.join(OUT, f'v868_test_{w}.png'))
        info['px']={k:{kk:round(vv,1) for kk,vv in v.items()} for k,v in cols.items()}
        def dist(a,b): return abs(a['r']-b['r'])+abs(a['g']-b['g'])+abs(a['b']-b['b'])
        ws=list(cols.keys())
        for i in range(len(ws)):
            for j in range(i+1,len(ws)):
                dd=dist(cols[ws[i]],cols[ws[j]])
                if dd < 6.0: bad.append(f'아트 차이 미미 {ws[i]}~{ws[j]} ΔRGB={dd:.1f}')
        stat = await pg.evaluate("()=>window.__raWeatherFxStat?window.__raWeatherFxStat():null")
        info['fx']=stat
        if stat and stat['msEma'] > 1.5:
            bad.append(f"아트 레이어 비용 EMA {stat['msEma']}ms > 1.5ms")
        if errs: bad.append('콘솔 에러: ' + '; '.join(errs[:3]))
    finally:
        await br.close()

async def main():
    srv = None
    from playwright.async_api import async_playwright
    bad=[]; info={}
    try:
        async with async_playwright() as pw:
            await run(pw, bad, info)
    finally:
        pass
    print('INFO', {k:v for k,v in info.items() if k in ('start','scene','hook','fx')})
    for k in ('tbl','dmg','tower','unit_tower','move','fog','rain','clear','px'):
        if k in info: print(' ', k, info[k])
    if bad:
        print('WEATHER_MULT:FAIL')
        for b in bad: print('  -', b)
        sys.exit(1)
    print('WEATHER_MULT:ALL_OK')

def test_weather_mult():
    asyncio.run(main())

if __name__ == '__main__':
    asyncio.run(main())
