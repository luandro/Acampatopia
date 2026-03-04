# LabLab — Modelo de Dados

Documentação do modelo de dados, baseado no conceito Fractopia. Cobre a estrutura, decisões de arquitetura, semântica das relações, e o caminho pra interoperabilidade com padrões abertos.

---

## Estado de implementação

Este doc é a **spec alvo** — descreve o modelo como ele deve ser. Nem tudo está implementado ainda. A tabela abaixo marca o que diverge do código atual.

| Aspecto | Spec (este doc) | Código atual | Migração |
|---|---|---|---|
| Relação de mensagem | `sent_to` | `sent_to` em `shared/relations.js` | Alinhado |
| Formato de `activity.day` | Chave de dia da semana (ex: `"dom"`, `"seg"`) | Chave dinâmica relativa à semana atual (ex: `"dom"`, `"seg"`) via `Days[]` em `shared/types.js` | Alinhado |
| `creator_id` | `person.id` | Normalmente `person.id`, mas pode ser `'seed'` (dados iniciais) ou `'server'` (ops criadas pelo servidor) | Sem mudança — documentar como comportamento aceito |
| Filtros de sync (bootstrap/pull) | Sem strip de contacts e sem exclusão global de messages | Sem strip de contacts e sem exclusão global de messages | Alinhado |

### Nota sobre `activity.day`

O campo `day` nas atividades usa chaves de dia da semana geradas dinamicamente por `Days[]` em `shared/types.js` (3 dias antes de hoje + hoje + 3 depois). Isso faz sentido pro evento: a agenda é relativa à semana corrente, não a datas absolutas. O seed popula com `Days[0]`, `Days[1]`, etc. As queries usam essas chaves, e a ordenação cronológica é feita em JS via `Days.indexOf()` (não em SQL, onde a ordenação seria alfabética). O exemplo neste doc usa a chave real do formato.

---

## Princípio: tudo é nó, tudo é link

O modelo Fractopia tem duas premissas:

1. **Qualquer coisa é um nó** (item) — pessoa, atividade, post, mensagem, roda, nota, link, espaço.
2. **Qualquer relação é um link tipado** (edge) — interesse, participação, autoria, pertencimento, conexão.

Não existe hierarquia fixa. Uma nota pode linkar pra uma atividade, que conecta a uma roda, que tem uma pessoa, que escreveu um post, que referencia outra nota. O grafo se auto-organiza.

---

## Tabelas

### Items (nós)

```sql
CREATE TABLE items (
  id         TEXT PRIMARY KEY,
  type       TEXT NOT NULL,     -- person | activity | post | note | node | link | message | space
  creator_id TEXT,              -- quem criou. Normalmente person.id; pode ser 'seed' ou 'server'.
  content    TEXT NOT NULL,     -- JSON, schema varia por type
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT               -- soft delete
);
```

`creator_id` é nullable no schema. Normalmente é o `id` de um item `person`, mas itens criados por scripts de seed usam `'seed'` e ops geradas pelo servidor usam `'server'`. Não é um foreign key estrito.

### Edges (links)

```sql
CREATE TABLE edges (
  id         TEXT PRIMARY KEY,
  source_id  TEXT NOT NULL,     -- nó de origem
  target_id  TEXT NOT NULL,     -- nó de destino
  relation   TEXT NOT NULL,     -- tipo da relação (ver seção Relações)
  creator_id TEXT,              -- quem criou o link
  position   INTEGER DEFAULT 0, -- ordenação (ex: seções de uma roda)
  created_at TEXT NOT NULL,
  UNIQUE(source_id, target_id, relation)  -- previne duplicação multi-device
);
```

### Ops (event sourcing / sync)

```sql
CREATE TABLE ops (
  id          TEXT PRIMARY KEY,
  seq         INTEGER,          -- preenchido pelo servidor (auto-increment)
  type        TEXT NOT NULL,    -- create | update | delete
  table_name  TEXT NOT NULL,    -- items | edges
  item_id     TEXT NOT NULL,
  data        TEXT NOT NULL,    -- JSON dos campos
  author_id   TEXT NOT NULL,
  device_id   TEXT NOT NULL,
  timestamp   TEXT NOT NULL,    -- timestamp do device (LWW)
  synced      INTEGER DEFAULT 0 -- 0=pendente, 1=synced, -1=rejeitada
);
```

---

## Tipos de Item

### person
Participante do acampamento.
```json
{
  "name": "Ana Clara",
  "bio": "Artista, cozinheira, faz tudo com as mãos.",
  "photo_uri": null,
  "contacts": {
    "email": "ana@email.com",
    "phone": "+55 11 99999-0000",
    "links": [
      { "url": "https://github.com/ana", "label": "GitHub" }
    ]
  },
  "interests": ["fermentação", "bioconstrução", "culinária", "música"]
}
```

### activity
Atividade da agenda do acampamento.
```json
{
  "title": "Oficina de compostagem",
  "description": "Tipos de composteira, bokashi, minhocário.",
  "time_start": "10:30",
  "time_end": "12:30",
  "space_id": "uuid-do-espaço",
  "day": "seg"
}
```
`day` é uma chave de dia da semana gerada por `Days[]` em `shared/types.js` (relativa à semana atual). O valor salvo no banco é a abreviação do dia (`"dom"`, `"seg"`, etc.). Ver [nota sobre activity.day](#nota-sobre-activityday).

### post
Publicação no feed global (Registros), em atividade ou em uma roda.
```json
{
  "text": "Aprendendo bokashi na oficina de compostagem!",
  "post_type": "note",
  "photo_uri": null,
  "is_private": false,
  "scope": "global"
}
```
`post_type`: note | moment | idea | question | tip | announce.
`is_private: true` → caderno pessoal (só o autor vê).
`scope`: global | node | activity.

Compatibilidade de escopo (legado):
- `mural` é tratado como `global`
- `forum` é tratado como `node`
- post sem `scope` é tratado como `global`

### node (roda)
Comunidade/tópico temático.
```json
{
  "emoji": "🌱",
  "title": "Agroecologia",
  "description": "Cultivo, solo, sementes, sistemas agroflorestais.",
  "pinned": true,
  "sections": ["conversas", "registros", "atividades", "links"],
  "discovery": "listed",
  "join_policy": "open",
  "membership_default": "manual",
  "write_policy": "all",
  "section_write_policy": {
    "conversas": "admins",
    "links": "all"
  },
  "invite_code": null,
  "custom_tabs": []
}
```
`sections` define quais tabs dinâmicas a roda tem e em que ordem.
`discovery`: listed | unlisted.
`join_policy`: open | invite.
`membership_default`: manual | all_participants.
`write_policy`: all | admins.
`section_write_policy`: mapa opcional por seção (`sectionId -> all | admins`).
`invite_code` é usado para links/QR de convite quando `join_policy=invite`.
`custom_tabs` guarda configurações de tabs avançadas da roda.

Regra de precedência para escrita:
- política efetiva da seção = `admins` se `write_policy=admins` **ou** se `section_write_policy[seção]=admins`
- caso contrário, política efetiva = `all`

Restrições canônicas:
- `join_policy=invite` exige `discovery=unlisted` (servidor deve rejeitar `listed+invite`).
- `membership_default=all_participants` só é permitido com `join_policy=open`.
- `all_participants` é dinâmico (pessoas atuais e futuras), sem necessidade de criar edges `member_of` em massa.
- no estado atual, granularidade por seção é aplicada no client (Conversas, Links e replies); no servidor ainda prevalece `write_policy` global da roda.

### message
Mensagem de chat 1:1 entre duas pessoas.
```json
{
  "text": "Oi! Vi que você manja de Arduino. Quer trabalhar junto amanhã?"
}
```
O destinatário é definido pela edge `sent_to`, não pelo content. O remetente é o `creator_id` do item.

### note
Nota wiki dentro de uma roda.
```json
{
  "title": "Técnicas de compostagem",
  "body_markdown": "## Bokashi\n\nFermentação anaeróbica...",
  "pinned": false
}
```

### link
URL curada dentro de uma roda.
```json
{
  "url": "https://example.com/agricultura-sintropica",
  "title": "Agricultura sintrópica — guia completo",
  "description": "Artigo sobre sistemas agroflorestais."
}
```

### space
Local físico no acampamento.
```json
{
  "name": "Galpão",
  "x": 300,
  "y": 100,
  "description": "Oficinas, hackerspace, ferramentas"
}
```

---

## Relações (edges)

Cada edge lê como frase: **source [relação] target**.

### Diagrama completo do grafo

```
👤 PERSON
  ├──interested_in──────▶ 📅 Activity    "Ana interested_in Oficina"
  ├──member_of──────────▶ 🔵 Node        "Ana member_of Roda Agroecologia"
  └──admin_of───────────▶ 🔵 Node        "Ana admin_of Roda Agroecologia"

📅 ACTIVITY
  └──located_at─────────▶ 📍 Space       "Oficina located_at Galpão"

📝 POST
  ├──posted_in──────────▶ 🔵 Node        "Post posted_in Roda Agroecologia"
  ├──references─────────▶ 📅|👤|🔵|🏷|📍  "Post references Atividade/Pessoa/Roda/Tag/Espaço"
  └──reply_to───────────▶ 📝 Post        "Resposta reply_to Post original"

🔵 NODE (roda)
  └──connected_to───────▶ 📅|🔵          "Roda connected_to Atividade (ou Roda)"

📓 NOTE / 📎 LINK
  └──child_of───────────▶ 🔵|📓          "Nota child_of Roda (ou Nota pai)"

💬 MESSAGE
  └──sent_to────────────▶ 👤 Person      "Msg sent_to João"
     (creator_id no item = quem mandou)
```

### Tabela de relações

| Relação | Source → Target | Descrição | Quem cria/deleta |
|---|---|---|---|
| `interested_in` | Person → Activity | Interesse em atividade ("minha agenda") | Só a própria pessoa |
| `member_of` | Person → Node | Participa de uma roda | `join_policy=open`: auto entrada manual. `join_policy=invite`: entrada via link/QR. Em `membership_default=all_participants`, a participação é efetiva sem depender de edge. |
| `admin_of` | Person → Node | Admin da roda (modera e pode restringir escrita) | Automático pro criador + gestão por admin/script |
| `located_at` | Activity → Space | Atividade acontece neste espaço | Criador da atividade |
| `posted_in` | Post → Node | Post pertence a uma roda | Autor do post (servidor valida `write_policy` global da roda) |
| `references` | Post → Activity/Person/Node/Tag/Space | Referências livres no post (atividade, pessoa, roda, tag, espaço) | Autor do post |
| `reply_to` | Post → Post | Resposta a outro post | Autor da resposta (servidor valida privacidade e `write_policy` global do node do post raiz) |
| `connected_to` | Node → Activity/Node | Conexão entre roda e atividade (ou roda) | Quem tiver escrita na roda conforme `write_policy` |
| `child_of` | Note/Link → Node/Note | Pertencimento hierárquico | Quem tiver escrita na roda conforme `write_policy` (UI pode restringir por `section_write_policy`) |
| `sent_to` | Message → Person | Mensagem direcionada a uma pessoa | Autor da mensagem |

Relações legadas (`following`, `pending_member_of`) podem permanecer por compatibilidade, mas não são parte do fluxo canônico atual de Rodas.

### Nota sobre `sent_to` (decisão de design)

A spec original usava `authored` para mensagens. Trocamos por `sent_to` porque:

- `authored` lê como "X escreveu Y" (person authored message), mas o source era a mensagem e o target o destinatário — semântica invertida.
- O autor já está no `creator_id` do item. A edge não precisa repetir essa informação.
- `sent_to` lê naturalmente: "msg-001 sent_to João". Cada conceito no seu lugar.

**Status**: o código atual já usa `sent_to` em `shared/relations.js`.

---

## Arquitetura: SQL como grafo desnormalizado

### O modelo Fractopia é conceitualmente um grafo de triplas

Em RDF (Resource Description Framework), tudo é uma tripla `sujeito → predicado → objeto`:

```
msg-001   rdf:type           Message
msg-001   schema:creator     ana
msg-001   schema:text        "Oi!"
msg-001   schema:recipient   joão
msg-001   schema:dateCreated "2026-02-24"
```

Todas as linhas são iguais. Não existe distinção entre "propriedade do nó" e "relação entre nós". Tipo, autor, texto, destinatário, data — são todos predicados do mesmo sujeito, no mesmo nível.

### Nosso modelo SQL divide triplas em duas camadas

```
┌─ ITEMS (propriedades do nó) ─────────────────────────────────────────┐
│                                                                       │
│  Campos universais → colunas:  id, type, creator_id, timestamps       │
│  Campos por tipo   → JSON:     content (text, title, bio, etc.)       │
│                                                                       │
│  Equivale a: triplas (nó, predicado, valor_literal)                   │
│  Ex: msg-001 rdf:type message                                         │
│      msg-001 schema:text "Oi!"                                        │
│      msg-001 schema:creator ana                                       │
└───────────────────────────────────────────────────────────────────────┘

┌─ EDGES (relações entre nós) ─────────────────────────────────────────┐
│                                                                       │
│  source_id, target_id, relation                                       │
│                                                                       │
│  Equivale a: triplas (nó, predicado, outro_nó)                        │
│  Ex: msg-001 lab:sent_to joão                                         │
│      ana lab:interested_in oficina                                     │
└───────────────────────────────────────────────────────────────────────┘
```

Essa divisão é uma **desnormalização pragmática**. Em RDF, `schema:creator` e `lab:sent_to` seriam triplas idênticas. No nosso modelo, `creator_id` virou coluna na tabela items (porque todo item tem criador) e `sent_to` ficou como edge.

### Por que não usar um triple store puro?

Triple stores (Jena, Virtuoso, Oxigraph) são otimizados pra grafos mas tem tradeoffs:

- **Performance**: queries tipo "todos os posts do tipo X" precisam de index scan em predicados. Em SQL, é `WHERE type = 'X'` com índice direto.
- **Peso**: triple stores são servidores pesados. SQLite roda num Raspberry Pi, num celular, em WASM no browser.
- **Offline-first**: SQLite no browser (sql.js/wa-sqlite) é maduro e leve (~1MB WASM). Não existe triple store em WASM com maturidade equivalente.
- **Simplicidade operacional**: um arquivo `.db` que copia com `cp`. Backup é copiar o arquivo.

Pro contexto do LabLab (~3k items, ~10k edges, Raspberry Pi, celulares diversos, offline-first), SQLite é a escolha certa.

### A assimetria é aceitável

O `creator_id` como coluna em vez de edge cria uma assimetria:

```
Quem mandou a mensagem  →  campo no item (creator_id)    ← "promovido" a coluna
Pra quem foi            →  edge sent_to                   ← ficou como tripla
```

Em vocabulários semânticos (Schema.org, ActivityStreams), sender e recipient são pares simétricos. No nosso modelo, um é campo e outro é edge.

Isso é aceitável porque:
1. `creator_id` é universal — todo item tem. Promover a coluna evita criar uma edge `created_by` pra cada item do sistema.
2. A informação não se perde. Na conversão pra triplas, `creator_id` vira predicado normalmente.
3. Todo framework SQL-based faz o mesmo (Rails, Django, etc.). É pragmatismo, não perda de semântica.

---

## Conversão para triplas RDF

O modelo pode ser convertido para RDF sem perda de dados. O mapeamento é direto:

### Items → triplas

```
Para cada item:
  {item.id}  rdf:type         lab:{item.type}
  {item.id}  schema:creator   {item.creator_id}
  {item.id}  dc:created       {item.created_at}
  {item.id}  dc:modified      {item.updated_at}

  Para cada campo do content JSON:
    {item.id}  lab:{campo}    {valor}
```

### Edges → triplas

```
Para cada edge:
  {edge.source_id}  lab:{edge.relation}  {edge.target_id}
```

### Exemplo completo

Dados no SQL:
```
items:
  id=msg-001, type=message, creator_id=ana-id, content={"text":"Oi!"}, created_at=2026-02-24T10:30:00

edges:
  source_id=msg-001, target_id=joão-id, relation=sent_to
```

Triplas RDF equivalentes:
```turtle
@prefix lab:    <https://lablab.local/ontology#> .
@prefix schema: <https://schema.org/> .
@prefix dc:     <http://purl.org/dc/terms/> .
@prefix xsd:    <http://www.w3.org/2001/XMLSchema#> .

<lab:msg-001>
  a                    lab:Message ;
  schema:creator       <lab:ana-id> ;
  schema:text          "Oi!" ;
  dc:created           "2026-02-24T10:30:00"^^xsd:dateTime ;
  lab:sent_to          <lab:joão-id> .
```

### Vocabulários de referência

| Nosso modelo | Schema.org / Dublin Core | ActivityStreams 2.0 |
|---|---|---|
| `item.type` | `rdf:type` | `type` |
| `item.creator_id` | `schema:creator` | `actor` |
| `item.created_at` | `dc:created` | `published` |
| `content.text` | `schema:text` | `content` |
| `content.name` | `schema:name` | `name` |
| `sent_to` | `schema:recipient` | `target` |
| `interested_in` | — | — |
| `member_of` | `schema:memberOf` | — |
| `located_at` | `schema:location` | `location` |
| `reply_to` | `schema:replyTo` | `inReplyTo` |
| `child_of` | `schema:isPartOf` | — |

---

## Caminho futuro: Fractopia como protocolo

O modelo atual é uma implementação concreta pra um evento específico. Mas a estrutura items + edges é genérica o suficiente pra evoluir:

### Curto prazo (este evento)
- SQLite no server (Raspberry Pi) + SQLite no browser (sql.js WASM)
- Sync via event sourcing (ops) com LWW
- Rede local (Wi-Fi do acampamento)

### Médio prazo (próximos eventos)
- Exportar dados como JSON-LD (JSON com contexto semântico)
- Permitir que diferentes instâncias do LabLab troquem dados (federação leve)
- Schema de content padronizado (validação com JSON Schema)

### Longo prazo (Fractopia como plataforma)
- **Solid pods**: cada pessoa armazena seus dados no próprio pod (servidor pessoal). O app lê/escreve via Solid Protocol.
- **Linked Data**: items viram recursos com URIs, edges viram triplas RDF, tudo interoperável.
- **Federação real**: instâncias diferentes do Fractopia se conectam via ActivityPub ou similar.
- **CRDT para sync**: substituir LWW por Yjs ou Automerge pra edição colaborativa real-time.

A conversão SQL → triplas descrita acima é o primeiro passo desse caminho. Os dados criados hoje no SQLite do acampamento podem migrar pro Solid amanhã sem perda.

---

## Volume e performance

```
Estimativa para o evento:
  ~200 persons + ~50 activities + ~2000 posts + ~30 nodes
  + ~200 notes + ~500 messages + ~100 links
  ≈ 3.000 items, ~10.000 edges

Ordem de grandeza esperada (server, better-sqlite3):
  Queries simples com índice: tipicamente <1ms
  Queries com 2 JOINs: tipicamente <5ms
  Banco total: ~2MB

No browser (sql.js WASM), tempos podem ser 2-5x maiores
por overhead de WASM + parse JSON + React render.
Ainda confortável para o volume do evento.
```

Não precisa de cache, paginação ou otimização prematura para este volume. SQLite lida tranquilamente.
