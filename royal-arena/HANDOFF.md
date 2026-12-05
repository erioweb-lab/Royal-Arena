# ROYAL ARENA — 인수인계 (2026-12-05 · v736)

## 30초 요약
브라우저 카드배틀 PWA. 라이브: `https://erioweb-lab.github.io/Royal-Arena/royal-arena/index.html`
현재 칩 **v736**. 손패 5장 + 다음카드(실제 카드 50% 축소 `#next-mini`), 유물 8종, 시너지.
난이도 악몽/지옥 상향, 지옥 다중 보스 순차 등장, 덱 편집기는 **`js/g19-deck.js` 단독 소유**.

## 필수 규칙 (위반 시 배포 사고)
1. **버전 범프는 4곳**: `index.html` `#verchip`(`>vNNN<`) · `sw.js` `CACHE='royal-arena-vNNN'` · `version.json` `build` · `<script src="js/...?v=NNN">` 일괄. 하나라도 빠지면 라이브가 이전 버전에 머문다(v705·v718 실사고).
2. **푸시는 한 경로**: `bash /home/user/.opencode/skills/github-push/scripts/push.sh /home/user/workspace/ra main` → `PUSH:REAL_OK`. Drive 토큰(401) 금지.
3. **게이트**: `cd /home/user/workspace/ra/royal-arena && bash ../run_gates.sh`.
   ⚠ `ACTIVE-RESOURCES` 항목은 **하네스 버그로 상시 FAIL**(참조 3건 `g11-camera.js`·`g12-camera-ui.js`·`assets/camera.css` 모두 실존). 나머지 항목 PASS 여부로 판단.
4. **로컬 서버**: `/home/user/workspace/ra`에서 `python3 -m http.server 8777 --bind 127.0.0.1`. `pkill -f http.server` 금지.
5. UI 한국어는 소스에 **literal 한글**. `\uXXXX` 금지.
6. `js/g7-ui-systems.js`·`js/g8-boot.js`는 `node --check` 불가(strict 중복 선언) → **편집 금지**.
7. `js/g1-art-assets.js`는 레거시 미러(로드 안 됨) → 동기화 불필요.
8. 게이트 하네스는 g1a~g1c만 로드 → 신규 전역은 `typeof X==='function'?...:기본값` 방어.
9. `S`/`ST()`는 렉시컬 바인딩 → g18/g19에서 직접 접근 불가. 경과 시간은 `#timer` 텍스트 파싱.
10. `ra_diff_v1`은 배틀 시작 루틴이 0으로 리셋 → 난이도 검증은 **배틀 진입 후** 설정.
11. `sw.js`는 **0바이트로 절단된 사고**가 있었다(v719에서 발견). 편집 후 반드시 `wc -c sw.js`로 크기 확인(정상 약 4KB+).

## 덱 시스템 — 전부 `js/g19-deck.js` 단독 소유
- g19가 `loadDeckSlot` / `activeSlot` / `getActiveDeck` / `openDeckEditor` 전역을 덮어쓴다. 호출부(initDeck·__deckPick)는 무수정.
- g1a 편집기·g1c 랜덤버튼 주입·g17 시너지 패널·g18 그리드 강제는 `__RA_DECK_OWNER` 플래그로 **차단**됨. 건드리지 말 것.
- **`loadDeckSlot` 재작성 시 `const` 재할당 금지** — v719 사고 원인(`const ok`에 `ok = ok.filter()` → TypeError → 항상 기본 덱 → "저장됐다는데 실제로 안 됨").
- 저장은 **10장 자동 패딩** + write→readback 순서·장수 검증. 8장 덱도 저장 시 10장이 된다.
- 저장 버튼은 `click` + `pointerup` + `touchend` 3중 바인딩, 편집 시 자동저장.
- 랜덤 버튼 id는 **`#btn-deck-random`**(g19 선점 — g1c가 40ms 뒤 주입하던 중복 버튼 차단).

## 아트 규칙
- `ART` / `ART_NEW`는 **`const` 전역 렉시컬 바인딩** → `window.ART`로 접근 불가. 반드시 bare 식별자로 참조(v720 사고).
- 무프레임 아트는 `ART_NF` 맵 → g19에서 **`ART` 본체에 병합**(v727). 새 무프레임 추가 시 `ART_NF`에만 넣으면 전투·도감·편집기 전부 반영.
- 프레임이 아트에 그려져 있던 5종(valk·cleric·icem·bomber·babyd)은 `assets/ra_card_<k>_nf.webp`로 교체 완료.
- 편집기 카드 아트는 **34px 이상**(28px로 줄이면 256px 원본 대비 축소율 0.33배 → 뿌옇게 보임, v721 지적).
- 코스트 배지는 **좌상단 원형 15px**(레거시 아트에 박힌 옛 보석을 덮는다. 우하단으로 옮기면 중복 노출).

## 덱 편집기 레이아웃 (v719~v728 확정값 — v735에 일부 대체됨, 위 v735 섹션 우선)
- 컨테이너: `position:fixed; height:100dvh; display:flex; column; padding:6px 10px 0`.
- 카드: **5열 그리드, 80px(≤700px 뷰포트는 72px)**, 아트 **풀폭 50px(44px)**, 이름/스탯 하단 스트립(고정 10.5/9.5px), 코스트 배지 좌상단 16px. 미보유는 **이미지만 흑백**+🔒.
- 보유 풀: v735부터 내부 스크롤 폐지 — 편집기 전체가 스크롤(v718 JS 인라인 강제는 해제 대상이었으나 현재 코드에 인라인 강제 없음 확인).
- 하단 버튼 바: `margin-top:auto` + `sticky bottom:0`, 하단 여백 5~8px.
- 텍스트는 **말줄임 대신 `fitText()`** — 넘치는 카드만 0.5px 단위로 7px까지 축소.
- **전역 `.card`에 `touch-action:none`** → 편집기 카드는 `pan-y`로 덮어야 활성 카드 위에서도 스크롤된다(v725).

## 하단 액션바 버튼 (v728)
- `저장 / 랜덤 / 닫기` = **동일 규격·동일 텍스처 `ra_btn_navy.webp`** (95×42, top 동일, 테두리 `#c89b3c`). 저장만 금색으로 두지 말 것.
- 텍스처가 **3곳**에 걸려 있다: ① `index.html` `<style id="ui-v429">` ② `<script id="ui-v429-js">`의 `var MAP` ③ g19 `unifyFoot()`. 한 곳만 고치면 나머지가 되돌린다.

## 되돌리지 말 것
- 삭제된 기능: 일일보상(`#dq-card`) · 결과 요약 `#rt-daily` · 전장이벤트 3택1(`#ev-choice`) · 첫승보너스 행 · 후반 엘릭서 가속 · 최전방 요새 카드(fort).
- 다음카드 구조: `#next-mini` = 실제 카드 마크업, `#next-slot` = 50% 예약 박스. 슬롯에 scale 걸면 위치 계산 깨진다.
- 덱 저장 8~10장 허용(10장 강제로 되돌리면 8장 기본덱 저장이 무반응).
- CSS `!important`가 인라인에 밀리면 **JS로 인라인 설정**(v709·v718 방식).

## 난이도 수치 (g18이 `__raDIFF` 덮어씀)
악몽 hp 1.42 / dmg 1.38 / aelix 1.36 · 지옥 1.78 / 1.60 / 1.52.
웨이브: `__waveDelay()` = 60/54/46 − 지도당 2/3/4 × mapIdx(0~8), 최소 12초. `__waveCap()` = 5/6/**8**.
보스 처치 시 `__raTensionTick`(200ms)이 엘릭서 10 회복(객체 참조로 중복 차단).

## 카드 도감 (v736)
`buildCodex`(g1c) 셀의 `.c` 줄에 비용 옆 스탯 표기 — DPS(공격·공속 보유)·즉발(즉발 피해)·힐(회복). 편집기 덱·보유 풀은 v723부터 이미 `.st` 한 줄 표기 중(무변경).

## 덱 편집기 레이아웃 (v735 변경)
**전체 스크롤 구조** — `#deck-edit` 자체가 `overflow-y:auto` 스크롤 컨테이너. `#dk-pool`·`#dk-diag-wrap`은 내부 스크롤 없음(flex:0 0 auto·overflow:visible). 하단 버튼 바는 셸 `#deck-edit > div:last-of-type{position:sticky;bottom:0}`로 스크롤 중에도 고정. `foldOpen=true` 기본(진단·시너지 표시).

## 프로필 초기화 (v734)
`profNew`·`resetProgression`은 `__raWipeMapProgress`(g2)도 호출한다 — 난이도(ra_diff_v1)·토벌해금(ra_diff_clear_v1)·지도토벌(ra_map_clear_v1)·첫클리어 플래그(ra_map_seen_v1)·지도클리어 기록(ra_sp_cleared_v1)·카드XP(ra_cardxp_v1) 소거 + 컬렉션 스타터 16종 복원 + `__raSanitizeDecks` 재정규화. 병렬 분기 6곳 전부 삽입됨.

## 카드 획득 (v733)
재클리어 드롭률은 `g1a __raDropRoll`의 `__rdBase`: 보통 35% · 악몽 45% · 지옥 60% (첫클리어는 맵×난이도 100% 무변경). 실패 배너는 적용 확률을 동적 표기.

## 검증 프로토콜
`node --check`(편집 파일) → `RUN_GATES` → 로컬 playwright 실측(360×601 / 393×873 / 412×915, 터치 에뮬) → 스크린샷 `gsk understand_images` 판독 → 커밋 → 푸시 → 라이브 칩 폴링 → changelog/progress/HANDOFF 기록.

## 변경 이력 요약 (v706~v728)
| 버전 | 내용 |
|---|---|
| v706~710 | 요새 카드 삭제, 덱 5열 2행, 카드 겹침 수복(flex-shrink 차단) |
| v711~712 | 덱 저장 8~10장 허용·상단 접기, 슬롯 버튼 과대(334px) 수복 |
| v713 | **SW가 JS를 cache-first로 고정하던 사고 수복** — 코드 네트워크 우선 + `version.json` 감시·강제 새로고침 |
| v714~718 | 편집기 하단 고정·죽은 여백 제거, 10장 자동 패딩, 저장 3중 바인딩 |
| v719 | **g19 덱 단일 소유 모듈** — `loadDeckSlot` const 버그·깜빡임(96회/2.5s) 동시 수복. sw.js 0바이트 사고 복구 |
| v720 | 카드 아트 미적용 수복(`ART` const 렉시컬 바인딩) |
| v721~722 | 편집기 아트 34px 복원(축소율 0.33→0.40) |
| v723 | 카드 스탯(DPS/즉발/힐) 한 줄 복원, 카드 66px |
| v724 | 코스트 배지 좌상단 이동(박힌 보석 덮기), `fitText` 말줄임 제거 |
| v725 | 활성 카드 위 스크롤 수복(`touch-action: pan-y`) |
| v726~727 | 프레임 5종 무프레임 아트 생성·전역 적용 |
| v728 | 하단 3버튼 규격·텍스처 통일(`ra_btn_navy`) |
| v736 | 카드 도감 셀에 DPS·즉발·힐 스탯 표기 추가 |
| v735 | 덱 편집기 전체 스크롤 전환(상단 고정·풀 내부 스크롤 폐지), 진단·시너지 기본 표시 |
| v734 | 프로필 신규생성·리셋 시 난이도·지도잠금·카드 컬렉션·카드XP 동시 초기화 |
| v733 | 동일맵 재클리어 카드 획득률 난이도별 증대(35→45→60%), 배너 동적 표기 |
| v732 | 유물 신규 4종 전용 아이콘 교체(리컬러 임시본 해소) |
| v731 | 유물 12종(3계열·3등급)·목록+그리드 토글·세트 +25%·RELICS8 스코프 버그 수복 |
| v730 | 덱 카드 원본 아트 풀폭(B안) — 아트 면적 26%→63%, 미보유 이미지만 흑백 |
| v729 | 세로 긴 기기 로비 600px 캡 해제(760) — 하단 273~315px 공백 수복, 3뷰포트×10화면 감사 |

## 유물 시스템 (v731)
- 데이터 단일 소스는 **`js/g16-relics.js`의 `REL8`** (g10의 `RELICS8`은 IIFE 내부 스코프라 g16에서 안 보였던 버그 — v731 수복). `window.RELICS8`로도 노출.
- 12종: 일반 3 / 희귀 5 / 전설 4, 계열 공격·방어·지원, 해금 1~15승. 착용 1칸 → **6승에 2칸**.
- **같은 계열 2개 착용 → 그 계열 효과 +25%**(`mul(fam, base)`), 중첩 없음.
- UI: `renderRelicList` 하나로 목록/그리드 렌더, `ra_relic_view`에 뷰 저장. 슬롯·필터·빈 상태 진행 바 포함.
- 신규 4종 아이콘은 **v732에서 전용 아트로 교체 완료**(`ra_rl_relic_eye/grail/time/shield.webp`, 기존 8종 화풍 레퍼런스 시트 -i 생성 → 흰배경 플러드필 키잉 → 48px webp).

## 남은 후보
- 편집기 4열 확대(아트 40px까지 가능) / 전투 손패 아트 확대
- `RUN_GATES` ACTIVE-RESOURCES 하네스 버그 원인 규명
- 실기기 플레이 기반 난이도 미세조정

## v729~v737 추가 (다른 세션에서 진행)
- v733 동일맵 재클리어 카드 획득률 난이도별 증대 · v734 프로필 신규/리셋 시 지도·난이도·컬렉션 초기화(`__raWipeMapProgress`) · v735 편집기 전체 스크롤 전환 · v736 도감 셀 스탯 표기
- **v737 지도 잠금 프로필별 분리** — `js/g21-mapprof.js`가 `profSnapshot/profApply/profSync/profNew/profRename`을 래핑해 지도 11키를 프로필 버킷 `mp`로 저장. g2-sprite-assets.js는 **중복 정의 파일이라 직접 편집 금지**(래핑으로만 개입).
- 검증: A(해금1) ↔ B(해금4) 전환 왕복 + 새로고침 유지 확인.
