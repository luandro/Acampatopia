#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="$HOME/.android-sdk-env.sh"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# shellcheck disable=SC1090
if [[ -f "$ENV_FILE" ]]; then
  source "$ENV_FILE"
  echo "[android-env] Carregado: $ENV_FILE"
else
  echo "[android-env] Arquivo não encontrado: $ENV_FILE"
fi

HOMEBREW_PREFIX=""
if command -v brew >/dev/null 2>&1; then
  HOMEBREW_PREFIX="$(brew --prefix)"
fi

if [[ -z "${JAVA_HOME:-}" && -n "$HOMEBREW_PREFIX" ]]; then
  BREW_JAVA_HOME="$HOMEBREW_PREFIX/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"
  if [[ -d "$BREW_JAVA_HOME" ]]; then
    export JAVA_HOME="$BREW_JAVA_HOME"
    echo "[android-env] JAVA_HOME detectado via Homebrew: $JAVA_HOME"
  fi
fi

if [[ -z "${ANDROID_SDK_ROOT:-}" && -n "$HOMEBREW_PREFIX" ]]; then
  BREW_ANDROID_SDK="$HOMEBREW_PREFIX/share/android-commandlinetools"
  if [[ -d "$BREW_ANDROID_SDK" ]]; then
    export ANDROID_SDK_ROOT="$BREW_ANDROID_SDK"
    echo "[android-env] ANDROID_SDK_ROOT detectado via Homebrew: $ANDROID_SDK_ROOT"
  fi
fi

if [[ -n "${JAVA_HOME:-}" ]]; then
  export PATH="$JAVA_HOME/bin:$PATH"
fi

if [[ -n "${ANDROID_SDK_ROOT:-}" ]]; then
  export PATH="$PATH:$ANDROID_SDK_ROOT/cmdline-tools/latest/bin:$ANDROID_SDK_ROOT/platform-tools"
fi

if ! command -v java >/dev/null 2>&1; then
  echo "[android-env] Java não encontrado no PATH." >&2
  echo "[android-env] Rode antes: npm run mobile:setup:android:macos" >&2
  exit 1
fi

if [[ -z "${ANDROID_SDK_ROOT:-}" ]]; then
  echo "[android-env] ANDROID_SDK_ROOT não está definido." >&2
  echo "[android-env] Rode antes: npm run mobile:setup:android:macos" >&2
  exit 1
fi

echo "[android-env] JAVA_HOME=${JAVA_HOME:-<nao-definido>}"
echo "[android-env] ANDROID_SDK_ROOT=$ANDROID_SDK_ROOT"
echo "[android-env] Executando Gradle: $*"

cd "$REPO_ROOT/android"
./gradlew "$@"
