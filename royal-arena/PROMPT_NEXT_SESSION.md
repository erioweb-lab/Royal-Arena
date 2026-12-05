# 새 세션 시작 프롬프트 (복사해서 붙여넣기)

---
Royal Arena(로열 아레나) 브라우저 카드배틀 PWA를 이어서 작업해줘.

**먼저 읽을 것**: `/home/user/workspace/ra/royal-arena/HANDOFF.md` (30초 요약 + 필수 규칙 11개), 그다음 `royal-arena-changelog.md`의 v713~v728 항목.

**현재 상태**
- 라이브: https://erioweb-lab.github.io/Royal-Arena/royal-arena/index.html — 칩 **v728**
- 손패 5장 + 다음카드(실제 카드 50% 축소 `#next-mini`), 유물 8종, 시너지
- 덱 시스템은 **`js/g19-deck.js` 단독 소유** (상태·저장·로드·편집기 전부)
- 덱 편집기: 5열 66px 카드, 아트 34px, 이름+스탯(DPS/즉발/힐), 코스트 배지 좌상단, 보유풀 내부 스크롤, 하단 3버튼 동일 텍스처
- 난이도: 악몽 hp1.42/dmg1.38, 지옥 hp1.78/dmg1.60, 보스 최대 5/6/8 순차 등장, 지도별 간격 60→44 / 54→30 / 46→14초
- 삭제됨(되살리지 말 것): 일일보상·전장이벤트·첫승보너스·후반 엘릭서 가속·최전방 요새 카드

**절대 지킬 것**
1. 버전 범프는 **4곳**: `index.html` `#verchip` + `sw.js` `CACHE` + `version.json` `build` + `<script ?v=>` 일괄 (하나라도 빠지면 라이브가 안 바뀐다 — v705·v718 실사고)
2. 푸시: `bash /home/user/.opencode/skills/github-push/scripts/push.sh /home/user/workspace/ra main` → `PUSH:REAL_OK`
3. 게이트: `cd /home/user/workspace/ra/royal-arena && bash ../run_gates.sh` — **ACTIVE-RESOURCES는 하네스 버그로 상시 FAIL**, 나머지로 판단
4. 로컬 서버: `/home/user/workspace/ra`에서 `python3 -m http.server 8777 --bind 127.0.0.1` (`pkill -f http.server` 금지)
5. `sw.js` 편집 후 `wc -c sw.js`로 크기 확인 — 0바이트 절단 사고 이력 있음
6. `js/g7-ui-systems.js`·`js/g8-boot.js` 편집 금지
7. `S`/`ST()`는 렉시컬 바인딩 → g18/g19에서 접근 불가, 시간은 `#timer` 파싱
8. UI 문자열은 literal 한글
9. **`ART`/`ART_NEW`는 const 렉시컬 바인딩 → `window.ART` 불가, bare 식별자로 접근**(v720 사고)
10. **덱 코드는 g19만 건드린다** — g1a 편집기·g1c 랜덤버튼·g17 시너지·g18 그리드는 `__RA_DECK_OWNER`로 차단됨. `loadDeckSlot` 재작성 시 `const` 재할당 금지(v719 사고)
11. 덱 저장은 **10장 자동 패딩**. 8장 덱도 저장 시 10장이 된다
12. 하단 3버튼은 **동일 텍스처 `ra_btn_navy.webp`** — 텍스처가 `ui-v429` CSS·`ui-v429-js` MAP·g19 `unifyFoot()` 3곳에 있어 셋 다 맞춰야 한다

**이번에 할 일**
<여기에 작업을 적으세요>

**검증 필수**: 로컬 playwright 360×601 / 393×873 / 412×915 실측(좌표·겹침·스크롤·에러 0) → 스크린샷 `gsk understand_images` 판독 → 커밋·푸시 → 라이브 칩 폴링 → changelog/progress/HANDOFF 기록
---

## 새 창(새 세션) 실행 방법
1. **새 대화창**을 열고 위 블록 전체를 첫 메시지로 붙여넣는다. `<여기에 작업을 적으세요>`만 채우면 된다.
2. 작업 폴더는 `/home/user/workspace/ra`. 샌드박스가 재활용됐다면:
   `git clone https://github.com/erioweb-lab/Royal-Arena.git /home/user/workspace/ra`
3. 푸시 토큰은 `github-push` 스킬이 sb-git brain에서 복구하므로 별도 설정 불필요.
4. 라이브 버전 확인: `curl -s https://erioweb-lab.github.io/Royal-Arena/royal-arena/index.html | grep -o ">v[0-9]*<"`

## 병렬 세션 주의
두 창에서 동시에 작업하면 같은 파일을 동시 푸시로 충돌한다. 새 창을 열기 전에 이전 창 작업을 끝내고, 새 창은 시작 시 `git pull --rebase`로 최신을 받는다.
