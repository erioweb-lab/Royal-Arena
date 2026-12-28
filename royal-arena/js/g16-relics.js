/* ================= v731: 유물 12종 · 3계열 · 3등급 · 리스트/그리드 이중 뷰 =================
   g10이 정의한 RELICS8(이제 12종)을 읽어 UI와 적용 훅을 전담한다.
   - 데이터/렌더/오버레이를 모두 여기서 덮어써 단일 진입점 유지 (g7/g8 미편집 원칙). */
(function(){
'use strict';

  /* v731: 유물 12종 데이터 — g10의 RELICS8은 IIFE 내부 스코프라 g16에서 보이지 않는다.
     여기서 단일 소스로 정의하고 window.RELICS8 로도 노출한다. */
  var REL8=[
   {id:'relic_atk',   icon:'ra_rl_relic_atk',   name:'전투 문장',      desc:'아군 유닛의 피해 +10%',need:1, fam:'atk', tier:'일반'},
   {id:'relic_guard', icon:'ra_rl_relic_guard', name:'철벽 인장',      desc:'아군 유닛이 받는 피해 −8%',need:2, fam:'def', tier:'일반'},
   {id:'relic_tower', icon:'ra_rl_relic_tower', name:'수호 문장',      desc:'아군 타워 최대 체력 +10%',need:3, fam:'def', tier:'일반'},
   {id:'relic_speed', icon:'ra_rl_relic_speed', name:'바람 깃털',      desc:'아군 유닛 이동속도 +6%',need:4, fam:'sup', tier:'희귀'},
   {id:'relic_spell', icon:'ra_rl_relic_spell', name:'마력 봉인구',    desc:'주문 피해 +25%',need:5, fam:'atk', tier:'희귀'},
   {id:'relic_repair',icon:'ra_rl_relic_repair',name:'기계공의 망치',  desc:'수리 쿨던 −2초 · 수리량 +15%',need:6, fam:'sup', tier:'희귀'},
   {id:'relic_gold',  icon:'ra_rl_relic_gold',  name:'황금 엘릭서 통', desc:'엘릭서 재생 +10%',need:7, fam:'sup', tier:'희귀'},
   {id:'relic_eye',   icon:'ra_rl_relic_eye',   name:'수호자의 눈',    desc:'아군 타워 사거리 +8%',need:8, fam:'def', tier:'희귀'},
   {id:'relic_ante',  icon:'ra_rl_relic_ante',  name:'개전의 나팔',    desc:'경기 시작 엘릭서 +2',need:9, fam:'atk', tier:'전설'},
   {id:'relic_grail', icon:'ra_rl_relic_grail', name:'심판의 성배',    desc:'킹타워 피격 시 3초간 아군 피해 +12%',need:11, fam:'atk', tier:'전설'},
   {id:'relic_time',  icon:'ra_rl_relic_time',  name:'시간의 모래',    desc:'주문 쿨다운 −12%',need:13, fam:'sup', tier:'전설'},
   {id:'relic_shield',icon:'ra_rl_relic_shield',name:'불굴의 방패',    desc:'타워 파괴 직전 1회 최대 체력 25% 회복',need:15, fam:'def', tier:'전설'}];
  try{ window.RELICS8=REL8; }catch(e){}

  function list(){ try{ return String(localStorage.getItem('ra_relic_v1')||'').split(',').filter(Boolean); }catch(e){ return []; } }
  function has(id){ try{ if(typeof S!=='undefined'&&S&&S.relicList&&S.relicList.length) return S.relicList.indexOf(id)>=0; return list().indexOf(id)>=0; }catch(e){ return false; } }
  function wins(){ try{ return Math.max(0,parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0); }catch(e){ return 0; } }
  function slots(){ return wins()>=6?2:1; }
  window.__rlHas=has; window.__rlList=list; window.__rlSlots=slots;

  function defs(){ return REL8; }
  function def(id){ var a=defs(); for(var i=0;i<a.length;i++) if(a[i].id===id) return a[i]; return null; }
  function famOf(id){ var d=def(id); return (d&&d.fam)||'atk'; }
  /* 같은 계열 2개를 착용하면 그 계열 효과 +25% */
  function setOn(fam){ var a=list(), n=0; for(var i=0;i<a.length;i++) if(famOf(a[i])===fam) n++; return n>=2; }
  function mul(fam, base){ return base*(setOn(fam)?1.25:1); }

  /* ---------- 적용 훅 ---------- */
  window.applyRelics=function(){
    try{ if(typeof S!=='undefined'&&S) S.relicList=list(); }catch(e){}
    var tw=1+0.10*(setOn('def')?1.25:1);
    try{
      for(var i=0;i<towers.length;i++){ var t=towers[i]; if(t.team!=='blue'||t.__rl) continue;
        t.__rl=1;
        if(has('relic_tower')){ t.maxHp=Math.round(t.maxHp*tw); t.hp=Math.min(t.maxHp,Math.round(t.hp*tw)); }
        if(has('relic_eye')){
          var keys=['range','rng','atkRange','sightR','reach'];
          for(var k=0;k<keys.length;k++){ if(typeof t[keys[k]]==='number'&&t[keys[k]]>0){ t[keys[k]]=t[keys[k]]*1.08; break; } }
        }
      }
    }catch(e){}
  };
  try{ applyRelics=window.applyRelics; }catch(e){}

  window.spellDmg=function(d){
    d=Math.round(d*(1+0.10*(((typeof S!=='undefined'&&S&&S._sk)&&S._sk.mag2)||0)+0.08*(((typeof S!=='undefined'&&S&&S._sk)&&S._sk.skm1)||0)));   /* v881: +mag7 광휘의 인장 +8%/lv */
    if(has('relic_spell')) d=Math.round(d*mul('atk',1.25));
    return d;
  };
  try{ spellDmg=window.spellDmg; }catch(e){}

  window.saveRelicEquip=function(id){
    try{
      var a=list();
      if(id){ var i=a.indexOf(id); if(i>=0) a.splice(i,1); else { a.push(id); while(a.length>slots()) a.shift(); } }
      if(a.length) localStorage.setItem('ra_relic_v1',a.join(',')); else localStorage.removeItem('ra_relic_v1');
    }catch(e){}
  };
  try{ saveRelicEquip=window.saveRelicEquip; }catch(e){}

  /* 피해 계산 — 전투 문장(+10%) / 철벽 인장(−8%) / 심판의 성배(킹타워 피격 시 3초 +12%) */
  try{
    var _dd=dealDamage;
    dealDamage=function(e,dmg,fromTeam,fromSpell,source){
      try{
        if(fromTeam==='blue'&&e&&e.team==='red'&&!e.isTower){
          if(has('relic_atk')) dmg=Math.round(dmg*mul('atk',1.10));
          if(window.__grailUntil && Date.now()<window.__grailUntil) dmg=Math.round(dmg*1.12);
        }
        if(fromTeam==='red'&&e&&e.team==='blue'){
          if(has('relic_guard')&&!e.isTower) dmg=Math.round(dmg*mul('def',0.92));
          if(has('relic_grail')&&e.isTower&&String(e.kind||e.t||e.id||'').indexOf('king')>=0) window.__grailUntil=Date.now()+3000;
        }
      }catch(_e){}
      return _dd.call(this,e,dmg,fromTeam,fromSpell,source);
    };
  }catch(e){}

  /* 시간의 모래 — 주문 시전 후 쿨다운 12% 감소(시전 1회당 1번) */
  try{
    var _cs=castSpell;
    castSpell=function(){
      var before={}; try{ for(var k in S){ if(typeof S[k]==='number'&&/sp/i.test(k)&&/cd|cool/i.test(k)) before[k]=S[k]; } }catch(e){}
      var r=_cs.apply(this,arguments);
      try{
        if(has('relic_time')) for(var k2 in before){ if(typeof S[k2]==='number'&&S[k2]>0&&S[k2]!==before[k2]&&S[k2]>before[k2]) S[k2]=Math.max(0,S[k2]*0.88); }
      }catch(e){}
      return r;
    };
  }catch(e){}

  /* 기계공의 망치 — 수리 쿨 −2초 · 수리량 +15% */
  try{
    var _rp=repairTower;
    repairTower=function(){
      var before=null; try{ before=towers.map(function(t){ return t.hp; }); }catch(e){}
      var ok=_rp.apply(this,arguments);
      if(ok&&has('relic_repair')){
        try{
          S.repCd=Math.max(0,(S.repCd||5)-2);
          var best=-1,bd=0; for(var i=0;i<towers.length;i++){ var t=towers[i]; if(t.team!=='blue'||t.dead) continue;
            var d=t.hp-(before&&before[i]!=null?before[i]:t.hp); if(d>bd){ bd=d; best=i; } }
          if(best>=0){ var tw=towers[best], ex=Math.min(tw.maxHp-tw.hp,Math.round(tw.maxHp*mul('sup',0.15)));
            if(ex>0){ tw.hp+=ex; floats.push({x:tw.x,y:tw.y-1.4,txt:'+'+ex,t:0.9,col:'#8fe6a8',big:false}); } }
        }catch(e){}
      }
      return ok;
    };
  }catch(e){}

  /* 불굴의 방패 — 아군 타워 파괴 직전 1회 최대체력 25% 회복(경기당 1회) */
  setInterval(function(){
    try{
      if(!has('relic_shield')||window.__rlShieldUsed) return;
      for(var i=0;i<towers.length;i++){ var t=towers[i];
        if(t.team!=='blue'||!t.dead||t.__rlShieldSeen) continue;
        t.__rlShieldSeen=1; t.dead=false; t.hp=Math.round(t.maxHp*mul('def',0.25)); window.__rlShieldUsed=1;
        try{ floats.push({x:t.x,y:t.y-1.6,txt:'불굴!',t:1.1,col:'#ffd75e',big:true}); }catch(e){}
        try{ toast('불굴의 방패 — 타워가 버텼다'); }catch(e){}
        break;
      }
    }catch(e){}
  },250);

  /* 스폰 시 이동속도 */
  try{
    var _sc=spawnCard;
    spawnCard=function(key,team,x,y){
      var n0=units.length, r=_sc.apply(this,arguments);
      try{ if(team==='blue'&&has('relic_speed')){ for(var i=n0;i<units.length;i++){ var u=units[i];
        if(u&&!u.isTower&&u.c){ u.c=Object.assign({},u.c,{spd:(u.c.spd||1)*mul('sup',1.06)}); } } } }catch(e){}
      return r;
    };
  }catch(e){}

  /* ---------- UI ---------- */
  var FAM={atk:{n:'공격',c:'#e05c6e'},def:{n:'방어',c:'#5b8fe0'},sup:{n:'지원',c:'#67d98a'}};
  var TIER={'일반':'#9fb0cc','희귀':'#6fc3ff','전설':'#c58cf5'};
  var view='list', filter='all';
  try{ view=localStorage.getItem('ra_relic_view')||'list'; }catch(e){}

  function iconOf(r){ try{ return (typeof icoSrc==='function')?icoSrc(r.icon):('assets/'+r.icon+'.webp'); }catch(e){ return 'assets/'+r.icon+'.webp'; } }

  window.renderRelicList=function(){
    var box=document.getElementById('relic-list'); if(!box) return;
    try{ var pv=localStorage.getItem('ra_relic_view'); if(pv==='list'||pv==='grid') view=pv; }catch(e){}
    var w=wins(), eq=list(), sl=slots(), arr=defs();
    /* 슬롯 표시 */
    var slBox=document.getElementById('rl-slots');
    if(slBox){
      var html='';
      for(var i=0;i<sl;i++){
        var id=eq[i], d=id?def(id):null;
        html+='<div class="rl-slot'+(d?' on':' empty')+'">'
          + (d?'<img src="'+iconOf(d)+'" alt=""><span>'+d.name+'</span>':'<span class="plus">+</span><span>빈 슬롯</span>')
          + '</div>';
      }
      if(sl<2) html+='<div class="rl-slot locked"><span class="lk">🔒</span><span>6승 해금</span></div>';
      slBox.innerHTML=html;
    }
    /* 계열 필터 */
    var chips=document.getElementById('rl-chips');
    if(chips){
      chips.innerHTML=[['all','전체'],['atk','공격'],['def','방어'],['sup','지원']].map(function(f){
        return '<button type="button" data-fam="'+f[0]+'" class="'+(filter===f[0]?'on':'')+'">'+f[1]+'</button>';
      }).join('');
      chips.querySelectorAll('button').forEach(function(b){ b.onclick=function(){ filter=b.getAttribute('data-fam'); renderRelicList(); }; });
    }
    var vb=document.getElementById('rl-view');
    if(vb){
      vb.innerHTML='<button type="button" data-v="list" class="'+(view==='list'?'on':'')+'">목록</button><button type="button" data-v="grid" class="'+(view==='grid'?'on':'')+'">그리드</button>';
      vb.querySelectorAll('button').forEach(function(b){ b.onclick=function(){ view=b.getAttribute('data-v'); try{ localStorage.setItem('ra_relic_view',view); }catch(e){} renderRelicList(); }; });
    }
    box.className='rl-'+(view==='grid'?'grid':'list');
    /* 빈 상태 */
    var unlocked=arr.filter(function(r){ return w>=r.need; });
    var nextLk=arr.filter(function(r){ return w<r.need; }).sort(function(a,b){ return a.need-b.need; })[0];
    var empty='';
    if(!unlocked.length||!eq.length){
      var need=nextLk?nextLk.need:0, prev=0;
      var pct=nextLk?Math.max(0,Math.min(100,Math.round((w/Math.max(1,need))*100))):100;
      empty='<div class="rl-empty">'+(unlocked.length?'아직 착용한 유물이 없어요':'첫 승리로 첫 유물이 해금됩니다')
        + (nextLk?'<div class="rl-prog"><i style="width:'+pct+'%"></i></div><small>다음 유물 <b>'+nextLk.name+'</b> · '+w+'/'+need+'승</small>':'')
        + '</div>';
    }
    var shown=arr.filter(function(r){ return filter==='all'||(r.fam||'atk')===filter; });
    box.innerHTML=empty+shown.map(function(r){
      var on=eq.indexOf(r.id)>=0, lock=w<r.need, fam=r.fam||'atk', col=FAM[fam].c, tier=r.tier||'일반';
      if(view==='grid'){
        return '<div class="rli g fam-'+fam+(on?' on':'')+(lock?' lock':'')+'" data-id="'+r.id+'">'
          +'<img class="ricon" src="'+iconOf(r)+'" alt="">'
          +'<b>'+r.name+'</b><small style="color:'+TIER[tier]+'">'+tier+' · '+r.need+'승</small>'
          +(on?'<span class="eqmark">착용</span>':'')+(lock?'<span class="lkmark">🔒</span>':'')+'</div>';
      }
      return '<div class="rli fam-'+fam+(on?' on':'')+(lock?' lock':'')+'" data-id="'+r.id+'">'
        +'<img class="ricon" src="'+iconOf(r)+'" alt="">'
        +'<span class="rmeta"><b>'+r.name+' <em style="color:'+TIER[tier]+'">'+tier+'</em></b><small>'+r.desc+'</small></span>'
        +(lock?'<span class="rbadge lk">🔒 '+r.need+'승</span>':(on?'<span class="rbadge eq">착용 중</span>':'<span class="rbadge">착용</span>'))
        +'</div>';
    }).join('');
    box.querySelectorAll('[data-id]').forEach(function(el){
      el.onclick=function(){
        var id=el.getAttribute('data-id'), d=def(id); if(!d) return;
        if(w<d.need){ try{ toast(d.need+'승 달성 시 해금됩니다'); }catch(e){} return; }
        var cur=list();
        if(cur.indexOf(id)<0 && cur.length>=slots()){ try{ toast('유물 칸이 가득 찼어요 ('+slots()+'칸) · 하나를 해제하세요'); }catch(e){} return; }
        saveRelicEquip(id); renderRelicList();
      };
    });
    /* 세트 보너스 안내 */
    var note=document.getElementById('rl-note');
    if(note){
      var act=['atk','def','sup'].filter(setOn);
      note.innerHTML=act.length
        ? act.map(function(f){ return '<span style="color:'+FAM[f].c+'">'+FAM[f].n+' 세트 +25%</span>'; }).join(' · ')
        : '같은 계열 2개를 착용하면 그 계열 효과 +25%';
    }
    var sub2=document.getElementById('rl-sub2');
    if(sub2) sub2.innerHTML='승리로 해금 · 착용 <b>'+eq.length+'/'+sl+'칸</b>'+(sl<2?' · 6승에 2칸 개방':'');
  };

  window.ensureRelicUI=function(){
    try{ if(typeof injectCss==='function') injectCss(); }catch(e){}
    var old=document.getElementById('overlay-relic'); if(old) old.remove();
    var ov=document.createElement('div'); ov.id='overlay-relic'; ov.className='overlay hidden';
    ov.innerHTML='<div class="rpanel" id="rl-panel">'
      +'<h2><img class="hico" src="'+((typeof icoSrc==='function')?icoSrc('ra_rl_relic_atk'):'assets/ra_rl_relic_atk.webp')+'" alt="">유물</h2>'
      +'<p class="rsub" id="rl-sub2">승리로 해금</p>'
      +'<div id="rl-slots"></div>'
      +'<div id="rl-tools"><div id="rl-chips"></div><div id="rl-view"></div></div>'
      +'<div id="relic-list" class="rl-list"></div>'
      +'<div id="rl-note"></div>'
      +'<div class="sk-foot"><button id="btn-relic-close" style="border:1.5px solid #FFB300;background:rgba(18,24,43,.85);color:#FFD54F;border-radius:12px">닫기</button></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click',function(ev){ if(ev.target===ov) ov.classList.add('hidden'); });
    var cl=document.getElementById('btn-relic-close'); if(cl) cl.onclick=function(){ ov.classList.add('hidden'); };
    var n=0, tick=function(){
      var ta=document.getElementById('title-actions');
      if(ta){ var b=document.getElementById('btn-relic')||document.createElement('button');
        b.id='btn-relic'; b.innerHTML='<img class="hico" src="'+((typeof icoSrc==='function')?icoSrc('ra_rl_relic_atk'):'assets/ra_rl_relic_atk.webp')+'" alt="">유물';
        b.onclick=function(){ renderRelicList(); ov.classList.remove('hidden'); };
        if(b.parentNode!==ta){ var hof=document.getElementById('btn-hof'); if(hof&&hof.parentNode===ta) ta.insertBefore(b,hof); else ta.appendChild(b); }
        return; }
      if(++n<40) setTimeout(tick,50); };
    setTimeout(tick,50);
  };
  try{ ensureRelicUI(); }catch(e){}
  try{ if(document.getElementById('relic-list')) renderRelicList(); }catch(e){}
})();
