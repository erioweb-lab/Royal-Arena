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
    var dlv = domLvOf(item);
    var lv = (dlv !== null) ? dlv : labLv(d.id);
    var dsp = domSpNow();
    var sp = (dsp !== null) ? dsp : labSp();
    var locked = false;   /* v839: 실제 판정은 restate 가 + 버튼 disabled 기준으로 확정 */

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
    item.classList.toggle('ra-on',   lv > 0 && lv < 5);
    item.classList.toggle('ra-max',  lv >= 5);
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
    /* ④ 계열 워터마크 — 기존 계열 대표 아이콘을 큰 반투명 문양으로 깔아 카드 배경에 아트를 준다
       (없는 신규 아트를 그리는 것이 아니라 이미 있는 자산의 재사용) */
    if(!item.querySelector('.ra-sk-wm')){
      var wm = document.createElement('img');
      wm.className='ra-sk-wm'; wm.alt='';
      wm.src = ico(BR_ICON[d.id.slice(0,3)] || 'ra_rl_ui_lab');
      wm.onerror = function(){ this.style.display='none'; };
      item.appendChild(wm);
    }
    /* ⑤ 비활성 흐림 베일 — 카드 내용 위에 어두운 막을 덮어 '비활성'을 흐리게 만든다.
       배지·버튼은 베일 위(z-index)에 두어 읽히고 눌리게 유지한다. */
    if(!item.querySelector('.ra-sk-veil')){
      var vl = document.createElement('span');
      vl.className='ra-sk-veil';
      item.appendChild(vl);
    }

    restate(item, d, lv, locked, sp);
  }


  /* ── v829 ★표시 버그 근본 원인★ ────────────────────────────────────
     g12 의 wLv/wCanBuy/spState 작업본은 IIFE 내부 함수라 **전역에 없다**.
     g47 이 typeof wLv==='function' 으로 확인했지만 항상 undefined → lv=0 →
     저장된 레벨이 있어도 **모든 카드가 '비활성'** 으로 표시됐다.
     ⇒ 전역 skillLv(localStorage) 를 기준으로 삼고, 화면에서 -/+ 를 누른
       미저장 변경은 DELTA 로 얹어 즉시 반영한다(저장 시 DELTA 초기화). */
  var DELTA = {};
  /* v839: g12 는 미저장 변경을 IIFE 내부 작업본(W/WSP)에 들고 카드에 'Lv n/3'·
     '보유 SP n' 으로 그린다. g47 이 localStorage(저장분)만 보면 + 를 눌러도
     배지·활성화 카운트·버튼 색이 따라오지 않는다 → 화면에 그려진 값을 진실원으로 읽는다. */
  function domLvOf(item){
    try{ var t=item.querySelector('.sk-lv'); if(!t) return null;
      var m=/(\d+)\s*\/\s*(\d+)/.exec(t.textContent||''); return m? +m[1] : null; }catch(e){ return null; }
  }
  function domSpNow(){
    try{ var el=document.getElementById('sk-sp'); if(!el) return null;
      var m=/\uBCF4\uC720\s*SP\s*:?\s*(\d+)/.exec(el.textContent||''); return m? +m[1] : null; }catch(e){ return null; }
  }
  function domLvOfId(id){
    try{ var el=document.querySelector('#sk-grid .sk-item[data-sk="'+id+'"]'); return el?domLvOf(el):null; }catch(e){ return null; }
  }
  function domColSpent(item){
    try{ var col=item.parentElement; if(!col) return 0;
      var cs=col.querySelectorAll('.sk-item,.tk-item'), sum=0;
      for(var i=0;i<cs.length;i++){ var v=domLvOf(cs[i]); if(v==null) continue;
        var t=+(cs[i].dataset.tier||1); sum += v*(t>=5?2:1); }
      return sum; }catch(e){ return 0; }
  }
  /* v841: 행 해금 사다리 — g37 이 정본, 없으면 동일 값으로 폴백 */
  var ROW_AT = {1:0, 2:6, 3:12, 4:18, 5:24};   /* v881: g37 부재 시 폴백도 현행 사다리와 동일하게 */
  function rowAt(t){
    try{ if(window.__raRowUnlock && typeof window.__raRowUnlock.at==='function') return window.__raRowUnlock.at(t); }catch(e){}
    return ROW_AT[t]||0;
  }
  /* 누적 SP — 화면에 그려진 값 우선, 없으면 저장소 */
  function labCum(){
    try{ var el=document.getElementById('sk-sp');
      if(el){ var m=/\uB204\uC801[^0-9]*(\d+)/.exec(el.textContent||''); if(m) return +m[1]; } }catch(e){}
    try{ var st=spState(); if(st && typeof st.total==='number') return st.total; }catch(e){}
    return null;
  }
  function labLv(id){
    var base = 0;
    try{ if(typeof skillLv==='function') base = +skillLv(id)||0; }catch(e){}
    return Math.max(0, Math.min(3, base + (DELTA[id]||0)));
  }
  function labSp(){
    var s = null;
    try{ var st=spState(); if(st) s = +st.sp||0; }catch(e){}
    if(s === null) return null;
    var used = 0; for(var k in DELTA) used += DELTA[k];
    /* v848: 표시 폴백이 음수를 그렸다(사용자 캡처 '보유 SP -1').
       DELTA 는 '미저장 증가분'만 세므로, 초안 SP 를 못 읽는 순간 음수가 될 수 있다 — 하한 0. */
    return Math.max(0, s - used);
  }
  function labCanBuy(d){
    if(!d) return false;
    if(labLv(d.id) >= 5) return false;
    if(d.tier>=2 && labLv(prevId(d)) < 2) return false;
    var sp = labSp();
    return (sp !== null && sp >= 1);
  }
  /* 선행 스킬 id — 같은 계열의 바로 아래 티어 */
  function prevId(d){
    /* v839 ★수정★: br+(t-1) 은 '폐기된 티어'를 가리켜 T5 캡스톤이 영구 잠금됐다.
       off8(t5) → off4(없음) → labLv=0 → 잠금. 실제 SKILLS 목록에서
       같은 계열의 '바로 아래 존재하는 티어'를 찾아 그 행이 함께 열리게 한다. */
    var t = d.tier||1;
    if(t <= 1) return d.id.slice(0,3)+'1';
    var list = skills(), best = null;
    for(var i=0;i<list.length;i++){
      var o=list[i];
      if(o.col !== d.col) continue;
      var ot = o.tier||1;
      if(ot < t && (!best || ot > (best.tier||1))) best = o;
    }
    return best ? best.id : (d.id.slice(0,3)+(t-1));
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
      var st=item.style;
      st.setProperty('position','relative','important');
      st.setProperty('top','auto','important');
      st.setProperty('left','auto','important');
      st.setProperty('right','auto','important');
      st.setProperty('bottom','auto','important');
      st.setProperty('padding','25px 7px 7px 7px','important');
      st.setProperty('min-height','150px','important');
      st.setProperty('height','auto','important');
      st.setProperty('margin','0','important');
      st.setProperty('flex','0 0 auto','important');
      st.setProperty('overflow','hidden','important');
      st.setProperty('box-sizing','border-box','important');
      st.setProperty('display','flex','important');
      st.setProperty('flex-direction','column','important');

      var main=item.querySelector('.sk-main')||item.querySelector('div');
      if(main){
        main.style.setProperty('display','flex','important');
        main.style.setProperty('flex-direction','column','important');
        main.style.setProperty('padding-left','31px','important');
        main.style.setProperty('padding-right','0','important');
        main.style.setProperty('min-width','0','important');
        main.style.setProperty('flex','1 1 auto','important');
        main.style.setProperty('position','relative','important');
        main.style.setProperty('z-index','1','important');
      }
      var b=item.querySelector('b');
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
      var sm=item.querySelector('small');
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
      var lv=item.querySelector('.sk-lv');
      if(lv){
        lv.style.setProperty('display','block','important');
        lv.style.setProperty('margin-top','auto','important');
        lv.style.setProperty('font-size','10.5px','important');
        lv.style.setProperty('white-space','nowrap','important');
      }
      var ic=item.querySelector('.ra-sk-ic');
      if(ic){
        ic.style.setProperty('position','absolute','important');
        ic.style.setProperty('top','26px','important');
        ic.style.setProperty('left','6px','important');
        ic.style.setProperty('width','25px','important');
        ic.style.setProperty('height','25px','important');
        ic.style.setProperty('z-index','2','important');
      }
      var tr=item.querySelector('.ra-sk-tier');
      if(tr){
        tr.style.setProperty('position','absolute','important');
        tr.style.setProperty('top','3px','important');
        tr.style.setProperty('left','7px','important');
        tr.style.setProperty('right','auto','important');
        tr.style.setProperty('font-size','8px','important');
        tr.style.setProperty('z-index','3','important');
      }
      var bd=item.querySelector('.ra-sk-badge');
      if(bd){
        bd.style.setProperty('position','absolute','important');
        bd.style.setProperty('top','2px','important');
        bd.style.setProperty('bottom','auto','important');
        bd.style.setProperty('right','5px','important');
        bd.style.setProperty('z-index','3','important');
      }
      var row=item.querySelector('.tk-btns');
      if(row){
        row.style.setProperty('flex','0 0 auto','important');
        row.style.setProperty('margin-top','6px','important');
        row.style.setProperty('display','grid','important');
        row.style.setProperty('grid-template-columns','1fr 1fr','important');
        row.style.setProperty('gap','4px','important');
        row.style.setProperty('width','100%','important');
      }

      /* ── v836: 버튼 4단 스킨 ─────────────────────────────────────────
         금색=가능 / 강철청=환불(−) / 먹색 실선=불가 / 먹색 점선=사유(SP부족·잠금)
         채움은 '가능·불가'만 말하고, 사유는 테두리 형태로 말한다. */
      var SK={
        gold  :{bg:'linear-gradient(180deg,#f2c94f,#b4881b)', bw:'2px',   bs:'solid',  bc:'#fff1b8', fg:'#2b1c00', sh:'0 0 14px rgba(255,214,90,.85),inset 0 1px 0 rgba(255,255,255,.6)'},
        refund:{bg:'linear-gradient(180deg,#2c3a52,#1c2534)', bw:'1.5px', bs:'solid',  bc:'#6b82a6', fg:'#cfe0ff', sh:'inset 0 1px 0 rgba(255,255,255,.12)'},
        off   :{bg:'linear-gradient(180deg,#161b26,#0e1219)', bw:'1.5px', bs:'solid',  bc:'#333c4e', fg:'#5d6980', sh:'none'},
        nosp  :{bg:'linear-gradient(180deg,#161b26,#0e1219)', bw:'1.5px', bs:'dotted', bc:'#8a4a42', fg:'#7a5c58', sh:'none'},
        lock  :{bg:'linear-gradient(180deg,#161b26,#0e1219)', bw:'1.5px', bs:'dashed', bc:'#7a4440', fg:'#7a5c58', sh:'none'}
      };
      var btns=item.querySelectorAll('button');
      for(var i=0;i<btns.length;i++){
        var el=btns[i], cl=el.classList, sk;
        if(cl.contains('ra-b-ready'))       sk=SK.gold;
        else if(cl.contains('ra-b-refund')) sk=SK.refund;
        else if(cl.contains('ra-b-nosp'))  sk=SK.nosp;
        else if(cl.contains('ra-b-lock'))  sk=SK.lock;
        else                               sk=SK.off;
        try{
          var es=el.style;
          es.setProperty('position','relative','important');
          es.setProperty('z-index','3','important');
          es.setProperty('height','28px','important');
          es.setProperty('min-height','28px','important');
          es.setProperty('min-width','0','important');
          es.setProperty('width','100%','important');
          es.setProperty('overflow','visible','important');
          es.setProperty('text-overflow','clip','important');
          es.setProperty('line-height','1','important');
          es.setProperty('display','flex','important');
          es.setProperty('align-items','center','important');
          es.setProperty('justify-content','center','important');
          es.setProperty('font-weight','900','important');
          es.setProperty('font-size','16px','important');
          es.setProperty('border-radius','8px','important');
          es.setProperty('padding','0','important');
          es.setProperty('box-sizing','border-box','important');
          es.setProperty('background',sk.bg,'important');
          es.setProperty('background-image',sk.bg,'important');
          es.setProperty('border-width',sk.bw,'important');
          es.setProperty('border-style',sk.bs,'important');
          es.setProperty('border-color',sk.bc,'important');
          es.setProperty('color',sk.fg,'important');
          es.setProperty('box-shadow',sk.sh,'important');
          es.setProperty('text-shadow','none','important');
          es.setProperty('opacity','1','important');
          es.setProperty('filter','none','important');
        }catch(e2){}
      }
    }catch(e){}
  }

  /* ── v819: SP 안내줄 — 좁은 폭에서 '저장]' 이 줄바꿈/잘리던 문제 ──────
     원문 '보유 SP: 0 · 누적 획득: 0 — 변경 후 [💾 저장]' 은 390px 에서 넘친다.
     숫자와 안내를 분리해 flex-wrap 시킨다(정보 손실 없음). */
  function spPanel(){
    var el = document.getElementById('sk-sp');
    if(!el) return;
    var sp = labSp(), tot = null;
    try{ var s2=spState(); if(s2) tot=+s2.total||0; }catch(e){}
    if(!el.querySelector('.ra-sp-a')){
      el.innerHTML = '<span class="ra-sp-a"></span><span class="ra-sp-b"></span>'
        + '<span class="ra-sp-d"></span><span class="ra-sp-c">변경 후 \uD83D\uDCBE 저장</span>';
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
    var a=el.querySelector('.ra-sp-a'), b=el.querySelector('.ra-sp-b'), d=el.querySelector('.ra-sp-d');
    /* v839: g12 작업본(WSP)이 진실원 — 덮어써서 미저장 변경을 감추지 않는다 */
    var _live = domSpNow(), shown;
    if(_live!=null) shown = _live;
    else {                                   /* v848: 폴백도 총량 기준 — 누적 − 투자합(음수 불가) */
      var spent=0;
      try{ var sk=JSON.parse(localStorage.getItem('ra_skills_v1')||'{}')||{}; for(var k2 in sk){ var lv2=+sk[k2]||0; if(lv2>0) spent += lv2*((window.__raSkillCost?__raSkillCost({tier:(window.__raSkillTier?__raSkillTier(k2):1)}):1)||1); } }catch(e2){ spent=0; }
      shown = Math.max(0, (tot==null?0:tot) - spent);
      if(sp!=null && sp<shown && sp>=0) shown = sp;   /* 저장값이 더 작으면 저장값(음수는 사용하지 않는다) */
      if(sp!=null && sp<0) shown = Math.max(0, shown);
    }
    if(a) a.innerHTML = '보유 SP <b>'+shown+'</b>';
    sp = shown;
    if(b) b.textContent = '\uB204\uC801 '+(tot==null?'0':tot);
    if(d) d.textContent = (shown<1) ? '\u00B7 SP \uBD80\uC871: + \uAC10\uAD11(\uD22C\uC790 \uAC00\uB2A5)' : '';
  }

  function restate(item, d, lv, locked, sp){
    fit(item);
    d  = d  || defOf(item) || {};
    var _dl = domLvOf(item), _ds = domSpNow();
    lv = (_dl !== null) ? _dl : ((lv==null) ? labLv(d.id) : lv);
    sp = (_ds !== null) ? _ds : ((sp==null) ? labSp() : sp);
    var bd = item.querySelector('.ra-sk-badge');
    if(!bd) return;
    /* v839 ★근본★ 게이트 판정의 진실원 = 렌더러가 + 버튼에 걸어둔 disabled.
       g12('이전 티어 Lv2')·g37('계열 누적 4SP')처럼 규칙이 개정될 때마다 g47 이
       규칙을 복제하면 반드시 어긋난다 — 실제로 T5 캡스톤 3장이 '영구 잠금'으로
       오표시됐다(존재하지 않는 하위 티어를 선행으로 계산). */
    var btns = item.querySelectorAll('button'), minus=null, plus=null;
    if(btns.length >= 2){
      minus = btns[0]; plus = btns[1];
      if((minus.textContent||'').trim() === '+'){ var t0=minus; minus=plus; plus=t0; }
    }
    var cost = 1;
    try{ if(typeof window.__raSkillCost==='function'){ var c0=+window.__raSkillCost(d.id); if(c0>0) cost=c0; } }catch(e){}
    var spEnough = (sp === null) ? true : (sp >= cost);
    var canPress = plus ? !plus.disabled : false;
    /* ── v841: 행(Row) 단위 활성화 ────────────────────────────────
       "SP 미투자시에도 해당행(3개)은 활성화로 표시.
        활성화/비활성의 차이는 SP 누적에 따라 해금."
       ⇒ 배지 의미를 '이 칸에 투자했는가'에서 '이 행이 열렸는가'로 바꾼다.
         같은 행의 3칸은 언제나 같은 상태로 묶인다.
         투자 여부는 테두리 밝기(개방=강철청 / 투자=금색)로 따로 보여준다. */
    var tier = d.tier||1;
    var cum  = labCum();
    var need = rowAt(tier);
    var rowOpen = (cum === null) ? true : (cum >= need);
    var txt, cls;
    if(!rowOpen){ txt='비활성'; cls='off'; item.title='누적 SP '+need+' 에서 개방 (현재 '+(cum===null?'?':cum)+')'; }
    else if(lv>=5){ txt='최대 활성화'; cls='mx'; item.title='최대 레벨 — Lv 5/5'; }
    else { txt='활성화'; cls=(lv>0?'on':'open'); item.title=(lv>0?'투자 중 — ':'개방됨 — ')+'Lv '+lv+'/5'; }
    var canNow = rowOpen && (lv < 5) && canPress;
    if(canNow) txt += ' \u25CF';
    bd.textContent = txt;
    bd.className = 'ra-sk-badge ' + cls;
    bd.title = canNow ? '지금 + 로 투자 가능' : item.title;
    item.classList.toggle('ra-off',  !rowOpen);
    item.classList.toggle('ra-open',  rowOpen);   /* v847: 행이 열렸으면 투자 후에도 활성 표시 유지 */
    item.classList.toggle('ra-on',    rowOpen && lv > 0 && lv < 5);
    item.classList.toggle('ra-max',   rowOpen && lv >= 5);
    item.classList.toggle('ra-lock',  false);
    item.classList.toggle('ra-can',   canNow);
    item.dataset.rowOpen = rowOpen ? '1' : '0';
    if(minus && plus){
      minus.classList.remove('ra-b-dis','ra-b-ready','ra-b-nosp','ra-b-lock','ra-b-refund');
      plus.classList.remove('ra-b-dis','ra-b-ready','ra-b-nosp','ra-b-lock','ra-b-refund');
      if(lv<=0) minus.classList.add('ra-b-dis'); else minus.classList.add('ra-b-refund');
      /* v847: 노란 광택 = '구조적으로 더 투자 가능'(행 개방 + 만렙 전). SP 유무로 광택을 끄지 않는다.
         SP 가 모자랄 때는 같은 광택에 ra-b-wait(감광)만 더해 '누를 수 없음'을 정직하게 보여준다. */
      if(!rowOpen) plus.classList.add('ra-b-lock');
      else if(lv>=5) plus.classList.add('ra-b-dis');
      else { plus.classList.add('ra-b-ready'); if(!spEnough||!canPress) plus.classList.add('ra-b-wait'); }
      plus.title = (!rowOpen) ? ('누적 SP '+need+' 에서 개방')
        : (lv>=5 ? '최대 레벨' : (!spEnough ? 'SP 부족 — 지도 클리어로 획득 (투자 가능)' : '투자'));
      minus.title = (lv<=0) ? '투자 없음' : '환불';
    }
    fit(item);   /* v823: 상태 클래스 확정 후 버튼 색 재적용 */
  }

  /* v839: SP 정합 감사 — 누적(total) == 보유(sp) + 투자합(Σ레벨) 이어야 한다.
     어긋나면 화면의 보유/누적/활성화 수치를 신뢰할 수 없다(원인 추적용 공개 API). */
  window.__raSpAudit = function(){
    var st={}, sk={};
    /* v839b: skillsObj() 는 후속 모듈이 캐시/래핑했을 수 있어 감사에 쓰면 0 으로 보인다
       (실측: 저장소엔 {"off1":1} 인데 skillsObj() 는 {} 반환) → 저장소를 직접 판독한다. */
    try{ st=spState()||{}; }catch(e){}
    try{ sk=JSON.parse(localStorage.getItem('ra_skills_v1')||'{}')||{}; }catch(e){}
    var spent=0, lvSum=0;
    /* v881: 소비 SP 는 레벨이 아니라 레벨×비용(T5=2)로 합산해야 불변식이 맞는다 */
    var _skCost=function(id){ try{ for(var i2=0;i2<SKILLS.length;i2++) if(SKILLS[i2].id===id) return (SKILLS[i2].tier||1)>=5?2:1; }catch(e2){} return 1; };
    for(var k in sk) spent += (+sk[k]||0)*_skCost(k);
    var cards=document.querySelectorAll('#sk-grid .sk-item');
    for(var i=0;i<cards.length;i++){ var v=domLvOf(cards[i]); if(v!=null) lvSum+=v; }
    var sp=(+st.sp)||0, total=(+st.total)||0;
    return { sp:sp, total:total, spent:spent, sumLevels:lvSum,
      invariantOk: total === sp + spent, domSp:domSpNow(),
      actCount:(document.getElementById('ra-act-count')||{}).textContent||null };
  };

  function run(){
    var ov = document.getElementById('overlay-skill');
    if(!ov) return;
    var items = ov.querySelectorAll('.sk-item,.tk-item');
    for(var i=0;i<items.length;i++) paint(items[i]);
    /* v826 ★겹침 최종 원인★ 카드 부모 그리드가 grid-template-rows:18px 105px 105px… 로
       행 높이를 105px 고정 → 150px 카드가 45px 씩 다음 카드를 덮어 +/− 버튼을 가렸다.
       부모에 인라인 !important 로 행 높이 자동·상단 정렬을 확정한다. */
    try{
      var seen=[];
      for(var j=0;j<items.length;j++){
        var par=items[j].parentElement;
        if(!par || seen.indexOf(par)>=0) continue;
        seen.push(par);
        par.style.setProperty('grid-auto-rows','auto','important');
        par.style.setProperty('grid-template-rows','none','important');
        par.style.setProperty('align-content','start','important');
        par.style.setProperty('row-gap','8px','important');
        par.style.setProperty('align-items','start','important');
        /* 하단 안내바가 마지막 행 버튼을 덮지 않도록 스크롤 여백 확보 */
        var sc=par.parentElement;
        if(sc) sc.style.setProperty('padding-bottom','110px','important');
      }
    }catch(e){}
    try{ spPanel(); }catch(e){}
    try{ chrome(); }catch(e){}
    try{ relicStates(); }catch(e){}
    try{ decorateLocked(); }catch(e){}
    /* v831: 활성화 연동 — ①보유 SP 패널에 '활성화 n/15' ②미저장 변경이 있으면 저장 버튼 점등 */
    try{
      var n=0, tot=items.length;
      for(var k=0;k<items.length;k++){
        var cs=items[k].className||'';
        if(cs.indexOf('ra-on')>=0 || cs.indexOf('ra-max')>=0 || cs.indexOf('ra-open')>=0) n++;
      }
      var cnt=document.getElementById('ra-act-count');
      if(!cnt){
        var spEl=document.getElementById('sk-sp');
        if(spEl){
          cnt=document.createElement('span'); cnt.id='ra-act-count'; cnt.className='ra-sp-e';
          spEl.appendChild(cnt);
        }
      }
      if(cnt) cnt.textContent='개방 '+n+'/'+tot;   /* v881: 투자 카드 수가 아니라 '개방된 행'의 칸 수임을 명확히 */
      var sv=document.getElementById('btn-skill-save');
      if(sv){
        var dirty=false; for(var dk in DELTA){ if(DELTA[dk]) dirty=true; }
        sv.classList.toggle('ra-dirty', dirty);
      }
    }catch(e){}
    /* SP 0 안내 */
    try{
      var spEl = document.getElementById('sk-sp');
      /* v842: spPanel 이 이미 '· SP 부족: + 감광(.ra-b-wait)' 을 그린다 → 중복 생성 금지 */
      var _dEl = spEl ? spEl.querySelector('.ra-sp-d') : null;
      if(spEl && !spEl.querySelector('.ra-sk-nosp') && !(_dEl && (_dEl.textContent||'').trim())){
        var sp = spNow();
        if(sp !== null && sp < 1){
          var s = document.createElement('span'); s.className='ra-sk-nosp';
          s.textContent = '· SP 부족: + 감광(투자 가능)';   /* v847: 광택 유지 + 감광 — 비활성 아님 */
          spEl.appendChild(s);
        }
      }
    }catch(e){}
  }

  /* v841: '개방됨(Lv0)' 시각 언어 — 비활성(먹색)과 투자 중(금색) 사이의 강철청.
     후순위 스타일 블록으로 붙여 기존 .ra-off/.ra-on 규칙과 충돌하지 않게 한다. */
  function style18(){
    if(document.getElementById('ui-v841-open')) return;
    var st=document.createElement('style'); st.id='ui-v841-open';
    st.textContent =
      'html body .sk-item.ra-open,html body .tk-item.ra-open{'
      + 'border:1.6px solid #8fb0d8 !important;'
      + 'background-image:linear-gradient(180deg,rgba(46,64,94,.62),rgba(18,26,40,.78)) !important;'
      + 'filter:none !important;opacity:1 !important}'
      + 'html body .sk-item.ra-open b,html body .tk-item.ra-open b{color:#eaf2ff !important}'
      + 'html body .sk-item.ra-open small,html body .tk-item.ra-open small{color:#b3c5e0 !important}'
      + 'html body .sk-item.ra-open .sk-lv,html body .tk-item.ra-open .sk-lv{color:#cfe0f7 !important}'
      + 'html body .sk-item.ra-open .ra-sk-veil,html body .tk-item.ra-open .ra-sk-veil{display:none !important}'
      + 'html body .sk-item.ra-open .ra-sk-wm,html body .tk-item.ra-open .ra-sk-wm{opacity:.15 !important;filter:none !important}'
      + 'html body .sk-item.ra-open .ra-sk-ic,html body .tk-item.ra-open .ra-sk-ic{filter:none !important;opacity:1 !important}'
      + 'html body .ra-sk.ra-open .ra-sk-badge.open{color:#d6e6ff !important;border-color:#6f8cb8 !important;'
      + 'background:rgba(18,30,48,.92) !important}'
      + 'html body .sk-item.ra-on,html body .tk-item.ra-on{'
      + 'border-color:#e8c274 !important;filter:none !important;opacity:1 !important;'
      + 'background-image:linear-gradient(180deg,rgba(64,52,26,.55),rgba(22,18,12,.82)) !important}'
      + 'html body .sk-item.ra-on .ra-sk-badge.on,html body .tk-item.ra-on .ra-sk-badge.on{'
      + 'color:#ffe6a8 !important;border-color:#c8a45a !important;background:rgba(34,26,10,.94) !important}'
      + 'html body .sk-item button.ra-b-ready.ra-b-wait,html body .tk-item button.ra-b-ready.ra-b-wait{'
      + 'background:linear-gradient(180deg,rgba(52,38,6,.95),rgba(26,18,3,.95)) !important;'
      + 'border-color:#6b5518 !important;color:#8b7434 !important;'
      + 'box-shadow:0 0 4px rgba(255,179,0,.14) !important;'
      + 'opacity:.9 !important;filter:saturate(.7) !important;cursor:not-allowed !important}';
    (document.body||document.head).appendChild(st);
  }
  /* v843: 잠금 타일은 전이·애니메이션을 '없음'으로 — 값이 한 번이라도 다시 쓰여도
     테두리가 밝아졌다 어두워지는 애니메이션이 생기지 않는다. */
  function style19(){
    if(document.getElementById('ui-v843-lockstill')) return;
    var st=document.createElement('style'); st.id='ui-v843-lockstill';
    st.textContent =
      'html body .t-btn.ra-locked,html body .ra-dbtn.ra-locked{'
      + 'transition:none !important;animation:none !important;'
      + 'will-change:auto !important}'
      + 'html body .t-btn.ra-locked::after,html body .ra-dbtn.ra-locked::after{animation:none !important}'
      + 'html body .t-btn.ra-locked::before,html body .ra-dbtn.ra-locked::before{animation:none !important}';
    (document.body||document.head).appendChild(st);
  }
  style19();

  style18();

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
      /* v839: 비활성=실선 / 잠금=점선 — 둘 다 점선이라 '잠김'으로 오독되던 문제 */
      + 'html body .sk-item.ra-off,html body .tk-item.ra-off{border-style:solid !important;border-color:rgba(110,125,155,.5) !important;'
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

  /* ── v820: +/- 버튼 가시성 ──────────────────────────────────────────
     판독: "버튼이 카드 하단에 걸려 10~20%만 보이고 기호가 보이지 않는다"
     실측 원인: 카드 min-height 136px 에 콘텐츠(헤더25+이름+설명+Lv+버튼26)가
     들어가 1px 여유 → overflow:hidden 이 버튼 하단을 잘라냈다.
     g12 인라인 text-overflow:ellipsis 까지 겹쳐 +/- 기호가 사라졌다. */
  function style5(){
    if(document.getElementById('ui-v820-lab')) return;
    var st=document.createElement('style'); st.id='ui-v820-lab';
    st.textContent =
      'html body .sk-item,html body .tk-item{min-height:150px !important;height:auto !important}'
      + 'html body .sk-item .tk-btns,html body .tk-item .tk-btns{display:grid !important;'
      + 'grid-template-columns:1fr 1fr !important;gap:4px !important;margin-top:6px !important;'
      + 'flex:0 0 auto !important;width:100% !important}'
      + 'html body .sk-item button,html body .tk-item button{height:28px !important;min-height:28px !important;'
      + 'font-size:16px !important;font-weight:900 !important;overflow:visible !important;'
      + 'text-overflow:clip !important;display:flex !important;align-items:center !important;'
      + 'justify-content:center !important;line-height:1 !important;padding:0 !important}'
      /* 할 수 있는 + 는 확실히 밝게, 없는 − 는 어둡게 — 대비를 크게 벌린다 */
      + 'html body .sk-item button.ra-b-ready,html body .tk-item button.ra-b-ready{'
      + 'background:linear-gradient(180deg,#7a5a12,#3a2a06) !important;border:1px solid #ffc63a !important;'
      + 'color:#ffe9a8 !important;box-shadow:0 0 10px rgba(255,198,58,.55),inset 0 1px 0 rgba(255,255,255,.2) !important}'
      + 'html body .sk-item button.ra-b-nosp,html body .tk-item button.ra-b-nosp{'
      + 'background:linear-gradient(180deg,#3a1c1c,#22100f) !important;border:1px solid #c9635b !important;'
      + 'color:#f0a49b !important}'
      + 'html body .sk-item button.ra-b-dis,html body .tk-item button.ra-b-dis{'
      + 'background:linear-gradient(180deg,#232d42,#161d2c) !important;border:1px solid #3d4a63 !important;'
      + 'color:#7f8ea8 !important;opacity:1 !important}'
      + 'html body .sk-item button.ra-b-lock,html body .tk-item button.ra-b-lock{'
      + 'background:linear-gradient(180deg,#33181a,#1e0f10) !important;border:1px dashed #a04a44 !important;'
      + 'color:#c08680 !important;opacity:1 !important}';
    (document.body||document.head).appendChild(st);
  }
  style5();

  /* ── v821: +/- 버튼 실가시성 확보 ────────────────────────────────────
     판독 3건 중 2건이 "버튼이 아예 렌더링되지 않았다"고 판정.
     DOM 실측으로는 42x28 에 배경 그라데이션까지 있는데도 안 보인 이유 =
     버튼 배경(#232d42)이 카드 배경(#0d1526)과 밝기가 거의 같고 테두리가 1px.
     ⇒ 테두리 두께·밝기·내부 하이라이트를 올려 배경과 확실히 분리한다. */
  function style6(){
    if(document.getElementById('ui-v821-lab')) return;
    var st=document.createElement('style'); st.id='ui-v821-lab';
    st.textContent =
      'html body .sk-item button,html body .tk-item button{border-width:2px !important;border-style:solid !important;'
      + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 2px 4px rgba(0,0,0,.6) !important;'
      + 'text-shadow:0 1px 2px rgba(0,0,0,.8) !important}'
      /* 누를 수 있는 + : 금색 */
      + 'html body .sk-item button.ra-b-ready,html body .tk-item button.ra-b-ready{'
      + 'background:linear-gradient(180deg,#8a6a1a,#4a3308) !important;border-color:#ffd24a !important;'
      + 'color:#fff6cf !important;box-shadow:0 0 12px rgba(255,210,74,.65),inset 0 1px 0 rgba(255,255,255,.35) !important}'
      /* 누를 수 없는 + (SP 부족) : 붉은 */
      + 'html body .sk-item button.ra-b-nosp,html body .tk-item button.ra-b-nosp{'
      + 'background:linear-gradient(180deg,#5a2a26,#2c1413) !important;border-color:#e0796e !important;color:#ffbdb4 !important}'
      /* 잠금 */
      + 'html body .sk-item button.ra-b-lock,html body .tk-item button.ra-b-lock{'
      + 'background:linear-gradient(180deg,#4a2224,#281114) !important;border-style:dashed !important;'
      + 'border-color:#d1736a !important;color:#f0a79f !important}'
      /* 기본/비활성 : 밝은 회청 + 뚜렷한 테두리 */
      + 'html body .sk-item button,html body .tk-item button,'
      + 'html body .sk-item button.ra-b-dis,html body .tk-item button.ra-b-dis{'
      + 'background:linear-gradient(180deg,#3d4c6b,#222c40) !important;border-color:#8fa3c4 !important;'
      + 'color:#e8f0ff !important;opacity:1 !important}'
      /* Lv 표기를 버튼에서 떼어 우측 정렬 */
      + 'html body .sk-item .sk-lv,html body .tk-item .sk-lv{margin:2px 0 4px auto !important;'
      + 'display:block !important;text-align:right !important;font-size:10.5px !important}'
      /* 하단 안내(foot)가 마지막 카드 Lv 를 덮지 않게 */
      + 'html body #overlay-skill .rpanel{padding-bottom:10px !important}'
      + 'html body .sk-col,html body .tk-col{padding-bottom:6px !important}'
      + 'html body #sk-foot2,html body .sk-foot{position:relative !important;z-index:6 !important;'
      + 'background:linear-gradient(180deg,rgba(10,16,28,0),rgba(10,16,28,.96) 30%) !important}';
    (document.body||document.head).appendChild(st);
  }
  style6();

  /* ── v822: 버튼을 '밝은 컨트롤'로 확정 ──────────────────────────────
     픽셀 실측 결과 버튼 내부와 카드 배경의 밝기 차가 5.6~10 에 불과했다
     (카드 #0d1526 ≈ L20 vs 버튼 #3d4c6b ≈ L60 인데, 그라데이션 하단이
     어두워 평균이 내려앉음). 버튼을 확실히 밝은 채움 + 굵은 밝은 테두리로
     바꿔 카드 배경과 최소 25 이상 벌린다. */
  function style7(){
    if(document.getElementById('ui-v822-lab')) return;
    var st=document.createElement('style'); st.id='ui-v822-lab';
    st.textContent =
      'html body .sk-item button,html body .tk-item button{'
      + 'background:linear-gradient(180deg,#5a6d92,#3d4a63) !important;'
      + 'border:2px solid #b6c6e2 !important;color:#f2f7ff !important;'
      + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 2px 5px rgba(0,0,0,.6) !important}'
      + 'html body .sk-item button.ra-b-dis,html body .tk-item button.ra-b-dis{'
      + 'background:linear-gradient(180deg,#57698c,#3a4760) !important;'
      + 'border-color:#aebfdd !important;color:#eef4ff !important;opacity:1 !important}'
      + 'html body .sk-item button.ra-b-ready,html body .tk-item button.ra-b-ready{'
      + 'background:linear-gradient(180deg,#efc44e,#b4881b) !important;'
      + 'border-color:#fff0b0 !important;color:#2b1c00 !important;'
      + 'box-shadow:0 0 14px rgba(255,214,90,.8),inset 0 1px 0 rgba(255,255,255,.55) !important;'
      + 'text-shadow:none !important}'
      + 'html body .sk-item button.ra-b-nosp,html body .tk-item button.ra-b-nosp{'
      + 'background:linear-gradient(180deg,#9a5049,#63302b) !important;'
      + 'border-color:#ffb0a3 !important;color:#ffeae5 !important}'
      + 'html body .sk-item button.ra-b-lock,html body .tk-item button.ra-b-lock{'
      + 'background:linear-gradient(180deg,#744045,#4a2529) !important;'
      + 'border:2px dashed #ffa196 !important;color:#ffe4df !important}';
    (document.body||document.head).appendChild(st);
  }
  style7();

  /* ── v825 ★겹침 최종 원인★ ─────────────────────────────────────────
     columns(.sk-col) 이 grid 이고 행 높이가 110px 로 고정돼 있었다.
     카드가 150px 로 커지자 40px 씩 다음 카드와 겹쳐, 아래 카드가
     위 카드의 +/− 버튼을 덮었다(요소 겹침 실측: y162+150 vs y272).
     열을 flex column 으로 바꿔 카드 높이에 맞춰 흐르게 한다. */
  function style8(){
    if(document.getElementById('ui-v825-lab')) return;
    var st=document.createElement('style'); st.id='ui-v825-lab';
    st.textContent =
      'html body #overlay-skill .sk-col,html body #overlay-skill .tk-col{'
      + 'display:flex !important;flex-direction:column !important;gap:8px !important;'
      + 'grid-auto-rows:auto !important;grid-template-rows:none !important;min-width:0 !important}'
      + 'html body #overlay-skill .sk-item,html body #overlay-skill .tk-item{'
      + 'margin:0 !important;flex:0 0 auto !important;width:100% !important}'
      + 'html body #overlay-skill .sk-box,html body #overlay-skill .tk-box{'
      + 'align-items:flex-start !important}';
    (document.body||document.head).appendChild(st);
  }
  style8();

  /* ── v828: 비활성 흐림 + 계열 배경 아트 + 버튼 아트 ─────────────────
     사용자 지시: "비활성은 흐리게 표현, 각 전술 배경 및 + - 버튼 디자인도
     아트그래픽 적용 검토"
     · 흐림: 카드 내용 위에 베일을 덮고(배지·버튼은 위층), 카드 배경을
       어둡게/저채도로 내린다. '활성'은 계열 색으로 밝게 살린다.
     · 배경 아트: 계열 대표 아이콘을 큰 반투명 문양으로 + 대각 텍스처
       + 계열색 상단 광. 카드마다 같은 계열 색으로 통일.
     · 버튼 아트: 금속 베벨(상단 하이라이트·하단 음영) + 광택 시트 +
       이중 테두리 느낌의 box-shadow. */
  function style9(){
    if(document.getElementById('ui-v828-lab')) return;
    var st=document.createElement('style'); st.id='ui-v828-lab';
    st.textContent =
      /* 워터마크 */
      'html body .ra-sk-wm{position:absolute !important;right:0 !important;bottom:0 !important;'
      + 'width:64px !important;height:64px !important;object-fit:contain !important;opacity:.13 !important;'
      + 'filter:grayscale(.2) !important;pointer-events:none !important;z-index:0 !important}'
      + 'html body .ra-sk.ra-on .ra-sk-wm{opacity:.2 !important}'
      + 'html body .ra-sk.ra-max .ra-sk-wm{opacity:.16 !important;filter:none !important}'
      + 'html body .ra-sk.ra-off .ra-sk-wm{opacity:.08 !important}'
      /* 베일(비활성/잠금에만) */
      + 'html body .ra-sk-veil{display:none;position:absolute !important;left:0 !important;right:0 !important;'
      + 'top:19px !important;bottom:0 !important;pointer-events:none !important;z-index:2 !important;'
      + 'border-radius:0 0 10px 10px !important}'
      + 'html body .ra-sk.ra-off .ra-sk-veil{display:block !important;'
      + 'background:linear-gradient(180deg,rgba(6,10,18,.52),rgba(6,10,18,.62)) !important}'
      + 'html body .ra-sk.ra-lock .ra-sk-veil{display:block !important;'
      + 'background:linear-gradient(180deg,rgba(30,6,8,.56),rgba(10,3,4,.66)) !important}'
      /* 카드 배경 — 계열색을 쓰되 상태별로 밝기를 확실히 벌린다 */
      + 'html body .sk-item.ra-sk,html body .tk-item.ra-sk{'
      + 'background-image:radial-gradient(120% 80% at 88% 112%,var(--ra-sk-col,#8fa3c8),transparent 62%),'
      + 'repeating-linear-gradient(135deg,rgba(255,255,255,.035) 0 3px,transparent 3px 9px),'
      + 'linear-gradient(165deg,rgba(30,42,68,.97),rgba(11,17,29,.99)) !important;'
      + 'background-color:#0b1121 !important}'
      /* 비활성: 어둡게 + 채도 저하 + 점선 프레임 */
      + 'html body .sk-item.ra-off,html body .tk-item.ra-off{'
      + 'background-image:repeating-linear-gradient(135deg,rgba(255,255,255,.022) 0 3px,transparent 3px 9px),'
      + 'linear-gradient(165deg,rgba(19,24,36,.98),rgba(8,11,18,.99)) !important;'
      + 'border-color:rgba(96,108,132,.55) !important;border-style:solid !important;'
      + 'filter:grayscale(.4) brightness(.98) !important}'
      + 'html body .sk-item.ra-off b,html body .tk-item.ra-off b{color:#93a0b8 !important}'
      + 'html body .sk-item.ra-off small,html body .tk-item.ra-off small{color:#71809a !important}'
      + 'html body .sk-item.ra-off .sk-lv,html body .tk-item.ra-off .sk-lv{color:#8b99b2 !important}'
      + 'html body .sk-item.ra-off .ra-sk-ic,html body .tk-item.ra-off .ra-sk-ic{'
      + 'filter:grayscale(.72) brightness(.72) !important;box-shadow:0 0 0 1.5px rgba(255,255,255,.06) !important}'
      /* 활성: 계열색으로 밝게 살린다 */
      + 'html body .sk-item.ra-on,html body .tk-item.ra-on{'
      + 'border-color:var(--ra-sk-col,#8fa3c8) !important;'
      + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 0 13px rgba(120,180,255,.3),0 2px 7px rgba(0,0,0,.55) !important}'
      + 'html body .sk-item.ra-on .ra-sk-ic,html body .tk-item.ra-on .ra-sk-ic{'
      + 'box-shadow:0 0 0 1.5px var(--ra-sk-col,#8fa3c8),0 0 8px rgba(150,200,255,.5) !important}'
      + 'html body .sk-item.ra-on b,html body .tk-item.ra-on b{color:#ffffff !important}'
      /* 최대: 금장 */
      + 'html body .sk-item.ra-max,html body .tk-item.ra-max{'
      + 'background-image:radial-gradient(120% 80% at 88% 112%,#ffd75e,transparent 60%),'
      + 'repeating-linear-gradient(135deg,rgba(255,220,120,.05) 0 3px,transparent 3px 9px),'
      + 'linear-gradient(165deg,rgba(56,45,16,.97),rgba(18,14,6,.99)) !important;'
      + 'border-color:#e8c45a !important;'
      + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 0 16px rgba(255,215,94,.5),0 2px 7px rgba(0,0,0,.55) !important}'
      /* ── 버튼 아트(금속 베벨) ── */
      + 'html body .sk-item button::before,html body .tk-item button::before{'
      + 'content:"" !important;position:absolute !important;left:1px !important;right:1px !important;top:1px !important;'
      + 'height:46% !important;border-radius:7px 7px 4px 4px !important;pointer-events:none !important;'
      + 'background:linear-gradient(180deg,rgba(255,255,255,.34),rgba(255,255,255,0)) !important}'
      + 'html body .sk-item button,html body .tk-item button{'
      + 'border-width:2px !important;border-style:solid !important;'
      + 'box-shadow:inset 0 -2px 3px rgba(0,0,0,.45),0 2px 4px rgba(0,0,0,.6) !important;'
      + 'font-family:Jua,sans-serif !important;letter-spacing:0 !important}'
      + 'html body .sk-item button.ra-b-ready,html body .tk-item button.ra-b-ready{'
      + 'box-shadow:inset 0 -2px 3px rgba(90,60,0,.5),inset 0 2px 0 rgba(255,255,255,.5),0 0 12px rgba(255,214,90,.7) !important}'
      + 'html body .sk-item button.ra-b-nosp,html body .tk-item button.ra-b-nosp{'
      + 'box-shadow:inset 0 -2px 3px rgba(0,0,0,.5),0 1px 3px rgba(0,0,0,.6) !important}'
      + 'html body .sk-item button.ra-b-lock,html body .tk-item button.ra-b-lock{'
      + 'box-shadow:inset 0 -2px 3px rgba(0,0,0,.5) !important}';
    (document.body||document.head).appendChild(st);
  }
  style9();

  /* ── v830: 비활성 카드 버튼 톤다운 ─────────────────────────────────── */
  function style10(){
    if(document.getElementById('ui-v830-lab')) return;
    var st=document.createElement('style'); st.id='ui-v830-lab';
    st.textContent =
      'html body .sk-item.ra-off button::before,html body .tk-item.ra-off button::before,'
      + 'html body .sk-item.ra-lock button::before,html body .tk-item.ra-lock button::before{opacity:.45 !important}'
      + 'html body .sk-item.ra-off button,html body .tk-item.ra-off button,'
      + 'html body .sk-item.ra-lock button,html body .tk-item.ra-lock button{'
      + 'text-shadow:none !important;font-weight:700 !important}'
      /* 투자 가능한 + 는 비활성 카드에서도 금색 유지 */
      + 'html body .sk-item.ra-off button.ra-b-ready,html body .tk-item.ra-off button.ra-b-ready{'
      + 'background:linear-gradient(180deg,#f2c94f,#b4881b) !important;border:2px solid #fff1b8 !important;'
      + 'color:#2b1c00 !important;box-shadow:0 0 12px rgba(255,214,90,.8),inset 0 1px 0 rgba(255,255,255,.55) !important}'
      + 'html body .ra-sp-d{color:#ff9d9d !important;font-weight:700 !important;white-space:nowrap !important}'
      + 'html body .ra-sp-a b{color:#ffd75e !important}';
    (document.body||document.head).appendChild(st);
  }
  style10();

  /* ── v831: 활성화 상태를 '배경'으로도 드러낸다 + 연동 요소 ────────────
     지시: "활성화시 문구도 활성화로 변경, 배경도 활성화 필요, 활성화와
            연동되는 것 점검 후 반영"
     · 활성화 카드: 계열색이 카드 전체에 은은하게 배어나는 배경 + 상단 광
     · 연동: Lv 표기·설명·티어 라벨·워터마크·아이콘 링·저장 버튼·카운터 */
  function style11(){
    if(document.getElementById('ui-v831-lab')) return;
    var st=document.createElement('style'); st.id='ui-v831-lab';
    st.textContent =
      /* 활성화 배경 — 계열색 워시 + 위쪽 하이라이트 (비활성과 확실히 다른 밝기) */
      'html body .sk-item.ra-on,html body .tk-item.ra-on{'
      + 'background-image:radial-gradient(115% 95% at 80% 108%,var(--ra-sk-col,#8fa3c8),transparent 68%),'
      + 'linear-gradient(180deg,rgba(255,255,255,.10),rgba(255,255,255,0) 42%),'
      + 'linear-gradient(170deg,rgba(46,62,96,.98),rgba(20,29,48,.99)) !important;'
      + 'background-color:#1b2740 !important}'
      + 'html body .sk-item.ra-on .ra-sk-wm,html body .tk-item.ra-on .ra-sk-wm{opacity:.22 !important;filter:none !important}'
      + 'html body .sk-item.ra-on .sk-lv,html body .tk-item.ra-on .sk-lv{color:#bdf3c9 !important;'
      + 'text-shadow:0 0 6px rgba(120,240,160,.45) !important}'
      + 'html body .sk-item.ra-on small,html body .tk-item.ra-on small{color:#b9c9e4 !important}'
      + 'html body .sk-item.ra-on .ra-sk-tier,html body .tk-item.ra-on .ra-sk-tier{'
      + 'color:#d6e4ff !important;opacity:1 !important}'
      + 'html body .sk-item.ra-on .ra-sk-badge.on,html body .tk-item.ra-on .ra-sk-badge.on{'
      + 'background:#4fd07a !important;color:#0b1c11 !important;border-color:#8bf0b0 !important;'
      + 'box-shadow:0 0 9px rgba(79,208,122,.7) !important}'
      /* 최대 활성화 — 금장 */
      + 'html body .sk-item.ra-max,html body .tk-item.ra-max{'
      + 'background-image:radial-gradient(115% 95% at 80% 108%,#ffd75e,transparent 66%),'
      + 'linear-gradient(180deg,rgba(255,236,170,.16),rgba(255,236,170,0) 44%),'
      + 'linear-gradient(170deg,rgba(72,58,20,.98),rgba(26,20,8,.99)) !important;'
      + 'background-color:#3a2d10 !important}'
      + 'html body .sk-item.ra-max .sk-lv,html body .tk-item.ra-max .sk-lv{'
      + 'color:#ffe9a8 !important;text-shadow:0 0 7px rgba(255,215,94,.55) !important}'
      + 'html body .sk-item.ra-max small,html body .tk-item.ra-max small{color:#e0cfa2 !important}'
      + 'html body .sk-item.ra-max .ra-sk-tier,html body .tk-item.ra-max .ra-sk-tier{color:#ffe9a8 !important}'
      + 'html body .sk-item.ra-max .ra-sk-badge.mx,html body .tk-item.ra-max .ra-sk-badge.mx{'
      + 'background:#ffd75e !important;color:#2a1e00 !important;border-color:#fff3c0 !important;'
      + 'box-shadow:0 0 10px rgba(255,215,94,.75) !important}'
      /* 활성화 카운터 */
      + 'html body .ra-sp-e{color:#7ee0a0 !important;font-weight:800 !important;white-space:nowrap !important;'
      + 'border-left:1px solid rgba(126,224,160,.35) !important;padding-left:8px !important}'
      /* 미저장 변경 → 저장 버튼 점등 */
      + 'html body #btn-skill-save.ra-dirty{background:linear-gradient(180deg,#ffcf4d,#c9921a) !important;'
      + 'color:#2b1c00 !important;border-color:#ffe9a8 !important;'
      + 'box-shadow:0 0 12px rgba(255,207,77,.75) !important;'
      + 'animation:raSavePulse 1.5s ease-in-out infinite !important}'
      + '@keyframes raSavePulse{0%,100%{box-shadow:0 0 8px rgba(255,207,77,.5)}50%{box-shadow:0 0 16px rgba(255,207,77,.95)}}';
    (document.body||document.head).appendChild(st);
  }
  style11();

  /* ── v832: 스크롤을 '덱 선택 화면'과 동일한 전체화면 스크롤로 ─────────
     지시: "스크롤은 덱선택화면과 동일하게 전체화면을 스크롤하도록 구현"
     덱 선택은  #screen-title{height:100%; overflow-y:auto} — 화면 전체가 스크롤된다.
     전술 연구소는 g10 의 `.rpanel{max-height:88dvh; overflow-y:auto}` 때문에
     모달 '안쪽'만 스크롤됐고, 상단 제목/SP 줄이 붙박이로 자리를 차지해
     카드 가시 영역이 좁았다(첨부 화면 지적).
     ⇒ 오버레이를 스크롤 컨테이너로 승격하고, 패널의 높이 제한을 없앤 뒤,
       하단 버튼 줄은 덱 편성처럼 sticky 로 붙인다. */
  function style12(){
    if(document.getElementById('ui-v832-lab')) return;
    var st=document.createElement('style'); st.id='ui-v832-lab';
    st.textContent =
      /* 오버레이 = 전체화면 스크롤 컨테이너 */
      'html body #overlay-skill{display:flex !important;flex-direction:column !important;'
      + 'align-items:center !important;justify-content:flex-start !important;'
      + 'overflow-y:auto !important;overflow-x:hidden !important;'
      + '-webkit-overflow-scrolling:touch !important;overscroll-behavior:contain !important;'
      + 'padding:calc(env(safe-area-inset-top,0px) + 10px) 10px calc(env(safe-area-inset-bottom,0px) + 18px) !important;'
      + 'box-sizing:border-box !important}'
      + 'html body #overlay-skill.hidden{display:none !important}'
      /* 패널 높이 제한 해제 — 내용 전체가 오버레이 안에서 흐른다 */
      + 'html body #overlay-skill .rpanel{max-height:none !important;height:auto !important;'
      + 'overflow:visible !important;flex:0 0 auto !important;width:min(100%,660px) !important;'
      + 'margin:0 auto !important;padding-bottom:6px !important;box-sizing:border-box !important}'
      /* 스크롤 영역(카드 목록)도 자체 스크롤 없이 */
      + 'html body #overlay-skill #sk-grid{overflow:visible !important;max-height:none !important;'
      + 'flex:0 0 auto !important}'
      /* 하단 버튼 — 덱 편성처럼 sticky 로 화면 하단에 붙인다 */
      + 'html body #overlay-skill #sk-foot2,html body #overlay-skill .sk-foot{'
      + 'position:sticky !important;bottom:0 !important;z-index:9 !important;'
      + 'display:grid !important;grid-template-columns:repeat(3,1fr) !important;gap:8px !important;'
      + 'width:100% !important;padding:8px 0 calc(6px + env(safe-area-inset-bottom,0px)) !important;'
      + 'margin-top:8px !important;background:linear-gradient(180deg,rgba(10,16,28,.72),rgba(8,13,23,.97) 45%) !important;'
      + 'border-top:1px solid rgba(255,255,255,.07) !important;box-sizing:border-box !important}'
      /* 스크롤바 숨김(덱 선택과 동일한 인상) */
      + 'html body #overlay-skill{scrollbar-width:none !important}'
      + 'html body #overlay-skill::-webkit-scrollbar{width:0 !important;height:0 !important}';
    (document.body||document.head).appendChild(st);
  }
  style12();

  /* ── v833: 하단 고정 바가 반투명이라 뒤 카드가 비쳤다(판독 지적) ───── */
  function style13(){
    if(document.getElementById('ui-v833-lab')) return;
    var st=document.createElement('style'); st.id='ui-v833-lab';
    st.textContent =
      'html body #overlay-skill #sk-foot2,html body #overlay-skill .sk-foot{'
      + 'background:#0a1120 !important;'
      + 'box-shadow:0 -8px 18px rgba(4,8,16,.95),0 -1px 0 rgba(255,255,255,.09) !important;'
      + 'padding:9px 0 calc(8px + env(safe-area-inset-bottom,0px)) !important}'
      /* 고정 바 바로 위에 여백을 줘 마지막 카드가 바에 붙지 않게 */
      + 'html body #overlay-skill .rpanel{padding-bottom:14px !important}';
    (document.body||document.head).appendChild(st);
  }
  style13();

  /* ── v834 ★하단 바가 화면 끝에 붙지 않던 문제★ ───────────────────────
     실측: sticky 바의 bottom 이 791px 인데 뷰포트는 844px → 53px 틈이 생겨
     그 사이로 스크롤된 카드가 비쳤다(판독이 "바가 투명하다"고 본 실제 정체).
     원인 = 오버레이(scroll container)의 padding-bottom + safe-area 패딩.
     ⇒ 오버레이 하단 패딩을 0 으로, 바를 bottom:0 에 정확히 붙이고,
       바 자체가 safe-area 를 흡수하게 한다. */
  function style14(){
    if(document.getElementById('ui-v834-lab')) return;
    var st=document.createElement('style'); st.id='ui-v834-lab';
    st.textContent =
      'html body #overlay-skill{padding-bottom:0 !important}'
      + 'html body #overlay-skill #sk-foot2,html body #overlay-skill .sk-foot{'
      + 'bottom:0 !important;margin:0 !important;border-radius:0 !important;'
      + 'padding:9px 2px calc(9px + env(safe-area-inset-bottom,0px)) !important}'
      + 'html body #overlay-skill .rpanel{padding-bottom:18px !important}';
    (document.body||document.head).appendChild(st);
  }
  style14();

  /* ── v835 ★sticky 는 전체 스크롤에서 화면 끝에 못 붙는다★ ────────────
     실측: 스크롤 0 일 때 bottom 844, scrollTop>0 이면 792 로 떠올랐다.
     sticky 는 '스크롤 컨테이너의 padding box' 안에서만 고정되므로,
     전체화면 스크롤 구조에서는 바가 콘텐츠와 함께 올라가 버린다.
     ⇒ position:fixed 로 뷰포트 하단에 고정하고, 그 높이만큼 오버레이 하단에
       여백을 줘 마지막 카드가 바에 가리지 않게 한다. */
  function style15(){
    if(document.getElementById('ui-v835-lab')) return;
    var st=document.createElement('style'); st.id='ui-v835-lab';
    st.textContent =
      'html body #overlay-skill{padding-bottom:calc(84px + env(safe-area-inset-bottom,0px)) !important}'
      + 'html body #overlay-skill #sk-foot2,html body #overlay-skill .sk-foot{'
      + 'position:fixed !important;left:50% !important;right:auto !important;'
      + 'transform:translateX(-50%) !important;bottom:0 !important;top:auto !important;'
      + 'width:min(100%,660px) !important;max-width:100% !important;'
      + 'display:grid !important;grid-template-columns:repeat(3,1fr) !important;gap:8px !important;'
      + 'margin:0 !important;border-radius:0 !important;z-index:60 !important;'
      + 'padding:9px 8px calc(9px + env(safe-area-inset-bottom,0px)) !important;'
      + 'background:#0a1120 !important;'
      + 'box-shadow:0 -8px 20px rgba(2,5,12,.95),0 -1px 0 rgba(255,255,255,.09) !important;'
      + 'box-sizing:border-box !important}'
      /* 오버레이가 숨겨지면 바도 숨는다 */
      + 'html body #overlay-skill.hidden #sk-foot2,html body #overlay-skill.hidden .sk-foot{display:none !important}';
    (document.body||document.head).appendChild(st);
  }
  style15();

  /* ── v836: 활성/비활성 4단 언어 + 범례 + 버전칩 겹침 제거 ────────── */
  function style16(){
    if(document.getElementById('ui-v836-lab')) return;
    var st=document.createElement('style'); st.id='ui-v836-lab';
    st.textContent =
      'html body .sk-item button.ra-b-refund,html body .tk-item button.ra-b-refund{'
      + 'border-style:solid !important;opacity:1 !important}'
      + 'html body .sk-item button.ra-b-dis,html body .tk-item button.ra-b-dis{border-style:solid !important}'
      + 'html body .sk-item button.ra-b-nosp,html body .tk-item button.ra-b-nosp{border-style:dotted !important}'
      + 'html body .sk-item button.ra-b-lock,html body .tk-item button.ra-b-lock{border-style:dashed !important}'
      /* 범례 */
      + 'html body .ra-legend{display:inline-flex;flex-wrap:wrap;align-items:center;gap:2px 8px;'
      + 'font-size:9px;font-weight:700;color:#8fa0bd;white-space:nowrap}'
      + 'html body .ra-legend i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:3px;'
      + 'vertical-align:-1px;border:1px solid}'
      + 'html body .ra-legend .g{background:#d8a92e;border-color:#fff1b8}'
      + 'html body .ra-legend .r{background:#26324a;border-color:#6b82a6}'
      + 'html body .ra-legend .o{background:#141a24;border-color:#333c4e}'
      + 'html body .ra-legend .k{background:#141a24;border-color:#7a4440;border-style:dashed}'
      /* 투자 가능 표시 점 */
      + 'html body .ra-sk-badge.off{position:relative !important}'
      + 'html body .ra-sk.ra-can .ra-sk-badge{color:#ffe9a8 !important;border-color:#c9a227 !important}'
      + 'html body .ra-sk.ra-can .ra-sk-badge::after{content:"";position:absolute;right:-2px;top:-2px;'
      + 'width:5px;height:5px;border-radius:50%;background:#ffd75e;box-shadow:0 0 5px #ffd75e}'
      /* 버전칩 — 오버레이가 열리면 숨긴다(저장 버튼 침범 499px² 제거) */
      + 'html body #verchip.ra-hide{display:none !important}';
    (document.body||document.head).appendChild(st);
  }
  style16();

  /* ══ Phase 2 (v838): 잠금 맵 타일 · 유물 패널 4단 언어 ══════════════
     v836 설계서(docs/active-inactive-plan-v836.md)의 Phase 2.
     · 잠금 맵 타일: '누를 수 있는 것처럼' 보이던 문제 → 점선 + 저채도 + 금지 커서.
       단 클릭은 남겨 둔다(왜 잠겼는지 토스트를 주는 기존 동작 보존).
     · 유물 패널: 잠금 / 착용 중 / 착용 가능 / 칸 부족 4상태를 같은 언어로. */
  function style17(){
    if(document.getElementById('ui-v838-p2')) return;
    var st=document.createElement('style'); st.id='ui-v838-p2';
    st.textContent =
      /* ── 잠금 맵 타일 ── */
      'html body #app .theme-row .t-btn.ra-locked{'
      + 'border:1.5px dashed rgba(180,120,110,.6) !important;'
      + 'filter:grayscale(.85) brightness(.62) !important;'
      + 'cursor:not-allowed !important;position:relative !important}'
      + 'html body #app .theme-row .t-btn.ra-locked::after{'
      + 'content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;'
      + 'background:repeating-linear-gradient(45deg,rgba(0,0,0,.18) 0 5px,transparent 5px 10px) !important}'
      + 'html body #app .theme-row .t-btn.ra-locked small{color:#c9a89c !important;opacity:.95 !important}'
      + 'html body #app .theme-row .t-btn.ra-locked:hover,'
      + 'html body #app .theme-row .t-btn.ra-locked:active{'
      + 'filter:grayscale(.85) brightness(.62) !important;transform:none !important}'
      /* ── 잠금 난이도 버튼 ── */
      + 'html body .ra-dbtn.ra-locked{border:1.5px dashed rgba(180,120,110,.6) !important;'
      + 'cursor:not-allowed !important;position:relative !important}'
      /* ── 유물 패널 ── */
      + 'html body #overlay-relic .rli{position:relative !important;border-radius:12px !important}'
      + 'html body #overlay-relic .rli.lock{'
      + 'border:1.5px dashed rgba(180,120,110,.62) !important;'
      + 'filter:grayscale(.72) brightness(.78) !important;cursor:not-allowed !important}'
      + 'html body #overlay-relic .rli.lock .rbadge.lk{'
      + 'color:#e0a49a !important;border:1px dashed #9a5049 !important;background:rgba(30,14,14,.7) !important}'
      + 'html body #overlay-relic .rli.on{'
      + 'border:2px solid #ffd75e !important;'
      + 'box-shadow:0 0 12px rgba(255,215,94,.45),inset 0 1px 0 rgba(255,255,255,.14) !important;'
      + 'background-image:radial-gradient(110% 90% at 82% 108%,rgba(255,215,94,.25),transparent 66%) !important}'
      + 'html body #overlay-relic .rli.on .rbadge.eq{'
      + 'background:linear-gradient(180deg,#ffd75e,#d9a324) !important;color:#241a02 !important;'
      + 'border-color:#fff3c0 !important;box-shadow:0 0 8px rgba(255,215,94,.6) !important}'
      /* 착용 가능 */
      + 'html body #overlay-relic .rli:not(.lock):not(.on){'
      + 'border:1.5px solid #4b6b96 !important;cursor:pointer !important}'
      + 'html body #overlay-relic .rli:not(.lock):not(.on):hover{border-color:#7fa9dd !important}'
      + 'html body #overlay-relic .rli:not(.lock):not(.on) .rbadge:not(.lk):not(.eq){'
      + 'color:#cfe0ff !important;border:1.5px solid #6b82a6 !important;background:rgba(28,37,52,.85) !important}'
      /* 칸 부족 (JS가 ra-full 부여) */
      + 'html body #overlay-relic .rli.ra-full{'
      + 'border:1.5px dotted #8a4a42 !important;filter:brightness(.86) !important;cursor:not-allowed !important}'
      + 'html body #overlay-relic .rli.ra-full .rbadge:not(.lk):not(.eq){'
      + 'color:#c9a49e !important;border:1.5px dotted #8a4a42 !important;background:rgba(26,14,14,.8) !important}'
      + 'html body #overlay-relic .rli.ra-full .rbadge:not(.lk):not(.eq)::after{content:" · 칸 부족"}'
      /* 잠금 슬롯 */
      + 'html body #overlay-relic .rl-slot.locked{'
      + 'border:1.5px dashed rgba(180,120,110,.62) !important;color:#9a8d90 !important}';
    (document.body||document.head).appendChild(st);
  }
  style17();

  /* ── v838b: 셸 CSS 의 !important 를 인라인 !important 로 확정 ────────
     index.html 의 .t-btn/.ra-dbtn 규칙이 !important 라 스타일시트로는
     점선·커서가 먹지 않았다(실측: border-style solid). v819 와 같은 교훈. */
  /* v843 ★'잠금 지도가 움직인다'의 원인★ 무한 재기록 루프 차단.
     decorateLocked 가 호출될 때마다 무조건 style 을 썼고 → MutationObserver 가 그 변화를
     보고 run() 을 다시 호출 → 또 기록 … 으로 초당 100회 이상 변이가 발생했다.
     그 위에 타일이 transition(border-color .18s 등)을 갖고 있어 잠금 테두리가
     계속 밝아졌다 어두워졌다 하며 '움직이는' 것처럼 보였다(실측: 8초간 변이 846회).
     ⇒ 지금 값과 다를 때만 쓴다(멱등). 수렴하면 더 이상 변이를 만들지 않는다. */
  function decoSet(st, prop, val){
    try{
      if((st.getPropertyValue(prop)||'').trim() === val && st.getPropertyPriority(prop) === 'important') return false;
      st.setProperty(prop, val, 'important'); return true;
    }catch(e){ return false; }
  }
  function decorateLocked(){
    try{
      var els=document.querySelectorAll('.t-btn.ra-locked,.ra-dbtn.ra-locked');
      var unl=document.querySelectorAll('.t-btn:not(.ra-locked),.ra-dbtn:not(.ra-locked)');
      for(var u=0;u<unl.length;u++){ if(unl[u].dataset.ralockdeco){ delete unl[u].dataset.ralockdeco; } }
      for(var i=0;i<els.length;i++){
        /* v843c ★최종★ 1회만 쓴다. 셸(index.html scan)이 같은 요소에 자기 값을
           주기적으로 다시 쓰므로, g47 이 계속 되쓰면 무한 핑퐁이 된다.
           한 번 표시하고 손을 떼면 값이 교대하지 않아 '움직임'이 사라진다. */
        if(els[i].dataset.ralockdeco === '1') continue;
        var e=els[i].style;
        /* v843b ★핵심★ 색·필터는 쓰지 않는다. 셸(index.html)이 잠금 타일에
           filter:grayscale(.9) brightness(.6) / border-color 를 이미 쓰고 있고,
           g47 이 다른 값(.85/.62 · 갈색 테두리)을 쓰면 두 작성자가 서로의 변이를
           감지해 무한히 되받아쓴다(실측: 두 값이 교대로 나타나 테두리가 깜빡임).
           ⇒ 점선·금지커서만 g47 이 소유하고, 색은 셸 팔레트에 맡긴다. */
        /* 점선은 outline 으로 그린다 — 셸은 border 를 주기적으로 다시 쓰지만
           outline 은 건드리지 않는다. 같은 속성을 두고 다투지 않으면서
           '점선 = 잠금' 시각 언어를 유지하는 유일한 무경쟁 지점. */
        decoSet(e,'outline-style','dashed');
        decoSet(e,'outline-width','2px');   /* 1.5px 는 computed 에서 1px 로 정규화돼 점선이 흐릿했다 */
        decoSet(e,'outline-color','rgba(180,120,110,.62)');
        decoSet(e,'outline-offset','-2px');
        decoSet(e,'cursor','not-allowed');
        els[i].dataset.ralockdeco = '1';
      }
    }catch(e){}
  }

  /* 유물 칸 여유 계산 → ra-full 부여 */
  function relicStates(){
    var ov=document.getElementById('overlay-relic');
    if(!ov || ov.classList.contains('hidden')) return;
    var slotsEl=document.getElementById('rl-slots');
    var free = slotsEl ? slotsEl.querySelectorAll('.rl-slot.empty').length : 0;
    var items=ov.querySelectorAll('.rli');
    for(var i=0;i<items.length;i++){
      var el=items[i];
      var locked=el.classList.contains('lock'), on=el.classList.contains('on');
      var full=(!locked && !on && free===0);
      el.classList.toggle('ra-full', full);
      /* 인라인 확정 — 셸/패널 CSS 우선순위와 무관하게 상태를 못 박는다 */
      var es=el.style;
      if(locked){
        es.setProperty('border-style','dashed','important');
        es.setProperty('border-width','1.5px','important');
        es.setProperty('border-color','rgba(180,120,110,.62)','important');
        es.setProperty('filter','grayscale(.72) brightness(.78)','important');
        es.setProperty('cursor','not-allowed','important');
      }else if(on){
        es.setProperty('border-style','solid','important');
        es.setProperty('border-width','2px','important');
        es.setProperty('border-color','#ffd75e','important');
        es.setProperty('box-shadow','0 0 12px rgba(255,215,94,.45)','important');
        es.setProperty('filter','none','important');
        es.setProperty('cursor','pointer','important');
      }else if(full){
        es.setProperty('border-style','dotted','important');
        es.setProperty('border-width','1.5px','important');
        es.setProperty('border-color','#8a4a42','important');
        es.setProperty('cursor','not-allowed','important');
      }else{
        es.setProperty('border-style','solid','important');
        es.setProperty('border-width','1.5px','important');
        es.setProperty('border-color','#4b6b96','important');
        es.setProperty('filter','none','important');
        es.setProperty('cursor','pointer','important');
      }
      if(full) el.title='유물 칸이 가득 찼습니다 — 하나를 해제하세요';
      else if(locked) el.title='승리로 해금되는 유물입니다';
      else if(on) el.title='착용 중';
    }
  }

  /* v836: 오버레이 열림 감지 → 버전칩 숨김 + 범례 주입 */
  function chrome(){
    try{
      var any=false, ovs=document.querySelectorAll('.overlay');
      for(var i=0;i<ovs.length;i++){
        var r=ovs[i].getBoundingClientRect();
        if(r.height>0 && getComputedStyle(ovs[i]).display!=='none' && !ovs[i].classList.contains('hidden')) any=true;
      }
      var vc=document.getElementById('verchip');
      if(vc) vc.classList.toggle('ra-hide', any);

      var spEl=document.getElementById('sk-sp');
      if(spEl && !spEl.querySelector('.ra-legend')){
        var lg=document.createElement('span');
        lg.className='ra-legend';
        lg.innerHTML='<span><i class="g"></i>가능</span><span><i class="r"></i>환불</span>'
          + '<span><i class="o"></i>불가</span><span><i class="k"></i>잠금</span>';
        spEl.appendChild(lg);
      }
    }catch(e){}
  }

  /* v829: -/+ 클릭 → 세션 델타. 저장 버튼 → 델타 초기화(저장값이 진실이 된다) */
  if(!window.__raLabDeltaHook){
    window.__raLabDeltaHook = 1;
    document.addEventListener('click', function(ev){
      try{
        var ov = document.getElementById('overlay-skill');
        if(!ov || !ov.contains(ev.target)) return;
        var bt = ev.target;
        while(bt && bt !== ov && bt.tagName !== 'BUTTON') bt = bt.parentElement;
        if(!bt || bt.tagName !== 'BUTTON') return;
        if(bt.id === 'btn-skill-save'){ DELTA = {}; setTimeout(function(){ try{ run(); }catch(e){} }, 0); return; }
        var item = bt; while(item && item !== ov && !item.classList.contains('sk-item') && !item.classList.contains('tk-item')) item = item.parentElement;
        if(!item || !item.dataset || !item.dataset.sk) return;
        var id = item.dataset.sk, t = (bt.textContent||'').trim();
        if(t === '+'){ if(labLv(id) < 3) DELTA[id] = (DELTA[id]||0) + 1; }
        else if(t === '\u2212' || t === '-'){ if(labLv(id) > 0) DELTA[id] = (DELTA[id]||0) - 1; }
        else return;
        setTimeout(function(){ try{ run(); }catch(e){} }, 0);
        setTimeout(function(){ try{ run(); }catch(e){} }, 120);
      }catch(e){}
    }, true);
  }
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
