/* =====================================================================
   v795: 지휘관 프로필 — 아트 그래픽 개편 + 프로필 전환 연동 수복
   ─ 문제(사용자 보고) — 프로필을 바꿔도 ① 지도 해금(ra_map_clear_d*)과
     ② 보유 카드 활성화가 따라오지 않았다.
     원인 — 진행 키 분리는 g36(profApply)·g21(mp)에 있는데,
       · g21이 g2의 profApply를 감싼 뒤 g36이 profApply를 통째로 재정의 → g21의 mp 복원·지도 재그리기가 사라짐
       · g36의 KEYS에 지도 사다리 키(ra_map_clear_d0/d1/d2)·카드 획득(ra_cards_v1)이 없음
       · 전환 후 지도·도감·덱 편집기를 다시 그리는 호출이 없음
   ─ 조치 — 이 모듈이 마지막에 로드되어 ① 진행 키 집합 XK를 버킷(x)에 저장·복원
     ② 전환 후 UI 재그리기 + 확정 반영(리로드) ③ 프로필 화면을 아트 패널로 재구성한다.
   ===================================================================== */
(function(){
  'use strict';
  if(window.__RA_PROFILE_ART) return; window.__RA_PROFILE_ART = 1;

  /* 프로필마다 분리되어야 하는 '나머지' 진행 키 — g36/g21이 다루지 않는 것들 */
  var XK = ['ra_map_clear_d0','ra_map_clear_d1','ra_map_clear_d2','ra_map_clear_v1','ra_map_seen_v1','ra_map_v1',
            'ra_cards_v1','ra_collection_v1','ra_cardxp_v1','ra_deck_slot1','ra_deck_slot2','ra_deck_active',
            'ra_relic_v1','ra_relic_view','ra_relic_inrun_v1','ra_diff_v1','ra_diff_clear_v1','ra_sp_cleared_v1',
            'ra_slot_stats_v1','ra_slot_used_v1','ra_hist30_v1','ra_stats_diff_v1','ra_skills_applied_v1',
            'ra_losses_v1','ra_streak_v1','ra_streak_best_v1','ra_daily_v1','ra_daily_v2',
            'ra_xp_gain_v1','ra_lvup_v1','ra_sp_gain_v1'];

  function grabX(){ var o={}; for(var i=0;i<XK.length;i++){ try{ var v=localStorage.getItem(XK[i]); if(v!==null) o[XK[i]]=v; }catch(e){} } return o; }
  function putX(o){ o=o||{}; for(var i=0;i<XK.length;i++){ var k=XK[i]; try{ if(Object.prototype.hasOwnProperty.call(o,k)) localStorage.setItem(k,o[k]); else localStorage.removeItem(k); }catch(e){} } }
  function pkey(n){ return 'ra_prof_'+encodeURIComponent(n); }
  function bucket(n){ try{ return JSON.parse(localStorage.getItem(pkey(n))||'null'); }catch(e){ return null; } }
  function db(){ try{ return JSON.parse(localStorage.getItem('ra_profiles_v1')||'null')||{list:['지휘관'],active:'지휘관'}; }catch(e){ return {list:['지휘관'],active:'지휘관'}; } }
  function actName(){ try{ if(typeof profActive==='function') return profActive(); }catch(e){} return db().active; }

  /* ── 1) 스냅샷/적용에 XK 포함 (마지막 로드 → g36/g21 위를 덮는다) ── */
  var _snap = window.profSnapshot;
  window.profSnapshot = function(){
    var s={}; try{ s = _snap ? (_snap()||{}) : {}; }catch(e){ s={}; }
    s.x = grabX();
    return s;
  };
  var _apply = window.profApply;
  window.profApply = function(n){
    try{ if(_apply) _apply(n); }catch(e){}
    var b = bucket(n);
    var src = (b && b.x && typeof b.x==='object') ? b.x : ((b && b.k && typeof b.k==='object') ? b.k : {});   /* v795c: x 우선, 구버전 k 폴백 */
    putX(src);                          /* 버킷에 없으면 빈 값 = 새 진행 */
    repaint();
    putX(src);                          /* v795b: 재그리기(__raSanitizeDecks 등)가 되돌린 값을 최종 고정 */
  };
  var _new = window.profNew;
  window.profNew = function(n){
    var ok=false; try{ ok = _new ? _new(n) : false; }catch(e){ ok=false; }
    if(ok){
      putX({});
      var nm=String(n||'').trim().slice(0,12), b=bucket(nm)||{};
      b.x = {}; try{ localStorage.setItem(pkey(nm), JSON.stringify(b)); }catch(e){}
      repaint();
    }
    return ok;
  };
  var _del = window.profDelete;
  window.profDelete = function(n){
    var ok=false; try{ ok = _del ? _del(n) : false; }catch(e){}
    return ok;
  };

  /* ── 2) 기존 프로필 버킷 마이그레이션 — 활성 프로필의 현재 진행을 x로 승격 ── */
  function migrate(){
    try{
      var a=actName(), b=bucket(a);
      if(!b) return;
      if(!b.x || typeof b.x!=='object'){ b.x=grabX(); localStorage.setItem(pkey(a), JSON.stringify(b)); }
    }catch(e){}
  }

  /* ── 3) 전환 후 재그리기 ── */
  function repaint(){
    ['syncTrophyChip','syncGradeVisual','applyRelics','__raSanitizeDecks','__deckPick'].forEach(function(f){
      try{ if(typeof window[f]==='function') window[f](); }catch(e){}
    });
    try{ document.dispatchEvent(new CustomEvent('ra:profile-changed')); }catch(e){}
  }

  /* ── 4) 프로필 통계: 활성은 라이브 값, 나머지는 버킷 값 ── */
  function ownedCount(raw){
    try{ var c=JSON.parse(raw||'null'); return (c&&c.owned&&c.owned.length)?c.owned.length:0; }catch(e){ return 0; }
  }
  function clearsOf(x){
    var n=0, ks=['ra_map_clear_d0','ra_map_clear_d1','ra_map_clear_d2','ra_map_clear_v1'];
    for(var i=0;i<ks.length;i++){
      var v=(x&&x[ks[i]])||null;
      if(v && v!=='0' && v!=='[]' && v!=='{"m":[]}' && v!=='{}') n++;
    }
    return n;
  }
  function statsOf(n, live){
    var b = live ? {} : (bucket(n)||{});
    var tro=0, wins=0, sp=0, x={};
    if(live){
      try{ tro=parseInt(localStorage.getItem('ra_trophies_v1')||'0',10)||0;
           wins=parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0;
           var spj=JSON.parse(localStorage.getItem('ra_sp_v1')||'{"sp":0}'); sp=(spj&&spj.sp)||0; }catch(e){}
      x=grabX(); x.ra_collection_v1 = localStorage.getItem('ra_collection_v1')||x.ra_collection_v1;
    }else{
      tro=parseInt(b.tro||0,10)||0; wins=parseInt(b.wins||0,10)||0;
      sp=(b.sp&&b.sp.sp)||0; x=b.x||{};
    }
    var gn='—';
    try{ if(typeof gradeOf==='function'&&typeof GRADES!=='undefined'){ var gi=gradeOf(tro); if(GRADES[gi]) gn=GRADES[gi][0]; } }catch(e){}
    return {tro:tro, wins:wins, sp:sp, grade:gn, clears:clearsOf(x), own:ownedCount(x.ra_collection_v1), hasX:!!(b.x)};
  }

  /* ── 5) 아트 스타일 ── */
  var CSS = ''
  + 'html body #overlay-profile{background:rgba(4,8,18,.86) !important;backdrop-filter:blur(4px) !important;align-items:center !important;padding:10px !important}'
  + 'html body #overlay-profile>.pa-panel{width:100% !important;max-width:392px !important;height:auto !important;max-height:calc(100svh - 20px) !important;overflow-y:auto !important;overscroll-behavior:contain !important;display:flex !important;flex-direction:column !important;gap:7px !important;padding:10px 10px 11px !important;border-radius:18px !important;border:2px solid #c89b3c !important;background:linear-gradient(180deg,rgba(24,40,72,.97),rgba(11,19,34,.98) 58%,rgba(8,13,24,.99)),url("assets/ra_prof_panel.webp") center/cover no-repeat !important;background-blend-mode:normal !important;box-shadow:0 0 0 2px rgba(247,197,49,.25),0 0 26px rgba(247,197,49,.16),0 22px 60px rgba(0,0,0,.7) !important;font-family:Jua,sans-serif !important'
  + 'html body #overlay-profile .pa-head{display:flex !important;align-items:center !important;gap:8px !important;flex:0 0 auto !important}'
  + 'html body #overlay-profile .pa-crest{width:38px !important;height:38px !important;flex:0 0 38px !important;border-radius:10px !important;background:radial-gradient(circle at 50% 35%,rgba(255,224,138,.35),rgba(11,19,34,.9)) !important;border:1px solid rgba(247,197,49,.65) !important;padding:3px !important;box-shadow:0 0 12px rgba(247,197,49,.35),inset 0 0 10px rgba(0,0,0,.5) !important}'
  + 'html body #overlay-profile .pa-htxt{display:flex !important;flex-direction:column !important;min-width:0 !important}'
  + 'html body #overlay-profile .pa-title{font-size:19px !important;line-height:1.15 !important;color:#ffd76a !important;text-shadow:0 0 12px rgba(247,197,49,.45),0 2px 4px rgba(0,0,0,.75) !important;letter-spacing:.4px !important}'
  + 'html body #overlay-profile .pa-sub{font-size:9.5px !important;line-height:1.25 !important;color:#a9bce6 !important;white-space:normal !important;overflow:visible !important;height:auto !important}'
  + 'html body #overlay-profile .pa-hero{position:relative !important;flex:0 0 auto !important;height:88px !important;border-radius:14px !important;overflow:hidden !important;border:1px solid rgba(200,155,60,.6) !important;background:url("assets/ra_prof_panel.webp") center 38%/cover no-repeat,#0b1322 !important;box-shadow:inset 0 0 26px rgba(0,0,0,.75) !important}'
  + 'html body #overlay-profile .pa-hero::after{content:"" !important;position:absolute !important;inset:0 !important;background:linear-gradient(90deg,rgba(6,10,20,.92) 8%,rgba(6,10,20,.55) 52%,rgba(6,10,20,.15) 100%) !important;pointer-events:none !important}'
  + 'html body #overlay-profile .pa-heroIn{position:relative !important;z-index:2 !important;height:100% !important;display:flex !important;flex-direction:column !important;justify-content:center !important;gap:2px !important;padding:8px 12px !important}'
  + 'html body #overlay-profile .pa-hname{font-size:20px !important;line-height:1.1 !important;color:#fff4d2 !important;text-shadow:0 2px 6px rgba(0,0,0,.9) !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important}'
  + 'html body #overlay-profile .pa-hsub{font-size:10.5px !important;color:#ffd76a !important;line-height:1.2 !important}'
  + 'html body #overlay-profile .pa-hstat{display:flex !important;gap:9px !important;font-size:11px !important;color:#dfe8ff !important;margin-top:1px !important;flex-wrap:wrap !important}'
  + 'html body #overlay-profile .pa-hstat b{color:#ffd76a !important}'
  + 'html body #overlay-profile .pa-tiles{display:grid !important;grid-template-columns:repeat(3,minmax(0,1fr)) !important;gap:5px !important;flex:0 0 auto !important}'
  + 'html body #overlay-profile .pa-tile{display:flex !important;flex-direction:column !important;align-items:center !important;justify-content:center !important;gap:0 !important;height:42px !important;border-radius:10px !important;border:1px solid rgba(200,155,60,.42) !important;background:linear-gradient(180deg,rgba(30,48,82,.95),rgba(12,21,38,.95)) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,.10) !important}'
  + 'html body #overlay-profile .pa-tile .k{font-size:8.5px !important;color:#9fb0cc !important;line-height:1.1 !important;letter-spacing:.2px !important}'
  + 'html body #overlay-profile .pa-tile .v{font-size:15px !important;color:#ffe6a6 !important;line-height:1.15 !important;font-weight:700 !important;text-shadow:0 0 8px rgba(247,197,49,.35) !important}'
  + 'html body #overlay-profile .pa-sec{font-size:11.5px !important;color:#dfe8ff !important;flex:0 0 auto !important;display:flex !important;justify-content:space-between !important;align-items:baseline !important;gap:6px !important;margin-top:1px !important}'
  + 'html body #overlay-profile .pa-sec small{font-size:9.5px !important;color:#a9bce6 !important}'
  + 'html body #overlay-profile .pa-list{display:flex !important;flex-direction:column !important;gap:5px !important;flex:0 0 auto !important;max-height:132px !important;overflow-y:auto !important;overscroll-behavior:contain !important}'
  + 'html body #overlay-profile .pa-row{display:flex !important;align-items:center !important;gap:7px !important;padding:6px 8px !important;border-radius:11px !important;border:1px solid rgba(120,140,180,.45) !important;background:linear-gradient(90deg,rgba(22,36,62,.95),rgba(12,21,38,.92)) !important;cursor:pointer !important;min-height:42px !important}'
  + 'html body #overlay-profile .pa-row.sel{border-color:#f7c531 !important;box-shadow:0 0 12px rgba(247,197,49,.4),inset 0 0 16px rgba(247,197,49,.12) !important;background:linear-gradient(90deg,rgba(52,42,16,.95),rgba(20,29,48,.95)) !important}'
  + 'html body #overlay-profile .pa-av{width:26px !important;height:26px !important;flex:0 0 26px !important;border-radius:8px !important;background:radial-gradient(circle at 50% 32%,rgba(255,224,138,.4),rgba(10,18,34,.95)) !important;border:1px solid rgba(247,197,49,.55) !important;display:flex !important;align-items:center !important;justify-content:center !important;font-size:13px !important}'
  + 'html body #overlay-profile .pa-rinfo{flex:1 1 auto !important;min-width:0 !important;display:flex !important;flex-direction:column !important;gap:1px !important}'
  + 'html body #overlay-profile .pa-rname{font-size:12.5px !important;color:#fff4d2 !important;line-height:1.15 !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important}'
  + 'html body #overlay-profile .pa-rmeta{font-size:9px !important;color:#a9bce6 !important;line-height:1.2 !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important}'
  + 'html body #overlay-profile .pa-tag{flex:0 0 auto !important;font-size:9px !important;padding:2px 6px !important;border-radius:8px !important;border:1px solid rgba(247,197,49,.7) !important;color:#2b1c05 !important;background:linear-gradient(180deg,#ffe27a,#f0b429) !important;font-weight:800 !important;min-height:0 !important;height:auto !important;white-space:nowrap !important}'
  + 'html body #overlay-profile .pa-del{flex:0 0 auto !important;width:24px !important;height:24px !important;min-height:0 !important;padding:0 !important;border-radius:8px !important;font-size:11px !important;border:1px solid rgba(224,92,110,.6) !important;background:rgba(40,14,20,.85) !important;color:#ff9d9d !important}'
  + 'html body #overlay-profile .pa-applyRow{display:grid !important;grid-template-columns:1.35fr 1fr !important;gap:7px !important;flex:0 0 auto !important}'
  + 'html body #overlay-profile #pa-apply{height:42px !important;min-height:42px !important;font-size:15px !important;border-radius:12px !important;border:1.5px solid #8a5d13 !important;background:linear-gradient(180deg,#ffe27a,#f7c531 52%,#c8922a) !important;color:#2b1c05 !important;font-weight:800 !important;box-shadow:inset 0 1px 0 rgba(255,255,255,.65),0 3px 0 #7a5210,0 8px 16px rgba(0,0,0,.45) !important;text-shadow:none !important}'
  + 'html body #overlay-profile #pa-apply[disabled]{filter:grayscale(.4) brightness(.75) !important;box-shadow:none !important}'
  + 'html body #overlay-profile .pa-new{height:42px !important;min-height:42px !important;font-size:12.5px !important;border-radius:12px !important}'
  + 'html body #overlay-profile .pa-row2{display:grid !important;grid-template-columns:1fr auto !important;gap:6px !important;flex:0 0 auto !important}'
  + 'html body #overlay-profile .pa-row2 input{width:100% !important;min-width:0 !important;height:32px !important;background:#0B0E1B !important;border:1px solid #3d4c73 !important;border-radius:9px !important;color:#dfe8ff !important;padding:0 9px !important;font-family:Jua,sans-serif !important;font-size:12px !important}'
  + 'html body #overlay-profile .pa-row2 button{height:32px !important;min-height:32px !important;font-size:11.5px !important;padding:0 10px !important;border-radius:9px !important}'
  + 'html body #overlay-profile .pa-foot{display:grid !important;grid-template-columns:repeat(3,minmax(0,1fr)) !important;gap:6px !important;flex:0 0 auto !important}'
  + 'html body #overlay-profile .pa-foot button{height:32px !important;min-height:32px !important;font-size:11px !important;padding:0 4px !important;border-radius:9px !important}'
  + 'html body #overlay-profile #pa-close{grid-column:1/-1 !important;height:36px !important;min-height:36px !important;font-size:13px !important;border-radius:11px !important}'
  + '@media (max-height:660px){html body #overlay-profile .pa-hero{height:66px !important}html body #overlay-profile .pa-hname{font-size:17px !important}html body #overlay-profile .pa-tile{height:36px !important}html body #overlay-profile .pa-tile .v{font-size:13px !important}html body #overlay-profile .pa-list{max-height:96px !important}}';


  /* ── 5b) 레이아웃 확정: 인라인 !important ─────────────────────────────
     index.html의 `#overlay-profile>div:not(...)>*{height:auto !important}`(2 id)가
     일반 시트 규칙(1 id)을 이기므로, 화면 골격은 인라인 important로 고정한다. */
  function imp(el, o){ if(!el) return; for(var k in o){ try{ el.style.setProperty(k, o[k], 'important'); }catch(e){} } }
  function styleAll(){
    var p = panel(); if(!p) return;
    imp(p, {'max-height':'calc(100svh - 20px)','overflow-y':'auto','display':'flex','flex-direction':'column',
      'gap':'7px','padding':'10px 10px 11px','border':'2px solid #c89b3c','border-radius':'18px','box-sizing':'border-box',
      'background-image':'linear-gradient(180deg,rgba(24,40,72,.97),rgba(11,19,34,.98) 60%,rgba(8,13,24,.99))'});
    imp(p.querySelector('.pa-hero'), {'position':'relative','height':'96px','min-height':'96px','border-radius':'14px',
      'overflow':'hidden','border':'1px solid rgba(200,155,60,.65)','background-color':'#0b1322'});
    imp(p.querySelector('.pa-heroArt'), {'position':'absolute','left':'0','top':'0','width':'100%','height':'100%',
      'object-fit':'cover','object-position':'center 40%','z-index':'0','display':'block','opacity':'.95'});
    imp(p.querySelector('.pa-heroIn'), {'position':'absolute','left':'0','top':'0','right':'0','bottom':'0','z-index':'2',
      'display':'flex','flex-direction':'column','justify-content':'center','gap':'2px','padding':'8px 12px'});
    imp(p.querySelector('.pa-tiles'), {'display':'grid','grid-template-columns':'repeat(3,minmax(0,1fr))','gap':'5px'});
    imp(p.querySelector('#pa-apply'), {'height':'42px','min-height':'42px','border-radius':'12px','border':'1.5px solid #8a5d13',
      'background-image':'linear-gradient(180deg,#ffe27a,#f7c531 52%,#c8922a)','color':'#2b1c05','font-size':'15px','font-weight':'800'});
    imp(p.querySelector('#pa-close'), {'height':'36px','min-height':'36px','border-radius':'11px','font-size':'13px'});
    imp(p.querySelector('#pa-list'), {'display':'flex','flex-direction':'column','gap':'5px','max-height':'136px','overflow-y':'auto'});
    Array.prototype.forEach.call(p.querySelectorAll('.pa-tile'), function(t){
      imp(t, {'display':'flex','flex-direction':'column','align-items':'center','justify-content':'center','height':'44px',
        'min-height':'44px','border-radius':'10px','border':'1px solid rgba(200,155,60,.45)',
        'background-image':'linear-gradient(180deg,#1e3052,#0c1526)'});
      imp(t.querySelector('.v'), {'font-size':'15px','color':'#ffe6a6','line-height':'1.15'});
      imp(t.querySelector('.k'), {'font-size':'8.5px','color':'#9fb0cc','line-height':'1.1'});
    });
    Array.prototype.forEach.call(p.querySelectorAll('.pa-row'), function(r){
      var on = r.className.indexOf('sel')>=0;
      imp(r, {'display':'flex','align-items':'center','gap':'7px','padding':'6px 8px','min-height':'44px','border-radius':'11px',
        'border':'1px solid '+(on?'#f7c531':'rgba(120,140,180,.45)'),
        'background-image':on?'linear-gradient(90deg,#342a10,#141d30)':'linear-gradient(90deg,#16243e,#0c1526)',
        'box-shadow': on?'0 0 12px rgba(247,197,49,.45)':'none'});
    });
  }

  /* ── 6) 오버레이 구성 ── */
  var pending = null;

  function panel(){ return document.querySelector('#overlay-profile > .pa-panel'); }

  function shell(){
    var ov = document.getElementById('overlay-profile');
    if(!ov){ ov=document.createElement('div'); ov.id='overlay-profile'; ov.className='overlay hidden'; document.body.appendChild(ov); }
    if(!document.getElementById('ui-v795-pa')){
      var st=document.createElement('style'); st.id='ui-v795-pa'; st.textContent=CSS; (document.body||document.head).appendChild(st);   /* v795b: body 끝 = index.html 규칙보다 뒤 */
    }
    if(!panel()){
      ov.innerHTML='<div class="pa-panel">'
        + '<div class="pa-head"><img class="pa-crest" src="assets/ra_ic_crown.webp" alt=""><div class="pa-htxt">'
          + '<div class="pa-title">지휘관 프로필</div><div class="pa-sub">지휘관마다 지도 해금 · 보유 카드 · 기록이 분리됩니다</div></div></div>'
        + '<div class="pa-hero"><img class="pa-heroArt" src="assets/ra_prof_panel.webp" alt=""><div class="pa-heroIn"><div class="pa-hname" id="pa-hname">—</div><div class="pa-hsub" id="pa-hgrade">—</div>'
          + '<div class="pa-hstat" id="pa-hstat"></div></div></div>'
        + '<div class="pa-tiles" id="pa-tiles"></div>'
        + '<div class="pa-sec"><span>지휘관 선택</span><small>선택 후 <b>적용</b>을 누르면 진행도가 전환됩니다</small></div>'
        + '<div class="pa-list" id="pa-list"></div>'
        + '<div class="pa-applyRow"><button id="pa-apply" type="button">적용</button><button id="pa-new" class="pa-new" type="button">＋ 새 지휘관</button></div>'
        + '<div class="pa-row2" id="pa-newrow" style="display:none"><input id="pa-newname" maxlength="12" placeholder="새 지휘관 이름"><button id="pa-newok" type="button">생성</button></div>'
        + '<div class="pa-row2"><input id="pa-rename" maxlength="12" placeholder="새 이름"><button id="pa-renameok" type="button">이름 변경</button></div>'
        + '<div class="pa-foot"><button id="pa-reset" type="button">진행도 리셋</button><button id="pa-undo" type="button">복원</button><button id="pa-del" type="button">선택 삭제</button>'
          + '<button id="pa-close" type="button">닫기</button></div>'
        + '</div>';
    }
    var p=panel();
    if(p && !p.__paBound){ p.__paBound=1; bind(p); }
    return ov;
  }

  function tile(k,v){ return '<div class="pa-tile"><span class="k">'+k+'</span><span class="v">'+v+'</span></div>'; }

  function render(){
    var d=db(), act=d.active, st=statsOf(act,true);
    var hn=document.getElementById('pa-hname'); if(hn) hn.textContent=act;
    var hg=document.getElementById('pa-hgrade'); if(hg) hg.textContent=(st.grade&&st.grade!=='—'? st.grade+' · ':'')+'🏆 '+st.tro+' 트로피';
    var hs=document.getElementById('pa-hstat');
    if(hs) hs.innerHTML='<span>승리 <b>'+st.wins+'</b></span><span>SP <b>'+st.sp+'</b></span><span>해금 지도 <b>'+st.clears+'</b></span><span>보유 카드 <b>'+st.own+'</b></span>';
    var tl=document.getElementById('pa-tiles');
    if(tl) tl.innerHTML = tile('트로피',st.tro)+tile('승리',st.wins)+tile('보유 카드',st.own)+tile('해금 지도',st.clears)+tile('스킬 포인트',st.sp)+tile('지휘관',d.list.length);
    var box=document.getElementById('pa-list');
    if(box){
      box.innerHTML='';
      d.list.forEach(function(n){
        var live=(n===act), s=statsOf(n,live);
        var row=document.createElement('div');
        row.className='pa-row'+(n===(pending||act)?' sel':'');
        row.setAttribute('data-pa-slot',n);
        row.innerHTML='<div class="pa-av">'+(n===act?'👑':'🛡️')+'</div>'
          + '<div class="pa-rinfo"><div class="pa-rname">'+n+'</div>'
          + '<div class="pa-rmeta">🏆 '+s.tro+' · 🗺 '+s.clears+' · 🃏 '+s.own+' · ⚔ '+s.wins+'승</div></div>'
          + (n===act? '<span class="pa-tag">사용 중</span>' : '<button class="pa-del" data-pa-del="'+n+'" type="button">✕</button>');
        row.addEventListener('click', function(ev){
          if(ev.target && ev.target.getAttribute && ev.target.getAttribute('data-pa-del')!==null) return;
          pending=n; render();
        });
        box.appendChild(row);
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-pa-del]'), function(b){
        b.addEventListener('click', function(ev){
          ev.stopPropagation();
          var n=b.getAttribute('data-pa-del');
          if(!window.confirm('지휘관 \''+n+'\'를 삭제할까요?')) return;
          try{ window.profDelete(n); }catch(e){}
          if(pending===n) pending=null;
          render();
        });
      });
    }
    var ap=document.getElementById('pa-apply');
    if(ap){
      ap.disabled = (!pending || pending===act);
      ap.textContent = (!pending || pending===act) ? '적용' : ('적용 · '+pending);
    }
    try{ styleAll(); }catch(e){}
  }

  function applyNow(){
    var d=db(), act=d.active, to=pending;
    if(!to || to===act){ try{ if(typeof toast==='function') toast('이미 적용 중인 지휘관이에요'); }catch(e){} return; }
    var ok=false; try{ ok = (typeof window.profSwitch==='function') ? window.profSwitch(to) : false; }catch(e){ ok=false; }
    if(!ok){ try{ if(typeof toast==='function') toast('전환 실패 — 다시 시도해 주세요'); }catch(e){} return; }
    repaint();
    try{ if(typeof toast==='function') toast('프로필 적용 — 지도·보유 카드 동기화 중'); }catch(e){}
    var ov=document.getElementById('overlay-profile'); if(ov) ov.classList.add('hidden');
    /* 확정 반영: 메모리 캐시(맵 잠금·도감·덱)를 전부 새로 그린다. localStorage는 이미 전환됨. */
    setTimeout(function(){ try{ location.reload(); }catch(e){} }, 260);
  }

  function bind(p){
    var ap=p.querySelector('#pa-apply'); if(ap) ap.addEventListener('click', applyNow);
    var nw=p.querySelector('#pa-new'); if(nw) nw.addEventListener('click', function(){ var r=p.querySelector('#pa-newrow'); if(!r) return; r.style.display = (r.style.display==='none'?'grid':'none'); var i=p.querySelector('#pa-newname'); if(i) try{ i.focus(); }catch(e){} });
    var nk=p.querySelector('#pa-newok'); if(nk) nk.addEventListener('click', function(){
      var i=p.querySelector('#pa-newname'), v=i?i.value:'';
      var ok=false; try{ ok=window.profNew(v); }catch(e){}
      if(ok){ if(i) i.value=''; pending=null; render(); try{ if(typeof toast==='function') toast('새 지휘관을 만들었어요 — 적용을 누르면 전환됩니다'); }catch(e){} }
      else { try{ if(typeof toast==='function') toast('이름을 확인해 주세요(중복·공백 금지)'); }catch(e){} }
    });
    var rk=p.querySelector('#pa-renameok'); if(rk) rk.addEventListener('click', function(){
      var i=p.querySelector('#pa-rename'), v=i?i.value:'';
      var ok=false; try{ ok=window.profRename(v); }catch(e){}
      if(ok){ if(i) i.value=''; pending=null; render(); try{ if(typeof toast==='function') toast('이름을 변경했어요'); }catch(e){} }
      else { try{ if(typeof toast==='function') toast('이름을 확인해 주세요(중복·공백 금지)'); }catch(e){} }
    });
    var rs=p.querySelector('#pa-reset'); if(rs) rs.addEventListener('click', function(){
      if(!window.confirm('진행도를 초기화할까요? 직전 상태는 복원 버튼으로 되돌릴 수 있어요.')) return;
      try{ if(typeof resetProgression==='function') resetProgression(); }catch(e){}
      render(); try{ location.reload(); }catch(e){}
    });
    var ud=p.querySelector('#pa-undo'); if(ud) ud.addEventListener('click', function(){
      var ok=false; try{ ok=(typeof undoProgression==='function')?undoProgression():false; }catch(e){}
      if(ok){ try{ if(typeof toast==='function') toast('직전 진행도를 복원했어요'); }catch(e){} location.reload(); }
    });
    var dl=p.querySelector('#pa-del'); if(dl) dl.addEventListener('click', function(){
      var n=pending; var d=db();
      if(!n || n===d.active){ try{ if(typeof toast==='function') toast('사용 중인 지휘관은 삭제할 수 없어요'); }catch(e){} return; }
      if(!window.confirm('지휘관 \''+n+'\'를 삭제할까요?')) return;
      try{ window.profDelete(n); }catch(e){}
      pending=null; render();
    });
    var cl=p.querySelector('#pa-close'); if(cl) cl.addEventListener('click', function(){ var ov=document.getElementById('overlay-profile'); if(ov) ov.classList.add('hidden'); });
    var ov=document.getElementById('overlay-profile');
    if(ov) ov.addEventListener('click', function(ev){ if(ev.target===ov) ov.classList.add('hidden'); });
  }

  function open(){
    migrate();
    try{ if(typeof profSync==='function') profSync(); }catch(e){}   /* 현재 진행을 활성 버킷에 저장 */
    pending=null;
    var ov=shell(); render(); ov.classList.remove('hidden');
    try{ if(typeof sfx==='function') sfx('tap'); }catch(e){}
  }
  window.__raProfileOpen = open;

  /* 프로필 버튼은 g2가 만든 것 — 캡처 단계에서 가로채 새 아트 화면을 연다 */
  document.addEventListener('click', function(e){
    var t=e.target;
    var b=(t&&t.closest)?t.closest('#btn-profile, #ra-prof-chip, [data-open-profile]'):null;
    if(!b) return;
    e.preventDefault(); e.stopPropagation();
    open();
  }, true);

  /* 부팅 후 마이그레이션 2회(다른 초기화가 값을 덮어쓴 뒤 확정) */
  try{ setTimeout(function(){ try{ migrate(); }catch(e){} }, 1600); }catch(e){}
  try{ setTimeout(function(){ try{ migrate(); }catch(e){} }, 3200); }catch(e){}

  window.__raProfArtDiag = function(){
    var a=actName(), b=bucket(a)||{};
    return {active:a, hasX:!!(b.x&&typeof b.x==='object'), xKeys:(b.x?Object.keys(b.x):[]), liveX:Object.keys(grabX()),
            clears:clearsOf(grabX()), own:ownedCount(localStorage.getItem('ra_collection_v1'))};
  };
})();
