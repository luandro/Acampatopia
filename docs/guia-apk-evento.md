# Guia rápido — APK Android para o evento

## Pré-requisitos

- macOS com Homebrew
- Dependências do projeto instaladas (`npm install`)

## Setup automatizado (recomendado)

Roda tudo de uma vez (Java 21 + Android command line tools + SDK packages):

```bash
npm run mobile:setup:android:macos
```

Depois do setup, os scripts `mobile:android:*` já fazem a ativação automática do ambiente e mostram `JAVA_HOME`/`ANDROID_SDK_ROOT` no log.

Se você quiser usar `java`, `sdkmanager` ou `gradlew` manualmente no shell atual, rode:

```bash
source ~/.android-sdk-env.sh
```

Esse setup instala:

- Java 21 (`openjdk@21`)
- Android SDK Command-line Tools
- `platform-tools`
- `platforms;android-35` (ou o compileSdk atual do projeto)
- `build-tools;35.0.0` (ou versão equivalente ao compileSdk)

## Configurar endpoint padrão

No client, defina a URL pública padrão (opcional, recomendado em produção):

```bash
# em client/.env.local
VITE_API_BASE_URL=https://seu-dominio-publico
```

Sem essa variável, o app usa o domínio atual como fallback.

## Assinatura (release)

Forma mais rápida (gera .jks no projeto e escreve `android/keystore.properties`):

```bash
npm run mobile:android:keystore:init
```

Padrão desse script:

- keystore em `android/keystores/lablab-release.jks`
- alias `lablab`
- validade de 10 anos
- backup automático de `android/keystore.properties` existente
- `storetype` padrão: `JKS`
- senha deve usar apenas caracteres ASCII (sem acentos/emoji)

Modo não interativo (CI/script):

```bash
ANDROID_KEYSTORE_PASS='senha-forte' \
ANDROID_KEY_PASS='senha-forte' \
npm run mobile:android:keystore:init
```

Se uma execução anterior falhar e o arquivo `.jks` já existir:

```bash
ANDROID_KEYSTORE_FORCE=1 npm run mobile:android:keystore:init
```

## Build

```bash
npm run mobile:sync:android
npm run mobile:android:assemble:release
npm run mobile:android:checksum
```

APKs possíveis:

- `android/app/build/outputs/apk/release/app-release.apk` (assinado, se keystore configurado)
- `android/app/build/outputs/apk/release/app-release-unsigned.apk` (sem keystore)

## Distribuição no evento

- Suba o APK assinado em um link curto estável.
- Gere um QR code para esse link.
- Tenha um plano B: uso via PWA no navegador.

## iOS neste ciclo

- Sem app nativo.
- Instalação via Safari -> Add to Home Screen.
- Fluxo offline-first mantido pelo PWA.
