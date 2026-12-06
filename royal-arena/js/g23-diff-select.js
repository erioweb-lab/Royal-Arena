/* =====================================================================
   v747: 난이도 선택 효과 강화
   원인 — 전역 버튼 스타일(html body #app ... button)이 선택 표시를 덮고 있었다.
          실측: 선택 버튼 box-shadow=none(골드 링 소실), 세 버튼 글자색 모두 동일(247,197,49),
          transform=none → 선택이 얇은 테두리로만 구분되어 거의 알아보기 어려웠다.
   조치 — ① 인라인 !important 로 box-shadow/filter/color/border/opacity 를 직접 지정(모든 시트를 이긴다)
          ② 선택 버튼에 ✓ 배지(우상단) + 하단 골드 표시 바(가상요소) — 색 구분 없이도 확정
          ③ 미선택은 밝기 .58·채도 .62 로 확실히 가라앉히고, 잠금은 더 어둡게
          ④ 클릭 시 표시 바 플래시 애니메이션(가상요소는 !important 충돌이 없다)
   ===================================================================== */
(function(){
  if(window.__RA_DSEL) return; window.__RA_DSEL = 1;

  function css(){
    if(document.getElementById('dsel-style')) return;
    var s = document.createElement('style'); s.id = 'dsel-style';
    s.textContent = ''
      + 'html body #diff-row{gap:7px !important}'
      + 'html body .ra-dbtn{position:relative !important;transition:filter .16s ease,box-shadow .16s ease,color .16s ease,background-color .16s ease}'
      /* 선택 확정 표식 — 안쪽 배치라 어떤 컨테이너에도 잘리지 않는다 */
      + 'html body .ra-dbtn.ra-dsel::after{content:"✓";position:absolute;top:2px;right:3px;width:13px;height:13px;border-radius:50%;'
      +   'background:linear-gradient(180deg,#fff0b8,#f0b429);color:#2a1a00;font-size:9.5px;font-weight:900;line-height:13px;'
      +   'text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.65),0 0 7px rgba(255,214,106,.95);z-index:6}'
      + 'html body .ra-dbtn.ra-dsel::before{content:"";position:absolute;left:15%;right:15%;bottom:2px;height:2.5px;border-radius:2px;'
      +   'background:linear-gradient(90deg,rgba(255,215,106,0),#ffd76a,rgba(255,215,106,0));'
      +   'box-shadow:0 0 8px rgba(255,215,106,.95);z-index:5}'
      + '@keyframes dselFlash{0%{opacity:0;transform:scaleX(.2)}45%{opacity:1;transform:scaleX(1.15)}100%{opacity:1;transform:scaleX(1)}}'
      + 'html body .ra-dbtn.dsel-pop::before{animation:dselFlash .42s ease-out}'
      + '@keyframes dselBadge{0%{transform:scale(0) rotate(-40deg)}60%{transform:scale(1.25) rotate(6deg)}100%{transform:scale(1) rotate(0)}'
      + 'html body .ra-dbtn.ra-dsel::after{animation:dselBadge .38s cubic-bezier(.34,1.56,.64,1)}';
    document.head.appendChild(s);
  }

  function cur(){ try{ return Math.max(0, Math.min(2, parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0)); }catch(e){ return 0; } }

  function paint(){
    var row = document.getElementById('diff-row'); if(!row) return;
    css();
    var c = cur(), bs = row.querySelectorAll('.ra-dbtn');
    for(var i=0;i<bs.length;i++){
      var b = bs[i], d = parseInt(b.dataset.d,10)||0, sel = (d===c), lk = b.classList.contains('ra-locked');
      b.classList.toggle('ra-dsel', sel);
      if(sel){
        b.style.setProperty('box-shadow','0 0 0 2px #ffd76a, 0 0 16px 3px rgba(255,215,106,.78), inset 0 0 14px rgba(255,215,106,.35)','important');
        b.style.setProperty('filter','brightness(1.18) saturate(1.28)','important');
        b.style.setProperty('color','#fff6d0','important');
        b.style.setProperty('text-shadow','0 0 8px rgba(255,214,106,.95), 0 1px 2px #000','important');
        b.style.setProperty('border-color','#ffe08a','important');
        b.style.setProperty('opacity','1','important');
        b.style.setProperty('z-index','3','important');
      } else if(lk){
        b.style.setProperty('box-shadow','inset 0 0 0 1px rgba(0,0,0,.55)','important');
        b.style.setProperty('filter','grayscale(.95) brightness(.45)','important');
        b.style.setProperty('color','#8f9bb3','important');
        b.style.setProperty('text-shadow','none','important');
        b.style.setProperty('border-color','#6b6250','important');
        b.style.setProperty('opacity','.92','important');
        b.style.setProperty('z-index','1','important');
      } else {
        b.style.setProperty('box-shadow','inset 0 0 0 1px rgba(0,0,0,.45)','important');
        b.style.setProperty('filter','brightness(.58) saturate(.62)','important');
        b.style.setProperty('color','#9fb0cc','important');
        b.style.setProperty('text-shadow','none','important');
        b.style.setProperty('border-color','#8a7440','important');
        b.style.setProperty('opacity','1','important');
        b.style.setProperty('z-index','1','important');
      }
    }
  }

  function pop(d){
    var row = document.getElementById('diff-row'); if(!row) return;
    var b = row.querySelector('.ra-dbtn[data-d="'+d+'"]'); if(!b) return;
    b.classList.remove('dsel-pop'); void b.offsetWidth; b.classList.add('dsel-pop');
    setTimeout(function(){ try{ b.classList.remove('dsel-pop'); }catch(e){} }, 480);
  }

  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('.ra-dbtn') : null; if(!b) return;
    var d = parseInt(b.dataset.d,10)||0;
    setTimeout(function(){ paint(); if(!b.classList.contains('ra-locked')) pop(d); }, 40);
  }, true);

  try{ window.addEventListener('ra-diff-changed', function(){ setTimeout(paint,40); }); }catch(e){}
  try{ setInterval(paint, 500); }catch(e){}
  try{ if(document.readyState==='complete') paint(); else window.addEventListener('load', paint); }catch(e){}
})();
