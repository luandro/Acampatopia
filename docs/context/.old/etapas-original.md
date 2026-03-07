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

## Etapa 5 — Sync + PWA (offline-first real)
> **Resultado**: toda escrita gera ops, sync push/pull entre devices, app funciona 100% offline após primeiro carregamento, PWA instalável com cache real.
>
> **Plano detalhado**: [plano-sync.md](./plano-sync.md)

- [ ] **Client**: `mutate()` — toda escrita gera uma `op` atômica no banco local
  - Aplica mutação + insere op numa única operação, `saveDb()` uma vez
  - Migrar call sites existentes (`useAgenda.js` toggleInterest)
- [ ] **Server**: rota `POST /api/sync/push` — recebe array de ops
  - Atribui `seq` incremental, LWW para updates, valida permissões
  - Ops duplicadas: idempotente (retorna seq existente)
  - Retorna `{ accepted: [...], rejected: [{ op_id, reason }] }`
- [ ] **Server**: rota `GET /api/sync/pull?since=:last_seq`
  - `me` derivado do header `X-Token` (sem query param)
  - Filtra privacidade: posts privados, contacts de outras pessoas
- [ ] **Client**: `useSync` substitui `useSeedLoader`
  - Primeiro acesso: bootstrap filtrado → guarda `latest_seq`
  - Sync incremental: push pendentes + pull novas ops
  - Detecção de rede: `navigator.onLine` + listeners
- [ ] **Server**: bootstrap (`/api/bootstrap`) com filtro de privacidade + `latest_seq`
- [ ] Indicador visual de sync (idle / syncing / pending / offline / error)
- [ ] **PWA**: workbox config expandida — precache assets + WASM, navigateFallback, uploads CacheFirst

---

## Plano complementar — Empacotamento mobile (APK + iOS via PWA)
> **Resultado**: Android distribuível via APK assinado (Capacitor), iOS via PWA instalável no Safari, sem mudar o fluxo web normal.
>
> **Plano detalhado**: [plano-mobile-capacitor.md](./plano-mobile-capacitor.md)

- [ ] Endpoint híbrido no client: público HTTPS por padrão + override manual para LAN
- [ ] UI discreta de fallback (`Trocar servidor`) apenas em falha de bootstrap inicial
- [ ] Integração Capacitor Android + scripts `mobile:*` na raiz
- [ ] Config Android de networking para cenário híbrido
- [ ] Build APK release assinado + checksum + checklist de distribuição por link/QR

---

## Etapa 6 — Gente e Chat
> **Resultado**: lista de pessoas com busca por nome/interesse, perfil individual, chat 1:1.
>
> **Plano detalhado**: [plano-gente.md](./plano-gente.md)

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
  - Mensagens salvas como Item(message) + Edge(sent_to)
- [ ] Sub-tabs "Pessoas" / "Conversas" na tela Gente (conforme wireframe)

---

## Etapa 7 — Registros (mural)
> **Resultado**: feed coletivo com posts agrupados por dia. Compositor inline para criar posts. Caderno pessoal. Registros na atividade.

- [ ] Página `Registros`:
  - Banner "Caderno pessoal" (link)
  - Compositor inline com tipos (nota, momento, ideia, dúvida, dica, anúncio)
  - Opção de vincular atividade ao post
  - Feed agrupado por dia
  - Cards de post: avatar, nome, tempo, badge tipo, texto, foto, atividade vinculada, nº respostas
- [ ] Componente `PostCard` (reutilizável — aparece em Registros, Rodas e Atividade)
- [ ] Componente `Composer` (inline + overlay)
- [ ] Página `Thread` (post + respostas em lista)
- [ ] Página `Caderno` (notas privadas, input rápido)
- [ ] Registros na Atividade (toggle Geral/Meus, Composer pré-vinculado)
- [ ] Dados seed: ~10 posts de exemplo

---

## Etapa 8 — Mapa
> **Resultado**: tela com imagem estática do acampamento, labels nos espaços.

- [ ] Página `Mapa`:
  - Imagem placeholder do acampamento
  - Labels posicionados sobre a imagem (baseado em Item(space) com x,y)
  - Clique no label → nome + descrição + atividades naquele espaço
- [ ] Dados seed: ~5 espaços (Galpão, Cozinha, Gramado, Lago, Fogueira)

---

## Etapa 9 — Rodas (grid + detalhe)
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

## Etapa 10 — ~~Caderno pessoal~~ (implementado na Etapa 7)
> Caderno pessoal, filtro de privacidade e banner já foram implementados na Etapa 7.
> Nada a fazer aqui.

---

## Etapa 11 — Scroll behavior e polish
> **Resultado**: navbar esconde ao scrollar, header colapsa, composer vira FAB.

- [ ] Hook `useScrollBehavior()` — detecta direção do scroll
- [ ] Navbar: translateY ao scrollar ↓, reaparece ao scrollar ↑
- [ ] Header: colapsa para versão compacta (linha única)
- [ ] Registros: compositor inline → FAB flutuante ao scrollar
- [ ] Agenda: card "Próxima" esconde, day pills compactam
- [ ] Animações suaves com CSS transitions

---

## Etapa 12 — Filtros e busca avançada
> **Resultado**: filtros completos em Registros + busca global.

- [ ] Filtros em Registros: por atividade, por tipo, por espaço
- [ ] Busca global: busca em todos os tipos de item (pessoas, posts, rodas, atividades)
- [ ] Resultados agrupados por tipo

---

## Etapa 13 — Dados seed completos e testes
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

## Etapa 14 (v2) — Notas wiki e features avançadas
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
Etapa 5   Sync + PWA (offline-first)    ✓
Etapa 6   Gente + Chat                  ✓
Etapa 7   Registros (mural + caderno)    ✓  (inclui caderno pessoal e registros na atividade)
Etapa 8   Mapa                          ← próxima
Etapa 9   Rodas (grid + detalhe, sem notas)
Etapa 10  Caderno pessoal               ✓  (feito na Etapa 7)
Etapa 11  Scroll behavior + polish
Etapa 12  Filtros + busca
Etapa 13  Seed completo + testes
Etapa 14  (v2) Notas wiki + features avançadas
```

Etapas 0–8 = **app funcional pro evento** (semana 1)
Etapas 9–13 = **rodas avançadas, polish** (semana 2)
