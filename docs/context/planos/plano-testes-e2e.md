# Plano de Testes E2E — LabLab

## Contexto

O projeto tem Playwright configurado mas apenas 1 smoke test (onboarding + navegacao entre tabs). Precisamos de uma suite E2E robusta cobrindo os fluxos criticos do usuario, com login real via API e testes de API layer integrados.

**Decisoes:**
- Escopo: fluxos criticos primeiro (caminho feliz de cada feature)
- Auth: login real via `POST /api/auth/login` com contas do seed
- Camada: E2E browser (Playwright) + API layer (request context do Playwright)

---

## Estrutura de arquivos

```
tests/
  e2e/
    fixtures/
      auth.js          # login helper parametrizado + authenticated fixture
      db.js             # globalSetup: reset + seed DB
    smoke.spec.js       # (existente, manter)
    auth.spec.js        # login, login invalido, profile update
    agenda.spec.js      # navegar dias, ver atividades, filtros
    registros.spec.js   # criar post, tipos, thread/replies
    chat.spec.js        # enviar mensagem, lista conversas
    rodas.spec.js       # listar, ver detalhe, join/leave, tabs
    gente.spec.js       # lista pessoas, ver perfil, busca
    topicos.spec.js     # ver topico, toggle interesse
    api/
      bootstrap.spec.js # GET /api/bootstrap (shape, privacidade)
      sync.spec.js      # push/pull ops, rejeicoes, idempotencia
      auth-api.spec.js  # login/profile endpoints diretamente
```

---

## Fixtures e helpers

### `tests/e2e/fixtures/auth.js`

Fixture parametrizada — cada spec escolhe qual conta usar, evitando colisao entre testes paralelos.

```js
import { test as base, expect } from '@playwright/test';

// Nomes EXATOS do seed (scripts/seed-activities.js)
export const ACCOUNTS = {
  marina: { name: 'Marina Silva',    word1: 'ipê',      word2: 'tucano' },
  joao:   { name: 'João Pedro',      word1: 'aroeira',   word2: 'sabiá' },
  ana:    { name: 'Ana Clara',       word1: 'buriti',    word2: 'capivara' },
  carlos: { name: 'Carlos Eduardo',  word1: 'jatobá',    word2: 'quati' },
  gabi:   { name: 'Gabi Santos',     word1: 'mandacaru', word2: 'arara' },
  dani:   { name: 'Dani Rocha',      word1: 'pequi',     word2: 'coruja' },
};

// Helper: login via API, retorna { token, person }
export async function apiLogin(request, account) {
  const res = await request.post('/api/auth/login', { data: account });
  expect(res.ok()).toBeTruthy();
  return res.json();
}

// Fixture factory: recebe nome da conta, retorna page autenticada
export function createAuthTest(accountKey = 'marina') {
  return base.extend({
    authenticatedPage: async ({ page, request }, use) => {
      const account = ACCOUNTS[accountKey];
      const { token, person } = await apiLogin(request, account);
      await page.addInitScript(({ token, person }) => {
        localStorage.setItem('lablab-token', token);
        localStorage.setItem('lablab-person', JSON.stringify(person));
      }, { token, person });
      await page.goto('/agenda');
      // Esperar sync completar (bootstrap carregado)
      await page.waitForFunction(() => {
        return localStorage.getItem('lablab-last-seq') !== null;
      }, { timeout: 15000 });
      page._testAccount = account;
      page._testPerson = person;
      page._testToken = token;
      await use(page);
    },
  });
}

// Atalho: fixture com marina (default)
export const test = createAuthTest('marina');
```

### `tests/e2e/fixtures/db.js`

Global setup que roda `db:reset:force` + `db:init` antes da suite inteira.

```js
import { execSync } from 'child_process';
export default function globalSetup() {
  execSync('npm run db:reset:force && npm run db:init', {
    stdio: 'inherit',
    cwd: process.env.INIT_CWD || process.cwd(),
  });
}
```

---

## Estrategia de isolamento e paralelismo

**Problema**: DB compartilhado + `fullyParallel` = contaminacao entre testes que escrevem dados.

**Solucao**:
- `fullyParallel: false` — testes rodam sequencialmente dentro de cada projeto
- **Contas distintas por spec** para evitar colisao de estado:
  - `auth.spec.js` -> marina (testes de login usam form, nao fixture)
  - `agenda.spec.js` -> marina (read-only)
  - `registros.spec.js` -> joao (cria posts)
  - `chat.spec.js` -> ana (envia msgs para carlos)
  - `rodas.spec.js` -> gabi (join/leave)
  - `gente.spec.js` -> marina (read-only)
  - `topicos.spec.js` -> dani (toggle interesse)
  - `api/*.spec.js` -> carlos (API direta, sem browser)
- **Testes read-only** podem compartilhar conta sem risco
- **Testes que escrevem** usam conta exclusiva

---

## Suites de teste — detalhamento

### 1. `auth.spec.js` — Autenticacao (conta: marina via form)

| Teste | O que valida |
|-------|-------------|
| Onboarding renderiza campos | Tela de login com 3 inputs + botao desabilitado |
| Login invalido mostra erro | Palavras inexistentes -> "Combinacao nao encontrada" |
| Login com nome errado pra passphrase valida | Nome nao bate -> erro |
| Login valido redireciona pra /agenda | Conta do seed -> navega pra agenda, heading visivel |
| Profile: editar bio | /perfil -> alterar bio -> salvar -> recarregar -> bio persiste |
| Profile: mudar avatar emoji | Abrir picker -> selecionar -> avatar atualiza |
| Logout limpa sessao | Sair -> volta pro onboarding, localStorage limpo |

### 2. `agenda.spec.js` — Agenda (conta: marina)

| Teste | O que valida |
|-------|-------------|
| Agenda mostra atividades do dia | Cards de atividade visiveis para hoje |
| Navegar entre dias via pills | Clicar dia -> lista muda |
| Abrir detalhe de atividade | Click no card -> /atividade/:id com titulo correto |
| Filtro por espaco funciona | Selecionar espaco -> so mostra atividades daquele espaco |

> **Nota**: Teste do banner "Agora" removido — depende de horario real, causa flakiness.

### 3. `registros.spec.js` — Registros (conta: joao)

| Teste | O que valida |
|-------|-------------|
| Feed mostra posts publicos | /caderno carrega com posts do seed |
| Criar post tipo nota | Composer -> digitar -> submeter -> post aparece no feed |
| Criar post tipo idea | Selecionar pill idea -> submeter -> badge correto |
| Abrir thread de um post | Click num post -> /thread/:id com replies |
| Responder num thread | Digitar reply -> submeter -> aparece na lista |
| Post privado vai pro caderno pessoal | Toggle privado -> submeter -> aparece em /caderno/pessoal, nao no feed |
| Adicionar referencia a post | Composer -> Conectar -> selecionar atividade -> pill de ref aparece |

### 4. `chat.spec.js` — Chat (conta: ana, destinatario: carlos)

| Teste | O que valida |
|-------|-------------|
| Navegar de Gente pra Chat | /gente -> click pessoa -> "Enviar mensagem" -> /chat/:id |
| Enviar mensagem 1:1 | /chat/:personId -> digitar -> enviar -> mensagem aparece |
| Lista de conversas mostra conversa | /gente (tab conversas) -> conversa criada visivel |

### 5. `rodas.spec.js` — Rodas (conta: gabi)

| Teste | O que valida |
|-------|-------------|
| Lista de rodas renderiza | /rodas mostra rodas do seed |
| Ver detalhe de uma roda | Click -> /rodas/:nodeId com titulo e tabs |
| Join roda aberta | Botao participar -> estado muda pra membro |
| Leave roda | Botao sair -> estado muda pra nao-membro |
| Tabs da roda navegam | Conversas/Atividades/Info clicaveis, conteudo muda |

### 6. `gente.spec.js` — Gente (conta: marina)

| Teste | O que valida |
|-------|-------------|
| Lista de pessoas renderiza | /gente mostra pessoas do seed |
| Busca por nome filtra | Digitar "Carlos" -> so Carlos aparece |
| Ver perfil de pessoa | Click -> /gente/:personId com avatar, bio |

### 7. `topicos.spec.js` — Topicos (conta: dani)

| Teste | O que valida |
|-------|-------------|
| Pagina de topico renderiza | /topicos/:tagId com nome e descricao |
| Toggle interesse funciona | Clicar botao interesse -> estado muda |

### 8. `api/auth-api.spec.js` — API Auth (conta: carlos, via request)

| Teste | O que valida |
|-------|-------------|
| Login valido retorna token+person | POST com conta seed -> 200 + { token, person } |
| Login invalido retorna erro | Palavras erradas -> status != 200 |
| Login com nome errado | Nome nao bate com passphrase -> erro |
| Profile update persiste | PUT profile -> GET bootstrap -> dados atualizados |

### 9. `api/bootstrap.spec.js` — API Bootstrap (conta: carlos, via request)

| Teste | O que valida |
|-------|-------------|
| Bootstrap retorna shape correto | { items[], edges[], latest_seq } presentes |
| Bootstrap exige X-Token | Sem header -> 401 |
| Bootstrap filtra posts privados | Post privado de outro user nao aparece no items[] |
| Bootstrap inclui contacts e messages | Tipo person e message presentes |

### 10. `api/sync.spec.js` — API Sync (conta: carlos, via request)

| Teste | O que valida |
|-------|-------------|
| Status retorna latest_seq | GET /api/sync/status -> { latest_seq, server_time } |
| Push op valida aceita | Criar post via push -> accepted com seq |
| Push op invalida rejeitada | Op sem campos obrigatorios -> rejected com reason |
| Push op com author_id divergente | author_id != token -> rejected |
| Pull retorna ops desde cursor | Push + pull since=0 -> ops do push presentes |
| Pull filtra posts privados | Post privado de outro user nao aparece no pull |

---

## Regressao visual — `visual.spec.js`

Arquivo dedicado com 1 screenshot por pagina/estado principal. Usa `toHaveScreenshot()` nativo do Playwright. **Apenas mobile (iPhone 13).**

**Conta: marina (read-only).**

| Screenshot | Rota | Estado |
|-----------|------|--------|
| `onboarding.png` | `/` | Tela de login (sem auth) |
| `agenda-hoje.png` | `/agenda` | Dia de hoje com atividades |
| `agenda-detalhe.png` | `/atividade/:id` | Detalhe de uma atividade |
| `caderno-feed.png` | `/caderno` | Feed de registros publicos |
| `caderno-thread.png` | `/thread/:id` | Thread com replies |
| `caderno-pessoal.png` | `/caderno/pessoal` | Caderno privado |
| `rodas-lista.png` | `/rodas` | Lista de rodas |
| `roda-detalhe.png` | `/rodas/:nodeId` | Detalhe com tabs |
| `gente-lista.png` | `/gente` | Diretorio de pessoas |
| `gente-perfil.png` | `/gente/:personId` | Perfil de uma pessoa |
| `chat.png` | `/chat/:personId` | Tela de chat |
| `perfil.png` | `/perfil` | Meu perfil |
| `topico.png` | `/topicos/:tagId` | Pagina de topico |
| `mapa.png` | `/mapa` | Tela do mapa |

**Total: ~14 snapshots mobile.**

```js
// visual.spec.js — exemplo
import { expect } from '@playwright/test';
import { createAuthTest } from './fixtures/auth.js';
const test = createAuthTest('marina');

test('agenda-hoje', async ({ authenticatedPage: page }) => {
  await page.goto('/agenda');
  await expect(page).toHaveScreenshot('agenda-hoje.png', {
    maxDiffPixelRatio: 0.01,
    animations: 'disabled',
  });
});
```

**Workflow:**
- Gerar baselines: `npm run e2e -- --update-snapshots --project=mobile visual.spec.js`
- Baselines commitadas em `tests/e2e/visual.spec.js-snapshots/`
- No CI, falha se screenshot difere > 1% dos pixels
- Atualizar apos mudancas visuais intencionais

---

## Configuracao — `playwright.config.js`

Alteracoes necessarias:

```js
import { defineConfig, devices } from '@playwright/test';

const clientPort = Number(process.env.E2E_CLIENT_PORT || 4173);
const serverPort = Number(process.env.E2E_SERVER_PORT || 3000);

export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/e2e/fixtures/db.js',
  timeout: 30_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,  // sequencial — DB compartilhado
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://127.0.0.1:${clientPort}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    // Desabilitar animacoes pra evitar flakiness
    launchOptions: {
      args: ['--force-prefers-reduced-motion'],
    },
  },
  webServer: [
    {
      command: `npm run dev -w server`,
      url: `http://127.0.0.1:${serverPort}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command: `npm run dev -w client -- --host 127.0.0.1 --port ${clientPort}`,
      url: `http://127.0.0.1:${clientPort}`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Mobile: so specs read-only (agenda, gente, topicos)
    {
      name: 'mobile',
      use: { ...devices['iPhone 13'] },
      testMatch: ['agenda.spec.js', 'gente.spec.js', 'topicos.spec.js', 'visual.spec.js'],
    },
  ],
});
```

**Mudancas-chave vs config atual:**
- `globalSetup` adicionado
- `fullyParallel: false` (era true)
- `retries: 1` no CI
- `--force-prefers-reduced-motion` para desabilitar animacoes
- Projeto `mobile` limitado a specs read-only

---

## `data-testid` minimos

Preferir `getByRole`/`getByText`/`getByPlaceholder` sempre que possivel. Usar `data-testid` **so onde nao ha semantica acessivel**:

| Componente | testid | Motivo |
|-----------|--------|--------|
| AppShell wrapper | `app-shell` | Container raiz, sem role semantico |
| Composer textarea | `composer-input` | Distinguir de outros textareas |
| Composer submit btn | `composer-submit` | Icone sem texto |
| Chat input | `chat-input` | Distinguir de composer |
| Chat send btn | `chat-send` | Icone sem texto |
| DayPill individual | `day-pill-{key}` | Identificar dia especifico |

**Nao precisam de testid** (usar seletores semanticos):
- Nav tabs -> `getByRole('button', { name: /Agenda/ })`
- ActivityCard -> `getByText(titulo)`
- PostCard -> `getByText(conteudo)`
- PersonCard -> `getByText(nome)`
- Botoes com texto -> `getByRole('button', { name })`

---

## Arquivos a modificar/criar

### Criar (13 arquivos):
- `tests/e2e/fixtures/auth.js`
- `tests/e2e/fixtures/db.js`
- `tests/e2e/auth.spec.js`
- `tests/e2e/agenda.spec.js`
- `tests/e2e/registros.spec.js`
- `tests/e2e/chat.spec.js`
- `tests/e2e/rodas.spec.js`
- `tests/e2e/gente.spec.js`
- `tests/e2e/topicos.spec.js`
- `tests/e2e/visual.spec.js` — regressao visual mobile (14 screenshots)
- `tests/e2e/api/bootstrap.spec.js`
- `tests/e2e/api/sync.spec.js`
- `tests/e2e/api/auth-api.spec.js`

### Modificar (5 arquivos):
- `playwright.config.js` — globalSetup, fullyParallel, retries, mobile project, reduced motion
- `client/src/components/layout/AppShell.jsx` — `data-testid="app-shell"`
- `client/src/components/registros/Composer.jsx` — `data-testid="composer-input"`, `data-testid="composer-submit"`
- `client/src/pages/Chat.jsx` — `data-testid="chat-input"`, `data-testid="chat-send"`
- `client/src/components/agenda/DayPills.jsx` — `data-testid="day-pill-{key}"`

---

## Ordem de implementacao

1. **Config + fixtures** — playwright.config.js + auth.js + db.js
2. **data-testid** — 5 componentes (AppShell, Composer, Chat, DayPills)
3. **api/*.spec.js** — testes de API puro (sem browser, rapidos, validam backend)
4. **auth.spec.js** — login via form, profile, logout
5. **agenda.spec.js** — navega dias, ve atividades, filtro
6. **registros.spec.js** — criar posts, thread, refs, privado
7. **chat.spec.js** — enviar msg, lista conversas
8. **rodas.spec.js** — listar, detalhe, join/leave
9. **gente.spec.js** — lista, busca, perfil
10. **topicos.spec.js** — ver topico, interesse
11. **visual.spec.js** — 14 screenshots mobile + gerar baselines

**Total: ~57 testes (43 funcionais + 14 visuais), 13 arquivos novos, 5 arquivos modificados.**

---

## Principios de resiliencia

- **Seletores**: preferir `getByRole` e `getByText` (acessibilidade). `data-testid` so quando necessario
- **Waits**: nunca `waitForTimeout` fixo. Sempre `waitForSelector` / `expect().toBeVisible()` / `waitForResponse` / `waitForFunction`
- **Isolamento**: globalSetup reseta DB. Contas exclusivas por spec que escreve
- **Tempo**: nenhum teste depende de horario real. Animacoes desabilitadas via prefers-reduced-motion
- **Retries**: 1 retry no CI pra flakiness de rede/timing
- **Debug**: trace + screenshot + video retidos on failure (ja configurado)
- **App ready**: esperar `lablab-last-seq` no localStorage (bootstrap completo), nao selector generico

---

## Verificacao

```bash
npm run db:reset:force && npm run db:init   # garantir DB limpo
npm run e2e                                  # headless
npm run e2e:headed                           # visual debug
npm run e2e -- --project=chromium            # so desktop
npm run e2e -- --grep "API"                  # so testes de API
```

Checklist:
- [ ] Todos os testes passam em headless (chromium)
- [ ] Testes mobile passam (agenda, gente, topicos)
- [ ] Nenhum teste depende de horario real
- [ ] Nenhum `waitForTimeout` fixo
- [ ] Testes de API rodam sem browser
- [ ] Suite completa roda em < 3 minutos
- [ ] HTML report em `playwright-report/`
