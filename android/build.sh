#!/usr/bin/env bash
# dist/ -> dist-app/mind-man.apk, with nothing but the Android SDK and a JDK. VERSION (a whole number that only grows) orders updates.
# The key in this folder is for tests only: it lets a newer test build install over an older one.
set -euo pipefail
cd "$(dirname "$0")/.."
sdk=${ANDROID_HOME:?set ANDROID_HOME to an Android SDK}
tools=$(ls -d "$sdk"/build-tools/3[5-9]* | sort -V | tail -1)
lib=$(ls -d "$sdk"/platforms/android-3[5-9]* | sort -V | tail -1)/android.jar
version=${VERSION:-1}
out=dist-app; tmp=$out/tmp
[ -f dist/index.html ] || { echo "run npm run build first"; exit 1; }
rm -rf "$tmp"; mkdir -p "$tmp"/{assets,classes,dex}
cp -r dist/. "$tmp/assets/"; rm -rf "$tmp/assets/lab" "$tmp"/assets/*.apk
"$tools/aapt2" compile --dir android/res -o "$tmp/res.zip"
"$tools/aapt2" link -o "$tmp/base.apk" -I "$lib" --manifest android/AndroidManifest.xml -A "$tmp/assets" \
  --min-sdk-version 26 --target-sdk-version 35 --version-code "$version" --version-name "0.$version" "$tmp/res.zip"
javac -nowarn -Xlint:-options -source 11 -target 11 -classpath "$lib" -d "$tmp/classes" $(find android/src -name '*.java')
"$tools/d8" --release --min-api 26 --lib "$lib" --output "$tmp/dex" $(find "$tmp/classes" -name '*.class')
(cd "$tmp/dex" && zip -q ../base.apk classes.dex)
"$tools/zipalign" -f 4 "$tmp/base.apk" "$tmp/aligned.apk"
"$tools/apksigner" sign --ks android/test.keystore --ks-pass pass:mindman --key-pass pass:mindman --out "$out/mind-man.apk" "$tmp/aligned.apk"
# checked before anyone installs it
"$tools/apksigner" verify --min-sdk-version 26 "$out/mind-man.apk"
"$tools/aapt2" dump badging "$out/mind-man.apk" | grep -E "^package|^launchable|^targetSdk"
unzip -p "$out/mind-man.apk" assets/index.html | cmp - dist/index.html
rm -rf "$tmp"
ls -l "$out/mind-man.apk"
