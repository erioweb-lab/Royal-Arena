/* v771: 전술연구소 스킬트리 개편 (A+B+C)
   A. 죽은 스킬 부활 — 확산의 파동(mag8) → "엘릭서 최대치 도달 시 다음 카드 −2코스트"
   B. 티어 게이트 완화 — '이전 티어 Lv2' → '계열 누적 4 SP'(통행료 제거)
   C. 캡스톤(T5) 비용 2 SP/레벨 — 계열 만렙 12→18 SP, 전 계열 54 SP(특화 강제)
   총 SP 예산 27은 불변. */
(function(){
  'use strict';
  if(typeof SKILLS==='undefined'||typeof skillLv!=='function') return;

  function tierOf(d){ return d&&d.tier?d.tier:1; }
  function costOf(d){ return tierOf(d)>=5?2:1; }
  function find(id){ for(var i=0;i<SKILLS.length;i++) if(SKILLS[i].id===id) return SKILLS[i]; return null; }
  function lvOf(o,id){ return (o&&o[id])||0; }

  /* ── A. mag8 효과 재정의 ───────────────────────────── */
  var origEff=(typeof window.__effCost==='function')?window.__effCost:null;
  window.__effCost=function(side,key){
    var base=origEff?origEff(side,key):((CARDS[key]||{}).cost||0);
    try{
      var cap=(typeof ELX_MAX!=='undefined')?ELX_MAX:15;
      if(side===P && key && skillLv('mag8')>0 && P.elixir>=cap-0.01){
        return Math.max(0, base - 2*Math.min(1,skillLv('mag8')));
      }
    }catch(e){}
    return base;
  };
  /* SKILLS 정의 문구 교체(UI 표기) */
  (function(){ var d=find('mag8'); if(d){ d.name='마력 방류'; d.desc='엘릭서 최대치 도달 시 다음 카드 −2코스트(레벨당 1회 갱신)'; } })();

  /* ── B+C. 비용·게이트 재정의 ──────────────────────── */
  function colSpent(o,col){ var s=0; for(var i=0;i<SKILLS.length;i++){ var d=SKILLS[i]; if(d.col===col) s+=lvOf(o,d.id)*costOf(d); } return s; }
  window.__raSkillCost=costOf;
  window.__raSkillColSpent=function(o,col){ return colSpent(o||skillsObj(),col); };

  /* 실제 구매 경로(canBuySkill·buySkill) 재정의 — 비용 반영 */
  window.canBuySkill=function(id){
    var d=find(id); if(!d) return false;
    var o=skillsObj(); if(lvOf(o,id)>=3) return false;
    if(spState().sp<costOf(d)) return false;
    if(tierOf(d)>=2 && colSpent(o,d.col)<4) return false;   /* 계열 누적 4SP */
    return true;
  };
  window.buySkill=function(id){
    if(!window.canBuySkill(id)) return false;
    var d=find(id), o=skillsObj(), st=spState();
    st.sp-=costOf(d); o[id]=lvOf(o,id)+1; skillsSave(o); spSave(st); return true;
  };
  window.refundSkill=function(id){
    var d=find(id), o=skillsObj(), lv=lvOf(o,id); if(!d||lv<=0) return false;
    var back=lv*costOf(d);
    [colSkill(d.col,d.tier+1),colSkill(d.col,d.tier+2)].forEach(function(n){ if(n&&lvOf(o,n.id)>0){ back+=lvOf(o,n.id)*costOf(n); o[n.id]=0; } });
    o[id]=0; var st=spState(); st.sp+=back; skillsSave(o); spSave(st); return true;
  };

  /* ── 마이그레이션: 새 비용 기준으로 1회 전액 환불 ── */
  (function(){
    try{
      if(localStorage.getItem('ra_sk_mig_v771')) return;
      var o=skillsObj(), back=0, any=false;
      for(var k in o){ var lv=o[k]||0; if(lv>0){ var d=find(k); back+=lv*(d?costOf(d):1); any=true; } }
      if(any){ var st=spState(); st.sp=(st.sp||0)+back; spSave(st); skillsSave({}); }
      localStorage.setItem('ra_sk_mig_v771','1');
    }catch(e){}
  })();

  /* ── 스킬 UI: 드래프트 모델 + 새 비용/게이트 ──────── */
  var W=null, WSP=0;
  function wStart(){ W={}; try{ var o=skillsObj()||{}; for(var k in o) if(o[k]) W[k]=o[k]; WSP=spState().sp; }catch(e){ W={}; WSP=0; } }
  function wLv(id){ return lvOf(W,id); }
  function wCol(col){ return colSpent(W,col); }
  function wCanBuy(d){
    if(wLv(d.id)>=3) return false;
    if(WSP<costOf(d)) return false;
    if(tierOf(d)>=2 && wCol(d.col)<4) return false;
    return true;
  }
  function wBuy(id){ var d=find(id); if(!d||!wCanBuy(d)) return false; W[id]=wLv(id)+1; WSP-=costOf(d); return true; }
  function wRefund(id){
    var d=find(id), lv=wLv(id); if(!d||lv<=0) return false;
    var back=lv*costOf(d);
    [colSkill(d.col,d.tier+1),colSkill(d.col,d.tier+2)].forEach(function(n){ if(n&&wLv(n.id)>0){ back+=wLv(n.id)*costOf(n); W[n.id]=0; } });
    W[id]=0; WSP+=back; return true;
  }
  function wReset(){ var b=0; for(var k in W) b+=(W[k]||0)*(find(k)?costOf(find(k)):1); WSP+=b; W={}; }
  function wDirty(){ if(!W) return false; var o={}; try{ o=skillsObj()||{}; }catch(e){}
    var ks={},k; for(k in W) ks[k]=1; for(k in o) ks[k]=1;
    for(k in ks) if((W[k]||0)!==(o[k]||0)) return true;
    return WSP!==spState().sp; }
  function wCommit(){ var o={}; for(var k in W) if(W[k]) o[k]=W[k]; skillsSave(o); var st=spState(); st.sp=WSP; spSave(st); wStart(); }

  window.renderSkillList=function(){
    var box=document.getElementById('sk-grid'); if(!box) return;
    if(!W) wStart();
    var spEl=document.getElementById('sk-sp');
    if(spEl) spEl.textContent='보유 SP: '+WSP+' · 누적 획득: '+spState().total+' — 변경 후 [💾 저장]';
    box.innerHTML='';
    ['⚔️','🛡️','🧪'].forEach(function(col){
      var colDiv=document.createElement('div'); colDiv.className='sk-col';
      var used=wCol(col);
      var head=document.createElement('div');
      head.style.cssText='text-align:center;font:700 10.5px/1.4 Jua,sans-serif;color:'+(used>=4?'#9ff0b6':'#9fb0d6')+';margin:0 0 2px';
      head.textContent=col+' 계열 '+used+' SP'+(used<4?' (게이트 4)':' ✓');
      colDiv.appendChild(head);
      SKILLS.filter(function(s){ return s.col===col; }).forEach(function(d){
        var lv=wLv(d.id), c=costOf(d);
        var locked=(tierOf(d)>=2 && used<4);
        var item=document.createElement('div'); item.className='sk-item t'+d.tier+(tierOf(d)>=5?' cap':'');
        var tag=(tierOf(d)>=5?' 👑':'')+(c>1?' ·'+c+'SP':'');
        item.innerHTML='<b>'+d.col+' '+d.name+tag+'</b><small>'+d.desc+'</small><span class="sk-lv">Lv '+lv+'/3</span>';
        var brow=document.createElement('div'); brow.className='tk-btns';
        brow.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px';
        var minus=document.createElement('button'); minus.textContent='−'; minus.disabled=lv<=0;
        minus.onclick=function(){ wRefund(d.id); window.renderSkillList(); };
        var plus=document.createElement('button'); plus.textContent='+'; plus.disabled=(locked||!wCanBuy(d));
        if(locked) plus.title='같은 계열 4 SP 필요';
        else if(!wCanBuy(d)&&lv<3) plus.title='SP '+c+' 필요';
        plus.onclick=function(){ wBuy(d.id); window.renderSkillList(); };
        /* v772: 기존 #sk-style 의 '.sk-item button{position:absolute}' 를 무력화해야 레벨 텍스트와 겹치지 않는다 */
        [minus,plus].forEach(function(bt){
          ['position','inset','right','left','top','bottom','transform','width','min-width','max-width','height','min-height','margin','padding','font-size','line-height','border-radius','display','box-sizing'].forEach(function(k){ bt.style.removeProperty(k); });
          bt.style.setProperty('position','static','important');
          bt.style.setProperty('transform','none','important');
          bt.style.setProperty('right','auto','important'); bt.style.setProperty('left','auto','important');
          bt.style.setProperty('top','auto','important'); bt.style.setProperty('bottom','auto','important');
          bt.style.setProperty('width','100%','important'); bt.style.setProperty('min-width','0','important');
          bt.style.setProperty('height','22px','important'); bt.style.setProperty('min-height','0','important');
          bt.style.setProperty('margin','0','important'); bt.style.setProperty('padding','0','important');
          bt.style.setProperty('font','700 13px/1 Jua,sans-serif','important');
          bt.style.setProperty('border-radius','6px','important');
          bt.style.setProperty('box-sizing','border-box','important');
          bt.style.setProperty('display','block','important');
          brow.appendChild(bt);
        });
        item.appendChild(brow);
        /* v772: 항목 자체도 절대배치 여백(44px) 제거 + 내부 정렬 고정 */
        item.style.setProperty('min-height','0','important');
        item.style.setProperty('padding','6px 7px','important');
        item.style.setProperty('box-sizing','border-box','important');
        item.style.setProperty('display','flex','important');
        item.style.setProperty('flex-direction','column','important');
        item.style.setProperty('justify-content','space-between','important');
        item.style.setProperty('gap','2px','important');
        item.style.setProperty('overflow','hidden','important');
        var bEl=item.querySelector('b'), sEl=item.querySelector('small'), lEl=item.querySelector('.sk-lv');
        if(bEl){ bEl.style.setProperty('display','block','important'); bEl.style.setProperty('white-space','normal','important'); bEl.style.setProperty('font-size','11px','important'); bEl.style.setProperty('line-height','1.25','important'); }
        if(sEl){ sEl.style.setProperty('display','block','important'); sEl.style.setProperty('white-space','normal','important'); sEl.style.setProperty('font-size','9.5px','important'); sEl.style.setProperty('line-height','1.2','important'); sEl.style.setProperty('margin','1px 0 3px','important'); }
        if(lEl){ lEl.style.setProperty('display','block','important'); lEl.style.setProperty('font-size','10px','important'); lEl.style.setProperty('white-space','nowrap','important'); }
        colDiv.appendChild(item);
      });
      box.appendChild(colDiv);
    });
    box.style.setProperty('display','grid','important');
    box.style.setProperty('grid-template-columns','repeat(3,1fr)','important');
    box.style.setProperty('gap','5px','important');
    box.style.setProperty('align-content','start','important');
    var sv=document.getElementById('btn-skill-save');
    if(sv) sv.textContent='💾 저장';
  };

  /* 저장 버튼 배선 — 기존 노드 우선, 없으면 생성 */
  function wire(){
    var ov=document.getElementById('overlay-skill'); if(!ov) return false;
    var rs=document.getElementById('btn-skill-reset'), cl=document.getElementById('btn-skill-close');
    if(!rs||!cl) return false;
    var sv=document.getElementById('btn-skill-save');
    if(!sv){ sv=document.createElement('button'); sv.id='btn-skill-save'; (rs.parentNode||ov).insertBefore(sv,rs); }
    sv.textContent='💾 저장';
    sv.onclick=function(){ if(!wDirty()){ try{toast('변경된 연구가 없습니다');}catch(e){} return; } wCommit(); window.renderSkillList(); try{toast('💾 연구 내용을 저장했습니다');}catch(e){} };
    rs.onclick=function(){ wReset(); window.renderSkillList(); };
    cl.onclick=function(){ wStart(); ov.classList.add('hidden'); };
    var sub=ov.querySelector('.sk-sub')||ov.querySelector('.rsub');
    if(sub) sub.textContent='계열 한 곳을 깊게 — 캡스톤(T5)은 2 SP/레벨. 변경 후 [💾 저장]';
    return true;
  }
  var n=0, tick=function(){ if(wire()||++n>40) return; setTimeout(tick,300); }; tick();
  setInterval(function(){ var ov=document.getElementById('overlay-skill'); if(ov&&!ov.classList.contains('hidden')) wire(); },1800);

  window.__raSkillTree=function(){
    var o=skillsObj(), out={sp:spState(), cols:{}, maxCost:0};
    ['⚔️','🛡️','🧪'].forEach(function(c){ out.cols[c]={spent:colSpent(o,c),max:18}; });
    out.totalMax=54; out.cost5=2; out.gate=4;
    return out;
  };
})();
