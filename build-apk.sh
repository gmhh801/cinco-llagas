#!/usr/bin/env bash
set -euo pipefail

# Compila y firma la APK de lanzamiento (release con R8) de Cinco Llagas 3D
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk}"
SDK_DIR="${ANDROID_HOME:-$HOME/Android/Sdk}"
[ -d "$SDK_DIR" ] || SDK_DIR="/home/geovanih/Android/Sdk"
export ANDROID_HOME="$SDK_DIR"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/build-tools/35.0.0:$PATH"

VERSION=$(grep -oE 'versionName\s+"[^"]+"' "$ROOT_DIR/android/app/build.gradle" | head -n 1 | cut -d'"' -f2)

cd "$ROOT_DIR"
npm run build
npx cap sync android
cd "$ROOT_DIR/android"
./gradlew assembleRelease --no-daemon

mkdir -p "$ROOT_DIR/dist"
OUT_APK="$ROOT_DIR/dist/Cinco-Llagas-3D-v${VERSION}.apk"
cp "$ROOT_DIR/android/app/build/outputs/apk/release/app-release.apk" "$OUT_APK"

apksigner verify --verbose "$OUT_APK" | head -n 6
ls -lh "$OUT_APK"
echo "APK release firmada lista en: $OUT_APK"
