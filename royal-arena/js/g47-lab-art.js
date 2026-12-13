/* =====================================================================
   v816: 전술 연구소 아트 그래픽 + 활성/비활성 상태 표시
   ─ 문제(실측)
     · `.sk-item` 안에 img 0개 — g12(v608)가 g10의 아트 아이콘 렌더를
       이모지 텍스트로 덮어써서 스킬 카드가 밋밋해졌다.
     · 보유 SP 0 일 때 −/+ 버튼이 **둘 다 opacity .35** 로 같아 보여
       "누를 수 있는지"를 구분할 수 없다.
     · Lv 0(미투자)과 Lv>0(투자)이 테두리 색만 살짝 달라 상태 인지가 약하다.
     · 잠금(선행 티어 Lv2 필요) 표시가 opacity 뿐이라 이유를 알 수 없다.
   ─ 해결
     ① 아트: 티어별 금속/보석 프레임 + 스킬 아이콘(기존 ra_tk_* 자산) +
        브랜치 색 그라데이션. 아이콘이 없는 신규 6종은 같은 계열 최상위
        아이콘을 재사용하되 '확장' 표식을 붙인다(허위 신규 아트 금지).
     ② 상태 배지: 비활성 / 활성 / 최대 / 잠금 4단계를 색·문구·테두리로 구분.
     ③ 버튼: 사유별로 다르게 — SP 부족(붉은 점선) / 레벨 0(회색) /
        잠금(자물쇠). 누를 수 있는 + 는 금색으로 점등.
   ===================================================================== */
(function(){
  'use strict';
  if(window.__RA_LAB_ART) return; window.__RA_LAB_ART = 1;

  var BR_ICON = {off:'ra_tk_off3', def:'ra_tk_def3', mag:'ra_tk_mag3'};
  var BR_COL  = {off:'#ffb04a', def:'#5cc8ff', mag:'#c77dff'};
  var TIER_LBL = {1:'T1',2:'T2',3:'T3',4:'T4',5:'T5',6:'T6'};

  function ico(name){
    try{ if(typeof icoSrc==='function') return icoSrc(name); }catch(e){}
    return 'assets/'+name+'.webp?v=732';
  }
  function skills(){
    try{ if(typeof SKILLS!=='undefined' && SKILLS) return SKILLS; }catch(e){}
    return window.SKILLS||[];
  }
  function skillsObj(){
    try{ if(typeof skillsObj==='function') return null; }catch(e){}
    try{ return JSON.parse(localStorage.getItem('ra_skills')||'{}'); }catch(e){ return {}; }
  }
  function spNow(){
    try{ var st=spState(); if(st) return +st.sp||0; }catch(e){}
    return null;
  }

  /* 카드 텍스트 → 스킬 정의 매칭 (g12 는 data 속성을 심지 않는다) */
  function defOf(item){
    var b = item.querySelector('b');
    var t = (b?b.textContent:'').trim();
    var list = skills();
    for(var i=0;i<list.length;i++){
      var nm = list[i].name;
      if(t.indexOf(nm) >= 0) return list[i];
    }
    return null;
  }

  function paint(item){
    if(!item || item.dataset.raLab === '1') {
      if(item && item.dataset.raLab === '1') restate(item);
      return;
    }
    var d = defOf(item);
    if(!d) return;
    var lv = 0;
    try{ lv = (typeof wLv==='function') ? wLv(d.id) : 0; }catch(e){ lv = 0; }
    var sp = spNow();
    var need = (d.tier>=2) ? (d.tier-1) : 0;
    var locked = false;
    try{ locked = (typeof wLv==='function' && d.tier>=2) ? (wLv(colIdOf(d, need)) < 2) : false; }catch(e){ locked = false; }

    /* 이름 앞 이모지(⚔️/🛡️/🧪)는 아이콘 아트가 대신하므로 제거 — 좁은 카드에서 이름 폭을 먹는다 */
    try{
      var bEl = item.querySelector('b');
      if(bEl && d.col && bEl.textContent.indexOf(d.col) === 0){
        bEl.textContent = bEl.textContent.slice(d.col.length).replace(/^\s+/, '');
      }
    }catch(e){}

    item.dataset.raLab = '1';
    item.dataset.sk   = d.id;
    item.dataset.tier = String(d.tier||1);
    item.classList.add('ra-sk');
    item.classList.toggle('ra-off',  lv === 0 && !locked);
    item.classList.toggle('ra-on',   lv > 0 && lv < 3);
    item.classList.toggle('ra-max',  lv >= 3);
    item.classList.toggle('ra-lock', locked);
    item.style.setProperty('--ra-sk-col', BR_COL[d.col==='🛡️'?'def':(d.col==='🧪'?'mag':'off')] || '#8fa3c8');

    /* ① 아이콘 */
    if(!item.querySelector('.ra-sk-ic')){
      var br = d.id.slice(0,3);
      var real = !!(d.id in {off1:1,off2:1,off3:1,def1:1,def2:1,def3:1,mag1:1,mag2:1,mag3:1});
      var img = document.createElement('img');
      img.className = 'ra-sk-ic' + (real ? '' : ' ra-ext');
      img.alt = '';
      img.src = real ? ico('ra_tk_'+d.id) : ico(BR_ICON[br]||'ra_rl_ui_lab');
      if(!real) img.title = '계열 대표 아이콘 — 전용 아트 미생성';
      img.onerror = function(){ this.style.visibility='hidden'; };
      item.insertBefore(img, item.firstChild);
    }
    /* ② 상태 배지 + 티어 라벨 */
    if(!item.querySelector('.ra-sk-badge')){
      var bd = document.createElement('span'); bd.className='ra-sk-badge';
      item.appendChild(bd);
      var tt = document.createElement('span'); tt.className='ra-sk-tier';
      tt.textContent = TIER_LBL[d.tier||1] || ('T'+(d.tier||1));
      item.appendChild(tt);
    }
    restate(item, d, lv, locked, sp);
  }

  function colIdOf(d, tier){
    /* 선행 티어의 같은 계열 스킬 id — T1 은 계열별 1개 */
    if(tier <= 1) return d.id.slice(0,3)+'1';
    if(tier === 2) return d.id.slice(0,3)+'1';
    return d.id.slice(0,3)+'1';
  }


  /* ── v819: 인라인 !important 직접 덮어쓰기 ────────────────────────────
     ★근본 원인(실측)★ g12 가 카드마다
         item.style.setProperty('position','static','important')
         item.style.setProperty('padding','6px 8px','important')
     를 건다. 인라인 !important 는 스타일시트 !important 를 이긴다 →
         · position:static  ⇒ 배지(absolute)가 "카드"가 아닌 상위 기준으로 배치
         · padding:6px      ⇒ 헤더 스트립 공간이 확보되지 않아 이름이 배지 높이까지 올라옴
     두 가지가 합쳐져 "제목 ↔ 비활성 배지" 겹침이 계속 재발했다.
     ⇒ 스타일시트로는 이길 수 없다. 같은 요소에 JS로 인라인 !important 를 다시 걸어
       g12 렌더 직후(restate)마다 확정한다. */
  function fit(item){
    try{
      var st = item.style;
      st.setProperty('position','relative','important');
      st.setProperty('padding','25px 7px 7px 7px','important');
      st.setProperty('min-height','136px','important');
      st.setProperty('overflow','hidden','important');
      st.setProperty('box-sizing','border-box','important');
      st.setProperty('display','flex','important');
      st.setProperty('flex-direction','column','important');

      var main = item.querySelector('.sk-main') || item.querySelector('div');
      if(main){
        main.style.setProperty('display','flex','important');
        main.style.setProperty('flex-direction','column','important');
        main.style.setProperty('padding-left','31px','important');
        main.style.setProperty('padding-right','0','important');
        main.style.setProperty('min-width','0','important');
        main.style.setProperty('flex','1 1 auto','important');
      }
      var b = item.querySelector('b');
      if(b){
        b.style.setProperty('display','block','important');
        b.style.setProperty('white-space','normal','important');
        b.style.setProperty('overflow','visible','important');
        b.style.setProperty('max-height','none','important');
        b.style.setProperty('padding','0','important');
        b.style.setProperty('margin','0','important');
        b.style.setProperty('font-size','11px','important');
        b.style.setProperty('line-height','1.28','important');
        b.style.setProperty('letter-spacing','-.2px','important');
        b.style.setProperty('word-break','keep-all','important');
        b.style.setProperty('overflow-wrap','break-word','important');
      }
      var sm = item.querySelector('small');
      if(sm){
        sm.style.setProperty('display','block','important');
        sm.style.setProperty('white-space','normal','important');
        sm.style.setProperty('overflow','hidden','important');
        sm.style.setProperty('max-height','25px','important');
        sm.style.setProperty('padding','0','important');
        sm.style.setProperty('margin','2px 0 0','important');
        sm.style.setProperty('font-size','9.5px','important');
        sm.style.setProperty('line-height','1.3','important');
        sm.style.setProperty('word-break','keep-all','important');
      }
      var lv = item.querySelector('.sk-lv');
      if(lv){
        lv.style.setProperty('display','block','important');
        lv.style.setProperty('margin-top','auto','important');
        lv.style.setProperty('font-size','10.5px','important');
        lv.style.setProperty('white-space','nowrap','important');
      }
      var ic = item.querySelector('.ra-sk-ic');
      if(ic){
        ic.style.setProperty('position','absolute','important');
        ic.style.setProperty('top','26px','important');
        ic.style.setProperty('left','6px','important');
        ic.style.setProperty('width','25px','important');
        ic.style.setProperty('height','25px','important');
        ic.style.setProperty('z-index','2','important');
      }
      var tr = item.querySelector('.ra-sk-tier');
      if(tr){
        tr.style.setProperty('position','absolute','important');
        tr.style.setProperty('top','3px','important');
        tr.style.setProperty('left','7px','important');
        tr.style.setProperty('right','auto','important');
        tr.style.setProperty('font-size','8px','important');
        tr.style.setProperty('z-index','3','important');
      }
      var bd = item.querySelector('.ra-sk-badge');
      if(bd){
        bd.style.setProperty('position','absolute','important');
        bd.style.setProperty('top','2px','important');
        bd.style.setProperty('bottom','auto','important');
        bd.style.setProperty('right','5px','important');
        bd.style.setProperty('z-index','3','important');
      }
      var btns = item.querySelectorAll('button');
      for(var i=0;i<btns.length;i++){
        btns[i].style.setProperty('height','26px','important');
        btns[i].style.setProperty('font-size','13px','important');
        btns[i].style.setProperty('border-radius','8px','important');
        btns[i].style.setProperty('padding','0','important');
      }
    }catch(e){}
  }

  /* ── v819: SP 안내줄 — 좁은 폭에서 '저장]' 이 줄바꿈/잘리던 문제 ──────
     원문 '보유 SP: 0 · 누적 획득: 0 — 변경 후 [💾 저장]' 은 390px 에서 넘친다.
     숫자와 안내를 분리해 flex-wrap 시킨다(정보 손실 없음). */
  function spPanel(){
    var el = document.getElementById('sk-sp');
    if(!el || el.querySelector('.ra-sp-a')) return;
    var sp=spNow(), tot=null;
    try{ var s2=spState(); if(s2) tot=+s2.total||0; }catch(e){}
    el.innerHTML = '<span class="ra-sp-a">보유 SP <b>'+(sp==null?'0':sp)+'</b></span>'
      + '<span class="ra-sp-b">누적 '+(tot==null?'0':tot)+'</span>'
      + '<span class="ra-sp-c">변경 후 💾 저장</span>';
    el.style.setProperty('display','flex','important');
    el.style.setProperty('flex-wrap','wrap','important');
    el.style.setProperty('align-items','center','important');
    el.style.setProperty('gap','3px 9px','important');
    el.style.setProperty('font-size','10.5px','important');
    el.style.setProperty('line-height','1.35','important');
    el.style.setProperty('white-space','normal','important');
    el.style.setProperty('overflow','visible','important');
    el.style.setProperty('height','auto','important');
  }

  function restate(item, d, lv, locked, sp){
    fit(item);
    d  = d  || defOf(item) || {};
    lv = (lv==null) ? (function(){ try{ return wLv(d.id)||0; }catch(e){ return 0; } })() : lv;
    sp = (sp==null) ? spNow() : sp;
    var bd = item.querySelector('.ra-sk-badge');
    if(!bd) return;
    var txt, cls;
    if(locked){ txt='🔒 잠금'; cls='lk'; item.title='선행 티어 Lv2 필요'; }
    else if(lv>=3){ txt='최대'; cls='mx'; item.title='최대 레벨'; }
    else if(lv>0){ txt='활성 '+lv+'/3'; cls='on'; item.title='투자됨 Lv'+lv; }
    else { txt='비활성'; cls='off'; item.title='미투자 — + 로 투자'; }
    bd.textContent = txt;
    bd.className = 'ra-sk-badge ' + cls;

    /* ③ 버튼 사유별 표시 */
    var btns = item.querySelectorAll('button');
    if(btns.length >= 2){
      var minus = btns[0], plus = btns[1];
      /* g12 는 [−, +] 순서, g10 은 btns 안에 [−, +] — 텍스트로 판별 */
      if((minus.textContent||'').trim() === '+' && (plus.textContent||'').trim() === '−'){
        var t0 = minus; minus = plus; plus = t0;
      }
      var canBuy = false;
      try{ canBuy = (typeof wCanBuy==='function') ? !!wCanBuy(d) : false; }catch(e){ canBuy = false; }
      minus.classList.remove('ra-b-dis','ra-b-ready','ra-b-nosp','ra-b-lock');
      plus.classList.remove('ra-b-dis','ra-b-ready','ra-b-nosp','ra-b-lock');
      if(lv <= 0) minus.classList.add('ra-b-dis');
      else minus.classList.add('ra-b-ready');
      if(locked) plus.classList.add('ra-b-lock');
      else if(lv >= 3) plus.classList.add('ra-b-dis');
      else if(sp !== null && sp < 1) plus.classList.add('ra-b-nosp');
      else if(canBuy) plus.classList.add('ra-b-ready');
      else plus.classList.add('ra-b-dis');
      plus.title = locked ? '잠금: 선행 티어 Lv2 필요'
        : (lv>=3 ? '최대 레벨' : ((sp!==null&&sp<1) ? 'SP 부족 — 지도 클리어로 획득' : '투자'));
      minus.title = (lv<=0) ? '투자 없음' : '환불';
    }
  }

  function run(){
    var ov = document.getElementById('overlay-skill');
    if(!ov) return;
    var items = ov.querySelectorAll('.sk-item,.tk-item');
    for(var i=0;i<items.length;i++) paint(items[i]);
    try{ spPanel(); }catch(e){}
    /* SP 0 안내 */
    try{
      var spEl = document.getElementById('sk-sp');
      if(spEl && !spEl.querySelector('.ra-sk-nosp')){
        var sp = spNow();
        if(sp !== null && sp < 1){
          var s = document.createElement('span'); s.className='ra-sk-nosp';
          s.textContent = '· SP 없음: + 비활성';
          spEl.appendChild(s);
        }
      }
    }catch(e){}
  }

  function style(){
    if(document.getElementById('ui-v816-lab')) return;
    var st = document.createElement('style'); st.id='ui-v816-lab';
    st.textContent =
      /* ── 카드 기본: 아트 프레임 ── */
      'html body .sk-item,html body .tk-item{position:relative !important;overflow:hidden !important;border-radius:12px !important;'
      + 'padding:7px 7px 7px 6px !important;box-sizing:border-box !important;text-align:left !important;'
      + 'background:linear-gradient(160deg,rgba(28,38,64,.96),rgba(12,18,32,.98)) !important;'
      + 'border:1.5px solid rgba(120,140,180,.45) !important;'
      + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 2px 6px rgba(0,0,0,.45) !important;'
      + 'transition:box-shadow .18s,border-color .18s,transform .12s !important}'
      /* 브랜치 색 상단 라인 */
      + 'html body .sk-item::before,html body .tk-item::before{content:"";position:absolute;left:0;right:0;top:0;height:2.5px;'
      + 'background:linear-gradient(90deg,var(--ra-sk-col,#8fa3c8),transparent 85%);opacity:.9}'
      /* 아이콘 */
      + 'html body .sk-item .ra-sk-ic,html body .tk-item .ra-sk-ic{position:absolute !important;left:6px !important;top:9px !important;'
      + 'width:30px !important;height:30px !important;border-radius:8px !important;display:block !important;'
      + 'box-shadow:0 0 0 1.5px rgba(255,255,255,.14),0 2px 5px rgba(0,0,0,.55) !important;'
      + 'background:#0b1322 !important;object-fit:cover !important;z-index:2 !important}'
      + 'html body .sk-item .ra-sk-ic.ra-ext,html body .tk-item .ra-sk-ic.ra-ext{filter:saturate(.55) brightness(.92) !important}'
      /* 텍스트 영역을 아이콘 오른쪽으로 */
      + 'html body .sk-item > div:first-of-type,html body .tk-item > div:first-of-type{padding-left:36px !important;min-width:0 !important}'
      + 'html body .sk-item b,html body .tk-item b{font-size:11.5px !important;line-height:1.25 !important;'
      + 'display:-webkit-box !important;-webkit-line-clamp:2 !important;-webkit-box-orient:vertical !important;overflow:hidden !important;'
      + 'letter-spacing:-.2px !important;color:#eaf1ff !important;padding-right:44px !important}'
      + 'html body .sk-item small,html body .tk-item small{font-size:9.5px !important;line-height:1.28 !important;color:#9fb0d0 !important;'
      + 'margin:1px 0 2px !important;min-height:0 !important;padding-right:36px !important;'
      + 'display:-webkit-box !important;-webkit-line-clamp:2 !important;-webkit-box-orient:vertical !important;overflow:hidden !important}'
      + 'html body .sk-item .sk-lv,html body .tk-item .sk-lv{font-size:10.5px !important;font-weight:800 !important;letter-spacing:-.2px !important}'
      /* 상태 배지 · 티어 라벨 */
      + 'html body .ra-sk-badge{position:absolute;font:800 8.5px/1 Jua,sans-serif;padding:2.5px 5px;border-radius:999px;'
      + 'right:5px;bottom:5px;letter-spacing:-.2px;z-index:3;white-space:nowrap;border:1px solid;text-shadow:0 1px 1px #000}'
      + 'html body .ra-sk-badge.off{color:#8b9ab5;border-color:#46536e;background:rgba(10,16,28,.9)}'
      + 'html body .ra-sk-badge.on{color:#8fe6a8;border-color:#3f9a63;background:rgba(10,30,20,.92);box-shadow:0 0 6px rgba(90,220,140,.35)}'
      + 'html body .ra-sk-badge.mx{color:#ffd75e;border-color:#c9a227;background:rgba(40,30,6,.92);box-shadow:0 0 8px rgba(255,215,94,.45)}'
      + 'html body .ra-sk-badge.lk{color:#ff9d9d;border-color:#8a3a3a;background:rgba(34,12,14,.92)}'
      + 'html body .ra-sk-tier{position:absolute;right:5px;top:5px;font:800 8px/1 Jua,sans-serif;color:#7f90ad;'
      + 'letter-spacing:.4px;opacity:.85;z-index:3}'
      /* ── 상태별 카드 ── */
      + 'html body .sk-item.ra-on,html body .tk-item.ra-on{border-color:var(--ra-sk-col,#8fa3c8) !important;'
      + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 0 10px rgba(120,180,255,.28),0 2px 6px rgba(0,0,0,.5) !important}'
      + 'html body .sk-item.ra-max,html body .tk-item.ra-max{border-color:#ffd75e !important;'
      + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 0 14px rgba(255,215,94,.45),0 2px 6px rgba(0,0,0,.5) !important;'
      + 'background:linear-gradient(160deg,rgba(46,38,16,.96),rgba(16,13,6,.98)) !important}'
      + 'html body .sk-item.ra-off,html body .tk-item.ra-off{border-style:dashed !important;border-color:rgba(110,125,155,.5) !important;'
      + 'filter:grayscale(.62) brightness(.86) !important}'
      + 'html body .sk-item.ra-lock,html body .tk-item.ra-lock{filter:grayscale(.85) brightness(.72) !important;'
      + 'border-color:rgba(140,70,70,.65) !important}'
      + 'html body .sk-item.ra-lock::after,html body .tk-item.ra-lock::after{content:"";position:absolute;inset:0;'
      + 'background:repeating-linear-gradient(45deg,rgba(0,0,0,.22) 0 6px,transparent 6px 12px);pointer-events:none}'
      /* ── 버튼: 사유별로 다르게 ── */
      + 'html body .sk-item button,html body .tk-item button{position:static !important;border-radius:8px !important;'
      + 'font-weight:800 !important;height:26px !important;line-height:1 !important;transition:all .15s !important;'
      + 'border:1.5px solid #46536e !important;background:linear-gradient(180deg,rgba(30,40,64,.95),rgba(14,20,34,.95)) !important;'
      + 'color:#9fb0d0 !important;opacity:1 !important}'
      + 'html body .sk-item button.ra-b-ready,html body .tk-item button.ra-b-ready{'
      + 'border-color:#FFB300 !important;color:#FFD54F !important;'
      + 'background:linear-gradient(180deg,rgba(78,56,10,.95),rgba(40,28,4,.95)) !important;'
      + 'box-shadow:0 0 8px rgba(255,179,0,.35) !important;cursor:pointer !important}'
      + 'html body .sk-item button.ra-b-dis,html body .tk-item button.ra-b-dis{'
      + 'border-color:#2c3548 !important;color:#4d5a72 !important;background:rgba(12,17,28,.9) !important;'
      + 'opacity:.55 !important;cursor:default !important;box-shadow:none !important}'
      + 'html body .sk-item button.ra-b-nosp,html body .tk-item button.ra-b-nosp{'
      + 'border:1.5px dashed #b4574f !important;color:#c9857f !important;background:rgba(30,14,14,.85) !important;'
      + 'opacity:.85 !important;cursor:not-allowed !important}'
      + 'html body .sk-item button.ra-b-lock,html body .tk-item button.ra-b-lock{'
      + 'border:1.5px dashed #8a3a3a !important;color:#a06a6a !important;background:rgba(22,12,14,.9) !important;'
      + 'cursor:not-allowed !important}'
      + 'html body .sk-item button.ra-b-nosp::after,html body .tk-item button.ra-b-nosp::after{content:"";}'
      + 'html body .ra-sk-nosp{color:#ff9d9d;font-size:10px;font-weight:700;margin-left:2px}'
      /* SP 표시줄 아트 */
      + 'html body #sk-sp{background:linear-gradient(180deg,rgba(26,34,56,.9),rgba(12,18,32,.92)) !important;'
      + 'border:1px solid rgba(255,179,0,.28) !important;border-radius:10px !important;padding:6px 8px !important;'
      + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.05) !important}';
    (document.body||document.head).appendChild(st);
  }

  style();

  /* ── v817: 판독 지적 수복 ─────────────────────────────────────────────
     ① 이름 말줄임 — b 에 padding-right:44px 를 줘서 폭이 부족했다 → 티어 라벨 폭(18px)만 비움
     ② 배지가 + 버튼과 같은 하단 모서리에 있어 겹쳤다 → 버튼 행 위(bottom:36px)로 올리고
        테두리만이 아니라 **불투명 채움**으로 대비를 올린다
     ③ 티어별 프레임 색을 넣어 카드가 단조롭지 않게 */
  function style2(){
    if(document.getElementById('ui-v817-lab')) return;
    var st=document.createElement('style'); st.id='ui-v817-lab';
    st.textContent =
      'html body .sk-item b,html body .tk-item b{padding-right:20px !important;font-size:11.5px !important;'
      + '-webkit-line-clamp:2 !important;line-height:1.3 !important}'
      + 'html body .sk-item small,html body .tk-item small{padding-right:0 !important;font-size:9.5px !important;'
      + 'line-height:1.3 !important;-webkit-line-clamp:2 !important}'
      + 'html body .sk-item .ra-sk-tier,html body .tk-item .ra-sk-tier{top:4px !important;right:5px !important;'
      + 'font-size:7.5px !important;opacity:.75 !important}'
      + 'html body .sk-item .ra-sk-badge,html body .tk-item .ra-sk-badge{bottom:36px !important;right:5px !important;'
      + 'font-size:8.5px !important;padding:3px 6px !important;font-weight:800 !important}'
      + 'html body .ra-sk-badge.off{color:#dbe4f5 !important;border-color:#5b6b8c !important;background:#2b3550 !important}'
      + 'html body .ra-sk-badge.on{color:#0d1a12 !important;border-color:#4fd07a !important;background:#4fd07a !important}'
      + 'html body .ra-sk-badge.mx{color:#241a02 !important;border-color:#ffd75e !important;background:#ffd75e !important}'
      + 'html body .ra-sk-badge.lk{color:#2a0d0d !important;border-color:#e06a6a !important;background:#e06a6a !important}'
      + 'html body .sk-item,html body .tk-item{min-height:122px !important}'
      + 'html body .sk-item .ra-sk-ic,html body .tk-item .ra-sk-ic{width:32px !important;height:32px !important;top:8px !important}'
      + 'html body .sk-item > div:first-of-type,html body .tk-item > div:first-of-type{padding-left:38px !important}'
      /* 티어별 프레임 */
      + 'html body .ra-sk[data-tier="1"]{border-color:#8a97bd !important}'
      + 'html body .ra-sk[data-tier="2"]{border-color:#4a7fc0 !important}'
      + 'html body .ra-sk[data-tier="3"]{border-color:#8a5fd6 !important}'
      + 'html body .ra-sk[data-tier="4"]{border-color:#c9a227 !important}'
      + 'html body .ra-sk[data-tier="5"]{border-color:#d0563f !important}'
      + 'html body .ra-sk[data-tier="6"]{border-color:#39c2b0 !important}'
      /* 버튼을 더 크게 · −/+ 형태 차이를 색으로도 */
      + 'html body .sk-item button,html body .tk-item button{height:28px !important;font-size:13px !important;'
      + 'border-radius:9px !important}'
      + 'html body .sk-item button.ra-b-ready,html body .tk-item button.ra-b-ready{font-size:15px !important}';
    (document.body||document.head).appendChild(st);
  }
  style2();

  /* ── v818: 상단 헤더 스트립 ─────────────────────────────────────────
     배지가 본문·Lv 표기 위에 얹혀 겹치던 문제를 구조로 제거한다.
     카드 상단에 18px 스트립을 예약하고 [T1] 좌 · [비활성] 우 로 배치,
     이름은 그 아래에서 전폭 사용(말줄임 없음). */
  function style3(){
    if(document.getElementById('ui-v818-lab')) return;
    var st=document.createElement('style'); st.id='ui-v818-lab';
    st.textContent =
      'html body .sk-item,html body .tk-item{padding-top:24px !important;min-height:128px !important}'
      /* 헤더 스트립 배경 */
      + 'html body .sk-item::after,html body .tk-item::after{content:"";position:absolute;left:0;right:0;top:0;height:19px;'
      + 'background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0));'
      + 'border-bottom:1px solid rgba(255,255,255,.07);pointer-events:none;z-index:1}'
      /* 잠금 해치 오버레이가 스트립까지 덮지 않게 */
      + 'html body .sk-item.ra-lock::after,html body .tk-item.ra-lock::after{top:19px !important}'
      + 'html body .sk-item .ra-sk-tier,html body .tk-item .ra-sk-tier{top:5px !important;left:7px !important;right:auto !important;'
      + 'font-size:8px !important;letter-spacing:.6px !important;opacity:1 !important;color:#9fb0d0 !important;z-index:3 !important}'
      + 'html body .sk-item .ra-sk-badge,html body .tk-item .ra-sk-badge{top:3px !important;bottom:auto !important;right:5px !important;'
      + 'font-size:8px !important;padding:2.5px 5px !important;z-index:3 !important}'
      /* 이름 전폭 · 2행 */
      + 'html body .sk-item b,html body .tk-item b{padding-right:0 !important;font-size:11.5px !important;'
      + 'line-height:1.3 !important;-webkit-line-clamp:2 !important;white-space:normal !important;'
      + 'word-break:keep-all !important;overflow-wrap:break-word !important;overflow:visible !important;'
      + '-webkit-box-orient:vertical !important;display:block !important;max-height:30px !important}'
      + 'html body .sk-item small,html body .tk-item small{-webkit-line-clamp:2 !important;overflow:hidden !important}'
      /* 아이콘은 헤더 아래로 */
      + 'html body .sk-item .ra-sk-ic,html body .tk-item .ra-sk-ic{top:25px !important;left:6px !important;'
      + 'width:30px !important;height:30px !important}'
      + 'html body .sk-item > div:first-of-type,html body .tk-item > div:first-of-type{padding-left:38px !important}'
      /* 버튼 */
      + 'html body .sk-item button,html body .tk-item button{height:27px !important}'
      + 'html body .sk-item .ra-b-ready,html body .tk-item .ra-b-ready{font-size:15px !important}';
    (document.body||document.head).appendChild(st);
  }
  style3();

  /* ── v819: 헤더 스트립 확정 · 잠금 해치 충돌 제거 ──────────────────── */
  function style4(){
    if(document.getElementById('ui-v819-lab')) return;
    var st=document.createElement('style'); st.id='ui-v819-lab';
    st.textContent =
      'html body .sk-item,html body .tk-item{position:relative !important;padding:25px 7px 7px 7px !important}'
      + 'html body .sk-item::after,html body .tk-item::after{content:"" !important;position:absolute !important;'
      + 'left:0 !important;right:0 !important;top:0 !important;height:19px !important;inset:auto 0 auto 0 !important;'
      + 'background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,0)) !important;'
      + 'border-bottom:1px solid rgba(255,255,255,.08) !important;pointer-events:none !important;z-index:1 !important}'
      + 'html body .sk-item.ra-lock::after,html body .tk-item.ra-lock::after{content:none !important;display:none !important}'
      + 'html body .sk-item.ra-lock,html body .tk-item.ra-lock{box-shadow:inset 0 0 0 999px rgba(70,0,0,.14),'
      + 'inset 0 1px 0 rgba(255,255,255,.06) !important;filter:grayscale(.78) brightness(.78) !important}'
      + 'html body .sk-item .ra-sk-badge,html body .tk-item .ra-sk-badge{top:2px !important;bottom:auto !important;'
      + 'right:5px !important;font-size:8px !important;line-height:1.15 !important;padding:2.5px 5px !important}'
      + 'html body .sk-item .ra-sk-tier,html body .tk-item .ra-sk-tier{top:3px !important;left:7px !important;right:auto !important;'
      + 'font-size:8px !important;line-height:1.2 !important;color:#93a6c6 !important;letter-spacing:.5px !important;z-index:3 !important}'
      + 'html body .sk-main,html body .tk-item .sk-main{display:flex !important;flex-direction:column !important;'
      + 'padding-left:31px !important;min-width:0 !important}'
      + 'html body .sk-item b,html body .tk-item b{display:block !important;overflow:visible !important;max-height:none !important;'
      + 'padding:0 !important;font-size:11px !important;line-height:1.28 !important;-webkit-line-clamp:unset !important;'
      + '-webkit-box-orient:unset !important;word-break:keep-all !important}'
      + 'html body .sk-item .sk-lv,html body .tk-item .sk-lv{margin-top:auto !important;display:block !important}'
      + 'html body .sk-item .ra-sk-ic,html body .tk-item .ra-sk-ic{top:26px !important;left:6px !important;'
      + 'width:25px !important;height:25px !important;border-radius:7px !important;z-index:2 !important}'
      + 'html body .ra-sp-a,html body .ra-sp-b,html body .ra-sp-c{white-space:nowrap !important}'
      + 'html body .ra-sp-a b{color:#ffd75e !important;font-size:12px !important}'
      + 'html body .ra-sp-b{color:#a8b8d6 !important}'
      + 'html body .ra-sp-c{color:#9aa9c4 !important;opacity:.9 !important}'
      + 'html body #sk-sp{display:flex !important;flex-wrap:wrap !important;align-items:center !important;'
      + 'gap:3px 9px !important;font-size:10.5px !important;line-height:1.35 !important;white-space:normal !important;'
      + 'overflow:visible !important;height:auto !important;max-height:none !important}';
    (document.body||document.head).appendChild(st);
  }
  style4();
  var n=0, tick=function(){
    var ov=document.getElementById('overlay-skill');
    if(ov){ try{ run(); }catch(e){} }
    if(++n>60) return;
    setTimeout(tick, 250);
  };
  tick();
  try{
    if(window.MutationObserver){
      var q=0, mo=new MutationObserver(function(){ if(q) return; q=1;
        setTimeout(function(){ q=0; try{ run(); }catch(e){} }, 50); });
      mo.observe(document.body,{childList:true,subtree:true});
    }
  }catch(e){}
  window.__raLabDiag = function(){
    var ov=document.getElementById('overlay-skill'); if(!ov) return {err:'no overlay'};
    var items=[...ov.querySelectorAll('.sk-item,.tk-item')];
    return {n:items.length, icons:ov.querySelectorAll('.ra-sk-ic').length,
      off:ov.querySelectorAll('.ra-off').length, on:ov.querySelectorAll('.ra-on').length,
      max:ov.querySelectorAll('.ra-max').length, lock:ov.querySelectorAll('.ra-lock').length,
      readyBtn:ov.querySelectorAll('.ra-b-ready').length, nospBtn:ov.querySelectorAll('.ra-b-nosp').length,
      disBtn:ov.querySelectorAll('.ra-b-dis').length,
      sample:items.slice(0,4).map(function(e){
        var bd=e.querySelector('.ra-sk-badge');
        return {sk:e.dataset.sk, tier:e.dataset.tier, badge:bd?bd.textContent:null, cls:e.className,
          ic:e.querySelector('.ra-sk-ic')?(e.querySelector('.ra-sk-ic').naturalWidth>0?'ok':'broken'):'none'};
      })};
  };
})();
