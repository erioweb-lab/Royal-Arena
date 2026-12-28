/* v771: 전술연구소 스킬트리 개편 (A+B+C)
   A. 죽은 스킬 부활 — 확산의 파동(mag8) → "엘릭서 최대치 도달 시 다음 카드 −2코스트"
   B. 티어 게이트 완화 — '이전 티어 Lv2' → '계열 누적 4 SP'(통행료 제거)
   C. 캡스톤(T5) 비용 2 SP/레벨 — 계열 만렙 12→18 SP, 전 계열 54 SP(특화 강제)
   총 SP 예산 27은 불변. */
(function(){
  'use strict';
  if(typeof SKILLS==='undefined'||typeof skillLv!=='function') return;

  function tierOf(d){ return d&&d.tier?d.tier:1; }
  var MAXLV = 5;          /* v881: 스킬 레벨 상한 3 → 5 (사용자 지시) */
  var COLMAX = 30;        /* v881: 5레벨 계열 만렙 = T1~T4 4칸×5×1 + T5 5×2 = 30 SP (3계열 90) */
  function costOf(d){ if(typeof d==='string'){ d=find(d)||{}; } return tierOf(d)>=5?2:1; }
  /* ══ v841: 행(Row) 해금 사다리 — 누적 SP 기준 ══════════════════════
     사용자 지시: "SP 미투자시에도 해당행 3개는 활성화로 표시.
     활성화/비활성의 차이는 SP 누적에 따라 해금."
     ⇒ 투자액(소비)이 아니라 '지금까지 번 누적 SP'가 행을 연다.
       누적은 환불해도 줄지 않으므로 진행이 되돌아가지 않는다. */
  var ROW_AT = {1:0, 2:6, 3:12, 4:18, 5:24};   /* v847 A안: 6 SP 간격 — 27 예산에서 5행=24 */
  function rowAt(t){ return ROW_AT[t]||0; }
  window.__raRowUnlock = {
    at: rowAt,
    cum: function(){ try{ return +spState().total||0; }catch(e){ return 0; } },
    ladder: ROW_AT
  };
  /* v839 ★수복★ v771 게이트 '계열 누적 4SP' 는 T1(최대 3SP)만으로 도달할 수 없어
     T2~T5 가 영구 잠금이었다(사용자 화면: T1 2장만 활성). 티어별 도달 가능한 값으로 재정의.
     T2=2(=T1 Lv2) … T5=8. 각 단계는 바로 아래 티어를 2~3레벨 올리면 열린다. */
  function gateOf(d){ var t=tierOf(d); return t>=2 ? 2*(t-1) : 0; }
  function find(id){ for(var i=0;i<SKILLS.length;i++) if(SKILLS[i].id===id) return SKILLS[i]; return null; }
  function lvOf(o,id){ return (o&&o[id])||0; }

  /* ── A. mag8 효과 재정의 ───────────────────────────── */
  var origEff=(typeof window.__effCost==='function')?window.__effCost:null;
  window.__effCost=function(side,key){
    var base=origEff?origEff(side,key):((CARDS[key]||{}).cost||0);
    try{
      var cap=(typeof ELX_MAX!=='undefined')?ELX_MAX:15;
      if(side===P && key && skillLv('mag8')>0 && P.elixir>=cap-0.01){
        return Math.max(0, base - Math.min(6, 1+skillLv('mag8')));   /* v881: lv1 −2 → lv5 −6 (1+레벨) */
      }
    }catch(e){}
    return base;
  };
  /* SKILLS 정의 문구 교체(UI 표기) */
  (function(){ var d=find('mag8'); if(d){ d.name='마력 방류'; d.desc='엘릭서 최대치 시 다음 카드 −(1+레벨)코스트(최대 6)'; }
    var e2=find('def2'); if(e2){ e2.desc='타워 수리 엘릭서 −1(최소 1) · 레벨마다 수리량 +10%'; }
    var e3=find('def8'); if(e3){ e3.desc='아군 타워 초당 수리 +15/레벨'; } })();

  /* ── B+C. 비용·게이트 재정의 ──────────────────────── */
  function colSpent(o,col){ var s=0; for(var i=0;i<SKILLS.length;i++){ var d=SKILLS[i]; if(d.col===col) s+=lvOf(o,d.id)*costOf(d); } return s; }
  window.__raSkillCost=costOf;
  window.__raSkillColSpent=function(o,col){ return colSpent(o||skillsObj(),col); };

  /* 실제 구매 경로(canBuySkill·buySkill) 재정의 — 비용 반영 */
  window.canBuySkill=function(id){
    var d=find(id); if(!d) return false;
    var o=skillsObj(); if(lvOf(o,id)>=MAXLV) return false;
    if(spState().sp<costOf(d)) return false;
    if(tierOf(d)>=2 && (+spState().total||0) < rowAt(tierOf(d))) return false;   /* v841: 누적 SP 행 해금 */
    return true;
  };
  window.buySkill=function(id){
    if(!window.canBuySkill(id)) return false;
    var d=find(id), o=skillsObj(), st=spState();
    st.sp-=costOf(d); o[id]=lvOf(o,id)+1; skillsSave(o); spSave(st); return true;
  };
  window.refundSkill=function(id){
    var d=find(id), o=skillsObj(), lv=lvOf(o,id); if(!d||lv<=0) return false;
    /* v881: 연쇄 환불 폐지 — 행(누적 SP) 게이트라 선행 조건이 없다. 누른 칸만 환불한다. */
    var back=lv*costOf(d);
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
  function spentOf(o){ var s=0,k; for(k in (o||{})){ var lv=+o[k]||0; if(lv<=0) continue; var d=find(k); s+=lv*(d?costOf(d):1); } return s; }
  /* v847 ★SP 소실 수복★ 닫기가 W={}(truthy)을 남겨 WSP 가 옛 값으로 고정되고, 저장이 st.sp=WSP 절대 대입이라
     그 사이 번 SP 를 덮어썼다(실측 12→8). 닫기에서 W=null, 저장은 소비 증가분만 차감, 부팅 시 총량 감사. */
  function spAudit(){ try{
      var st=spState(), sk=skillsObj()||{}, spent=spentOf(sk), sp0=+st.sp||0, tot=+st.total||0;
      return {sp:sp0, total:tot, spent:spent, ok:(tot===sp0+spent)};
    }catch(e){ return {ok:false}; } }
  function spRepair(){
    try{
      var st=spState(), sk=skillsObj()||{}, spent=spentOf(sk);
      var sp0=+st.sp||0, tot=+st.total||0, ch=null;
      if(tot>=spent){ var want=Math.max(0,tot-spent); if(want!==sp0){ st.sp=want; spSave(st); ch='sp='+want; } }
      else { var t2=sp0+spent; if(t2>tot){ st.total=t2; spSave(st); ch='total='+t2; } }
      return ch;
    }catch(e){ return null; }
  }
  window.__raSpAudit2=spAudit; window.__raSpRepair=spRepair;
  spRepair(); setTimeout(function(){ spRepair(); },1200);
  function wLv(id){ return lvOf(W,id); }
  function wCol(col){ return colSpent(W,col); }
  function wCanBuy(d){
    if(wLv(d.id)>=MAXLV) return false;
    if(WSP<costOf(d)) return false;
    if(tierOf(d)>=2 && (+spState().total||0) < rowAt(tierOf(d))) return false;
    return true;
  }
  function wBuy(id){ var d=find(id); if(!d||!wCanBuy(d)) return false; W[id]=wLv(id)+1; WSP-=costOf(d); return true; }
  function wRefund(id){
    var d=find(id), lv=wLv(id); if(!d||lv<=0) return false;
    var back=lv*costOf(d);   /* v881: 초안 환불도 누른 칸만 */
    W[id]=0; WSP+=back; return true;
  }
  function wReset(){ var b=0; for(var k in W) b+=(W[k]||0)*(find(k)?costOf(find(k)):1); WSP+=b; W={}; }
  function wDirty(){ if(!W) return false; var o={}; try{ o=skillsObj()||{}; }catch(e){}
    var ks={},k; for(k in W) ks[k]=1; for(k in o) ks[k]=1;
    for(k in ks) if((W[k]||0)!==(o[k]||0)) return true;
    return WSP!==spState().sp; }
  function wCommit(){
    var o={}; for(var k in W) if(W[k]) o[k]=W[k];
    var st=spState(), oldSk=skillsObj()||{};
    var delta=spentOf(o)-spentOf(oldSk);              /* v847: 소비 증가분만 차감 — 절대 대입 금지 */
    st.sp=Math.max(0,(+st.sp||0)-delta);
    if((+st.total||0) < (+st.sp||0)+spentOf(o)) st.total=(+st.sp||0)+spentOf(o);
    skillsSave(o); spSave(st); wStart();
  }

  /* v879: 인플레이스 패치 — 이미 그려진 그리드(헤더 3 + 스킬 카드 15)가 그대로 있으면
     DOM 을 비우지 않고 레벨·SP·버튼 상태만 바꾼다. (기존: ±/저장/초기화마다 box.innerHTML='' 로 15장 재구축 →
     g47 아트·배지가 다시 붙기 전 1~3프레임이 민짜로 보여 '깜빡임'이 됐고, 느린 기기(삼성인터넷)에서 두드러졌다.
     재구축이 사라지면 그리드 높이·스크롤 위치도 변하지 않아 저장 시 내부 스크롤이 흔들리지 않는다.) */
  function patchGrid(box, spEl){
    try{
      var COLS=['⚔️','🛡️','🧪'];
      var want=[], tier, ci, i;
      for(tier=1;tier<=5;tier++){ for(ci=0;ci<COLS.length;ci++){ var dd=null; for(i=0;i<SKILLS.length;i++){ if(SKILLS[i].col===COLS[ci]&&tierOf(SKILLS[i])===tier){ dd=SKILLS[i]; break; } } want.push(dd); } }
      var kids=box.children;
      if(!kids || kids.length!==3+want.length) return false;
      var rows=[];
      for(var k=0;k<want.length;k++){
        var it=kids[3+k], d2=want[k];
        if(!it||!it.classList||!it.classList.contains('sk-item')) return false;
        if(d2 && it.dataset && it.dataset.sk && it.dataset.sk!==d2.id) return false;
        if(d2){
          var lvEl=it.querySelector('.sk-lv'); if(!lvEl) return false;
          var bt=it.querySelectorAll('button'); if(bt.length<2) return false;
          var minus=null, plus=null;
          for(var j=0;j<bt.length;j++){ var tt=(bt[j].textContent||'').trim(); if(tt==='+') plus=bt[j]; else if(tt==='−'||tt==='-') minus=bt[j]; }
          if(!plus||!minus) return false;
          rows.push({d:d2, lv:lvEl, minus:minus, plus:plus});
        }
      }
      /* ── 검증 통과 → 값만 갱신 ── */
      for(var h=0;h<3;h++){
        var used=wCol(COLS[h]), head=kids[h], htxt=COLS[h]+' '+used+' SP'+(used>=COLMAX?' ✓':' /'+COLMAX);
        if(head.textContent!==htxt) head.textContent=htxt;
        head.style.setProperty('color',(used>=4?'#9ff0b6':'#9fb0d6'),'important');
      }
      for(var r=0;r<rows.length;r++){
        var row=rows[r], lv=wLv(row.d.id), c=costOf(row.d), lt='Lv '+lv+'/'+MAXLV;
        if(row.lv.textContent!==lt) row.lv.textContent=lt;
        var md=(lv<=0); if(row.minus.disabled!==md) row.minus.disabled=md;
        var can=wCanBuy(row.d), pd=!can; if(row.plus.disabled!==pd) row.plus.disabled=pd;
        if(lv>=MAXLV) row.plus.title='최대 레벨';
        else if(!can) row.plus.title='SP '+c+' 필요';
        else if(row.plus.hasAttribute('title')) row.plus.removeAttribute('title');
      }
      if(spEl){
        var spA=spEl.querySelector('.ra-sp-a');
        if(spA){ var bEl=spA.querySelector('b');
          if(bEl){ if(bEl.textContent!==String(WSP)) bEl.textContent=String(WSP); }
          else spA.innerHTML='보유 SP <b>'+WSP+'</b>';
        } else spEl.textContent='보유 SP: '+WSP+' · 누적 획득: '+spState().total+' — 변경 후 [💾 저장]';
      }
      return true;
    }catch(e){ return false; }
  }
  window.renderSkillList=function(){
    var box=document.getElementById('sk-grid'); if(!box) return;
    if(!W) wStart();
    var spEl=document.getElementById('sk-sp');
    if(patchGrid(box, spEl)) return;   /* v879: 구조가 그대로면 값만 갱신(재구축·깜빡임 없음) */
    if(spEl) spEl.textContent='보유 SP: '+WSP+' · 누적 획득: '+spState().total+' — 변경 후 [💾 저장]';
    box.innerHTML='';

    /* v773: 3열×5행 단일 그리드 — 모든 칸 높이 동일·행 정렬.
       기존엔 계열별 .sk-col 안에 쌓아 열마다 높이가 달라 행이 어긋났다. */
    var COLS=['⚔️','🛡️','🧪'];
    var rowH=Math.max(84,Math.min(118,Math.round((window.innerHeight-320)/5)));

    box.style.setProperty('display','grid','important');
    box.style.setProperty('grid-template-columns','repeat(3,minmax(0,1fr))','important');
    box.style.setProperty('grid-auto-rows',rowH+'px','important');
    box.style.setProperty('gap','5px','important');
    box.style.setProperty('align-content','start','important');
    box.style.setProperty('align-items','stretch','important');

    function cell(el){
      el.style.setProperty('height','100%','important');
      el.style.setProperty('min-height','0','important');
      el.style.setProperty('box-sizing','border-box','important');
      el.style.setProperty('overflow','hidden','important');
      el.style.setProperty('width','100%','important');
      el.style.setProperty('min-width','0','important');
      return el;
    }
    function clampText(el,lines){
      el.style.setProperty('display','-webkit-box','important');
      el.style.setProperty('-webkit-box-orient','vertical','important');
      el.style.setProperty('-webkit-line-clamp',String(lines),'important');
      el.style.setProperty('overflow','hidden','important');
      el.style.setProperty('white-space','normal','important');
      el.style.setProperty('word-break','keep-all','important');
    }

    /* 1행: 계열 헤더 (높이 18px) */
    box.style.setProperty('grid-template-rows','18px repeat(5, '+rowH+'px)','important');
    COLS.forEach(function(col){
      var used=wCol(col);
      var head=cell(document.createElement('div'));
      head.style.setProperty('display','flex','important');
      head.style.setProperty('align-items','center','important');
      head.style.setProperty('justify-content','center','important');
      head.style.setProperty('font','700 10px/1 Jua,sans-serif','important');
      head.style.setProperty('color',(used>=4?'#9ff0b6':'#9fb0d6'),'important');
      head.style.setProperty('white-space','nowrap','important');
      head.textContent=col+' '+used+' SP'+(used>=COLMAX?' ✓':' /'+COLMAX);
      box.appendChild(head);
    });

    /* 2~6행: 티어별 3칸 — 열 순서 고정 */
    for(var tier=1;tier<=5;tier++){
      COLS.forEach(function(col){
        var d=null, i;
        for(i=0;i<SKILLS.length;i++){ if(SKILLS[i].col===col&&tierOf(SKILLS[i])===tier){ d=SKILLS[i]; break; } }
        if(!d){ var empty=cell(document.createElement('div')); empty.style.setProperty('visibility','hidden','important'); box.appendChild(empty); return; }
        var used=wCol(col), lv=wLv(d.id), c=costOf(d);
        var locked=false;   /* v847: 구 '계열 누적 4SP' 잔재 제거 — 행 개방(rowAt) 단일 진실원 */
        var item=cell(document.createElement('div'));
        item.className='sk-item t'+d.tier+(tierOf(d)>=5?' cap':'');
        item.style.setProperty('display','flex','important');
        item.style.setProperty('flex-direction','column','important');
        item.style.setProperty('justify-content','space-between','important');
        item.style.setProperty('gap','2px','important');
        item.style.setProperty('padding','5px 6px','important');

        var top=document.createElement('div');
        top.style.setProperty('min-width','0','important');
        var bEl=document.createElement('b');
        var tag=(tierOf(d)>=5?' 👑':'')+(c>1?' ·'+c+'SP':'');
        bEl.textContent=d.col+' '+d.name+tag;
        bEl.title=d.col+' '+d.name+tag;
        bEl.style.setProperty('display','block','important');
        bEl.style.setProperty('font','700 10.5px/1.25 Jua,sans-serif','important');
        clampText(bEl,2);
        var sEl=document.createElement('small');
        sEl.textContent=d.desc;
        sEl.title=d.desc;
        sEl.style.setProperty('display','block','important');
        sEl.style.setProperty('font','400 9px/1.2 Jua,sans-serif','important');
        sEl.style.setProperty('margin','1px 0 0','important');
        clampText(sEl,2);
        var lEl=document.createElement('span'); lEl.className='sk-lv';
        lEl.textContent='Lv '+lv+'/'+MAXLV;
        lEl.style.setProperty('display','block','important');
        lEl.style.setProperty('font','700 9.5px/1 Jua,sans-serif','important');
        lEl.style.setProperty('white-space','nowrap','important');
        lEl.style.setProperty('margin','2px 0 0','important');
        top.appendChild(bEl); top.appendChild(sEl); top.appendChild(lEl);

        var brow=document.createElement('div'); brow.className='tk-btns';
        brow.style.setProperty('display','grid','important');
        brow.style.setProperty('grid-template-columns','1fr 1fr','important');
        brow.style.setProperty('gap','3px','important');
        brow.style.setProperty('margin','0','important');
        brow.style.setProperty('flex','0 0 auto','important');
        var minus=document.createElement('button'); minus.textContent='−'; minus.disabled=lv<=0;
        minus.onclick=function(){ wRefund(d.id); window.renderSkillList(); };
        var plus=document.createElement('button'); plus.textContent='+'; plus.disabled=(locked||!wCanBuy(d));
        if(locked) plus.title='누적 SP '+(ROW_AT[tierOf(d)]||0)+' 에서 개방';
        else if(!wCanBuy(d)&&lv<MAXLV) plus.title='SP '+c+' 필요';
        plus.onclick=function(){ wBuy(d.id); window.renderSkillList(); };
        [minus,plus].forEach(function(bt){
          ['position','inset','right','left','top','bottom','transform','width','min-width','max-width','height','min-height','margin','padding','font-size','line-height','border-radius','display','box-sizing','flex'].forEach(function(k){ bt.style.removeProperty(k); });
          bt.style.setProperty('position','static','important');
          bt.style.setProperty('transform','none','important');
          bt.style.setProperty('right','auto','important'); bt.style.setProperty('left','auto','important');
          bt.style.setProperty('top','auto','important'); bt.style.setProperty('bottom','auto','important');
          bt.style.setProperty('width','100%','important'); bt.style.setProperty('min-width','0','important');
          bt.style.setProperty('height','20px','important'); bt.style.setProperty('min-height','0','important');
          bt.style.setProperty('margin','0','important'); bt.style.setProperty('padding','0','important');
          bt.style.setProperty('font','700 12px/1 Jua,sans-serif','important');
          bt.style.setProperty('border-radius','6px','important');
          bt.style.setProperty('box-sizing','border-box','important');
          bt.style.setProperty('display','block','important');
          brow.appendChild(bt);
        });
        item.appendChild(top); item.appendChild(brow);
        box.appendChild(item);
      });
    }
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
    cl.onclick=function(){ W=null; ov.classList.add('hidden'); };   /* v847: 초안 폐기 → 재진입 시 SP 재판독 */
    var sub=ov.querySelector('.sk-sub')||ov.querySelector('.rsub');
    if(sub) sub.textContent='계열 한 곳을 깊게 — 캡스톤(T5)은 2 SP/레벨. 변경 후 [💾 저장]';
    return true;
  }
  var n=0, tick=function(){ if(wire()||++n>40) return; setTimeout(tick,300); }; tick();
  setInterval(function(){ var ov=document.getElementById('overlay-skill'); if(ov&&!ov.classList.contains('hidden')) wire(); },1800);
  setInterval(function(){ var ov=document.getElementById('overlay-skill'); if(ov&&ov.classList.contains('hidden')&&W!==null) W=null; },600);   /* v847 */
  setInterval(function(){   /* v847: '다음 행까지 N SP' 안내 */
    try{
      var ov=document.getElementById('overlay-skill'); if(!ov||ov.classList.contains('hidden')) return;
      var host=document.getElementById('sk-sp'); if(!host) return;
      var cum=+spState().total||0, nxt=null, t;
      for(t=2;t<=5;t++){ if(cum<ROW_AT[t]){ nxt=t; break; } }
      var el=document.getElementById('ra-rowhint');
      if(!el){ el=document.createElement('span'); el.id='ra-rowhint';
        el.style.cssText='display:inline-block;margin-left:6px;padding:1px 7px;border-radius:8px;font:700 10px/1.5 Jua,sans-serif;color:#cfe0f7;background:rgba(30,48,74,.9);border:1px solid rgba(140,180,230,.35)';
        host.appendChild(el); }
      el.textContent = nxt ? ('다음 '+nxt+'행까지 '+(ROW_AT[nxt]-cum)+' SP') : '전 행 개방';
    }catch(e){}
  },700);

  window.__raSkillTree=function(){
    var o=skillsObj(), out={sp:spState(), cols:{}, maxCost:0};
    ['⚔️','🛡️','🧪'].forEach(function(c){ out.cols[c]={spent:colSpent(o,c),max:COLMAX}; });
    out.totalMax=COLMAX*3; out.maxLv=MAXLV; out.cost5=2; out.gate=4;
    return out;
  };

  /* v861/v880: 재렌더 스크롤 유지 — 전체 재렌더(box.innerHTML='')로 scrollTop 이 클램프된 경우 같은 위치로 되돌린다.
     v880: 90/320/700/1100ms 예약 복원 폐기 — 예약 복원이 그 사이 사용자가 내린 스크롤을 다시 끌어올려
           '투자 후 스크롤 시 화면이 갑자기 위로 이동'했다(실측: scrollTop 560 → 260 으로 되돌아감).
     이제 렌더 직후 동기 1회 + 다음 프레임 1회만 복원하고, 사용자가 스크롤(touchmove/wheel)한 직후 600ms 안에는 복원하지 않는다. */
  var __g37UserT=0;
  try{
    ['touchmove','wheel'].forEach(function(ev){
      document.addEventListener(ev, function(){ __g37UserT=Date.now(); }, {capture:true, passive:true});
    });
  }catch(e){}
  var __g37Render=window.renderSkillList;
  window.renderSkillList=function(){
    var box=document.getElementById('sk-grid'), keep=[];
    if(box){ var e=box; while(e&&e!==document.body){ if(e.scrollTop>0||e.scrollHeight>e.clientHeight+2){ try{ e.style.setProperty('overflow-anchor','none','important'); }catch(err){} keep.push([e,e.scrollTop]); } e=e.parentElement; } }
    var out=__g37Render.apply(this,arguments);
    if(keep.length){
      var rs=function(){
        if(Date.now()-__g37UserT<600) return;
        for(var i=0;i<keep.length;i++){ try{ if(keep[i][1]>0 && keep[i][0].scrollTop<keep[i][1]) keep[i][0].scrollTop=keep[i][1]; }catch(err){} }
      };
      rs(); try{ requestAnimationFrame(rs); }catch(err){}
    }
    return out;
  };
})();
