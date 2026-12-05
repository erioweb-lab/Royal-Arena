/* =====================================================================
   v746: 전술 연구소 SP 배분 후 [💾 저장] 반응 없음 수복
   원인 ① — 저장 안내를 window.toast()로 보내는데 #toast 는 전투 HUD(#app) 안에 있어
             타이틀 화면(전술 연구소)에서는 보이지 않는다 → 눌러도 아무 반응이 없어 보였다.
   원인 ② — 전술 연구소의 +/- 는 누르는 즉시 저장소에 반영된다. 그래서 저장 버튼은 늘
             "변경된 연구가 없어요"만 띄웠다(사용자에게는 '고장'으로 보임).
   조치 — 오버레이 안에 자체 상태줄(#sk-save-note)을 두고, 저장은 '지금 적용' 동작으로 만든다.
             · 적용 시각 기록 + (전투 중이면) applySkills 즉시 반영
             · 버튼 라벨/발광 + 초록 확인 문구 + 보유 SP·적용 레벨 요약
             · 오버레이를 열면 현재 적용 상태를 항상 표시
   ===================================================================== */
(function(){
  if(window.__RA_SKF) return; window.__RA_SKF = 1;

  function ov(){ return document.getElementById('overlay-skill'); }
  function note(){
    var o = ov(); if(!o) return null;
    var n = document.getElementById('sk-save-note');
    if(!n){
      n = document.createElement('div'); n.id = 'sk-save-note';
      n.setAttribute('role','status'); n.setAttribute('aria-live','polite');
      var foot = document.getElementById('sk-foot2') || o.querySelector('.rpanel');
      if(foot && foot.parentNode) foot.parentNode.insertBefore(n, foot.nextSibling);
      else (o.querySelector('.rpanel') || o).appendChild(n);
    }
    return n;
  }
  function ensureCss(){
    if(document.getElementById('skf-style')) return;
    var s = document.createElement('style'); s.id = 'skf-style';
    s.textContent = ''
      + '#sk-save-note{min-height:17px;margin:5px 0 0;text-align:center;font-family:Jua,sans-serif;font-size:12.5px;line-height:17px;'
      +   'color:#8fe0a8;opacity:0;transform:translateY(-2px);transition:opacity .18s, transform .18s;pointer-events:none}'
      + '#sk-save-note.show{opacity:1;transform:none}'
      + '#sk-save-note.warn{color:#ffd77a}'
      + '#sk-save-note.idle{color:#a9bce6}'
      + '@keyframes skfPop{0%{transform:scale(1)}35%{transform:scale(1.09)}100%{transform:scale(1)}}'
      + '@keyframes skfRing{0%{box-shadow:0 0 0 0 rgba(143,224,168,.85)}100%{box-shadow:0 0 0 12px rgba(143,224,168,0)}}'
      + 'html body #btn-skill-save.skf-ok{animation:skfPop .34s ease-out, skfRing .5s ease-out;border-color:#8fe0a8 !important}'
      + 'html body #btn-skill-save:active{transform:scale(.96) !important;filter:brightness(1.18)}';
    document.head.appendChild(s);
  }

  function sum(){
    var o = {}, sp = 0;
    try{ o = JSON.parse(localStorage.getItem('ra_skills_v1') || '{}'); }catch(e){}
    try{ sp = parseInt((JSON.parse(localStorage.getItem('ra_sp_v1') || '{}').sp) || 0, 10) || 0; }catch(e){}
    var kinds = 0, lv = 0;
    for(var k in o){ if(o[k] > 0){ kinds++; lv += o[k]; } }
    return {sp: sp, kinds: kinds, lv: lv};
  }
  function line(){
    var s = sum();
    if(!s.kinds) return '아직 배분한 연구가 없어요 · 보유 SP ' + s.sp;
    return '적용 중 — 연구 ' + s.kinds + '종 (총 ' + s.lv + '레벨) · 보유 SP ' + s.sp;
  }

  var timer = null, wake = null;
  function show(kind, msg){
    ensureCss();
    var n = note(); if(!n) return;
    n.className = 'show' + (kind === 'warn' ? ' warn' : kind === 'idle' ? ' idle' : '');
    n.textContent = msg;
    if(timer) clearTimeout(timer);
    timer = setTimeout(function(){ try{ n.className = 'show idle'; n.textContent = line(); }catch(e){} }, 2400);
  }
  function flashBtn(){
    var b = document.getElementById('btn-skill-save'); if(!b) return;
    b.classList.remove('skf-ok'); void b.offsetWidth; b.classList.add('skf-ok');
    var lab = b.getAttribute('data-skf-label');
    if(!lab){ lab = (b.textContent || '').trim() || '💾 저장'; b.setAttribute('data-skf-label', lab); }
    b.textContent = '✓ 적용됨';
    setTimeout(function(){ try{ b.textContent = b.getAttribute('data-skf-label') || '💾 저장'; b.classList.remove('skf-ok'); }catch(e){} }, 1200);
  }

  /* 저장 = '지금 적용' — 버튼을 눌렀다는 사실 자체가 항상 눈에 보이게 한다 */
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('#btn-skill-save') : null;
    if(!b) return;
    setTimeout(function(){
      try{ localStorage.setItem('ra_skills_applied_v1', String(Date.now())); }catch(x){}
      try{ if(typeof applySkills === 'function' && typeof S !== 'undefined' && S && S.scene === 'battle') applySkills(); }catch(x){}
      flashBtn();
      show('ok', '✓ 적용 완료 — ' + line());
      try{ if(typeof sfx === 'function') sfx('crown'); }catch(x){}
    }, 60);
  }, false);

  /* 오버레이를 열면 현재 상태를 항상 보여준다(누르기 전에도 반응이 있다는 신호) */
  try{
    setInterval(function(){
      var o = ov(); if(!o || o.classList.contains('hidden')) return;
      ensureCss();
      var n = note(); if(!n) return;
      if(!n.classList.contains('show')){ n.className = 'show idle'; n.textContent = line(); }
    }, 700);
  }catch(e){}
})();
