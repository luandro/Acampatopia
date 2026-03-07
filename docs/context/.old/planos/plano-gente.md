# Etapa 6 — Gente e Chat

## Contexto

Etapas 0–5 concluídas (boilerplate, banco, auth, navegação, agenda, sync+PWA). Escopo: lista de pessoas com busca, perfil individual, e chat 1:1. Tudo seguindo os padrões existentes (CSS modules, hooks com syncVersion, mutate+schedulePush).

## Decisões v1

- **Mensagens e contatos visíveis a todos.** O acampamento é de ~200 pessoas em contexto de confiança. Contacts são opcionais (a pessoa decide o que preencher). Sem filtro de privacidade em mensagens — qualquer participante pode ver edges `sent_to` no sync. Privacidade de mensagens fica pro v2 se necessário.
- **Bootstrap inclui messages.** Remover o `if (item.type === 'message') continue` do bootstrap. Device novo recebe histórico completo de conversas.
- **Dois `mutate()` para sendMessage (item + edge).** Risco teórico: crash entre as duas chamadas deixa item órfão. Na prática: improvável, item órfão não aparece em nenhuma query (todas fazem JOIN com edge), não corrompe dados. Aceito como tradeoff v1.

## Arquivos existentes reutilizados

- `Avatar.jsx` — emoji avatar, props: `emoji, size, ring`
- `Tag.jsx` — chip de interesse, props: `children, variant, onRemove`
- `Input.jsx` — campo de texto, props: `label, className, ...rest`
- `Button.jsx` — botão, props: `children, variant, full`
- `TopBar.jsx` — header com título + subtítulo
- `BackButton.jsx` — botão voltar, props: `to, label`
- `Icon.jsx` — ícones SVG (tem `search`, `people`, `chat`, `send`, `back`, `link`, `pin`)
- `queryAll/queryOne` — helpers SQLite
- `mutate()` — escrita atômica com op
- `useSyncContext()` — `syncVersion` + `schedulePush`
- `useAuth()` — `person`, `token`

## Implementação

### 1. Hook `useGente.js` — dados de pessoas e busca

**Arquivo:** `client/src/hooks/useGente.js`

```
useGente() retorna:
  people       — lista filtrada de pessoas (id, name, bio, interests, emoji)
  allTags      — todas tags únicas de interesses (pra autocomplete)
  searchText   — estado do texto de busca
  setSearchText
  selectedTags — Set de tags selecionadas como filtro
  toggleTag    — adiciona/remove tag do filtro
  clearFilters
  totalCount   — total de pessoas
```

Lógica:
- Query `SELECT * FROM items WHERE type='person' AND deleted_at IS NULL`
- Extrair `allTags` de todos os interesses de todas as pessoas (Set → sorted array)
- Filtrar por `searchText`: match case-insensitive no **nome OU nos interesses** (digitar "agro" mostra quem tem "agroecologia" nos interesses, mesmo sem selecionar tag)
- Filtrar por `selectedTags`: interseção — pessoa precisa ter TODAS as tags selecionadas nos seus interesses
- `syncVersion` como dep dos useMemos
- Excluir o próprio user da lista (não faz sentido ver a si mesmo)

### 2. Hook `usePessoa.js` — perfil de uma pessoa

**Arquivo:** `client/src/hooks/usePessoa.js`

```
usePessoa(personId) retorna:
  pessoa       — dados completos (name, bio, contacts, interests)
```

Lógica:
- Query item pelo id, parse content
- `syncVersion` como dep
- **Sem query de rodas** — Rodas é Etapa 9, não existem dados ainda. Seção "Participa de" fica como placeholder na UI ("em breve").

### 3. Hook `useChat.js` — mensagens 1:1

**Arquivo:** `client/src/hooks/useChat.js`

```
useChat(otherPersonId) retorna:
  messages     — lista de mensagens ordenadas por created_at
  sendMessage  — fn(text) → cria Item(message) + Edge(sent_to)
  otherPerson  — dados da outra pessoa (name, emoji)
```

Lógica de mensagens:
- Mensagem = `Item { type: 'message', content: { text }, creator_id: me }`
- Edge `sent_to`: `source_id = mensagem.id, target_id = outra_pessoa.id`
- **Conversa não é um item separado.** Identificar conversa pelas edges: "mensagens entre A e B" = mensagens cujas edges `sent_to` apontam pra B (criadas por A) + edges `sent_to` que apontam pra A (criadas por B).
- Query: `SELECT i.* FROM items i JOIN edges e ON e.source_id = i.id WHERE i.type='message' AND e.relation='sent_to' AND ((i.creator_id = :me AND e.target_id = :other) OR (i.creator_id = :other AND e.target_id = :me)) ORDER BY i.created_at`
- `sendMessage`: mutate create item + mutate create edge + `setVersion(v => v + 1)` + schedulePush (ver tradeoff em "Decisões v1")

**Reatividade local:** Mesmo padrão da Agenda — `version` local (state) + `syncVersion` (context) como deps dos useMemos. `sendMessage` faz `setVersion(v => v + 1)` para que a mensagem apareça instantaneamente na UI, mesmo offline. `schedulePush()` envia ao server quando houver rede.

### 4. Hook `useConversas.js` — lista de conversas

**Arquivo:** `client/src/hooks/useConversas.js`

```
useConversas() retorna:
  conversations — [{personId, name, lastMessage, lastTime}]
```

Lógica (sempre via JOIN edges `sent_to` — nunca query mensagens sem edge):
- Query: `SELECT i.*, e.target_id FROM items i JOIN edges e ON e.source_id = i.id AND e.relation = 'authored' WHERE i.type = 'message' AND (i.creator_id = :me OR e.target_id = :me)`
- Para cada mensagem, derivar o interlocutor:
  - Se `creator_id = me` → interlocutor = `edge.target_id`
  - Se `creator_id != me` → interlocutor = `creator_id`
- Agrupar por interlocutor, pegar última mensagem (MAX created_at) e timestamp
- Resolver nome do interlocutor (query person item)
- Ordenar por mais recente primeiro
- Unread implementado via Item(chat_seen) com ID determinístico `{personId}-chatseen-{otherPersonId}` e content `{ timestamp }`. Badge na tab Conversas e dot na navbar.

**Reatividade:** `version` local + `syncVersion` como deps, mesmo padrão dos outros hooks.

### 5. Página `Gente.jsx` — reescrever

**Arquivo:** `client/src/pages/Gente.jsx` (substituir placeholder)

Layout:
- `TopBar` com título "Gente" e sub "N participantes"
- Sub-tabs: "Pessoas" / "Conversas" (toggle com estado local `subTab`)
- **Tab Pessoas:**
  - Campo de busca com `Input` + ícone search
  - Tags selecionadas como chips removíveis abaixo do input
  - Dropdown de sugestões de tags (filtrado pelo texto digitado)
  - Lista de `PersonCard` (cada um clicável → `/gente/:id`)
- **Tab Conversas:**
  - Lista de `ConversationRow` (cada um clicável → `/chat/:personId`)
  - Estado vazio: "Nenhuma conversa ainda"

### 6. Componente `PersonCard.jsx`

**Arquivo:** `client/src/components/gente/PersonCard.jsx`

Props: `{ person }` (id, name, bio, interests)
- Flex row: Avatar(38) | div[name(bold), interests joined by " · " (muted 12px)] | chevron ›
- Clickable → `navigate(/gente/${person.id})`

### 7. Componente `ConversationRow.jsx`

**Arquivo:** `client/src/components/gente/ConversationRow.jsx`

Props: `{ conversation }` (personId, name, lastMessage, lastTime)
- Flex row: Avatar(38) | div[name(bold 15px), lastMessage(14px truncated muted)] | time(12px ink-light)
- Clickable → `navigate(/chat/${conversation.personId})`

### 8. Página `Pessoa.jsx` — perfil de outra pessoa

**Arquivo:** `client/src/pages/Pessoa.jsx`

Layout:
- `BackButton to="/gente" label="Gente"`
- Avatar grande (80px) centralizado
- Nome (serif 22px) + Bio (14px muted)
- Tags de interesse (chips leaf-bg)
- `Button` "Enviar mensagem" → navega pra `/chat/:id`
- Seção contatos: email (se existir), telefone, links
- Seção "Participa de" — placeholder: "Rodas em breve" (implementar na Etapa 9)

### 9. Página `Chat.jsx` — conversa 1:1

**Arquivo:** `client/src/pages/Chat.jsx`

Layout:
- Header: BackButton + Avatar(28) + nome da pessoa
- Lista de mensagens (flex col, scroll to bottom)
  - Bolhas: fundo soil pra "eu", fundo white/sand pra "outro"
  - Timestamp discreto (12px muted)
- Input bar no bottom: input text + botão send (circle soil)

### 10. Rotas novas no App.jsx

Adicionar dentro do `<Route element={<AppShell />}>`:
```
<Route path="/gente/:personId" element={<Pessoa />} />
<Route path="/chat/:personId" element={<Chat />} />
```

### 11. CSS Modules

Criar:
- `client/src/pages/Gente.module.css`
- `client/src/pages/Pessoa.module.css`
- `client/src/pages/Chat.module.css`
- `client/src/components/gente/PersonCard.module.css`
- `client/src/components/gente/ConversationRow.module.css`

Padrão: usar tokens CSS existentes (`var(--soil)`, `var(--sand)`, etc), sem inline styles.

### 12. Ajustes no server (bootstrap/pull)

**Arquivos:** `server/src/routes/items.js`, `server/src/routes/sync.js`

- Bootstrap: remover strip de `contacts: {}` em persons que não são o token
- Bootstrap: remover exclusão de `item.type === 'message'` (device novo precisa receber histórico de chat)
- Pull: remover sanitização de contacts em ops de type person
- **Remover filtro de edges `sent_to`** no pull e bootstrap (adicionado na Etapa 5 review). Com a decisão v1 de não filtrar mensagens, esse filtro bloqueia sync legítimo de chat — `source_id` é o message.id, não um person.id, então a checagem `source_id !== token` falha pra toda mensagem.

### 13. Nav.jsx — `/chat/*` como tab Gente

**Arquivo:** `client/src/components/layout/Nav.jsx`

O Nav precisa reconhecer `/gente/*` e `/chat/*` como pertencentes à tab Gente. Sem isso, entrar no chat deixa a navbar sem tab ativa.

## Ordem de execução

1. Ajustes server (item 12) — desbloqueia contatos e messages no sync
2. Nav.jsx (item 13) — `/chat/*` ativa tab Gente
3. `useGente.js` + `usePessoa.js` + `useConversas.js` + `useChat.js`
4. `PersonCard.jsx` + CSS
5. `ConversationRow.jsx` + CSS
6. `Gente.jsx` (reescrever) + CSS
7. `Pessoa.jsx` + CSS
8. `Chat.jsx` + CSS
9. Rotas em `App.jsx`

## Pré-condição de teste

Seed de dados: `node scripts/seed-activities.js --force` cria 6 pessoas de teste (Marina, João, Ana, Carlos, Gabi, Dani) com perfis completos, interesses variados, e passphrases conhecidas. Sem rodar o seed, a lista de pessoas fica vazia.

Passphrases de teste: `ipê·tucano` (Marina), `aroeira·sabiá` (João), `buriti·capivara` (Ana), `jatobá·quati` (Carlos), `mandacaru·arara` (Gabi), `pequi·coruja` (Dani).

## Verificação

1. `npm run build -w client` — build limpo
2. `npm run dev` — abrir app
3. Tab Gente: ver lista das 5 pessoas de teste (6 no seed menos o logado)
4. Busca por nome: digitar "mar" → aparece Marina
5. Busca por interesse: digitar "agro" → aparece quem tem "agroecologia"
6. Filtro por tag: clicar "agroecologia" → Marina + Carlos
7. Clicar numa pessoa → tela Pessoa com dados, interesses, contatos
8. Botão "Enviar mensagem" → tela Chat
9. Enviar mensagem → bolha aparece, sync dispara (SyncIndicator: pending → spinner → idle)
10. Tab Conversas → conversa aparece com última mensagem
11. `/chat/:id` mantém tab Gente ativa na navbar
12. Teste offline: enviar mensagem sem rede → mensagem aparece local → reconectar → sync entrega
13. Logar com outra conta → mensagem recebida aparece após sync/bootstrap
