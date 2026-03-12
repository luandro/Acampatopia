# Plano: Seções Customizadas (Custom Sections) — v3

## Contexto

As Rodas já suportam `custom_tabs` como stub (placeholder). Queremos um sistema real de seções customizadas com dois tipos: **Caixa** (itens estruturados com schema de campos) e **Página** (conteúdo em blocos editáveis). A seção de links existente vira preset de Caixa. Página vira seção built-in (disponível como opção padrão, ao lado de Conversas/Registros/Atividades). Inspirado nos portais do Fractopia.

## Decisões fechadas

- Dois tipos de seção: `caixa` (form builder) e `pagina` (blocos editáveis)
- **Página é seção built-in**: aparece como opção ao lado de Conversas/Registros/Atividades, mas NÃO ativada por default em nova roda. Pode ter múltiplas instâncias com labels diferentes
- **Todas as seções podem ter labels customizados** — "Conversas" pode virar "Papo", "Registros" pode virar "Diário", etc.
- Links convertida para preset de caixa (seed atualizado, sem migração)
- Caixa: detalhe via **drawer** (slide-up com conteúdo completo, estilizado no tom do app)
- Caixa: display preferencial definido no shape (`list` ou `grid`), UI tem toggle pra alternar
- Caixa: 6 tipos de campo: `text`, `longtext`, `url`, `select`, `number`, `image`
- Longtext: opção `format: "pre"` pra preservar formatação (cifras, código) — mono, white-space pre-wrap. No FormBuilder aparece como toggle "Preservar formatação (cifras, código)" quando tipo é longtext
- Imagem: URL externa (sem upload no MVP, resolver depois)
- Página: blocos simples (parágrafo, cabeçalho, lista) + referências inline como cards
- Página: quem edita respeita `section_write_policy` da seção
- Permissões caixa: criador edita/deleta próprio item, admin da roda pode deletar qualquer um
- Permissões shape: só o `creator_id` da shape pode editá-la. Shapes são globais mas edição é restrita ao criador
- FormBuilder básico: label dos campos, tipo, aparece no card?, é título?, display mode (list/grid)
- Links legacy: `useRodaLinks` mantido como fallback até CaixaTab funcional (Sprint 3). Removido só quando substituído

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

### Seções e labels

Todas as seções (built-in e custom) podem ter label customizado.

**Built-in sections** (no `sections` array do node content):
- `conversas`, `registros`, `atividades` — labels default vêm do i18n
- Label customizado opcional via `section_labels` no node content

**Página** (implementada como custom tab com shape-page):
- Tecnicamente vai no `custom_tabs` array com `shape_id: "shape-page"`
- Mas é **oferecida como opção built-in** na UI de configuração de seções
- Pode ter múltiplas instâncias: "Início", "Protótipos", "Wiki"

**Custom sections** (no `custom_tabs` array):
- Cada uma com `{id, label, shape_id}`

```json
{
  "sections": ["conversas", "registros", "atividades"],
  "section_labels": { "conversas": "Papo", "registros": "Diário" },
  "custom_tabs": [
    { "id": "pagina:inicio", "label": "Início", "shape_id": "shape-page" },
    { "id": "pagina:prototipos", "label": "Protótipos", "shape_id": "shape-page" },
    { "id": "custom:receitas", "label": "Receitas", "shape_id": "shape-receitas-abc" },
    { "id": "custom:links", "label": "Links", "shape_id": "shape-links" }
  ]
}
```

Nota: Página usa prefixo `pagina:` em vez de `custom:` pra distinguir visualmente, mas ambos são tratados como custom tabs internamente. O prefixo é convenção, não regra técnica.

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
    "display": "list",
    "fields": [
      { "key": "titulo", "label": "Título", "type": "text", "primary": true, "card": true },
      { "key": "ingredientes", "label": "Ingredientes", "type": "longtext", "card": false },
      { "key": "link", "label": "Link", "type": "url", "card": true },
      { "key": "dificuldade", "label": "Dificuldade", "type": "select", "options": ["fácil", "médio", "difícil"], "card": true }
    ]
  }
}
```

Shape para cifras (exemplo com longtext pre):
```json
{
  "id": "shape-cifras-xyz",
  "type": "custom:shape",
  "creator_id": "person-joao",
  "content": {
    "name": "Cifra",
    "section_type": "caixa",
    "display": "list",
    "fields": [
      { "key": "musica", "label": "Música", "type": "text", "primary": true, "card": true },
      { "key": "artista", "label": "Artista", "type": "text", "card": true },
      { "key": "tom", "label": "Tom", "type": "text", "card": true },
      { "key": "cifra", "label": "Cifra", "type": "longtext", "format": "pre", "card": false }
    ]
  }
}
```

Shape para galeria de imagens:
```json
{
  "id": "shape-galeria-xyz",
  "type": "custom:shape",
  "creator_id": "person-ana",
  "content": {
    "name": "Foto",
    "section_type": "caixa",
    "display": "grid",
    "fields": [
      { "key": "imagem", "label": "Imagem", "type": "image", "primary": true, "card": true },
      { "key": "legenda", "label": "Legenda", "type": "text", "card": true }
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

### Propriedades da Shape

- `section_type`: `"caixa"` ou `"pagina"`
- `display`: só para caixa — `"list"` (default) ou `"grid"`. UI tem toggle pra alternar
- `fields`: só para caixa — array de definições de campo
- `primary`: campo que aparece como título do card (max 1, fallback = primeiro text)
- `card`: se aparece no card da lista/grid (true) ou só no drawer (false)
- `block_types`: só para página — tipos de bloco permitidos
- Shape é global e reusável. Qualquer node pode referenciar qualquer shape

### Tipos de campo (Caixa)

| Tipo | Input | Renderização card | Renderização drawer |
|------|-------|-------------------|---------------------|
| `text` | `<input>` | texto inline | texto |
| `longtext` | `<textarea>` | truncado 2 linhas | texto completo. Se `format: "pre"`: mono + pre-wrap |
| `url` | `<input type="url">` | link clicável (domínio) | link completo |
| `number` | `<input type="number">` | número inline | número |
| `image` | `<input type="url">` + preview | thumbnail | imagem expandida |
| `select` | pills/radio | badge | badge |

### Longtext format

Campo `longtext` tem `format` opcional:
- `"plain"` (default, implícito): texto normal com quebra de linha
- `"pre"`: preserva espaçamento, fonte mono — para cifras, código, tabelas ASCII

No FormBuilder, quando tipo é `longtext`, aparece toggle: "Preservar formatação (cifras, código)".

Na renderização: `format: "pre"` usa `white-space: pre-wrap` + `font-family: var(--font-mono)`.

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
    "values": { "titulo": "Bolo de cenoura", "ingredientes": "...", "link": "https://...", "dificuldade": "fácil" }
  }
}
```

Edge: `child_of` (entry.id → node.id) — mesmo padrão dos links atuais.

### Blocos da Página (entries individuais — CRDT-like)

Cada bloco da página é um `custom:entry` separado, com `child_of` edge pro node. Edição colaborativa por bloco sem conflito (LWW por bloco, não por página inteira).

```json
// Parágrafo
{ "type": "custom:entry", "content": { "shape_id": "shape-page", "section_id": "pagina:inicio", "block_type": "paragraph", "text": "Aqui compartilhamos...", "position": 1000 } }

// Cabeçalho
{ "type": "custom:entry", "content": { "shape_id": "shape-page", "section_id": "pagina:inicio", "block_type": "heading", "text": "Bem-vindos!", "position": 0 } }

// Lista
{ "type": "custom:entry", "content": { "shape_id": "shape-page", "section_id": "pagina:inicio", "block_type": "list", "items": ["Trazer luvas", "Chegar 15min antes"], "position": 2000 } }

// Referência (card inline de item do app)
{ "type": "custom:entry", "content": { "shape_id": "shape-page", "section_id": "pagina:inicio", "block_type": "reference", "target_id": "activity-123", "position": 3000 } }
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
    "display": "list",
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

## Casos de uso de referência

Estes são os cenários reais que guiam as decisões de implementação:

| Caso | Tipo | Display | Campos card | Campos drawer | Observação |
|------|------|---------|-------------|---------------|------------|
| Receitas | caixa | lista | título, link | ingredientes, modo de preparo | longtext plain |
| Cifras de música | caixa | lista | música, artista, tom | cifra completa | longtext `format: "pre"` (mono, offline-first) |
| Galeria de sapos | caixa | grid | imagem, legenda | — | thumbnail grid |
| Protótipos do processo | página | single | — | blocos: heading, parágrafo, referências | narrativa livre |
| Início da roda | página | single | — | blocos: heading, parágrafo, lista, ref | "home" da roda |

---

## Sprints de Implementação

### Sprint 1a — Fundação back-end (tipos + validação + seed)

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
  - `section_id` deve ser string não-vazia
  - Se tem `values`: deve ser objeto plain
  - Se tem `block_type`: deve ser string
  - Validação loose — não checa contra schema da shape
- Inserir chamadas nos blocos `create` e `update` para `custom:shape` e `custom:entry`
- Update de `custom:shape`: verificar `creator_id` — só o criador da shape pode editá-la
- Atualizar whitelist de `child_of`: `['link', 'note', 'custom:entry']`
- No bloco `child_of`: adicionar check de `section_write_policy` para `custom:entry` — extrair `section_id` do content do source, verificar se a política da seção permite escrita

**Nota sync/bootstrap**: pipelines de bootstrap (`items.js`) e pull (`sync.js`) são agnósticos a tipo — `custom:shape` e `custom:entry` passam automaticamente sem alteração. Idem para o apply client-side (`useSync.js`). Nenhuma mudança necessária nesses arquivos.

**`scripts/seed-activities.js`**
- Inserir shapes built-in: `shape-links` (preset links) e `shape-page` (blocos de página)
- Converter links existentes pra `custom:entry` com `shape_id: 'shape-links'`
- Adicionar 1 shape "Receitas" + 1 node com seção caixa (2-3 entries)
- Adicionar 1 node com seção "Início" (página, 3-4 blocos: heading + parágrafo + referência)
- Nodes com links: trocar `"links"` por `"custom:links"` em sections, adicionar custom_tabs
- Position dos blocos de página: usar incrementos de 10000 (0, 10000, 20000...)

### Sprint 1b — Fundação front-end (hooks + sanitização + UI)

**`client/src/hooks/useRodaBase.js`**
- Atualizar `sanitizeCustomTabs` para preservar `shapeId`:
  ```js
  .map(tab => ({
    id: typeof tab?.id === 'string' ? tab.id.trim() : '',
    label: typeof tab?.label === 'string' ? tab.label.trim() : '',
    shapeId: typeof tab?.shape_id === 'string' ? tab.shape_id : '',
  }))
  .filter(tab => (tab.id.startsWith('custom:') || tab.id.startsWith('pagina:')) && tab.label.length > 0 && tab.shapeId)
  ```
- Suporte a `section_labels` no node: expor labels customizados para seções built-in

**Novo: `client/src/hooks/useRodaCustomSection.js`**

Seguir padrão de `useRodaLinks.js`:
```js
export function useRodaCustomSection(nodeId, sectionId, { canWrite, isAdmin }) {
  // 1. Buscar shape_id do custom_tab do node (via queryOne no node + parse custom_tabs)
  // 2. Buscar shape item pelo shape_id (queryOne WHERE type='custom:shape')
  // 3. Query entries: items type='custom:entry' + child_of edge + json_extract section_id
  // Returns: { entries, shape, addEntry, updateEntry, deleteEntry }
}
```

- `addEntry(values)`: cria item `custom:entry` com `{ shape_id, section_id, values }` + edge `child_of`
- `updateEntry(entryId, values)`: update do content (verifica creator_id)
- `deleteEntry(entryId)`: soft delete (verifica creator_id ou isAdmin)

**Novo: `client/src/hooks/useRodaPage.js`**

```js
export function useRodaPage(nodeId, sectionId, { canWrite, isAdmin }) {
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

**Converter links de built-in para custom (sem quebrar UI):**

- `NovaRoda.jsx` e `EditarRoda.jsx`: remover "links" como opção built-in de `SECTION_OPTIONS`
- `SectionEditor.jsx`: remover "links" de `DEFAULT_SECTIONS`
- ⚠️ **NÃO deletar `useRodaLinks.js` ainda** — manter como fallback pra links legacy até CaixaTab estar funcional (Sprint 3). `RodaDetalhe.jsx` mantém render de `tab === 'links'` usando `useRodaLinks` como antes.

**Página como opção built-in na UI:**
- `SectionEditor.jsx`: adicionar "Página" como opção built-in (cria custom_tab com shape-page)
- Não ativada por default em nova roda (default = conversas, registros, atividades)
- Ao adicionar, gera ID `pagina:{slug-do-label}` e pede label

### Sprint 2 — Página (prioridade — é built-in)

**Novo diretório: `client/src/components/custom-section/`**

#### `ReferenceBlock.jsx` + `.module.css`
- Card inline para referências dentro da página
- Maior que ReferenceChip — mostra mais info (título, tipo, subtítulo)
- Reutiliza `TYPE_ICON`/`TYPE_ROUTE` de ReferenceChip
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

**Integração em `RodaDetalhe.jsx`:**
- Custom tabs com shape_id cujo section_type === 'pagina' renderizam `<PaginaTab>`
- Substituir stub placeholder pra páginas

### Sprint 3 — Caixa + Drawer + Remoção de links legacy

#### `EntryCard.jsx` + `.module.css`
- Recebe `entry` (parsed) e `shape` (com fields)
- **Modo lista**: campo primary como título, campos `card: true` como texto secundário inline
- **Modo grid**: campo primary como título, campo `image` como thumbnail, demais card:true abaixo
- Renderização por tipo: url=link clicável (mostra domínio), image=thumbnail, select=badge, text/number=inline
- Click abre drawer

#### `EntryForm.jsx` + `.module.css`
- Recebe `shape` (com fields) — gera inputs dinâmicos por tipo
- text→input, longtext→textarea, url→input[url], number→input[number], image→input[url]+preview, select→pills
- Campo primary obrigatório, demais opcionais
- Pode ser usado standalone (criar) ou dentro do drawer (editar)

#### `EntryDrawer.jsx` + `.module.css`
- Slide-up (90vh), estilizado no tom do app (fundo bg, cantos arredondados topo)
- Header: campo primary como título + botão fechar (×)
- Corpo: todos os campos renderizados na ordem dos fields
  - Longtext com `format: "pre"`: mono, pre-wrap, boa leitura (ideal pra cifras offline)
  - Image: expandida
  - URL: link completo clicável
- Footer: botões editar/deletar (criador/admin)
- Modo edição: EntryForm substitui o corpo do drawer
- Tap no backdrop ou × fecha

#### `CaixaTab.jsx` + `.module.css`
- Container que orquestra a caixa:
  - Toggle list/grid no header (display preferencial vem da shape, mas toggle altera)
  - Lista ou grid de `EntryCard`
  - Botão "Adicionar" → EntryForm (pode ser inline no topo ou drawer)
  - Estado vazio: "Nenhum item ainda" + botão adicionar

**Integração em `RodaDetalhe.jsx`:**
- Custom tabs com shape cujo section_type === 'caixa' renderizam `<CaixaTab>`
- Substituir stub placeholder pra caixas

**Remoção de links legacy (agora seguro — CaixaTab funcional):**
- **Deletar** `client/src/hooks/useRodaLinks.js`
- `RodaDetalhe.jsx`: remover import de `useRodaLinks`, estados de linkForm, bloco `{tab === 'links' && ...}`
- Links agora renderizam via `<CaixaTab>` com `shape-links`

### Sprint 4 — FormBuilder + Criação

#### `FormBuilder.jsx` + `.module.css`
- Edita os fields da **shape** (não do custom_tab)
- Lista de campos com:
  - Input de label
  - Dropdown de tipo (text, longtext, url, number, image, select)
  - Toggle "No card?" (card: true/false)
  - Radio "Título" (primary — max 1)
  - Botão deletar campo
- Se tipo = longtext: toggle "Preservar formatação (cifras, código)" (format: pre)
- Se tipo = select: input de opções separadas por vírgula
- Reordenar com setas ▲▼
- Display mode toggle (lista/grid) no topo
- Retorna draft da shape pro componente pai (EditarRoda/NovaRoda) gravar

**`client/src/pages/EditarRoda.jsx`**
- No painel de config de seção customizada, substituir placeholder "em breve":
  - Se caixa: `FormBuilder` (edita a shape)
  - Se página: "Conteúdo editável na roda" + config de write policy
- Estado `customSections` agora inclui `shapeId`
- `hydrateFromNode`: ler `shape_id` dos custom_tabs
- Submit: criar/atualizar shapes como items separados, gravar `shape_id` no custom_tab
- Labels customizados para seções built-in: input de label editável

**`client/src/pages/NovaRoda.jsx`**
- Habilitar criação de seções customizadas (remover disabled/"em breve")
- Presets ao adicionar seção:
  - "Links" (caixa preset com shape-links)
  - "Caixa personalizada" (abre FormBuilder inline)
- Página: já disponível como opção built-in (Sprint 1b)
- Submit: criar shapes + node (mutate sequencial)

---

## Arquivos Críticos

| Arquivo | Sprint | Ação |
|---------|--------|------|
| `shared/types.js` | 1a | Adicionar `CUSTOM_SHAPE`, `CUSTOM_ENTRY` |
| `server/src/sync/permissions.js` | 1a | Validação shape + entry + child_of + section_write_policy + creator_id check em shape update |
| `scripts/seed-activities.js` | 1a | Shapes built-in + entries + converter links |
| `client/src/hooks/useRodaBase.js` | 1b | Sanitização com shapeId + section_labels |
| `client/src/hooks/useRodaCustomSection.js` | 1b | **Novo** — hook caixa |
| `client/src/hooks/useRodaPage.js` | 1b | **Novo** — hook página |
| `client/src/hooks/useReferencePicker.js` | 2 | Reutilizar para inserir refs na página |
| `client/src/components/custom-section/ReferenceBlock.jsx` | 2 | **Novo** |
| `client/src/components/custom-section/PageBlock.jsx` | 2 | **Novo** |
| `client/src/components/custom-section/PaginaTab.jsx` | 2 | **Novo** |
| `client/src/components/custom-section/EntryCard.jsx` | 3 | **Novo** |
| `client/src/components/custom-section/EntryForm.jsx` | 3 | **Novo** |
| `client/src/components/custom-section/EntryDrawer.jsx` | 3 | **Novo** |
| `client/src/components/custom-section/CaixaTab.jsx` | 3 | **Novo** |
| `client/src/hooks/useRodaLinks.js` | 3 | **Deletar** (mantido como fallback até CaixaTab funcional) |
| `client/src/components/custom-section/FormBuilder.jsx` | 4 | **Novo** |
| `client/src/components/rodas/SectionEditor.jsx` | 1b+4 | Adicionar Página como opção (1b) + labels editáveis (4) |
| `client/src/pages/RodaDetalhe.jsx` | 2+3 | Integrar PaginaTab (2), CaixaTab + remover links legacy (3) |
| `client/src/pages/EditarRoda.jsx` | 4 | Integrar FormBuilder, shape creation/update, labels |
| `client/src/pages/NovaRoda.jsx` | 1b+4 | Remover links built-in (1b), habilitar custom sections + presets (4) |

## Notas de Design

- **Shape como entidade**: a definição de tipo é um item no banco, reusável entre rodas. Segue a filosofia Fractopia "tudo é nó".
- **Tipo fixo no SQL**: `type='custom:entry'` e `type='custom:shape'` são valores fixos no enum `ItemType`. A semântica real vem de `shape_id` no content. Decisão pragmática pro protótipo — documentada acima com caminho futuro pra tipo dinâmico.
- **Shape page built-in**: `shape-page` é criada pelo seed. Todas as seções de página referenciam essa shape. Garante consistência: todo entry tem shape.
- **Permissões de shape**: só o `creator_id` pode editar uma shape (server valida). Shapes são globais e reusáveis, mas edição é restrita. Se um admin de roda quer customizar uma shape usada por outra roda, deve criar uma cópia.
- **Evolução de schema (caixa)**: entries antigas renderizam gracefully — mostra valores que existem, pula campos sem valor. Todos os renders devem ter fallback pra campos ausentes.
- **Sem upload de imagem**: campo `image` usa URL externa
- **Página CRDT-like**: cada bloco é um entry independente. Edição simultânea de blocos diferentes = zero conflito.
- **Página sem modo global de edição**: cada bloco é editável individualmente (click-to-edit, auto-save no blur)
- **Position spacing**: blocos usam posições espaçadas (0, 10000, 20000...). Inserir entre dois blocos usa média. Se posições ficam muito próximas (< 1), renumerar client-side (gera N ops de sync — fazer com debounce)
- **Referências na página**: reutilizam `useReferencePicker` para busca e `ReferenceBlock` para exibição
- **Drawer pra caixa**: o drawer é a view de detalhe de qualquer entry. Slide-up estilizado no tom do app, com todos os campos formatados. Ideal pra leitura imersiva (cifras offline, receitas completas)
- **Labels universais**: toda seção pode ter label customizado. Built-in sections usam i18n como default, mas `section_labels` no node permite override
- **Página como built-in**: aparece como opção ao lado de Conversas/Registros/Atividades, mas é implementada como custom tab com shape-page por baixo. Múltiplas instâncias com labels diferentes são suportadas.
- **Sync agnóstico a tipo**: bootstrap (`items.js`) e pull (`sync.js`) não filtram por tipo — novos types (`custom:shape`, `custom:entry`) passam automaticamente. Nenhuma mudança necessária nos pipelines de sync.
- **Links legacy como fallback**: `useRodaLinks` é mantido funcional até Sprint 3 (CaixaTab pronto). Evita regressão de UI — rodas com links continuam funcionando durante Sprints 1–2.

## Limitações conhecidas

- **`section_id` stale**: se um admin muda o ID de um custom_tab ou move a seção, entries existentes ficam com `section_id` desatualizado e não aparecem na nova seção. Não é problema no MVP (IDs são determinísticos e raramente mudam). Correção futura: migrar section_id nos entries ao renomear.

## Teste manual (ao final de cada sprint)

**Sprint 1a:** Seed roda com shapes e entries, verificar no DB. Permissões: shape só editável pelo criador, entry validada loose.

**Sprint 1b:** Sync em duas abas — custom tabs aparecem. sanitizeCustomTabs preserva shapeId. Links legacy continuam funcionando normalmente.

**Sprint 2:** Página: adicionar blocos (parágrafo, cabeçalho, lista, referência), editar inline, reordenar, deletar. Write policy respeitada.

**Sprint 3:** Caixa: criar entry, ver em lista e grid, abrir drawer, editar dentro do drawer, deletar. Longtext pre renderiza mono. Imagem mostra thumbnail/expandida. Links legacy removidos — verificar que links migrados renderizam via CaixaTab.

**Sprint 4:** FormBuilder: adicionar/remover campos, mudar tipos, toggle card/primary. Criar roda com preset Links. Criar caixa personalizada. Editar shape existente. Labels customizados em seções built-in.
