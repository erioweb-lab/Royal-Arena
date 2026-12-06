/* v752: 9개 맵 지형 정체성 — 맵별 특성 메타데이터 + 전장 진입 안내 */
(function(){
'use strict';
function ST(){ try{ return (typeof S!=='undefined'&&S)||window.S||null; }catch(e){ return window.S||null; } }
var TRAIT={
  royal :{tag:'개방 평원 · 낮은 방벽',   note:'방해물이 적은 개활지 — 정면 화력 싸움',            col:'#c9d6e8'},
  frost :{tag:'빙판 · 결정 지대',        note:'얼음 결정이 진로를 끊어 우회를 강제',                 col:'#bfe9ff'},
  lava  :{tag:'협곡 · 융기 암벽',        note:'좁은 통로와 분출구 — 광역 피해가 몰리는 지형',        col:'#ff9d3c'},
  waste :{tag:'모래 언덕 · 부서진 석주', note:'비대칭 사구 — 사격선은 열리고 근접은 우회',           col:'#e8cf9a'},
  abyss :{tag:'독 웅덩이 · 3개 교량',    note:'세 갈래 교량과 독구덩이 — 분산 진입이 강제',          col:'#a5e85c'},
  sky   :{tag:'부유섬 · 개방 낙하',      note:'지형이 가장 적은 공중 지대 — 대형 유닛 직진',         col:'#cfe9ff'},
  tomb  :{tag:'묘비 밀집 · 봉인 석실',   note:'촘촘한 묘비가 진로를 가르는 미로형 지형',             col:'#b8b2a0'},
  dusk  :{tag:'룬 석주 · 3개 교량',      note:'시공간 룬이 흩어진 3교 지형 — 왜곡이 겹치는 구역',     col:'#c9a6ff'},
  divine:{tag:'성소 · 대칭 제단',        note:'대칭 제단 — 중앙 성광이 전장을 가르는 결전장',        col:'#ffe9a8'}
};
window.__raMapTrait=TRAIT;
window.__raMapTraitOf=function(k){ return TRAIT[k]||TRAIT.royal; };
function key(){ try{ return (window.__mapTheme&&__mapTheme.key())||'royal'; }catch(e){ return 'royal'; } }
window.__raMapTraitNow=function(){ return key(); };
try{
  if(typeof startMatch==='function'){
    var __sm=startMatch;
    startMatch=function(){
      var r=__sm.apply(null,arguments);
      try{
        var t=TRAIT[key()], g=ST();
        if(t&&g&&!g.over){ setTimeout(function(){ try{ banner('\uD83D\uDDFA '+t.tag,1500); }catch(e){} },520); }
      }catch(e){}
      return r;
    };
  }
}catch(e){}
})();
