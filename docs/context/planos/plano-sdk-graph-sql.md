# Plano: SDK Graph-on-SQL + Otimizacoes do App

> Versao revisada apos review do Codex. Mudancas marcadas com [REV].

## Contexto

O LabLab usa um modelo de grafo (items + edges + ops) sobre SQLite, rodando tanto no browser (sql.js WASM) quanto no servidor (better-sqlite3). Hoje o acesso ao banco e feito por ~110 queries SQL espalhadas em 15+ hooks no client e ~86 `db.prepare()` no server, sem cache de statements, sem abstraccao de grafo, e com padroes duplicados em 4-7 arquivos. Este plano extrai uma camada reutilizavel ("graph-on-SQL") de forma incremental, onde cada fase ja melhora o app atual.

### Decisoes fechadas

- **Localizacao**: logica pura em `shared/db/`. Adapters importados diretamente por cada runtime (nao re-exportados no index) [REV #12]
- **Statement cache**: ilimitado pra queries fixas. Queries com IN dinamico usam chunking padronizado pra limitar variantes de SQL [REV #1]
- **Naming**: snake_case nos retornos (como o SQLite retorna hoje). Zero breaking change.
- **Pacote**: organizacao interna em `shared/db/` por ora. Sem package.json proprio.
- **parseContent**: duas variantes — `parseContent(raw, fallback)` pra client, `parseContentStrict(raw)` pra server (fail-closed) [REV #4]
- **graph-read**: NAO parseia content por default. Helper separado `withParsedContent()` pra quem quiser [REV #5]
- **Performance**: "40-60%" e hipotese a medir, nao promessa [REV #14]

### Diagnostico quantificado

| Metrica | Contagem |
|---|---|
| Queries SQL distintas no client | ~110 |
| `db.prepare()` no server (sem cache) | ~86 |
| `JSON.parse` inline com try/catch | ~72 |
| `ids.map(() => '?').join(',')` repetido | ~23 |
| `hydratePosts` duplicado | 4 arquivos |
| `createPost` duplicado | 6 arquivos |
| `updatePost` duplicado | 5 arquivos |
| Loop de reference edges duplicado | 7 arquivos |
| Membership check duplicado | 6+ hooks + permissions.js |
| `mutate()` chamados em serie sem atomicidade | 6+ hooks (createPost faz 4 txns + 4 saveDb) |

### Arquivos criticos

- `client/src/db/helpers.js` — queryAll/queryOne/execute, 53 linhas, sem cache
- `client/src/db/mutate.js` — escrita atomica com ops, 88 linhas
- `client/src/db/init.js` — init do sql.js + IndexedDB, resetDb/closeDb
- `client/src/hooks/useSync.js` — bootstrap/pull fazem db.prepare() direto, bypassam helpers.js [REV #3]
- `client/src/hooks/useRegistros.js` — maior hook (775 linhas, 3 funcoes), contem todos os padroes
- `server/src/sync/permissions.js` — 702 linhas, 36 db.prepare, getNodeContext duplica getMembership
- `server/src/routes/sync.js` — pull com N+1 queries (linhas 93, 122, 159) [REV #8]
- `server/src/sync/apply.js` — applyOp + createServerOp
- `shared/index.js` — re-exports do codigo isomorfico (4 linhas hoje)

---

## Fase 0 — Utilidades compartilhadas + quick wins

Eliminar micro-padroes duplicados e fix pontual de performance no server.

### 0A. `shared/parseContent.js`

```js
// Para client/UI — fallback permissivo
export function parseContent(raw, fallback = {}) {
  if (raw == null) return fallback;
  if (typeof raw !== 'string') return raw;
  try { return JSON.parse(raw); } catch { return fallback; }
}

// [REV #4] Para server/sync — fail-closed, faz throw
export function parseContentStrict(raw) {
  if (raw == null) throw new Error('content is null');
  if (typeof raw !== 'string') return raw;
  return JSON.parse(raw); // throw on invalid
}
```

Substitui 5 copias locais:
- `safeParseContent` em `client/src/db/hydratePosts.js`
- `parseJsonContent` em `client/src/hooks/useRodaBase.js`
- `parseJson` em `server/src/sync/visibility.js` (usa strict)
- `parseJson` em `server/src/sync/permissions.js` (usa strict)
- ~72 blocos inline nos hooks (usa parseContent)

### 0B. `shared/queryHelpers.js` [REV #1, #10]

```js
// Gera placeholders — com guard pra lista vazia
export function placeholders(values) {
  return values.map(() => '?').join(',');
}

// [REV #1] Query com IN em chunks padronizados (evita variantes infinitas de SQL)
// [REV #10] Guard pra lista vazia + respeita limite 999 vars SQLite
export function queryInChunks(adapter, ids, sqlBuilder, chunkSize = 50) {
  if (!ids.length) return [];
  const results = [];
  for (let i = 0; i < ids.length; i += chunkSize) {
    const chunk = ids.slice(i, i + chunkSize);
    const ph = placeholders(chunk);
    results.push(...adapter.queryAll(sqlBuilder(ph), chunk));
  }
  return results;
}
```

Substitui 23 ocorrencias de placeholder building + adiciona chunking seguro.

### 0C. `client/src/db/postHelpers.js`

```js
export function createReferenceEdges(postId, refIds, personId)
export function replaceReferenceEdges(postId, newRefIds, personId)
```

Remove ~200 linhas de duplicacao em 7 arquivos.

### 0D. [REV #8] Fix N+1 no pull (server)

Antecipado da Fase 4. Independente do SDK — e um batch simples:

`server/src/routes/sync.js` (linhas 93, 122, 159) faz `SELECT ... WHERE id = ?` individual dentro de loop.

Fix:
1. Coletar todos os item_ids referenciados nas ops antes do loop
2. Um unico `SELECT * FROM items WHERE id IN (...)` (ou chunks se >200)
3. Montar `Map<id, item>` uma vez
4. Lookups no loop sao O(1)

### Arquivos tocados
- `shared/parseContent.js` (novo)
- `shared/queryHelpers.js` (novo)
- `shared/index.js` (add exports)
- `client/src/db/postHelpers.js` (novo)
- Todos os hooks que usam JSON.parse ou placeholders (import changes)
- `server/src/sync/visibility.js`, `server/src/sync/permissions.js` (import parseContentStrict)
- `server/src/routes/sync.js` (fix N+1 no pull)

---

## Fase 1 — Adapter + Statement Cache + mutateBatch

### Problema
`helpers.js` faz `db.prepare(sql)` em TODA chamada. No sql.js, `prepare()` parseia SQL + compila bytecode WASM — e a operacao mais cara. Alem disso, `useSync.js` bypassa helpers.js e faz prepare direto [REV #3]. E createPost faz 4 mutate() separados = 4 txns + 4 saveDb [REV #11].

### 1A. Interface do adapter (`shared/db/adapter.js`) [REV #7]

```js
/**
 * @typedef {Object} DbAdapter
 * @property {(sql: string, params?: any[]) => Object[]} queryAll
 * @property {(sql: string, params?: any[]) => Object|null} queryOne
 * @property {(sql: string, params?: any[]) => void} execute
 * @property {(fn: (tx: DbAdapter) => T) => T} transaction
 *   — fn recebe tx adapter. tx.execute() NAO chama saveDb.
 *   — saveDb() chamado uma vez apos commit.
 *   — [REV #7] Se ja em tx, usa SAVEPOINT (suporta aninhamento).
 * @property {() => void} freeAll  — libera cache (sql.js) ou noop
 */
```

### 1B. Adapter sql.js com statement cache (`shared/db/adapter-sqljs.js`) [REV #1, #6]

- Statement cache: `Map<sqlString, PreparedStatement>` — ilimitado pra queries fixas
- [REV #1] Queries com IN dinamico usam `queryInChunks` (Fase 0B) — chunks padronizados = poucas variantes de SQL
- [REV #6] Cache por epoch: cada instancia de DB tem contador. Se epoch mudou (resetDb/closeDb), freeAll + re-prepara.
- `stmt.reset()` entre usos (nao free). Bind novo params a cada chamada.
- `freeAll()`: itera o Map, chama `stmt.free()`, limpa. Chamado no resetDb/closeDb via epoch check.

```
let dbEpoch = 0;
let cacheEpoch = -1;
const cache = new Map();

function getOrPrepare(db, sql) {
  if (cacheEpoch !== dbEpoch) { freeAll(); cacheEpoch = dbEpoch; }
  let stmt = cache.get(sql);
  if (!stmt) { stmt = db.prepare(sql); cache.set(sql, stmt); }
  return stmt;
}

// Em resetDb/closeDb do init.js:
dbEpoch++;

queryAll(sql, params)
  -> stmt = getOrPrepare(db, sql)
  -> stmt.reset()
  -> if (params?.length) stmt.bind(params)
  -> while (stmt.step()) rows.push(stmt.getAsObject())
  -> return rows

transaction(fn)  [REV #7]
  -> if (inTransaction) { SAVEPOINT + fn(txAdapter) + RELEASE }
  -> else { BEGIN + fn(txAdapter) + COMMIT + saveDb() }
  -> txAdapter.execute() nao chama saveDb
```

### 1C. Adapter better-sqlite3 (`shared/db/adapter-better-sqlite3.js`)

Wrapper fino. Ganho de performance vem do N+1 fix (Fase 0D) e graph-read, nao do cache.

### 1D. Migrar helpers.js

`helpers.js` vira re-export do adapter. **Zero mudanca nos hooks**.

### 1E. Migrar mutate.js

`mutate()` usa `adapter.transaction()` + `adapter.execute()`.

### 1F. [REV #11] `mutateBatch(ops[])`

```js
export function mutateBatch(ops) {
  // ops: [{ opType, table, itemId, data, authorId }, ...]
  adapter.transaction((tx) => {
    for (const op of ops) {
      applyMutation(tx, op.opType, op.table, op.itemId, op.data);
      insertOp(tx, op);
    }
  });
  // saveDb() chamado uma vez pelo transaction()
}
```

createPost com 3 refs: antes = 4 txns + 4 saveDb. Depois = 1 txn + 1 saveDb.

### 1G. [REV #3] Migrar useSync.js

Bootstrap e pull fazem `db.prepare()` direto. Migrar pra usar adapter — os INSERTs do bootstrap e UPDATEs do pull passam pelo cache.

### Arquivos tocados
- `shared/db/adapter.js` (novo)
- `shared/db/adapter-sqljs.js` (novo)
- `shared/db/adapter-better-sqlite3.js` (novo)
- `client/src/db/init.js` (instanciar adapter, expor getAdapter, epoch no resetDb)
- `client/src/db/helpers.js` (delegar ao adapter)
- `client/src/db/mutate.js` (usar adapter + mutateBatch)
- `client/src/hooks/useSync.js` (migrar pra adapter) [REV #3]
- `server/src/db/index.js` (instanciar adapter)

### Validacao
- `npm run dev` — tudo funciona identico
- Benchmark: medir com `performance.now()` o render do Caderno antes/depois [REV #14]
- Verificar sync push/pull entre 2 tabs
- Testar resetDb (logout) — cache deve invalidar sem crash [REV #6]
- Testar bootstrap completo — useSync usa adapter [REV #3]

---

## Fase 2 — Helpers de leitura do grafo

Substituir os padroes SQL mais repetidos por funcoes isomorficas. Retornos em snake_case cru. [REV #5] Content NAO parseado por default.

### `shared/db/graph-read.js`

```js
// === Utilitario de parse (opt-in) ===
withParsedContent(row)      // retorna copia com content parseado
withParsedContentAll(rows)  // map de withParsedContent

// === Items ===
getItem(adapter, id)                    // -> row cru | null (deleted_at IS NULL)
getItemsByType(adapter, type, opts?)    // -> row[] cru
getItemsByIds(adapter, ids)             // -> row[] cru (usa queryInChunks)

// === Edges ===
getEdgesFrom(adapter, sourceId, relation)
getEdgesTo(adapter, targetId, relation)
getNeighborIds(adapter, sourceId, relation)   // -> string[]
getNeighborItems(adapter, sourceId, relation, { targetType }?)  // -> row[] cru (JOIN)
edgeExists(adapter, sourceId, targetId, relation) // -> boolean

// === Membership ===
getMembership(adapter, personId, nodeId)
  // -> { is_admin, is_member, admin_ids[], member_ids[], membership_default }

getMyMemberships(adapter, personId)
  // -> { admin_of: Set, member_of: Set }
```

### Migracao incremental
Comecar por hooks simples: `useGente`, `useTags`, `useChat`.

### Arquivos tocados
- `shared/db/graph-read.js` (novo)
- 3-5 hooks migrados inicialmente

---

## Fase 3 — Helpers de escrita do grafo

### `shared/db/graph-write.js`

```js
createEdge(adapter, { source_id, target_id, relation, creator_id, position? })
deleteEdge(adapter, { source_id, target_id, relation } | { id }, authorId)
toggleEdge(adapter, { source_id, target_id, relation, creator_id })
```

### `client/src/db/postHelpers.js` (completado)

```js
createPost(adapter, { text, post_type, is_private, scope, ref_ids, posted_in_id }, personId)
  // Usa mutateBatch internamente — 1 txn + 1 saveDb [REV #11]

updatePost(adapter, postId, { text, post_type, ref_ids }, personId)
  // Valida ownership, usa mutateBatch

createReply(adapter, { text, root_post_id, ref_ids, scope, is_private }, personId)
  // Usa mutateBatch
```

### Arquivos tocados
- `shared/db/graph-write.js` (novo)
- `client/src/db/postHelpers.js` (expandido)
- `useRegistros`, `useThread`, `useCaderno`, `useRodaConversas`, `useRodaRegistros` (refatorados)

---

## Fase 4 — Migracao server-side

### Pre-requisito: [REV #15] Smoke tests de paridade

Antes de migrar server, criar testes minimos:
- Script que roda `validatePermission` com ~10 cenarios
- Script que roda `applyOp` com create/update/delete e verifica estado do DB
- Comparar output antes/depois da migracao

### 4A. Rotas adotam adapter + graph-read

- `permissions.js`: substituir `getNodeContext()` por `getMembership()`
- `items.js`, `sync.js`, `auth.js`: substituir lookups inline por `getItem()`

### 4B. [REV #16] Visibility.js — NAO otimizar agora

Closure transitiva pra ~10k edges e <5ms. N+1 do pull ja corrigido na Fase 0D. So mexer se metricas pedirem.

### Arquivos tocados
- Smoke tests (novo script)
- `server/src/routes/sync.js`, `items.js`, `auth.js`
- `server/src/sync/permissions.js`

---

## Fase 5 — Sub-helpers de hidratacao [REV #9]

Em vez de API generica `hydrateRelations(specs)`, extrair os 3 sub-helpers concretos:

### `shared/db/batch-helpers.js`

```js
batchReferences(adapter, itemIds)
  // -> Map<itemId, { target_id, type, content }[]>

batchReplyCounts(adapter, itemIds)
  // -> Map<itemId, number>

batchAuthors(adapter, creatorIds)
  // -> Map<personId, row>
```

`client/src/db/hydratePosts.js` usa os 3 sub-helpers. Mesmo shape de retorno.

Generalizar pra `hydrateRelations(specs)` so se surgir 3o caso.

### Arquivos tocados
- `shared/db/batch-helpers.js` (novo)
- `client/src/db/hydratePosts.js` (refatorado)
- `usePessoa`, `useConversas` (refatorados)

---

## Fase 6 — Organizacao final

### Estrutura de `shared/db/`

```
shared/db/
  index.js                  # API publica: graph-read, graph-write, batch-helpers, queryHelpers
  adapter.js                # Typedef da interface
  adapter-sqljs.js          # sql.js + statement cache + epoch  [NAO re-exportado]
  adapter-better-sqlite3.js # Wrapper fino                      [NAO re-exportado]
  graph-read.js             # getItem, getEdges, getNeighbors, getMembership
  graph-write.js            # createEdge, deleteEdge, toggleEdge
  batch-helpers.js          # batchReferences, batchReplyCounts, batchAuthors
  schema.js                 # CREATE TABLE items/edges/ops
```

[REV #12] Adapters importados diretamente por cada runtime, nao re-exportados.

### Organizacao de `client/src/db/` pos-migracao

```
client/src/db/
  init.js          # Abre sql.js, instancia adapter, epoch, getAdapter/getDb/saveDb
  helpers.js       # Re-export de getAdapter() — retrocompat
  mutate.js        # mutate() + mutateBatch() — wrapper client com deviceId + saveDb
  device.js        # UUID + device ID
  postHelpers.js   # createPost, updatePost, createReply (app-especifico)
  hydratePosts.js  # Usa batch-helpers (retrocompat)
```

---

## Grafo de dependencias

```
Fase 0 (parseContent, queryHelpers, postHelpers parcial, fix N+1 pull)
  |
Fase 1 (adapter + cache + epoch + mutateBatch + useSync)
  |                                                  \
Fase 2 (graph-read)                            Fase 4 (server + smoke tests)
  |
Fase 3 (graph-write + postHelpers completo)
  |
Fase 5 (batch-helpers)
  |
Fase 6 (organizacao)
```

---

## Riscos e mitigacoes

| Risco | Mitigacao |
|---|---|
| [REV #1] SQL dinamico com IN infla cache | Chunking padronizado (queryInChunks, chunks de 50) |
| [REV #6] Statements stale apos resetDb | Cache por epoch — freeAll automatico |
| [REV #3] useSync bypassa helpers | Migrado na Fase 1G |
| [REV #4] parseContent fail-open no server | parseContentStrict separado — throw |
| [REV #10] Lista vazia ou >999 items em IN | queryInChunks com guard + chunk 50 |
| [REV #11] Multi-mutate sem atomicidade | mutateBatch — 1 txn + 1 saveDb |
| [REV #15] Migracao server sem testes | Smoke tests antes da Fase 4 |
| [REV #12] Adapter errado no bundle | Adapters nao re-exportados. Import direto |
| Quebra de sync | Formato de ops NAO muda |
| Big-bang migration | helpers.js delega ao adapter. Gradual |

## Verificacao (apos cada fase)

1. `npm run dev` — client + server sem erros
2. Testar fluxos: login, agenda, caderno, thread, rodas, chat
3. Fase 1: benchmark com `performance.now()` no Caderno
4. Fase 1: testar resetDb (logout) — cache invalida sem crash
5. Fase 1: testar bootstrap completo
6. Sync push/pull entre 2 tabs/devices
7. Ops geradas identicas ao formato atual
8. Fase 4: smoke tests antes E depois

## Documentos relacionados

- `docs/review-plano-sdk.md` — review do Codex (16 pontos) + analise ponto a ponto
- `docs/modelo-dados.md` — modelo de dados (items+edges, SQL como grafo)
- `docs/AGENTS.MD` — spec completa do app
