/* ================= v680: 벡터 렌더 유닛 → 스프라이트 폴백 =================
   스프라이트가 등록되지 않은 유닛은 drawUnit 이 도형(limbCapsule)으로 그려져
   필드에서 '벡터'처럼 보였다. 역할이 같은 기존 스프라이트를 idle/walk/atk 에 복사한다. */
(function(){
'use strict';
  function pick(c){
    try{
      if(c.kind==='building') return 'fort';
      if(c.flying) return (c.range>2.5)?'babyd':'minions';
      if((c.hp||0)>=1500) return 'giant';
      if((c.range||0)<=1.6) return 'knight';
      if((c.range||0)>=3.5) return 'sniper';
      return 'archers';
    }catch(e){ return 'knight'; }
  }
  function run(){
    try{
      if(typeof FRAMES==='undefined'||typeof CARDS==='undefined') return 0;
      var n=0;
      for(var k in CARDS){
        var c=CARDS[k]; if(!c||c.kind==='spell') continue;
        if(FRAMES[k+'_idle']||FRAMES[k+'_atk']||FRAMES[k+'_walk']) continue;
        var p=pick(c);
        ['idle','walk','atk','atk2','atk3'].forEach(function(s){
          var src=FRAMES[p+'_'+s]; if(src&&!FRAMES[k+'_'+s]){ FRAMES[k+'_'+s]=src; n++; }
        });
        if(!FRAMES[k+'_idle']&&FRAMES[p+'_idle']) FRAMES[k+'_idle']=FRAMES[p+'_idle'];
      }
      window.__sprFixN=n; return n;
    }catch(e){ return -1; }
  }
  window.__sprFix=run;
  if(document.readyState==='complete') run(); else window.addEventListener('load',run);
  setTimeout(run,1500); setTimeout(run,4000);
})();
