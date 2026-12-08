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
          'html body #deck-edit .card[data-grade="normal"]{box-shadow:inset 3px 0 0 rgba(150,168,192,.85) !important}',
          'html body #deck-edit .card[data-grade="rare"]{box-shadow:inset 3px 0 0 #e8b053 !important}',
          'html body #deck-edit .card[data-grade="unique"]{box-shadow:inset 3px 0 0 #cf6df5 !important}',
          '#gr-legend{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:4px 0 2px}',
          '#gr-legend > div{border-radius:7px;padding:3px 5px;font:600 9px/1.25 Jua,sans-serif;text-align:center;color:#dbe6ff;background:rgba(14,22,40,.72);border:1px solid rgba(120,160,220,.22)}',
          '#gr-legend b{display:block;font-size:9.5px;margin-bottom:1px}',
          '#gr-legend .g1 b{color:#a9bad4}#gr-legend .g2 b{color:#f0bf68}#gr-legend .g3 b{color:#d98cff}'
        ].join('');
        document.head.appendChild(st);
      }
      if(!document.getElementById('gr-legend')){
        var lg=document.createElement('div'); lg.id='gr-legend';
        lg.innerHTML='<div class="g1"><b>일반 · 연대</b>같은 카드 3기+ 피해 −10%</div>'
                    +'<div class="g2"><b>희귀 · 정밀</b>첫 공격 피해 +30%</div>'
                    +'<div class="g3"><b>유일 · 위압</b>주변 적 지속 둔화</div>';
        var stat=document.getElementById('dk-stat');
        if(stat&&stat.parentNode) stat.parentNode.insertBefore(lg,stat.nextSibling);
        else ov.appendChild(lg);
      }
      var cs=ov.querySelectorAll('.card');
      for(var i=0;i<cs.length;i++){
        var k=cs[i].getAttribute('data-rm')||cs[i].getAttribute('data-add');
        if(k&&!cs[i].hasAttribute('data-grade')) cs[i].setAttribute('data-grade',gradeOf(k));
      }
    }catch(e){}
  }
  setInterval(decorate,700);
})();
