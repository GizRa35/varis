#!/bin/bash
# Sanal telefonda uygulamayı gezer; metne göre dokunur, ekran görüntüsü alır.
mkdir -p shots
P=com.gizra35.varis
n=0
shot(){ n=$((n+1)); adb exec-out screencap -p > "shots/$(printf %02d $n)-$1.png"; }
tapt(){ # metin ya da etikete dokun
  adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml /tmp/u.xml >/dev/null 2>&1
  xy=$(python3 - "$1" "${KUTU:-}" <<'P'
import sys,re,xml.etree.ElementTree as E
q=sys.argv[1]
for n in E.parse('/tmp/u.xml').iter('node'):
    if sys.argv[2] and 'EditText' not in n.get('class',''): continue
    if q==n.get('text') or n.get('content-desc','').startswith(q):
        a=list(map(int,re.findall(r'\d+',n.get('bounds')))); print((a[0]+a[2])//2,(a[1]+a[3])//2); break
P
)
  if [ -z "$xy" ]; then echo "BULUNAMADI: $1"; return 1; fi
  echo "dokun: $1 ($xy)"; adb shell input tap $xy; sleep "${2:-2}"
}
adb install out/varis-deneme.apk
adb shell settings put secure show_ime_with_hard_keyboard 1
adb shell settings put global hide_error_dialogs 1; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null
adb logcat -c
adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 14; shot acilis
yaz(){ KUTU=1 tapt "$1" 1; adb shell input text "$2"; sleep 1; [ -n "$3" ] && shot "$3"; adb shell dumpsys input_method | grep -q "mInputShown=true" && adb shell input keyevent 4; sleep 1; }
tapt "Create my vault" 2; shot kod; tapt "I wrote the code down" 1; yaz "Your name" Emma klavye-ad; tapt "Open the vault" 4; shot durum
tapt "Vault" 2; tapt "Password" 2; yaz "Title" Gmail; yaz "Password" gizli123 klavye-form; shot form; tapt "Save" 3; shot kasa
tapt "People" 2; tapt "Add someone you trust" 2; yaz "Name" Daniel; yaz "Email address" daniel@example.com; tapt "Save" 4; shot anahtar; tapt "Close" 2
tapt "Settings" 2; shot ayar; tapt "How is it protected?" 2; shot koruma; tapt "Close" 2; tapt "Status" 2; shot durum2
# kapatıp aç: kayıtlar şifreli dosyadan geri gelmeli
adb shell am force-stop $P; adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 8; tapt "Vault" 2; shot yeniden
adb root; sleep 4; adb shell "grep -rl gizli123 /data/data/$P" > shots/acik-metin.txt; echo "acik metin dosya sayisi: $(wc -l < shots/acik-metin.txt)" | tee shots/ozet.txt
adb logcat -d | grep -E "ReactNativeJS|AndroidRuntime" | tail -60 | tee shots/log.txt
