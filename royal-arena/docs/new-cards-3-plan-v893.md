# 신규 카드·유닛 3종 생성 계획 (v893 제안 — 2026-12-29)

## 0. 목적과 공백 분석
- 현재 로스터 45종(knight~curse). 최근 암흑 계열(shade·curse, v887) 추가로 계열 확장 중.
- 미충당 역할: ①비행 원거리 광역(현 비행은 minions/buzzer/batqueen/phoenix 뿐, 원거리 광역 비행 없음) ②저코스트 근접 탱커(giant 5코·golem 계열은 고코스트) ③암흑 딜러 계열 완성(shade 서포터·curse 주문 위 딜러 유닛 부재).

## 1. 카드 3종 설계안
| # | 카드명 | 등급 | 코스트 | 속성 | 역할 | 핵심 효과(안) |
|---|---|---|---|---|---|---|
| 1 | 스톰 드레이크 (thunderdrake) | rare | 5 | 번개 | 비행 원거리 광역 | 비행 스플래셔 — 원거리 탄환 splash 1.2 + 10% 확률 연쇄 번개(2번째 대상 40%) |
| 2 | 성벽 방패병 (wallward) | rare | 4 | 일반 | 근접 탱커 | 자가 보호막 200(8초마다 재생)·타겟 기본 — giant 대비 저코스트 전선 유지용 |
| 3 | 그림자 예언자 (duskseer) | unique | 4 | 암흑 | 단일 딜러+디버프 | 가장 가까운 적 1기 암흑 도트(ven 계열) + 저주 중첩 시 피해 +15% — shade·curse와 세트 |

## 2. 밸런스 산출 절차 (royal-arena-balance-map 원가치 공식)
- 기준선: balance_check divisor=329(medianEff), 목표 효율 90~110%·OUTLIER 0 유지.
- hp/dps/cost 배분: tank 계열 wallward = hp 비중 80%+보호막 가치, caster 계열 duskseer = dps 비중 70%+디버프 가치표(디버프 = 소프트 컨트롤 절반 가치), spitter 계열 thunderdrake = dps+splash 가치(스플래시 1.2타일).
- 상세 수치는 구현 전 산출 표로 확정(사용자 승인 후).

## 3. 아트 파이프라인 (royal-arena-unit-card-art 3단계)
1. 컨셉 아트 3장 — gpt-image-2(세션 LOW 품질), 불변 스타일 토큰 준수, -i 기존 카드 참조로 화풍 일치.
2. 스프라이트 — 레퍼런스 기반(대기/공격/이동 프레임) + rmbg 배경 제거(⚠ 크레딧 10/장 — 3종 × (카드1+프레임) 분량, **생성 전 사용자 승인 필요**).
3. base64 임베드·QA(토큰 판독+시각 판독).

## 4. 구현 착지점 (file-governance)
- `g1a`: CARDS 정의·__GRADE·DECK 리터럴(46~48키)·ELEM_OF.
- `g1b`: spawn/AI(duskseer 디버프 로직·thunderdrake 연쇄·wallward 보호막 재생).
- 도감 DECK 키 보완 규칙(v888 선행) 동일 적용.
- 산출물: 카드 아트 3장 + 프레임 스프라이트 + 코드.

## 5. 게이트·배포
- G1: node --check 전 청크 + balance_check BALANCE:OK cards=48·OUTLIER 0.
- G2: 덱 편성 화면(DECK:OK·라벨 무잘림) + 전투 스폰 실측(카드 3종 각각 스폰·효과 발동·오류 0).
- 배포: v894 범프 → 푸시 → 라이브 칩+version.json 폴링.

## 6. 승인 필요 사항
- [x] 3종 컨셉·코스트·등급 확정 (v894 구현)
- [x] 이미지 생성 크레딧 승인·실행(카드 3+스프라이트 3+프레임 3, rmbg 6)
- [x] 3종 모두 v894 일괄 구현·배포
