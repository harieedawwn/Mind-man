#!/usr/bin/env bash
# Installs the app on the running emulator or phone and plays it for a moment: title, play, home and back, back button, second start.
# Pictures and the page's own words land in device/. The page says "ready", "play", "pause" on its console when run inside the app.
set -euo pipefail
apk=$1; id=game.mindman.test; mkdir -p device
said() { adb logcat -d -s Mindman:I | tee device/log.txt | grep -c "$1" || true; }
wait_for() { # word, how often it must have been said
  for _ in $(seq 60); do [ "$(said "$1")" -ge "$2" ] && { echo "ok   said '$1' $2 times"; return; }; sleep 1; done
  echo "FAIL never said '$1' $2 times"; adb logcat -d | tail -n 200 > device/system.txt; adb exec-out screencap -p > device/failed.png; exit 1
}
shot() { adb exec-out screencap -p > "device/$1.png"; }
adb shell settings put secure immersive_mode_confirmations confirmed # else Android lays a one-time hint over the game
adb install -r "$apk"
adb logcat -c
start() { adb shell am start -W -n $id/game.mindman.MainActivity; }
start; wait_for "app: ready" 1; sleep 4; shot 1-title
size=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); a=${size%x*}; b=${size#*x}
wide=$((a > b ? a : b)); high=$((a > b ? b : a))
adb shell input tap $((wide / 2)) $((high / 2)); wait_for "app: play" 1; sleep 3; shot 2-play
adb shell input keyevent KEYCODE_HOME; sleep 2; start; wait_for "app: pause" 1; shot 3-back-from-home
adb shell input keyevent KEYCODE_BACK; sleep 2; shot 4-asked
adb shell dumpsys window | grep -q "mCurrentFocus.*$id" || { echo "FAIL back left the game without asking"; exit 1; }
adb shell am force-stop $id; adb install -r "$apk"; start; wait_for "app: ready, save found" 1; shot 5-second-start
if grep -iE "ERROR " device/log.txt; then echo "FAIL the page reported errors"; exit 1; fi
echo "ok   app starts, plays, pauses, asks, keeps its save"
