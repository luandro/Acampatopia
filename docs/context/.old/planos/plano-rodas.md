# Plano — Implementação de Rodas

Objetivo: implementar Rodas de forma gradual, com dados reais desde o começo. O banco já suporta tudo (type='node', relações member_of/admin_of/posted_in/connected_to/child_of já existem no schema). O trabalho é: seed, hooks client-side, conectar as páginas Rodas.jsx e RodaDetalhe.jsx (hoje com dados estáticos + banner "em breve"), e permissões server-side.

---

## Decisões de modelo

### 1. Campo `scope` no content do post

Todo post vai ter `scope: "global" | "node" | "activity"` no content JSON. Intenção durável, independente da existência do edge `posted_in`.

```json
{ "text": "...", "post_type": "note", "is_private": false, "scope": "global" }
{ "text": "...", "post_type": "note", "is_private": false, "scope": "node" }
```

- Post sem `scope` (existentes): tratado como `"global"` via fallback — retrocompatível
- Alias legado aceito: `mural -> global`, `forum -> node` (normalização no client e no server)
- Orphan de roda (`scope=node` sem `posted_in`): invisível em todo lugar — correto

Query do mural global:
```sql
AND COALESCE(json_extract(i.content, '$.scope'), 'global') NOT IN ('node', 'forum')
AND json_extract(i.content, '$.is_private') = 0
```

Query do mural pessoal (inclui posts de rodas que participo):
```sql
AND (
  (COALESCE(json_extract(i.content, '$.scope'), 'global') NOT IN ('node', 'forum')
   AND json_extract(i.content, '$.is_private') = 0)
  OR
  EXISTS (
    SELECT 1 FROM edges pi
    WHERE pi.source_id = i.id AND pi.relation = 'posted_in'
    AND (
      EXISTS (SELECT 1 FROM edges mo
              WHERE mo.target_id = pi.target_id
              AND mo.source_id = ? AND mo.relation = 'member_of')
      OR
      EXISTS (SELECT 1 FROM edges ao
              WHERE ao.target_id = pi.target_id
              AND ao.source_id = ? AND ao.relation = 'admin_of')
      OR
      EXISTS (SELECT 1 FROM items n
              WHERE n.id = pi.target_id
              AND json_extract(n.content, '$.membership_default') = 'all_participants')
    )
  )
)
```
Parâmetros posicionais `?` — compatível com `queryAll` do client.

### 2. `posted_in` é singular (1 post = 1 roda)

Garantido por constraint de banco + validação em permissions.js:

```sql
CREATE UNIQUE INDEX idx_edges_posted_in_singular ON edges(source_id) WHERE relation = 'posted_in';
```

### 3. Nova relação `shared_in`

Cross-posting entre rodas. `creator_id` da edge = quem compartilhou (não necessariamente o autor do post).

```
post-1 → posted_in → Agroecologia      (autor original)
post-1 → shared_in → Hackerspace       (creator_id = quem compartilhou)
```

Adicionar `SHARED_IN: 'shared_in'` em `shared/relations.js`.

#### UI pendente para `shared_in` (não entra no MVP desta etapa)

Backend/permissão já pode aceitar `shared_in`, mas a experiência completa ainda precisa de UI:

- Ação "Compartilhar em outra roda" em posts de Conversas
- Picker de destino com busca e checagem de membership
- Feedback de sucesso/erro (incluindo rejeição para rodas `unlisted`)
- Indicação visual no card de que o post foi compartilhado e de onde veio

### 4. Replies: "quem vê o thread pode comentar"

Replies têm `reply_to` mas **não têm `posted_in`**. Pertencem ao thread, não a uma roda. Permissão = conseguir ver o post raiz.

### ⚠️ PROBLEMA CONHECIDO: replies + rodas unlisted

**Cenário:**
- post-1 em Roda A (unlisted) → `shared_in` → Roda B (listed)
- Pessoa C (só membro de Roda B) cria reply-1
- reply-1 tem `reply_to → post-1` sem `posted_in`
- Filtro de sync não consegue rastrear que reply-1 pertence ao contexto unlisted de Roda A

**Mitigação adotada:** `shared_in` só permitido quando **tanto a origem quanto o destino** são `discovery=listed`. Server-side na Fase E rejeita qualquer `shared_in` onde o node do `posted_in` do post (origem) ou o target seja `unlisted`.

**Consequência aceita:** rodas unlisted ficam completamente isoladas — sem `shared_in` de/para elas.

### ⚠️ PROBLEMA CONHECIDO: ghost posts por op rejeitada

Quando server rejeita `posted_in` mas aceita o post:
- Autor vê o post na tab Conversas (tem edge localmente)
- Ninguém mais vê (sem edge no servidor)
- Post fica invisível no mural (scope=node filtra)

**Mitigação:** validação client-side (`isMember` + `write_policy`) antes de criar ops. Feedback via `syncLog` (`push-rejected`). Sem reversa automática de estado local no MVP.

---

## `isEffectiveMember` — helper compartilhado puro

Criar em `shared/isEffectiveMember.js`. Função pura — sem DB:

```js
export function isEffectiveMember(personId, { membershipDefault, adminIds, memberIds }) {
  if (adminIds.includes(personId)) return true;
  if (membershipDefault === 'all_participants') return true;
  return memberIds.includes(personId);
}
```

Cada lado monta os insumos com suas queries e chama o helper.

---

## Permissões e membership — modelo completo

### Quem é membro efetivo
```
1. tem edge admin_of → node              → sim
2. node.membership_default=all_participants → sim (dinâmico, sem edge)
3. tem edge member_of → node             → sim
4. nenhuma das anteriores                → não
```

### Quem pode escrever na roda
```
write_policy = 'all'    → qualquer pessoa autenticada pode postar
write_policy = 'admins' → só quem tem admin_of
```

`members` foi descartado — simplifica permissões sem perder os casos de uso reais. A membership (`member_of`) ainda existe para determinar "Participando" vs "Explorar" e visibilidade de rodas unlisted, mas não bloqueia escrita.

### Política de escrita por seção (client-first)
```
section_write_policy[secao] = 'all' | 'admins'
```

Regra de precedência (restritiva):
```
effective(secao) = 'admins' se write_policy='admins' OR section_write_policy[secao]='admins'
effective(secao) = 'all'    caso contrário
```

Estado atual de validação:
- `posted_in`, `child_of`, `reply_to`: servidor valida `write_policy` global da roda
- granularidade por seção (`conversas`, `links`, replies de thread de conversa): client valida `section_write_policy`

### Como entrar na roda
```
join_policy = 'open'   → qualquer um cria edge member_of para si
join_policy = 'invite' → via invite_code (MVP: servidor rejeita)
```

### Visibilidade
```
discovery = 'listed'   → aparece em "Explorar" para qualquer um
discovery = 'unlisted' → só aparece para membros
```

### Combinações válidas
```
listed   + open    → roda pública normal ✓
listed   + invite  → INVÁLIDO — servidor rejeita ✗
unlisted + open    → aberta mas não anunciada ✓
unlisted + invite  → fechada por convite ✓ (fase futura)
```

---

## Arquivos modificados

| Arquivo | Mudança |
|---|---|
| `shared/relations.js` | Adicionar `SHARED_IN: 'shared_in'` |
| `shared/isEffectiveMember.js` | Novo — helper puro |
| `scripts/seed-activities.js` | 4 nodes + edges (com cleanup) |
| `client/src/db/schema.sql` | Índices JSON + idx_edges_posted_in_singular |
| `server/src/db/migrations/004_node_constraints.sql` | idx_edges_posted_in_singular |
| `client/src/hooks/useRodas.js` | Novo — lista |
| `client/src/hooks/useRodaBase.js` | Novo — meta + permissões |
| `client/src/hooks/useRodaConversas.js` | Novo — fórum da roda |
| `client/src/hooks/useRodaAtividades.js` | Novo — atividades conectadas |
| `client/src/hooks/useRodaLinks.js` | Novo — links da roda |
| `client/src/hooks/useRodaRegistros.js` | Novo — registros auto-linkados |
| `client/src/hooks/useRegistros.js` | Filtros por escopo (`global/node/activity`) com compatibilidade legado (`mural/forum`) |
| `client/src/pages/Rodas.jsx` | Dados reais, sem banner |
| `client/src/pages/RodaDetalhe.jsx` | Tabs dinâmicas, hooks conectados, `nodeId` |
| `client/src/App.jsx` | Rota única `/thread/:postId`; contexto de retorno via `location.state` |
| `client/src/pages/Thread.jsx` | Back dinâmico via URL |
| `client/src/pages/NovaRoda.jsx` | Criação de roda com `write_policy`, `section_write_policy` e seções customizadas |
| `client/src/pages/EditarRoda.jsx` | Edição de roda (admin), hidratando config atual e salvando `section_write_policy` |
| `client/src/hooks/useThread.js` | Bloqueio de reply por política efetiva da seção Conversas |
| `server/src/sync/permissions.js` | Validações node, member_of, posted_in, child_of, shared_in |
| `server/src/routes/items.js` | Bootstrap: filtrar unlisted+invite para não membros |
| `server/src/routes/sync.js` | Pull: filtrar unlisted+invite para não membros |

---

## Fases

### Fase A — Seed + infraestrutura base

**shared/relations.js** — `SHARED_IN: 'shared_in'`

**shared/isEffectiveMember.js** — helper puro (ver acima)

**client/src/db/schema.sql** — adicionar:
```sql
CREATE INDEX IF NOT EXISTS idx_items_scope  ON items(json_extract(content, '$.scope'))  WHERE type = 'post';
CREATE INDEX IF NOT EXISTS idx_items_pinned ON items(json_extract(content, '$.pinned')) WHERE type = 'node';
CREATE UNIQUE INDEX IF NOT EXISTS idx_edges_posted_in_singular ON edges(source_id) WHERE relation = 'posted_in';
```

**server/src/db/migrations/004_node_constraints.sql** — criar:
```sql
CREATE UNIQUE INDEX IF NOT EXISTS idx_edges_posted_in_singular ON edges(source_id) WHERE relation = 'posted_in';
```

**scripts/seed-activities.js** — cleanup antes de inserir:
```js
db.exec(`DELETE FROM items WHERE type IN ('node', 'link') AND creator_id = 'seed'`);
db.exec(`DELETE FROM edges WHERE relation IN ('member_of','admin_of','connected_to','child_of','posted_in') AND creator_id = 'seed'`);
```

4 nodes:
- `Informações importantes` — `membership_default: all_participants`, `write_policy: admins`, sections: `[conversas, links]`
- `Agroecologia` — `join_policy: open`, `write_policy: all`, sections: `[conversas, registros, atividades, links]`
- `Hackerspace` — `join_policy: open`, `write_policy: all`, sections: `[conversas, registros, atividades, links]`
- `Receitas coletivas` — `join_policy: open`, `write_policy: all`, sections: `[conversas, links]`

Edges por node:
- `admin_of`: 1 pessoa por roda
- `member_of`: 2-3 pessoas (exceto "Informações" — all_participants, sem edges)
- `connected_to`: Agroecologia → 2 atividades, Hackerspace → 2 atividades
- `child_of`: 2-3 items tipo `link` por roda
- `posted_in` + posts `scope=node`: 2-3 por roda

### Fase B — Lista de rodas

**client/src/hooks/useRodas.js** (novo)
```js
export function useRodas() {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion } = useSyncContext();

  return useMemo(() => {
    const nodes = queryAll(`SELECT * FROM items WHERE type='node' AND deleted_at IS NULL`);
    // Para cada node: buscar admin_of e member_of do personId
    // Usar isEffectiveMember() → mine vs explore
    // explore: só listed onde não sou membro
  }, [syncVersion, personId]);
}
```

**client/src/pages/Rodas.jsx** — dados reais, sem banner, seções Participando / Explorar

### Fase C — Detalhe read-only

**client/src/hooks/useRodaBase.js** — `node`, `isMember`, `isAdmin`, `memberCount`, `members`

**client/src/hooks/useRodaConversas.js**
```sql
SELECT i.* FROM items i
JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = 'posted_in'
WHERE i.type = 'post' AND i.deleted_at IS NULL
  AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
ORDER BY i.created_at ASC
```

**client/src/hooks/useRodaAtividades.js**
```sql
SELECT i.* FROM items i
JOIN edges e ON e.target_id = i.id AND e.source_id = ? AND e.relation = 'connected_to'
WHERE i.type = 'activity' AND i.deleted_at IS NULL
```

**client/src/hooks/useRodaLinks.js**
```sql
SELECT i.* FROM items i
JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = 'child_of'
WHERE i.type = 'link' AND i.deleted_at IS NULL
ORDER BY i.created_at DESC
```

**client/src/hooks/useRodaRegistros.js**
```sql
SELECT DISTINCT i.* FROM items i
JOIN edges ref  ON ref.source_id = i.id AND ref.relation = 'references'
JOIN edges conn ON conn.target_id = ref.target_id
               AND conn.source_id = ? AND conn.relation = 'connected_to'
WHERE i.type = 'post' AND i.deleted_at IS NULL
  AND COALESCE(json_extract(i.content, '$.scope'), 'global') NOT IN ('node', 'forum')
  AND json_extract(i.content, '$.is_private') = 0
  AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
ORDER BY i.created_at DESC
```

**client/src/pages/RodaDetalhe.jsx** — `useParams()` com `nodeId`, tabs de `node.sections`, Info fixa

### Fase D — Ações de escrita

**join/leave** em `useRodaBase.js`:
- `join()`: checar `join_policy !== 'invite'` → mutate edge `member_of`
- `leave()`: checar não é único admin → mutate delete edge `member_of`

**sendForumPost** em `useRodaConversas.js`:
- Checar política efetiva da seção Conversas **antes** de criar ops (`write_policy` + `section_write_policy.conversas`)
- mutate item(post, scope=node) + mutate edge posted_in

**addLink** em `useRodaLinks.js`:
- mutate item(link) + mutate edge child_of

**createNode** — mutate item(node) + admin_of + member_of
- UI: página `/rodas/nova`, emoji picker 4×4, nome, descrição, seções ▲▼

**Thread.jsx** — back dinâmico:
```jsx
const backTo = location.state?.backTo || '/caderno';
const backLabel = location.state?.backLabel || 'Caderno';
```

**useRegistros.js** — filtrar mural global:
```sql
AND COALESCE(json_extract(i.content, '$.scope'), 'global') NOT IN ('node', 'forum')
```

### Fase E — Permissões server-side

**server/src/sync/permissions.js** — novos casos:

```
CREATE node
  - listed+invite → rejeitar
  - all_participants só com join_policy=open

CREATE edge member_of
  - source_id === tokenPersonId
  - join_policy=invite → rejeitar no MVP

CREATE edge posted_in
  - post scope=node (ou alias legado forum), creator_id === tokenPersonId
  - write_policy=admins: exige admin_of; write_policy=all: qualquer autenticado
  - singular: rejeitar se já tem posted_in

CREATE edge child_of
  - link/note creator_id === tokenPersonId
  - write_policy=admins: exige admin_of; write_policy=all: qualquer autenticado

CREATE edge shared_in
  - origem (node do posted_in do source) deve ser discovery=listed
  - target deve ser discovery=listed
  - tokenPersonId deve ser membro efetivo do target

DELETE edge member_of
  - source_id === tokenPersonId OU isAdmin
  - não pode remover único admin

DELETE edge admin_of
  - deve sobrar ao menos 1 admin
```

**Bootstrap + Pull** — filtrar nodes `unlisted+invite` para não membros e suas edges associadas.

---

## Verificação

1. `node scripts/seed-activities.js --force` — sem erro
2. Login como `aroeira·sabiá` (João) — Rodas.jsx com dados reais, sem banner
3. Seção "Explorar" mostra rodas que João não participa
4. Clicar "Participar" → roda move para "Participando"
5. Postar no fórum → aparece em Conversas, **não** aparece no mural global
6. Thread via `/thread/:postId` preserva origem (roda/caderno) por `location.state`
7. Mural pessoal mostra posts de rodas que João participa
8. Usuário sem membership tenta postar → client bloqueia antes de criar ops
9. `shared_in` para roda unlisted → server rejeita (Fase E)
