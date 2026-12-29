#!/usr/bin/env bash
set -euo pipefail

# Mide benchmarks reales de Cinco Llagas 3D en un teléfono Android conectado por ADB
SDK_DIR="${ANDROID_HOME:-$HOME/Android/Sdk}"
[ -d "$SDK_DIR/platform-tools" ] || SDK_DIR="/home/geovanih/Android/Sdk"
export PATH="$SDK_DIR/platform-tools:$PATH"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PKG="com.pasionistasreg.cincollagas"
ACT="$PKG/.MainActivity"

if ! adb devices | grep -qE $'\tdevice$'; then
  echo "No hay ningún dispositivo Android conectado por ADB."
  exit 1
fi

echo "=== DISPOSITIVO ==="
echo "Modelo  : $(adb shell getprop ro.product.manufacturer) $(adb shell getprop ro.product.model)"
echo "Android : $(adb shell getprop ro.build.version.release) (SDK $(adb shell getprop ro.build.version.sdk))"
echo "Versión : $(adb shell dumpsys package "$PKG" | grep -E 'versionCode|versionName' | tr '\n' ' ')"
if [ -f "$ROOT_DIR/dist/Cinco-Llagas-3D-debug.apk" ]; then
  echo "APK     : $(ls -lh "$ROOT_DIR/dist/Cinco-Llagas-3D-debug.apk" | awk '{print $5 " (" $9 ")"}')"
fi
echo ""

echo "=== 1. ARRANQUE EN FRÍO (3 corridas) ==="
adb shell dumpsys gfxinfo "$PKG" reset >/dev/null 2>&1 || true
for i in 1 2 3; do
  adb shell am force-stop "$PKG"
  sleep 1
  OUT=$(adb shell am start -W -S "$ACT" 2>/dev/null | grep -E 'TotalTime|WaitTime' | tr '\n' ' ')
  echo "  Corrida $i: $OUT"
  sleep 3
done

echo ""
echo "=== 2. MEMORIA RAM REAL (PSS) ==="
adb shell dumpsys meminfo "$PKG" | grep -E "TOTAL PSS:|Java Heap:|Native Heap:|Code:|Graphics:|GL mtrack:|EGL mtrack:" | head -n 12

echo ""
echo "=== 3. FLUIDEZ / FRAMES (gfxinfo) ==="
adb shell dumpsys gfxinfo "$PKG" | grep -E "Total frames rendered|Janky frames|50th percentile|90th percentile|95th percentile" || true
