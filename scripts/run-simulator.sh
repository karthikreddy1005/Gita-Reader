#!/usr/bin/env bash
#
# Boot the Android emulator, install the debug APK if needed, launch Metro, and
# open Gita Reader straight into the dev build.
#
#   ./scripts/run-simulator.sh            # boot emulator, install APK, start Metro & open app
#   ./scripts/run-simulator.sh --build    # rebuild debug APK first, then run
#   ./scripts/run-simulator.sh --no-install  # skip adb install (fastest JS-only restart)
#   AVD_NAME=Pixel_8 ./scripts/run-simulator.sh

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

AVD_NAME="${AVD_NAME:-MonsterTown_API_35}"
PORT="${METRO_PORT:-8081}"
APP_ID="app.gitareader.mobile"
APK_PATH="$ROOT/android/app/build/outputs/apk/debug/app-debug.apk"
SDK_DIR="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"

export PATH="$HOME/.local/node/bin:$SDK_DIR/platform-tools:$SDK_DIR/emulator:$PATH"

DO_BUILD=0
DO_INSTALL=1

while [[ $# -gt 0 ]]; do
  case "$1" in
    --build) DO_BUILD=1 ;;
    --no-install) DO_INSTALL=0 ;;
    -h | --help)
      awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "${BASH_SOURCE[0]}"
      exit 0
      ;;
    *)
      echo "error: unknown flag $1 (try --help)" >&2
      exit 1
      ;;
  esac
  shift
done

command -v node >/dev/null 2>&1 || { echo "error: node not found (expected in ~/.local/node/bin)" >&2; exit 1; }
command -v adb >/dev/null 2>&1 || { echo "error: adb not found under $SDK_DIR/platform-tools" >&2; exit 1; }

if (( DO_BUILD )) || [[ ! -f "$APK_PATH" ]]; then
  echo "==> Building Android debug APK..."
  BUILD_ARCHITECTURES="${BUILD_ARCHITECTURES:-arm64-v8a}" "$ROOT/scripts/build.sh" android
fi

attached_device() {
  adb devices 2>/dev/null | awk 'NR > 1 && $2 == "device" { print $1; exit }'
}

DEVICE="$(attached_device || true)"
if [[ -z "$DEVICE" ]]; then
  command -v emulator >/dev/null 2>&1 || { echo "error: emulator not found under $SDK_DIR/emulator" >&2; exit 1; }
  echo "==> Starting emulator ($AVD_NAME)..."
  nohup emulator -avd "$AVD_NAME" >/tmp/gitareader-emulator.log 2>&1 &
  adb wait-for-device
  echo "==> Waiting for Android boot to finish..."
  until [[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == "1" ]]; do
    sleep 1
  done
  DEVICE="$(attached_device)"
fi
echo "==> Using device: $DEVICE"

if (( DO_INSTALL )); then
  echo "==> Installing $APK_PATH..."
  adb -s "$DEVICE" install -r "$APK_PATH"
fi

echo "==> Forwarding Metro port $PORT..."
adb -s "$DEVICE" reverse "tcp:$PORT" "tcp:$PORT"

# Open the app straight into the Metro URL using numeric loopback (127.0.0.1)
# so Android OkHttp skips DNS lookup for "localhost" on emulators where DNS is
# not ready or IPv6 loopback fails.
(
  for _ in $(seq 1 40); do
    if curl -sf "http://127.0.0.1:${PORT}/status" >/dev/null 2>&1; then
      adb -s "$DEVICE" shell am start -a android.intent.action.VIEW \
        -d "exp+gita-reader://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A${PORT}" \
        "$APP_ID" >/dev/null 2>&1 || true
      exit 0
    fi
    sleep 1
  done
) &

echo "==> Starting Metro dev server on port $PORT (Ctrl+C to stop)..."
export REACT_NATIVE_PACKAGER_HOSTNAME=127.0.0.1
exec npx expo start --dev-client --port "$PORT"
