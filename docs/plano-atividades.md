# Plano — Fase 2: Criar/Editar Atividades

## Contexto

Hoje atividades só existem via seed. Nenhuma UI permite criar ou editar. A Fase 2 (plano-v1-pontos.md §2, itens 1-3) pede:
1. Telas de criar (`/atividade/nova`) e editar (`/atividade/:id/editar`)
2. Relação `presents` (person→activity) — criador gerencia apresentadores (criador NÃO é apresentador automaticamente)
3. Permissões server-side: só criador/apresentador edita (são papéis distintos)

**Fora de escopo**: itens 4-5 da Fase 2 (compartilhamento em conversas, composer em rodas).

---

## Passo 1 — Relação `presents` em `shared/relations.js`

Adicionar `PRESENTS: 'presents'` ao objeto `Relation`.

---

## Passo 2 — Permissões no servidor (`server/src/sync/permissions.js`)

### 2a. Helper `getActivityPresenterIds(db, activityId)`
Query: `SELECT source_id FROM edges WHERE relation = 'presents' AND target_id = ?`

### 2b. Update de activity aceita apresentadores
No bloco `items update/delete` (L225-259), adicionar branch **antes** do fallback genérico:
```
else if (op.type === 'update' && item.type === 'activity') →
  checar creator_id OU presenterIds.includes(tokenPersonId)
```

### 2c. Validação de edge `presents` (create + delete)
- **Create**: source deve ser person existente, target deve ser activity existente. Só o **creator** da activity ou um **presenter existente** pode adicionar novos presenters.
- **Delete**: só o **creator** da activity ou um **presenter existente** pode remover. (Apresentador pode remover a si mesmo.)

### 2d. `validateActivityContent(content, { allowPartial })`
- `title` obrigatório (string não-vazia) em create; em update parcial validar só quando o campo `title` vier no payload
- `day` obrigatório em create (string não-vazia); validar quando presente em update
- `description`, `time_start`, `time_end`, `space_id` opcionais (strings ou null)
- Wired no create (type === 'activity') e update (item.type === 'activity')

**IMPORTANTE**: o sistema de mutação (`mutate.js` / `apply.js`) substitui `content` por inteiro, não faz merge. O hook `updateActivity` (Passo 3) DEVE ler o content atual e mergear antes de enviar a op. O validator server-side aceita patch parcial sem `title`, mas ainda valida `title` quando o campo é enviado.

### 2e. Validação de edge `located_at` (create + delete)
- **Create**: source deve ser activity existente, só creator/presenter pode setar. Target deve ser space existente.
- **Delete**: só creator/presenter da activity (source) pode remover. Sem isso, qualquer user poderia deletar o edge de localização.

---

## Passo 3 — Hook `useAtividadeForm` (novo)

**Arquivo**: `client/src/hooks/useAtividadeForm.js`

Recebe `activityId` opcional (null = modo criação).

**Retorna**:
- `activity` — dados parseados (null se criando)
- `canEdit` — isCreator || isPresenter
- `presenters` — `[{ id, name, avatar_emoji }]`
- `spaces` — `[{ id, name }]` para dropdown
- `allPeople` — para busca de apresentadores (edit)
- `createActivity({ title, description, day, time_start, time_end, space_id })` → activityId
- `updateActivity({ title, description, day, time_start, time_end, space_id })` → `{ ok, reason? }`
- `addPresenter(personId)` / `removePresenter(personId)`

**`createActivity`** sequência:
1. `mutate()` create item (type: 'activity', creator_id: personId)
2. Se space_id: create edge `located_at` (activity→space)
3. Create edge `interested_in` (person→activity) — criador automaticamente interessado
4. `bumpSyncVersion()` + `schedulePush()`
5. **NÃO cria edge `presents`** — criador tem permissão via `creator_id`, não precisa ser apresentador

**`updateActivity`** sequência:
1. Guard `canEdit`
2. **Ler content atual do DB e mergear** com novos campos (`mutate` substitui content inteiro, não faz patch)
3. Se space_id mudou: delete `located_at` antigo + create novo (se não-null)
4. `mutate()` update item com content completo mergeado
5. `bumpSyncVersion()` + `schedulePush()`

---

## Passo 4 — Página `NovaAtividade`

**Arquivo novo**: `client/src/pages/NovaAtividade.jsx`

**Sem CSS module novo** — reutilizar `NovaRoda.module.css` (pattern já usado por EditarRoda.jsx: `import s from './NovaRoda.module.css'`). Classes existentes cobrem: `.page`, `.scroll`, `.title`, `.sub`, `.block`, `.label`, `.optional`, `.input`, `.textarea`, `.submit`, `.error`. Adicionar classes novas necessárias (`.dayPills`, `.dayPill`, `.dayPillOn`, `.timeRow`, `.timeInput`, `.select`) ao `NovaRoda.module.css`.

**Campos do formulário**:
| Campo | Tipo | Obrigatório |
|---|---|---|
| Título | input text | Sim |
| Descrição | textarea | Não |
| Dia | day pills (Days[]) | Sim (default: TodayKey) |
| Horário início/fim | input type="time" | Não |
| Local | select (spaces) | Não |

**Pattern**: segue NovaRoda.jsx — BackButton, useState por campo, validação inline, submit chama `createActivity()`, navega para `/atividade/${id}`.

---

## Passo 5 — Página `EditarAtividade`

**Arquivo novo**: `client/src/pages/EditarAtividade.jsx`
**CSS**: reutiliza `NovaRoda.module.css` (mesmo que NovaAtividade). Chips de apresentadores reutilizam `.tagChip`/`.tagRemove`. Busca de pessoas reutiliza `.tagSuggestions`/`.tagSuggestion`.

**Diferenças de NovaAtividade**:
- `useParams()` para pegar `:id`
- `useAtividadeForm(id)` com activityId
- `useEffect` para hidratar estado do formulário (pattern de EditarRoda L145-163)
- Guard de permissão: se `!canEdit`, mostra mensagem de erro
- Submit chama `updateActivity()`, botão "Salvar alterações" (ícone check)
- **Seção de apresentadores** no final do form:
  - Lista de apresentadores atuais (avatar + nome + botão X para remover)
  - Input de busca para adicionar (dropdown com pessoas filtradas)
  - Criador não pode ser removido da lista

---

## Passo 6 — Rotas em `App.jsx`

Adicionar imports e rotas **antes** da rota `/atividade/:id`:

```jsx
<Route path="/atividade/nova" element={<NovaAtividade />} />
<Route path="/atividade/:id/editar" element={<EditarAtividade />} />
<Route path="/atividade/:id" element={<Atividade />} />
```

Ordem é crítica: `/atividade/nova` antes de `:id` para não capturar "nova" como ID.

---

## Passo 7 — Botão editar + apresentadores em `Atividade.jsx`

- Expandir `useAtividade` em `useAgenda.js` para retornar `canEdit`, `creatorId`, `presenters[]`
- Query adicional: `SELECT source_id FROM edges WHERE target_id = ? AND relation = 'presents'`
- Botão de edição (ícone lápis) ao lado do título, visível só quando `canEdit`
- Seção "Apresentadores" acima dos "Interessados", mostrando avatar + nome (se houver apresentadores)
- Criador aparece como "Criado por [nome]" (sem ser listado como apresentador)

**Sem entry point na Agenda por agora** — criar atividade só via URL direta `/atividade/nova` (conforme spec: "mesmo sem botão no menu").

---

## Passo 8 — Seed: backfill de apresentadores (obrigatório)

**Problema**: atividades do seed têm `creator_id='seed'` — nenhum user real pode editá-las nem adicionar apresentadores sem o backfill.

No `scripts/seed-activities.js`:
- Trocar `creator_id` das atividades de `'seed'` para o `person_id` do user de teste correspondente (ex: Marina para atividades de agroecologia, Carlos para compostagem etc.)
- Isso é mais limpo que criar edges `presents` extras — o criador já tem permissão via `creator_id`
- Opcionalmente, criar edges `presents` para 2-3 atividades para testar o fluxo de apresentadores

---

## Decisões tomadas

- **Criador ≠ apresentador**: criador tem permissão via `creator_id`, não é adicionado como presenter
- **Sem entry point na Agenda**: criar atividade só acessível via URL `/atividade/nova`
- **Apresentadores só na edição**: formulário de criação é simples (sem busca de co-apresentadores)
- **Sem CSS module novo**: reutilizar `NovaRoda.module.css` com classes adicionais
- **Content merge obrigatório**: `updateActivity` lê e mergeia content antes de enviar (mutate substitui inteiro)
- **Validar `day`**: campo obrigatório na validação server-side (create e update)
- **Delete de `located_at` protegido**: só creator/presenter pode remover edge de localização

## Ordem de execução

```
1. shared/relations.js (PRESENTS)
2. server/permissions.js (helper + validações)
3. client/hooks/useAtividadeForm.js (hook novo)
4. client/pages/NovaAtividade.jsx + classes em NovaRoda.module.css
5. client/pages/EditarAtividade.jsx
6. client/App.jsx (rotas)
7. client/hooks/useAgenda.js + Atividade.jsx (canEdit, botão editar, apresentadores)
8. scripts/seed-activities.js (backfill creator_id)
```

## Arquivos tocados

| Arquivo | Ação |
|---|---|
| `shared/relations.js` | +1 linha (PRESENTS) |
| `server/src/sync/permissions.js` | +helper, +3 blocos validação, +validateActivityContent |
| `client/src/hooks/useAtividadeForm.js` | **novo** — hook de mutação |
| `client/src/pages/NovaAtividade.jsx` | **novo** — formulário de criação |
| `client/src/pages/EditarAtividade.jsx` | **novo** — formulário de edição + apresentadores |
| `client/src/pages/NovaRoda.module.css` | +classes para atividade (dayPills, timeRow, select) |
| `client/src/App.jsx` | +2 rotas, +2 imports |
| `client/src/hooks/useAgenda.js` | expandir useAtividade com canEdit/presenters |
| `client/src/pages/Atividade.jsx` | +botão editar, +seção apresentadores, +criador |
| `client/src/pages/Atividade.module.css` | +classes editBtn, presenters |
| `scripts/seed-activities.js` | trocar creator_id de 'seed' → person_id real |

## Verificação

1. Criar atividade: navegar a `/atividade/nova` → preencher → submit → ver na agenda do dia correto
2. Editar (criador): detalhe → botão editar → mudar campos → salvar → verificar mudanças
3. Editar (apresentador): adicionar apresentador → logar como esse user → verificar botão editar e permissão
4. Rejeição (terceiro): logar como user sem relação → verificar ausência do botão → tentar URL direta → ver mensagem de erro
5. Rejeição server-side: op de update por não-autorizado → verificar rejeição
6. Gerenciar apresentadores: adicionar/remover na tela de edição → verificar sync
7. Trocar local: editar atividade mudando space → verificar edge located_at atualizado
8. Sync round-trip: criar em um device → pull em outro → verificar atividade + edges
