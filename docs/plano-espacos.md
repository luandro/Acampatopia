# Plano: Pagina de Espaco (detalhe de espaco)

## Contexto
Espacos (`type: 'space'`) existem no modelo de dados (name, x, y, description) e sao usados em filtros (Agenda, Caderno) e referencias em posts, mas nao tem pagina propria. Vamos criar uma pagina de detalhe no estilo da pagina de Topicos, com descricao colaborativa, secoes de Atividades e Registros.

## Decisoes
- Descricao colaborativa (qualquer pessoa edita, como topicos)
- Link na Atividade troca "Ver no mapa" para "Ver espaco"
- Secoes: Atividades + Registros (sem Rodas nem Pessoas)

---

## Passo 1: Server — permitir update colaborativo de spaces

**Arquivo**: `server/src/sync/permissions.js` (~linha 298)

Adicionar caso para `space` antes do fallback `creator_id !== tokenPersonId`:
```js
} else if (op.type === 'update' && item.type === 'space') {
  // Spaces have collaborative description — anyone can update
```

Isso segue o padrao identico ao de tags (linha 298-299).

---

## Passo 2: Hook `useEspaco(spaceId)`

**Arquivo novo**: `client/src/hooks/useEspaco.js`

Segue o padrao de `useTopico.js`. Retorna:
- `space`: `{ id, name, description, x, y }` — query items WHERE type='space'
- `atividades`: atividades com edge `located_at` apontando pro espaco — query items JOIN edges. Ordenar cronologicamente com `Days.indexOf()`
- `updateDescription(spaceId, description)`: merge content + mutate + bumpSyncVersion + schedulePush

Deps dos useMemo: `[spaceId, syncVersion]`

Reutiliza: `queryAll`, `queryOne` de `db/helpers.js`, `useSyncContext`, `useAuth`, `safeParse`/`isDbUnavailableError` (copiar de useTopico), `Days` de `shared/types.js`

---

## Passo 3: Hook `useSpacePosts(spaceId)` em useRegistros.js

**Arquivo**: `client/src/hooks/useRegistros.js` (adicionar export)

Segue o padrao exato de `useTopicoPosts(tagId)` (linha 631+). Diferenca na query:

```sql
-- Posts que referenciam o espaco OU estao em atividades localizadas no espaco
AND (
  i.id IN (SELECT e.source_id FROM edges e WHERE e.relation = 'references' AND e.target_id = ?)
  OR i.id IN (
    SELECT pi.source_id FROM edges pi
    WHERE pi.relation = 'posted_in'
    AND pi.target_id IN (
      SELECT la.source_id FROM edges la WHERE la.relation = 'located_at' AND la.target_id = ?
    )
  )
)
```

Mesma logica de: unlisted node filtering, hydratePosts, createPost (com ref auto-injetada do espaco), updatePost, loadMore.

---

## Passo 4: Pagina `Espaco.jsx`

**Arquivo novo**: `client/src/pages/Espaco.jsx`

Estrutura baseada em `Topico.jsx`, com diferencas:
- `useParams()` pega `spaceId`
- **Header**: icon pin (roxo `var(--purple)`), badge "espaco" (bg purple), titulo = space.name, contagem de conexoes
- **Descricao colaborativa**: mesmos blocos de edit/view do Topico. Placeholder "Descreva este espaco..."
- **SEM toggle de interesse** (removido)
- **Divider**
- **Secao Atividades**: SectionBlock com icon calendar, ListRow pra cada atividade (icon calendar leaf, titulo + dia/hora no subtitle, chevron, navega pra `/atividade/:id`)
- **Secao Registros**: Composer (initialValues com ref do espaco) + PostCard list + lazy render com IntersectionObserver

Componentes reutilizados: BackButton, Icon, SectionBlock, ListRow, PostCard, Composer

---

## Passo 5: CSS `Espaco.module.css`

**Arquivo novo**: `client/src/pages/Espaco.module.css`

Base: copiar `Topico.module.css`, ajustar:
- `.emojiBox`: gradient roxo `linear-gradient(135deg, var(--purple-bg), var(--bg))`, border roxo
- `.badge`: `background: var(--purple-bg)`, `color: var(--purple)`
- Remover: `.interestActive`, `.interestInactive` (sem toggle)
- Remover: `.personRow`, `.personInfo`, `.personName`, `.personBio`, `.personTags`, `.personTag`, `.personTagMore` (sem secao pessoas)
- Manter: section styles, desc/edit block, composer/post list, sentinel, rodaRow (reutilizado pra atividades)

---

## Passo 6: Rota em App.jsx

**Arquivo**: `client/src/App.jsx`

- Import: `import Espaco from './pages/Espaco.jsx'`
- Rota: `<Route path="/espacos/:spaceId" element={<Espaco />} />` dentro do grupo AppShell

---

## Passo 7: REF_ROUTES em PostCard.jsx

**Arquivo**: `client/src/components/registros/PostCard.jsx` (linha 16)

Adicionar entrada `space`:
```js
space: (id) => `/espacos/${id}`,
```

Isso torna todas as pills de referencia a espacos clicaveis e navegaveis.

---

## Passo 8: Link na pagina Atividade

**Arquivo**: `client/src/pages/Atividade.jsx` (~linha 126-128)

Trocar:
```jsx
<button className={s.infoLink} onClick={() => navigate('/mapa')}>Ver no mapa →</button>
```
Por:
```jsx
<button className={s.infoLink} onClick={() => navigate(`/espacos/${space_id}`)}>Ver espaco →</button>
```

Precisa desestruturar `space_id` do activity (ja disponivel no objeto).

---

## Verificacao

1. Rodar `npm run dev` (client + server)
2. Navegar a uma atividade com espaco → clicar "Ver espaco" → deve abrir pagina do espaco
3. Na pagina do espaco: ver header roxo, lista de atividades, secao registros
4. Editar descricao → salvar → recarregar → descricao persiste
5. Criar post na pagina do espaco → aparece no feed, referencia do espaco auto-incluida
6. No feed de Registros, clicar pill de referencia de espaco → navega pra pagina do espaco
