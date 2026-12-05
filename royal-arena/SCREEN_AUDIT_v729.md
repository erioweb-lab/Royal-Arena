# Royal Arena 화면 감사 — v729 (2026-12-05)

로컬 playwright, 3뷰포트 × 10화면 실측. 칩 v729, JS 오류 0.

| 화면 | 360×601 | 393×873 | 412×915 | 판정 |
|---|---|---|---|---|
| 로비 | PASS | WARN→수복 | WARN→수복 | 프레임 하단 공백 273/315px → 760px 확장 |
| 도감 | PASS | PASS | PASS | — |
| 덱 편성 | PASS | PASS | PASS | 5열·하단 3버튼 정상 |
| 전투 | PASS | PASS | PASS | 코스트 배지 -3px(WARN) |
| 결과 | PASS | PASS | PASS | — |
| 명예의 전당 | PASS | PASS | PASS | — |
| 프로필 | PASS | PASS | PASS | — |
| 유물 | PASS | PASS | PASS | — |
| 전술 연구소 | PASS | PASS | PASS | 360 내부 스크롤(WARN) |
| 게임 방법 | PASS | PASS | PASS | — |

## 수복
- `@media(min-height:780px)`: `#screen-title` 높이 `min(calc(100svh - 12px),760px)`, space-evenly, `.t-links` margin-top 제거.
- 재실측: 360=589(불변) / 393=760(콘텐츠 690) / 412=760(690), scrollW=뷰포트, 오류 0.

## 남은 WARN (설계 판단, 미수정)
1. 전투 좌측 카드 코스트 배지가 -3px (원형 3px 잘림, 육안 판독 정상).
2. 카메라 −/＋/설정 버튼 높이 26px (38px 규칙 미적용 — 컴팩트 컨트롤).
3. 360×601 전술 연구소는 내부 스크롤(패널 max-height 100dvh-10, 도달 가능).
4. 전 화면 QA 오버레이(?qa=)는 검증용 — 실사용 화면 아님.
