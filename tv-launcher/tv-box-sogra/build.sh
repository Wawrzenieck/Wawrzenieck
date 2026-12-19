#!/usr/bin/env bash
# Builds NatalHome.apk without Gradle: aapt2 -> javac -> d8 -> zipalign -> apksigner.
# Linux/macOS or Git Bash on Windows. Needs JDK 17, ANDROID_HOME (build-tools 34.0.0, platforms;android-34)
# and KEYSTORE=<freemytv.keystore> (password freemytv): the same key as the app on the box, or it won't update.
set -euo pipefail
cd "$(dirname "$0")"
SDK=${ANDROID_HOME:?set ANDROID_HOME}; BT=$SDK/build-tools/34.0.0; AJ=$SDK/platforms/android-34/android.jar
KS=${KEYSTORE:?set KEYSTORE to freemytv.keystore}
JAVA="${JAVA_HOME:+$JAVA_HOME/bin/}java"; JAVAC="${JAVA_HOME:+$JAVA_HOME/bin/}javac"; JAR="${JAVA_HOME:+$JAVA_HOME/bin/}jar"
CPSEP=:; WIN=; case "$(uname -s 2>/dev/null)" in MINGW*|MSYS*|CYGWIN*) CPSEP=";"; WIN=1 ;; esac
rm -rf out && mkdir -p out/classes
"$BT/aapt2" compile --dir app/res -o out/res.zip
"$BT/aapt2" link -o out/base.apk -I "$AJ" --manifest app/AndroidManifest.xml -A app/assets out/res.zip \
  --min-sdk-version 21 --target-sdk-version 28 --java out/gen -0 ttf -0 woff2
# Windows aapt2 writes asset paths with "\": the box would find no page, fonts or icons. Rename them to "/".
[ -n "$WIN" ] && "$JAVA" tools/FixAssets.java out/base.apk
"$JAVAC" -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$AJ$CPSEP$BT/core-lambda-stubs.jar" -classpath "$AJ" \
  -encoding UTF-8 -d out/classes $(find app/src out/gen -name '*.java')
if [ -n "$WIN" ]; then "$JAVA" -Xmx1024M -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 21 --lib "$AJ" --output out $(find out/classes -name '*.class')
else "$BT/d8" --release --min-api 21 --lib "$AJ" --output out $(find out/classes -name '*.class'); fi
if command -v zip >/dev/null; then (cd out && zip -qj base.apk classes.dex)
else "$JAR" -u -M -f out/base.apk -C out classes.dex; fi   # Git Bash has no zip
"$BT/zipalign" -f -p 4 out/base.apk out/aligned.apk
if [ -n "$WIN" ]; then SIGN=("$JAVA" -jar "$BT/lib/apksigner.jar"); else SIGN=("$BT/apksigner"); fi
"${SIGN[@]}" sign --ks "$KS" --ks-pass pass:freemytv --key-pass pass:freemytv --out NatalHome.apk out/aligned.apk
echo "Built NatalHome.apk ($(du -h NatalHome.apk | cut -f1)). Install: adb install -r NatalHome.apk"
