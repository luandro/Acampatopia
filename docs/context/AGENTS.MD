# LabLab — Acampamento App

> Este arquivo contém as regras de codigo E a spec do produto.
> Ler inteiro antes de escrever codigo. Para estado atual do projeto → docs/etapas.md

## Mapa de documentacao

| Arquivo | Proposito |
|---|---|
| `docs/etapas.md` | Estado do projeto (o que esta feito, o que falta) |
| `docs/modelo-dados.md` | Modelo de dados completo |
| `docs/design-system.md` | Design system (audit + spec) |
| `docs/design-system-guia.md` | Checklist CSS obrigatoria (ler antes de mexer em CSS) |
| `docs/known-issues.md` | Bugs e limitacoes documentadas |
| `docs/context/devlog.md` | Historico de desenvolvimento |
| `docs/context/planos/` | Planos de implementacao ativos |

## Regras de codigo (obrigatorio)

### Estilo e estrutura
- CSS Modules (.module.css) sempre. Nunca inline styles.
- Todo valor visual vem de tokens.css. Nunca hardcodar cores, spacing, font-size.
- Seguir docs/design-system-guia.md antes de escrever qualquer CSS.
- Reusar componentes UI existentes antes de criar novos:
  Button, Input, Tag, Avatar, TopBar, BackButton, Nav, AppShell, Icon, Dropdown, etc
- Componentes de dominio existentes:
  ActivityCard, PostCard, PersonCard, ConversationRow, Composer,
  ReferencePicker, ReferenceChip, CadernoFilterBar, DayPills, NowBanner, etc.
- Evitar duplicacao de logica. Verificar se ja existe helper/hook antes de escrever.
- POST_TYPES canonico em shared/types.js — importar de la, nunca duplicar.
- normalizeScope/sanitizeSectionWritePolicy em shared/types.js.
- isEffectiveMember em shared/isEffectiveMember.js.

### Banco de dados (sql.js)
- db.run(sql, params) NAO funciona pra INSERT em loop → usar prepare/bind/step/reset/free.
- db.run(sql) sem params funciona (usa sqlite3_exec).
- mutate() em client/src/db/mutate.js pra todas as escritas. Atomico (BEGIN/COMMIT/ROLLBACK).
- Edge IDs: gerar UUID uma vez, reutilizar em itemId E data.id. uuid() duas vezes = IDs divergentes → server rejeita.
- queryAll usa ? posicional, nao :param nomeado.
- ORDER BY em campos de dia e alfabetico no SQL. Ordenar em JS com Days.indexOf().

### Sync e dados
- syncVersion como dependencia nos useMemos pra UI reativa apos pull.
- avatar_emoji || undefined (nao || null) em todos os hooks — Avatar default param.
- JSON.parse sempre com try/catch. Fail-closed: pular dados corrompidos, nunca vazar.
- syncStateRef (useRef) pra listeners de rede — evitar closure stale.
- Date grouping: getFullYear()/getMonth()/getDate(), NAO toISOString().slice(0,10) (UTC vs local).

### Processo
- Testar o app (npm run dev) antes de declarar trabalho concluido.
- Registrar mudancas em docs/context/devlog.md.
- Consultar docs/known-issues.md antes de implementar features que tocam sync/permissoes/LWW.
- Comunicacao em portugues.

### Anti-padroes (NAO fazer)
- Cores/spacing/font-size hardcoded fora de tokens.css
- Inline styles em JSX
- transition: all (especificar propriedades)
- font-size abaixo de 10px
- Criar componente novo quando um reutilizavel existe
- db.run() com params em loop
- Duplicar logica de criacao de reference edges

---

## O que é isso

Aplicativo de um acampamento. Não um app genérico de eventos — é uma ferramenta feita sob medida pra um encontro específico de ~200 pessoas que passam 2 semanas juntas num espaço rural, convivendo, cozinhando, construindo coisas e trocando conhecimento.

O acampamento cruza três mundos: **tecnologia** (programação, hardware, sensores, dados), **agroecologia** (cultivo, solo, sementes, fermentação, sistemas agroflorestais) e **cultura hacker** (faça você mesmo, conhecimento aberto, autonomia, descentralização). As pessoas que vêm são diversas — tem programadora sênior, agricultor familiar, artista, estudante, cozinheiro, marceneira. O que une é curiosidade e vontade de fazer coisas juntas.

### Por que não usar WhatsApp/Telegram?

Porque já tentaram e não funciona. O que acontece:

- **Fragmentação**: surgem 30 grupos de WhatsApp nos primeiros 2 dias. Ninguém sabe onde cada coisa tá. "Mandaram no grupo da cozinha ou no geral?"
- **Perda de conhecimento**: conversas importantes se perdem no scroll. A receita que alguém compartilhou, o link do repositório, a técnica de compostagem — tudo some.
- **Dependência de internet**: o acampamento é num sítio rural. Sinal de celular é instável. WhatsApp precisa de internet constante.
- **Sem estrutura**: não dá pra organizar por tema, vincular uma conversa a uma atividade, criar um wiki colaborativo, ou ter uma agenda compartilhada com indicação de interesse.

O LabLab resolve isso sendo **offline-first** (funciona sem internet, sincroniza quando tem Wi-Fi local), **estruturado** (cada coisa no seu lugar, mas tudo conectado), e **coletivo** (qualquer pessoa pode criar rodas, postar, documentar).

### Como o app é usado no dia a dia

**De manhã** — A pessoa acorda, abre o app, vê a **Agenda** do dia. Marca interesse nas atividades que quer participar. Vê que a oficina de compostagem é às 14h no Galpão.

**Durante o dia** — Participa da oficina. Abre os **Registros** e posta uma foto com uma nota: "Aprendendo bokashi 🌱", vinculada à atividade "Oficina de compostagem". Outro participante responde com uma pergunta. A conversa vira uma thread.

**No intervalo** — Abre a roda **Agroecologia**, vê que alguém postou um link sobre agricultura sintrópica nas Conversas. Outra pessoa criou uma Nota wiki documentando as 3 técnicas de compostagem que aprenderam. Tudo organizado, tudo acessível depois.

**À noite** — Na fogueira, alguém pergunta "quem aqui manja de Arduino?". Abre **Gente**, filtra por interesse "hardware". Encontra 4 pessoas. Manda mensagem pra uma delas combinando de trabalhar juntos amanhã.

**No caderno pessoal** — Anota ideias rápidas que não quer compartilhar ainda. "Ideia: sensor de umidade do solo com ESP32 + painel solar". Privado, só pra ela.

**Na semana seguinte** — A roda de Agroecologia tem 45 pessoas, 22 posts no fórum, 3 notas wiki, 8 links curados, e 4 atividades da agenda conectadas. O conhecimento coletivo tá organizado e acessível — não perdido num scroll infinito de chat.

### Fractopia e o grafo

O LabLab é inspirado no **Fractopia**, um conceito de plataforma onde tudo é um nó num grafo e qualquer coisa pode conectar a qualquer coisa. Não existe hierarquia fixa — uma nota pode linkar pra uma atividade, que conecta a uma roda, que tem uma pessoa, que escreveu um post no mural, que referencia outra nota.

Na prática isso significa:

- **Rodas não são grupos fechados.** São centros de gravidade temáticos. Uma atividade da agenda pode estar conectada a 3 rodas diferentes. Um post no mural pode aparecer automaticamente na roda certa porque tá vinculado à atividade certa.
- **O conhecimento se auto-organiza.** Quando alguém vincula um post a uma atividade, e essa atividade está conectada a uma roda, o post aparece na aba "Registros" da roda sem ninguém ter que copiar e colar.
- **Tudo é link.** Dentro de uma nota wiki, você pode vincular outra nota, uma pessoa, uma atividade, um link externo. O editor tem um botão "Vincular" que abre um seletor de tipo → busca → inserir.

O modelo de dados reflete isso: são só 2 tabelas. `items` (qualquer coisa) e `edges` (qualquer relação entre coisas). Simples, extensível, e sync-friendly.

### Princípios de design

- **Offline-first, sempre.** O app tem que funcionar sem internet. Sync é um bônus quando tem Wi-Fi.
- **Baixa fricção.** Login com 2 palavras, não com email+senha. Postar é 1 toque. Criar roda é rápido.
- **Acolhedor pra não-técnicos.** A agricultora de 60 anos tem que conseguir usar. A programadora de 25 também. Sem jargão tech na interface.
- **Conhecimento persiste.** Diferente de um chat, o que é postado fica organizado, buscável, vinculado. Depois do evento, o conteúdo continua útil.
- **Coletivo, não top-down.** Qualquer pessoa pode criar uma roda, postar, documentar. A organização não é dona do conteúdo.

### Tom visual

Paleta terrosa — marrom (soil), verde (leaf), terracota (clay) sobre fundo off-white quente. Tipografia: serif nos títulos (acolhedor, orgânico), sans-serif no corpo (legível), mono nos labels (técnico, hacker). Sem gradientes chamativos, sem neon. Parece algo que cresceu da terra, não que saiu de uma startup do Vale do Silício.

---

## Stack

- **Frontend**: React 18 + Vite, PWA (service worker, offline cache)
- **Backend**: Fastify + better-sqlite3
- **Sync**: Event sourcing, SQLite em ambos os lados
- **Deploy**: Servidor local no acampamento (Raspberry Pi ou similar)

### Estrutura de pastas sugerida

```
lablab/
├── CLAUDE.md
├── wireframes/              ← referência visual, NÃO é código do app
│   ├── wireframe-v21.jsx
│   └── wireframe-scrollado.jsx
├── client/                  ← React 18 + Vite
│   ├── src/
│   │   ├── pages/           ← telas (Agenda, Registros, Rodas, Gente, Mapa...)
│   │   ├── components/      ← componentes reutilizáveis (Nav, PostCard, Avatar...)
│   │   ├── hooks/           ← lógica compartilhada (useSync, useAuth, useDb...)
│   │   ├── db/              ← SQLite client-side (sql.js ou wa-sqlite)
│   │   ├── sw/              ← service worker
│   │   └── styles/          ← tokens, variáveis CSS
│   └── vite.config.js
├── server/                  ← Fastify
│   ├── src/
│   │   ├── db/              ← better-sqlite3, migrations
│   │   ├── routes/          ← API endpoints (sync, auth)
│   │   └── sync/            ← lógica de merge
│   └── package.json
└── shared/                  ← tipos e constantes compartilhados
    ├── types.js
    └── relations.js
```

## Wireframes como referência

Os wireframes estão na pasta `wireframes/` como arquivos **React JSX**.

Como o app também é React, os wireframes podem servir como ponto de partida direto — copiar componentes, extrair lógica de layout, reaproveitar estrutura. Mas lembre: wireframes usam inline styles e tudo num arquivo só. Na implementação, separar em componentes, usar CSS modules ou styled-components, e organizar em pastas.

O sidebar de navegação que aparece nos wireframes (com lista de todas as telas) é **apenas uma ferramenta do protótipo** pra navegar entre telas. Não faz parte do app real.

Arquivos:
- `wireframe-v21.jsx` — **Wireframe principal** com todas as telas
- `wireframe-scrollado.jsx` — **Demo de scroll behavior** (antes/depois de scrollar)

Para visualizar: colar o JSX num playground React (CodeSandbox ou StackBlitz).

## Autenticação — detalhes

Passphrase de 2 palavras da biodiversidade brasileira. Sem email, sem senha, sem OAuth.

### Pool de palavras (organizadas por categoria)

```
Flora (30): jatobá, ipê, aroeira, babaçu, buriti, pequi, jacarandá, embaúba, mandacaru, seringueira, pau-brasil, cedro, imbuia, peroba, sucupira, guapuruvu, araucária, jequitibá, canela, sassafrás, palmito, bacuri, murici, umbu, sapucaia, maçaranduba, copaíba, andiroba, faveiro, angico

Fauna (30): tucano, sabiá, quati, capivara, arara, guará, tamanduá, jaguatirica, uirapuru, tatu, jabuti, sagui, boto, sucuri, jacaré, piranha, garça, coruja, beija-flor, papagaio, lontra, anta, paca, preguiça, mico, lobo-guará, seriema, ema, jacú, curió
```

Cada passphrase = 1 flora + 1 fauna. Exemplo: `aroeira · sabiá`

Com 30×30 = **900 combinações**, margem confortável pra ~200 participantes + staff + testes + perdas.

**Normalização na validação**: tratar acentos e case. `jatoba` = `jatobá`, `Tucano` = `tucano`. Usar `.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()` na comparação.

### Fluxo

1. **Antes do evento**: rodar script que gera combinações únicas e salva no banco do servidor
2. **Exportar CSV**: `flora,fauna` — organização distribui por email/mensagem
3. **No app**: tela de entrada com 2 campos de texto (flora + fauna). Pessoa digita as palavras que recebeu
4. **Servidor**: normaliza acentos/case e valida a combinação. Se primeiro uso, cria `Item(person)` e vincula. Se já usada, retorna o person existente
5. **Multi-device**: digitar a mesma passphrase em outro celular = mesmo perfil (sync)
6. **Sem "esqueci senha"**: procura a organização, que tem o CSV

**Importante**: passphrases NÃO são pré-vinculadas a nomes. A organização distribui um papel/mensagem com 2 palavras pra cada pessoa. A identidade se cria no primeiro uso, quando a pessoa preenche o perfil.

### Implementação server-side

```sql
CREATE TABLE passphrases (
  word1 TEXT NOT NULL,  -- flora
  word2 TEXT NOT NULL,  -- fauna
  person_id TEXT,       -- NULL até primeiro uso
  created_at TEXT NOT NULL,
  PRIMARY KEY (word1, word2)
);
```

### Script de geração (`scripts/generate-passphrases.js`)

O script deve:
1. Gerar todas 900 combinações únicas de flora × fauna (30×30)
2. Inserir no banco `passphrases` com `person_id = NULL`
3. Exportar CSV: `flora,fauna`

```
# Exemplo de saída CSV:
jatobá,tucano
jatobá,sabiá
jatobá,quati
...
aroeira,sabiá
...
```

Gerar 900 combinações (30×30). Pode distribuir um subset.
CSV pode ser importado em Google Sheets pra a organização gerenciar quem recebeu qual.

## Offline-first — como funciona na prática

### Sem Wi-Fi (estado normal no campo)
- App funciona 100% com SQLite local
- Todas as leituras vêm do banco local
- Escritas (novo post, interesse em atividade, etc.) são salvas localmente + registradas como `ops` pendentes
- Ícone discreto de "não sincronizado" (não alarmante — é o estado normal)

### Com Wi-Fi (quando conecta na rede local do acampamento)
- **Sync v1**: pull ao abrir o app + botão manual de sync
- Envia ops pendentes → servidor (push)
- Recebe ops de outros → aplica no banco local (pull)
- Indicador visual de sync (ícone gira brevemente)
- **Não depende de internet externa** — Wi-Fi local entre dispositivos e Raspberry Pi
- **v2**: sync automático por detecção de Wi-Fi

### Conflitos
- Last-write-wins por timestamp do device (praticamente tudo é single-author, sem risco real)
- Para posts/mensagens: append-only, sem conflito real
- Para edições de perfil: só o dono edita, LWW funciona
- Para notas wiki (v2): detecção de conflito + exibição das duas versões

## Decisões de design (e por quê)

Registro das escolhas feitas durante o design pra manter consistência em decisões futuras.

| Decisão | Escolha | Por quê |
|---|---|---|
| Nome da seção de comunidades | **Rodas** (não "Rede", "Tópicos", "Círculos") | "Roda de conversa" é referência brasileira forte, evoca coletividade não-hierárquica. Combina com o espírito do acampamento |
| Ícone das Rodas | Dois círculos concêntricos (não hashtag, não grafo) | Casa com a metáfora visual de "roda" |
| Estrela (não check) pro interesse/seguir | ★ dourada | Metáfora de "favoritar" é mais universal que "marcar". Mesma linguagem em atividades e rodas |
| Sem campo Instagram no perfil | Removido, virou "Outros links" genérico | Nem todo mundo tem Instagram. "Outros links" aceita qualquer coisa: GitHub, site, portfolio, Instagram, TikTok |
| Passphrase com palavras (não código alfanumérico) | Palavras da biodiversidade brasileira | Mais memorável, culturalmente relevante, acessível pra público não-técnico |
| Tags de interesse com autocomplete (não lista fixa) | Input com dropdown conectado + criar nova tag | Evita duplicação ("agroecologia" vs "Agroecologia"), mas permite criação livre |
| Seções da roda reordenáveis com setas (não drag) | ▲▼ simples, primeira = tab padrão | Funciona em qualquer device, sem complexidade de drag-and-drop touch. Implementar drag depois se der tempo |
| Composer inline na carga, FAB ao scrollar | Começa expandido, vira botão flutuante | Na chegada o usuário vê que pode postar. Depois de scrollar, não quer perder espaço vertical |
| Navbar esconde ao scrollar pra baixo | Padrão Instagram/Twitter/Chrome | Ganho de ~72px em telas mobile. Reaparece ao scrollar pra cima |
| Ordem da navbar: Rodas · Registros · Agenda · Gente · Mapa | Agenda no centro (default) | O mais usado no dia a dia. Rodas e Registros são secundários à esquerda, Gente e Mapa à direita |

## Navegação (5 tabs)

```
Rodas · Registros · Agenda · Gente · Mapa
  #        □□         📅       👥      🗺
```

**Agenda** é o tab central e default ao abrir o app.

### Telas por seção

```
Rodas       → Grid de rodas → Roda (detalhe com tabs) → Thread / Nota
Registros   → Feed coletivo → Thread → Caderno pessoal
Agenda      → Lista por dia → Atividade (detalhe)
Gente       → Lista pessoas → Perfil pessoa → Chat 1:1
Mapa        → Imagem estática com labels
```

Fluxo especial: **Onboarding → Perfil → Agenda**

## Terminologia

| Termo no app | Significado |
|---|---|
| **Rodas** | Comunidades/tópicos temáticos (inspirado em "roda de conversa"). Antes chamado de "Rede" e "Tópicos" |
| **Registros** | Mural/timeline coletivo do acampamento. Diário compartilhado |
| **Caderno pessoal** | Notas privadas (só o autor vê) |
| **Roda** (singular) | Um tópico/comunidade específica com suas seções |

## Modelo de dados (Fractopia)

> **Documentação completa**: [modelo-dados.md](./modelo-dados.md) — tipos, relações, arquitetura SQL↔RDF, caminho Fractopia.

Tudo é um nó num grafo. Links tipados conectam tudo.

### Item (entidade universal)

```sql
CREATE TABLE items (
  id         TEXT PRIMARY KEY,
  type       TEXT NOT NULL, -- person|activity|post|note|node|link|message|space
  creator_id TEXT,
  content    TEXT NOT NULL, -- JSON, schema varia por type
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
```

#### Content JSON por tipo

```
person:   { name, bio, photo_uri, contacts: {email, phone, links: [{url, label}]}, interests: [] }
activity: { title, description, time_start, time_end, space_id, day }
post:     { text, post_type: note|moment|idea|question|tip|announce, photo_uri?, is_private: bool }
note:     { title, body_markdown, pinned: bool }
node:     { emoji, title, description, pinned: bool, sections: [conversas,registros,links,atividades], discovery: "listed"|"unlisted", join_policy: "open"|"invite", membership_default: "manual"|"all_participants", write_policy: "all"|"admins", invite_code, custom_tabs: [] }
link:     { url, title, description }
message:  { text }
space:    { name, x, y, description }
```

### Edge (relação universal)

```sql
CREATE TABLE edges (
  id         TEXT PRIMARY KEY,
  source_id  TEXT NOT NULL,
  target_id  TEXT NOT NULL,
  relation   TEXT NOT NULL,
  creator_id TEXT,
  position   INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);
```

#### Relações

```
posted_in     →  Post pertence a Node (conversas) ou Mural global
reply_to      →  Post/Message responde a outro Post/Message
interested_in →  Person tem interesse em Activity
member_of     →  Person participa de Node
connected_to  →  Node↔Activity, Node↔Node, Note↔Note, Note↔Activity
child_of      →  Sub-nota filha de nota raiz; Link/Note pertence a Node
located_at    →  Activity acontece em Space
references        →  Post referencia Activity/Person/Node/Tag/Space
sent_to           →  Message direcionada a Person (creator_id = remetente)
admin_of          →  Person administra Node (criador da roda + quem ele promover)
```

### Índices

SQLite suporta JSON nativo (`json_extract()`) e permite índices sobre campos JSON. Com o volume do evento (~3k items, ~10k edges) tudo roda em <1ms, mas os índices garantem que continua assim.

```sql
-- Essenciais: todo JOIN do app passa por aqui
CREATE INDEX idx_items_type        ON items(type);
CREATE INDEX idx_items_type_created ON items(type, created_at);
CREATE INDEX idx_items_creator     ON items(creator_id);
CREATE INDEX idx_edges_source_rel  ON edges(source_id, relation);
CREATE INDEX idx_edges_target_rel  ON edges(target_id, relation);
CREATE INDEX idx_edges_relation    ON edges(relation);

-- JSON: queries que filtram por campos dentro do content
CREATE INDEX idx_items_day         ON items(json_extract(content, '$.day'))       WHERE type = 'activity';
CREATE INDEX idx_items_private     ON items(json_extract(content, '$.is_private')) WHERE type = 'post';
CREATE INDEX idx_items_pinned      ON items(json_extract(content, '$.pinned'))    WHERE type IN ('node', 'note');
CREATE INDEX idx_items_space       ON items(json_extract(content, '$.space_id'))  WHERE type = 'activity';

-- Sync
CREATE INDEX idx_ops_synced        ON ops(synced) WHERE synced = 0;
CREATE INDEX idx_ops_seq           ON ops(seq);
```

Nota: `json_extract()` em índices funciona no SQLite 3.38+ (2022). Tanto `better-sqlite3` (server) quanto `sql.js`/`wa-sqlite` (client) suportam.

### Consultas principais

```sql
-- Agenda (todas atividades de um dia)
SELECT * FROM items WHERE type='activity' AND json_extract(content,'$.day') = 'sab';

-- Minha agenda
SELECT i.* FROM items i
JOIN edges e ON e.target_id=i.id AND e.relation='interested_in' AND e.source_id=:me
WHERE i.type='activity';

-- Registros (mural público, por dia)
SELECT * FROM items WHERE type='post' AND json_extract(content,'$.is_private') = false
ORDER BY created_at DESC;

-- Rodas que participo
SELECT i.* FROM items i
JOIN edges e ON e.target_id=i.id AND e.relation='member_of' AND e.source_id=:me
WHERE i.type='node';

-- Conversas de uma roda
SELECT i.* FROM items i
JOIN edges e ON e.source_id=i.id AND e.target_id=:node_id AND e.relation='posted_in'
WHERE i.type='post' ORDER BY i.created_at;

-- Registros auto-linkados a uma roda (via atividades conectadas)
-- 1. Atividades da roda
SELECT target_id FROM edges WHERE source_id=:node_id AND relation='connected_to';
-- 2. Posts que referenciam essas atividades
SELECT i.* FROM items i
JOIN edges e ON e.source_id=i.id AND e.relation='references' AND e.target_id IN (:activity_ids);
```

### Volume estimado e performance

```
~200 persons + ~50 activities + ~2000 posts + ~30 nodes + ~200 notes + ~500 messages + ~100 links
≈ 3.000 items, ~10.000 edges

Qualquer query com os índices acima: <1ms
Query mais pesada (registros auto-linkados, 2 JOINs): <5ms
```

Não precisa de cache, paginação ou otimização prematura. SQLite lida com isso tranquilamente. Só adicionar `LIMIT` nas listagens se quiser scroll infinito.

## Telas — Detalhes de UX

### Onboarding
- Logo "LabLab" (Lab em verde, Lab em clay)
- 2 campos de texto para digitar as palavras-passe (flora + fauna)
- Cada campo mostra check verde quando preenchido
- Botão "Entrar" fica ativo quando 2 palavras preenchidas

### Perfil (edição)
- Foto (opcional, circular com ícone de câmera)
- Nome (obrigatório)
- Bio curta (placeholder: "planto código e colho feijão")
- Email (opcional)
- Telefone / Signal / WhatsApp (opcional)
- Outros links: lista dinâmica com label + url + remover. "+Adicionar link"
- Interesses: tag chips com autocomplete
  - Input com tags selecionadas como chips removíveis
  - Typing abre dropdown conectado ao input (sem gap visual)
  - Mostra tags existentes como sugestões com ícone +
  - Opção "+ Criar 'nova tag'" se não existir
  - Tags são compartilhadas entre todos os usuários

### Agenda
- Header: "Agenda" + data
- Toggle "Minha agenda" (filtrar só interessados)
- Filtro de espaço (dropdown)
- Day pills horizontais (Sex, Sáb, Dom, Seg...)
- Card "Próxima na sua agenda" (destaque escuro)
- Lista de atividades com horário, título, local, nº interessados
- Status visual: past (opaco), now (badge AGORA), future

### Atividade (detalhe)
- Título, horário, local (clicável → mapa)
- Estrela de interesse (toggle): preenchida = na minha agenda
- Descrição
- Participantes (avatares + contagem)
- Rodas relacionadas (emoji + título, clicável)
- Notas relacionadas (autor + roda pai, clicável)

### Registros (mural)
- Header "Registros" + subtítulo "Diário coletivo do acampamento"
- Banner "Caderno pessoal — só você vê" (link pro caderno)
- Compositor inline: "Registrar algo no mural coletivo..."
  - Expande com: tipos (nota, foto, ideia, anúncio), vincular atividade, indicador público
- Feed agrupado por dia
- Cada post: avatar, nome, tempo, badge de tipo, texto, foto?, atividade vinculada, nº respostas
- Filtros: por atividade, por tipo, por espaço

### Caderno pessoal
- Input direto no topo: "Anotar algo rápido..." + botão send
- Lista de notas privadas abaixo

### Gente
- Busca unificada: "Buscar nome ou interesse..."
  - Clique abre autocomplete com filtro por interesse (tags)
  - Tag selecionada aparece como chip no campo
- Lista de pessoas: avatar, nome, bio, tags de interesse

### Perfil pessoa (visualização)
- Avatar grande, nome, bio
- Contatos: email, telefone, links (genéricos)
- "Participa de": lista de rodas (emoji + título, clicável)
- Botão "Enviar mensagem"

### Chat 1:1
- Bolhas de mensagem simples, timestamps

### Mapa
- Imagem estática do acampamento com labels nas áreas
- Cada área marcada com ponto + nome

### Rodas (grid)
- Header "Rodas" + subtítulo "Conexões do acampamento"
- Busca: "Buscar roda..."
- Seções ordenadas:
  1. 📌 Fixados (cards largos com borda dourada)
  2. ⭐ Seguindo (grid 2col com estrela dourada)
  3. Demais (grid 2col)
- Card: emoji, título, descrição (2 linhas), nº posts, nº pessoas, atividade vinculada
- Card "Nova roda" com borda dashed

### Roda (detalhe)
- Header: emoji grande + título + descrição + criador + nº pessoas
- Botão seguir: pill "★ Seguindo" / "★ Seguir" alinhado à direita do título
- Tabs dinâmicas (só as habilitadas + Info):
  - **Conversas**: posts do fórum + input no bottom
  - **Notas**: lista wiki com sub-notas aninhadas. Nota raiz → sub-notas *(v2 — se der tempo)*
  - **Atividades**: atividades conectadas
  - **Registros**: posts do mural auto-linkados via atividades
  - **Links**: lista curada de URLs
  - **Info**: rodas relacionadas, membros

### Criar roda
- Emoji picker (grid 4x4)
- Nome da roda (input)
- Descrição (textarea)
- Seções: checkboxes com setas ▲▼ para reordenar
  - Conversas, Notas, Registros, Links, Atividades
  - Descrição na segunda linha de cada seção
  - Ordem da lista define tab padrão (primeiro = default)
- Se "Atividades" ativa: seletor de atividades pra conectar

### Nota (detalhe / wiki)
- Título editável
- Corpo em markdown com links internos
- Barra de edição com formatação + botão "Vincular"
  - Vincular abre menu de 2 níveis: tipo → busca → seleciona
  - Tipos: Nota desta roda, Atividade, Pessoa, Link externo
- Sub-notas listadas abaixo

## Scroll Behavior (implementar)

Ao scrollar para baixo, a tela ganha espaço vertical com transições suaves:

### Navbar inferior
- **Esconde** ao scrollar ↓ (translateY para fora)
- **Reaparece** ao scrollar ↑
- Ganho: ~72px
- Padrão: Instagram, Twitter/X, Chrome mobile

### Header
- **Colapsa** de título grande + subtítulo → linha única compacta
- Filtros movem pro header colapsado (versão mini)
- Ganho: ~40-44px

### Registros específico
- Banner "Caderno pessoal" esconde ao scrollar (acessível por outro caminho)
- Compositor inline → FAB flutuante (botão redondo canto inferior direito)
  - FAB abre o compositor overlay ao clicar
  - Na carga inicial da tela, mostrar compositor inline (não flutuante)
- Ganho total: ~212px

### Agenda específico
- Card "Próxima na sua agenda" esconde ao scrollar
- Day pills ficam mais compactos (menos padding)
- Ganho total: ~200px

## Sync (event sourcing)

### Princípio central: LWW (Last Write Wins) por timestamp

Funciona pra quase tudo porque praticamente todo conteúdo é single-author. Só quem criou um post, mensagem, perfil ou roda edita aquele item. Não existe o cenário perigoso de LWW (duas pessoas editando o mesmo item).

- **Posts**: single-author, editável pelo criador. LWW por item. Sem risco.
- **Mensagens**: single-author, imutáveis na prática. LWW por item. Sem risco.
- **Perfil (person)**: single-author (só eu edito meu perfil). LWW por item. Sem risco.
- **Nodes (rodas)**: criador edita título/descrição. LWW por item. Sem risco.
- **Edges**: criar/deletar, raramente update. LWW por item. Sem risco.
- **Notas wiki (v2)**: potencialmente multi-author — ver abaixo.

**Sequência do servidor (seq)**: o timestamp do device é usado pra LWW quando necessário. O `seq` do servidor é usado pra saber "o que é novo desde meu último pull" — paginação, não resolução de conflito. Isso evita problemas de clock skew entre devices.

### Notas colaborativas (v2)

Notas wiki podem ter múltiplos autores editando. Estratégia escalonada:

1. **v2 inicial — LWW + detecção de conflito.** Ao salvar, checar se `updated_at` no servidor mudou desde a leitura. Se mudou, avisar: "Essa nota foi editada por [Fulano] enquanto você escrevia. Ver as duas versões?" Mostra as duas versões, usuário escolhe ou faz merge manual. Simples, cobre 95% dos casos.
2. **Se der problema — LWW por bloco.** Quebrar nota em array de blocos (parágrafos). Cada bloco tem seu `updated_at`. Ana edita parágrafo 1, Carlos edita parágrafo 3 → sem conflito.
3. **Provavelmente nunca — CRDT (Yjs).** Merge automático, tempo real. Mas muda completamente o modelo de sync e é um projeto dentro do projeto.

### Schema de ops

```sql
CREATE TABLE ops (
  id          TEXT PRIMARY KEY,
  seq         INTEGER,          -- preenchido pelo servidor na recepção (auto-increment)
  type        TEXT NOT NULL,    -- 'create' | 'update' | 'delete'
  table_name  TEXT NOT NULL,    -- 'items' | 'edges'
  item_id     TEXT NOT NULL,
  data        TEXT NOT NULL,    -- JSON dos campos
  author_id   TEXT NOT NULL,
  device_id   TEXT NOT NULL,    -- identificar qual device enviou
  timestamp   TEXT NOT NULL,    -- timestamp do device, usado pra LWW
  synced      INTEGER DEFAULT 0
);
```

### Fluxo de sync

```
Client → Server (push):
  POST /api/sync/push
  Body: [ops com synced=0]
  Server atribui seq incremental a cada op
  Para creates: insere no banco
  Para updates: compara timestamp — se op é mais recente que o atual, aplica. Senão, descarta.
  Retorna confirmação com seqs atribuídos
  Client marca ops como synced=1

Server → Client (pull):
  GET /api/sync/pull?since=:last_seq&me=:person_id
  Server retorna todas ops com seq > last_seq (com filtro de privacidade)
  Client aplica ops no banco local, guarda last_seq
```

**Sync v1 é pull ao abrir o app + botão manual de sync.** Automático por detecção de Wi-Fi fica pro v2.

## Privacidade e sync

### Filtragem server-side no /sync/pull

**O servidor NUNCA envia para um device:**
- Items com `is_private=true` de outro autor (caderno pessoal)
- Messages de conversas onde o device owner não é participante
- Conteúdo de rodas `discovery="unlisted"` + `join_policy="invite"` onde o user não tem edge `member_of` ou `admin_of`

**Implementação no endpoint /sync/pull:**

```
GET /api/sync/pull?since=:last_seq&me=:person_id

Filtros aplicados pelo servidor antes de enviar:
1. Excluir ops de items WHERE type='post' AND json_extract(data,'$.is_private')=true AND author_id != :person_id
2. Excluir ops de items WHERE type='message' AND :person_id NOT é participante da conversa
3. Excluir ops de items pertencentes a rodas com discovery='unlisted' AND join_policy='invite' WHERE :person_id não tem edge member_of ou admin_of pra essa roda
```

**Nota:** rodas `listed` podem aparecer no explorar. Rodas `unlisted+invite` não aparecem em lista/busca para não participantes; acesso é por link/QR.

### Permissões de escrita (validação server-side)

O client cria ops normalmente. O servidor valida permissão no `/api/sync/push` antes de aplicar cada op. Se inválida, rejeita a op e retorna erro.

**Regras de permissão para edges:**

```
interested_in:      criar/deletar: só a própria pessoa (source_id = author_id da op)
member_of:
  roda open:        qualquer pessoa cria pra si mesma
  roda invite:      criar só via fluxo de convite validado (invite_code)
  deletar:          a própria pessoa (sair) ou admin_of da roda (remover)
admin_of:
  criar:            automático pro criador da roda + admin existente pode criar novos
  deletar:          só se houver pelo menos 1 admin restante
posted_in / reply_to: author_id da op = creator_id do post/mensagem sendo vinculado
references:         author_id da op = creator_id do post
connected_to / child_of: respeitar write_policy da roda (all|admins)
```

**Regras de permissão para items:**

```
create: qualquer pessoa autenticada
update: apenas creator_id do item (ou admin_of se for item dentro de roda)
delete: apenas creator_id do item (ou admin_of da roda)
```

**Implementação:** no endpoint `/api/sync/push`, antes de aplicar cada op, rodar `validatePermission(op, authorId)`. Se falhar, retornar `{ rejected: [{ op_id, reason }] }` junto com os aceitos.

## Design tokens

```js
const colors = {
  bg: "#F8F5F0",       // fundo geral (off-white quente)
  white: "#FFFFFF",     // cards, inputs
  soil: "#3D2E1F",      // primária (marrom terra)
  soilMid: "#5C4A37",   // variação
  leaf: "#4A7C59",      // verde (ações, tags ativas)
  leafBg: "#ECF3E8",    // fundo verde claro
  clay: "#C67D4A",      // terracota (caderno, destaque)
  clayLight: "#F5E6D8", // fundo terracota claro
  sand: "#EAE4DA",      // bordas, separadores
  sandMid: "#D8D0C4",   // bordas inativas
  ink: "#2A2520",        // texto principal
  inkMuted: "#8A8278",   // texto secundário
  inkLight: "#BAB4AA",   // texto terciário / placeholder
  gold: "#C89B2A",       // favoritos, estrela
  goldBg: "#FDF8EA",     // fundo dourado
  red: "#BF4E3A",        // erro, alerta
};

const fonts = {
  mono: "'SF Mono', 'Cascadia Code', 'Courier New', monospace",  // labels, meta
  serif: "'Georgia', 'Palatino', serif",                          // títulos
  body: "-apple-system, 'Segoe UI', system-ui, sans-serif",       // corpo
};
```

## Infra e operação do evento

O app roda num servidor local (Raspberry Pi ou similar) na rede Wi-Fi do acampamento.

### Tarefas de infra (antes do evento)
- Setup do Raspberry Pi com Node.js, better-sqlite3, servidor Fastify
- Configurar rede Wi-Fi local (roteador dedicado, SSID "lablab")
- Hostname local acessível (ex: http://lablab.local ou IP fixo tipo 192.168.1.1)
- Testar com 5-10 celulares simultaneamente (Android e iOS, Chrome e Safari)
- Teste de cenário: abrir app → usar offline → conectar Wi-Fi → sync
- Script de backup automático do SQLite (cron a cada 1h, copia pra USB)
- Script de seed com dados iniciais (atividades da agenda, espaços do mapa)

### Plano de recovery
- Se o Pi cair: reiniciar. SQLite é resiliente a crash.
- Se o banco corromper: restaurar último backup do USB.
- Se Wi-Fi cair: o app continua funcionando offline. Sync quando voltar.
- Plano B radical: se tudo der errado, o app funciona 100% offline sem sync. Cada pessoa tem seus dados locais.

### Requisitos de hardware
- Raspberry Pi 4 (ou qualquer computador com Linux)
- Roteador Wi-Fi com alcance pro espaço do acampamento
- Pen drive USB pra backups
- Cabo ethernet (Pi → roteador)

## Documentacao auxiliar

| Arquivo | Conteudo |
|---|---|
| `docs/etapas.md` | Estado do projeto (o que esta feito, o que falta) |
| `docs/modelo-dados.md` | Modelo de dados completo |
| `docs/design-system.md` | Design system (audit + spec) |
| `docs/design-system-guia.md` | Checklist CSS obrigatoria |
| `docs/known-issues.md` | Bugs e limitacoes documentadas. Consultar antes de mexer em sync/permissoes/LWW. |
| `docs/context/devlog.md` | Historico de desenvolvimento |
| `docs/context/planos/` | Planos de implementacao ativos |
| `docs/context/.old/` | Docs e planos superados |
