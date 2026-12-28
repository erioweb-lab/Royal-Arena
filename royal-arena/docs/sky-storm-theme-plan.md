# 천공 정원 폭풍/뇌운 테마 + 지도 테마 중복 정리 기획안 (v877 예정)

> 사용자 지시(2026-12-28): "천공정원 컨셉이 서리왕국이랑 한데 컨셉이 맞나?" → 옵션 **3번(천공 = 폭풍/뇌운 테마, 어두운 뇌운 위 부유 정원 + 번개, 보스·원소까지 재정의)** 선택 + "다른 지도테마도 중복되는지 확인".

## 1. 감사 — 라이브 실측 (9개 지도 타일 → 전투 테마)

타일 클릭 → `startMatch` 후 `S.theme` · `__mapTheme.key()` 실측:

| 타일(지도) | S.theme | key | 현재 존 / 원소 | 테이블에 원래 정의된 값 |
|---|---|---|---|---|
| 로얄 클래식 | classic | royal | 존 없음 / holy | 존 없음 / holy |
| 용암 협곡 | lava | lava | 🌋 용암 분출 / fire | 🌋 용암 분출 / fire |
| 서리 왕국 | ice | frost | ❄ 결빙 파도 / ice | ❄ 결빙 파도 / ice |
| 황야의 문 | wasteland | waste | 🏜 모래 폭풍 / earth | 🏜 모래 폭풍 / earth |
| 심연 소굴 | abyss | abyss | ☠ 독안개 / poison | ☠ 독안개 / poison |
| **천공 정원** | **ice** | **frost** | ❄ 결빙 파도 / ice | ⚡ 돌풍·낙뢰 / thunder |
| **봉인 묘지** | **abyss** | **abyss** | ☠ 독안개 / poison | 💀 망자의 손 / shadow |
| **황혼 신전** | **lava** | **lava** | 🌋 용암 분출 / fire | ⏳ 시간 왜곡 / time |
| **잠든 신계** | **classic** | **royal** | 존 없음 / holy | ✨ 성광(hazone) / holy |

- **원인**: `js/g25-map-theme-sync.js` 의 `MID = { sky:'ice', tomb:'abyss', dusk:'lava', divine:'classic' }` + `index.html` '다음 스테이지' 핸들러의 동일 MID. `startMatch` 때마다 `sync()` 가 `S.theme` 을 별칭값으로 덮어쓴다(v751 도입).
- **파급**: 존(`g13 ZONE/NAME/CYCLE`), 원소(`g54 THEME_ELEM`), 보스 공격 형태(`g14 ARCH`), 지형 소품(`g28 EXTRA` · `g15`), 지도 특성(`g26`), 보스 원소(`g27`), 지형 파괴(`g30`), 날씨 원소(`g32`) 가 모두 `__mapTheme.key()` 기준 → 별칭이 걸리면 4개 지도의 테마 콘텐츠가 **전부 죽음**. 테이블에는 `sky/tomb/dusk/divine` 항목이 이미 있는데 도달할 수 없음.
- **부수**: `g31-terrain-capture.js` 엔 `sky/tomb/dusk/divine` 키 없음(폴백 동작 확인 필요).
- **타워 스킨**: `__KT_IM` = ice / lava / wasteland / abyss 4종만 존재. sky·tomb·dusk·divine 전용 킹타워 스킨 없음 → 기본(공용) 아트 폴백.

### 1-2. 별칭을 풀어도 남는 중복 (팔레트·지면·파티클 유사도, 평균 채널차)

| 쌍 | 팔레트(g1·g2·bush 평균) | 지면 텍스처 | 지도 썸네일 | 비고 |
|---|---:|---:|---:|---|
| ice ~ sky | **15.0** | 21.8 | 68.0 | 둘 다 `amb:'snow'` · 파티클 청백 낙하 |
| lava ~ dusk | 16.1 | 24.4 | 34.6 | 어두운 갈색 계열 |
| lava ~ divine | 17.2 | — | — | 갈색 계열 |
| abyss ~ tomb | 19.3 | 22.6 | **30.4** | 어두운 남색 계열 |
| dusk ~ divine | 20.9 | — | — | |
| tomb ~ dusk | 22.9 | **16.8** | 34.9 | 지면·팔레트 모두 근접 |

- 파티클 `PCFG`: 9테마 전부 색만 다르고 패턴 동일. ice(30개, `rgba(230,245,255,.75)`) vs sky(12개, `rgba(200,235,255,.45)`) — 같은 청백 낙하.
- 원소 중복: `royal`(holy) 와 `divine`(holy) 동일 원소.
- ambience: `amb:'snow'` 는 ice·sky 둘 뿐(texture `.amb` 는 g13 PCFG 쪽).

## 2. 옵션 3 — 천공 정원을 폭풍/뇌운 테마로 재정의

- **콘셉트**: 먹구름(뇌운) 사이에 떠 있는 하늘 정원. 이름 유지, 낮 하늘 + 초록 정원 → **짙은 뇌운 청회색 + 번개(금/백) + 바람**.
- **전투 테마(`THEMES.sky`)**:
  - g1/g2 짙은 뇌운 청회색(예: `#2f3a55` / `#3c4968`) + 번개 하이라이트(spark `rgba(255,240,170,.75)`) — 현재 `#bcd9e8 / #cfe8f2`(ice와 15.0) 폐기
  - 강/물: 뇌운 아래 번개 반사수(짙은 청람색)
  - `amb:'snow'` 제거 → 전용 파티클: 빗줄기(사선)·번개 섬광 스파크
- **지면/썸네일 아트**: `ground_sky.webp`(현재 연초록 꽃밭) · `ra_map_sky.webp`(현재 초록 부유 정원) → 뇌운 위 부유 정원 + 번개 연출로 재생성(생성형 이미지 2장).
- **존/원소**: 이미 정의됨 — `ZONE.sky='stormzone'`(⚡ 돌풍·낙뢰), `THEME_ELEM.sky='thunder'`, `EXTRA.sky=['isle']`, 존 `ult:'shock'`, 보스 폭풍 정령왕. **별칭만 풀면 그대로 연결**.
- **타워**: sky 전용 킹타워 스킨 신규 생성(선택) 또는 공용 폴백 유지. 기본안 = 공용 폴백 유지(생성 비용 절감).

## 3. 함께 정리할 별칭 (다른 지도 테마 중복)

- `g25` MID · `index.html` MID: `sky:'ice' → sky:'sky'`, `tomb:'abyss' → tomb:'tomb'`, `dusk:'lava' → dusk:'dusk'`, `divine:'classic' → divine:'divine'`.
  - 결과: 봉인 묘지=💀 망자의 손/shadow, 황혼 신전=⏳ 시간 왜곡/time, 잠든 신계=✨ 성광/holy(healzone) 가 되살아남.
- 구현 전 전수 점검: `g14/g15/g26/g27/g28/g30/g31/g32` 에 4개 키 항목 존재·폴백 동작. (`g31` 은 4키 없음 → 추가 필요 여부 확인)
- 2차 팔레트 조정(원하면): lava~dusk(16.1), abyss~tomb(19.3), lava~divine(17.2), tomb~dusk(22.9) — "천공" 제외한 나머지는 별칭 해제만으로도 지면·썸네일 차이가 있어 당장은 불필요.
- `divine` 원소 중복(holy = royal) → 원하면 `divine` 을 holy 유지(신성 계열)하고 royal을 물리/physical로 분리하는 안 제안(검토 후).

## 4. 작업 순서

1. `g25`·`index.html` MID 정리(4키 복원) + 테마 키 커버리지 전수 점검 스크립트
2. `THEMES.sky` 스톰 팔레트 재정의 + amb/paticle 전용 규칙(g13 PCFG)
3. `ground_sky.webp` · `ra_map_sky.webp` 재생성 적용(모델·비용은 견적 후 보고)
4. 신규 게이트 `tests/test_theme_distinct.py`: 9지도 → 9테마 1:1 · key 매핑 · ZONE/NAME/THEME_ELEM 정합 · ice vs sky 팔레트 거리 하한 · 썸네일/지면 차이
5. 버전 v877 범프 → 게이트 통과 → 커밋·푸시 → 라이브 실측(9타일 각각 `S.theme`·key·존 배너)

## 5. 승인 요청 항목

- A. 옵션 3 콘셉트(어두운 뇌운 + 번개 + 부유 정원) 확정
- B. 별칭 4종( sky/tomb/dusk/divine ) 복원을 이번 작업에 포함할지
- C. 아트 재생성 범위: ① ground_sky + ra_map_sky 2장 ② + sky 킹타워 스킨 ③ 코드 팔레트만(아트 없음)
- D. `divine` 원소(holy=royal 중복) 조정 여부
