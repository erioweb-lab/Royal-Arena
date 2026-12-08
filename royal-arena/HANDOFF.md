# ROYAL ARENA — 인수인계 (2026-12-09 · **v784**)

> 이 문서는 v736(2026-12-05)에서 멈춰 있던 핸드오프를 v783 기준으로 재작성한 것이다.
> v737~v783 구간은 `royal-arena-changelog.md` 말미와 `progress.txt` 말미가 진실원이며, 아래는 그 요약 + 운영 규칙이다.

## 30초 요약
브라우저 카드배틀 PWA. 라이브: `https://erioweb-lab.github.io/Royal-Arena/royal-arena/index.html`
현재 칩 **v783** (`#verchip` / `sw.js CACHE` / `version.json build` / 스크립트 쿼리 4곳 일치).
손패 5장 + 다음카드(`#next-mini`), 유물 12종(3계열·3등급·세트 +25%), 카드 등급제(노멀/레어/유니크 + 고유효과), 날씨·유닛진화, 지도 9종 × 난이도 3종(노멀/악몽/지옥), 지도 잠금은 **프로필 단위**.

## 게이트 현황 (2026-12-09 실측 — v783 + P0 수리)
```
COMPILE:OK
CAMERA_CHECK:PASS  gates=22  assertions=13014
ACTIVE-RESOURCES:OK  activeScripts=41  failures=0
DUEL:OK
E2E 9종 PASS
RUN_GATES:ALL_OK
```
- **정정**: 이전 HANDOFF의 "`ACTIVE-RESOURCES`는 하네스 버그로 상시 FAIL" 서술은 **사실이 아니었다**. 해당 검사는 정상 동작했고(41 스크립트·실패 0), 상시 FAIL 2건의 실제 정체는 아래 두 개의 **낡은 기대값**이었다.
  1. `scripts/camera_check.cjs` 게이트 `1.9 수동관전 3초 무조작 자동 복귀(v535)` — v763에서 사용자 지시로 폐지된 동작을 계속 단언 → **v763 의미(수동 유지 / 전체보기만 2초 복귀)로 개정**, 22게이트 13014단언 PASS.
  2. `tests/test_nightmare_next_map.py` — v738 프로필 버킷 도입 이후 플랫 키(`ra_map_clear_d*`)만 심는 픽스처가 profApply에서 즉시 지워졌고, 잠금 기대값 7도 사다리 이전 의미였다 → **프로필 버킷 mp + tro/wins 픽스처 + 현재 사다리 의미(악몽 0클리어 = 로얄만 해금)** 로 개정, 해금 지도 클릭 기록·잠금 지도 클릭 무효까지 검증.
- 하네스 의존성: playwright + chromium 헤드셸 + `playwright install-deps chromium` 필요(새 샌드박스에서 최초 1회, 없으면 E2E가 `libatk-1.0.so.0` 미로드로 전부 FAIL).

## 필수 규칙 (위반 시 배포 사고)
1. **버전 범프는 4곳**: `index.html` `#verchip`(`>vNNN<`) · `sw.js` `CACHE='royal-arena-vNNN'` · `version.json` `build` · `<script src="js/...?v=NNN">` 일괄. 하나라도 빠지면 라이브가 이전 버전에 머문다(v705·v718 실사고). 범프 치환은 **파일명 토큰을 건드리지 말 것**(`g12-skills-v608.js` → ACTIVE-RESOURCES MISSING 사고).
2. **푸시는 한 경로**: `bash /home/user/.opencode/skills/github-push/scripts/push.sh /home/user/workspace/ra main` → `PUSH:REAL_OK`. Drive 토큰(401) 금지.
3. **게이트**: `cd /home/user/workspace/ra && bash run_gates.sh` → `RUN_GATES:ALL_OK` (2026-12-09부터 FAIL 0이 기준선. FAIL이 나오면 **기대값이 낡았는지 먼저** 의심하고, 코드 결함인지 확인 후 고친다).
4. **로컬 서버**: `python3 -m http.server 4183 --directory royal-arena` (루프백 캡처 불가 — 클라우드 캡처는 외부 URL만).
5. UI 한국어는 소스에 **literal 한글**. `\uXXXX` 금지.
6. `js/g7-ui-systems.js`·`js/g8-boot.js`는 `node --check` 불가(strict 중복 선언) → **편집 금지**.
7. `js/g1-art-assets.js`는 레거시 미러(로드 안 됨) → 동기화 불필요. `js/g2-sprite-assets.js`는 **중복 정의 파일 — 직접 편집 금지**, 래핑(g21/g36)으로만 개입.
8. 게이트 하네스는 g1a~g1c만 로드 → 신규 전역은 `typeof X==='function'?...:기본값` 방어.
9. `S`/`ST()`는 렉시컬 바인딩 → g18/g19/g32~g38에서 직접 접근 불가. 경과 시간은 `#timer` 텍스트 파싱.
10. `ra_diff_v1`은 배틀 시작 루틴이 0으로 리셋 → 난이도 검증은 **배틀 진입 후** 설정.
11. `sw.js`는 **0바이트 절단 사고** 이력(v719) → 편집 후 `wc -c sw.js`(정상 4KB+) 확인.

## 모듈 지도 (index.html 로드 순서 = 아래 순서)
| 모듈 | 소유 범위 |
|---|---|
| g1a/g1b/g1c | 아트·전투 코어·HUD (g1c가 `raFocus/updateCam/evtPos` 최종 정의) |
| g2 | 스프라이트 자산 (**중복 정의 — 편집 금지**) |
| g3 | 프레임 자산 |
| g4~g6 | UX 데이터·코어 상태·전투 |
| g7/g8 | UI 시스템·부팅 (**node --check 불가 — 편집 금지**) |
| g9 | 와이드 화면 보정 (startMatch 래퍼) |
| g10 | 전술 연구소(구) · dealDamage 래퍼 |
| g11/g12-camera-ui | 카메라 코어·관전 UI |
| g12-skills-v608 | 스킬트리 UI 레거시 |
| g13~g15 | 맵 테마·보스 공격·지형 |
| g16 | 유물 `REL8` (12종 단일 소스, `window.RELICS8` 노출) |
| g17~g18 | 부가 연출·텐션 |
| g19 | **덱 단일 소유** (`loadDeckSlot/activeSlot/getActiveDeck/openDeckEditor`, `__RA_DECK_OWNER`) |
| g21 | **지도 잠금 프로필 버킷** (`ra_prof_<이름>.mp`, 마이그레이션 v2) |
| g22~g25 | 스킬 저장 반응·난이도 선택·다리 레이어·맵/테마 동기 |
| g26~g31 | 맵 특성·보스 원소·난이도 지형·보스 2페이즈·지형 파괴/점령 |
| g32 | 날씨 (맵별 기본 + 90초 변화, 원소 배율) |
| g33 | 유닛 진화 (한 전투 같은 카드 3회 → 4회차 강화판) |
| g34 | 코스트 정가 (특수능력 V항, 아웃라이어 산출) |
| g35 | 전투 통계 (`ra_stats_v1`, 결과 요약 1줄) |
| g36 | 프로필 ↔ 덱·유물·보유·지도 진행 연동 |
| g37 | 전술연구소 스킬트리 개편 (3계열×5티어, 캡스톤 2SP) |
| g38 | **등급별 특수효과** (연대·정밀·위압, 아군 한정) |

## 시스템 규칙 요약
### 덱 (g19 단독 소유)
- g19가 `loadDeckSlot` 등을 덮어쓴다. 호출부(initDeck·__deckPick)는 무수정. `loadDeckSlot` 재작성 시 `const` 재할당 금지(v719 사고).
- 저장 8~10장 허용(10장 강제 금지). 하단 `저장/랜덤/닫기`는 동일 규격·동일 텍스처 `ra_btn_navy.webp`, 텍스처는 3곳(index `ui-v429`, `ui-v429-js` MAP, g19 `unifyFoot()`)에 걸려 있다.
- v735부터 편집기 **전체 스크롤**(`#deck-edit` 자체가 스크롤 컨테이너, 하단 바 sticky). 텍스트는 말줄임 대신 `fitText()`(7px까지).
- v779 카드 그리드 열 `minmax(0,1fr)` — 열 고정폭으로 아트가 비대칭이 되던 문제 수복. `contain`·배경 채움 보정은 제거된 상태(되살리지 말 것).

### 카드 등급 (g38, v774~v781)
- 스탯 배율: 노멀 ×1.00 / 레어 ×1.15 / 유니크 ×1.30. 고유효과는 **아군(blue) 한정**.
- 노멀 연대(같은 카드 3기+ 생존 → 피해 −10%) · 레어 정밀(첫 공격 +30% 1회) · 유니크 위압(반경 2.0 둔화 오라).
- 표시: 아트 좌하단 배지(주문 카드는 우상단), 테두리 색 + 광선(레어 4.2s / 유니크 2.4s / 노멀 무광). 계측 API `window.__raGradeFx()`.
- **광선 레이어에 `transform … !important`를 다시 넣지 말 것** — 키프레임을 덮어 애니메이션이 죽는다(v781).

### 카메라·관전 (g11 + g12-camera-ui, v763·v783)
- 모드 3종: `auto` / `manual` / `overview`.
- **수동(manual)은 무조작에도 유지**(v763, v535의 3초 자동복귀 폐지). 자동 복귀는 **전체보기(overview)만 2초**.
- 자동 관전 중 드래그 → 전체보기로 전환해 드래그 지속 중 유지, 손 뗀 뒤 2초 후 자동 복귀(`dragFromAuto`, v783).
- `#boss-hud`는 v341에서 완전 제거(ui-v341 display:none) — 임의 복원 금지.

### 지도 잠금 (g21)
- 진행 키 11종은 프로필 버킷 `mp`로 저장. 마이그레이션 v2가 `tro=0 && wins=0` 프로필의 잠금 키를 초기화한다 — **E2E 픽스처는 버킷에 tro/wins를 함께 심어야** 유지된다.
- 난이도별 사다리는 각 난이도에서 로얄부터 시작(악몽 0클리어 = 로얄만 해금). 다음 난이도 승계는 v745.

### 난이도 수치 (g18 `__raDIFF`)
악몽 hp 1.42 / dmg 1.38 / aelix 1.36 · 지옥 1.78 / 1.60 / 1.52.
`__waveDelay()` = 60/54/46 − 지도당 2/3/4 × mapIdx(0~8), 최소 12초. `__waveCap()` = 5/6/8. 보스 처치 시 엘릭서 10 회복.

## 되돌리지 말 것
- 삭제된 기능: 일일보상(`#dq-card`) · 결과 요약 `#rt-daily` · 전장이벤트 3택1(`#ev-choice`) · 첫승보너스 행 · 후반 엘릭서 가속 · 최전방 요새 카드(fort) · 보스 HUD 배너.
- 다음카드 구조: `#next-mini`(실제 카드 마크업) / `#next-slot`(50% 예약 박스) — 슬롯에 scale 금지.
- CSS `!important`가 인라인에 밀리면 JS로 인라인 설정(v709·v718). 인라인 !important끼리는 나중 설정이 이긴다 → 내장 리스타일러 내부에 통합(v292).
- `.card` 전역 `touch-action:none` → 편집기 카드는 `pan-y`로 덮어야 스크롤(v725).

## 최근 이력 (v737~v783)
| 버전 | 내용 |
|---|---|
| v737/v738 | 지도 잠금 프로필 분리(g21) · 마이그레이션 v2(오염 수복) |
| v740~v743 | 편집기 3행 그리드 겹침 수복 · max-content 행 · 비활성 덱 선택 차단 |
| v744/v745 | 잠금 카드 선택 차단 · 마지막 지도 승리 → 다음 난이도 승계 |
| v746~v748 | 스킬 저장 반응 · 난이도 버튼 효과/깜빡임 제거(멱등) |
| v749~v751 | 다리 위 용암 레이어·글로우 · 맵/테마 동기(g25) |
| v752~v760 | 9맵 지형 9종·보스 원소 9종 · 난이도별 지형 · 소품 아트 13종 · 소품 미표시 수복(bgc) · 보스 2페이즈·지형 파괴/점령 · 강/다리 소품 제거 |
| v761~v764 | 날씨(g32)·진화(g33) · 날씨 칩 위치 · 카메라 모드 개편(수동 유지·터치→전체보기→2초 자동) |
| v765~v769 | 덱 카드 HP 스트립 · balance_check 런타임 재현 · g34 정가(아웃라이어 15→6) · 스타터 예외 해제 · g35 전투통계 |
| v770~v773 | g36 프로필 연동(진행키 17종) · 스킬트리 개편(g37) · 스킬 카드 겹침/균일 그리드 |
| v774~v781 | 등급 고유효과(g38) → 카드 내부 배지 → 노멀/레어/유니크 · 주문 아트 contain→그리드 1fr 수복 · 등급 테두리·광선 · `!important` 광선 버그 수복 |
| v782/v783 | 관전 드래그 → 전체보기 전환·유지, 손 뗀 뒤 2초 복귀 |
| v784 | **등급 배지 이름행 겹침 수복**(아트 하단 실측 기준 배치) + 전투 등급효과 3종 실측(연대·정밀·위압) |

## 남은 후보
- ~~등급 시스템 전투 중 검증~~ → **v784 완료**(배지 겹침 33→0, 연대/정밀/위압 실전 작동, 광선 59.9fps). 남은 것: 실기기 체감 밸런스
- g34 아웃라이어 잔여 6종 정가 + 날씨 원소 배율 × 난이도 배율 과증폭 여부
- 편집기 4열 확대(아트 40px) / 전투 손패 아트 확대
- 실기기 플레이 기반 난이도 미세조정(사용자 캡처 필요)

## 검증 프로토콜
`node --check`(편집 파일) → `bash run_gates.sh`(ALL_OK) → 4뷰포트(360×601·360×780·393×873·412×915) playwright 실측 → 스크린샷 `gsk understand_images` 판독 → 커밋 → 푸시(`PUSH:REAL_OK`) → 라이브 칩·`version.json` 폴링 → changelog/progress/HANDOFF 기록 → `gsk skills save`.
