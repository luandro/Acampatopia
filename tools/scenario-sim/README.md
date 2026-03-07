# Scenario Sim

Pacote de simulação para gerar cenários de uso, popular o banco e reproduzir atividade em tempo real (ou comprimida) usando o pipeline real de sync.

Objetivos principais:

- testar comportamento do app com carga próxima do evento real
- comparar estratégias de bootstrap e sync incremental
- validar corretude de estado final (`items`/`edges`) entre materialização e replay
- repetir testes de forma determinística via YAML + seed fixo

## Sumário

- [Visão Geral](#visão-geral)
- [Getting Started](#getting-started)
- [Operação com Docker](#operação-com-docker)
- [Conceitos](#conceitos)
- [Cenários YAML](#cenários-yaml)
- [Operação e Diagnóstico](#operação-e-diagnóstico)
- [Referência de CLI](#referência-de-cli)
- [Referência HTTP (Sync/API)](#referência-http-syncapi)
- [Troubleshooting](#troubleshooting)

## Visão Geral

A suíte `tools/scenario-sim` tem três blocos centrais:

1. `scenario-build`
Gera um **Scenario Pack** determinístico com entidades base e timeline de eventos.

2. `scenario-materialize`
Aplica o estado do cenário diretamente no SQLite até um cursor (`start`, `dayX:hh:mm`, `end`, `event:n`).

3. `scenario-replay`
Reproduz a timeline em runtime, enviando `ops` reais para a API (`/api/sync/push`) ou aplicando direto no DB.

Também existem wrappers:

- `scenario-cli` para rodar por nome de cenário YAML
- `replay-now` para alinhar o cenário ao horário atual e iniciar replay a partir do “agora”
- `db-reset` para reset seguro de banco
- `accounts-report` para listar contas já vinculadas e passphrases livres

## Getting Started

Pré-requisitos:

- Node.js 20+
- dependências instaladas no monorepo (`npm ci`)
- banco em `server/lablab.db` (migrações são aplicadas automaticamente pelos scripts)

### 1) Ver cenários disponíveis

```bash
npm run sim:scenario -- --list
```

### 2) Preparar um cenário (build + materialize até um ponto)

```bash
npm run sim:scenario -- --name=acampamento-full --action=prepare
```

### 3) Rodar replay da parte restante

```bash
npm run sim:scenario -- --name=acampamento-full --action=replay --from=day4:start --until=end
```

### 4) Fluxo “agora” (alinha cenário ao relógio atual)

```bash
npm run sim:scenario -- --name=acampamento-now --action=replay-now
```

### 5) Ver contas já disponíveis para login

```bash
npm run db:accounts
```

## Operação com Docker

### Isolamento de dados (importante)

- stack normal (`docker-compose.yml`) usa `./data/lablab.db`
- stack de sim (`docker-compose.sim.yml`) usa `./data-sim/lablab.db`

Assim você pode testar simulação sem tocar no banco do modo normal.

### O que `--profile sim` faz

No compose de simulação, o serviço `sim` está em profile.

- sem `--profile sim`: sobe `api` + `web`
- com `--profile sim`: sobe `api` + `web` + `sim`

### Subir só app da simulação (sem replay)

```bash
docker compose -f docker-compose.sim.yml up -d --build api web
```

### Subir app + replay

```bash
SIM_SCENARIO_NAME=acampamento-now-hardcore \
SIM_ACTION=replay-now \
SIM_DAY_NOW=3 \
docker compose -f docker-compose.sim.yml --profile sim up -d --build
```

### Replay com duração-alvo (ex.: 2 dias)

```bash
SIM_SCENARIO_NAME=acampamento-now-hardcore \
SIM_ACTION=replay-now \
SIM_DAY_NOW=3 \
SIM_EXTRA_ARGS="--replay-duration-sec=172800 --timestamp-mode=wall-clock" \
docker compose -f docker-compose.sim.yml --profile sim up -d --build
```

### Logs e parada

```bash
docker compose -f docker-compose.sim.yml logs -f sim api web
docker compose -f docker-compose.sim.yml down
```

## Conceitos

### Scenario Pack

Cada cenário gerado cria uma pasta em `tools/scenario-sim/.tmp/scenarios/<run-or-name>/` com:

- `manifest.json`: metadados, config efetiva, entidades base, pessoas, espaços, atividades
- `timeline.jsonl`: eventos de replay com lotes de `ops`
- `cursors.json`: aliases de posição na timeline
- `report.json`: resumo de contagens

### Cursores

Cursores aceitos:

- aliases: `start`, `day1:start`, `day3:14:00`, `day5:end`, `end`
- explícito: `event:<n>`

### Modelos de tempo

`scenario-replay` suporta dois modelos:

1. `time-model=replay`
- com `--replay-duration-sec`: comprime/expande a janela para essa duração alvo
- sem `--replay-duration-sec`: roda em 1x tempo real da janela `from -> until`

2. `time-model=burst`
- com `--duration-sec`: usa essa duração alvo
- sem `--duration-sec`: também roda em 1x tempo real da janela

Resumo prático:

- use `replay` como padrão
- passe `replay-duration-sec` quando quiser controlar o tempo total

### Modo de timestamp

- `timestamp-mode=event`: mantém timestamps originais do cenário
- `timestamp-mode=wall-clock`: retima `created_at/updated_at/timestamp` para o relógio atual (evita posts “do futuro” no topo)

### Prefixos de isolamento

IDs do cenário são prefixados (`seed_prefix`, `sim_prefix`, `op_prefix`). Isso permite cleanup seguro por prefixo sem apagar dados não relacionados.

## Cenários YAML

Pasta padrão:

- `tools/scenario-sim/scenarios/*.yml`

Exemplo mínimo:

```yml
name: acampamento-now
default_action: replay-now

build:
  profile: custom
  rng-seed: 42
  days: 5
  people-total: 200
  daily-attendance: [100, 130, 160, 200, 200]

replay_now:
  reset: true
  host: http://127.0.0.1:3000
  until: end
  time-model: replay
  timestamp-mode: wall-clock
```

### Regras do parser YAML

O parser é simples (intencionalmente):

- suporta mapas por indentação (`key: value`)
- suporta listas inline (`[a, b, c]`)
- não suporta sintaxe de lista por linha (`- item`)

## Operação e Diagnóstico

### Reset de banco

Por segurança, `db-reset` roda em `dry-run` por padrão:

```bash
npm run db:reset
```

Executar de fato:

```bash
npm run db:reset -- --force
```

Modos:

- `--mode=truncate` (default): limpa tabelas sem remover arquivo (mais seguro com server ativo)
- `--mode=files`: remove `lablab.db` e sidecars (`-wal`, `-shm`, `-journal`)

### Relatórios de replay

`scenario-replay` pode gerar:

- `--report-json=<path>`: resumo completo de métricas e estado
- `--timeline-json=<path>`: buckets por segundo (push/pull/aceites/erros)

### Verificação de estado final

Use `--verify-final-state=true` para comparar hash canônico de `items/edges` do replay com materialização até `end`.

## Referência de CLI

Todos os comandos mutáveis aceitam/precisam `--force` quando aplicável.

Dica com `npm run`: use `--` antes das flags do script.

Exemplo:

```bash
npm run sim:scenario -- --name=acampamento-full --action=replay
```

### Comandos npm disponíveis

- `npm run db:scenario:build`
- `npm run db:scenario:materialize`
- `npm run db:scenario:materialize:final`
- `npm run sim:scenario`
- `npm run sim:scenario:replay`
- `npm run sim:scenario:push-only`
- `npm run sim:scenario:db-direct`
- `npm run sim:scenario:replay:now`
- `npm run sim:scenario:prepare:full`
- `npm run db:accounts`
- `npm run db:reset`

### `scenario-cli`

```bash
node tools/scenario-sim/scenario-cli.js --name=<scenario> --action=<build|materialize|prepare|replay|replay-now>
```

Flags de controle:

- `--list`
- `--name=<nome>`
- `--file=<path.yml>`
- `--action=<...>`
- `--scenarios-dir=<dir>`

As flags extras são roteadas para os subcomandos apropriados (`build`, `materialize`, `replay`, etc.).

### `scenario-build`

```bash
node tools/scenario-sim/scenario-build.js [flags]
```

Flags principais:

- `--profile=stress|projected|custom`
- `--rng-seed=<int>`
- `--start-date=<iso>`
- `--days=<int>`
- `--people-total=<int>`
- `--daily-attendance=100,130,160,200,200`
- `--spaces=<int>`
- `--slot-fill-rate=<0..1>`
- `--gap-rate=<0..1>`
- `--posts-per-active-person-per-day=<n>`
- `--public-post-ratio=<0..1>`
- `--reply-max=<int>`
- `--reply-mean=<n>`
- `--references-per-root-mean=<n>`
- `--chat-peers-per-person=<int>`
- `--messages-per-conversation-mean=<n>`
- `--tags-total=<int>`
- `--tags-per-person-mean=<n>`
- `--activity-interests-per-active-person-per-day-mean=<n>`
- `--nodes-total=<int>`
- `--with-nodes=true|false`
- `--with-posted-in=true|false`
- `--run-id=<id>`
- `--output-dir=<dir>`

Perfis:

- `stress`: volume alto
- `projected`: aproximação conservadora da projeção
- `custom`: baseia em `stress` e aceita override completo

### `scenario-materialize`

```bash
node tools/scenario-sim/scenario-materialize.js --scenario=<dir|manifest.json> --until=<cursor> --force
```

Flags:

- `--scenario=<dir|manifest.json>` obrigatório
- `--until=<cursor>` default `end`
- `--cleanup-first=true|false` default `true`
- `--db-path=<sqlite>`
- `--report-json=<path>`
- `--dry-run`
- `--force` obrigatório para escrita real

Comportamento:

- garante passphrases das pessoas do cenário
- insere base (`manifest.base.items` / `manifest.base.edges`)
- aplica timeline até `until` diretamente em `items/edges`
- não grava `ops` (por desenho)

### `scenario-replay`

```bash
node tools/scenario-sim/scenario-replay.js --scenario=<dir> --mode=<api-scripted|api-push-only|db-direct> --force [flags]
```

Flags principais:

- `--scenario=<dir|manifest.json>` obrigatório
- `--mode=api-scripted|api-push-only|db-direct` default `api-scripted`
- `--host=http://127.0.0.1:3000` (modos API)
- `--from=<cursor>` default `start`
- `--until=<cursor>` default `end`
- `--actors=<int>` default todas as pessoas do cenário
- `--time-model=burst|replay` default `replay`
- `--duration-sec=<int>` (usado no `burst`)
- `--replay-duration-sec=<int>` (usado no `replay`, opcional)
- `--timestamp-mode=event|wall-clock` default `event`
- `--prepare-db=true|false` default `true`
- `--prepare-until-from=true|false` default `true`
- `--bootstrap-policy=staggered|all|none` default `staggered` (`api-scripted`)
- `--bootstrap-sample-size=<int>`
- `--pull-interval-ms=<int>` default `5000`
- `--max-inflight-push=<int>` default `24`
- `--max-inflight-pull=<int>` default `12`
- `--warmup-sec=<n>` default `1`
- `--cooldown-sec=<n>` default `2`
- `--verify-final-state=true|false` default `false`
- `--db-path=<sqlite>`
- `--report-json=<path>`
- `--timeline-json=<path>`
- `--force` obrigatório

Modos:

1. `api-scripted`
- push + pull + status + bootstrap opcional
- modo recomendado para validar comportamento real de sync

2. `api-push-only`
- só push
- útil para benchmark de ingestão

3. `db-direct`
- sem HTTP
- chama `validatePermission()` + `applyOp()` direto no SQLite

### `replay-now`

```bash
node tools/scenario-sim/replay-now.js [flags]
```

Fluxo:

1. opcionalmente reseta DB (`--reset=true` default)
2. build alinhando início do cenário ao dia atual (`day-now`)
3. resolve cursor “agora” na timeline
4. materializa até esse cursor
5. inicia replay do cursor até `until`

Flags comuns:

- `--scenario-name=<name>` default `acampamento-now`
- `--scenario-dir=<dir>` ou `--output-dir=<dir>`
- `--day-now=<int>` default `<days do cenário>`
- `--from=<cursor>` (se omitido usa “agora”)
- `--until=<cursor>` default `end`
- `--host=<url>` default `http://127.0.0.1:3000`
- `--time-model=<replay|burst>` default `replay`
- `--timestamp-mode=<event|wall-clock>` default `wall-clock`
- `--replay-duration-sec=<int>` opcional
- `--dry-run`

### `accounts-report`

```bash
node tools/scenario-sim/accounts-report.js [--db-path=<sqlite>] [--limit-existing=12] [--limit-free=12]
```

Saída:

- totais de passphrases (`total`, `vinculadas`, `livres`)
- amostra de usuários existentes (nome, código, person_id)
- amostra de tokens livres

### `db-reset`

```bash
node tools/scenario-sim/db-reset.js [--mode=truncate|files] [--dry-run] [--force]
```

Default:

- sem `--force`: dry-run
- modo default: `truncate`

## Referência HTTP (Sync/API)

A simulação usa os endpoints do servidor principal.

### `GET /api/bootstrap`

Uso:

- carga inicial de `items` + `edges` já filtrados por visibilidade

Auth:

- header `x-token: <person_id>`

Resposta:

```json
{
  "items": [...],
  "edges": [...],
  "latest_seq": 123,
  "first_op_id": "..."
}
```

### `GET /api/sync/status`

Uso:

- cursor leve para diagnóstico e sincronização

Auth:

- header `x-token: <person_id>`

Resposta:

```json
{
  "latest_seq": 123,
  "first_op_id": "...",
  "server_time": "2026-03-06T18:00:00.000Z"
}
```

### `POST /api/sync/push`

Uso:

- envio de lote de `ops`

Auth:

- header `x-token: <person_id>`

Body:

```json
{
  "ops": [
    {
      "id": "op-1",
      "type": "create",
      "table_name": "items",
      "item_id": "...",
      "data": "{...}",
      "author_id": "...",
      "device_id": "...",
      "timestamp": "..."
    }
  ]
}
```

Resposta:

```json
{
  "accepted": [{ "op_id": "op-1", "seq": 987 }],
  "rejected": [{ "op_id": "op-2", "reason": "..." }]
}
```

### `GET /api/sync/pull?since=<seq>`

Uso:

- obter `ops` incrementais após `since`

Auth:

- header `x-token: <person_id>`

Resposta:

```json
{
  "ops": [...],
  "latest_seq": 123,
  "first_op_id": "..."
}
```

### `POST /api/auth/login`

Uso:

- primeiro vínculo de passphrase + criação de `person`
- logins subsequentes com validação do nome

Body:

```json
{
  "name": "Nome Pessoa",
  "word1": "ipe",
  "word2": "tucano"
}
```

Resposta:

```json
{
  "token": "person-id",
  "person": { "id": "person-id", "name": "Nome Pessoa", "bio": "", "photo_uri": null, "contacts": { "email": "", "phone": "", "links": [] } },
  "isNew": true
}
```

## Troubleshooting

### 1) `accepted=0, rejected=0` no replay

Normalmente indica replay concorrente antigo ainda rodando ou conflito de cursor/host. Verifique processos e logs.

### 2) muitos `pull` com `since` igual

Pode ser comportamento esperado de polling quando o servidor não recebeu `ops` novas naquele intervalo.

### 3) dados “do futuro” no topo do feed

Rode replay com `--timestamp-mode=wall-clock`.

### 4) reset não funciona com app rodando

Use `db-reset --mode=truncate --force` (em vez de remover arquivo).

### 5) não aparece cenário no `--list`

Confirme extensão `.yml`/`.yaml` em `tools/scenario-sim/scenarios/` e sintaxe YAML simples (sem listas com `- item`).

---

Se você quiser contribuir com novos presets ou cenários, priorize:

- determinismo (`rng-seed` fixo)
- documentação de hipótese de carga no YAML
- comandos reproduzíveis com `--report-json`
