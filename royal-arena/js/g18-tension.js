/* v704: 긴장감 개편 —
   (1) 일일 보상·전장 이벤트(총공세/엘릭서/보수 3택1) UI 제거
   (2) 보스 처치 시 엘릭서 즉시 10 회복
   (3) 악몽·지옥 난이도 상향 + 경기 후반 적 엘릭서(스폰) 가속 — 마지막 지도에서도 압박 유지 */
(function(){
  'use strict';
  var DEAD_UI=['dq-card','rt-daily','ev-choice'];

  function hideRewardUI(){
    try{
      for(var i=0;i<DEAD_UI.length;i++){ var el=document.getElementById(DEAD_UI[i]); if(el&&el.parentNode) el.parentNode.removeChild(el); }
      /* 결과화면 '첫승 보너스' 행 숨김 */
      var rf=document.getElementById('rt-first');
      if(rf){ var row=rf.closest('.rt-drow')||rf.parentNode; if(row&&row.style) row.style.display='none'; }
      /* 일일과제 기록 중단 */
      if(window.__dqb) window.__dqb=function(){};
    }catch(e){}
  }
  hideRewardUI();
  setInterval(hideRewardUI,400);
  if(window.MutationObserver){ try{ new MutationObserver(hideRewardUI).observe(document.body,{childList:true,subtree:true}); }catch(e){} }

  /* ---- 난이도 상향: 악몽·지옥 ---- */
  function applyTension(){
    try{
      var D=window.__raDIFF; if(!D||!D.hp) return;
      /* 악몽(1): hp 1.30→1.42 · dmg 1.22→1.38 · 적엘릭서 1.22→1.36
         지옥(2): hp 1.60→1.78 · dmg 1.42→1.60 · 적엘릭서 1.35→1.52 */
      D.hp[1]=1.42; D.dmg[1]=1.38; D.aelix[1]=1.36;
      D.hp[2]=1.78; D.dmg[2]=1.60; D.aelix[2]=1.52;
      if(!window.__tensionOn){
        window.__tensionOn=1;
        var oh=window.__raDiffHp, od=window.__raDiffDmg, oa=window.__raAel;
        window.__raDiffHp=function(){ var v=oh?oh.apply(null,arguments):1; try{ var d=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0; if(d>=1) v*=1.0; }catch(e){} return v; };
        /* 후반 가속: 60초 경과부터 최대 +40% 적 엘릭서(스폰) */
        window.__raAel=function(){
          var v=oa?oa.apply(null,arguments):1;
          try{
            var d=parseInt(localStorage.getItem('ra_diff_v1')||'0',10)||0;
            if(d>=1){
              /* 진행 시간은 HUD 타이머(#timer)에서 읽는다 — S/ST는 페이지 전역이 아니라 렉시컬 바인딩 */
              var elapsed=0;
              var el=document.getElementById('timer');
              if(el){ var mm=String(el.textContent||'').match(/(\d+)\s*:\s*(\d+)/);
                if(mm){ var rem=parseInt(mm[1],10)*60+parseInt(mm[2],10); if(rem>=0&&rem<=180) elapsed=180-rem; } }
              var k=Math.max(0,Math.min(1,(elapsed-50)/100));
              v*=(1+0.40*k);   /* 악몽·지옥: 150초 시점 +40% */
            }
          }catch(e){}
          return v;
        };
      }
    }catch(e){}
  }
  applyTension();
  setInterval(applyTension,1000);

  /* ---- 보스 처치 → 엘릭서 10 즉시 회복 ---- */
  var seen=[];
  window.__raTensionTick=function(){
    try{
      var list=(typeof units!=='undefined'&&units)?units:[];
      var found=[];
      for(var i=0;i<list.length;i++){ var u=list[i]; if(u&&u.key==='boss'&&u.dead){ found.push(u); } }
      var sb=(typeof S!=='undefined'&&S&&S.boss&&S.boss.dead)?S.boss:null; if(sb) found.push(sb);
      for(var j=0;j<found.length;j++){
        var b=found[j]; if(seen.indexOf(b)>=0) continue;
        seen.push(b);
        var P0=(typeof P!=='undefined'&&P)?P:null;
        if(P0 && typeof P0.elixir==='number'){
          var cap=(typeof ELX_MAX==='number')?ELX_MAX:15;
          P0.elixir=Math.min(cap, Math.max(P0.elixir,10));   /* 10까지 즉시 회복(이미 10 이상이면 유지) */
          try{ if(typeof syncHUD==='function') syncHUD(); }catch(e){}
          try{ banner('💀 보스 처치 — 엘릭서 즉시 회복',1800); sfx('crown'); }catch(e){}
          try{ if(typeof fx!=='undefined'&&fx) fx.push({x:5,y:9.5,t:0,dur:0.7,kind:'ring',col:'rgba(199,125,255,.9)'}); }catch(e){}
        }
      }
      if(seen.length>40) seen=seen.slice(-20);
    }catch(e){}
  };
  setInterval(window.__raTensionTick,200);
})();
