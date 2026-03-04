# Plano — Empacotamento Mobile (Capacitor + APK Android, iOS via PWA)

> Plano de execução para entrega no evento com foco em Android (APK assinado por link/QR) e iOS via PWA instalável no Safari.

## Objetivo

Entregar o app para uso presencial em celulares, com o menor risco operacional:

- **Android**: app empacotado com Capacitor e distribuído como APK assinado.
- **iOS**: uso como PWA instalável (Add to Home Screen), mantendo offline-first.
- **Sem impacto no fluxo web normal**: configuração de servidor fica oculta em condições saudáveis.

## Contexto atual

- Client já é PWA com `vite-plugin-pwa`.
- App já tem base offline-first (SQLite local + sync push/pull).
- Chamadas de API hoje usam `'/api'` relativo, o que precisa ser ajustado para wrapper nativo.
- Não há estrutura Capacitor no repositório.

## Decisões fechadas

1. Trabalho em branch/worktree separada.
2. Documentação vem antes de qualquer alteração de código.
3. Estratégia de endpoint: **híbrida**.
   - Default: backend público HTTPS.
   - Fallback: troca manual para servidor LAN do evento.
4. Configuração de servidor:
   - **Oculta por padrão**.
   - Exibir link discreto **"Trocar servidor"** apenas em falha de bootstrap inicial.
   - Não exibir essa UI em falhas de sync após o app já estar aberto.
5. Entrega imediata: Android APK.
6. iOS sem app nativo neste ciclo; distribuição via PWA.

## Escopo da implementação

### Dentro do escopo

- Módulo centralizado para resolver URL da API (default + override persistido).
- Migração dos hooks de rede para usar a nova resolução de endpoint.
- UI mínima e discreta para fallback de servidor no fluxo de erro de bootstrap.
- Integração Capacitor Android.
- Configuração Android para aceitar HTTPS público e LAN (quando necessário).
- Scripts de build mobile na raiz.
- Guia de assinatura e geração de APK release.

### Fora do escopo

- Publicação em Play Store/App Store.
- Entrega de app iOS nativo (`.ipa`/TestFlight).
- Refatoração de arquitetura de sync.

## Fase 1 — Endpoint híbrido no client

Criar `client/src/config/api.js` com:

- `getApiBaseUrl()`
- `setApiBaseUrl(url)`
- `resetApiBaseUrl()`
- `buildApiUrl(path)`

Regras:

- env default: `VITE_API_BASE_URL`.
- override em runtime: `localStorage` com chave `lablab-api-base-url`.
- `buildApiUrl('/api/...')` deve ser usado em toda chamada HTTP do client.

Arquivos a migrar inicialmente:

- `client/src/hooks/useAuth.jsx`
- `client/src/hooks/useSync.js`
- `client/src/hooks/useSeedLoader.js`

## Fase 2 — UI discreta de fallback de servidor

Adicionar um painel mínimo de configuração de servidor (URL base):

- Campo de URL.
- Validar esquema `http`/`https`.
- Salvar.
- Restaurar padrão.

Regras de visibilidade:

- Não aparece em uso normal.
- Aparece apenas quando o bootstrap inicial falhar por conexão/host.
- Acesso via link pequeno: **"Trocar servidor"** no estado de erro.
- Em falha de sync com app já carregado: manter oculto.

## Fase 3 — Capacitor Android

Adicionar dependências:

- `@capacitor/core`
- `@capacitor/cli`
- `@capacitor/android`

Inicializar Capacitor com:

- `appId`: `com.acampatopia.app`
- `appName`: `LabLab`
- `webDir`: `client/dist`

Adicionar scripts na raiz (nomes finais podem variar):

- `mobile:build:web`
- `mobile:sync:android`
- `mobile:open:android`
- `mobile:android:release`

## Fase 4 — Networking Android (híbrido)

Configurar Android para:

- manter HTTPS público como padrão seguro.
- permitir acesso LAN quando necessário (ex: `http://192.168.x.x:3000`).

Itens esperados:

- `android/app/src/main/AndroidManifest.xml`
- `android/app/src/main/res/xml/network_security_config.xml` (se aplicável)

## Fase 5 — Assinatura e release APK

Procedimento:

1. Gerar keystore release.
2. Configurar assinatura no Gradle usando propriedades locais/variáveis de ambiente.
3. Gerar APK release (`assembleRelease`).
4. Gerar checksum SHA256.

Regras de segurança:

- Não versionar keystore.
- Não versionar senhas.
- Commitar apenas exemplo/documentação (`.example`).

## Fase 6 — Validação

Checklist funcional:

1. Bootstrap inicial com endpoint público padrão.
2. Falha de bootstrap exibe "Trocar servidor".
3. Troca para endpoint LAN funciona e persiste após reinício.
4. Offline após bootstrap continua funcional.
5. Retorno online aplica push/pull normalmente.

Checklist de distribuição:

1. APK instala em múltiplos Android reais.
2. Link/QR de download validado.
3. Instruções de instalação fora da Play Store prontas.
4. Plano B: abrir PWA no navegador caso instalação falhe.

## iOS neste ciclo (sem app nativo)

Estratégia:

- manter PWA instalável via Safari (Add to Home Screen).
- manter comportamento offline-first já existente.

Limitações conhecidas:

- sem pacote nativo App Store/TestFlight.
- políticas de armazenamento do iOS podem limpar dados em cenários de baixa disponibilidade de espaço/uso prolongado.

## Arquivos principais afetados

- `docs/plano-mobile-capacitor.md` (este plano)
- `docs/etapas.md` (referência cruzada)
- `client/src/config/api.js` (novo)
- `client/src/hooks/useAuth.jsx`
- `client/src/hooks/useSync.js`
- `client/src/hooks/useSeedLoader.js`
- `package.json` (scripts mobile)
- `capacitor.config.*` (novo)
- `android/` (novo, gerado pelo Capacitor)

## Critério de pronto (DoD)

- Documentação atualizada e commitada.
- Config híbrida funcionando com fallback discreto no bootstrap.
- Projeto Capacitor Android gerado e sincronizado.
- APK release gerado com assinatura local.
- Checklist de validação executado e registrado.
