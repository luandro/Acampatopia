# Plano de Migracao i18n (zero regressao PT-BR)

Data: 2026-03-05
Status: atualizado em 2026-03-06 com implementacao ativa (P0, P1 e P2 concluidos; P3-P6 pendentes, 414 ocorrencias mapeadas em `docs/i18n-remaining-inventory.csv`).
Base do estudo:
- `docs/i18n-hardcoded-audit.md`
- `docs/i18n-hardcoded-inventory.csv`
- `docs/i18n-migration-matrix.csv`

## 1) Objetivo
Migrar todo texto hardcoded para dict de i18n, mantendo o comportamento atual em portugues exatamente igual.

## 2) Regras obrigatorias
- Nao mudar nenhuma copy atual em PT-BR (texto, pontuacao, maiuscula/minuscula, acento).
- Trocar apenas a origem do texto: hardcoded -> `t('chave')`.
- PT-BR vira baseline canonica.
- Se existir divergencia entre tela e dict PT-BR, a tela atual vence e o dict e corrigido.

## 3) Arquitetura alvo
### Frontend
- Biblioteca: `i18next` + `react-i18next`.
- Fonte de locale (ordem):
1. escolha salva no app
2. locale do sistema (`navigator.language`)
3. fallback `pt-BR`
- Estrutura sugerida:
- `client/src/i18n/index.js`
- `client/src/i18n/locales/pt-BR/*.json`
- `client/src/i18n/locales/en-US/*.json`
- `client/src/i18n/formatters.js` (data/hora/numero/relative)

### Backend
- Resposta de erro padrao:
- manter `error` atual (compatibilidade)
- adicionar `error_code` estavel
Exemplo: `{ error_code: 'AUTH_TOKEN_REQUIRED', error: 'Token necessario.' }`

## 4) Convencao de chaves
- Formato: `<namespace>.<grupo>.<item>`
- Exemplos:
- `common.actions.save`
- `onboarding.instructions.login_words`
- `rodas.detail.empty.no_links`
- `sync.panel.empty`
- `errors.auth.name_required`

## 5) Namespaces (escopo completo)
- `common` (acoes comuns, labels genericas, fallbacks)
- `nav`
- `onboarding`
- `auth`
- `sync`
- `agenda`
- `atividade`
- `rodas.list`
- `rodas.form`
- `rodas.detail`
- `rodas.sections`
- `registros`
- `caderno`
- `thread`
- `topico`
- `composer`
- `filters`
- `people`
- `profile`
- `chat`
- `mapa`
- `reference`
- `calendar` (shared/day labels/post types)
- `errors.api`
- `meta.web`
- `meta.native` (se houver localizacao nativa)

## 6) Ordem de implementacao (por fase)
Sequencia definida para reduzir risco funcional e de merge.

### P0 - Fundacao (infra)
Sem migrar telas ainda.
- Instalar e configurar i18n.
- Conectar provider no bootstrap do app.
- Criar dicts iniciais `pt-BR` e `en-US` por namespace.
- Criar helper unico de formatacao (`formatDate`, `formatTime`, `formatNumber`, `formatRelative`).
- Criar helper de locale compare (`compareText(a,b,locale)`).

Criterio de saida:
- App inicia com `pt-BR` por padrao.
- Troca de idioma funciona sem quebrar navegacao.

### P1 - Base critica (80 ocorrencias, 12 arquivos)
Fonte: `docs/i18n-migration-matrix.csv`.
Arquivos:
- `client/src/components/layout/BackButton.jsx`
- `client/src/components/layout/Nav.jsx`
- `client/src/pages/Onboard.jsx`
- `client/src/hooks/useAuth.jsx`
- `client/src/config/api.js`
- `client/src/components/ui/SyncIndicator.jsx`
- `client/src/components/ui/BootstrapLoader.jsx`
- `client/src/hooks/useSync.js`
- `client/src/contexts/SyncContext.jsx`
- `shared/types.js`
- `client/index.html`
- `client/vite.config.js`

Criterio de saida:
- Onboarding, nav e sync sem diff visual em PT-BR.
- `lang` da pagina sincronizado com locale atual.

### P2 - Agenda e atividades (73 ocorrencias, 10 arquivos)
Arquivos:
- `client/src/pages/Agenda.jsx`
- `client/src/pages/Atividade.jsx`
- `client/src/pages/NovaAtividade.jsx`
- `client/src/pages/EditarAtividade.jsx`
- `client/src/hooks/useAgenda.js`
- `client/src/components/agenda/FilterRow.jsx`
- `client/src/components/agenda/InterestToggle.jsx`
- `client/src/components/agenda/NowBanner.jsx`
- `client/src/components/agenda/ProximasBanner.jsx`
- `client/src/components/agenda/ActivityCard.jsx`

Criterio de saida:
- Fluxo agenda->atividade->editar intacto.
- Datas/horas/numeros saem via helper de locale (sem hardcode `pt-BR`).

### P3 - Rodas (172 ocorrencias, 7 arquivos)
Arquivos:
- `client/src/pages/Rodas.jsx`
- `client/src/pages/NovaRoda.jsx`
- `client/src/pages/EditarRoda.jsx`
- `client/src/pages/RodaDetalhe.jsx`
- `client/src/components/rodas/SectionEditor.jsx`
- `client/src/hooks/useRodaBase.js`
- `client/src/hooks/useRodas.js`

Criterio de saida:
- Toda experiencia de rodas sem literals na UI.
- Mensagens de erro locais migradas para dict.

### P4 - Registros/topicos/caderno (71 ocorrencias, 10 arquivos)
Arquivos:
- `client/src/pages/Registros.jsx`
- `client/src/pages/Caderno.jsx`
- `client/src/pages/Thread.jsx`
- `client/src/pages/Topico.jsx`
- `client/src/components/registros/CadernoFilterBar.jsx`
- `client/src/components/registros/Composer.jsx`
- `client/src/components/registros/PostCard.jsx`
- `client/src/components/registros/ReferenceChip.jsx`
- `client/src/hooks/useRegistros.js`
- `client/src/hooks/useThread.js`

Criterio de saida:
- Fallbacks (`Sem nome`, `Sem titulo`, etc.) centralizados em `common`.
- Tempo relativo e cabecalho de dia sem arrays hardcoded.

### P5 - Gente/chat/perfil/reference (58 ocorrencias, 7 arquivos)
Arquivos:
- `client/src/pages/Gente.jsx`
- `client/src/pages/Pessoa.jsx`
- `client/src/pages/Chat.jsx`
- `client/src/pages/Profile.jsx`
- `client/src/hooks/useReferencePicker.js`
- `client/src/hooks/usePessoa.js`
- `client/src/components/gente/ConversationRow.jsx`

Criterio de saida:
- Pessoas/conversas/perfil 100% por dict.
- Prefixos de contexto (`Postado em ...`) localizaveis.

### P6 - Backend/mapa/showcase/tests/fechamento (113 ocorrencias, 11 arquivos)
Arquivos:
- `server/src/routes/auth.js`
- `server/src/routes/sync.js`
- `server/src/routes/items.js`
- `client/src/pages/Mapa.jsx`
- `client/src/pages/FilterShowcase.jsx`
- `client/src/pages/DayPickerShowcase.jsx`
- `tests/e2e/smoke.spec.js`
- `android/app/src/main/res/values/strings.xml`
- `client/src/db/init.js`
- `client/src/hooks/useDb.jsx`
- `client/src/components/ui/Tag.jsx`

Criterio de saida:
- Backend com `error_code` + `error`.
- E2E sem dependencia forte de texto (preferir `data-testid`).
- Mapa/showcase migrados (ou explicitamente excluidos por escopo produto).

## 7) Mapeamento backend (error_code)
Mapeamento minimo inicial:
- `AUTH_TOKEN_REQUIRED` -> `Token necessario.`
- `AUTH_PERSON_NOT_FOUND` -> `Pessoa nao encontrada.`
- `AUTH_COMBINATION_NOT_FOUND` -> `Combinacao nao encontrada.`
- `AUTH_NAME_MISMATCH` -> `Nome nao confere com o cadastro.`
- `AUTH_PASSPHRASE_LINK_FAILED` -> `Erro ao vincular passphrase.`
- `AUTH_INVALID_FORMAT` -> `Formato invalido. Nome e palavras devem ser texto.`
- `AUTH_NAME_REQUIRED` -> `Nome e obrigatorio.`
- `AUTH_WORDS_REQUIRED` -> `Duas palavras sao necessarias.`
- `AUTH_INVALID_NAME` -> `Nome invalido.`
- `AUTH_INVALID_AVATAR` -> `avatar_emoji invalido.`

Regra de rollout:
- Fase 1 backend: enviar `error_code` junto com `error` atual.
- Fase 2 client: traduzir por `error_code`, com fallback para `error`.
- Fase 3 opcional: remover dependencia da string `error` no client.

## 8) Hardcodes de locale obrigatorios
Itens que nao sao dict, mas precisam migrar para locale dinamico:
- `toLocaleTimeString('pt-BR', ...)` em chat/sync.
- `toLocaleString('pt-BR')` em bootstrap loader.
- `localeCompare(..., 'pt')` em hooks de ordenacao.
- `shared/types.js` com dias/meses fixos.
- `useRegistros.formatDayHeader` e `formatTimeAgo` fixos.

## 9) Qualidade e garantia de PT-BR
### Gates por PR
- Gate 1: sem alteracao de texto em PT-BR (comparacao de snapshot/string catalog).
- Gate 2: smoke E2E verde.
- Gate 3: diff visual das telas principais sem mudanca em PT-BR.

### Script recomendado
- `scripts/i18n/check-pt-parity.js`
Valida:
- toda chave usada existe em `pt-BR`
- valor `pt-BR` nao esta vazio
- para itens catalogados no inventario, valor bate com baseline

## 10) Estrategia de PRs
- 1 PR por fase (P1..P6).
- Cada PR inclui:
- migracao de arquivos da fase
- atualizacao dos jsons de locale
- ajuste de testes relacionados
- checklist de regressao PT-BR preenchido

## 11) Checklist operacional (fonte unica)
- Inventario detalhado: `docs/i18n-hardcoded-inventory.csv`
- Plano por fase: `docs/i18n-migration-matrix.csv`
- Auditoria detalhada com linhas: `docs/i18n-hardcoded-audit.md`
- Pendencias apos P1 (csv): `docs/i18n-remaining-inventory.csv`
- Pendencias apos P1 (markdown por fase/arquivo/linha): `docs/i18n-remaining-audit.md`

## 12) Risco principal e mitigacao
Risco: mudanca acidental de copy em portugues durante extração para dict.
Mitigacao:
- baseline PT-BR congelado antes da fase P1
- gate automatico de paridade PT-BR em todo PR
- revisao manual de diffs de locale por arquivo de produto
