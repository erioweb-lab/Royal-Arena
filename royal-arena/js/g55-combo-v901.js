/* v901: 주문 콤보·엘릭서 과충전 배율 브리지 — spellDmg 런타임 래퍼(마지막 로드로 활성 사본 감쌈)
   콤보: 아군 존 위 주문 시전 → S.__cm=1.3 (castSpellBase에서 판정)
   과충전: 엘릭서 풀 유지 충전 → S.overReady → 다음 주문 S.__spMul=1.5 (시전 시 소비) */
(function(){
  try{
    var _sd=spellDmg;
    spellDmg=function(d){ d=_sd(d); return Math.round(d*((S&&S.__cm)||1)*((S&&S.__spMul)||1)); };
  }catch(e){}
})();
