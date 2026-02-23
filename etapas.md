# LabLab — Etapas de Desenvolvimento

Cada etapa é uma unidade executável: começa, termina, e o app funciona (ou pelo menos compila) no final dela.

---

## Etapa 0 — Boilerplate e estrutura de pastas
> **Resultado**: monorepo funcionando com `npm run dev` rodando client e server simultaneamente.

- [ ] Inicializar git no projeto
- [ ] Criar `package.json` raiz com workspaces (`client/`, `server/`, `shared/`)
- [ ] **Client**: scaffold Vite + React 18 + PWA plugin
  - `client/package.json`, `client/vite.config.js`
  - Estrutura: `src/pages/`, `src/components/`, `src/hooks/`, `src/db/`, `src/sw/`, `src/styles/`
  - `src/main.jsx` + `src/App.jsx` com placeholder
  - `src/styles/tokens.css` com design tokens (cores, fontes) do CLAUDE.md
  - `index.html` com meta tags PWA
- [ ] **Server**: scaffold Fastify + better-sqlite3
  - `server/package.json`, `server/src/index.js`
  - Estrutura: `src/db/`, `src/routes/`, `src/sync/`
  - Endpoint health check `GET /api/health` → `{ ok: true }`
- [ ] **Shared**: tipos e constantes
  - `shared/types.js` (constantes de tipos de Item e relações de Edge, incluindo `pending_member_of` e `admin_of`)
  - `shared/relations.js` (enum de relations)
- [ ] Script `dev` na raiz que roda client + server em paralelo (concurrently)
- [ ] `.gitignore` adequado (node_modules, dist, *.db)

---

## Etapa 1 — Banco de dados e modelo de dados
> **Resultado**: SQLite configurado no server e no client, com tabelas `items`, `edges`, `ops` e `passphrases`.

- [ ] **Server**: migrations com better-sqlite3
  - `001_create_tables.sql`: `items`, `edges`, `ops`, `passphrases`
  - Tabela `ops` com campo `seq` (preenchido pelo servidor) e `device_id`
  - Tabela `passphrases` com 2 campos (word1=flora, word2=fauna), PK composta
  - Todos os índices do CLAUDE.md (incluindo `idx_ops_seq`)
  - Script de migration que roda ao iniciar o server
- [ ] **Client**: setup do sql.js (SQLite no browser via WASM)
  - `src/db/init.js`: carregar WASM, criar/abrir banco local
  - Mesmas tabelas (`items`, `edges`, `ops`) — sem `passphrases`
  - Hook `useDb()` que expõe o banco para os componentes
- [ ] **Server**: script `scripts/generate-passphrases.js`
  - Pool de 30 flora × 30 fauna = 900 combinações
  - Insere no banco `passphrases` com `person_id = NULL`
  - Exporta CSV com 2 colunas: `flora,fauna`

---

## Etapa 2 — Autenticação (passphrase)
> **Resultado**: tela de onboarding funcional. Digitar 2 palavras → criar/recuperar perfil → ir pro app.

- [ ] **Server**: rota `POST /api/auth/login`
  - Recebe `{ word1, word2 }`
  - Normaliza acentos e case (`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()`)
  - Valida contra tabela `passphrases`
  - Se `person_id` = NULL: cria Item(person), vincula, retorna token + person
  - Se já vinculada: retorna token + person existente
  - Token simples (JWT ou session ID)
- [ ] **Client**: tela `Onboard` (baseada no wireframe)
  - 2 inputs com labels "flora" e "fauna", checks verdes
  - Botão "Entrar" ativo quando 2 campos preenchidos
  - Chamada ao endpoint, salva token no localStorage
- [ ] **Client**: tela `Profile` (edição no primeiro acesso)
  - Campos: foto, nome, bio, email, telefone, links, interesses
  - Salva como Item(person) via op local
- [ ] **Client**: hook `useAuth()` — estado de autenticação, redirect se não logado
- [ ] **Client**: contexto de autenticação envolvendo o App

---

## Etapa 3 — Layout shell e navegação
> **Resultado**: 5 tabs funcionando com navegação entre telas. Cada tab mostra placeholder com o título.

- [ ] Componente `Nav` (barra inferior com 5 tabs)
  - Rodas · Registros · Agenda · Gente · Mapa
  - Tab ativa com estilo visual (bold + cor soil)
- [ ] Componente `TopBar` (header reutilizável com título + subtítulo)
- [ ] Componente `Back` (voltar com seta)
- [ ] Sistema de rotas (React Router ou state machine simples)
  - Rotas: `/agenda` (default), `/registros`, `/rodas`, `/gente`, `/mapa`
  - `/` redireciona para `/agenda`
  - Sub-rotas nas etapas seguintes: `/atividade/:id`, `/thread/:id`, `/pessoa/:id`, etc.
- [ ] Componente `AppShell` que envolve todas as páginas (Nav + área de conteúdo)
- [ ] CSS base: tokens como variáveis CSS, reset, tipografia

---

## Etapa 4 — Agenda
> **Resultado**: tela de agenda com lista de atividades por dia, filtros, e card "próxima atividade".

- [ ] Página `Agenda` com:
  - Header com data do dia
  - Toggle "Minha agenda"
  - Filtro de espaço (dropdown)
  - Day pills horizontais (navegação por dia)
  - Card "Próxima na sua agenda" (destaque escuro)
  - Lista de atividades com horário, título, local, nº interessados
  - Status visual: past (opaco), now (badge AGORA), future
- [ ] Página `Atividade` (detalhe):
  - Título, horário, local (clicável → mapa)
  - Estrela de interesse (toggle)
  - Descrição, participantes, rodas relacionadas
- [ ] Dados seed: inserir ~10 atividades de exemplo no banco para testar
- [ ] Hook `useAgenda()` — queries SQLite para listar atividades por dia

---

## Etapa 5 — Sync básico (push/pull)
> **Resultado**: operações offline enfileiradas como `ops`, sincronizadas com pull ao abrir + botão manual. Bootstrap substituído pelo sync real.

- [ ] **Client**: toda escrita gera uma `op` no banco local
  - `{ type, table_name, item_id, data, author_id, device_id, timestamp, synced: 0 }`
  - Aplica a op localmente (optimistic update)
- [ ] **Server**: rota `POST /api/sync/push` — recebe array de ops
  - Atribui `seq` incremental a cada op
  - Para creates: insere no banco
  - Para updates: compara timestamp (LWW) — se mais recente, aplica. Senão, descarta
  - Valida permissões (`validatePermission`) antes de aplicar cada op
  - Retorna `{ accepted: [...], rejected: [{ op_id, reason }] }`
- [ ] **Server**: rota `GET /api/sync/pull?since=:last_seq&me=:person_id`
  - Retorna ops com seq > last_seq
  - Filtra privacidade: exclui posts privados de outros, mensagens de conversas alheias, conteúdo de rodas restritas
- [ ] **Client**: sync ao abrir o app + botão manual de sync (v1)
  - Envia pendentes (push), recebe novas (pull), guarda `last_seq`
- [ ] **Eliminar bootstrap**: `useSeedLoader` → `useSync`. Primeiro sync = pull completo (since=0). Bootstrap endpoint removido.
- [ ] Indicador visual de sync na interface (ícone giratório)

---

## Etapa 6 — Registros (mural)
> **Resultado**: feed coletivo com posts agrupados por dia. Compositor inline para criar posts.

- [ ] Página `Registros`:
  - Banner "Caderno pessoal" (link)
  - Compositor inline com tipos (nota, foto, ideia, anúncio)
  - Opção de vincular atividade ao post
  - Feed agrupado por dia
  - Cards de post: avatar, nome, tempo, badge tipo, texto, foto, atividade vinculada, nº respostas
- [ ] Componente `PostCard` (reutilizável — aparece em Registros e em Rodas)
- [ ] Componente `Composer` (inline + overlay)
- [ ] Página `Thread` (post + respostas em lista)
- [ ] Dados seed: ~10 posts de exemplo

---

## Etapa 7 — Gente e Chat
> **Resultado**: lista de pessoas com busca por nome/interesse, perfil individual, chat 1:1.

- [ ] Página `Gente`:
  - Busca unificada nome + interesse
  - Autocomplete de interesses (tags como chips)
  - Lista: avatar, nome, bio, tags
- [ ] Página `Pessoa` (perfil de outro participante):
  - Avatar, nome, bio, contatos, rodas, links
  - Botão "Enviar mensagem"
- [ ] Página `Chat` (conversa 1:1):
  - Bolhas de mensagem, timestamps
  - Input na parte inferior
  - Mensagens salvas como Item(message) + Edge(authored)
- [ ] Sub-tabs "Pessoas" / "Conversas" na tela Gente (conforme wireframe)

---

## Etapa 8 — Mapa
> **Resultado**: tela com imagem estática do acampamento, labels nos espaços.

- [ ] Página `Mapa`:
  - Imagem placeholder do acampamento
  - Labels posicionados sobre a imagem (baseado em Item(space) com x,y)
  - Clique no label → nome + descrição + atividades naquele espaço
- [ ] Dados seed: ~5 espaços (Galpão, Cozinha, Gramado, Lago, Fogueira)

---

## Etapa 9 — PWA e Service Worker
> **Resultado**: app instalável, funciona offline, cacheia assets e dados.

- [ ] Configurar `vite-plugin-pwa` (ou Workbox manual)
  - Precache de assets estáticos (JS, CSS, fontes, imagens)
  - Runtime cache de dados da API
- [ ] `manifest.json` com nome, ícones, cores, orientação
- [ ] Banner de instalação customizado
- [ ] Ícone discreto de status de sync (sincronizado / pendente / offline)

---

## Etapa 10 — Rodas (grid + detalhe)
> **Resultado**: listagem de rodas, criação de roda, e tela de detalhe com tabs (sem notas wiki).

- [ ] Página `Rodas` (grid):
  - Seções: fixados, seguindo, demais
  - Card: emoji, título, descrição, nº posts, nº pessoas
  - Card "Nova roda" (borda dashed)
  - Busca
- [ ] Página `Criar Roda`:
  - Emoji picker (16 emojis)
  - Nome, descrição
  - Checkboxes de seções com setas ▲▼ para reordenar
  - Campo `access`: aberta (open) ou com aprovação (approval) — modelo de dados pronto, UI básica
  - Conectar atividades (se seção Atividades ativa)
- [ ] Página `Roda` (detalhe com tabs dinâmicas):
  - Header: emoji, título, descrição, criador, nº pessoas
  - Botão seguir/deixar de seguir
  - Tab **Conversas**: posts + input
  - Tab **Atividades**: atividades conectadas
  - Tab **Links**: lista de URLs
  - Tab **Info**: membros, rodas relacionadas
  - *(Tab Notas e Tab Registros ficam pro v2)*
- [ ] Seguir/deixar de seguir roda (Edge following)

---

## Etapa 11 — Caderno pessoal
> **Resultado**: notas privadas acessíveis pela aba Registros.

- [ ] Página `Caderno`:
  - Input rápido no topo
  - Lista de notas privadas (is_private: true)
  - Apenas o autor vê
- [ ] Filtro no código: posts privados nunca aparecem no mural público
- [ ] Acessível pelo banner na tela de Registros

---

## Etapa 12 — Scroll behavior e polish
> **Resultado**: navbar esconde ao scrollar, header colapsa, composer vira FAB.

- [ ] Hook `useScrollBehavior()` — detecta direção do scroll
- [ ] Navbar: translateY ao scrollar ↓, reaparece ao scrollar ↑
- [ ] Header: colapsa para versão compacta (linha única)
- [ ] Registros: compositor inline → FAB flutuante ao scrollar
- [ ] Agenda: card "Próxima" esconde, day pills compactam
- [ ] Animações suaves com CSS transitions

---

## Etapa 13 — Filtros e busca avançada
> **Resultado**: filtros completos em Registros + busca global.

- [ ] Filtros em Registros: por atividade, por tipo, por espaço
- [ ] Busca global: busca em todos os tipos de item (pessoas, posts, rodas, atividades)
- [ ] Resultados agrupados por tipo

---

## Etapa 14 — Dados seed completos e testes
> **Resultado**: app populado com dados realistas para demo e teste.

- [ ] Script `scripts/seed.js` com dados completos:
  - 15 pessoas com perfis variados
  - 20 atividades distribuídas em 5 dias
  - 5 espaços no mapa
  - 8 rodas com conversas e links
  - 50 posts no mural
  - Edges conectando tudo
- [ ] Testar todos os fluxos: onboarding → agenda → registros → rodas → gente → mapa
- [ ] Testar offline: desconectar Wi-Fi, usar o app, reconectar, verificar sync

---

## Etapa 15 (v2) — Notas wiki e features avançadas
> **Resultado**: editor de notas, sub-notas, rodas restritas com fluxo de aprovação.

- [ ] Tab **Notas** na roda: lista wiki com sub-notas aninhadas
- [ ] Página `Nota` (detalhe):
  - Título editável, corpo em markdown
  - Botão "Vincular" → seletor tipo → busca → inserir link interno
- [ ] Sub-notas (Edge child_of)
- [ ] Tab **Registros** na roda: posts auto-linkados via atividades
- [ ] Rodas restritas: fluxo completo de pending_member_of → admin aprova/rejeita
- [ ] Sync automático por detecção de Wi-Fi
- [ ] Detecção de conflito em notas (LWW + exibir duas versões)

---

## Resumo visual

```
Etapa 0   Boilerplate + pastas          ✓
Etapa 1   Banco de dados + modelo       ✓
Etapa 2   Autenticação (2 palavras)     ✓
Etapa 3   Layout shell + navegação      ✓
Etapa 4   Agenda                        ✓
Etapa 5   Sync (push/pull)              ← próxima
Etapa 6   Registros (mural)
Etapa 7   Gente + Chat
Etapa 8   Mapa
Etapa 9   PWA + Service Worker
Etapa 10  Rodas (grid + detalhe, sem notas)
Etapa 11  Caderno pessoal
Etapa 12  Scroll behavior + polish
Etapa 13  Filtros + busca
Etapa 14  Seed completo + testes
Etapa 15  (v2) Notas wiki + features avançadas
```

Etapas 0–9 = **app funcional pro evento** (semana 1)
Etapas 10–14 = **rodas, caderno, polish** (semana 2)
Etapa 15 = **v2 se der tempo**
