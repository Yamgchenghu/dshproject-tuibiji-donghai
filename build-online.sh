#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
SDK="${ANDROID_SDK:-/root/android}"; BT="$SDK/bt/android-14"; JAR="$SDK/platform/android-34-ext12/android.jar"
AAPT2="/usr/bin/aapt2"; KEYSTORE="$ROOT/tools/donghai.keystore"
cd "$ROOT"; rm -rf build dist; mkdir -p build/gen build/classes build/dex dist build/assets
cp -r web online build/assets/
: > build/assets/online.mode
(cd android && "$AAPT2" compile --dir res -o ../build/res.zip)
(cd android && "$AAPT2" link -o ../build/app.apk -I "$JAR" --manifest AndroidManifest.xml -A "$ROOT/build/assets" --java ../build/gen ../build/res.zip)
javac --release 11 -encoding UTF-8 -cp "$JAR" -d build/classes $(find android/src build/gen -name '*.java')
mkdir -p build/dex
java -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --min-api 24 --lib "$JAR" --output build/dex $(find build/classes -name '*.class')
python3 tools/package_apk.py build/app.apk build/dex/classes.dex build/unsigned.apk
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:donghai --key-pass pass:donghai --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out "dist/东海龙珠-联机-v0.1.apk" build/unsigned.apk
"$BT/apksigner" verify --print-certs "dist/东海龙珠-联机-v0.1.apk" | head -6
ls -lh "dist/东海龙珠-联机-v0.1.apk"
