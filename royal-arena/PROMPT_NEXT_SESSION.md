# 새 세션 시작 프롬프트 (복사해서 붙여넣기)

---
Royal Arena(로열 아레나) 브라우저 카드배틀 PWA를 이어서 작업해줘.

**먼저 읽을 것**: `/home/user/workspace/ra/royal-arena/HANDOFF.md` (맨 위 30초 요약 + 필수 규칙), 그다음 `royal-arena-changelog.md`의 v690~v711 항목.

**현재 상태**
- 라이브: https://erioweb-lab.github.io/Royal-Arena/royal-arena/index.html — 칩 **v711**
- 손패 5장 + 다음카드(실제 카드 50% 축소 `#next-mini`), 유물 8종, 시너지
- 난이도: 악몽 hp1.42/dmg1.38, 지옥 hp1.78/dmg1.60, 보스 최대 5/6/8 웨이브 순차 등장, 지도별 간격 60→44 / 54→30 / 46→14초
- 삭제됨(되살리지 말 것): 일일보상·전장이벤트(총공세 3택1)·첫승보너스·후반 엘릭서 가속·최전방 요새 카드

**절대 지킬 것**
1. 버전 범프는 `index.html`의 `#verchip`과 `sw.js`의 `CACHE` **둘 다** (한쪽만 하면 라이브가 안 바뀐다 — v705에서 실제 발생)
2. 푸시: `bash /home/user/.opencode/skills/github-push/scripts/push.sh /home/user/workspace/ra main` → `PUSH:REAL_OK`
3. 게이트: `cd /home/user/workspace/ra/royal-arena && bash ../run_gates.sh` → `RUN_GATES:ALL_OK`
4. 로컬 서버: `/home/user/workspace/ra`에서 `python3 -m http.server 8777 --bind 127.0.0.1` (`pkill -f http.server` 금지)
5. `js/g7-ui-systems.js`·`js/g8-boot.js` 편집 금지 — 신규 모듈(g18)로
6. `S`/`ST()`는 렉시컬 바인딩 → g18에서 접근 불가, 시간은 `#timer` 파싱
7. `ra_diff_v1`은 배틀 시작 시 0으로 리셋 → 난이도 검증은 배틀 진입 후
8. UI 문자열은 literal 한글
9. **CSS `!important`가 인라인 스타일에 밀리면 JS로 직접 인라인 설정**(v709 방식)
10. 카드 삭제는 `DECK`과 `CARDS` **양쪽**에서 해야 편집기 목록에서 사라진다
11. 덱 저장은 **8~10장 허용**(`deck.length<8`만 차단). 10장 강제로 되돌리면 8장 기본덱 저장이 무반응이 된다
12. 덱 편집 상단 요약(진단·시너지)은 `#dk-fold` 토글로 접힌다(기본 접힘). 시너지는 g17이 400ms마다 재생성하므로 접힘 상태를 주기적으로 재적용해야 한다

**이번에 할 일**
<여기에 작업을 적으세요>

**검증 필수**: 로컬 playwright 360×601 / 390×844 / 412×915 실측(좌표·겹침·스크롤 0·콘솔 에러 0) → 스크린샷 `gsk understand_images` 판독 → 푸시 → 라이브 칩 폴링 → changelog/progress/HANDOFF 기록
---

## 새 창(새 세션) 실행 방법
1. **새 대화창**을 열고 위 블록 전체를 첫 메시지로 붙여넣는다. `<여기에 작업을 적으세요>`만 채우면 된다.
2. 작업 폴더는 이전과 동일하게 `/home/user/workspace/ra`. 샌드박스가 재활용됐다면:
   `git clone https://github.com/erioweb-lab/Royal-Arena.git /home/user/workspace/ra`
3. 푸시 토큰은 `github-push` 스킬이 sb-git brain에서 복구하므로 별도 설정 불필요.
4. 라이브 버전 확인: `curl -s https://erioweb-lab.github.io/Royal-Arena/royal-arena/index.html | grep -o ">v[0-9]*<"`

## 병렬 세션 주의
두 창에서 동시에 작업하면 같은 파일을 동시에 푸시해 충돌한다. 새 창을 열기 전에 이전 창의 작업을 **끝내고**, 새 창은 시작 시 `git pull --rebase`로 최신을 받는다.
