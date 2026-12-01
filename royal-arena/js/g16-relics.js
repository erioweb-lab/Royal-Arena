/* ================= v678: 유물 8종 정비 + 다중 착용(1~2칸) =================
   기존 applyRelics 는 relic_tower 1종만 처리했고, 나머지는 적용 지점이 흩어져 있었다.
   이 모듈은 로드 순서상 마지막이므로 전역 바인딩을 덮어써 단일 진입점을 만든다. */
(function(){
'use strict';
  function list(){ try{ return String(localStorage.getItem('ra_relic_v1')||'').split(',').filter(Boolean); }catch(e){ return []; } }
  function has(id){ try{ if(typeof S!=='undefined'&&S&&S.relicList&&S.relicList.length) return S.relicList.indexOf(id)>=0; return list().indexOf(id)>=0; }catch(e){ return false; } }
  function slots(){ try{ var w=Math.max(0,parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0); return w>=6?2:1; }catch(e){ return 1; } }
  window.__rlHas=has; window.__rlList=list; window.__rlSlots=slots;

  /* 타워 체력 유물 — 기존 applyRelics 대체 */
  window.applyRelics=function(){
    try{ if(typeof S!=='undefined'&&S) S.relicList=list(); }catch(e){}
    if(!has('relic_tower')) return;
    try{ for(const t of towers){ if(t.team==='blue'&&!t.__rl){ t.__rl=1; t.maxHp=Math.round(t.maxHp*1.1); t.hp=Math.min(t.maxHp,Math.round(t.hp*1.1)); } } }catch(e){}
  };
  try{ applyRelics=window.applyRelics; }catch(e){}

  /* 주문 피해 +25% */
  window.spellDmg=function(d){ d=Math.round(d*(1+0.10*(((typeof S!=='undefined'&&S&&S._sk)&&S._sk.mag2)||0))); return has('relic_spell')?Math.round(d*1.25):d; };
  try{ spellDmg=window.spellDmg; }catch(e){}

  /* 장착 토글 + 칸수 제한 */
  window.saveRelicEquip=function(id){ try{ var a=list(); if(id){ var i=a.indexOf(id); if(i>=0) a.splice(i,1); else { a.push(id); while(a.length>slots()) a.shift(); } }
      if(a.length) localStorage.setItem('ra_relic_v1',a.join(',')); else localStorage.removeItem('ra_relic_v1'); }catch(e){} };
  try{ saveRelicEquip=window.saveRelicEquip; }catch(e){}

  /* 피해 계산 — 전투 문장(+10%) / 철벽 인장(-8%) */
  try{
    var _dd=dealDamage;
    dealDamage=function(e,dmg,fromTeam,fromSpell,source){
      if(fromTeam==='blue'&&e&&e.team==='red'&&!e.isTower&&has('relic_atk')) dmg=Math.round(dmg*1.1);
      if(fromTeam==='red'&&e&&e.team==='blue'&&has('relic_guard')) dmg=Math.round(dmg*0.92);
      return _dd.call(this,e,dmg,fromTeam,fromSpell,source);
    };
  }catch(e){}

  /* 착용 UI — 목록 기반 렌더(중복 정의 파일을 덮어씀) */
  window.renderRelicList=function(){
    var box=document.getElementById('relic-list'); if(!box) return;
    var wins=0; try{ wins=Math.max(0,parseInt(localStorage.getItem('ra_wins_v1')||'0',10)||0); }catch(e){}
    var eq=list(), arr=(typeof RELICS8!=='undefined'&&RELICS8)||[]; box.innerHTML='';
    arr.forEach(function(r){
      var on=eq.indexOf(r.id)>=0, lock=wins<r.need;
      var d=document.createElement('div'); d.className='rli'+(on?' on':'')+(lock?' lock':'');
      var ic=document.createElement('span'); ic.className='ricon'; ic.textContent='◆';
      try{ var im=document.createElement('img'); im.className='ricon'; im.src=(typeof icoSrc==='function')?icoSrc(r.icon):('assets/'+r.icon+'.webp'); im.alt=''; ic=im; }catch(e){}
      d.appendChild(ic);
      var meta=document.createElement('span'); meta.className='rmeta'; meta.innerHTML='<b>'+r.name+'</b><small>'+r.desc+'</small>'; d.appendChild(meta);
      var bd=document.createElement('span');
      if(lock){ bd.className='rbadge lk'; bd.textContent='🔒 '+r.need+'승'; }
      else if(on){ bd.className='rbadge eq'; bd.textContent='착용 중'; }
      else { bd.className='rbadge'; bd.textContent='착용'; }
      d.appendChild(bd);
      d.onclick=function(){
        if(lock){ try{ toast(r.need+'승 달성 시 해금됩니다'); }catch(e){} return; }
        if(!on&&eq.filter(Boolean).length>=slots()){ try{ toast('유물 칸이 가득 찼어요 ('+slots()+'칸)'); }catch(e){} return; }
        saveRelicEquip(r.id); renderRelicList();
      };
      box.appendChild(d);
    });
  };

  /* v678: 타워는 startMatch 리셋 시점에 아직 생성 전 → 생성 후 적용되도록 폴링(멱등: t.__rl) */
  setInterval(function(){
    try{
      if(typeof has!=='function') return;
      if(!has('relic_tower')) return;
      for(const t of towers){ if(t.team==='blue'&&!t.__rl){ t.__rl=1; t.maxHp=Math.round(t.maxHp*1.1); t.hp=Math.min(t.maxHp,Math.round(t.hp*1.1)); } }
    }catch(e){}
  },500);

  /* v679: 바람 깃털 — 아군 유닛 이동속도 +6% (스폰 시 카드 사본에 반영) */
  try{
    var _sc=spawnCard;
    spawnCard=function(key,team,x,y){
      var n0=units.length, r=_sc.apply(this,arguments);
      try{ if(team==='blue'&&has('relic_speed')){ for(var i=n0;i<units.length;i++){ var u=units[i];
        if(u&&!u.isTower&&u.c){ u.c=Object.assign({},u.c,{spd:(u.c.spd||1)*1.06}); } } } }catch(e){}
      return r;
    };
  }catch(e){}

  /* v679: 기계공의 망치 — 수리 쿨 −2초 · 수리량 +15% */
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
          if(best>=0){ var tw=towers[best], ex=Math.min(tw.maxHp-tw.hp,Math.round(tw.maxHp*0.15));
            if(ex>0){ tw.hp+=ex; floats.push({x:tw.x,y:tw.y-1.4,txt:'+'+ex,t:0.9,col:'#8fe6a8',big:false}); } }
        }catch(e){}
      }
      return ok;
    };
  }catch(e){}
  try{ if(document.getElementById('relic-list')) renderRelicList(); }catch(e){}
})();
