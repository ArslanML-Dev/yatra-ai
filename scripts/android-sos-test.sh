#!/usr/bin/env bash
# Drives one-tap SOS on an Android emulator and checks what was really texted.
# The emulator has no SIM or phone network, so no real person can get these texts.
# Usage: scripts/android-sos-test.sh path/to/app.apk out-dir
set -euo pipefail
APK=$1; OUT=$2; PKG=app.yatraai.twa; mkdir -p "$OUT"
SETUP='{"s":"Test Traveller","c":[{"n":"Person One","p":"9000000001"},{"n":"Person Two","p":"9000000002"},{"n":"Bad","p":"112"}]}'
enc() { python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1],safe=""))' "$1"; }
shot() { adb exec-out screencap -p > "$OUT/$1.png"; }
sent() { adb shell content query --uri content://sms --projection address:body | tr -d '\r'; }
count() { sent | grep -c 'address=' || true; }
tap() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null
  adb shell cat /sdcard/ui.xml > "$OUT/ui.xml"
  read -r x y < <(python3 - "$OUT/ui.xml" "$1" <<'PY'
import re,sys
t=open(sys.argv[1]).read()
m=re.search(r'text="%s"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"'%re.escape(sys.argv[2]),t)
if not m: sys.exit("No button: "+sys.argv[2]+"\n"+" | ".join(re.findall(r'text="([^"]+)"',t)))
a=list(map(int,m.groups())); print((a[0]+a[2])//2,(a[1]+a[3])//2)
PY
)
  adb shell input tap "$x" "$y"; sleep 2
}
must() { if ! "$@"; then echo "FAILED: $*"; shot failed; sent; exit 1; fi; echo "ok: ${*: -3}"; }
sos() { adb shell am start -W -a android.intent.action.VIEW -d "'yatranama://sos?w=$(enc "${1:-}")'" -p $PKG >/dev/null; }

adb install -r "$APK"
adb shell cmd location set-location-enabled true || true
adb emu geo fix 80.9467 26.8505

echo "1. Before setup, SOS texts nobody"
sos; sleep 5; shot 1-not-set-up; must test "$(count)" = 0

echo "2. Setup lists the real numbers and drops the bad one"
adb shell am start -W -a android.intent.action.VIEW -d "'yatranama://sos-setup?d=$(enc "$SETUP")'" -p $PKG >/dev/null
sleep 2; shot 2-setup
adb shell pm grant $PKG android.permission.SEND_SMS
adb shell pm grant $PKG android.permission.ACCESS_FINE_LOCATION
adb shell pm grant $PKG android.permission.ACCESS_COARSE_LOCATION
must grep -q 'Person Two' <(adb shell uiautomator dump /sdcard/ui.xml >/dev/null; adb shell cat /sdcard/ui.xml)
tap Allow; shot 3-on
adb shell input keyevent HOME; sleep 1

echo "3. Cancel sends nothing"
# Finding a button by its name takes longer than the countdown, so tap where Cancel is on this 1080 px wide screen.
sos "Medical emergency"; sleep 1; adb shell input tap 540 770; sleep 5; shot 4-cancel
must grep -q 'No text was sent' <(adb shell uiautomator dump /sdcard/ui.xml >/dev/null; adb shell cat /sdcard/ui.xml)
must test "$(count)" = 0
adb shell am force-stop $PKG

echo "4. One press, no other touch: both people get a text with the place"
BEFORE=$(count)
sos "Medical emergency"; sleep 1; shot 5-countdown
for i in $(seq 1 6); do adb emu geo fix 80.9467 26.8505 >/dev/null; sleep 2; done
shot 6-sent; sent | tee "$OUT/texts.txt"
must grep -q 'SOS from Test Traveller. I need help: Medical emergency' "$OUT/texts.txt"
must grep -q '9000000001' "$OUT/texts.txt"
must grep -q '9000000002' "$OUT/texts.txt"
must grep -q 'maps.google.com/?q=26.85' "$OUT/texts.txt"
must test "$(count)" -gt "$BEFORE"
if grep -qE 'address=\+?(91)?112' "$OUT/texts.txt"; then echo "FAILED: texted 112"; exit 1; fi

echo "5. Turning the screen does not text again"
N=$(count); adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; sleep 5
must test "$(count)" = "$N"; adb shell settings put system user_rotation 0

echo "6. A second press texts again"
adb shell input keyevent HOME; sleep 1; sos; sleep 7; must test "$(count)" -gt "$N"
echo "All SOS checks passed"
