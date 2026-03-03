# Etapa 5 — Sync + PWA (offline-first real)

> Plano detalhado de implementação. Vinculado à [Etapa 5 em etapas.md](./etapas.md#etapa-5--sync--pwa-offline-first).

## Contexto

O app hoje funciona com um workaround: `GET /api/bootstrap` despeja todo o banco no client na primeira abertura. Escritas são locais (direct SQL), não criam ops, e não sincronizam entre devices. O PWA está configurado mas sem caching real. Isso precisa virar offline-first de verdade antes de construir mais telas em cima.

**Objetivo**: toda escrita cria uma op, ops sincronizam entre devices via push/pull, o app funciona 100% offline após o primeiro carregamento, e parece polido (indicador de sync, retry, estados claros).

---

## Decisões de design

### Bootstrap vs pull(since=0)

**Decisão: manter bootstrap para o primeiro acesso.** Pull(since=0) retornaria milhares de ops individuais — ineficiente. O bootstrap é um dump compacto do estado atual, com filtro de privacidade. Depois do primeiro carregamento, pull incremental via ops. O endpoint bootstrap fica, mas filtrado.

### Contrato de `op.data`

O campo `data` é sempre o **snapshot completo da row**, não um diff:
- `create` em `items` → `data` = `{ id, type, creator_id, content, created_at, updated_at, deleted_at }` (row completa)
- `create` em `edges` → `data` = `{ id, source_id, target_id, relation, creator_id, position, created_at }` (row completa)
- `update` em `items` → `data` = row completa com campos atualizados (mesmo shape que create)
- `delete` em `items` → `data` = `{ deleted_at }` (só o campo relevante)
- `delete` em `edges` → `data` = `{}` (edge é hard-deleted, item_id identifica qual)

### Validação de `me`

O parâmetro `me` nos endpoints `/api/bootstrap` e `/api/sync/pull` é **derivado do header `X-Token`**, não confiado como query param. O server resolve `me = token` (token = person_id). O `me` query param é removido — redundante e vetor de spoofing.

### Ops rejeitadas no client

Ops rejeitadas pelo server são marcadas como `synced = -1` no banco local. **Não são retentadas** (seriam rejeitadas de novo). O `reason` é salvo como envelope JSON no campo `data` da op local: `{ original_data: {...}, reject_reason: "..." }`. Não precisa de migration — ops com `synced=-1` nunca são reaplicadas, então mudar o formato do `data` é seguro. Para v1, logadas no console. Se precisar de query futura: `json_extract(data, '$.reject_reason')`.

### Aplicação idempotente no pull (sem skip por device_id)

Ao receber ops no pull, o client **aplica todas idempotentemente** usando `INSERT OR REPLACE` (items) e `INSERT OR IGNORE` (edges). Não pula por `device_id` — isso quebraria em múltiplas abas do mesmo browser. Se a op já foi aplicada localmente, o REPLACE sobrescreve com os mesmos dados. Seguro e simples.

### Cursor do pull (`latest_seq`)

O `latest_seq` retornado pelo pull é sempre o **maior `seq` da query base** (`SELECT * FROM ops WHERE seq > ?`), **antes** do filtro de privacidade. Mesmo que todas as ops sejam filtradas e o array retornado fique vazio, o cursor avança. Sem isso, o client ficaria em loop pedindo as mesmas ops invisíveis pra sempre.

### Estado `pending` no indicador

`pending` **não é um estado do FSM** `syncState`. É um boolean derivado:
```js
const hasPendingOps = queryOne('SELECT COUNT(*) AS n FROM ops WHERE synced = 0')?.n > 0;
```
O indicador checa `hasPendingOps` independente de `syncState`. Ambos combinam para decidir o visual.

---

## Fase 1 — Write path: `mutate()` + device identity

**Problema**: `execute()` em `helpers.js` faz SQL cru sem contexto semântico. Não sabe qual tabela, qual item, qual tipo de operação. Além disso, `execute()` chama `saveDb()` internamente — se `mutate()` usasse `execute()` e depois `saveDb()`, teria persistência dupla e risco de inconsistência (mutação salva sem op).

### Criar `client/src/db/device.js`
```js
export function getDeviceId()  // gera UUID na 1ª vez, persiste no localStorage ('lablab-device-id')
```

### Criar `client/src/db/mutate.js`
```js
export function mutate({ opType, table, itemId, data, authorId })
```
**Atomicidade**: `mutate()` **não** usa `execute()`. Faz as duas operações (mutação + insert op) dentro de uma **transação SQLite explícita** (`BEGIN`/`COMMIT`), e chama `saveDb()` **uma vez** no final. Se qualquer step falhar, `ROLLBACK` desfaz tudo — nunca persiste mutação sem op ou vice-versa.

Fluxo interno:
1. Obter `db` via `getDb()`
2. `db.run('BEGIN')`
3. Preparar e executar a mutação (INSERT/UPDATE/DELETE conforme opType+table) via `prepare/bind/step/free`
4. Preparar e executar o INSERT na tabela `ops` com `synced=0` via `prepare/bind/step/free`
5. `db.run('COMMIT')`
6. Chamar `saveDb()` uma vez
7. Em caso de erro em qualquer step: `db.run('ROLLBACK')`, propagar o erro

Detalhes de aplicação por opType+table:
- `create` + `items` → `INSERT OR REPLACE INTO items (id, type, creator_id, content, created_at, updated_at, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
- `create` + `edges` → `INSERT OR IGNORE INTO edges (id, source_id, target_id, relation, creator_id, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
- `update` + `items` → `UPDATE items SET content=?, updated_at=? WHERE id=?`
- `delete` + `items` → `UPDATE items SET deleted_at=? WHERE id=?` (soft delete)
- `delete` + `edges` → `DELETE FROM edges WHERE id=?`

Insert da op:
```sql
INSERT INTO ops (id, seq, type, table_name, item_id, data, author_id, device_id, timestamp, synced)
VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, 0)
```

### Migrar call sites para `mutate()`

4 chamadas `execute()` em `client/src/hooks/useAgenda.js` (2 no `toggleInterest` de `useAgenda`, 2 no `toggleInterest` de `useAtividade`). Substituir por `mutate()`.

**Profile update** (`useAuth.jsx`): manter `PUT /api/auth/profile` para o setup inicial (isNew). Para edições futuras do perfil, usar `mutate()`. O server cria a op correspondente (ver Fase 2).

---

## Fase 2 — Server: migration + endpoints de sync

### Criar `server/src/db/migrations/002_sync_meta.sql`
```sql
CREATE TABLE IF NOT EXISTS sync_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
INSERT OR IGNORE INTO sync_meta (key, value) VALUES ('next_seq', '1');
```

### Criar `server/src/sync/apply.js`

Helpers:

**`getNextSeq(db)`** — dentro de transação, lê `sync_meta.next_seq`, incrementa, retorna o valor lido.

**`applyOp(op, db)`** — fluxo completo para uma op recebida via push:
1. Checar duplicata: `SELECT seq FROM ops WHERE id = ?`
   - Se existe → retornar `{ duplicate: true, seq: existingSeq }` (não consumir novo seq, não reaplicar)
2. Atribuir `seq` via `getNextSeq(db)`
3. Inserir op na tabela `ops` com o seq atribuído
4. Aplicar no items/edges:
   - `create` items/edges: INSERT OR REPLACE / INSERT OR IGNORE
   - `update` items: **LWW** — comparar `op.timestamp` com `MAX(updated_at, COALESCE(deleted_at, ''))` do item atual. Só aplicar se op é mais recente.
   - `delete` items: **LWW** — comparar `op.timestamp` com `updated_at` atual. Se mais recente: `UPDATE items SET deleted_at=?, updated_at=? WHERE id=?` (ambos com o mesmo timestamp). Atualizar `updated_at` no delete garante que um update antigo não "revive" o item.
   - `delete` edges: DELETE

**`createServerOp(db, { type, table, itemId, data, authorId })`** — cria op com `device_id='server'`, atribui seq. Usado pelo auth.js.

### Criar `server/src/sync/permissions.js`

```js
export function validatePermission(op, tokenPersonId, db)
// Retorna { ok: true } ou { ok: false, reason: '...' }
```

Validação mínima (v1):
- `op.author_id` deve ser igual a `tokenPersonId`
- Edges `interested_in`/`member_of` (quando autoentrada em roda `open`): `data.source_id` deve ser `op.author_id`
- Items update/delete: checar que `creator_id` atual do item é `op.author_id`
- Rodas e chat: sem validação complexa (features não existem ainda)

### Criar `server/src/routes/sync.js`

**`POST /api/sync/push`**
- Extrair `personId` do header `X-Token` (validar que person existe)
- Body: `{ ops: [...] }`
- Tudo numa transação `db.transaction()`:
  - Para cada op: `validatePermission()` → se falha, adicionar a `rejected`
  - Se passa: `applyOp()` → se duplicata, retornar seq existente em `accepted`
  - Se nova: aplicar normalmente, adicionar a `accepted` com seq
- Retorna `{ accepted: [{ op_id, seq }], rejected: [{ op_id, reason }] }`

**`GET /api/sync/pull?since=:last_seq`**
- Extrair `personId` do header `X-Token` (`me` derivado do token, sem query param)
- Query: `SELECT * FROM ops WHERE seq > ? ORDER BY seq ASC`, bind `since`
- Capturar `latest_seq = MAX(seq)` da query base **antes** de filtrar (ver decisão "Cursor do pull")
- Filtrar em JS antes de retornar:
  - Excluir ops onde `table_name='items'` e item tem `type='post'` com `is_private=true` e `author_id != personId`
  - Excluir ops onde `table_name='items'` e item tem `type='person'` e `author_id != personId`: **strip `contacts`** do campo `data` (sanitizar, não excluir — a pessoa precisa existir no client)
  - (v1: pular filtro de messages e rodas restritas — features não existem)
- Retorna `{ ops: [...], latest_seq }` onde `latest_seq` é o maior seq da query base (avança mesmo que ops filtradas resultem em array vazio)

### Modificar `server/src/routes/auth.js`
- Importar `createServerOp` de `../sync/apply.js`
- No `firstLoginTxn`: após criar person item, chamar `createServerOp()` com `type='create', table='items'`
- No `PUT /api/auth/profile`: após update, chamar `createServerOp()` com `type='update', table='items'`

### Modificar `server/src/routes/items.js`
Bootstrap atualizado:
- Extrair `personId` do header `X-Token` (obrigatório)
- Filtrar posts com `is_private=true` de outros autores
- Filtrar items com `type='message'`
- Strip `contacts` do content JSON de items `type='person'` que não sejam o próprio
- Retornar `{ items, edges, latest_seq }` onde `latest_seq = SELECT COALESCE(MAX(seq), 0) FROM ops`

### Registrar rota em `server/src/index.js`
```js
import syncRoutes from './routes/sync.js';
await app.register(syncRoutes);
```

---

## Fase 3 — Client: `useSync` substitui bootstrap

### Criar `client/src/hooks/useSync.js`

Hook que substitui `useSeedLoader`. Gerencia:
- `initialLoading` — true durante primeiro carregamento
- `syncState` — `'idle'` | `'syncing'` | `'error'` | `'offline'`
- `hasPendingOps` — boolean derivado de `SELECT COUNT(*) FROM ops WHERE synced=0`
- `doSync()` — push + pull manual
- `retry()` — pra erro no carregamento inicial

**Fluxo do primeiro acesso** (last_seq === null no localStorage):
1. Buscar `GET /api/bootstrap` com header `X-Token`
2. Inserir items/edges no SQLite local (pattern prepare/bind/step/reset/free)
3. Guardar `latest_seq` no localStorage como `lablab-last-seq`
4. `initialLoading = false`
5. Disparar `doSync()` silencioso (push pendentes se houver, pull incremental)

**Fluxo de sync** (doSync):
1. Se `!navigator.onLine` → set `syncState='offline'`, return
2. `syncState = 'syncing'`
3. **Push**: query ops locais com `synced=0`, POST pra `/api/sync/push` com header `X-Token`
   - Para cada op em `accepted`: marcar `synced=1` no banco local
   - Para cada op em `rejected`: marcar `synced=-1` e logar reason
   - Erro de rede: set `syncState='offline'`, return
4. **Pull**: GET `/api/sync/pull?since=last_seq` com header `X-Token`
   - Aplicar **todas** ops recebidas idempotentemente (INSERT OR REPLACE / INSERT OR IGNORE)
   - Atualizar `last_seq` no localStorage
5. `saveDb()`, `syncState = 'idle'`, atualizar `hasPendingOps`

**Detecção de rede**: `navigator.onLine` + listeners `online`/`offline` pra atualizar `syncState`.

**Sync automático**: `doSync()` silencioso ao montar (após initial load). Erros nesse sync não bloqueiam a UI — apenas atualizam `syncState`.

### Criar `client/src/contexts/SyncContext.jsx`

Context que roda `useSync` e expõe `{ syncState, hasPendingOps, doSync, initialLoading, error, retry }`.

### Modificar `client/src/App.jsx`
- Remover import de `useSeedLoader`
- Envolver `AuthenticatedApp` com `SyncProvider`
- `AuthenticatedApp` consome `useSync()` do context para loading/error/retry
- Manter mesma UX de loading/error que já existe

---

## Fase 4 — UI: indicador de sync

### Criar `client/src/components/ui/SyncIndicator.jsx` + `.module.css`

Ícone pequeno posicionado no TopBar ou AppShell:
- `syncState='idle'` + `!hasPendingOps` → nuvem com check (discreto, cinza claro)
- `syncState='syncing'` → setas circulares girando (animação CSS breve)
- `syncState='idle'` + `hasPendingOps` → dot laranja (ops não sincronizadas)
- `syncState='offline'` → nuvem cortada (cinza)
- `syncState='error'` → nuvem com X (vermelho discreto)
- Tap: dispara `doSync()`

### Adicionar ícones SVG em `client/src/components/ui/Icon.jsx`
- `sync` — setas circulares
- `cloud-ok` — nuvem com check
- `cloud-off` — nuvem cortada

### Posicionar em `client/src/components/layout/AppShell.jsx`

---

## Fase 5 — PWA: caching offline real

### Modificar `client/vite.config.js`

Expandir config do VitePWA:
```js
VitePWA({
  registerType: 'autoUpdate',
  workbox: {
    globPatterns: ['**/*.{js,css,html,wasm,png,svg,ico}'],
    navigateFallback: '/index.html',
    navigateFallbackAllowlist: [/^(?!\/(api|uploads))/],
    runtimeCaching: [{
      urlPattern: /^\/uploads\//,
      handler: 'CacheFirst',
      options: { cacheName: 'uploads', expiration: { maxEntries: 200 } },
    }],
  },
  manifest: { /* manter existente, adicionar start_url: '/' */ },
})
```

Pontos-chave:
- `sql-wasm.wasm` precacheado (vive em `public/`, match pelo glob `*.wasm`)
- API calls **não** cacheadas pelo SW (offline funciona via SQLite local)
- `navigateFallback` pra SPA routing funcionar offline
- Uploads cacheados com CacheFirst (fotos, quando existirem)

### Verificar que `client/public/` tem os ícones PWA
- `icon-192.png` e `icon-512.png` (criar placeholders se não existem)

---

## Arquivos

### Criar (10)
| Arquivo | O quê |
|---|---|
| `client/src/db/device.js` | getDeviceId() |
| `client/src/db/mutate.js` | mutate() — escrita atômica + op creation |
| `client/src/hooks/useSync.js` | Engine de sync (substitui useSeedLoader) |
| `client/src/contexts/SyncContext.jsx` | Context pra sync state global |
| `client/src/components/ui/SyncIndicator.jsx` | Indicador visual |
| `client/src/components/ui/SyncIndicator.module.css` | Estilos do indicador |
| `server/src/db/migrations/002_sync_meta.sql` | Tabela sync_meta |
| `server/src/routes/sync.js` | Endpoints push/pull |
| `server/src/sync/apply.js` | applyOp, createServerOp, getNextSeq |
| `server/src/sync/permissions.js` | Validação de permissões |

### Modificar (8)
| Arquivo | Mudança |
|---|---|
| `client/src/hooks/useAgenda.js` | `execute()` → `mutate()` nos 4 call sites |
| `client/src/App.jsx` | SyncProvider substitui useSeedLoader |
| `client/src/components/ui/Icon.jsx` | Ícones sync/cloud |
| `client/src/components/layout/AppShell.jsx` | SyncIndicator |
| `client/vite.config.js` | Workbox config expandida |
| `server/src/routes/auth.js` | createServerOp em login + profile update |
| `server/src/routes/items.js` | Bootstrap com filtro de privacidade + latest_seq |
| `server/src/index.js` | Registrar rota sync.js |

### Deprecar (1)
| Arquivo | |
|---|---|
| `client/src/hooks/useSeedLoader.js` | Substituído por useSync.js |

---

## Ordem de execução

1. **device.js + mutate.js** — sem dependências, sem mudança de comportamento
2. **Migrar useAgenda.js** — testar que toggle interesse continua funcionando + ops aparecem no banco local
3. **Migration 002 + apply.js + permissions.js** — infra server-side
4. **sync.js + registrar rota** — endpoints push/pull funcionais
5. **auth.js** — criar ops server-side em login e profile update
6. **items.js** — bootstrap com filtro de privacidade + latest_seq
7. **useSync.js + SyncContext.jsx** — substituir useSeedLoader, wiring no App.jsx
8. **SyncIndicator + Icon.jsx + AppShell** — UI
9. **vite.config.js** — PWA caching
10. **Teste end-to-end**

---

## Verificação

- `npm run build -w client` — build limpo
- `node scripts/seed-activities.js --force` — seed funciona
- Abrir app → bootstrap carrega com filtro → `latest_seq` salva no localStorage
- Toggle interesse → op aparece em `SELECT * FROM ops WHERE synced=0` no SQLite local
- Clicar sync → push envia ops → pull recebe de volta → ops marcadas synced=1
- Push com op duplicada (simular retry) → server retorna seq existente, não duplica
- Push com op inválida (source_id != author) → server rejeita, client marca synced=-1
- Abrir 2 abas com users diferentes → toggle interesse no tab A → sync no tab B → mudança aparece
- Abrir 2 abas do **mesmo** user → toggle no tab A → pull no tab B → aplicação idempotente funciona
- Matar server → app continua funcionando (leitura + escrita local)
- Religar server → sync recupera ops pendentes
- `GET /api/bootstrap` não retorna contacts de outras pessoas nem posts privados
- `GET /api/sync/pull` não retorna contacts de outras pessoas nem posts privados
- Pull quando só existem ops privadas de outros → `ops: []` mas `latest_seq` avança (cursor não fica preso)
- Instalar PWA → fechar → reabrir sem rede → app carrega do cache
- Indicador mostra estados corretos (idle/syncing/offline/pending)

---

## Edge cases

- **Bootstrap race**: initial load deve completar antes de renderizar UI interativa (já é assim com loading state)
- **Retry de push**: ops com ID duplicado são detectadas antes de consumir seq — retornam seq existente
- **Clock skew**: aceitável — quase tudo é single-author (CLAUDE.md confirma)
- **localStorage cheio**: ops sincronizadas podem ser purgadas (`DELETE FROM ops WHERE synced=1`)
- **Profile dual path**: setup inicial (isNew) via API direta, edições futuras via mutate+sync
- **Múltiplas abas**: aplicação idempotente (INSERT OR REPLACE) em vez de skip por device_id
- **Ops rejeitadas**: marcadas synced=-1, reason salvo como envelope JSON em `data`, logadas no console
- **Pull com ops invisíveis**: `latest_seq` avança baseado na query base, não no resultado filtrado — cursor nunca fica preso
- **Delete seguido de update antigo**: LWW compara contra `MAX(updated_at, deleted_at)` e delete atualiza `updated_at` — update antigo não revive item deletado
- **Falha parcial em mutate()**: transação SQLite (`BEGIN`/`COMMIT`/`ROLLBACK`) garante que mutação + op são atômicas
