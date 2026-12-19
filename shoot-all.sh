#!/bin/bash
# Run every shoot.mjs trial and summarise pass/fail. Usage: ./shoot-all.sh [jobs]
cd "$(dirname "$0")"
jobs=${1:-3}
mkdir -p shots/logs
trials=(main --idle --delivery --acting --quay --face --winter-blow --winter-land --winter-idle --winter-switch --winter \
 --festival --festival-idle --festival-fire --festival-switch --festival-winter --festival-play \
 --keep --night --crown --winter-keep --festival-keep \
 --evening --evening-fast --evening-slow --evening-idle --evening-two --save)
run(){
 local t=$1 arg=$1
 [ "$t" = main ] && arg=
 for attempt in 1 2 3; do
  node shoot.mjs $arg > "shots/logs/${t#--}.log" 2>&1
  rc=$?
  # 143 = the software-GL browser was killed mid-run (known flake); retry.
  [ $rc -eq 0 ] && break
 done
 echo "$t exit=$rc attempts=$attempt"
}
export -f run
printf '%s\n' "${trials[@]}" | xargs -P "$jobs" -I{} bash -c 'run {}' | tee shots/logs/summary.txt
! grep -qv 'exit=0' shots/logs/summary.txt
