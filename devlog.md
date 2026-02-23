# LabLab — Devlog

Histórico de desenvolvimento. Cada entrada registra o que foi feito, decisões tomadas, bugs encontrados e correções.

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
[ ] Etapa 5   Sync (push/pull + bootstrap → sync real)
[ ] Etapa 6   Registros (mural)
[ ] Etapa 7   Gente + Chat
[ ] Etapa 8   Mapa
[ ] Etapa 9   PWA + Service Worker
[ ] Etapa 10  Rodas (grid + detalhe, sem notas)
[ ] Etapa 11  Caderno pessoal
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
