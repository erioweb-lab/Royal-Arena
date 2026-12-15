#!/usr/bin/env bash
# v838d: 게이트 러너 (정정판)
# 수정 이력:
#  1) pytest 스타일(def test_...)을 `python3 파일`로 돌리면 함수 정의만 하고 끝난다
#     → 종료코드 0 + 빈 로그 = 거짓 통과(test_card_drop 실사례).
#  2) 일부 스크립트형 테스트도 4183 포트의 정적 서버를 전제한다
#     (test_camera_layout 등) → 서버 없으면 ERR_CONNECTION_REFUSED 로 실패.
# 규칙: 공용 정적 서버(4183)를 루프 **전에** 띄우고, pytest/스크립트를 구분 실행하며,
#       "실행 증거"(pytest=passed 토큰 / 스크립트=출력 ≥20B)까지 확인한다.
cd "$(dirname "$0")/.." || exit 1
OUT="${OUT:-/tmp}"; : > "$OUT/gate2.txt"
SRV_PID=""
start_srv(){
  if curl -s -o /dev/null --max-time 2 http://127.0.0.1:4183/index.html; then return; fi
  python3 -m http.server 4183 --directory royal-arena >/dev/null 2>&1 &
  SRV_PID=$!
  for _ in $(seq 1 40); do
    curl -s -o /dev/null --max-time 1 http://127.0.0.1:4183/index.html && return
    sleep 0.25
  done
}
cleanup(){ [ -n "$SRV_PID" ] && kill "$SRV_PID" 2>/dev/null; }
trap cleanup EXIT
start_srv
for f in tests/test_*.py; do
  n=$(basename "$f" .py); log="$OUT/g_$n.log"
  if grep -qE "^[[:space:]]*def test_" "$f"; then
    CARD_BASE=http://127.0.0.1:4183/index.html python3 -m pytest "$f" -q > "$log" 2>&1
    rc=$?; kind=pytest
  else
    python3 "$f" > "$log" 2>&1; rc=$?; kind=script
  fi
  sz=$(stat -c%s "$log" 2>/dev/null || echo 0)
  if [ "$rc" -eq 0 ]; then
    if [ "$kind" = pytest ]; then grep -q "passed" "$log" || rc=90
    else [ "$sz" -ge 20 ] || rc=91; fi
  fi
  echo "$rc $n $sz $kind" >> "$OUT/gate2.txt"
done
awk '{printf "%-4s %-28s %6sB %s\n",$1,$2,$3,$4}' "$OUT/gate2.txt"
echo "GATES_PASS=$(awk '$1==0' "$OUT/gate2.txt" | wc -l) / $(wc -l < "$OUT/gate2.txt")"
awk '$1!=0{print "  FAIL "$2" exit="$1}' "$OUT/gate2.txt"
if [ "$(awk '$1==0' "$OUT/gate2.txt" | wc -l)" -eq "$(wc -l < "$OUT/gate2.txt")" ]; then echo "RUN_GATES:ALL_OK"; else echo "RUN_GATES:FAIL"; fi
