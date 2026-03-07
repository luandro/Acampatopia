# Review de qualidade — LabLab

Análise completa do codebase. Foco em estabilidade, segurança e manutenibilidade.
Gerado por análise Codex em 2026-03-03, cobrindo todos os hooks e páginas.

---

## Tabela de prioridade

| ID | Issue | Severidade | Esforço | Antes de novas Rodas? |
|---|---|---|---|---|
| A3 | `Pessoa.jsx` crasha quando `contacts` é undefined | critical | mínimo | sim |
| A1 | `useReferencePicker` — `JSON.parse` sem try/catch | critical | baixo | sim |
| A2 | `useAgenda` — space lookup sem try/catch (2 pontos) | critical | baixo | sim |
| A4 | `useRodaAtividades` — `JSON.parse` sem try/catch (2 pontos) | critical | baixo | sim |
| A5 | `useRodaLinks` — `JSON.parse` sem try/catch | critical | baixo | sim |
| B1 | SQL interpolation de `personId` em `useRegistros` | high | baixo | sim |
| F1 | Hooks de Rodas não seguem padrão fail-closed dos hooks antigos | high | baixo | sim |
| X1 | Gaps adicionais de fail-closed em `useAgenda` (atividade parse) | high | baixo | sim |
| X3 | URLs externas sem validação de scheme (`javascript:`) em `Pessoa.jsx` | high | baixo | sim |
| X2 | `hydratePosts` não é fail-closed para items referenciados | high | médio | sim |
| C4 | `useCaderno.createPost` hardcoda `scope:'global'` para posts privados | medium | mínimo | sim |
| D1 | `useAgenda` — interestCounts faz N queries separadas | medium | baixo | não |
| F2 | `hydratePosts` reimplementada em Roda hooks em vez de importar | medium | baixo | sim |
| C1 | `hydratePosts` definida 3× identicamente | medium | médio | sim |
| C2 | Loop de criação de reference edges duplicado 6+ vezes | medium | médio | não |
| D2 | `useAgenda` — spaceName lookup faz N queries dentro do map | medium | médio | não |
| C3 | `updatePost` (fetch→parse→mutate→replace refs) duplicado 3+ vezes | medium | alto | não |
| D3 | Query dupla-JOIN em `useRodaRegistros` — verificar deduplicação | low | mínimo | não (só verificar) |
| E2 | Chat — scroll abrupto ao abrir | low | mínimo | não |
| E1 | Registros — lazy load sem feedback visual | low | baixo | não |

**Bloqueadores antes de novas features de Rodas:** A1-A5, B1, C4, F1, F2, X1-X3.

---

## Categoria A — Bugs críticos (fail-closed incompleto)

### A1. `useReferencePicker.js:41` — JSON.parse sem try/catch

```js
// ANTES
for (const r of rows) {
  const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
  // sem try/catch — quebra toda busca se qualquer item tiver content inválido
  const searchable = [c.name, c.title, c.label, c.emoji].filter(Boolean).join(' ');
  if (normalize(searchable).includes(nq)) {
    matched.push({ id: r.id, type: r.type, content: c });
  }
}

// DEPOIS
for (const r of rows) {
  try {
    const parsed = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
    const c = parsed && typeof parsed === 'object' ? parsed : {};
    const searchable = [c.name, c.title, c.label, c.emoji].filter(Boolean).join(' ');
    if (normalize(searchable).includes(nq)) {
      matched.push({ id: r.id, type: r.type, content: c });
    }
  } catch (err) {
    console.warn('[useReferencePicker] content corrompido, pulando item', r.id, err);
  }
}
```

---

### A2. `useAgenda.js:96` e `useAgenda.js:230` — space.content sem try/catch

Dois pontos idênticos: no `useMemo` de `activities` (useAgenda) e no `useMemo` de `useAtividade`.

```js
// ANTES
if (content.space_id) {
  const space = queryOne(`SELECT content FROM items WHERE id = ?`, [content.space_id]);
  if (space) {
    const sc = typeof space.content === 'string' ? JSON.parse(space.content) : space.content;
    spaceName = sc.name;
  }
}

// DEPOIS
if (content.space_id) {
  const space = queryOne(`SELECT content FROM items WHERE id = ?`, [content.space_id]);
  if (space) {
    try {
      const parsed = typeof space.content === 'string' ? JSON.parse(space.content) : space.content;
      const sc = parsed && typeof parsed === 'object' ? parsed : {};
      spaceName = sc.name || null;
    } catch (err) {
      console.warn('[useAgenda] content corrompido em espaço, pulando', content.space_id, err);
    }
  }
}
```

---

### A3. `Pessoa.jsx:25` — contacts sem default `= {}`

```js
// ANTES
const { contacts } = pessoa;     // TypeError se contacts === undefined
if (contacts.email) { ... }

// DEPOIS
const { contacts = {} } = pessoa;
// ...
if (Array.isArray(contacts.links)) {   // extra: guard pra links
```

---

### A4. `useRodaAtividades.js:37-55` — JSON.parse sem try/catch (2 pontos)

```js
// ANTES
const spaceIds = [...new Set(rows.map(r => {
  const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
  return c.space_id;
}).filter(Boolean))];
// ...
return rows.map((r) => {
  const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
  // ...
});

// DEPOIS — pre-parse com try/catch, reusa resultado
const parsedRows = [];
for (const r of rows) {
  try {
    const parsed = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
    const c = parsed && typeof parsed === 'object' ? parsed : {};
    parsedRows.push({ row: r, content: c });
  } catch (err) {
    console.warn('[useRodaAtividades] content corrompido, pulando atividade', r.id, err);
  }
}

const spaceIds = [...new Set(parsedRows.map(({ content }) => content.space_id).filter(Boolean))];
// ... build spaceMap with try/catch too ...

return parsedRows.map(({ row: r, content: c }) => {
  const dayLabel = DayLabels[c.day];
  return { id: r.id, title: c.title || 'Sem título', ... };
});
```

---

### A5. `useRodaLinks.js:29` — JSON.parse sem try/catch

```js
// ANTES
return rows.map((r) => {
  const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
  return { id: r.id, title: c.title || c.url || 'Sem título', ... };
});

// DEPOIS
const parsed = [];
for (const r of rows) {
  try {
    const content = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
    const c = content && typeof content === 'object' ? content : {};
    parsed.push({
      id: r.id,
      title: c.title || c.url || 'Sem título',
      url: c.url || '',
      description: c.description || '',
      creatorId: r.creator_id,
      createdAt: r.created_at,
    });
  } catch (err) {
    console.warn('[useRodaLinks] content corrompido, pulando link', r.id, err);
  }
}
return parsed;
```

---

## Categoria B — Segurança / SQL por interpolação

### B1. `useRegistros.js:342-346` — personId interpolado na string SQL

```js
// ANTES
const privacyFilter = onlyMine && personId
  ? `AND i.creator_id = '${personId}'`
  : personId
    ? `AND (json_extract(i.content, '$.is_private') = 0 OR i.creator_id = '${personId}')`
    : `AND json_extract(i.content, '$.is_private') = 0`;

const rows = queryAll(`... ${privacyFilter} ...`, [activityId]);

// DEPOIS — personId nos params
const privacyWhere = [];
const params = [activityId];
if (onlyMine && personId) {
  privacyWhere.push('AND i.creator_id = ?');
  params.push(personId);
} else if (personId) {
  privacyWhere.push(`AND (json_extract(i.content, '$.is_private') = 0 OR i.creator_id = ?)`);
  params.push(personId);
} else {
  privacyWhere.push(`AND json_extract(i.content, '$.is_private') = 0`);
}

const rows = queryAll(
  `SELECT i.* FROM items i
   JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = 'references'
   WHERE i.type = 'post'
     AND i.deleted_at IS NULL
     ${privacyWhere.join(' ')}
     AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
   ORDER BY i.created_at DESC`,
  params
);
```

---

## Categoria C — Duplicação de código

### C1. `hydratePosts()` — definida 3× identicamente

Ocorrências:
1. `client/src/hooks/useRegistros.js` (linhas 25-83) — versão canônica, inclui `groupedByDay`
2. `client/src/hooks/useRodaConversas.js` (linhas 9-56) — sem `groupedByDay`
3. `client/src/hooks/useRodaRegistros.js` (linhas 5-52) — idêntica à de useRodaConversas

**Fix proposto:** extrair para `client/src/hooks/postFeed/hydratePosts.js`

```js
// client/src/hooks/postFeed/hydratePosts.js
export function hydratePosts(postRows, { includeGroupedByDay = false } = {}) {
  // implementação unificada
}
```

Callsite em `useRodaConversas.js`:
```js
import { hydratePosts } from './postFeed/hydratePosts.js';
return hydratePosts(posts);
```

---

### C2. Loop de criação de reference edges — 6+ ocorrências

Lógica idêntica (~10 linhas) repetida em:
- `useThread.js`: `sendReply` e `updatePost`
- `useCaderno.js`: `createPost` e `updatePost`
- `useRegistros.js` (useRegistros): `createPost` e `updatePost`
- `useRegistros.js` (useActivityPosts): `createPost` e `updatePost`

**Fix proposto:** extrair para `client/src/hooks/postFeed/referenceEdges.js`

```js
// Assinaturas propostas:
export function createReferenceEdges({ sourceId, referenceIds = [], authorId, createdAt }) {}
export function replaceReferenceEdges({ sourceId, referenceIds = [], authorId, createdAt }) {}

// Callsite em useThread.js:sendReply:
createReferenceEdges({ sourceId: replyId, referenceIds, authorId: personId, createdAt: now });

// Callsite em updatePost:
replaceReferenceEdges({ sourceId: id, referenceIds, authorId: personId, createdAt: now });
```

---

### C3. `updatePost` — lógica triplicada

Fluxo fetch→parse→merge→mutate→replace refs duplicado em:
- `useThread.js:284-338`
- `useCaderno.js:142-202`
- `useRegistros.js:251-310` (+ `useActivityPosts:434-493`)

**Fix proposto:** extrair para `client/src/hooks/postFeed/updatePost.js`

```js
export function updatePostWithRefs({ postId, newText, postType, referenceIds, authorId }) {}

// Callsite:
const ok = updatePostWithRefs({ postId, newText, postType, referenceIds, authorId: personId });
if (!ok) return;
setLocalVersion(v => v + 1);
bumpSyncVersion();
schedulePush();
```

---

### C4. `useCaderno.createPost` — scope errado para posts privados

```js
// ANTES
content: JSON.stringify({
  text: text.trim(),
  post_type: postType,
  is_private: isPrivate,
  scope: 'global',   // errado para posts privados
}),

// DEPOIS
content: JSON.stringify({
  text: text.trim(),
  post_type: postType,
  is_private: isPrivate,
  ...(isPrivate ? {} : { scope: 'global' }),
}),
```

---

## Categoria D — Performance / N+1 queries

### D1. `useAgenda.js` — interestCounts faz N queries separadas

```js
// ANTES (N queries)
const interestCounts = useMemo(() => {
  const counts = {};
  for (const act of dayActivities) {
    const row = queryOne(
      `SELECT COUNT(*) AS n FROM edges WHERE target_id = ? AND relation = ?`,
      [act.id, Relation.INTERESTED_IN]
    );
    counts[act.id] = row?.n || 0;
  }
  return counts;
}, [dayActivities, version, syncVersion]);

// DEPOIS (1 query batch)
const interestCounts = useMemo(() => {
  if (dayActivities.length === 0) return {};
  const ids = dayActivities.map(a => a.id);
  const placeholders = ids.map(() => '?').join(',');
  const rows = queryAll(
    `SELECT target_id, COUNT(*) AS n
     FROM edges
     WHERE relation = ? AND target_id IN (${placeholders})
     GROUP BY target_id`,
    [Relation.INTERESTED_IN, ...ids]
  );
  const counts = Object.fromEntries(ids.map(id => [id, 0]));
  for (const r of rows) counts[r.target_id] = r.n;
  return counts;
}, [dayActivities, version, syncVersion]);
```

---

### D2. `useAgenda.js` — spaceName resolve faz N queries dentro do map

```js
// DEPOIS — pré-carregar batch de espaços
const activities = useMemo(() => {
  // Pre-parse all rows with try/catch
  const parsed = [];
  for (const act of dayActivities) {
    try {
      const c = typeof act.content === 'string' ? JSON.parse(act.content) : act.content;
      parsed.push({ act, content: c && typeof c === 'object' ? c : {} });
    } catch (err) {
      console.warn('[useAgenda] content corrompido, pulando atividade', act.id, err);
    }
  }

  // Batch space lookup
  const spaceIds = [...new Set(parsed.map(({ content }) => content.space_id).filter(Boolean))];
  const spaceMap = {};
  if (spaceIds.length > 0) {
    const placeholders = spaceIds.map(() => '?').join(',');
    const spaceRows = queryAll(
      `SELECT id, content FROM items WHERE type = 'space' AND id IN (${placeholders})`,
      spaceIds
    );
    for (const s of spaceRows) {
      try {
        const sc = typeof s.content === 'string' ? JSON.parse(s.content) : s.content;
        spaceMap[s.id] = sc?.name || null;
      } catch (err) {
        console.warn('[useAgenda] content corrompido em espaço, pulando', s.id, err);
      }
    }
  }

  return parsed.map(({ act, content }) => ({
    id: act.id,
    title: content.title,
    description: content.description,
    time_start: content.time_start,
    time_end: content.time_end,
    day: content.day,
    space_id: content.space_id,
    spaceName: content.space_id ? (spaceMap[content.space_id] || null) : null,
    status: getActivityStatus(act, selectedDay),
    isMine: myInterestIds.has(act.id),
    interestCount: interestCounts[act.id] || 0,
  }));
}, [dayActivities, myInterestIds, interestCounts, selectedDay]);
```

---

### D3. `useRodaRegistros.js` — duplo JOIN, verificar deduplicação

A query atual usa `DISTINCT i.*` que deve cobrir o caso, mas post referenciando
múltiplas atividades conectadas ao mesmo node gera multiplicidade antes do DISTINCT.
Alternativa mais eficiente com `EXISTS` (sem DISTINCT):

```sql
SELECT i.*
FROM items i
WHERE i.type = 'post'
  AND i.deleted_at IS NULL
  AND COALESCE(json_extract(i.content, '$.scope'), 'global') != 'node'
  AND json_extract(i.content, '$.is_private') = 0
  AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
  AND EXISTS (
    SELECT 1
    FROM edges ref
    JOIN edges conn ON conn.target_id = ref.target_id
    WHERE ref.source_id = i.id
      AND ref.relation = 'references'
      AND conn.source_id = ?
      AND conn.relation = 'connected_to'
  )
ORDER BY i.created_at DESC
```

---

## Categoria E — UX / intuitividade

### E1. `Registros.jsx` — lazy load sem feedback

```jsx
// Adicionar ao componente:
const [isLoadingMore, setIsLoadingMore] = useState(false);

const sentinelRef = useCallback((node) => {
  if (observerRef.current) observerRef.current.disconnect();
  if (!node) return;
  observerRef.current = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    if (renderLimit >= totalPosts) return;
    setIsLoadingMore(true);
    setRenderLimit(prev => Math.min(prev + BATCH_SIZE, totalPosts));
  });
  observerRef.current.observe(node);
}, [renderLimit, totalPosts]);

useEffect(() => {
  if (isLoadingMore) setIsLoadingMore(false);
}, [renderLimit, isLoadingMore]);

// No render:
{renderLimit < totalPosts && (
  <>
    <div className={s.loadingMore}>
      {isLoadingMore ? 'Carregando mais registros...' : `Mostrando ${renderLimit} de ${totalPosts}`}
    </div>
    <div ref={sentinelRef} className={s.sentinel} />
  </>
)}
```

---

### E2. `Chat.jsx` — scroll abrupto

```js
// ANTES
listRef.current.scrollTop = listRef.current.scrollHeight;

// DEPOIS — instant na abertura, smooth em novas mensagens
const initialScrollRef = useRef(true);

useEffect(() => {
  if (!listRef.current) return;
  listRef.current.scrollTo({
    top: listRef.current.scrollHeight,
    behavior: initialScrollRef.current ? 'auto' : 'smooth',
  });
  initialScrollRef.current = false;
}, [messages.length]);
```

---

## Issues adicionais identificadas pelo Codex

### X1. Gaps adicionais de fail-closed em `useAgenda.js`

Além dos 2 pontos listados em A2, `useAgenda` também tem JSON.parse sem try/catch:
- Linha 19: `getActivityStatus` — parse de `activity.content`
- Linha 89: activities map — parse de `act.content`
- Linha 225/245/261: `useAtividade` — parse de participants, relatedNodes

Severidade: high. Esforço: baixo. Fix: mesmo padrão try/catch + skip.

### X2. `hydratePosts` não é fail-closed para itens referenciados

```js
// useRegistros.js:46 (também em useRodaConversas.js:30 e useRodaRegistros.js:26)
if (!refItemsById[r.target_id]) {
  const c = typeof r.target_content === 'string' ? JSON.parse(r.target_content) : r.target_content;
  refItemsById[r.target_id] = { id: r.target_id, type: r.target_type, content: c };
  // sem try/catch — se um item referenciado tiver content corrompido, quebra o feed inteiro
}
```

Fix: envolver em try/catch e usar `content: {}` como fallback.

### X3. URLs externas sem validação de scheme em `Pessoa.jsx`

```jsx
// Pessoa.jsx:69
<a href={ct.href} target="_blank" ...>{ct.value}</a>
// ct.href pode ser "javascript:alert(1)" se o server entregar content malicioso
```

Fix: sanitizar scheme antes de renderizar.

```js
function safeHref(url) {
  if (!url) return '#';
  const lower = url.toLowerCase().trim();
  if (lower.startsWith('javascript:') || lower.startsWith('data:')) return '#';
  return url;
}
// uso: href={safeHref(ct.href)}
```

---

## O que está bem (não mexer)

- **Fail-closed existente**: useRegistros, useThread, useCaderno, useRodaConversas, items.js, sync.js — todos com try/catch no JSON.parse ✓
- **Batch queries**: hydratePosts faz batch de refs, reply counts e authors em 3 queries — eficiente ✓
- **Estados vazios**: todas as páginas têm empty state claro ✓
- **Feedback de ações**: mutações refletem imediatamente na UI via localVersion ✓
- **SyncIndicator**: estados visuais de sync, erro e desconectado bem implementados ✓
- **UNIQUE index em edges**: previne duplicação multi-device ✓
- **Edge IDs**: gotcha documentado e corrigido (uuid() uma vez, reusar em itemId e data.id) ✓

---

## Ordem de implementação sugerida

### Fase 1 — Antes de qualquer feature nova (bloqueadores)
1. A3: contacts default em Pessoa.jsx (mínimo)
2. A1: try/catch em useReferencePicker (baixo)
3. A2 + X1: try/catch em useAgenda — todos os pontos (baixo)
4. A4: try/catch em useRodaAtividades (baixo)
5. A5: try/catch em useRodaLinks (baixo)
6. B1: SQL parametrizado em useRegistros (baixo)
7. C4: scope correto em useCaderno.createPost (mínimo)
8. X3: safeHref em Pessoa.jsx (baixo)
9. X2: try/catch em hydratePosts para refs (médio)

### Fase 2 — Antes de mais hooks de Rodas
10. C1 + F2: extrair hydratePosts compartilhado (médio)
11. C2: extrair createReferenceEdges/replaceReferenceEdges (médio)
12. D1 + D2: batch queries em useAgenda (médio)

### Fase 3 — Quando tiver tempo
13. C3: extrair updatePostWithRefs (alto)
14. D3: rewrite query useRodaRegistros com EXISTS (mínimo)
15. E2: scroll smooth no Chat (mínimo)
16. E1: lazy load feedback no Registros (baixo)
