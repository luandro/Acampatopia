# Fixes review pós Etapa 7

## Contexto

Review de código após Gente + Chat + unread. 6 problemas identificados, 2 rodadas de revisão do plano incorporadas.

---

## Fix 1 — Endurecer permissões + impedir overwrite [P1]

### `server/src/sync/permissions.js`

**Create de items** — adicionar:
- `data.creator_id === tokenPersonId` (impede forjar remetente)
- `data.id === op.item_id` (consistência)

**Create de edges** — adicionar pra TODAS as edges (não só sent_to):
- `data.id === op.item_id`
- `data.creator_id === tokenPersonId`

**Validação sent_to** — adicional, específica:
- `source_id` deve ser message existente criada pelo author
- `target_id` deve ser person existente

### `server/src/sync/apply.js`

Trocar `INSERT OR REPLACE` por `INSERT OR IGNORE` no create de items — pra todos os tipos. Se o item já existe, o create é ignorado. Atualizações passam pelo path de update (que já tem LWW por timestamp).

chat_seen: client já faz corretamente (useChat verifica `existing` e usa opType `update` quando já existe). Server no path de update já compara timestamps (LWW). Nenhuma exceção necessária.

### `client/src/hooks/useSync.js` — feedback de rejects

No push, adicionar rejects ao syncLog com mensagem legível.

---

## Fix 2 — Busca Gente filtra nome + interesses [P2]

### `client/src/hooks/useGente.js`

Trocar filtro de texto por nome+interesses com normalização de acentos.

---

## Fix 3 — Chat bloqueia personId inválido [P2]

### `client/src/pages/Chat.jsx`

Se `!otherPerson`: renderizar "Pessoa não encontrada" com BackButton, sem composer.

### `client/src/hooks/useChat.js`

Guard adicional em `sendMessage`: early return se otherPerson não existe.

---

## Fix 4 — Unread reage a mutação local (offline-first) [P1]

### `client/src/contexts/SyncContext.jsx`

Expor `bumpSyncVersion` no contexto.

### Hooks que mutam (useChat, useAgenda)

Chamar `bumpSyncVersion()` junto com `schedulePush()` após mutações. Explícito, sem acoplamento.

---

## Fix 5 — Nav usa hook leve pra dot de unread [P3]

### `client/src/hooks/useHasUnread.js` (novo)

Query SQL única que retorna boolean. Incluir `i.deleted_at IS NULL`.

### `client/src/components/layout/Nav.jsx`

Trocar `useConversas` por `useHasUnread`.

---

## Fix 6 — Back button semântico no Chat [P3]

### `client/src/pages/Chat.jsx`

`<div>` → `<button type="button" aria-label="Voltar">`. Reset de estilos no CSS.

---

## Ordem de implementação

1. Fix 4 — bumpSyncVersion exposto + hooks chamam explicitamente
2. Fix 5 — useHasUnread + Nav simplificado
3. Fix 1 — permissões server + feedback rejects
4. Fix 2 — busca nome+interesse
5. Fix 3 — chat guard + sendMessage guard
6. Fix 6 — back button semântico

## Verificação

1. `npm run build -w client` — build limpo
2. Fix 4+5: abrir conversa com unread offline → badge some imediatamente
3. Fix 1: push create com creator_id falso → rejeitado
4. Fix 2: digitar "agro" → acha pessoas com interesse "agroecologia"
5. Fix 3: `/chat/id-inexistente` → "Pessoa não encontrada"
6. Fix 6: tab pelo teclado → botão voltar recebe foco
