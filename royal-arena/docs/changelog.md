# changelog

## v845 — 난이도·지도 해금 '한 칸씩' 정합 (2026-12-17)

- 원인(실측): 난이도를 바꿔도 선택 인덱스(`ra_map_v1`)가 클램프되지 않아 **잠긴 지도로 배틀이 시작**되고, 그 승리가 `record(curDiff, 8)` → `d1=8` → 악몽 9/9 + 지옥 해금을 만들었다.
- 신규 `js/g48-unlock-clamp.js`: ①선택 클램프 ②기록 가드(프론티어 초과 접기) ③불변식 I1·I2 정정 ④즉시 재도장. 셸의 잠금 규칙(`idx > mapUn`)과 동일 규칙 사용, 값이 다를 때만 기록(핑퐁 없음).
- `js/g2-sprite-assets.js` `__raWipeMapProgress()` 에 `ra_map_clear_d0/d1/d2` 추가 — 초기화·프로필 신규 후 사다리가 남지 않는다.
- 신규 게이트 `tests/test_unlock_step.py` 6케이스. 기존 `test_unlock_ladder.py`(잠긴 idx 점프 시뮬레이션 → 순차 기록), `test_profile_apply.py`(불변식 위반 시드 d0=1,d1=1 → d0=8,d1=1) 시드를 v845 계약에 맞게 정정.
- 게이트 29/29 `RUN_GATES:ALL_OK`.
