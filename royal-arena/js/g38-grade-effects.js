/* v774: 카드 등급별 특수효과 — 등급이 스탯 배율만 주던 것을 고유 능력으로 확장
   일반(normal) — 연대: 같은 카드 3기 이상 생존 시 그 유닛들 피해 감소 10%
   희귀(rare)   — 정밀: 각 유닛의 첫 공격 피해 +30%
   유일(unique) — 위압: 반경 2.0 내 적 지속 둔화(오라) */
(function(){
  'use strict';
  if(typeof CARDS==='undefined'||typeof units==='undefined') return;

  function gradeOf(k){ try{ if(typeof __GRADE==='object'&&__GRADE&&__GRADE[k]) return __GRADE[k]; var c=CARDS[k]; return (c&&c.grade)||'normal'; }catch(e){ return 'normal'; } }
  var DEF_REDUCE=0.10, PREC_MUL=1.30, AURA_R=2.0, AURA_SLOW=0.30;

  /* ── spawn: 등급 태그 + 첫 공격 플래그 ── */
  (function(){
    if(typeof window.spawnCard!=='function'||window.spawnCard.__grHook) return;
    var orig=window.spawnCard;
    var wrapped=function(key,team,x,y){
      var before=units.length;
      var r=orig.apply(this,arguments);
      try{
        if(team==='blue'&&key){
          var g=gradeOf(key);
          for(var i=before;i<units.length;i++){
            var u=units[i]; if(!u||u.dead) continue;
            u._gr=g;
            if(g==='rare') u._grPrec=1;      /* 첫 타격 1회 대기 */
          }
        }
      }catch(e){}
      return r;
    };
    wrapped.__grHook=1;
    window.spawnCard=wrapped;
  })();

  /* ── hitTarget: 첫 공격 보너스 + 연대 피해 감소 ── */
  (function(){
    if(typeof window.hitTarget!=='function'||window.hitTarget.__grHook) return;
    var orig=window.hitTarget;
    var wrapped=function(u,t,dm){
      try{
        var d=(typeof dm==='number')?dm:((u&&u.c&&u.c.dmg)||0);
        if(u&&u._grPrec&&u._gr==='rare'){ d=Math.round(d*PREC_MUL); u._grPrec=0;
          if(u.team==='blue'){ try{ floats.push({dx:0,dy:0,x:u.x,y:u.y-1.6,txt:'정밀!',t:0.75,col:'#ffd54f',big:false}); }catch(e){} } }
        if(t&&t.team==='blue'&&t._grDef){ d=Math.round(d*(1-t._grDef)); }
        return orig.call(this,u,t,d);
      }catch(e){ return orig.apply(this,arguments); }
    };
    wrapped.__grHook=1;
    window.hitTarget=wrapped;
  })();

  /* ── 연대 판정 + 위압 오라 (0.4s 주기) ── */
  function tick(){
    try{
      if(typeof S==='undefined'||!S||S.scene!=='battle'||S.over) return;
      var cntKey={}, i, u;
      for(i=0;i<units.length;i++){ u=units[i]; if(u.dead||u.team!=='blue'||u.isTower) continue;
        if(u._gr==='normal') cntKey[u.key]=(cntKey[u.key]||0)+1; }
      for(i=0;i<units.length;i++){ u=units[i]; if(u.dead||u.team!=='blue'||u.isTower) continue;
        if(u._gr==='normal') u._grDef=((cntKey[u.key]||0)>=3)?DEF_REDUCE:0; }
      /* 유일 — 위압 오라 */
      for(i=0;i<units.length;i++){
        u=units[i]; if(u.dead||u.team!=='blue'||u.isTower||u._gr!=='unique') continue;
        for(var j=0;j<units.length;j++){
          var e=units[j]; if(e.dead||e.team!=='red'||e.isTower) continue;
          if(Math.hypot(e.x-u.x,e.y-u.y)<=AURA_R){ e.slowT=Math.max(e.slowT||0,AURA_SLOW); }
        }
      }
    }catch(e){}
  }
  setInterval(tick,400);

  window.__raGradeFx=function(){
    var out={rules:{normal:{name:'연대',desc:'같은 카드 3기 이상 생존 시 피해 −10%'},
                    rare:{name:'정밀',desc:'유닛의 첫 공격 피해 +30%'},
                    unique:{name:'위압',desc:'반경 2.0 내 적 지속 둔화'}},live:{}};
    try{
      var c={}, a=0, d=0, p=0;
      units.forEach(function(u){ if(u.dead||u.team!=='blue'||u.isTower) return;
        c[u.key]=(c[u.key]||0)+1; if(u._grDef) d++; if(u._grPrec) p++; if(u._gr==='unique') a++; });
      out.live={swarmKeys:Object.keys(c).filter(function(k){return c[k]>=3;}), defApplied:d, precPending:p, uniqueLive:a};
    }catch(e){}
    return out;
  };

  /* ── 덱 편성 화면: 등급 범례 + 카드 좌측 색 띠 ── */
  function decorate(){
    try{
      var ov=document.getElementById('deck-edit'); if(!ov) return;
      if(!document.getElementById('gr-style')){
        var st=document.createElement('style'); st.id='gr-style';
        st.textContent=[
          'html body #deck-edit .card{position:relative !important}',
          'html body #deck-edit .card .grb{position:absolute !important;left:2px !important;bottom:24px !important;height:11px !important;line-height:11px !important;font:700 7.5px/11px Jua,sans-serif !important;padding:0 3px !important;border-radius:4px !important;letter-spacing:-.2px !important;z-index:3 !important;pointer-events:none !important;white-space:nowrap !important}',
          'html body #deck-edit .card .grb.n{background:rgba(30,42,66,.86) !important;color:#b7c6dd !important;border:1px solid rgba(150,168,192,.45) !important}',
          'html body #deck-edit .card .grb.r{background:rgba(56,38,10,.88) !important;color:#f2c46c !important;border:1px solid rgba(232,176,83,.6) !important}',
          'html body #deck-edit .card .grb.u{background:rgba(44,16,64,.88) !important;color:#e2a1ff !important;border:1px solid rgba(207,109,245,.62) !important}',
          /* v777: 주문 아트는 중심이 한쪽에 쏠려 크롭(cover)하면 어긋난다 → 전체 표시 */
          'html body #deck-edit .card[data-kind="spell"] img{object-fit:contain !important;object-position:center center !important;background-color:#0a1120 !important;padding:1px !important}',
          'html body #deck-edit .card[data-kind="spell"] .grb{left:auto !important;right:2px !important;bottom:auto !important;top:2px !important}',
          /* v777: 흑백 스케치 카드도 크롭으로 피사체가 잘리지 않게 중앙 정렬 */
          'html body #deck-edit .card[data-kind="unit"] img{object-position:center 30% !important}'
        ].join('');
        document.head.appendChild(st);
      }
      /* v775: 별도 범례 행 제거 — 덱 화면 구성은 기존 그대로, 효과는 카드 내부 배지로 */
      var oldlg=document.getElementById('gr-legend'); if(oldlg) oldlg.remove();
      var cs=ov.querySelectorAll('.card');
      var LABEL={normal:'노멀',rare:'레어',unique:'유니크'};
      var CLS={normal:'n',rare:'r',unique:'u'};
      var DESC={normal:'같은 카드 3기+ 생존 시 피해 −10%',rare:'첫 공격 피해 +30%',unique:'반경 2.0 내 적 지속 둔화'};
      for(var i=0;i<cs.length;i++){
        var el=cs[i];
        var k=el.getAttribute('data-rm')||el.getAttribute('data-add');
        if(!k) continue;
        var g=gradeOf(k);
        if(!el.hasAttribute('data-grade')) el.setAttribute('data-grade',g);
        var b=el.querySelector('.grb');
        if(!b){ b=document.createElement('i'); b.className='grb '+CLS[g]; b.textContent=LABEL[g]; el.appendChild(b); }
        if(b.getAttribute('title')!==g){ b.setAttribute('title',LABEL[g]+' · '+DESC[g]); }
        el.setAttribute('data-kind',(CARDS[k]&&CARDS[k].kind==='spell')?'spell':'unit');
        /* v778: 세로형(0.67) 주문 아트는 contain 시 좌우에 어두운 여백이 남는다 → 같은 그림을 흐리게 깔아 여백을 채운다 */
        if(CARDS[k]&&CARDS[k].kind==='spell'){
          var im=el.querySelector('img'); var src=im?im.getAttribute('src'):null;
          if(im&&src&&im.getAttribute('data-spbg')!==src){
            im.setAttribute('data-spbg',src);
            im.style.setProperty('background-image','linear-gradient(rgba(10,17,32,.55),rgba(10,17,32,.55)), url("'+src+'")','important');
            im.style.setProperty('background-size','cover','important');
            im.style.setProperty('background-position','center','important');
            im.style.setProperty('background-repeat','no-repeat','important');
          }
        }
      }
    }catch(e){}
  }
  setInterval(decorate,700);
})();
