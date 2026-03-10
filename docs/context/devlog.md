# LabLab — Devlog

Histórico de desenvolvimento. Cada entrada registra o que foi feito, decisões tomadas, bugs encontrados e correções.

---

## 2026-03-10 — Plano de sprint final pré-evento (demanda -> etapas -> riscos)

### Contexto
Foi solicitada a consolidação da demanda final pré-evento em um documento único, mantendo rastreabilidade com a lista original e vinculando com frentes de implementação.

### O que foi feito
- Criado `docs/plano-sprint-final-pre-evento.md` com:
  - mapeamento ponto a ponto da demanda original (P01..P17),
  - vínculo de cada ponto com etapa sugerida e áreas de código impactadas,
  - overview geral das etapas E1..E9 com escopo, pré-requisitos e saída esperada,
  - considerações gerais de sequência e priorização,
  - riscos preliminares (produto/UX, técnico e operação) e checklist de preparação.

### Decisões
- Mantida a estratégia de entrega incremental: pequenas correções primeiro (E1/E2), integrações médias depois (E3-E7) e operação crítica no fechamento (E8/E9).
- Upload de imagens com fila offline permanece explicitamente faseado (MVP online primeiro).

---

## 2026-03-06 — Handoff: Performance e Responsividade (snapshot)

### O que falta (prioridade)
1. Fechar benchmark antes/depois documentado nas telas críticas.
2. Completar paginação em `useRodaRegistros` e `useTopicoPosts`.
3. Aplicar lazy render adicional em `Caderno`, `Topico` e blocos de `RodaDetalhe`.
4. Split admin/viewer em `useRodaBase` para evitar queries caras em não-admin.
5. Avaliar `useDeferredValue` apenas em hooks não críticos.
6. Ajustar estratégia fina de persistência (`flush`/checkpoint) com validação de risco.

### Estado atual
1. PR1 e PR2 concluídos (N+1, memo, índices, picker com debounce/limit).
2. PR3 parcial: `hydratePosts` extraído + instrumentação de performance centralizada na camada DB.
3. PR4 concluído: modo perf dev-only com bridge `window.acampatopiaPerf`.
4. PR4.1 em andamento: paginação entregue para Chat, Caderno, Registros e Thread.
5. Persistência local otimizada: `SAVE_DEBOUNCE_MS` ajustado para `500ms`.
6. Scroll-hide recalibrado com `expandTravel` global em `200px`.
7. Scrollbars ocultas globalmente via `tokens.css`.

### Observações de segurança/risco já registradas
1. `React.memo` em `PostCard` depende de imutabilidade de props.
2. Comparator do `PostCard` foi mantido conservador para garantir update em edit de conteúdo/autor/refs.
3. Se houver mutação in-place de objetos no fluxo, o memo pode mascarar update e precisa revisão.

### Referência
Plano detalhado atualizado em `docs/context/planos/plano-performance-responsividade.md`.

---

## 2026-03-05 — CadernoFilterBar: filtros multi-eixo para Registros

### Contexto
Os filtros do Caderno eram 4 pills planos (Global/Rodas/Atividades/Tudo). Adaptado o padrão BarraWobble da Agenda para criar um sistema multi-eixo colapsável com personalidade.

### O que foi feito

**Componentes compartilhados extraídos:**
- `POST_TYPES` movido para `shared/types.js` (antes duplicado em Composer e PostCard)
- `Dropdown` extraído de FilterShowcase para `components/ui/Dropdown.jsx` + CSS module
- Composer.jsx e PostCard.jsx atualizados para importar de `shared/types.js`
- FilterShowcase.jsx atualizado para importar Dropdown compartilhado

**`useRegistros.js` expandido:**
- Novo `ScopeFilter = { ALL, MY_ACTIVITIES, MY_NODES }` (exportado)
- Novos estados: `typeFilter` (Set), `textFilter` (string), `topicFilter` (array), `spaceFilter` (string|null)
- Batch queries: `postTagMap` (post→tags via references), `postRefMap` (post→activities via references)
- Space filter via `located_at` edges
- MY_ACTIVITIES: posts cujas atividades referenciadas intersectam interesses do user
- MY_NODES: posts com posted_in em nodes do user (member/admin)

**`CadernoFilterBar.jsx` + `.module.css` (novo):**
- Scope rail com slider medido (useRef + useEffect + offsetLeft/offsetWidth), wobble animation
- Type pills com wobble por-tipo via `typeKeys` state object (cada tipo tem key independente)
- Extras row: Space dropdown (roxo terroso `#8B6E99`), Topic dropdown, busca
- Busca estilo Agenda: overlay na strip com `useReferencePicker`, autocomplete agrupado por tipo
  - Enter → textFilter, selecionar tag → topicFilter, selecionar space → spaceFilter
- Colapsado: scope buttons + divider + "filtrar" com dots coloridos + divider + lupa
- Frase natural abaixo (em ambos os modos) quando há filtros ativos
- Todas as cores em rgba semi-transparente (sem opacity CSS que esbranquiça)

**Harmonização Agenda ↔ Caderno:**
- SCOPE_COLORS da Agenda migrados de cores opacas (#F5F0E6) para rgba (rgba(216,208,196,0.55))
- boxShadow substituído por border com rgba em todos os pills da Agenda
- Cor do espaço unificada: `#8B6E99` (roxo terroso) em ambos, novo color `"purple"` no Dropdown
- Tópico pill: TOPICO_BG `#DDD4C6` → `rgba(160,150,135,0.25)` com border
- Animações usam vars CSS globais: `motion-wobble-settle`, `--motion-duration-wobble`, `--motion-ease-out`

**Banner caderno pessoal compactado:**
- Padding reduzido (10px 16px → 6px 16px), border-radius 12→8, fontes 1-2px menores, ícone 18→14px

### Decisões
- `typeFilter` vazio = mostra todos (não "nenhum = nada")
- Colapsado por padrão, sem chevron no collapsed (mais limpo)
- Space filter em vez de person filter (mais útil para contexto de acampamento)
- rgba em vez de opacity CSS para transparência (evita whitewashing de children)
- Per-type wobble keys (não global) para animação independente de cada pill

### Validação
- `npm run build` (ok, sem erros)

---

## 2026-03-05 — Pente fino pós-revisão (Fase 2: Atividades)

### Contexto
Após revisão das mudanças não commitadas da Fase 2 (criar/editar atividade), foram aplicados ajustes de segurança e robustez antes de abrir PR.

### Correções aplicadas
- **Permissão de tags em atividade (HIGH)**:
  - `server/src/sync/permissions.js` agora valida `relates_to`/`tagged_with` com source `activity` usando a mesma regra de edição da atividade (`creator` ou `presenter`).
  - Coberto em **create** e **delete** de edge. Antes, qualquer usuário autenticado podia anexar/remover tags de atividades de terceiros via op direta.
- **Validação parcial de activity (MEDIUM)**:
  - `validateActivityContent(content, { allowPartial: true })` não exige mais `title` quando o campo não está presente no payload.
  - Se `title` vier no payload, continua obrigatório e não-vazio.
  - Mantém compatibilidade com updates parciais sem afrouxar validação quando o campo é enviado.

### Validação
- `node --check server/src/sync/permissions.js` (ok)
- `npm run build` (ok)

### Decisão confirmada
- Filtro **Facilito** permanece mostrando apenas atividades em que a pessoa está em `presents` (não inclui atividades só por ser criador).

---

## 2026-03-04 — Fase 1: Núcleo de Uso Diário

### Contexto
V1 do Acampatopia precisa fechar pontos de identidade, privacidade e UX diária antes do evento. Fase 1 cobre: login com nome, avatar emoji, privacidade de perfil, fix de edição em tópicos e fix da agenda. Plano em `docs/plano-v1-pontos.md`.

### T1. Login com nome
- **Migração 005**: `login_name_raw` e `login_name_norm` na tabela `passphrases`
- **auth.js**: login agora requer `name`. Primeiro login cria person com nome. Login subsequente valida nome contra `login_name_norm`. Contas pré-migração (norm IS NULL): valida contra `person.content.name` se existe, senão aceita e fixa.
- **Normalização**: `normalize()` — NFD + strip accents + lowercase + trim, mesma em auth.js e seed.
- Profile update sincroniza `login_name_raw`/`login_name_norm` quando nome muda.
- `avatar_emoji` validado server-side (string, max 8 chars).

### T2. Onboard com 3 campos
- Onboard.jsx: 3 campos ("Seu nome", "Palavra 1", "Palavra 2"), sem "flora"/"fauna".
- useAuth.jsx: `login(name, word1, word2)` → body `{ name, word1, word2 }`.

### T3. Seed com login_name
- seed-activities.js: `setLoginName` prepared statement + `normalizeForLogin()`.
- Cleanup limpa `login_name_raw = NULL, login_name_norm = NULL`.

### T4. Privacidade no perfil
- Profile.jsx: 2 checkboxes (Mostrar atividades/rodas, Mostrar registros), default ligados.
- usePessoa.js: `privacy_show_activities !== false`, `privacy_show_records !== false`.
- Pessoa.jsx: seções rodas/atividades ocultadas quando `!isMe && !privacy_show_activities`; dono sempre vê e recebe aviso amigável ("Só você está vendo...").
- Pessoa.jsx: adicionada seção de registros no fim da página, mostrada apenas para a própria pessoa (nunca para terceiros).
- `privacy_show_records` continua reservado para fase futura (registros públicos no perfil).

### T5. Avatar emoji
- Profile.jsx: `EMOJI_OPTIONS` (32 emojis), picker grid, `avatarEmoji` state.
- **Propagação em 14 hooks**: `avatar_emoji: c.avatar_emoji || undefined` (não `|| null` — Avatar default param `emoji = '🌱'` só funciona com undefined).
- **Propagação em 8 componentes**: PersonCard, ConversationRow, PostCard, Chat, Atividade, RodaDetalhe, Topico, Pessoa.
- Avatar.jsx: nenhuma mudança (já aceitava `emoji` prop).

### T6. Fix edição de posts em Tópicos
- useRegistros.js (useTopicoPosts): adicionado `updatePost` callback.
- Topico.jsx: `onSave={updatePost}` no PostCard.

### T7. Próximas independente do dia selecionado
- useAgenda.js: `todayActivities`, `todayProcessed` sempre baseados em TodayKey.
- `nowActivities` e `upcomingActivities` filtram de `todayProcessed`.
- **Extensão cross-day**: `futureDaysActivities` busca atividades de dias futuros. `upcomingActivities` preenche com atividades de dias seguintes quando hoje esgota (até 4 items).
- ProximasBanner: mostra dia (ex: "Qui 10:00") para atividades de outros dias.

### T8. Batch queries no useAgenda
- `interestCounts`: `SELECT ... IN (...) GROUP BY` em vez de N queries individuais.
- `buildSpaceNameMap()`: batch de space names por dia.
- Mesmo padrão para `todayInterestCounts` e `todaySpaceNameMap`.

### Bug fixes (revisão de código)
- **Tela branca no onboarding**: Profile.jsx usava `useNavigate()` fora de `<BrowserRouter>`. Fix: App.jsx envolve Profile de novos usuários com `<MemoryRouter>`.
- **JSON.parse sem try/catch**: useAgenda.js (6 locais), useConversas.js (3 locais) — corrigidos com try/catch + skip/fallback.
- **updatePost sem validação de ownership**: useRegistros.js (3 instâncias), useThread.js — adicionado `creator_id === personId` + `type='post' AND deleted_at IS NULL` + try/catch no JSON.parse.
- **updateProfile error path**: useAuth.jsx — `res.json()` sem try/catch no path de erro. Fix: usa `parseApiPayload()` + guard `data?.person`.
- **Codex P1 — Nome travado em contas pré-migração**: validação contra `person.content.name` antes de persistir.
- **Codex P2 — Avatares em branco**: `|| null` → `|| undefined` em 14 hooks.

### Decisões
- MemoryRouter (não BrowserRouter) para Profile no onboarding — evita mudança de URL.
- useSyncContext retorna NOOP_CTX quando fora do SyncProvider — tags adicionadas no onboarding sincronizam quando o user entra no app.

---

## 2026-03-04 — Tópicos (tela de tag + ajustes)

### Contexto
Tags existiam na infra (items `type: 'tag'`, edges `interested_in`, `relates_to`, `references`) mas não tinham tela própria, cor era inconsistente (verde no perfil/gente, marrom nos registros), e não havia campo de descrição. Plano em `docs/.old/plano-topicos.md`.

### O que foi implementado

**Server — permissions.js**:
- `validateTagContent(db, content, itemId, { allowPartial })`: validação de name (obrigatório, imutável) e description (opcional, string)
- Autorização: qualquer pessoa autenticada pode atualizar tags (descrição colaborativa)
- Validação no create e update de tags

**Client — hooks**:
- `useTags.js`: adicionados `updateDescription(tagId, description)` e `toggleInterest(tagId, tagName, add)`. `allTags`/`myTags` agora incluem `description`
- `useTopico.js` (NOVO): retorna `{ tag, pessoas, rodas, atividades, isInterested }`. Pessoas incluem interests (N+1 aceitável no MVP). Rodas filtram `discovery !== 'unlisted'`. Atividades via `relates_to`
- `useTopicoPosts` em `useRegistros.js` (NOVO): mesma shape de `useActivityPosts`, com filtro de privacidade (exclui posts node-scoped de rodas unlisted onde user não é membro)
- `usePessoa.js`: interests mudou de `string[]` para `{ id, name }[]`
- `useGente.js`: tagMap e allTags agora retornam objetos `{ id, name }` em vez de strings

**Client — páginas**:
- `Topico.jsx` + `Topico.module.css` (NOVOS): tela de detalhe de tópico com header (hashtag, badge, nome, conexões), descrição editável inline com aviso comunitário, toggle "Tenho interesse", seções Rodas → Atividades → Pessoas → Registros. Registros com Composer pré-tagado + PostCards
- `Profile.jsx`: adicionado botão de logout (com confirm) abaixo do Salvar. Fix scroll (removido `min-height: 100vh`)
- `RodaDetalhe.jsx`: adicionada seção de tópicos na aba Info (pills marrons clicáveis)

**Rotas e navegação**:
- Rota `/topicos/:tagId` em App.jsx
- Tags clicáveis em: `ReferenceChip.jsx`, `PostCard.jsx`, `Pessoa.jsx`, `PersonCard.jsx`, `Rodas.jsx`
- `PostCard.jsx`: backLabel "Tópico" para navegação de volta

**Cor marrom unificada** (verde → marrom em 4 CSS):
- `Pessoa.module.css`, `PersonCard.module.css`, `Rodas.module.css`, `NovaRoda.module.css`

**Labels "tag" → "tópico"**:
- `NovaRoda.jsx`, `EditarRoda.jsx`, `useReferencePicker.js`, `Composer.jsx`

### Bugs encontrados e corrigidos durante implementação
- Tags não clicáveis: eram `<span>` estáticos sem onClick. Interesses eram `string[]` sem ID → mudado para `{ id, name }[]`
- Scroll quebrado na tela de tópico: faltava `overflow-y: auto` e `flex: 1`
- **Codex P1 — Privacy breach**: posts node-scoped de rodas unlisted apareciam no feed de tópico. Corrigido com filtro `unlistedHidden` em `useTopicoPosts`
- **Codex P2 — Name erasure**: update de tag sem `name` no payload podia apagar o nome. Corrigido: `allowPartial` agora exige `name` em todo update + validação de imutabilidade contra DB

### Pente fino (code review)
- Removidas classes CSS não utilizadas `.postRow` e `.postText` de `Topico.module.css`
- Adicionado backLabel "Tópico" em `PostCard.jsx` para rota `/topicos`

### Decisões
- Descrição de tag é colaborativa (qualquer pessoa pode editar), com aviso na UI
- Nome de tag é imutável (server rejeita tentativa de mudança)
- Atividades aparecem no tópico via `relates_to` (não `interested_in`)
- Não implementado delete de tag na UI (admin resolve por script)
- N+1 query para interests das pessoas no tópico: aceitável no MVP (~3-5 pessoas por tópico)

---

## 2026-03-04 — Reescrita do modelo-dados.md

### Contexto
Doc estava desatualizado após implementação de Rodas, Tags, e revisão de código. Faltavam tipos (`tag`, `chat_seen`), relações (`relates_to`, `shared_in`), campos de `node` mudaram, e a intro era pouco clara.

### O que mudou
- **Intro reescrita**: "Tudo é nó, tudo é link" — 3 parágrafos + diagrama ASCII do grafo completo + exemplo narrativo concreto (Ana posta na roda Agroecologia)
- **Tipos de item atualizados**: adicionados `tag` (ID determinístico `tag-{normalizado}`) e `chat_seen` (ID `{personId}-chatseen-{otherPersonId}`). Node expandido com todos os campos novos (`section_write_policy`, `custom_tabs`, `sections`, `discovery`, `join_policy`, `membership_default`, `write_policy`) + tabela de valores/defaults + restrições canônicas
- **Relações reescritas**: diagrama ASCII completo + tabela com colunas (Relação, Source→Target, Descrição, Quem cria/deleta). Adicionadas `shared_in`, `relates_to`, `references`. Marcadas como legado: `following`, `pending_member_of`. Marcada deprecated: `tagged_with`
- **Seção nova — Membership e visibilidade**: `isEffectiveMember` (lógica em 4 passos), ocultação de nodes `unlisted` no sync, propagação transitiva, limitação conhecida (revogação não propaga via pull)
- **Seção nova — Scopes de post**: tabela de normalização (`global`/`mural`/ausente → `global`, `node`/`forum` → `node`, `activity` → `activity`) com referência a `normalizeScope()`
- **Conversão RDF atualizada**: adicionadas `relates_to`, `shared_in`, `references`, `admin_of`, `posted_in`, `connected_to` na tabela de vocabulários
- **Tabela de estado de implementação removida**: substituída por nota "este doc reflete o código atual" com lista de fontes de verdade
- **Seções mantidas sem alteração**: arquitetura SQL como grafo, caminho futuro Fractopia, volume e performance

### Fontes de verdade cruzadas
- `shared/types.js` — todos os 10 ItemType cobertos, 6 PostType cobertos
- `shared/relations.js` — todas as 15 Relation cobertos (12 ativas + 3 legado/deprecated)
- `shared/isEffectiveMember.js` — lógica documentada fielmente
- `server/src/sync/permissions.js` — validação de node content, post content, e todas as edges conferidas
- `server/src/sync/visibility.js` — regras de ocultação documentadas
- `client/src/db/schema.sql` — DDL, indexes e constraints especiais incluídos

---

## 2026-02-26 — Refinamentos visuais e review fixes

### BootstrapLoader: planta SVG com efeito de desenho
- Substituído sprout de `<div>` (stem/leafLeft/leafRight/bud com border-radius hacks) por inline `<svg>` com 4 `<path>` bezier.
- Efeito "drawing itself" via `stroke-dashoffset` — caule desenha primeiro, folhas desdobram, botão aparece por último.
- Sway suave (±1.5°) quando `visualGrow > 0.8`.
- Removidos `.sprout`, `.stem`, `.leafLeft`, `.leafRight`, `.bud` e 3 keyframes do CSS.

### Tela de login (Onboard)
- Removidos círculos com números (1/2) dos inputs — campos diretos com label flora/fauna.
- Logo aumentado de 42px para 54px.

### Agenda: banners Agora e Próximas
- **NowBanner colapsável**: começa fechado, clique abre lista + scrolla pras atividades "agora" na timeline. Clique de novo fecha sem scroll. Chevron roda 180°. Animação via `grid-template-rows: 0fr → 1fr`.
- Header mudou de "[título] (agora)" para "**Agora:** [título]" — label em bold vermelho, mais destaque.
- Dots vermelhos removidos dos items da lista (ficam só no header).
- **ProximasBanner**: adicionado label "de interesse" no header (mono 9px, ink-muted, próximo do "próximas").
- **Banners só no dia de hoje**: `nowActivities` e `upcomingActivities` retornam `[]` quando `selectedDay !== TodayKey`. Corrige bug de countdown negativo em dias futuros (P2 da review).
- **Auto-scroll no mount**: ao abrir a Agenda, scrolla instantaneamente pro card "agora" do meio da lista (`block: 'center'`). Roda uma vez (`didAutoScroll` ref).
- Scroll do NowBanner (clique) usa `block: 'start'` e `behavior: 'smooth'`, com double-rAF pra esperar layout do banner expandido.

### Review fixes (da análise de código)
- **Memória no bootstrap**: `chunks.length = 0` após concatenar bodyText, liberando referências dos Uint8Array antes do JSON.parse (reduz pico de memória).

---

## 2026-02-26 — Etapa 7b: Review fixes

Revisão de código pós-Etapa 7b identificou bugs e gaps de segurança. Correções:

### P1 — Blockers
- **`permissions.js` validTypes hardcoded**: faltavam `question` e `tip` na lista de post_types válidos — posts desses tipos eram rejeitados no push. Fix: importar `PostType` de `shared/types.js` e derivar `VALID_POST_TYPES = Object.values(PostType)`. Aplicado tanto no create (L36) quanto no update (L140).
- **`permissions.js` delete de edges incompleto**: validação de delete só cobria `interested_in`, `following` e `sent_to`. Faltava `reply_to` e `references` — qualquer pessoa podia deletar edge de referência ou resposta de outra. Fix: adicionar check de ownership (creator_id do post source) para essas relações.
- **`Composer.jsx` reset ignora defaultPrivate**: após enviar post, `handleSubmit` e `reset()` faziam `setIsPrivate(forcePrivate)`, ignorando `defaultPrivate`. Na Atividade com filtro "Meus", Composer voltava para público. Fix: `setIsPrivate(forcePrivate || defaultPrivate)` em ambos.

### P2 — Importante
- **`items.js` e `sync.js` JSON parse fail-open**: múltiplos `catch {}` vazios em filtros de privacidade. Se content JSON corrompido, item/edge passava sem filtro → potencial vazamento de posts privados. Fix: fail-closed em todos os catches — excluir item se não parseia, ou assumir privado na dúvida.
- **`Atividade.jsx` referência removível na edição**: ao editar post na atividade, o usuário podia remover o chip da atividade no Composer de edição, perdendo o vínculo. Fix: `onSave` no PostCard agora força `activityId` nos referenceIds.

### Extras (fora do plano original)
- **Path `/registros` → `/caderno`**: a tab já se chamava "Caderno" mas a rota ainda era `/registros`. Renomeado em App.jsx, Nav.jsx, Registros.jsx, Caderno.jsx, Thread.jsx. Caderno pessoal movido para `/caderno/pessoal`. BackButtons atualizados.
- **JSON.parse guards no client**: `useRegistros.js`, `useThread.js`, `useCaderno.js` — `.map()` com `JSON.parse` trocados por `for...of` com try/catch. Posts com content corrompido são pulados silenciosamente em vez de crashar a tela.

### P3 — Documentação
- `etapas.md`: tipos de post atualizados (nota, momento, ideia, dúvida, dica, anúncio), caderno pessoal e registros na atividade adicionados à Etapa 7, Etapa 10 marcada como implementada.

---

## 2026-02-25 — Etapa 7b: Registros na Atividade + Refinamentos do Composer e PostCard

### Registros na página da Atividade
- **`useActivityPosts(activityId, { onlyMine })`** adicionado em `useRegistros.js` — query posts com edge `references` para a atividade, com filtro "Geral" (públicos + meus privados) ou "Meus" (só meus incluindo privados)
- **`Atividade.jsx`**: substituído placeholder por Composer funcional + lista de PostCards. Composer pré-vinculado à atividade via `initialValues`. Toggle segmentado "Geral" / "Meus" com cores verde/clay
- **`Atividade.module.css`**: removido `.placeholder`, adicionado `.postList`, `.registrosHeader`, `.filterToggle`, `.filterOption`, `.filterOptionAll` (verde), `.filterOptionMine` (clay)

### PostCard — redesign feed variant
- **Novo layout "feed"** (content-first): badge de tipo no topo esquerdo, texto full-width, autor no footer. Variant anterior preservada como "social" (avatar no topo, para conversas)
- **Removido `isRoot`**: thread agora usa o mesmo layout feed com `hideComments`. Removidos CSS `.root`, `.authorNameRoot`, `.textRoot`
- **Refs em pills clicáveis**: ícones por tipo (calendar, people, hash, hashtag, pin), navegação ao clicar, collapse separado para tags vs outros (MAX=3 cada, botão +N)
- **Tags em cor diferente**: fundo `var(--sand)`, texto `var(--soil-mid)`. Outros refs: fundo verde suave `#E8EFE5`, texto `#5E7A5E`
- **Badge "caderno pessoal"**: indicador discreto em clay para posts privados (ícone eye + texto)
- **"(editado)"** movido para direita do badge de tipo no topo
- **Botão editar** com `margin-left: auto` nos comentários (alinhado à direita)
- **Footer clicável** apenas no footer de comentários (não no card inteiro)

### Composer — refinamentos
- **Layout reestruturado**: linha superior (Conectar + Visibilidade), linha inferior (type pills à esquerda + Cancelar + Submit à direita)
- **Visibilidade** movida pro topo do card, perto da borda, pill com fundo colorido (verde público, clay privado)
- **Type pills**: label só no selecionado, ícones nos demais — cabe 5 tipos numa linha
- **Botão submit circular** com ícone `plus` (criar) ou `check` (editar)
- **Ref picker**: quando aberto, esconde type pills e botão ok/cancelar, sugestões aparecem direto abaixo do input
- **`collapseOnBlur`**: padrão para modo root, preserva draft ao colapsar
- **`defaultPrivate` prop**: sincroniza estado de privacidade com filtro externo (toggle "Meus" na Atividade)
- **Textarea margin-bottom**: 36px para separação visual clara

### Novos tipos de post
- **`PostType.QUESTION`** ("Dúvida"): ícone `question` (interrogação em círculo), cor azul `--blue: #5B7FA6` / `--blue-bg: #EDF2F7`
- **`PostType.TIP`** ("Dica"): ícone `book` (livro aberto), cor verde `var(--leaf)` / `var(--leaf-bg)`
- **"Anotação" renomeada para "Nota"**
- Tokens `--blue` e `--blue-bg` adicionados em `tokens.css`
- Bordas `.borderQuestion` e `.borderTip` no PostCard CSS

### ReferenceChip — cores unificadas
- Verde suave `#E8EFE5`/`#5E7A5E` para refs normais (era `var(--leaf-bg)`/`var(--leaf)` gritante)
- Marrom `var(--sand)`/`var(--soil-mid)` para tags
- Ícone de close usa mesma cor do chip

### Cores unificadas no Composer
- `refSearchInline`, `refSearchRow`: borda e fundo verde suave (`#5E7A5E`/`#E8EFE5`)
- `visibilityPublic`: mesmo verde suave
- Ícones de link: `#5E7A5E` quando ativo
- `replyPickerWrap`: padding interno adicionado
- `refSearchRow`: margens ajustadas (`6px 16px 10px`)

### Ícones
- **`question`** adicionado: círculo com interrogação (SVG multi-path)
- **`book`** atualizado: livro aberto (duas páginas em V)

### Navegação
- Tab "Registros" renomeada para "Caderno" em `Nav.jsx`
- `Registros.jsx`: TopBar compacto com subtítulo "Diário coletivo do acampamento"

### Arquivos tocados
| Arquivo | Mudança |
|---|---|
| `shared/types.js` | +PostType.QUESTION, +PostType.TIP |
| `client/src/styles/tokens.css` | +--blue, +--blue-bg |
| `client/src/components/ui/Icon.jsx` | +question, book atualizado |
| `client/src/components/layout/Nav.jsx` | Registros → Caderno |
| `client/src/hooks/useRegistros.js` | +useActivityPosts com filtro onlyMine |
| `client/src/pages/Atividade.jsx` | Composer + PostCards + toggle Geral/Meus |
| `client/src/pages/Atividade.module.css` | +registrosHeader, +filterToggle, -placeholder |
| `client/src/pages/Registros.jsx` | TopBar compacto com sub |
| `client/src/pages/Thread.jsx` | isRoot → hideComments |
| `client/src/components/registros/PostCard.jsx` | Feed variant, refs pills, privateBadge, -isRoot |
| `client/src/components/registros/PostCard.module.css` | Feed styles, ref pills, privateBadge, -root styles |
| `client/src/components/registros/Composer.jsx` | Layout refactor, defaultPrivate, type pills compact |
| `client/src/components/registros/Composer.module.css` | visibilityRow, bottomRow, cores unificadas |
| `client/src/components/registros/ReferenceChip.jsx` | Cores por tipo (tag vs outros) |
| `client/src/components/registros/ReferenceChip.module.css` | Verde suave + tag marrom |
| `client/src/components/registros/ReferencePicker.module.css` | max-height aumentado |

---

## 2026-02-25 — Etapa 7: Fixes do review rodada 2

5 correções (4 P1, 2 P3) consolidadas de duas reviews externas:

**[P1] Vazamento de privacidade no pull para updates de posts privados (sync.js):**
- Ops `update`/`delete` não têm `type` no payload (só `{id, content, updated_at}`). O filtro de privacidade no pull só checava `data.type`, que era undefined para updates.
- Fix: para ops `update`/`delete` de items, consultar item real no DB por `op.item_id` para determinar tipo, creator e privacidade. Aplicado tanto no set de `privatePostIds` (filtragem de edges) quanto no filtro principal de items.

**[P1] Falta de LWW no client pull de updates (useSync.js):**
- Servidor grava op na tabela `ops` ANTES de aplicar LWW. Quando LWW rejeita (timestamp stale), a op fica gravada com seq mas UPDATE não executa. Client recebia essa op via pull e aplicava cegamente, sobrescrevendo dado local mais recente.
- Fix: antes de aplicar UPDATE no pull, comparar `data.updated_at` com `updated_at` local. Se local >= remoto, ignorar (continue).

**[P1] Permissions não verifica deleted_at (permissions.js):**
- Queries de `reply_to`, `references` e `sent_to` não checavam `deleted_at IS NULL`. Permitia criar edge para item deletado.
- Fix: adicionado `AND deleted_at IS NULL` em 6 queries (reply_to src/tgt, references src/tgt, sent_to src/tgt).

**[P3] Caderno puxava useRegistros() desnecessariamente (Caderno.jsx, useCaderno.js):**
- `useRegistros()` executava a query pesada do feed público inteiro só para usar `createPost` e `updatePost`.
- Fix: copiado `createPost` e `updatePost` para `useCaderno.js`. Caderno.jsx agora usa apenas `useCaderno()`. `formatDayHeader` importado direto de useRegistros (é função utilitária, não o hook).

**[P3] Dedup de sync log esconde erros consecutivos diferentes (useSync.js):**
- Dedup eliminava entries consecutivas do mesmo tipo, escondendo `push-rejected` com counts diferentes ou `error` com messages diferentes.
- Fix: dedup restrita a `statusTypes = ['disconnected', 'auth-error']`. Erros, push-rejected etc. sempre aparecem no log.

**Decisão arquitetural: por que não adicionar `item_type` à tabela ops:**
- Lookup por PK é <0.1ms, churn desproporcional (migration em server+client, ~10 call sites, backfill).
- Pode valer como melhoria estrutural antes do evento, mas não nesta rodada.

---

## 2026-02-25 — Etapa 7: Fixes do review de Registros

7 correções identificadas na review (2 P1, 2 P2, 3 P3):

**[P1] IDs de edge divergentes quebram sync (useThread.js, useRegistros.js):**
- `uuid()` era chamado duas vezes — uma para `itemId` e outra para `data.id`. O servidor rejeitava porque `permissions.js:52` exige `data.id === op.item_id`.
- Fix: gerar UUID uma vez e reutilizar. `const edgeId = uuid(); mutate({ itemId: edgeId, data: { id: edgeId, ... } })`.
- Afetava: `useThread.js` (reply_to + references), `useRegistros.js` (references). Padrão já correto em useAgenda, useChat, useTags.

**[P2] Listener de rede usa syncState stale (useSync.js):**
- O `useEffect` dos listeners `online/offline` lia `syncState` via closure, mas dep array só tinha `[doSync]`. Quando syncState mudava para `auth-error`, o handler `handleOnline` ainda via o valor antigo e resetava para `idle`.
- Fix: `syncStateRef` (useRef) mantido em sync por um useEffect separado. O listener lê `syncStateRef.current` em vez da variável de estado.

**[P2] Validação de post não cobre update (permissions.js, items.js):**
- `permissions.js` validava shape de `post` só em `create`. Um `update` com content inválido passava, e depois `JSON.parse` nos filtros de privacidade do bootstrap/pull podia quebrar.
- Fix: validação de shape adicionada no bloco de update de items (post_type no enum, text é string, is_private é boolean). Validação mais branda que create (campos opcionais no update).
- `items.js` bootstrap: `JSON.parse(item.content)` envolvido em try/catch para não derrubar o endpoint com content corrompido.

**[P2] Agrupamento por dia em UTC (useRegistros.js, useCaderno.js):**
- `d.toISOString().slice(0,10)` usa UTC. Posts perto da meia-noite caíam no dia errado.
- Fix: trocado por `getFullYear()/getMonth()/getDate()` com padding — timezone local.

**[P3] push-rejected não aparecia no SyncIndicator:**
- `useSync.js` registrava entries `type: 'push-rejected'` no log, mas `LogEntry` no `SyncIndicator.jsx` não renderizava esse tipo (retornava `null`).
- Fix: case adicionado com estilo `logRowError` e contagem pluralizada.

**[P3] Contador do dia mostrava total parcial com lazy render (Registros.jsx):**
- `group.posts.length` mostrava o total do grupo visível (cortado pelo batch), não o total real.
- Fix: `totalCount: group.posts.length` preservado antes do corte. Renderização usa `group.totalCount`.

**[P3] "Comentar" em replies era no-op (PostCard.jsx):**
- Bloco `.replyAction` com "Comentar" nas replies não fazia nada (sem sub-replies nessa versão).
- Fix: bloco removido do modo reply.

---

## 2026-02-25 — Etapa 6: Registros (Mural)

### Shared
- **`REFERENCES: 'references'`** adicionado a `shared/relations.js` — relação genérica post→{activity,person,node,tag,space}
- **`PostType.PHOTO` → `PostType.MOMENT`** em `shared/types.js` — renomeado para refletir melhor a semântica

### Server
- **Permissions** (`server/src/sync/permissions.js`):
  - Validação de conteúdo de `post` (post_type no enum, text string, is_private boolean)
  - Validação de edge `reply_to` (source é post do autor, target é post existente, target não é privado de outro)
  - Validação de edge `references` (source é post do autor, target existe e type in whitelist)
- **Pull** (`server/src/routes/sync.js`): filtrar edges que referenciam posts privados de outros
- **Bootstrap** (`server/src/routes/items.js`): mesmo filtro de edges privados

### Seed
- 10 posts raiz (6 públicos variados + 1 privado), 5 replies, 8 references para atividades/pessoas/tags/espaços
- Cleanup expandido: limpa posts e edges de pessoas de teste na re-execução

### Client — Hooks
- **`useRegistros.js`**: feed de posts raiz públicos agrupados por dia, com refs/reply counts batch, `createPost()`, `localVersion` counter
- **`useThread.js`**: root post + replies + refs, `sendReply()` com herança de privacidade do root
- **`useCaderno.js`**: posts privados raiz do autor, agrupados por dia, read-only
- **`useReferencePicker.js`**: busca items por tipo com LIKE, seleção múltipla, agrupado por tipo

### Client — Componentes (`components/registros/`)
- **`ReferenceChip`**: chip clicável/informativo com ícone por tipo, navegação quando há rota, modo removível
- **`PostCard`**: card com avatar, nome, tempo relativo, badge de tipo, texto, refs, reply count. Modos: feed (clicável), root, reply
- **`ReferencePicker`**: input de busca + resultados agrupados + seleção múltipla com chips removíveis
- **`Composer`**: modo root (inline expandível com tipo/visibilidade/refs) e modo reply (compacto)

### Client — Páginas
- **`Registros.jsx`**: TopBar, banner caderno, composer inline, feed agrupado por dia, lazy render com IntersectionObserver
- **`Thread.jsx`**: BackButton, root post, lista de replies, composer de reply
- **`Caderno.jsx`**: BackButton, lista de posts privados por dia, read-only

### Rotas
- `/thread/:postId` e `/caderno` adicionados em `App.jsx`
- Nav reconhece `/thread` e `/caderno` como parte da tab Registros

---

## 2026-02-25 — Tags e relações com tags

### Decisões de design: relações pessoa↔tag e item↔tag

Tags são items no grafo (`type: 'tag'`, content: `{ label }`). Duas relações distintas conectam coisas a tags:

- **`interested_in`** (person→tag): interesse pessoal. Reutiliza a relação já existente (person→activity). source_id deve ser o próprio usuário (validação em permissions.js).
- **`relates_to`** (item→tag): associar qualquer item (post, roda, atividade) a um tópico/tag. Criada por qualquer pessoa autenticada (validação genérica de creator_id).

**Alternativas descartadas:**
- `HAS_TAG` — proposta inicialmente como relação dedicada pessoa→tag, descartada em favor de reusar `interested_in` (mesma semântica: "tenho interesse nesse tópico").
- `tagged_with` — originalmente no CLAUDE.md para posts→activities, substituída por `references` (implementação paralela, semântica mais clara para post↔atividade).

**Adicionado `RELATES_TO: 'relates_to'`** em `shared/relations.js`. Sem regra adicional em permissions.js — a validação genérica (creator_id = token) já cobre.

---

## 2026-02-24 — Etapa 6: Gente + Chat

### Server: remoção de filtros de privacidade (v1 — acampamento de confiança)

- **Removido strip de contacts** no bootstrap (`items.js`) e pull (`sync.js`). Contacts agora são visíveis a todos — a pessoa decide o que preencher no perfil.
- **Removida exclusão de messages** no bootstrap. Necessário para chat 1:1.
- **Removido filtro de edges `authored`** no bootstrap e pull. Substituído por relação `sent_to`.

### Relação `sent_to` (substitui `authored` para mensagens)

- Adicionado `SENT_TO: 'sent_to'` em `shared/relations.js`, removido `AUTHORED`.
- Mensagem = `Item(type: 'message')` + `Edge(relation: 'sent_to', source_id: message.id, target_id: destinatário.id)`.
- Conversa entre A e B = todas mensagens cujas edges `sent_to` apontam pra B (criadas por A) + apontam pra A (criadas por B).

### Hooks criados

- `useGente.js` — lista de pessoas, busca por nome, filtro por tags de interesse, allTags para autocomplete
- `usePessoa.js` — dados completos de uma pessoa (contacts, interests, rodas que participa)
- `useChat.js` — mensagens 1:1 entre two persons, sendMessage cria item + edge + schedulePush
- `useConversas.js` — lista de conversas agrupadas por "outra pessoa", última mensagem, ordenada por recente

### Componentes

- `PersonCard.jsx` — card de pessoa na lista (avatar 44px, nome, interesses em dot-separated)
- `ConversationRow.jsx` — row de conversa (avatar 46px, nome+time na mesma linha, lastMessage)

### Páginas

- `Gente.jsx` — reescrita com sub-tabs pill segmentada (Pessoas | Conversas), busca com dropdown de tags autocomplete, lista de pessoas/conversas
- `Pessoa.jsx` — perfil com avatar 88px ring, nome serif soil, tags leaf-bg, botão "Enviar mensagem" com ícone, contatos com emoji icons, rodas como cards
- `Chat.jsx` — bolhas com borderRadius 18 e canto cortado (5px), timestamps mono 10px, input bar com send button circular 44px

### Rotas e navegação

- Adicionadas rotas `/gente/:personId` (Pessoa) e `/chat/:personId` (Chat) no `App.jsx`
- Nav.jsx: `/chat` paths reconhecidos como parte da tab Gente

### Visual alinhado com wireframes

Ajustes feitos após primeira implementação para alinhar com wireframe-v21.jsx:
- SubTabs pill segmentada (sand bg, white active) em vez de underline tabs
- Busca com search box visual (não input puro), dropdown com shadow e border-radius 12
- Tags de filtro como chips leaf-bg dentro do search box
- Avatar sizes: 44px (lista), 46px (conversas), 88px+ring (perfil), 34px (chat header)
- Pessoa: contacts com emoji icons, rodas como cards com borda, nome em soil
- Chat: bubbles com corner cut, send button 44px, input rounded 24px

---

## 2026-02-24 — Etapa 5: segunda rodada de fixes (review)

5 correções da segunda review:

1. **Workbox uploads cache regex** (`vite.config.js`): `urlPattern: /^\/uploads\//` nunca dava match porque Workbox compara contra URL absoluta. Trocado por função `({url}) => url.pathname.startsWith('/uploads/')`.

2. **Ghost interest multi-device**: Delete de edge por UUID falhava cross-device (cada device gera UUID diferente). Implementado **delete semântico** — quando a op inclui `source_id + target_id + relation`, deleta pela tripla em vez do ID. Aplicado em `server/src/sync/apply.js`, `client/src/hooks/useSync.js` (pull), e `useAgenda.js` (ambos toggleInterest passam dados semânticos no delete). Fallback por ID mantido para backward compat.

3. **Filtro de privacidade de edges**: Pull e bootstrap enviavam todas as edges, incluindo `authored` (chat 1:1). Adicionado filtro que exclui edges com `relation = 'authored'` onde o token não é source nem target. Aplicado em `server/src/routes/sync.js` (pull) e `server/src/routes/items.js` (bootstrap).

4. **Regressão sync reativo na Agenda**: `useSyncContext` não era importado, `syncVersion` não estava nos deps dos useMemos, `schedulePush()` não era chamado após toggleInterest. Restaurado tudo: import, extração de `{ syncVersion, schedulePush }` em ambos hooks, `syncVersion` como dep em 7 useMemos (useAgenda) + 1 (useAtividade), `schedulePush()` após cada toggleInterest.

5. **Console.logs de debug**: 3 `console.log` em useAgenda.js (linhas 53, 64, 77) removidos.

---

## 2026-02-24 — Etapa 5: finalização, UI do SyncIndicator, review fixes

### Finalização PWA

- Restaurado `basicSsl` no `vite.config.js` (removido acidentalmente numa iteração anterior)
- Removido `InstallBanner` (componente + CSS): desnecessário, banner de instalação nativo do browser é suficiente
- Gerados ícones PWA placeholder (`client/public/icon-192.png`, `icon-512.png`): círculo marrom com "LL"
- Build limpo verificado

### Redesign do SyncIndicator

O indicador original (ícones cloud-ok/cloud-off com texto) era ilegível em mobile e destoava do tema do app. Redesenhado do zero com foco em sutileza e linguagem visual orgânica:

**Dot luminoso** — Um ponto verde (`#5a9e6a`) com glow (`box-shadow`) é o indicador principal. Sempre verde quando online. Sem mudança de cor por estado — a cor fixa transmite calma.

**Ripple orgânico** — Dois pseudo-elementos (`::before`, `::after`) animam ondas concêntricas a partir do dot com durações co-primas (9s e 14s, padrão repete a cada 126s). O resultado é um pulso que parece vivo e não-mecânico. Animações usam apenas `transform` e `opacity` (GPU-accelerated).

**Estado pending** — Quando tem ops não sincronizadas, o ripple fica mais forte e rápido (2.5s, opacidade 0.45, borda verde). Comunica urgência visual sem alarmar.

**Spinner de sync** — Ícone `sync` girando aparece à esquerda do dot durante push/pull. Posicionado com `position: absolute` para não deslocar o dot (evita "agonia" visual).

**Badge offline** — Pill com ícone `cloud-off` + "Sem rede". Fundo sand, texto soil. Proeminente mas integrado ao tema.

**Badge erro** — Pill com `cloud-off` + "Erro". Fundo vermelho claro. Na prática, erros de servidor (Pi reiniciando) são tratados como "offline" — o estado de erro é para falhas reais.

**Painel de histórico** — Tap no indicador abre dropdown com:
- Header "Histórico" (sem tecnicismos)
- Barra de pendentes (count, fundo clay-light) quando aplicável
- Log das últimas 30 ações: ↑ enviados, ↓ recebidos, "Sem rede", "Falhou" com timestamp

**Arquivos:**
- `client/src/components/ui/SyncIndicator.jsx` — redesenhado (135 linhas)
- `client/src/components/ui/SyncIndicator.module.css` — redesenhado (240 linhas)

### Sync log e melhorias no useSync

- `syncLog` state (max 30 entries) com `addLog()` callback
- `pendingCount` state (número, não só boolean) exposto no context
- Push loga apenas quando accepted+rejected > 0
- Pull filtra ops do próprio device (`op.device_id !== myDevice`) para não contar ecos
- Pull só loga quando `fromOthers > 0`
- `schedulePush()` chama `updatePendingCount()` imediatamente (antes do debounce)
- Minimum 1.2s de syncing state visível (evita flash)
- Erros de rede/servidor tratados como "offline" (não "error") — Pi pode reiniciar

### Review de código — fixes aplicados

**[P1] Reassignment de const no pull (sync.js:63-91):**
- `for (const op of allOps)` seguido de `op = { ...op }` crasharia em strict mode
- Fix: criadas variáveis `sanitizedData` e spread `{ ...op, data: ... }` sem reatribuir `op`

**[P1] UNIQUE index em edges (deduplicação multi-device):**
- Dois devices podiam criar edges duplicadas (mesmo source+target+relation)
- Fix: `CREATE UNIQUE INDEX IF NOT EXISTS idx_edges_semantic ON edges(source_id, target_id, relation)` — server migration `003_edges_unique.sql` + client `schema.sql`. INSERT OR IGNORE cuida do resto.

**[P1] Op órfã no race condition do login (auth.js):**
- Se dois devices criavam person para a mesma passphrase simultaneamente, o perdedor limpava o person mas não a op
- Fix: `DELETE FROM ops WHERE item_id = ? AND author_id = ?` junto com o DELETE do person

**[P2] Profile update sem transação (auth.js):**
- UPDATE items e createServerOp rodavam fora de transação — crash entre os dois deixaria inconsistência
- Fix: envolvido em `db.transaction()`

**[P3] Console.logs de debug (useAgenda.js):**
- 3 `console.log` de debug removidos

**[P3] ORDER BY no push (useSync.js):**
- Query de ops pendentes agora usa `ORDER BY rowid ASC` para enviar na ordem de criação

---

## 2026-02-23/24 — Etapa 5: Sync + PWA

Sync era originalmente Etapa 9. Antecipada para Etapa 5 porque o bootstrap-only era um workaround frágil (sem push, sem privacidade, sem multi-device). Melhor garantir que sync funciona antes de construir mais features em cima.

Plano detalhado em `plano-sync.md`. Decisões de design relevantes documentadas lá (bootstrap vs pull(since=0), contrato de op.data, cursor do pull, ops rejeitadas, etc.).

### Fase 1 — Write path: mutate() + device identity

**Arquivos criados:**
- `client/src/db/device.js` — `getDeviceId()` gera UUID na primeira chamada, persiste no localStorage (`lablab-device-id`). Identifica o dispositivo nos ops.
- `client/src/db/mutate.js` — `mutate({ opType, table, itemId, data, authorId })`: escrita atômica com transação SQLite explícita (BEGIN → mutação → insert op → COMMIT → saveDb()). Não usa `execute()` para evitar double-saveDb. Em caso de erro: ROLLBACK → nunca persiste mutação sem op ou vice-versa. Suporta create/update/delete para items e edges.

**Migração de call sites:**
- 4 chamadas `execute()` em `useAgenda.js` (2 no toggleInterest de useAgenda, 2 no toggleInterest de useAtividade) substituídas por `mutate()` com contrato de op.data completo (snapshot da row).

### Fase 2 — Server sync infra

**Migration:**
- `server/src/db/migrations/002_sync_meta.sql` — tabela `sync_meta` com `next_seq=1` inicial

**Sync core (`server/src/sync/`):**
- `apply.js`:
  - `getNextSeq(db)` — lê e incrementa atomicamente (deve rodar dentro de transação)
  - `applyOp(op, db)` — fluxo completo: duplicata check (retorna seq existente sem consumir novo) → atribui seq → insere op → aplica no items/edges. LWW para updates/deletes (compara `op.timestamp` contra `MAX(updated_at, COALESCE(deleted_at, ''))`). Delete atualiza `updated_at` junto com `deleted_at` para evitar que update antigo "reviva" item deletado.
  - `createServerOp(db, {...})` — cria op com `device_id='server'`. Usada pelo auth.js em login e profile update.
- `permissions.js`:
  - `validatePermission(op, tokenPersonId, db)` — v1 mínima: author_id = token, source_id check para interested_in/following, creator_id check para update/delete de items.

**Endpoints (`server/src/routes/sync.js`):**
- `POST /api/sync/push` — auth via X-Token. Transação `db.transaction()` que para cada op: validatePermission → applyOp. Retorna `{ accepted: [{op_id, seq}], rejected: [{op_id, reason}] }`.
- `GET /api/sync/pull?since=N` — auth via X-Token. `me` derivado do token (sem query param — vetor de spoofing). Query base `SELECT * FROM ops WHERE seq > ? ORDER BY seq ASC`. `latest_seq` capturado da query base ANTES de filtrar (cursor avança mesmo com ops invisíveis). Filtros: exclui posts privados de outros, strip contacts de persons de outros. Retorna `{ ops, latest_seq }`.

**Modificações em rotas existentes:**
- `server/src/routes/auth.js` — `createServerOp` chamada em `firstLoginTxn` (create person) e `PUT /api/auth/profile` (update person). Garante que ações do auth entram no fluxo de ops.
- `server/src/routes/items.js` — Bootstrap agora requer X-Token, filtra private posts de outros, strip contacts de persons de outros, exclui messages, retorna `latest_seq`.
- `server/src/index.js` — Rota sync registrada.

### Fase 3 — Client sync engine

**`client/src/hooks/useSync.js`** — substitui `useSeedLoader`. Hook central:
- **Initial load**: se `last_seq` não existe no localStorage → bootstrap via `GET /api/bootstrap` → insere items/edges no SQLite local → guarda `latest_seq`. Se já existe → pula direto pro sync.
- **doSync()**: push (envia ops com `synced=0` → marca accepted como `synced=1`, rejected como `synced=-1` com envelope JSON `{original_data, reject_reason}`) + pull (recebe ops → aplica idempotentemente via INSERT OR REPLACE/IGNORE → atualiza cursor).
- **Detecção de rede**: `navigator.onLine` + listeners `online`/`offline`. Sync automático ao reconectar.
- **Estados**: `initialLoading`, `syncState` (idle|syncing|error|offline), `hasPendingOps`, `error`, `retry`.

**`client/src/contexts/SyncContext.jsx`** — Context que roda useSync e expõe tudo. SyncProvider envolve AuthenticatedApp.

**`client/src/App.jsx`** — useSeedLoader removido. SyncProvider envolve AuthenticatedApp. AuthenticatedApp consome useSyncContext para loading/error/retry.

### Fase 4 — SyncIndicator UI

- `client/src/components/ui/SyncIndicator.jsx` + `.module.css` — botão no canto superior direito do AppShell. Estados visuais:
  - idle + sem pending → cloud-ok cinza claro (discreto)
  - syncing → ícone sync girando (animação CSS `spin 1s linear infinite`)
  - idle + pending → cloud-ok + dot laranja (ops não sincronizadas)
  - offline → cloud-off cinza
  - error → cloud-off vermelho
  - Tap dispara `doSync()`
- `Icon.jsx` — ícones `cloud-ok`, `cloud-off`, `sync` adicionados. Props `className` e `fill` suportadas.
- `AppShell.jsx` + `.module.css` — SyncIndicator posicionado no header.

### Fase 5 — PWA caching

- `vite.config.js` — Workbox expandido:
  - `globPatterns: ['**/*.{js,css,html,wasm,png,svg,ico}']` — inclui `sql-wasm.wasm`
  - `navigateFallback: '/index.html'` — SPA routing offline
  - `navigateFallbackAllowlist: [/^(?!\/(api|uploads))/]` — API e uploads não redirecionam
  - `runtimeCaching` para `/uploads/` com CacheFirst (fotos futuras)
  - `start_url: '/'` no manifest

### Fase 6 — Sync reativo: auto-sync + UI refresh após pull

**Problema**: sync funcionava mas era "invisível". Duas causas:
1. `mutate()` salvava no SQLite local e criava op com `synced=0`, mas nunca disparava push automaticamente. Push só no bootstrap ou clicando o indicador.
2. `pull()` inseria dados novos no SQLite, mas os hooks (`useAgenda`, `useAtividade`) dependiam de `version` local que só bumpava em mutações locais. Dados de outros devices entravam no banco mas a UI não sabia.

**Solução em 3 partes:**

**a) `syncVersion` counter no SyncContext:**
- `SyncContext.jsx` agora mantém um `syncVersion` state. Incrementado toda vez que `pull()` aplica ops (via callback `onPullApplied` passada ao useSync).
- Exposto no context junto com `schedulePush`.

**b) `schedulePush` + polling no useSync:**
- `schedulePush()` — debounce de 1s antes de disparar `doSync()`. Chamado após cada `mutate()` pelo código que fez a mutação (ex: toggleInterest). Evita múltiplos syncs em sequência rápida.
- **Polling 30s** — `setInterval` que chama `doSync()` a cada 30s quando online e não syncing. Custo mínimo: pull é um GET com `?since=N` que retorna array vazio se nada mudou. Sem websockets.
- `useSync` agora aceita opção `{ onPullApplied }` e retorna `schedulePush`.

**c) Hooks reagem ao syncVersion:**
- `useAgenda` e `useAtividade` importam `useSyncContext`, extraem `syncVersion` e `schedulePush`.
- Todos os `useMemo` que lêem do SQLite adicionam `syncVersion` como dependência. Quando pull traz dados novos → syncVersion bumpa → useMemos re-executam → UI atualiza.
- `toggleInterest` chama `schedulePush()` logo após `mutate()` + `setVersion()`.

**Resultado**: Conta A marca interesse → push automático em ~1s → Conta B recebe no próximo polling (~30s max) → UI atualiza sozinha. Sem ação manual.

**Arquivos modificados:**
| Arquivo | Mudança |
|---------|---------|
| `client/src/hooks/useSync.js` | `onPullApplied` callback, `schedulePush` (debounce 1s), polling 30s, cleanup do timer |
| `client/src/contexts/SyncContext.jsx` | `syncVersion` state + `bumpSyncVersion` callback, passados ao useSync, expostos no context |
| `client/src/hooks/useAgenda.js` | `useSyncContext` importado, `syncVersion` como dep em 7 useMemos, `schedulePush()` após toggleInterest em ambos hooks |

### Testes

- Build limpo (95 modules, 7 precache entries)
- Seed funciona
- Server modules carregam corretamente
- createServerOp, applyOp, duplicata detection passam
- Rotas push/pull funcionam via inject (auth, empty, no-auth 401)
- Bootstrap filtra contacts e requer token
- Auth cria ops server-side em login e profile update
- Pull retorna ops corretamente
- Toggle interesse → op com synced=0 no banco local → push automático em ~1s
- Sync reativo: pull com ops novas bumpa syncVersion → useMemos re-executam → UI atualiza

### Arquivos da Etapa 5 — resumo completo

**Criados (10):**
| Arquivo | Descrição |
|---------|-----------|
| `client/src/db/device.js` | getDeviceId() — UUID persistido no localStorage |
| `client/src/db/mutate.js` | mutate() — escrita atômica (transação SQLite) + op creation |
| `client/src/hooks/useSync.js` | Engine de sync: bootstrap, push/pull, schedulePush, polling 30s |
| `client/src/contexts/SyncContext.jsx` | Context: syncState, syncVersion, schedulePush, doSync |
| `client/src/components/ui/SyncIndicator.jsx` | Indicador visual de sync |
| `client/src/components/ui/SyncIndicator.module.css` | Estilos do indicador (spinning, pendingDot) |
| `server/src/db/migrations/002_sync_meta.sql` | Tabela sync_meta (next_seq) |
| `server/src/routes/sync.js` | Endpoints push/pull |
| `server/src/sync/apply.js` | applyOp, createServerOp, getNextSeq (LWW, idempotente) |
| `server/src/sync/permissions.js` | Validação de permissões v1 |

**Modificados (8):**
| Arquivo | Mudança |
|---------|---------|
| `client/src/hooks/useAgenda.js` | execute()→mutate(), syncVersion como dep, schedulePush após toggle |
| `client/src/App.jsx` | SyncProvider substitui useSeedLoader |
| `client/src/components/ui/Icon.jsx` | Ícones cloud-ok, cloud-off, sync + props className/fill |
| `client/src/components/layout/AppShell.jsx` | SyncIndicator no header |
| `client/src/components/layout/AppShell.module.css` | Estilos do header com indicador |
| `client/vite.config.js` | Workbox config: wasm, navigateFallback, runtimeCaching uploads |
| `server/src/routes/auth.js` | createServerOp em login + profile update |
| `server/src/routes/items.js` | Bootstrap com filtro privacidade + latest_seq |
| `server/src/index.js` | Rota sync registrada |

**Deprecado (1):**
| Arquivo | |
|---------|---|
| `client/src/hooks/useSeedLoader.js` | Substituído por useSync.js (não deletado ainda) |

---

## 2026-02-23

### Etapa 0 — Boilerplate e estrutura de pastas

**O que foi feito:**
- Inicializado git, criado `.gitignore`
- Monorepo com npm workspaces: `client/`, `server/`, `shared/`
- `package.json` raiz com script `dev` usando `concurrently` (roda client + server em paralelo)
- **Client**: Vite + React 18, `vite.config.js` com proxy `/api` → localhost:3000 e alias `shared`
- **Server**: Fastify com `@fastify/cors`, `@fastify/static` (servir uploads), health check em `GET /api/health`
- **Shared**: `types.js` (ItemType, PostType, Days, NodeAccess) e `relations.js` (Relation enum com todas as relações do grafo)
- `tokens.css` com variáveis CSS (cores, fontes) extraídas do CLAUDE.md
- Favicon SVG com "LL" em verde/clay
- `index.html` com meta tags PWA

**Estrutura:**
```
client/src/{pages,components,hooks,db,sw,styles}
server/src/{db,routes,sync}
server/uploads/
shared/{types,relations,index}.js
scripts/
```

---

### Etapa 1 — Banco de dados e modelo de dados

**O que foi feito:**
- **Server**: migration `001_create_tables.sql` com tabelas `items`, `edges`, `ops`, `passphrases`
  - `ops` tem campos `seq` (preenchido pelo server) e `device_id`
  - `passphrases` com PK composta (word1, word2) — 2 palavras, não 3
  - Todos os índices do CLAUDE.md incluindo JSON indexes e `idx_ops_seq`
- `server/src/db/index.js`: `getDb()` inicializa banco com WAL mode, roda migrations automáticas
- Server `index.js` agora inicializa banco ao subir, decora app com `db`, health check mostra contagem
- **Client**: `sql.js` (SQLite WASM no browser)
  - `src/db/schema.sql` com mesmas tabelas (sem passphrases)
  - `src/db/init.js`: carrega WASM, restaura do localStorage, roda schema
  - `src/hooks/useDb.jsx`: DbProvider + useDb hook, salva banco a cada 5s e no beforeunload
- **Script**: `scripts/generate-passphrases.js` gera 900 combos (30 flora × 30 fauna), insere no banco, exporta CSV

**Bug fix:**
- `useDb.js` continha JSX mas tinha extensão `.js` → Vite falhava com "invalid JS syntax". Renomeado para `useDb.jsx` e atualizado import no App.

**Bug fix:**
- sql.js `locateFile` apontava para `https://sql.js.org/dist/` (CDN externa). No acampamento não tem internet. Copiado `sql-wasm.wasm` para `client/public/` e alterado para `locateFile: () => '/sql-wasm.wasm'`.

**Decisão:** `type: "module"` adicionado ao `package.json` raiz pra evitar warning do Node ao rodar scripts ES module.

---

### Etapa 2 — Autenticação (passphrase)

**O que foi feito:**
- **Server**: `routes/auth.js`
  - `POST /api/auth/login`: recebe `{word1, word2}`, normaliza acentos/case, busca na tabela passphrases
    - Primeiro uso: cria `Item(person)` com content JSON vazio, vincula `person_id` na passphrase
    - Já usado: retorna person existente com conteúdo
    - Retorna `{token, person, isNew}`
  - `PUT /api/auth/profile`: recebe updates no body, merge com content atual, salva
  - Normalização: `.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()`
  - Busca otimizada: tenta match exato por SQL primeiro, fallback pra scan normalizado

- **Client**:
  - `hooks/useAuth.jsx`: AuthProvider + useAuth com login, updateProfile, logout. Persiste token/person no localStorage
  - `pages/Onboard.jsx`: 2 inputs (flora/fauna) com checks verdes animados, botão Entrar, tratamento de erro
  - `pages/Profile.jsx`: nome, bio, email, telefone, links dinâmicos (adicionar/remover), interesses como tags

- **App.jsx** orquestra: sem token → Onboard, isNew/sem nome → Profile, logado → placeholder

**Testado:**
- Login com acento (`sabiá`) ✓
- Login sem acento (`sabia`) ✓ (fallback normalizado)
- Login inválido → erro ✓
- Update perfil → merge correto ✓
- Re-login → retorna perfil com dados ✓

---

### Review e mudanças no CLAUDE.md + wireframes

Antes de começar a implementação, foi feita uma review externa que gerou 8 mudanças aplicadas aos docs:

1. **Passphrase 3→2 palavras**: pools de 30 flora + 30 fauna = 900 combos. Normalização de acentos. Tabela com 2 colunas.
2. **Sync detalhado**: LWW por timestamp (tudo é single-author), `seq` do servidor pra paginação, `device_id` na op, pull ao abrir + botão manual (v1). Notas colaborativas como v2 escalonado.
3. **Privacidade**: filtro server-side no `/sync/pull` (posts privados, mensagens, rodas restritas). `access: "open"|"approval"` no node. Relações `pending_member_of` e `admin_of`. Validação de permissões no `/sync/push`.
4. **Fotos**: upload para filesystem, path no SQLite, sem base64. Compressão client-side. Opção v1 sem foto.
5. **Notas wiki depriorizadas**: movidas pra v2. Rodas MVP só com Conversas/Links/Atividades/Info.
6. **Nomenclatura**: "Todos/Mensagens" → "Pessoas/Conversas". Comentários "Rede"→"Rodas", "Tópicos"→"Rodas" no wireframe. Bug fix: `setShowInsert`→`setShowLink`.
7. **Infra**: seção com setup Pi, backup, recovery, requisitos hardware.
8. **SQLite WASM**: nota de compatibilidade com browsers.

---

### Etapa 3 — Design system + Layout shell + Navegação

**O que foi feito:**

Decisão importante: **eliminar inline styles** e criar um sistema de componentes com CSS modules. As páginas Onboard e Profile foram completamente refatoradas.

**Design system criado:**
- `tokens.css` expandido com variáveis de spacing/radius + classes utilitárias de layout (`flex`, `flex-col`, `gap-md`), tipografia (`font-serif`, `text-sm`, `font-bold`), cores (`color-soil`, `color-leaf`)
- Componentes com CSS modules:
  - `Button` — variantes primary/secondary, prop `full` pra width 100%
  - `Input` — label mono uppercase integrado, focus com borda soil
  - `Tag` — variantes filled/outline, botão remover
  - `Avatar` — emoji circular, prop ring
  - `TopBar` — título serif + subtítulo, modo compacto
  - `BackButton` — integrado com react-router navigate
  - `Nav` — 5 tabs com estado ativo baseado em location.pathname
  - `AppShell` — layout 100dvh com Outlet + Nav

**Rotas (React Router):**
- `/` → Agenda (tab central, default)
- `/registros`, `/rodas`, `/gente`, `/mapa`
- Wildcard → redirect pra `/`
- Páginas placeholder criadas pra cada tab

**Refatorações:**
- `Onboard.jsx`: todo inline style movido pra `Onboard.module.css`, usa componente `Button`
- `Profile.jsx`: todo inline style movido pra `Profile.module.css`, usa `Input`, `Button`, `Tag`
- `App.jsx`: integrado com BrowserRouter, lógica de auth decide entre Onboard/Profile/AppShell

**Build testado:** `npm run build -w client` passa limpo, 0 erros. PWA com service worker gerado (6 entries precached).

**Reorganização de pastas:**
- Componentes movidos de `components/` raiz para subpastas:
  - `components/ui/` — Button, Input, Tag, Avatar (primitivas de UI)
  - `components/layout/` — AppShell, Nav, TopBar, BackButton (estrutura/navegação)
- Todos os imports atualizados (App.jsx, Onboard, Profile, 5 páginas placeholder)
- Build verificado limpo após reorganização

**Icons SVG (correção pós-review):**
- Nav e BackButton usavam unicode/emojis (`◎`, `▦`, `📅`, `←`) — ficavam feios e inconsistentes entre plataformas
- Criado `components/ui/Icon.jsx` com todos os 23 SVG paths do wireframe (calendar, board, people, map, back, check, star, etc.)
- Nav atualizada: ícone muda cor para `--soil` quando ativo (igual wireframe)
- BackButton: usa SVG `back` arrow em vez de `←`

---

### Review de código — fixes aplicados

Review externa identificou 6 issues (2 P1, 2 P2, 2 P3). Todas corrigidas:

**[P1] Race condition no login (auth.js):**
- Leitura da passphrase, criação de person e UPDATE não estavam em transação
- Fix: `db.transaction()` envolve todo o fluxo. UPDATE usa `WHERE person_id IS NULL` e valida `changes === 1`. Se race detectada, limpa person órfão e retorna o person real.

**[P1] Serialização SQLite no client (init.js):**
- `btoa(String.fromCharCode(...data))` estoura call stack quando Uint8Array > ~100K items
- Fix: serialização em chunks de 8192 bytes com `String.fromCharCode.apply(null, subarray)`

**[P2] Migrations sem versionamento (server/db/index.js):**
- Todo `.sql` era re-executado a cada boot (só funcionava com `IF NOT EXISTS`)
- Fix: tabela `schema_migrations` com filename + applied_at. Cada migration roda uma vez, dentro de transação.

**[P2] Rota `/` vs `/agenda` (App.jsx + Nav.jsx):**
- Agenda era servida em `/`, divergindo do checklist que pedia `/agenda`
- Fix: `/agenda` é a rota canônica. `/` e `*` redirecionam para `/agenda`. Nav usa `/agenda` como path. Alinhado com etapas.md e CLAUDE.md.

**[P3] Acessibilidade (Input, Tag, Profile):**
- `Input`: label sem `htmlFor`, input sem `id` → adicionado `useId()` do React, `htmlFor` no label, `id` no input
- `Tag`: botão remover era `<span>` sem semântica → trocado para `<button>` com `aria-label`
- `Profile`: link remove era `<span>` → trocado para `<button>` com `aria-label` e reset CSS

**[P3] .gitignore:**
- Faltava `*.db-shm` → adicionado

**Documentação:**
- `PUT /api/auth/profile` documentado como shallow merge no código: campos de primeiro nível são substituídos inteiros (para atualizar só `contacts.email`, enviar `contacts` completo)

**Testado:**
- Build client limpo
- Server reiniciado com DB limpo, migrations com versionamento funcionando
- Login primeiro uso ✓, re-login com acento ✓, login inválido → erro ✓

---

### Etapa 4 — Agenda

**O que foi feito:**

**Estratégia de seed (pré-sync):**
- `GET /api/bootstrap` — endpoint que retorna todos items + edges do servidor. Client chama uma vez quando banco local está vazio, insere tudo no sql.js e salva.
- `scripts/seed-activities.js` — insere 27 atividades distribuídas em 7 dias, 5 espaços (Gramado, Cozinha, Galpão, Entrada, Área do fogo), edges `located_at`, e edges `interested_in` pro user de teste.
- `server/src/routes/items.js` — rota registrada no server index.

**Database helpers (client):**
- `client/src/db/helpers.js` — `queryAll(sql, params)`, `queryOne(sql, params)`, `execute(sql, params)` — abstração sobre API sql.js que converte `{columns, values}` em array de objetos.

**Types compartilhados:**
- `DayLabels` adicionado a `shared/types.js` — mapeia dia (`sex`, `sab`, etc.) para `{short, num, full}` (ex: `{short: 'Sáb', num: 15, full: 'Sábado, 15 de março'}`).

**Hooks:**
- `useSeedLoader` — verifica se banco local tem atividades; se não, busca `/api/bootstrap` e insere. Retorna `{loading, error}`.
- `useAgenda` — hook central com state (`selectedDay`, `onlyMine`, `spaceFilter`), queries SQL por dia, contagem de interessados, lista de espaços, cálculo de status (`past`|`now`|`future`), filtragem, `nextUp` (próxima atividade), `toggleInterest` (insere/remove edge).
- `useAtividade(id)` — detalhe de uma atividade com participantes, rodas relacionadas, toggle interesse.

**Componentes agenda:**
- `DayPills` — pills horizontais scrolláveis, 7 dias, ativo em `--soil`
- `ActivityCard` — timeline com hora, dot colorido (verde=meu, vermelho=agora), card com título/local/contagem/badge
- `NextUpCard` — countdown (minutos/horas) + título + local da próxima atividade
- `FilterRow` — pill "Minha agenda" + dropdown de espaço com backdrop, contagem filtrada
- `InterestToggle` — botão grande com estrela, switch iOS-style, estados ativo/inativo

**Páginas:**
- `Agenda.jsx` — reescrita completa do placeholder. TopBar + NextUpCard + FilterRow + DayPills + Timeline com ActivityCard. Empty state quando filtros não retornam nada.
- `Atividade.jsx` — detalhe da atividade: BackButton, título serif, card info (data+horário / local+mapa), descrição, InterestToggle, lista de participantes com avatares, placeholder de anotações, rodas relacionadas.

**Integração:**
- `App.jsx` — rota `/atividade/:id` adicionada. `useSeedLoader` integrado em `AuthenticatedApp` com loading state.
- `Nav.jsx` — `/atividade` mapeia pra tab Agenda ativa.
- `Icon.jsx` — prop `fill` adicionada (default `'none'`) pra estrela preenchida.

**Demo time:**
- Status das atividades usa hora fixa 10:45 (sáb): "Yoga" e "Café" aparecem como `past`, "Oficina de compostagem" como `now`, resto como `future`. Para produção, trocar por hora real.

**Testado:**
- Build client limpo (0 erros, 90 módulos, 814ms)
- Seed: 27 atividades, 5 espaços, 35 edges inseridos
- Bootstrap endpoint: retorna 33 items + 35 edges corretamente
- Re-run do seed limpa dados anteriores (idempotente)

---

## Progresso geral

```
[✓] Etapa 0   Boilerplate + pastas
[✓] Etapa 1   Banco de dados + modelo
[✓] Etapa 2   Autenticação (2 palavras)
[✓] Etapa 3   Design system + Layout shell + navegação
[✓] Etapa 4   Agenda
[✓] Etapa 5   Sync + PWA (push/pull, bootstrap filtrado, sync reativo, PWA caching)
[✓] Etapa 6   Gente + Chat
[✓] Etapa 7   Registros (mural)
[ ] Etapa 8   Mapa
[ ] Etapa 9   Rodas (grid + detalhe, sem notas)
[ ] Etapa 10  Caderno pessoal
```

---

### Bug fixes pós Etapa 4

**[P1] sql.js `db.run(sql, params)` não executa INSERT em loop:**
- `db.run()` com segundo argumento usa `prepare/bind/step/free` internamente, mas em loop sequencial os INSERTs eram silenciosamente ignorados (0 rows affected, sem erro).
- Fix: usar `prepare()` uma vez, depois `bind()/step()/reset()` em loop, e `free()` no final. Aplicado no `useSeedLoader` e no `db/helpers.js` (`execute()`).
- Esse é um gotcha do sql.js — `db.run(sql)` sem params usa `sqlite3_exec` (funciona), mas `db.run(sql, params)` usa prepare/step que não persiste em loop.

**Seed melhorado com pessoas de teste:**
- Seed agora cria 6 pessoas de teste com passphrases conhecidas, perfis preenchidos (nome, bio, interesses), e interesses variados em atividades (~6-10 por pessoa).
- Contas: `ipê·tucano` (Marina), `aroeira·sabiá` (João), `buriti·capivara` (Ana), `jatobá·quati` (Carlos), `mandacaru·arara` (Gabi), `pequi·coruja` (Dani).
- Re-run é idempotente (limpa e recria).

**Datas e horários dinâmicos:**
- `shared/types.js` agora computa `Days`, `DayLabels` e `TodayKey` dinamicamente: 3 dias antes de hoje, hoje, 3 dias depois. Labels com dia da semana, número e mês reais.
- `useAgenda.js` usa `getNowMinutes()` (hora real do dispositivo) em vez de hora fixa de demo. Status past/now/future calculado em relação ao dia atual (`TodayKey`).
- `scripts/seed-activities.js` usa `Days[0]` a `Days[6]` em vez de dias hardcoded. Atividades sempre distribuídas na semana corrente.

**[P2] nextUp mostrava atividade errada:**
- A query SQL do `nextUp` usava `ORDER BY json_extract(content, '$.day')` que ordena alfabeticamente (`dom` < `qua` < `qui`...), não cronologicamente.
- Fix: removido ORDER BY do SQL, ordenação feita em JS usando `dayOrder` (posição real de cada dia no array `Days`). Garante que a atividade mais próxima no tempo seja retornada.

### Review de código — fixes aplicados (Etapa 4)

**[P1] Seed destrutivo no DB principal:**
- Script `seed-activities.js` apagava globalmente edges de `located_at` e `interested_in`, podendo destruir dados reais.
- Fix: flag `--force` obrigatória (sem ela, mostra aviso e sai). DELETEs agora filtram por `creator_id = 'seed'`. INSERTs de espaços, atividades e edges usam `creator_id = 'seed'` como marcador.

**[P2] Erro silencioso no bootstrap:**
- `useSeedLoader` retornava `{ loading, error }` mas `AuthenticatedApp` só checava `loading`. Se bootstrap falhasse, agenda vazia sem feedback.
- Fix: `useSeedLoader` agora expõe `retry`. `App.jsx` checa `error` e mostra tela com mensagem + botão "Tentar de novo".

**[P3] Acessibilidade — `<div onClick>` em controles interativos:**
- `ActivityCard`, `NextUpCard`, `InterestToggle` e "Ver no mapa" usavam `<div onClick>` sem suporte a teclado/screen reader.
- Fix: trocados por `<button>` com CSS reset (border: none, background: none, text-align: left). `InterestToggle` ganhou `role="switch"` e `aria-checked`.

**[P1 bootstrap] Não corrigido — adiado:**
- `/api/bootstrap` expõe todo o banco sem filtro de privacidade. Será eliminado na Etapa 5 (Sync), que substitui o bootstrap pelo `/api/sync/pull` com filtragem server-side.

**Decisão: Sync antecipado (nova Etapa 5):**
- Sync era Etapa 9. Movido pra Etapa 5 porque o bootstrap é um workaround frágil que esconde problemas reais. Melhor garantir que push/pull funciona cedo, antes de construir mais telas em cima do workaround.

---

### Infra de cenário/simulação + bootstrap offline-first (stress test)

**Objetivo desta rodada:**
- Criar uma infra de teste para simular o uso do acampamento em escala (cenário determinístico + replay de `ops`)
- Conseguir materializar estado final ("fim do festival") e também dar play de um trecho a partir de um cursor (`day3:14:00`, `day4:start`, etc.)
- Tornar o bootstrap inicial mais robusto para datasets grandes, sem quebrar o client por quota

**Infra de cenário/simulação (`tools/scenario-sim`):**
- `scenario-build.js` — compila um *Scenario Pack* determinístico (`manifest.json`, `timeline.jsonl`, `cursors.json`, `report.json`)
- `scenario-materialize.js` — aplica o cenário até um cursor no SQLite (`items/edges`) de forma rápida
- `scenario-replay.js` — replay de `ops` em 3 modos:
  - `api-scripted` (principal / realista: usa `/api/sync/push` + `/api/sync/pull`)
  - `api-push-only` (carga de push, sem pull)
  - `db-direct` (benchmark local usando `validatePermission` + `applyOp`)
- `prepare-full.js` — wrapper para reset + build + materialize de cenário grande/usável (`acampamento-full`) com overrides (`--people-total`, `--days`, etc.)
- `replay-now.js` — wrapper que:
  - reseta DB
  - gera cenário alinhado ao relógio atual (`day-now`)
  - resolve cursor "agora"
  - materializa até esse ponto
  - inicia replay em tempo real (`replay`, com duração opcional)
  - histórico: até 6 de março de 2026 existia o modo `burst`; foi removido para simplificar operação e manter um único modelo de tempo (`replay`)
- `db-reset.js` — reset do SQLite local (`server/lablab.db` + sidecars), **dry-run por padrão** (`--force` para executar)
- `tools/scenario-sim/README.md` documenta fluxo de build/materialize/replay, cursores e exemplos

**Novos comandos (DX / package.json):**
- `db:reset`, `db:reset:force`
- `db:scenario:build`, `db:scenario:materialize`, `db:scenario:materialize:final`
- `sim:scenario:replay`, `sim:scenario:push-only`, `sim:scenario:db-direct`
- `sim:scenario:prepare:full`
- `sim:scenario:dev:full`
- `sim:scenario:replay:full` (tempo real / `replay`)
- `sim:scenario:replay:now`

**Backend (sync):**
- `GET /api/sync/status` adicionado em `server/src/routes/sync.js`
  - retorna `latest_seq` + `server_time`
  - usado para inicialização leve dos atores no replay e diagnóstico

**Client — persistência local do banco (offline-first):**
- Snapshot do SQLite (`sql.js`) saiu de `localStorage` e foi para `IndexedDB` (`lablab-offline-cache`)
- `sql.js` continua em memória durante a sessão; snapshots são persistidos em background
- `saveDb()` virou persistência assíncrona com debounce/fila
- `flushDbSave()` adicionada para pontos críticos (bootstrap/pull)
- Migração best-effort de snapshot legado (`lablab-db` em `localStorage`) para `IndexedDB`
- Se quota estourar no snapshot:
  - app não quebra
  - continua em memória nesta sessão
  - `lastSeq` não é persistido sem snapshot durável (evita estado inconsistente no próximo reload)

**Client — bootstrap/sync inicial (useSync):**
- Só pula bootstrap se existir **snapshot persistido** + `lablab-last-seq`
- Se tiver snapshot local, faz **catch-up** antes de liberar UI:
  - `push()` local pendente
  - `pull()` em loop até zerar (limite de segurança)
- Bootstrap inicial agora:
  - processa `items`/`edges` em **chunks**
  - atualiza progresso (`phase`, `processed`, `total`, `%`)
  - dá pequenos yields para não congelar tanto a UI
- Fix de corrida no React StrictMode:
  - `initialLoad()` serializado em fila exclusiva
  - bootstrap usa `SAVEPOINT` (em vez de `BEGIN`) para evitar erro `cannot start a transaction within a transaction`
- Fix de consistência no bootstrap:
  - limpeza local (`DELETE FROM items/edges`) movida para dentro do `SAVEPOINT` (rollback cobre reset + inserts)
- Fix de corrida no `resetDb()`:
  - cleanup de snapshot (`IndexedDB`) serializado; `openDb()` espera cleanup pendente antes de restaurar

**Client — nova tela de loading do bootstrap:**
- `BootstrapLoader` substitui o texto simples "Carregando dados..."
- Plantinha central com crescimento baseado no progresso da etapa
- Progresso e contexto explícitos:
  - `Registros locais` = contagem de `items + relações` processados (não MB)
  - `%` = progresso da etapa local
- Texto explicativo por fase (`bootstrap-fetch`, `bootstrap-apply-items`, `bootstrap-apply-edges`, `bootstrap-save`, `catchup`)
- Frases rotativas em tom do projeto ("Enquanto isso no acampamento...")
- Visual ajustado para ficar mais terroso/clean, usando tokens do app (`--bg`, `--soil`, `--leaf`, `--sand`)

**Acesso via celular / LAN (dev):**
- `client/vite.config.js` agora permite desligar SSL de dev (`VITE_DEV_SSL=false`)
- Scripts adicionados:
  - `dev:client:lan`
  - `dev:lan`
- Motivo: facilitar teste em celular na rede local sem conflito com certificado self-signed do Vite

**Observações de comportamento encontradas nos testes:**
- Cenario `stress` pode gerar bootstrap muito pesado e expor limites do client
- O app mostrava `"online"` sem significar "bootstrap concluído"; corrigimos UX e fluxo inicial
- Replays `api-scripted` geram muitos `GET /api/sync/pull` (um por ator virtual com `latestSeq` próprio), o que é esperado no modo realista

**Testado:**
- `npm run build -w client` ✅ (múltiplas vezes ao longo da rodada)
- Smoke tests de cenário/replay:
  - `db-direct` ✅
  - `api-scripted` ✅
  - verificação de estado final (`materialize(end)` == replay) ✅
- Fluxo com cenário grande e bootstrap em browser ✅ (após ajustes de chunking + loader + persistência)

---

### Revisão e correções V1.1 (simulação + cenários YAML)

**Resumo do objetivo desta rodada:**
- corrigir gaps de fidelidade do simulador
- impedir que `dry-run` altere o DB
- eliminar “dados do futuro” em materialização parcial
- permitir execução por cenário nomeado em YAML

**1) `dry-run` realmente seco (`prepare-full`)**
- `tools/scenario-sim/prepare-full.js`
  - `--dry-run` agora é flag de wrapper (não é repassada para build)
  - em dry-run, o script **só imprime** comandos (`[dry-run] node ...`)
  - `db-reset` roda com `--dry-run` (sem `--force`)
  - `scenario-materialize` usa `--dry-run`
- validação:
  - hash de `server/lablab.db` antes/depois de `npm run sim:scenario:prepare:full -- --dry-run` permaneceu igual

**2) Fidelidade do replay (ops válidas)**
- `tools/scenario-sim/presets.js`
  - `postMix.photo` substituído por `postMix.moment` (tipo válido)
- `tools/scenario-sim/scenario-build.js`
  - posts agora incluem `scope`
  - quando há `posted_in`, o post sai com `scope=node` (compatível com permissões)
- validação:
  - replay `db-direct` com fatias grandes: `ops_rejected_total = 0`

**3) Timeline-first para atividades (sem futuro no `base`)**
- `tools/scenario-sim/scenario-build.js`
  - atividades deixaram de ser criadas no `base`
  - relações `located_at` e `connected_to` também saíram do `base`
  - nova ação de timeline: `activity_publish` (cria `activity` + `located_at` + `connected_to`)
  - `activity_interest` e `references` passam a escolher apenas atividades já publicadas no timestamp do evento
  - ordenação de eventos prioriza `activity_publish` em empate de tempo
- validação:
  - `manifest.base.items` sem `activity`
  - `manifest.base.edges` sem `located_at`/`connected_to`
  - `materialize --until=day3:14:00` não materializa dias futuros

**4) Runner por YAML (cenário por nome)**
- novos arquivos:
  - `tools/scenario-sim/scenario-config.js` (loader YAML subset)
  - `tools/scenario-sim/scenario-cli.js` (ação única: `build|materialize|prepare|replay|replay-now`)
  - `tools/scenario-sim/scenarios/acampamento-full.yml`
  - `tools/scenario-sim/scenarios/acampamento-now.yml`
  - `tools/scenario-sim/scenarios/stress-mobile.yml`
- `package.json`
  - novo script: `sim:scenario`
- `tools/scenario-sim/README.md`
  - seção de uso por YAML/nome

**5) Fix de robustez no replay vazio**
- `tools/scenario-sim/scenario-replay.js`
  - corrigido caminho `events.length === 0` para sempre preencher `endWallPlanned` e `speed`
  - evita `RangeError: Invalid time value` em `--from=end --until=end`

**Comandos validados nesta rodada:**
- `npm run sim:scenario -- --list`
- `npm run sim:scenario -- --name=acampamento-full --action=build`
- `npm run sim:scenario -- --name=acampamento-full --action=materialize --until=day3:14:00 --db-path=/tmp/scenario-cli-mat.db --force`
- `npm run sim:scenario -- --name=acampamento-now --action=replay-now --dry-run`
- `npm run sim:scenario:db-direct -- --scenario=... --from=end --until=end --prepare-db=false --force`

**6) Visibilidade de contas/codigos de login**
- novo utilitario: `tools/scenario-sim/accounts-report.js`
  - mostra resumo de passphrases (`total/vinculadas/livres`)
  - imprime amostra de usuarios existentes (`nome + word1 + word2`)
  - imprime amostra de tokens livres
- novo script npm:
  - `npm run db:accounts`
- integracao:
  - `prepare-full` e `replay-now` passam a imprimir esse resumo automaticamente
  - `sim:scenario --action=prepare` tambem imprime no final
