# Plano: Tela de Tópicos + Ajustes de Tags

## Contexto

Tags existem na infra mas sem tela própria, com cor inconsistente (verde no perfil, marrom nos registros) e sem campo de descrição. Este plano implementa:

1. Nova tela de detalhe de tópico em `/topicos/:tagId`
2. Renomear "tag"/"etiqueta" → "tópico" em todos os labels visíveis
3. Cor marrom unificada (`--sand`/`--soil-mid`) em todos os pills de tópico no sistema
4. Descrição editável por qualquer pessoa (LWW), com aviso comunitário

---

## Arquivos críticos

| Arquivo | O que muda |
|---|---|
| `server/src/sync/permissions.js` | Permitir update de tag por qualquer pessoa |
| `client/src/hooks/useTags.js` | Adicionar `updateDescription()`, expor `description` |
| `client/src/hooks/useTopico.js` (**NOVO**) | Dados agregados para tela de tópico |
| `client/src/pages/Topico.jsx` (**NOVO**) | Página de detalhe do tópico |
| `client/src/pages/Topico.module.css` (**NOVO**) | Estilos da página |
| `client/src/App.jsx` | Rota `/topicos/:tagId` |
| `client/src/components/registros/ReferenceChip.jsx` | Adicionar rota de tag → `/topicos/:tagId` |
| `client/src/pages/Pessoa.module.css` | `.tag` de verde para marrom |
| Profile.jsx, NovaRoda.jsx, EditarRoda.jsx | Labels "tag" → "tópico" (verificar durante impl.) |

---

## Passos de implementação

### 1. Server — `permissions.js` (linha ~194)

Inserir caso `tag` na cadeia existente, **preservando** o caso `node` (admin) que já existe:

```javascript
if (op.type === 'update' && item.type === 'node') {
  // ... (existente, não mexer)
} else if (op.type === 'update' && item.type === 'tag') {
  // Tags têm descrição colaborativa — qualquer pessoa pode atualizar
  // (sem check de creator, mas valida content)
} else if (item.creator_id !== tokenPersonId) {
  return { ok: false, reason: 'only the creator can update/delete this item' };
}
```

Adicionar `validateTagContent()` logo após: garante `name` presente (string), `description` opcional (string). Isso evita que payload inválido apague o `name`.

### 2. `useTags.js`

- `allTags` memo: incluir `description` no parse de content
- Adicionar `updateDescription(tagId, description)`:
  - Guard: `if (!personId || !tagId) return`
  - `isDbUnavailableError` nos catch blocks
  - Ler content atual: `queryOne('SELECT content FROM items WHERE id = ? AND type = "tag" AND deleted_at IS NULL', [tagId])`
  - No-op guard: se `description.trim() === currentContent.description` retornar cedo
  - Merge completo: `{ ...currentContent, description: description.trim() }` (content **completo** — não parcial)
  - `mutate({ opType: 'update', table: 'items', itemId: tagId, data: { content: merged, updated_at: now }, authorId: personId })`
  - Chamar **`bumpSyncVersion()`** + **`schedulePush()`** (crítico para reatividade)

### 3. `useTopico.js` (NOVO)

```javascript
export function useTopico(tagId) {
  const { person } = useAuth();
  const { syncVersion } = useSyncContext();

  const tag = useMemo(() => queryOne(
    `SELECT id, content FROM items WHERE id = ? AND type='tag' AND deleted_at IS NULL`, [tagId]
  ), [tagId, syncVersion]);

  const pessoas = useMemo(() => queryAll(`
    SELECT i.id, i.content FROM items i
    JOIN edges e ON e.source_id = i.id
    WHERE e.relation = 'interested_in' AND e.target_id = ?
      AND i.type = 'person' AND i.deleted_at IS NULL
  `, [tagId]), [tagId, syncVersion]);

  const rodas = useMemo(() => queryAll(`
    SELECT i.id, i.content FROM items i
    JOIN edges e ON e.source_id = i.id
    WHERE e.relation IN ('relates_to', 'tagged_with') AND e.target_id = ?
      AND i.type = 'node' AND i.deleted_at IS NULL
  `, [tagId]), [tagId, syncVersion]);  // inclui tagged_with para compat. legada

  const registros = useMemo(() => queryAll(`
    SELECT i.id, i.content, i.creator_id, i.created_at FROM items i
    JOIN edges e ON e.source_id = i.id
    WHERE e.relation = 'references' AND e.target_id = ?
      AND i.type = 'post' AND i.deleted_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM edges r WHERE r.source_id = i.id AND r.relation = 'reply_to')
      AND (i.creator_id = ? OR json_extract(i.content, '$.is_private') != 1)
    ORDER BY i.created_at DESC LIMIT 20
  `, [tagId, person?.id]), [tagId, person?.id, syncVersion]);
  // filtros: sem replies, sem posts privados de outros (mesma lógica do feed)

  const isInterested = useMemo(() => !!queryOne(`
    SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = 'interested_in'
  `, [person?.id, tagId]), [person?.id, tagId, syncVersion]);

  return { tag, pessoas, rodas, registros, isInterested };
}
```

### 4. `Topico.jsx` + `Topico.module.css` (NOVO)

Layout (fiel ao wireframe `TagScreen`):

```
BackButton
─────────────────────────────
[🌱 56px]  TÓPICO (badge mono)
           agroecologia (serif 22px)
           12 conexões (ink-muted 12px)

Práticas de cultivo sustentável...   ← descrição (editável inline)
[✏️ Editar descrição]                ← botão pequeno

⚠️ Aviso ao editar:
"Este tópico é de todos que se importam com ele.
 Edite a descrição com cuidado."

[✓ Tenho interesse]  ←→  [+ Tenho interesse]  (toggle)
─────────────────────────────────────────── (divider 6px)

👤 Pessoas  (3)
  [card] [card] [card]  [Ver todas]

🔗 Rodas  (2)
  [card] [card]

📝 Registros  (5)
  [post card] ...
```

**Edição de descrição**: inline, tap no ícone de edição → mostra textarea + aviso + botões Salvar/Cancelar. Salvar no **blur ou clique em Salvar** (não a cada tecla — evita spam de ops LWW).

**Toggle interesse**: usa `addTag(tag.name)` (recebe **nome**, não id) / `removeTag(tagId)` do hook `useTags`.

### 5. Cor dos pills — `Pessoa.module.css`

Mudar `.tag` (linhas 34-42):
```css
/* ANTES */
background: var(--leaf-bg);
color: var(--leaf);

/* DEPOIS */
background: var(--sand);
color: var(--soil-mid);
```

### 6. `ReferenceChip.jsx` e `PostCard.jsx` — tags clicáveis

`ReferenceChip.jsx` — adicionar ao TYPE_ROUTE:
```javascript
tag: (id) => `/topicos/${id}`,
```

`PostCard.jsx` — tem mapa de rotas próprio (~linha 113). Adicionar o mesmo mapeamento de tag lá também. Verificar como o PostCard resolve navegação de refs e replicar.

### 7. `App.jsx` — nova rota

```jsx
import Topico from './pages/Topico.jsx';
// ...
<Route path="/topicos/:tagId" element={<Topico />} />
```

### 8. Nav — aba ativa para `/topicos/:tagId`

Tópico é transversal — **nenhuma aba fica destacada**. Nenhuma mudança necessária em `Nav.jsx`.

### 9. Labels "tópico" — verificar durante impl.

- `Profile.jsx`: checar label da seção de interesses → "Seus tópicos"
- `NovaRoda.jsx` / `EditarRoda.jsx`: checar label de campo tags → "Tópicos da roda"
- Qualquer outro label "tag" / "etiqueta" visível ao usuário

---

## Verificação

1. **Abrir perfil de pessoa** → pills de interesse marrons (não verdes)
2. **Clicar em um tópico** (pill no PostCard ou ReferenceChip) → navega para `/topicos/:tagId`
3. **Página do tópico**: exibe nome, descrição, pessoas, rodas, registros
4. **Editar descrição**: clicar editar → aviso aparece → salvar → descrição atualiza; recarregar → persiste
5. **Outro usuário** (trocar token no localStorage): pode editar descrição do mesmo tópico
6. **Toggle interesse**: ativar/desativar → aparece/desaparece da lista de interesses na página Pessoa
7. **Labels**: conferir que "tag" / "etiqueta" não aparecem mais no UI (busca textual no browser)
