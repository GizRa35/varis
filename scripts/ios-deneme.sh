#!/bin/bash
mkdir -p shots
APP=$(find ios/build/Build/Products/Release-iphonesimulator -maxdepth 1 -name '*.app' | head -1)
ID=$(xcrun simctl list devices available -j | python3 -c "import json,sys;d=json.load(sys.stdin)['devices'];print([x['udid'] for k in sorted(d) for x in d[k] if 'iPhone' in x['name'] and 'Pro' in x['name']][-1])")
xcrun simctl boot "$ID"; xcrun simctl bootstatus "$ID" -b
xcrun simctl install "$ID" "$APP"
(for k in $(seq 1 40); do xcrun simctl io "$ID" screenshot --type=jpeg "shots/$(printf %02d $k).jpg" >/dev/null 2>&1; sleep 2; done) &
SP=$!
xcrun simctl launch "$ID" com.gizra35.varis > shots/baslat.txt 2>&1; date >> shots/baslat.txt
wait $SP
xcrun simctl spawn "$ID" log show --last 4m --predicate 'process == "Varis"' --style compact 2>/dev/null | grep -E "ExceptionsManager|Unhandled|Error" | head -40 > shots/log.txt
cp ~/Library/Logs/DiagnosticReports/Varis*.ips shots/ 2>/dev/null || true
xcrun simctl spawn "$ID" launchctl list | grep -i varis >> shots/baslat.txt
