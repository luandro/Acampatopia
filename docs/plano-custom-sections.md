# Plano: Seções Customizadas (Custom Sections)

## Contexto

As Rodas já suportam `custom_tabs` como stub (placeholder). Queremos transformar isso num sistema real de seções customizadas com dois tipos: **Caixa** (itens estruturados com schema de campos) e **Página** (conteúdo em blocos editáveis com referências inline). A seção de links existente vira um preset de Caixa. Inspirado nos portais do Fractopia.

**Decisões fechadas:**
- Dois tipos de seção customizada: `caixa` (form builder) e `pagina` (blocos editáveis)
- Links convertida para preset de caixa (seed atualizado, sem migração)
- Caixa: visualização de detalhes configurável por seção (`drawer` ou `inline`)
- Caixa: 8 tipos de campo: `text`, `longtext`, `url`, `select`, `number`, `image`, `date`, `checkbox`
- Página: blocos simples (parágrafo, cabeçalho, lista) + referências inline como cards (estilo AnyType)
- Página: quem edita respeita `section_write_policy` da seção
- Permissões caixa: criador edita/deleta próprio item, admin da roda pode deletar qualquer um

---

## Decisão arquitetural: Shapes como entidades separadas

### Decisão

Definições de tipo (shapes) são **items separados** no banco (`type: 'custom:shape'`), não embutidas no `custom_tabs` do node. Entries (`type: 'custom:entry'`) referenciam sua shape via `shape_id` no content. Shapes são **globais e reusáveis** entre rodas.

### Motivação (web semântica)

O modelo Fractopia segue o princípio "tudo é nó, tudo é link" (ver `docs/modelo-dados.md`). Assim como `person`, `post`, `node` são items no grafo, a definição de um tipo customizado também deve ser um item. Isso mantém a consistência do modelo e permite conversão direta pra RDF:

```turtle
<shape-receitas>  rdf:type           lab:custom:shape .
<shape-receitas>  lab:name           "Receita" .
<shape-receitas>  lab:fields         [...] .

<entry-abc>       rdf:type           lab:custom:entry .
<entry-abc>       lab:shape          <shape-receitas> .
<entry-abc>       lab:titulo         "Bolo de cenoura" .
```

### Compromisso pragmático (protótipo)

**O campo `type` na tabela `items` é fixo**: `'custom:shape'` e `'custom:entry'`. Decidimos NÃO usar o ID da shape como tipo dinâmico (ex: `type = 'shape-receitas-abc'`) porque:

1. `ItemType` é um enum fixo usado em validações (permissions.js), bootstrap, pull, seed. Torná-lo dinâmico exigiria refatorar toda a pipeline.
2. Performance é idêntica em ambos os casos (~3k items, SQLite, <1ms).
3. O `shape_id` no content cumpre o papel semântico. Na conversão RDF futura, `shape_id` vira `rdf:type` ou `lab:instanceOf`.

**Caminho futuro**: quando/se migrarmos pra Solid/Linked Data, o tipo dinâmico pode ser adotado (type = shape_id) sem perda de dados — é só um remapeamento.

---

## Modelo de Dados

### Shape (`type: 'custom:shape'`) — definição de tipo

Shape para caixa:
```json
{
  "id": "shape-receitas-abc",
  "type": "custom:shape",
  "creator_id": "person-marina",
  "content": {
    "name": "Receita",
    "section_type": "caixa",
    "display": "drawer",
    "fields": [
      { "key": "titulo", "label": "Título", "type": "text", "primary": true, "card": true },
      { "key": "ingredientes", "label": "Ingredientes", "type": "longtext", "card": false },
      { "key": "link", "label": "Link", "type": "url", "card": true },
      { "key": "dificuldade", "label": "Dificuldade", "type": "select", "options": ["fácil", "médio", "difícil"], "card": true }
    ]
  }
}
```

Shape built-in para página:
```json
{
  "id": "shape-page",
  "type": "custom:shape",
  "creator_id": "seed",
  "content": {
    "name": "Página",
    "section_type": "pagina",
    "block_types": ["paragraph", "heading", "list", "reference"]
  }
}
```

- `section_type`: `"caixa"` ou `"pagina"`
- `display`: só para caixa — `"drawer"` (default) ou `"inline"`
- `fields`: só para caixa — array de definições de campo
- `primary`: campo que aparece como título do card (max 1, fallback = primeiro text)
- `card`: se aparece no card da lista (true) ou só nos detalhes (false)
- `block_types`: só para página — tipos de bloco permitidos
- Shape é global e reusável. Qualquer node pode referenciar qualquer shape.

### custom_tabs (no content do node) — agora referencia shapes

```json
{
  "custom_tabs": [
    {
      "id": "custom:receitas",
      "label": "Receitas",
      "shape_id": "shape-receitas-abc"
    },
    {
      "id": "custom:home",
      "label": "Início",
      "shape_id": "shape-page"
    }
  ]
}
```

- `shape_id`: ID da shape que define o tipo/schema desta seção
- Sem `fields`, `display`, `section_type` inline — tudo vem da shape
- O hook busca a shape pelo ID pra saber como renderizar

### Entry (`type: 'custom:entry'`) — instância de uma shape

Entry de caixa:
```json
{
  "id": "entry-bolo-xyz",
  "type": "custom:entry",
  "creator_id": "person-marina",
  "content": {
    "shape_id": "shape-receitas-abc",
    "section_id": "custom:receitas",
    "values": { "titulo": "Bolo", "ingredientes": "...", "link": "https://...", "dificuldade": "fácil" }
  }
}
```

Edge: `child_of` (entry.id → node.id) — mesmo padrão dos links atuais.

### Blocos da Página (entries individuais — CRDT-like)

Cada bloco da página é um `custom:entry` separado, com `child_of` edge pro node. Isso permite edição colaborativa por bloco sem conflito (LWW por bloco, não por página inteira).

```json
// Parágrafo
{ "type": "custom:entry", "content": { "shape_id": "shape-page", "section_id": "custom:home", "block_type": "paragraph", "text": "Aqui compartilhamos...", "position": 1000 } }

// Cabeçalho
{ "type": "custom:entry", "content": { "shape_id": "shape-page", "section_id": "custom:home", "block_type": "heading", "text": "Bem-vindos!", "position": 0 } }

// Lista
{ "type": "custom:entry", "content": { "shape_id": "shape-page", "section_id": "custom:home", "block_type": "list", "items": ["Trazer luvas", "Chegar 15min antes"], "position": 2000 } }

// Referência (card inline de item do app)
{ "type": "custom:entry", "content": { "shape_id": "shape-page", "section_id": "custom:home", "block_type": "reference", "target_id": "activity-123", "position": 3000 } }
```

- Cada bloco tem `position` (espaçado: 1000, 2000, 3000...) para ordenação
- `block_type`: `paragraph`, `heading`, `list`, `reference`
- Adicionar bloco = criar entry + child_of edge
- Editar bloco = update do entry específico (LWW por bloco)
- Deletar bloco = soft delete do entry
- Reordenar = update de `position` nos blocos movidos

### Preset "Links" (shape de caixa)

Shape:
```json
{
  "id": "shape-links",
  "type": "custom:shape",
  "creator_id": "seed",
  "content": {
    "name": "Link",
    "section_type": "caixa",
    "display": "inline",
    "fields": [
      { "key": "url", "label": "URL", "type": "url", "primary": true, "card": true },
      { "key": "title", "label": "Título", "type": "text", "card": true },
      { "key": "description", "label": "Descrição", "type": "longtext", "card": true }
    ]
  }
}
```

Referência no custom_tab:
```json
{ "id": "custom:links", "label": "Links", "shape_id": "shape-links" }
```

### Diagrama do grafo (novos tipos)

```
🔷 CUSTOM:SHAPE (definição de tipo)
  (item standalone — sem edges obrigatórios)

📦 CUSTOM:ENTRY (instância)
  ├──child_of───────────▶ 🔵 Node       "Entry child_of Roda Agroecologia"
  └──content.shape_id────▶ 🔷 Shape      (referência semântica, não edge)
```

---

## Fases de Implementação

### Fase 1 — Tipos e validação server-side

**`shared/types.js`**
- Adicionar em `ItemType`:
  ```js
  CUSTOM_SHAPE: 'custom:shape',
  CUSTOM_ENTRY: 'custom:entry',
  ```

**`server/src/sync/permissions.js`**
- Nova `validateShapeContent(content)`:
  - `name` deve ser string não-vazia
  - `section_type` deve ser `'caixa'` ou `'pagina'`
  - Se caixa: `fields` deve ser array, cada field com `key` string e `type` string
  - Se página: `block_types` deve ser array de strings (opcional, fallback pra defaults)
- Nova `validateEntryContent(content, { allowPartial })`:
  - `shape_id` deve ser string não-vazia
  - `section_id` deve ser string `custom:*`
  - Se tem `values`: deve ser objeto plain
  - Se tem `block_type`: deve ser string
  - Validação loose — não checa contra schema da shape
- Inserir chamadas nos blocos `create` (~linha 209) e `update` (~linha 247) para `custom:shape` e `custom:entry`
- Atualizar whitelist de `child_of` (linha 334): `['link', 'note', 'custom:entry']`
- No bloco `child_of`: adicionar check de `section_write_policy` para `custom:entry` — extrair `section_id` do content do source, verificar se a política da seção permite escrita

### Fase 2 — Remover seção de links built-in

**`client/src/hooks/useRodaLinks.js`** → deletar

**`client/src/pages/RodaDetalhe.jsx`**
- Remover import de `useRodaLinks`, estado/lógica de linkForm, bloco `{tab === 'links' && ...}` (linhas 654-705)
- Remover estados: `showLinkForm`, `linkUrl`, `linkTitle`, `linkDescription`
- Remover handler: `handleAddLink`
- Remover `linksWritePolicy`, `canWriteLinks`

**`client/src/pages/NovaRoda.jsx`** e **`EditarRoda.jsx`**
- Remover "links" como opção built-in de `SECTION_OPTIONS`
- Remover de `DEFAULT_SECTIONS` e `DISABLED_CREATE_SECTIONS`

**`scripts/seed-activities.js`**
- Nodes: trocar `"links"` por `"custom:links"` em sections, adicionar custom_tabs com `shape_id`
- Link items: trocar `type: 'link'` por `type: 'custom:entry'` com `{ shape_id, section_id, values }`
- Adicionar shape "Links" como item no seed (`shape-links`)

### Fase 3 — Hook `useRodaCustomSection` (para Caixa)

**Novo: `client/src/hooks/useRodaCustomSection.js`**

Seguir padrão de `useRodaLinks.js`:

```js
export function useRodaCustomSection(nodeId, sectionId, { canView, canWrite, isAdmin }) {
  // 1. Buscar shape_id do custom_tab do node (via queryOne no node + parse custom_tabs)
  // 2. Buscar shape item pelo shape_id (queryOne WHERE type='custom:shape')
  // 3. Query entries: items type='custom:entry' + child_of edge + json_extract section_id
  // Returns: { entries, shape, addEntry, updateEntry, deleteEntry }
}
```

- `addEntry(values)`: cria item `custom:entry` com `{ shape_id, section_id, values }` + edge `child_of`
- `updateEntry(entryId, values)`: update do content (verifica creator_id)
- `deleteEntry(entryId)`: soft delete (verifica creator_id ou isAdmin)

### Fase 4 — Hook `useRodaPage` (para Página)

**Novo: `client/src/hooks/useRodaPage.js`**

```js
export function useRodaPage(nodeId, sectionId, { canView, canWrite, isAdmin }) {
  // Query: entries type='custom:entry' + child_of edge + json_extract section_id, ORDER BY position
  // Para blocos 'reference': buscar items referenciados (queryAll com target_ids)
  // Returns: { blocks, refItems, addBlock, updateBlock, deleteBlock, moveBlock }
}
```

- `blocks`: array de entries ordenados por `position`
- `refItems`: mapa `{ [targetId]: { id, type, content } }` dos items referenciados
- `addBlock(blockType, data, afterPosition)`: cria entry com `{ shape_id: 'shape-page', section_id, block_type, position, ... }` + edge `child_of`
- `updateBlock(blockId, newData)`: update (verifica creator ou isAdmin)
- `deleteBlock(blockId)`: soft delete (verifica creator ou isAdmin)
- `moveBlock(blockId, newPosition)`: update de position

### Fase 5 — Componentes Caixa

**Novo diretório: `client/src/components/custom-section/`**

#### `EntryCard.jsx` + `.module.css`
- Recebe `entry` (parsed) e `shape` (com fields)
- Campo `primary` como título, campos `card: true` como linhas abaixo
- Renderização por tipo de campo (url=link clicável, image=thumbnail, select=badge, etc.)
- Modo expandido (inline): mostra todos os campos
- Botões editar/deletar para criador/admin

#### `EntryForm.jsx` + `.module.css`
- Recebe `shape` (com fields) — gera inputs dinâmicos por tipo
- text→input, longtext→textarea, url→input[url], number→input[number], date→input[date], image→input[url]+preview, select→pills/radio, checkbox→toggle
- Campo primary obrigatório, demais opcionais

#### `EntryDrawer.jsx` + `.module.css`
- Slide-up 90vh, todos os campos formatados, botão fechar, editar/deletar
- Pode entrar em modo edição (EntryForm dentro do drawer)

#### `CaixaTab.jsx` + `.module.css`
- Container: lista de EntryCard + botão "Adicionar" → EntryForm
- Orquestra display mode (drawer vs inline) — lido da shape

### Fase 6 — Componentes Página

#### `ReferenceBlock.jsx` + `.module.css`
- Card inline para referências dentro da página
- Maior que ReferenceChip — mostra mais info (título, tipo, subtítulo)
- Reutiliza `TYPE_ICON`/`TYPE_ROUTE` de ReferenceChip (`client/src/components/registros/ReferenceChip.jsx`)
- Clicável, navega para o item

#### `PageBlock.jsx` + `.module.css`
- Componente único que renderiza um bloco em modo leitura ou edição
- **Modo leitura** (por tipo):
  - Parágrafo: texto com quebras de linha
  - Cabeçalho: texto em `<h3>` com estilo do app
  - Lista: `<ul>` estilizada
  - Referência: `ReferenceBlock` clicável (card inline)
- **Modo edição** (por tipo):
  - Parágrafo: textarea auto-resize
  - Cabeçalho: input com fonte maior/bold
  - Lista: inputs por item com +/- botões
  - Referência: picker inline (reutiliza `useReferencePicker`)
- Cada bloco salva individualmente (onBlur ou botão check) — sem "salvar tudo"
- Controles: setas ▲▼ para reordenar, botão × para deletar, indicador de tipo

#### `PaginaTab.jsx` + `.module.css`
- Container que orquestra a página:
  - Lista de `PageBlock` ordenados por position
  - Botão "+" entre blocos para inserir novo (mostra menu: parágrafo, cabeçalho, lista, referência)
  - Se não tem blocos e canWrite: estado vazio com sugestão "Comece adicionando conteúdo"
  - Cada bloco editável inline (clica pra editar, blur pra salvar) — sem modo global de leitura/edição
  - Blocos não-editáveis para quem não tem permissão (renderizam read-only)

### Fase 7 — Integração nas páginas

**`client/src/pages/RodaDetalhe.jsx`**
- Substituir stub de custom sections (linhas 707-711):
  ```jsx
  {tab.startsWith('custom:') && (() => {
    const tabDef = (node.customTabs || []).find(t => t.id === tab);
    if (!tabDef?.shapeId) return <div className={s.emptyState}>Seção sem tipo definido.</div>;
    // buscar shape via useRodaCustomSection/useRodaPage (shape vem do hook)
    // shape.content.section_type determina caixa vs página
    return shape?.content?.section_type === 'pagina'
      ? <PaginaTab nodeId={nodeId} sectionId={tab} canWrite={canWriteSection} isAdmin={isAdmin} />
      : <CaixaTab nodeId={nodeId} sectionId={tab} canWrite={canWriteSection} isAdmin={isAdmin} />;
  })()}
  ```

**`client/src/pages/EditarRoda.jsx`**
- No painel de config de seção customizada, substituir placeholder:
  - Se caixa: `FormBuilder` (edita a shape — campos, display mode)
  - Se página: "Conteúdo editável na roda" + config de write policy
- Estado `customSections` agora inclui `shapeId` (em vez de `fields`/`display` inline)
- `hydrateFromNode`: ler `shape_id` dos custom_tabs
- Submit: criar/atualizar shapes como items separados, gravar `shape_id` no custom_tab

**`client/src/pages/NovaRoda.jsx`**
- Habilitar criação de seções customizadas (remover disabled/error)
- Presets: "Em branco (Caixa)", "Links (Caixa)", "Página"
- Preset cria a shape correspondente + configura custom_tab com shape_id
- Submit: criar shapes + node numa transação (mutate sequencial)

### Fase 8 — FormBuilder (config de Caixa)

**`client/src/components/custom-section/FormBuilder.jsx` + `.module.css`**
- Edita os fields da **shape** (não do custom_tab)
- Lista de campos com: label input, tipo dropdown, card toggle, primary radio, botão deletar
- Reordenar com setas ▲▼
- Para select: input de opções separadas por vírgula
- Display mode toggle (drawer/inline) no topo
- Retorna o draft da shape pro componente pai (EditarRoda/NovaRoda) gravar

### Fase 9 — Sanitização

**`client/src/hooks/useRodaBase.js`**
- Atualizar `sanitizeCustomTabs` para preservar `shapeId`:
  ```js
  .map(tab => ({
    id: ..., label: ...,
    shapeId: typeof tab?.shape_id === 'string' ? tab.shape_id : '',
  }))
  .filter(tab => tab.id.startsWith('custom:') && tab.label.length > 0 && tab.shapeId)
  ```

**`server/src/sync/permissions.js`**
- Em `validateNodeContent`, validar loosely `custom_tabs[].shape_id` (deve ser string se presente)
- Não validar se shape existe (pode estar em outro device, chega via sync)

### Fase 10 — Seed e testes

**`scripts/seed-activities.js`**
- Inserir shapes built-in: `shape-links` (preset links) e `shape-page` (blocos de página)
- Converter links existentes para `custom:entry` com `shape_id: 'shape-links'`
- Adicionar 1 shape "Receitas" + 1 node com seção caixa (2-3 entries de exemplo)
- Adicionar 1 node com seção "Início" (página, com 3-4 entries de bloco: heading + parágrafo + referência)

**Teste manual:**
1. Caixa: criar entry, expandir/drawer, editar, deletar
2. Página: adicionar blocos (parágrafo, cabeçalho, lista, referência), editar inline, reordenar, deletar
3. FormBuilder: adicionar/remover campos, mudar tipos
4. Presets: criar roda com preset Links
5. Sync: verificar que entries e páginas sincronizam (duas abas)
6. Permissões: verificar write policy por seção

---

## Arquivos Críticos

| Arquivo | Ação |
|---------|------|
| `shared/types.js` | Adicionar `CUSTOM_SHAPE`, `CUSTOM_ENTRY` |
| `server/src/sync/permissions.js` | Validação shape + entry + child_of + section_write_policy |
| `client/src/hooks/useRodaLinks.js` | **Deletar** |
| `client/src/hooks/useRodaCustomSection.js` | **Novo** — hook caixa (busca shape + entries) |
| `client/src/hooks/useRodaPage.js` | **Novo** — hook página (busca shape-page + blocos) |
| `client/src/hooks/useRodaBase.js` | Sanitização de shapeId em customTabs |
| `client/src/hooks/useReferencePicker.js` | Reutilizar para inserir refs na página |
| `client/src/components/custom-section/EntryCard.jsx` | **Novo** |
| `client/src/components/custom-section/EntryForm.jsx` | **Novo** |
| `client/src/components/custom-section/EntryDrawer.jsx` | **Novo** |
| `client/src/components/custom-section/CaixaTab.jsx` | **Novo** |
| `client/src/components/custom-section/FormBuilder.jsx` | **Novo** |
| `client/src/components/custom-section/ReferenceBlock.jsx` | **Novo** |
| `client/src/components/custom-section/PageBlock.jsx` | **Novo** |
| `client/src/components/custom-section/PaginaTab.jsx` | **Novo** |
| `client/src/pages/RodaDetalhe.jsx` | Remover links built-in, integrar CaixaTab/PaginaTab |
| `client/src/pages/EditarRoda.jsx` | Integrar FormBuilder, shape creation/update |
| `client/src/pages/NovaRoda.jsx` | Habilitar custom sections + presets + shape creation |
| `scripts/seed-activities.js` | Shapes + entries + converter links |
| `docs/modelo-dados.md` | Documentar custom:shape e custom:entry |
| `client/src/components/registros/ReferenceChip.jsx` | Referência para TYPE_ICON/TYPE_ROUTE |

## Notas de Design

- **Shape como entidade**: a definição de tipo é um item no banco, reusável entre rodas. Segue a filosofia Fractopia "tudo é nó".
- **Tipo fixo no SQL**: `type='custom:entry'` e `type='custom:shape'` são valores fixos no enum `ItemType`. A semântica real vem de `shape_id` no content. Decisão pragmática pro protótipo — documentada acima com caminho futuro pra tipo dinâmico.
- **Shape page built-in**: `shape-page` é criada pelo seed. Todas as seções de página referenciam essa shape. Garante consistência: todo entry tem shape.
- **Evolução de schema (caixa)**: entries antigas renderizam gracefully — mostra valores que existem, pula campos sem valor
- **Sem upload de imagem**: campo `image` usa URL externa
- **Página CRDT-like**: cada bloco é um entry independente. Edição simultânea de blocos diferentes = zero conflito.
- **Página sem modo global de edição**: cada bloco é editável individualmente (click-to-edit, auto-save no blur)
- **Position spacing**: blocos usam posições espaçadas (0, 1000, 2000...). Inserir entre dois blocos usa média. Se posições ficam muito próximas (< 1), renumerar todos os blocos da seção
- **Referências na página**: reutilizam `useReferencePicker` para busca e `ReferenceBlock` para exibição
