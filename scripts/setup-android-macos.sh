#!/usr/bin/env bash
set -euo pipefail

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "[setup-android] Este script foi feito para macOS." >&2
  exit 1
fi

if ! command -v brew >/dev/null 2>&1; then
  echo "[setup-android] Homebrew não encontrado. Instale em https://brew.sh" >&2
  exit 1
fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

COMPILE_SDK="$(sed -n "s/.*compileSdkVersion = \([0-9]\+\).*/\1/p" "$REPO_ROOT/android/variables.gradle" | head -n 1)"
COMPILE_SDK="${COMPILE_SDK:-35}"
BUILD_TOOLS_VERSION="${COMPILE_SDK}.0.0"

echo "[setup-android] Instalando Java 21 (openjdk@21) e Android command line tools..."
brew install openjdk@21 android-commandlinetools

HOMEBREW_PREFIX="$(brew --prefix)"
JAVA_HOME="$(/usr/libexec/java_home -v 21 2>/dev/null || true)"
if [[ -z "$JAVA_HOME" ]]; then
  JAVA_HOME="$HOMEBREW_PREFIX/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"
fi
if [[ ! -d "$JAVA_HOME" ]]; then
  echo "[setup-android] Não consegui resolver JAVA_HOME para Java 21." >&2
  exit 1
fi

ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-$HOMEBREW_PREFIX/share/android-commandlinetools}"
SDKMANAGER_BIN="$ANDROID_SDK_ROOT/cmdline-tools/latest/bin/sdkmanager"

if [[ ! -x "$SDKMANAGER_BIN" ]]; then
  echo "[setup-android] sdkmanager não encontrado em: $SDKMANAGER_BIN" >&2
  echo "[setup-android] Verifique a instalação de android-commandlinetools." >&2
  exit 1
fi

export JAVA_HOME
export ANDROID_SDK_ROOT
export PATH="$JAVA_HOME/bin:$PATH:$ANDROID_SDK_ROOT/cmdline-tools/latest/bin:$ANDROID_SDK_ROOT/platform-tools"

echo "[setup-android] Aceitando licenças Android SDK..."
set +o pipefail
yes | "$SDKMANAGER_BIN" --sdk_root="$ANDROID_SDK_ROOT" --licenses >/dev/null
set -o pipefail

echo "[setup-android] Instalando pacotes SDK necessários (android-$COMPILE_SDK, build-tools;$BUILD_TOOLS_VERSION)..."
"$SDKMANAGER_BIN" --sdk_root="$ANDROID_SDK_ROOT" \
  "platform-tools" \
  "platforms;android-$COMPILE_SDK" \
  "build-tools;$BUILD_TOOLS_VERSION"

ENV_FILE="$HOME/.android-sdk-env.sh"
cat > "$ENV_FILE" <<ENV
export JAVA_HOME="$JAVA_HOME"
export ANDROID_SDK_ROOT="$ANDROID_SDK_ROOT"
export PATH="\$JAVA_HOME/bin:\$PATH:$ANDROID_SDK_ROOT/cmdline-tools/latest/bin:$ANDROID_SDK_ROOT/platform-tools"
ENV

echo "[setup-android] Ambiente preparado."
echo "[setup-android] Arquivo de ambiente salvo em: $ENV_FILE"
echo "[setup-android] Os scripts mobile:android:* já carregam esse arquivo automaticamente."
echo "[setup-android] (Opcional) Para usar Java/SDK direto no shell atual, rode:"
echo "  source \"$ENV_FILE\""
echo "[setup-android] Depois gere o APK com:"
echo "  npm run mobile:sync:android"
echo "  npm run mobile:android:assemble:release"
