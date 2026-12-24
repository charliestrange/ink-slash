#!/usr/bin/env bash
set -euo pipefail

# INK SLASH — Zero-Dependency Offline Android APK Builder
# Uses official Android SDK tools (aapt2, javac, d8, zipalign, apksigner)
# directly so no Maven downloads or Gradle sync are required.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

ANDROID_SDK="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS_VER="35.0.0"
PLATFORM_VER="android-35"

BT="${ANDROID_SDK}/build-tools/${BUILD_TOOLS_VER}"
PLATFORM_JAR="${ANDROID_SDK}/platforms/${PLATFORM_VER}/android.jar"

if [[ ! -d "${BT}" ]]; then
  echo "ERROR: build-tools ${BUILD_TOOLS_VER} not found at ${BT}" >&2
  exit 1
fi
if [[ ! -f "${PLATFORM_JAR}" ]]; then
  echo "ERROR: ${PLATFORM_JAR} not found" >&2
  exit 1
fi

BUILD_DIR="${SCRIPT_DIR}/build"
GEN_DIR="${BUILD_DIR}/gen"
OBJ_DIR="${BUILD_DIR}/obj"
DEX_DIR="${BUILD_DIR}/dex"
ASSETS_DIR="${BUILD_DIR}/assets"
COMPILED_RES="${BUILD_DIR}/compiled_res.zip"
UNSIGNED_APK="${BUILD_DIR}/ink-slash-unsigned.apk"
ALIGNED_APK="${BUILD_DIR}/ink-slash-aligned.apk"
FINAL_APK="${BUILD_DIR}/ink-slash-v1.0.0.apk"
KEYSTORE="${BUILD_DIR}/debug.keystore"

echo "[1/7] Cleaning build workspace..."
rm -rf "${BUILD_DIR}"
mkdir -p "${GEN_DIR}" "${OBJ_DIR}" "${DEX_DIR}" "${ASSETS_DIR}"

echo "[2/7] Generating hanko seal launcher icons..."
python3 "${SCRIPT_DIR}/generate_icons.py"

echo "[3/7] Copying latest web game assets..."
cp "${ROOT_DIR}/index.html" "${ASSETS_DIR}/index.html"
cp "${ROOT_DIR}/styles.css" "${ASSETS_DIR}/styles.css"
cp -R "${ROOT_DIR}/js" "${ASSETS_DIR}/js"

echo "[4/7] Compiling & linking Android resources (aapt2)..."
"${BT}/aapt2" compile --dir "${SCRIPT_DIR}/res" -o "${COMPILED_RES}"
"${BT}/aapt2" link \
  -I "${PLATFORM_JAR}" \
  --manifest "${SCRIPT_DIR}/AndroidManifest.xml" \
  --java "${GEN_DIR}" \
  -A "${ASSETS_DIR}" \
  -o "${UNSIGNED_APK}" \
  "${COMPILED_RES}"

echo "[5/7] Compiling Java sources (javac) & converting to DEX (d8)..."
find "${GEN_DIR}" "${SCRIPT_DIR}/src" -name "*.java" > "${BUILD_DIR}/sources.list"
javac --release 11 -classpath "${PLATFORM_JAR}" -d "${OBJ_DIR}" @"${BUILD_DIR}/sources.list"
find "${OBJ_DIR}" -name "*.class" > "${BUILD_DIR}/classes.list"
"${BT}/d8" --lib "${PLATFORM_JAR}" --min-api 24 --output "${DEX_DIR}" @"${BUILD_DIR}/classes.list"

echo "[6/7] Injecting classes.dex & aligning APK (zipalign)..."
python3 - <<PY
import zipfile
with zipfile.ZipFile("${UNSIGNED_APK}", "a", compression=zipfile.ZIP_DEFLATED) as zf:
    zf.write("${DEX_DIR}/classes.dex", "classes.dex")
PY
"${BT}/zipalign" -f -p 4 "${UNSIGNED_APK}" "${ALIGNED_APK}"

echo "[7/7] Signing & verifying APK (apksigner)..."
if [[ ! -f "${KEYSTORE}" ]]; then
  keytool -genkeypair \
    -v \
    -keystore "${KEYSTORE}" \
    -storepass android \
    -alias androiddebugkey \
    -keypass android \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=INK SLASH,OU=Game,O=InkSlash,L=Tokyo,ST=Tokyo,C=JP" >/dev/null 2>&1
fi

"${BT}/apksigner" sign \
  --ks "${KEYSTORE}" \
  --ks-pass pass:android \
  --ks-key-alias androiddebugkey \
  --key-pass pass:android \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "${FINAL_APK}" \
  "${ALIGNED_APK}"

"${BT}/apksigner" verify --print-certs "${FINAL_APK}"
ls -lh "${FINAL_APK}"
echo "SUCCESS: Built ${FINAL_APK}"
