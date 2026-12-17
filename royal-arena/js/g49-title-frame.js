/* v849 (P1): 메인화면 프레임 통일 — 카드 프레임 언어(1px #d4af37 · radius 12 · 어두운 내부판)를
   타이틀 버튼·지도 타일·난이도·프로필 칩에 이식한다.
   이 화면의 요소들은 빌더가 인라인 !important 로 background/border-image/filter 를 900ms 마다 재도장한다
   → CSS 시트(!important)로도, 1회 적용으로도 유지되지 않는다. 그래서 매 틱 '현재 인라인 값 != 목표' 일 때만
   setProperty(prop,val,'important') 로 다시 쓴다(무한 재계산 회피). */
(function(){
  'use strict';
  var GOLD='#d4af37', GFACE='#f7c531';
  var MAP={classic:'ra_map_classic.webp',lava:'ra_map_lava.webp',ice:'ra_map_ice.webp',wasteland:'ra_map_wasteland.webp',
           abyss:'ra_map_abyss.webp',sky:'ra_map_sky.webp',tomb:'ra_map_tomb.webp',dusk:'ra_map_dusk.webp',divine:'ra_map_divine.webp'};
  /* 명시 목록만 제거 — ✓ · 같은 기호를 건드리지 않는다 */
  var EMO=/[\u{1F464}\u{1F3C6}\u{1F396}\u{1F512}\u{1F0CF}\u{1F947}\u{1F451}\u{2694}\u{1F6E1}\u{1F530}\u{26A1}\u{1F525}\uFE0F]/u;
  var PLATE='linear-gradient(180deg,rgba(13,24,41,.92),rgba(9,17,30,.96))';

  function sp(el,p,v){
    try{
      if(el.style.getPropertyValue(p)===v && el.style.getPropertyPriority(p)==='important') return;
      el.style.setProperty(p,v,'important');
    }catch(e){}
  }

  function tile(el){
    var lk=el.classList.contains('ra-locked');
    /* v849 정정: 잠금 타일은 기존 계약(점선 테두리·grayscale·🔒)을 그대로 둔다 —
       여기서 filter/outline 을 덮으면 잠금 빌더와 이중 기록자가 되어 깜빡인다(test_lock_still 실측 1152회 변이). */
    if(lk) return;
    var f=MAP[el.getAttribute('data-theme')||'']||'';
    var sel=el.classList.contains('sel');
    sp(el,'border-image-source','none'); sp(el,'border-image-slice','0'); sp(el,'border-image-width','0');
    sp(el,'border-width','1px'); sp(el,'border-style','solid'); sp(el,'border-radius','12px');
    sp(el,'border-color', GOLD);
    sp(el,'outline','none');
    /* v852: 타일 배경은 index 타일 페인터가 단일 소유(아래 소스 패치로 스크림 값 통일).
       여기서 background 를 덮으면 500ms vs 1.2s 두 기록자가 번갈아 그려 픽셀 변동이 남는다(test_lock_still 실측 1.47). */
    sp(el,'filter','none');
    sp(el,'opacity','1');
    sp(el,'transform','none');
    sp(el,'box-shadow', sel
      ? '0 0 0 2px '+GFACE+',0 0 16px rgba(247,197,49,.45),inset 0 1px 0 rgba(255,255,255,.18)'
      : 'inset 0 1px 0 rgba(255,255,255,.14),0 3px 8px rgba(0,0,0,.45)');
  }

  function plate(el,o){
    o=o||{};
    sp(el,'background-image',PLATE); sp(el,'background-size','100% 100%'); sp(el,'background-color','transparent');
    sp(el,'border','1px solid '+(o.border||GOLD)); sp(el,'border-radius',o.radius||'12px');
    sp(el,'box-shadow', o.glow||'inset 0 1px 0 rgba(255,255,255,.16),0 3px 8px rgba(0,0,0,.45)');
    sp(el,'color', o.color||'#e8eefc'); sp(el,'text-shadow','0 1px 2px rgba(0,0,0,.8)');
    sp(el,'filter','none'); sp(el,'opacity', o.opacity||'1');
  }

  function dbtn(el){
    var d=+(el.getAttribute('data-d')||0), lk=el.classList.contains('ra-locked'), sel=el.classList.contains('ra-sel');
    var C=null; try{ C=(window.__raDIFF&&window.__raDIFF.col)?(window.__raDIFF.col[d]||null):null; }catch(e){}
    plate(el,{border: lk?'rgba(150,162,184,.34)':(C||GOLD), color: lk?'#9fb0cc':(C||'#e8eefc'), radius:'10px',
      glow: sel? '0 0 0 2px '+(C||GFACE)+',0 0 14px rgba(247,197,49,.38),inset 0 1px 0 rgba(255,255,255,.18)'
               : 'inset 0 1px 0 rgba(255,255,255,.14),0 2px 6px rgba(0,0,0,.45)',
      opacity: lk?'.92':'1'});
  }

  function stripEmoji(root){
    var w=document.createTreeWalker(root, 4, null, false), n, list=[];
    while((n=w.nextNode())){ if(EMO.test(n.nodeValue||'')) list.push(n); }
    for(var i=0;i<list.length;i++){
      list[i].nodeValue=(list[i].nodeValue||'').replace(EMO,'').replace(/\s{2,}/g,' ').trim();
    }
    return list.length;
  }

  function apply(){
    var sec=document.getElementById('screen-title');
    if(!sec) return;
    try{ if(getComputedStyle(sec).display==='none') return; }catch(e){}
    var i, a;
    a=sec.querySelectorAll('.theme-row .t-btn'); for(i=0;i<a.length;i++) tile(a[i]);
    a=sec.querySelectorAll('.ra-dbtn');          for(i=0;i<a.length;i++) dbtn(a[i]);
    a=sec.querySelectorAll('#title-actions > button, .t-links button');
    for(i=0;i<a.length;i++) plate(a[i],{});
    var cta=document.getElementById('btn-start');
    if(cta){ sp(cta,'border','2px solid '+GOLD); sp(cta,'border-radius','12px'); }
    var chip=document.getElementById('ra-prof-chip');
    if(chip) plate(chip,{border:'rgba(212,175,55,.34)', radius:'10px', color:'#cfd8ea',
      glow:'inset 0 1px 0 rgba(255,255,255,.1),0 2px 6px rgba(0,0,0,.35)'});
    /* v849 정정: 잠금 표기(🔒)는 타일 텍스트에 있고 테스트 계약(test_lock_stability '1LG')이 이를 판독한다.
       화면 전체 strip 은 빌더 재기록과 충돌해 깜빡임을 만들었다 → 타이틀 액션 버튼 라벨로만 한정. */
    var ta=document.getElementById('title-actions'); if(ta) stripEmoji(ta);
    var tl=sec.querySelector('.t-links'); if(tl) stripEmoji(tl);
    normFrames();
  }

  window.__raFrame849=function(){
    var sec=document.getElementById('screen-title'); if(!sec) return null;
    var rad={}, bd={}, gold={};
    var isGold=function(v){ var m=String(v||'').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); if(!m) return null;
      var r=+m[1],g=+m[2],b=+m[3]; if(r>150&&g>110&&b<150&&r>=g) return 'rgb('+r+','+g+','+b+')'; return null; };
    Array.prototype.forEach.call(sec.querySelectorAll('*'), function(e){
      var r=e.getBoundingClientRect(); if(r.height<8) return;
      var cs=getComputedStyle(e);
      rad[cs.borderTopLeftRadius]=1;
      if((parseFloat(cs.borderTopWidth)||0)>0 && cs.borderTopStyle!=='none') bd[cs.borderTopStyle+' '+cs.borderTopWidth]=1;
      [cs.color,cs.borderTopColor,cs.backgroundColor].forEach(function(v){ var k=isGold(v); if(k) gold[k]=1; });
    });
    var emo=(sec.innerText||'').match(EMO);
    return {radii:Object.keys(rad), borders:Object.keys(bd), golds:Object.keys(gold),
            emoji: emo?emo.length:0, emojiList: emo?Array.from(new Set(emo)):[],
            tiles:sec.querySelectorAll('.theme-row .t-btn').length,
            plates:sec.querySelectorAll('#title-actions > button,.t-links button').length};
  };

  /* 잔여 구형 토큰 정규화 — 인라인으로 남은 #c89b3c/#ffe08a/#b8860b 계열과 14~20px 반경을
     카드 프레임 토큰으로 되돌린다. 매 틱이 아니라 저빈도(2s)로만 돌려 재계산 비용을 억제. */
  var LEGACY={'rgb(184,134,11)':1,'rgb(200,155,60)':1,'rgb(255,224,138)':1,'rgb(255,226,138)':1,'rgb(251,191,36)':1};
  var CAND='#deck-pick, #deck-pick *, #deck-desc, #deck-desc *, #ra-prof-chip, #title-actions *, .t-links *,'
          +'.theme-row, .theme-row .t-btn, .theme-row .t-btn *, .dkpick, .dkpick *, .ra-dbtn, .ra-dbtn *';
  function normFrames(){
    var sec=document.getElementById('screen-title'); if(!sec) return;
    try{ if(getComputedStyle(sec).display==='none') return; }catch(e){}
    var els=sec.querySelectorAll(CAND);
    for(var i=0;i<els.length;i++){
      var e=els[i], t=e.tagName; if(t==='IMG'||t==='svg'||t==='SVG') continue;
      var cs; try{ cs=getComputedStyle(e); }catch(x){ continue; }
      if(/^(14|16|18|20)px$/.test(cs.borderTopLeftRadius||'')) sp(e,'border-radius','12px');
      if((parseFloat(cs.borderTopWidth)||0)>0 && LEGACY[cs.borderTopColor]) sp(e,'border-color',GOLD);
      if(LEGACY[cs.color]) sp(e,'color','#e8eefc');
    }
  }

  /* v852: 주기 재적용 폐지. 500ms 마다 17개 프로퍼티를 다시 쓰면 스타일 무효화가 계속 일어나고,
     다른 기록자가 인라인 border 를 걷어낼 때 테두리가 1px(금) ↔ 6px(기본) 로 번쩍인다
     (실측: 9초간 상태 전환 12회, 스타일 뮤테이션 490회). 이제 화면이 '실제로 바뀔 때'
     (자식 추가·클래스/잠금 상태 변경·탭 복귀)만 rAF 로 한 번 적용한다. */
  var pend=false, obs=null;
  function schedule(){
    if(pend) return; pend=true;
    requestAnimationFrame(function(){ pend=false; try{ apply(); }catch(e){} });
  }
  function boot(){
    apply(); setTimeout(apply,1200);
    var sec=document.getElementById('screen-title');
    if(sec && window.MutationObserver && !obs){
      obs=new MutationObserver(function(ms){
        for(var i=0;i<ms.length;i++){
          var m=ms[i];
          if(m.type==='childList'){ schedule(); return; }
          if(m.attributeName!=='style'){ schedule(); return; }   /* style 은 관찰하지 않지만 방어 */
        }
      });
      obs.observe(sec,{subtree:true,childList:true,attributes:true,
        attributeFilter:['class','data-locked','data-theme','data-ras','aria-disabled']});
    }
    document.addEventListener('click', schedule, true);
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) schedule(); });
  }
  if(document.readyState==='complete') boot(); else window.addEventListener('load', boot);
})();
