/* =====================================================================
   v801: 명예의 전당(HOF) — 아트 그래픽 스킨
   ─ 배경 패널(ra_hof_panel)은 기존 ui-v345가 소유. 이 모듈은 그 위에
     "요소 단위 아트"를 얹는다: ① 타이틀 금판(ra_btn_gold) ② 포디엄
     3좌석 금·은·동 판(ra_btn_plaque + 등급 틴트 + 메달) ③ 순위 행 판
     (ra_btn_plaque 저강도 + 금테 + 순위 칩) ④ 닫기 버튼 남색 판(ra_btn_navy)
     ⑤ 빈 상태 아이콘 박스.
   ─ 셸 규칙(html body #overlay-hof ... !important)을 이기기 위해 전부
     인라인 !important로만 설정한다(프로필 패널과 동일 방식).
   ─ renderHof()는 열 때마다 innerHTML을 갈아끼우므로 래핑 + 오버레이
     class MutationObserver + 클릭 캡처 3중으로 재적용한다.
   ===================================================================== */
(function(){
  'use strict';
  if(window.__RA_HOF_ART) return; window.__RA_HOF_ART = 1;

  function imp(el,o){ if(!el) return; for(var k in o){ try{ el.style.setProperty(k,o[k],'important'); }catch(e){} } }
  var F_TITLE = "'Black Han Sans','Jua','Noto Sans KR',sans-serif";
  function card(){ return document.querySelector('#overlay-hof .hof-card'); }

  var MEDAL = ['🥇','🥈','🥉'];
  var RANKC = ['#ffe08a','#dbe4f2','#f0b184'];
  var TINT = [
    'linear-gradient(180deg,rgba(255,208,92,.34),rgba(150,100,15,.30))',
    'linear-gradient(180deg,rgba(214,226,242,.30),rgba(110,128,152,.28))',
    'linear-gradient(180deg,rgba(228,166,110,.32),rgba(140,88,44,.30))'
  ];

  /* ── 요소 단위 아트(innerHTML 교체 후마다 재적용) ── */
  function decorate(){
    var c = card(); if(!c) return;

    /* 포디엄 — 금·은·동 판 + 메달 */
    var pods = c.querySelectorAll('#hof-pod .pod');
    for(var i=0;i<pods.length;i++){
      var p = pods[i];
      var idx = p.classList.contains('p1') ? 0 : (p.classList.contains('p3') ? 2 : 1);
      imp(p, {
        'position':'relative','overflow':'hidden','border-radius':'12px','background-color':'transparent',
        'background-image':TINT[idx]+',radial-gradient(120% 145% at 50% -30%,rgba(255,240,190,.22),rgba(255,240,190,0) 62%),url("assets/ra_btn_plaque.webp")',
        'background-size':'auto,auto,auto 100%','background-position':'center,center,center','background-repeat':'no-repeat,no-repeat,repeat-x',
        'box-shadow':'inset 0 1px 0 rgba(255,240,200,.30),inset 0 -3px 7px rgba(0,0,0,.45),0 4px 12px rgba(0,0,0,.45)'
      });
      if(!p.querySelector('.pa-medal')){
        var m = document.createElement('span'); m.className='pa-medal'; m.textContent = MEDAL[idx];
        imp(m, {'position':'absolute','top':'3px','left':'5px','font-size':'13px','line-height':'1','opacity':'.95',
          'pointer-events':'none','filter':'drop-shadow(0 1px 1px rgba(0,0,0,.85))','z-index':'2'});
        p.insertBefore(m, p.firstChild);
      }
      imp(p, {'padding':'6px 3px 6px'});
      var rk = p.querySelector('.pod-rank'); if(rk) imp(rk, {'font-size':'18px','color':RANKC[idx],'text-shadow':'0 2px 3px rgba(0,0,0,.8)'});
      var nm = p.querySelector('.pod-name'); if(nm) imp(nm, {'color':'#fff6da','text-shadow':'0 1px 3px rgba(0,0,0,.9)'});
      var sc = p.querySelector('.pod-score');
      if(sc) imp(sc, {'font-size':'15px','white-space':'nowrap','letter-spacing':'-0.3px','color':'#ffffff',
        'max-width':'100%','text-shadow':'0 2px 4px rgba(0,0,0,.92)'});
      var dt = p.querySelector('.pod-date');
      if(dt) imp(dt, {'color':'#c2cee4','text-shadow':'0 1px 2px rgba(0,0,0,.85)',
        'font-size':'9.5px','white-space':'nowrap','letter-spacing':'-0.2px','line-height':'1.25','max-width':'100%'});
    }

    /* 순위 행 — 저강도 판 + 금테 + 순위 칩 판 */
    var rows = c.querySelectorAll('#hof-rows .hof-row');
    for(var j=0;j<rows.length;j++){
      var r = rows[j];
      imp(r, {
        'background-color':'transparent','border-radius':'10px','align-items':'center','gap':'8px',
        'background-image':'linear-gradient(180deg,rgba(16,30,54,.60),rgba(9,16,30,.74)),url("assets/ra_btn_plaque.webp")',
        'background-size':'auto,auto 100%','background-position':'center,center','background-repeat':'no-repeat,repeat-x',
        'border':'1px solid rgba(200,155,60,.42)','border-left':'3px solid #c89b3c',
        'box-shadow':'inset 0 1px 0 rgba(255,236,170,.14),0 2px 5px rgba(0,0,0,.35)'
      });
      var hr = r.querySelector('.hr-rank');
      if(hr) imp(hr, {
        'font-size':'11px','font-weight':'700','color':'#ffd76a','text-align':'center','box-sizing':'border-box',
        'min-width':'32px','padding':'1px 5px','border-radius':'7px','background-color':'transparent',
        'background-image':'linear-gradient(180deg,rgba(255,208,92,.20),rgba(120,80,10,.26)),url("assets/ra_btn_plaque.webp")',
        'background-size':'auto,auto 100%','background-position':'center,center','background-repeat':'no-repeat,repeat-x',
        'border':'1px solid rgba(214,170,86,.55)','text-shadow':'0 1px 2px rgba(0,0,0,.85)'
      });
      var hn = r.querySelector('.hr-name');  if(hn) imp(hn, {'color':'#ffd98a','text-shadow':'0 1px 2px rgba(0,0,0,.85)'});
      var hs = r.querySelector('.hr-score'); if(hs) imp(hs, {'color':'#ffffff','text-shadow':'0 1px 3px rgba(0,0,0,.9)'});
      var hd = r.querySelector('.hr-date');
      if(hd) imp(hd, {'color':'#a9bad6','text-shadow':'0 1px 2px rgba(0,0,0,.8)',
        'font-size':'10px','white-space':'nowrap','letter-spacing':'-0.2px'});
    }

    /* 빈 상태 */
    var em = c.querySelector('.hof-empty');
    if(em){
      if(!em.querySelector('.pa-ice')){
        var ic = document.createElement('span'); ic.className='pa-ice'; ic.textContent='🏆';
        imp(ic, {'display':'block','font-size':'26px','line-height':'1','opacity':'.55','margin':'0 0 6px','pointer-events':'none'});
        em.insertBefore(ic, em.firstChild);
      }
      imp(em, {'border':'1px dashed rgba(200,155,60,.45)','border-radius':'12px','padding':'16px 10px',
        'background-color':'transparent','background-image':'linear-gradient(180deg,rgba(16,30,54,.55),rgba(9,16,30,.70))',
        'color':'#c9d4e8','text-shadow':'0 1px 2px rgba(0,0,0,.8)'});
    }
  }

  /* ── 화면 골격 아트(타이틀 판·닫기 버튼) ── */
  function styleAll(){
    var c = card(); if(!c) return;
    try{ corners(); }catch(e){}

    /* v803: 배경 아트 — 패널 아트(ra_hof_panel)를 카드 전면에 깔고, 중앙만 어둡게 눌러
       텍스트 가독성은 유지하면서 테두리(문장·기둥·촛대·하단 금장)는 살린다. */
    imp(c, {'height':'auto','min-height':'0','max-height':'calc(100svh - 24px)','box-sizing':'border-box','overflow-y':'auto',
      'position':'relative','background-color':'#0a1224',
      'background-image':'radial-gradient(112% 96% at 50% 48%,rgba(6,10,20,.92) 0%,rgba(6,10,20,.92) 42%,rgba(6,10,20,.40) 66%,rgba(6,10,20,.02) 100%),linear-gradient(180deg,rgba(6,10,20,.04) 0%,rgba(6,10,20,0) 22%,rgba(6,10,20,.30) 100%),radial-gradient(90% 42% at 50% 0%,rgba(255,232,164,.32),rgba(255,232,164,0) 74%),radial-gradient(40% 32% at 0% 40%,rgba(255,186,84,.18),rgba(255,186,84,0) 74%),radial-gradient(40% 32% at 100% 40%,rgba(255,186,84,.18),rgba(255,186,84,0) 74%),url("assets/ra_hof_panel.webp")',
      'background-size':'auto,auto,auto,auto,auto,100% auto','background-position':'center,center,50% 0%,0% 40%,100% 40%,50% 10%',
      'background-repeat':'no-repeat,no-repeat,no-repeat,no-repeat,no-repeat,no-repeat',
      'border':'2px solid #c89b3c','border-radius':'18px',
      'box-shadow':'inset 0 0 0 2px rgba(8,12,22,.92),inset 0 0 0 3.5px rgba(214,170,86,.42),inset 0 0 44px rgba(0,0,0,.55),0 0 0 1px rgba(255,226,150,.16),0 18px 50px rgba(0,0,0,.62)'});
    /* v803: 모달 뒤 배경 — 성당 홀 느낌(상단 광원 + 좌우 횃불 글로우 + 암부 비네트) */
    var oh0 = document.getElementById('overlay-hof');
    if(oh0) imp(oh0, {'background-color':'#05080f',
      'background-image':'radial-gradient(120% 85% at 50% -4%,rgba(52,74,116,.60),rgba(5,8,15,.94) 64%),radial-gradient(44% 34% at 6% 18%,rgba(255,176,64,.16),rgba(255,176,64,0) 72%),radial-gradient(44% 34% at 94% 18%,rgba(255,176,64,.16),rgba(255,176,64,0) 72%),linear-gradient(180deg,rgba(4,6,12,.30),rgba(2,4,8,.86))',
      'background-size':'auto,auto,auto,auto','background-repeat':'no-repeat'});
    try{ c.scrollTop = 0; }catch(e){}

    var t = c.querySelector('.hof-title');
    if(t) imp(t, {
      'position':'relative','box-sizing':'border-box','height':'46px','min-height':'46px',
      'display':'flex','align-items':'center','justify-content':'center','gap':'7px','margin':'0 0 8px',
      'background-color':'transparent',
      'background-image':'linear-gradient(180deg,rgba(24,36,62,.52),rgba(10,18,32,.72)),radial-gradient(120% 165% at 50% -40%,rgba(255,236,170,.30),rgba(255,236,170,0) 62%),url("assets/ra_btn_gold.webp")',
      'background-size':'auto,auto,auto 100%','background-position':'center,center,center','background-repeat':'no-repeat,no-repeat,repeat-x',
      'border':'1px solid rgba(214,170,86,.72)','border-radius':'12px',
      'box-shadow':'inset 0 1px 0 rgba(255,240,200,.35),inset 0 -3px 6px rgba(0,0,0,.45),0 3px 8px rgba(0,0,0,.4)',
      'color':'#ffe6a8','font-family':F_TITLE,'font-size':'18px','letter-spacing':'.5px',
      'text-shadow':'0 2px 4px rgba(0,0,0,.85)'
    });

    var s = c.querySelector('.hof-sub');
    if(s) imp(s, {'color':'#a9bad6','font-size':'11px','text-shadow':'0 1px 2px rgba(0,0,0,.8)'});

    var cl = document.getElementById('btn-hof-close');
    if(cl){
      if(!cl.querySelector('.pa-ci')){
        var ci = document.createElement('span'); ci.className='pa-ci'; ci.textContent='🏆';
        cl.insertBefore(ci, cl.firstChild);
      }
      imp(cl.querySelector('.pa-ci'), {'position':'absolute','left':'15px','top':'50%','transform':'translateY(-50%)',
        'font-size':'13px','line-height':'1','opacity':'.82','pointer-events':'none'});
      imp(cl, {
        'background-color':'transparent','color':'#f4f8ff','font-family':F_BODY,'font-size':'15px','font-weight':'700','letter-spacing':'.4px','line-height':'40px',
        'position':'relative','display':'inline-flex','align-items':'center','justify-content':'center','box-sizing':'border-box',
        'overflow':'visible','padding-top':'0','padding-bottom':'0',
        'background-image':'linear-gradient(180deg,rgba(24,40,70,.42),rgba(9,18,34,.66)),radial-gradient(120% 150% at 50% -50%,rgba(255,236,170,.30),rgba(255,236,170,0) 64%),url("assets/ra_btn_navy.webp")',
        'background-size':'auto,auto,auto 100%','background-position':'center,center,center','background-repeat':'no-repeat,no-repeat,repeat-x',
        'border':'1px solid rgba(232,196,110,.85)','border-radius':'12px','height':'40px','min-height':'40px','padding':'0 26px 2px 26px',
        'box-shadow':'inset 0 0 0 2px rgba(8,12,22,.55),inset 0 1px 0 rgba(255,240,200,.40),inset 0 -3px 6px rgba(0,0,0,.45),0 3px 0 rgba(0,0,0,.5),0 0 12px rgba(247,197,49,.18)',
        'text-shadow':'0 1px 3px rgba(0,0,0,.9)'
      });
    }

    decorate();
    corners(); cornersSoon();
    try{ setTimeout(corners, 120); setTimeout(corners, 420); }catch(e){}
  }

  /* R4: 포디엄 광택 스윕이 점수 숫자 위를 지나며 가독성을 떨어뜨림 → 세기만 낮춘다(제거 아님) */
  try{
    if(!document.getElementById('ui-v803-hof')){
      var st=document.createElement('style'); st.id='ui-v803-hof';
      st.textContent='html body #overlay-hof .pod::after{opacity:.42 !important}'
        + 'html body #overlay-hof .hof-card{--x:0}';
      document.head.appendChild(st);
    }
  }catch(e){}

  /* R3: 카드 네 모서리 금장 브래킷 — position:fixed로 테두리에 고정(내용 스크롤과 분리) */
  var CORNER = [
    {l:'left', t:'top',    rt:'12px 0 0 0', bt:'2px solid rgba(255,230,160,.92)',  bb:'none', bl:'2px solid rgba(255,230,160,.92)',  br:'none'},
    {l:'right',t:'top',    rt:'0 12px 0 0', bt:'2px solid rgba(255,230,160,.92)',  bb:'none', bl:'none', br:'2px solid rgba(255,230,160,.92)'},
    {l:'left', t:'bottom', rt:'0 0 0 12px', bt:'none', bb:'2px solid rgba(255,230,160,.92)', bl:'2px solid rgba(255,230,160,.92)', br:'none'},
    {l:'right',t:'bottom', rt:'0 0 12px 0', bt:'none', bb:'2px solid rgba(255,230,160,.92)', bl:'none', br:'2px solid rgba(255,230,160,.92)'}
  ];
  function corners(){
    var c = card(), oh = document.getElementById('overlay-hof'); if(!c || !oh) return;
    var hidden = oh.classList.contains('hidden');
    var r = c.getBoundingClientRect();
    for(var i=0;i<4;i++){
      var id='pa-hc'+i, e=document.getElementById(id);
      if(!e){ e=document.createElement('span'); e.id=id; oh.appendChild(e); }
      var k=CORNER[i];
      imp(e, {'position':'fixed','width':'24px','height':'24px','pointer-events':'none','z-index':'1302',
        'display': hidden ? 'none' : 'block',
        'left': (k.l==='left' ? r.left+1 : r.right-25)+'px',
        'top':  (k.t==='top'  ? r.top+1  : r.bottom-25)+'px',
        'border-top':k.bt,'border-bottom':k.bb,'border-left':k.bl,'border-right':k.br,
        'border-radius':k.rt,'box-shadow':'0 0 6px rgba(247,197,49,.26)','background-color':'transparent'});
    }
  }
  function cornersSoon(){ try{ requestAnimationFrame(function(){ corners(); requestAnimationFrame(corners); }); }catch(e){ corners(); } }
  try{ window.addEventListener('resize', function(){ try{ cornersSoon(); }catch(e){} }); }catch(e){}
  try{ window.addEventListener('scroll', function(){ try{ corners(); }catch(e){} }, true); }catch(e){}
  try{
    var _c0 = card();
    if(_c0 && window.ResizeObserver){ new ResizeObserver(function(){ try{ corners(); }catch(e){} }).observe(_c0); }
  }catch(e){}

  /* ── 재적용 경로 3중 ── */
  var _r = window.renderHof;
  window.renderHof = function(){
    var out; try{ out = _r ? _r.apply(this, arguments) : undefined; }catch(e){}
    try{ styleAll(); }catch(e){}
    return out;
  };

  try{
    var oh = document.getElementById('overlay-hof');
    if(oh && window.MutationObserver){
      new MutationObserver(function(){ try{ if(!oh.classList.contains('hidden')) styleAll(); }catch(e){} })
        .observe(oh, {attributes:true, attributeFilter:['class']});
    }
  }catch(e){}

  try{
    document.addEventListener('click', function(ev){
      var t = ev.target;
      if(!t || !t.closest || !t.closest('#btn-hof')) return;
      setTimeout(function(){ try{ styleAll(); }catch(e){} }, 60);
      setTimeout(function(){ try{ styleAll(); }catch(e){} }, 320);
    }, true);
  }catch(e){}

  try{ setTimeout(function(){ try{ styleAll(); }catch(e){} }, 900); }catch(e){}

  /* 진단 훅 — 하네스가 읽는다 */
  window.__raHofArtDiag = function(){
    var c = card(); if(!c) return {err:'no card'};
    var pods = [].map.call(c.querySelectorAll('#hof-pod .pod'), function(p){
      var s = getComputedStyle(p);
      return { cls:(p.className||'').replace('pod ',''), art:/url\(/.test(s.backgroundImage), size:s.backgroundSize,
        medal:!!p.querySelector('.pa-medal'), h:Math.round(p.getBoundingClientRect().height),
        clipX:p.scrollWidth>p.clientWidth+2, clipY:p.scrollHeight>p.clientHeight+2 };
    });
    var rows = [].map.call(c.querySelectorAll('#hof-rows .hof-row'), function(r){
      var hr=r.querySelector('.hr-rank');
      return { art:/url\(/.test(getComputedStyle(r).backgroundImage), chip: hr?/url\(/.test(getComputedStyle(hr).backgroundImage):false,
        clipX:r.scrollWidth>r.clientWidth+2 };
    });
    var t=c.querySelector('.hof-title'), cl=document.getElementById('btn-hof-close');
    return { vw:innerWidth, podArt:pods.filter(function(p){return p.art;}).length, pods:pods,
      rowArt:rows.filter(function(r){return r.art;}).length, rowChip:rows.filter(function(r){return r.chip;}).length, rows:rows,
      titleArt: t?/url\(/.test(getComputedStyle(t).backgroundImage):false, titleH:t?Math.round(t.getBoundingClientRect().height):0,
      closeArt: cl?/url\(/.test(getComputedStyle(cl).backgroundImage):false,
      empty: !!c.querySelector('.hof-empty'), emptyIcon: !!c.querySelector('.pa-ice') };
  };
})();
