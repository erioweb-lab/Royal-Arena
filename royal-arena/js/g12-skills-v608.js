/* royal-arena v608 — 전술연구소 2배 확장(9→18스킬, t4~t6)+💾 저장 버튼(미저장 변경 커밋 모델) */
'use strict';
(function(){
 if(typeof SKILLS==='undefined'||typeof colSkill!=='function'){ return; }
 /* 1) 신규 스킬 9종 — 티어 4~6 (효과는 기존 계열 캐시 키로 접어 적용 → 전투 공식 무수정) */
 var NEW=[
  {id:'off4',col:'⚔️',tier:4,name:'정예 훈련',desc:'아군 유닛 공격력 +8%'},
  {id:'off5',col:'⚔️',tier:5,name:'전투 구호',desc:'아군 유닛 공격력 추가 +6%'},
  {id:'off6',col:'⚔️',tier:6,name:'왕실 원정군',desc:'아군 유닛 공격력 추가 +12%'},
  {id:'def4',col:'🛡️',tier:4,name:'증축 요새',desc:'아군 타워 최대 체력 +10%'},
  {id:'def5',col:'🛡️',tier:5,name:'긴급 수리',desc:'타워 수리 엘릭서 비용 −1'},
  {id:'def6',col:'🛡️',tier:6,name:'불굴의 성벽',desc:'아군 타워 최대 체력 추가 +10%'},
  {id:'mag4',col:'🧪',tier:4,name:'심층 정수',desc:'엘릭서 회복 +6%'},
  {id:'mag5',col:'🧪',tier:5,name:'주문 숙달',desc:'주문 피해 +10%'},
  {id:'mag6',col:'🧪',tier:6,name:'영원의 샘',desc:'엘릭서 회복 추가 +6%'},
  {id:'off7',col:'⚔️',tier:7,name:'치명적 일격',desc:'크리티컬 확률 +5%'},
  {id:'off8',col:'⚔️',tier:8,name:'정밀 조준',desc:'아군 유닛 공격 속도 +4%'},
  {id:'def7',col:'🛡️',tier:7,name:'가호의 문양',desc:'아군 피해 감소 3%'},
  {id:'def8',col:'🛡️',tier:8,name:'재생의 룬',desc:'아군 타워 초당 수리 +15'},
  {id:'mag7',col:'🧪',tier:7,name:'광휘의 인장',desc:'주문 피해 추가 +8%'},
  {id:'mag8',col:'🧪',tier:8,name:'확산의 파동',desc:'주문 범위 +10%'}];
 NEW.forEach(function(s){ if(!SKILLS.some(function(x){ return x.id===s.id; })) SKILLS.push(s); });
 /* 2) 적용 — 신규 스킬 레벨을 동일 계열 기존 키에 합산(off4=off1과 동일 +8%/lvl 등) */
 window.applySkills=function(){ try{
   S._sk={off1:skillLv('off1')+skillLv('off4'),off2:skillLv('off2')+skillLv('off5'),off3:skillLv('off3')+skillLv('off6'),
          def2:skillLv('def2')+skillLv('def5'),
          mag1:skillLv('mag1')+skillLv('mag4'),mag2:skillLv('mag2')+skillLv('mag5')+skillLv('mag7'),mag3:skillLv('mag3')+skillLv('mag6'),
          skc1:skillLv('off7'),skc2:skillLv('off8'),skf1:skillLv('def7'),skr1:skillLv('def8'),skm2:skillLv('mag8')};
   var hb=1+0.10*skillLv('def1')+0.10*skillLv('def3')+0.10*skillLv('def4')+0.10*skillLv('def6');
   for(var i=0;i<towers.length;i++){ var t=towers[i]; if(t.team==='blue'){ t.maxHp=Math.round(t.maxHp*hb); t.hp=t.maxHp; } }
 }catch(e){} };
 /* 3) 미저장 변경(작업 복사본) 모델 — 💾 저장 시에만 localStorage 반영 */
 var W=null, WSP=0;
 function wStart(){ W={}; try{ var o=skillsObj()||{}; for(var k in o) if(o[k]) W[k]=o[k]; WSP=spState().sp; }catch(e){ W={}; WSP=0; } }
 function wLv(id){ return (W&&W[id])||0; }
 function wCanBuy(d){ if(wLv(d.id)>=3) return false; if(WSP<1) return false;
   if(d.tier>=2){ var lo=colSkill(d.col,d.tier-1); if(lo&&wLv(lo.id)<2) return false; } return true; }
 function wBuy(id){ var d=null; for(var i=0;i<SKILLS.length;i++) if(SKILLS[i].id===id) d=SKILLS[i];
   if(!d||!wCanBuy(d)) return false; W[id]=wLv(id)+1; WSP-=1; return true; }
 function wRefund(id){ var lv=wLv(id); if(lv<=0) return false;
   var d=null; for(var i=0;i<SKILLS.length;i++) if(SKILLS[i].id===id) d=SKILLS[i]; if(!d) return false;
   var back=lv; W[id]=0;
   [colSkill(d.col,d.tier+1),colSkill(d.col,d.tier+2)].forEach(function(n){ if(n&&wLv(n.id)>0){ back+=wLv(n.id); W[n.id]=0; } });
   WSP+=back; return true; }
 function wReset(){ var back=0; for(var k in W) back+=(W[k]||0); WSP+=back; W={}; }
 function wDirty(){ if(!W) return false; var o={}; try{ o=skillsObj()||{}; }catch(e){}
   var ks={},k; for(k in W) ks[k]=1; for(k in o) ks[k]=1;
   for(k in ks) if((W[k]||0)!==(o[k]||0)) return true;
   return WSP!==spState().sp; }
 function wCommit(){ var o={}; for(var k in W) if(W[k]) o[k]=W[k]; skillsSave(o); var st=spState(); st.sp=WSP; spSave(st); wStart(); }
 window.renderSkillList=function(){
   var box=document.getElementById('sk-grid'); if(!box) return;
   var ov0=box.closest('.overlay')||document; var foot0=(ov0.querySelectorAll?ov0.querySelector('.sk-foot'):null);
   if(foot0){ foot0.style.setProperty('display','grid','important'); foot0.style.setProperty('grid-template-columns','repeat(3,1fr)','important'); foot0.style.setProperty('gap','8px','important');
     foot0.querySelectorAll('button').forEach(function(bt){ ['width','min-width','max-width','flex','flex-basis','margin','justify-self','position','inset','right','left','top','bottom','transform'].forEach(function(p){ bt.style.removeProperty(p); }); bt.style.setProperty('position','static','important'); bt.style.setProperty('width','auto','important'); bt.style.setProperty('min-width','0','important'); bt.style.setProperty('margin','0','important'); bt.style.setProperty('justify-self','stretch','important'); bt.style.setProperty('transform','none','important'); }); }
   if(box){ box.style.setProperty('display','grid','important'); box.style.setProperty('grid-template-columns','repeat(3,1fr)','important'); box.style.setProperty('gap','6px','important'); box.querySelectorAll('.sk-col,.tk-col').forEach(function(c){ c.style.setProperty('min-width','0','important'); c.style.setProperty('flex','none','important'); }); }
   if(!W) wStart();
   var sp=document.getElementById('sk-sp');
   if(sp) sp.textContent='보유 SP: '+WSP+' · 누적 획득: '+spState().total+' — 변경 후 [💾 저장]';
   box.innerHTML='';
   ['⚔️','🛡️','🧪'].forEach(function(c){
     var colDiv=document.createElement('div'); colDiv.className='sk-col';
     SKILLS.filter(function(s){ return s.col===c; }).forEach(function(d){
       var lv=wLv(d.id);
       var locked=(d.tier>=2&&wLv(colSkill(d.col,d.tier-1).id)<2);
       var item=document.createElement('div'); item.className='sk-item t'+d.tier;
       item.innerHTML='<b>'+d.col+' '+d.name+'</b><small>'+d.desc+'</small><span class="sk-lv">Lv '+lv+'/3</span>';
       var minus=document.createElement('button'); minus.textContent='−'; minus.disabled=lv<=0;
       minus.onclick=function(){ wRefund(d.id); renderSkillList(); };
       var plus=document.createElement('button'); plus.textContent='+'; plus.disabled=(locked||!wCanBuy(d));
       if(locked) plus.title='하위 티어 Lv 2 필요';
       plus.onclick=function(){ wBuy(d.id); renderSkillList(); };
       item.appendChild(plus); item.appendChild(minus);
       item.style.setProperty('display','flex','important');
       item.style.setProperty('flex-direction','column','important');
       item.style.setProperty('min-height','106px','important');
       item.style.setProperty('padding','6px 8px','important');
       item.style.setProperty('box-sizing','border-box','important');
       item.style.setProperty('position','static','important');
       var ib=item.querySelector('b'), is=item.querySelector('small'), il=item.querySelector('.sk-lv');
       var main=document.createElement('div'); main.className='sk-main';
       main.style.setProperty('min-width','0','important'); main.style.setProperty('display','block','important'); main.style.setProperty('flex','1 1 auto','important');
       if(ib){main.appendChild(ib);ib.style.setProperty('width','auto','important');ib.style.setProperty('white-space','normal','important');ib.style.setProperty('display','block','important');}
       if(is){main.appendChild(is);is.style.setProperty('width','auto','important');is.style.setProperty('white-space','normal','important');is.style.setProperty('display','block','important');}
       if(il){main.appendChild(il);il.style.setProperty('display','block','important');il.style.setProperty('white-space','nowrap','important');}
       item.insertBefore(main,item.firstChild);
       var brow=document.createElement('div'); brow.className='tk-btns';
       brow.style.setProperty('display','grid','important');
       brow.style.setProperty('grid-template-columns','1fr 1fr','important');
       brow.style.setProperty('gap','4px','important');
       brow.style.setProperty('margin-top','4px','important');
       [minus,plus].forEach(function(bt){ bt.style.setProperty('position','static','important'); bt.style.setProperty('transform','none','important'); bt.style.setProperty('right','auto','important'); bt.style.setProperty('top','auto','important'); bt.style.setProperty('width','100%','important'); bt.style.setProperty('min-width','0','important'); bt.style.setProperty('height','24px','important'); bt.style.setProperty('min-height','0','important'); bt.style.setProperty('margin','0','important'); bt.style.setProperty('padding','0','important'); bt.style.setProperty('font-size','13px','important'); bt.style.setProperty('border-radius','6px','important'); bt.style.setProperty('line-height','1','important'); brow.appendChild(bt); });
       item.appendChild(brow);
       colDiv.style.setProperty('min-width','0','important');
       colDiv.appendChild(item);
     });
     box.appendChild(colDiv);
   });
   var sv=document.getElementById('btn-skill-save');
   if(sv) sv.textContent=wDirty()?'💾 저장 (미저장 있음)':'💾 저장';
 };
 function fixFoot(ov){
   var rs=document.getElementById('btn-skill-reset'), cl=document.getElementById('btn-skill-close');
   if(!rs||!cl) return;
   if(rs.textContent!=='초기화') rs.textContent='초기화';
   var sv=document.getElementById('btn-skill-save');
   if(!sv){
     sv=document.createElement('button'); sv.id='btn-skill-save'; sv.textContent='💾 저장';
     sv.onclick=function(){ if(!wDirty()){ try{ toast('변경된 연구가 없습니다'); }catch(e){} return; }
       wCommit(); renderSkillList(); try{ toast('💾 연구 내용을 저장했습니다'); }catch(e){} try{ sfx('tap'); }catch(e){} };
   }
   var foot2=document.getElementById('sk-foot2'), created=false;
   if(!foot2){
     created=true;
     foot2=document.createElement('div'); foot2.id='sk-foot2';
     var oldf=ov.querySelector('.sk-foot');
     if(oldf&&oldf.parentNode) oldf.parentNode.replaceChild(foot2,oldf); else (ov.querySelector('.rpanel')||ov).appendChild(foot2);
   }
   var want=[sv,rs,cl], cur=[].slice.call(foot2.children);
   var ok=(cur.length===3&&cur[0]===sv&&cur[1]===rs&&cur[2]===cl);
   if(!ok){
     foot2.querySelectorAll(':scope > :not(#btn-skill-save):not(#btn-skill-reset):not(#btn-skill-close)').forEach(function(el){ while(el.firstChild) foot2.insertBefore(el.firstChild,el); el.remove(); });
     want.forEach(function(b){ foot2.appendChild(b); });
   }
   if(created){
     foot2.style.setProperty('display','grid','important');
     foot2.style.setProperty('grid-template-columns','repeat(3,1fr)','important');
     foot2.style.setProperty('gap','8px','important');
     foot2.style.setProperty('align-items','stretch','important');
     foot2.style.setProperty('margin','6px 0 0','important');
     foot2.style.setProperty('flex','none','important');
   }
   if(created||!ok){
     want.forEach(function(bt){ if(!bt) return;
       ['width','min-width','max-width','flex','flex-basis','margin','position','inset','right','left','top','bottom','transform','justify-self'].forEach(function(p){ bt.style.removeProperty(p); });
       bt.style.setProperty('position','static','important');
       bt.style.setProperty('width','auto','important');
       bt.style.setProperty('min-width','0','important');
       bt.style.setProperty('margin','0','important');
       bt.style.setProperty('height','38px','important');
       bt.style.setProperty('padding','6px 4px','important');
       bt.style.setProperty('box-sizing','border-box','important');
       bt.style.setProperty('white-space','nowrap','important');
       bt.style.setProperty('overflow','hidden','important');
       bt.style.setProperty('text-overflow','ellipsis','important');
       bt.style.setProperty('transform','none','important');
       bt.style.setProperty('justify-self','stretch','important');
     });
     try{ var csr=getComputedStyle(rs);
       sv.style.setProperty('background-image',csr.backgroundImage==='none'?'linear-gradient(180deg,#1c2333,#141824)':csr.backgroundImage,'important');
       sv.style.setProperty('background-color',csr.backgroundColor,'important');
       sv.style.setProperty('border',csr.borderTopWidth+' '+csr.borderTopStyle+' '+csr.borderTopColor,'important');
       sv.style.setProperty('color',csr.color,'important');
       sv.style.setProperty('border-radius',csr.borderRadius,'important');
       sv.style.setProperty('font-weight',csr.fontWeight,'important');
     }catch(e){}
   }
 }
 function patchUI(){
   var ov=document.getElementById('overlay-skill'); if(!ov) return false;
   var rp=ov.querySelector('.rpanel'); if(!rp) return false;
   var rs=document.getElementById('btn-skill-reset'), cl=document.getElementById('btn-skill-close');
   if(!rs||!cl) return false;
   if(!document.getElementById('btn-skill-save')){
     var sv0=document.createElement('button'); sv0.id='btn-skill-save'; sv0.textContent='💾 저장';
     (rs.parentNode||rp).insertBefore(sv0,rs);
   }
   var sv=document.getElementById('btn-skill-save');
   sv.onclick=function(){ if(!wDirty()){ try{ toast('변경된 연구가 없습니다'); }catch(e){} return; }
     wCommit(); renderSkillList(); try{ toast('💾 연구 내용을 저장했습니다'); }catch(e){} try{ sfx('tap'); }catch(e){} };
   rs.onclick=function(){ wReset(); renderSkillList(); };
   cl.onclick=function(){ wStart(); ov.classList.add('hidden'); };
   var sub=ov.querySelector('.sk-sub')||ov.querySelector('.rsub'); if(sub) sub.textContent='지도 클리어 보상 SP로 영구 강화 — 변경 후 [💾 저장]을 눌러야 적용됩니다';
   var g=document.getElementById('sk-grid');
   if(g){ g.style.setProperty('flex-wrap','wrap','important');
     g.querySelectorAll('.sk-col,.tk-col').forEach(function(c){ c.style.setProperty('flex','1 1 44%','important'); c.style.setProperty('min-width','150px','important'); });
   }
   fixFoot(ov);
   if(!document.getElementById('sk-style-v608')){
     var st=document.createElement('style'); st.id='sk-style-v608';
     st.textContent=".sk-item.t4{border-color:#4fc3f7}.sk-item.t5{border-color:#ffb74d}.sk-item.t6{border-color:#ef5350}.sk-item.t7{border-color:#ffd54f}.sk-item.t8{border-color:#e040fb}";
     document.head.appendChild(st);
   }
   return true;
 }
 var n=0; var tick=function(){ if(patchUI()||++n>40) return; setTimeout(tick,250); }; tick();
 setInterval(function(){ var ov=document.getElementById('overlay-skill'); if(ov&&!ov.classList.contains('hidden')){ if(document.getElementById('btn-skill-save')) document.getElementById('btn-skill-save').textContent=wDirty()?'💾 저장 (미저장 있음)':'💾 저장'; } },1500);
 if(!window.__skMO){
   var mo=new MutationObserver(function(){ var ov=document.getElementById('overlay-skill'); if(ov&&!ov.classList.contains('hidden')) fixFoot(ov); });
   mo.observe(document.body,{childList:true,subtree:true}); window.__skMO=mo;
 }
})();
