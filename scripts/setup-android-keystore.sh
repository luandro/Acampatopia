#!/usr/bin/env bash
set -euo pipefail

# shellcheck disable=SC1090
if [[ -f "$HOME/.android-sdk-env.sh" ]]; then
  source "$HOME/.android-sdk-env.sh"
fi

if ! command -v keytool >/dev/null 2>&1; then
  echo "[keystore] keytool não encontrado no PATH." >&2
  echo "[keystore] Rode antes: npm run mobile:setup:android:macos" >&2
  exit 1
fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

KEYSTORE_DIR="${ANDROID_KEYSTORE_DIR:-$REPO_ROOT/android/keystores}"
KEYSTORE_FILE="${ANDROID_KEYSTORE_FILE:-$KEYSTORE_DIR/lablab-release.jks}"
KEYSTORE_ALIAS="${ANDROID_KEY_ALIAS:-lablab}"
KEYSTORE_ALG="${ANDROID_KEY_ALG:-RSA}"
KEYSTORE_SIZE="${ANDROID_KEY_SIZE:-2048}"
KEYSTORE_VALIDITY_DAYS="${ANDROID_KEY_VALIDITY_DAYS:-3650}"
KEYSTORE_TYPE="${ANDROID_KEYSTORE_TYPE:-JKS}"
KEYSTORE_DNAME="${ANDROID_KEY_DNAME:-CN=LabLab, OU=Acampatopia, O=Acampatopia, L=Camp, ST=SP, C=BR}"
KEYSTORE_PROPS_FILE="${ANDROID_KEYSTORE_PROPS_FILE:-$REPO_ROOT/android/keystore.properties}"
FORCE="${ANDROID_KEYSTORE_FORCE:-0}"

is_ascii_printable() {
  LC_ALL=C grep -q '^[ -~]\{1,\}$' <<<"$1"
}

mkdir -p "$KEYSTORE_DIR"

if [[ -f "$KEYSTORE_FILE" && "$FORCE" != "1" ]]; then
  echo "[keystore] Já existe: $KEYSTORE_FILE" >&2
  echo "[keystore] Use ANDROID_KEYSTORE_FORCE=1 para sobrescrever." >&2
  exit 1
fi

STORE_PASS="${ANDROID_KEYSTORE_PASS:-}"
KEY_PASS="${ANDROID_KEY_PASS:-}"

if [[ -z "$STORE_PASS" ]]; then
  read -r -s -p "[keystore] Senha do keystore: " STORE_PASS
  echo
fi

if [[ -z "$STORE_PASS" ]]; then
  echo "[keystore] Senha do keystore não pode ser vazia." >&2
  exit 1
fi

if ! is_ascii_printable "$STORE_PASS"; then
  echo "[keystore] Senha do keystore deve usar apenas caracteres ASCII (sem acento/emoji)." >&2
  exit 1
fi

if [[ -z "$KEY_PASS" ]]; then
  read -r -s -p "[keystore] Senha da chave (ENTER para usar a mesma): " KEY_PASS_INPUT
  echo
  KEY_PASS="${KEY_PASS_INPUT:-$STORE_PASS}"
fi

if [[ -z "$KEY_PASS" ]]; then
  echo "[keystore] Senha da chave não pode ser vazia." >&2
  exit 1
fi

if ! is_ascii_printable "$KEY_PASS"; then
  echo "[keystore] Senha da chave deve usar apenas caracteres ASCII (sem acento/emoji)." >&2
  exit 1
fi

echo "[keystore] Gerando keystore em: $KEYSTORE_FILE"
keytool -genkeypair -v \
  -keystore "$KEYSTORE_FILE" \
  -storetype "$KEYSTORE_TYPE" \
  -alias "$KEYSTORE_ALIAS" \
  -keyalg "$KEYSTORE_ALG" \
  -keysize "$KEYSTORE_SIZE" \
  -validity "$KEYSTORE_VALIDITY_DAYS" \
  -storepass "$STORE_PASS" \
  -keypass "$KEY_PASS" \
  -dname "$KEYSTORE_DNAME"

if [[ -f "$KEYSTORE_PROPS_FILE" ]]; then
  BACKUP="$KEYSTORE_PROPS_FILE.bak.$(date +%Y%m%d%H%M%S)"
  cp "$KEYSTORE_PROPS_FILE" "$BACKUP"
  echo "[keystore] Backup de keystore.properties salvo em: $BACKUP"
fi

cat > "$KEYSTORE_PROPS_FILE" <<PROPS
storeFile=$KEYSTORE_FILE
storePassword=$STORE_PASS
keyAlias=$KEYSTORE_ALIAS
keyPassword=$KEY_PASS
PROPS

chmod 600 "$KEYSTORE_PROPS_FILE"

echo "[keystore] keystore.properties atualizado em: $KEYSTORE_PROPS_FILE"
echo "[keystore] Agora você já pode gerar o APK assinado:"
echo "  npm run mobile:sync:android"
echo "  npm run mobile:android:assemble:release"
