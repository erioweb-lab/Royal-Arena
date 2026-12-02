# 새 세션 시작 프롬프트 (복사해서 붙여넣기)

---
Royal Arena(로열 아레나) 브라우저 카드배틀 PWA를 이어서 작업해줘.

**먼저 읽을 것**: `/home/user/workspace/ra/royal-arena/HANDOFF.md` (맨 위 30초 요약 + 필수 규칙 10개), 그다음 `royal-arena-changelog.md`의 v690~v706 항목.

**현재 상태**
- 라이브: https://erioweb-lab.github.io/Royal-Arena/royal-arena/index.html — 칩 **v706**
- 손패 5장 + 다음카드(실제 카드 50% 축소 `#next-mini`), 유물 8종, 시너지, 악몽/지옥 상향, 지옥 다중 보스 순차 등장(최대 8)
- 일일보상·전장이벤트·첫승보너스는 v704에서 삭제됨(되살리지 말 것)

**절대 지킬 것**
1. 버전 범프는 `index.html`의 `#verchip`과 `sw.js`의 `CACHE` **둘 다** (한쪽만 하면 라이브가 안 바뀐다)
2. 푸시는 `bash /home/user/.opencode/skills/github-push/scripts/push.sh /home/user/workspace/ra main` → `PUSH:REAL_OK` 확인
3. 게이트 `cd /home/user/workspace/ra/royal-arena && bash ../run_gates.sh` → `RUN_GATES:ALL_OK`
4. 로컬 서버 `python3 -m http.server 8777 --bind 127.0.0.1` 를 `/home/user/workspace/ra`에서 (`pkill -f http.server` 금지)
5. `js/g7-ui-systems.js`·`js/g8-boot.js` 편집 금지(중복 선언으로 체크 불가) — 신규 모듈로
6. `S`/`ST()`는 렉시컬 바인딩 → g18에서 접근 불가, 시간은 `#timer` 파싱
7. `ra_diff_v1`은 배틀 시작 시 0으로 리셋 → 난이도 검증은 배틀 진입 후
8. 한국어 UI 문자열은 literal 한글 그대로

**이번에 할 일**
<여기에 작업을 적으세요>

**검증 필수**: 로컬 playwright로 360×601 / 390×844 / 412×915 3해상도 실측(좌표·겹침·스크롤 0·콘솔 에러 0) → 스크린샷을 `gsk understand_images`로 판독 → 푸시 → 라이브 칩 폴링 → changelog/progress/HANDOFF 기록.
---

## 새 창(새 세션) 실행 방법
1. **새 대화창 열기** → 위 블록 전체를 첫 메시지로 붙여넣기. `<여기에 작업을 적으세요>`만 채우면 된다.
2. 작업 폴더는 이전 세션과 동일하게 `/home/user/workspace/ra`를 쓴다(샌드박스가 재활용되면 `git clone` 필요):
   `git clone https://github.com/erioweb-lab/Royal-Arena.git /home/user/workspace/ra`
3. 푸시 토큰은 `github-push` 스킬 스크립트가 sb-git brain에서 복구하므로 별도 설정 불필요.
4. 라이브 상태는 항상 칩으로 확인: `curl -s https://erioweb-lab.github.io/Royal-Arena/royal-arena/index.html | grep -o ">v[0-9]*<"`

## 병렬 세션 주의
두 창에서 동시에 작업하면 같은 파일을 동시에 푸시해 충돌한다. 새 창을 열 때 이전 창은 **작업을 끝낸 상태**여야 하고, 시작 전에 `git pull --rebase`로 최신을 받는다.
