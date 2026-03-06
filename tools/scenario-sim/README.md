# Scenario Sim (Seed + Replay de Sync)

Infra de teste para:

- gerar um **cenario deterministico** de evento (`scenario-build`)
- materializar esse cenario no SQLite ate qualquer ponto (`scenario-materialize`)
- reproduzir a timeline de `ops` via sync real (`scenario-replay`)

Objetivo principal:

- comparar comportamento e carga em dois modos usando **os mesmos dados**:
  - estado final instantaneo (materializado)
  - replay em tempo real/acelerado via `/api/sync/push` + `/api/sync/pull`

## Status (V1)

Implementado e funcionando:

- `scenario-build`
- `scenario-materialize`
- `scenario-replay --mode=api-scripted` (API real + pull/status/bootstrap opcional)
- `scenario-replay --mode=api-push-only` (API real, sem pull/status/bootstrap)
- `scenario-replay --mode=db-direct` (sem HTTP, usando `validatePermission()` + `applyOp()`)
- `GET /api/sync/status` no backend (cursor leve)
- verificacao opcional de equivalencia de estado final (`--verify-final-state=true`)
- cenarios declarativos por YAML (`tools/scenario-sim/scenarios/*.yml`) com runner unico

Ainda nao implementado:

- `stateful-emergent` (atores decidindo acoes novas em runtime)
- snapshots/checkpoints SQLite por cursor
- runner multi-processo

## Arquitetura (resumo)

O fluxo usa um **Scenario Pack** (pasta com artefatos gerados):

- `manifest.json`: metadados, entidades base, config efetiva
- `timeline.jsonl`: eventos de replay com batches de `ops` prontas
- `cursors.json`: aliases para pontos (`start`, `day3:14:00`, `end`, etc.)
- `report.json`: contagens e resumo do cenario

Isso permite:

- materializar ate `x`
- replay do mesmo cenario de `x -> y`
- validar se `materialize(end)` == `replay(start->end)` em `items/edges`
- manter `base` leve; atividades entram por timeline (`activity_publish`) e podem apontar para horarios futuros

## Comandos npm (adicionados)

Disponiveis no `package.json` da worktree:

- `npm run db:scenario:build`
- `npm run db:scenario:materialize`
- `npm run db:scenario:materialize:final`
- `npm run db:accounts` (lista usuarios existentes e tokens livres)
- `npm run sim:scenario` (carrega YAML por nome e executa `build|materialize|prepare|replay|replay-now`)
- `npm run sim:scenario:replay` (modo default = `api-scripted`)
- `npm run sim:scenario:push-only`
- `npm run sim:scenario:db-direct`

Todos aceitam flags adicionais com `--`.

## Cenarios YAML (por nome)

Arquivos em:

- `tools/scenario-sim/scenarios/<nome>.yml`

Listar cenarios:

```bash
npm run sim:scenario -- --list
```

Executar por nome:

```bash
npm run sim:scenario -- --name=acampamento-full --action=prepare
npm run sim:scenario -- --name=acampamento-full --action=replay --from=day4:start --until=end
npm run sim:scenario -- --name=acampamento-now --action=replay-now
```

Prioridade de parametros:

- flags da CLI sobrescrevem o YAML (ex.: `--people-total=260`)

## Contas de teste e tokens livres

Para ver quem ja existe e quais codigos ainda podem criar usuario novo:

```bash
npm run db:accounts
```

Observacao:

- `prepare` (wrapper antigo e via `sim:scenario`) e `replay-now` agora imprimem esse resumo automaticamente no final do bootstrap/materialize.

## Quickstart

### 1) Build do cenario (200 pessoas / 5 dias / stress)

```bash
npm run db:scenario:build -- \
  --profile=stress \
  --rng-seed=42 \
  --output-dir=tools/scenario-sim/.tmp/scenarios/stress-01
```

### 2) Materializar estado final e usar o app

```bash
npm run db:scenario:materialize -- \
  --scenario=tools/scenario-sim/.tmp/scenarios/stress-01 \
  --until=end \
  --force
```

### 3) Materializar ate um ponto e dar play do resto (replay acelerado)

```bash
npm run db:scenario:materialize -- \
  --scenario=tools/scenario-sim/.tmp/scenarios/stress-01 \
  --until=day3:14:00 \
  --force
```

Suba o server da **worktree isolada** em outra porta (ex.: `3001`):

```bash
HOST=127.0.0.1 PORT=3001 npm run dev:server
```

Depois rode o replay:

```bash
npm run sim:scenario:replay -- \
  --scenario=tools/scenario-sim/.tmp/scenarios/stress-01 \
  --host=http://127.0.0.1:3001 \
  --from=day3:14:00 \
  --until=end \
  --time-model=replay \
  --timestamp-mode=wall-clock \
  --replay-duration-sec=120 \
  --force
```

## Fluxos recomendados

### A. Estado final (seed rapido)

1. `scenario-build`
2. `scenario-materialize --until=end`
3. usar app no estado final

### B. Replay a partir de `x`

1. `scenario-build`
2. `scenario-materialize --until=<x>`
3. `scenario-replay --from=<x> --until=end`

### C. Verificacao de corretude (forte)

Replay com hash final:

```bash
npm run sim:scenario:replay -- \
  --scenario=tools/scenario-sim/.tmp/scenarios/stress-01 \
  --host=http://127.0.0.1:3001 \
  --from=start \
  --until=end \
  --time-model=replay \
  --replay-duration-sec=300 \
  --verify-final-state=true \
  --force
```

`--verify-final-state=true` compara o hash canonico de `items/edges` do DB real com um DB temporario materializado ate `end`.

## Cursores (`x ponto`)

Use aliases do `cursors.json`:

- `start`
- `day1:start`
- `day1:14:00`
- `day1:end`
- `day2:start`
- ...
- `day5:end`
- `end`

Tambem aceita cursor explicito:

- `event:<n>` (ex.: `event:12345`)

Flags:

- `--from=<cursor>` (default: `start`)
- `--until=<cursor>` (default: `end`)
- `--timestamp-mode=event|wall-clock` (use `wall-clock` para evitar itens com timestamp "no futuro" durante replay acelerado)

## `scenario-build` (gerar cenario)

Comando:

```bash
npm run db:scenario:build -- [flags]
```

Principais flags:

- `--profile=stress|projected|custom`
- `--output-dir=<dir>`
- `--rng-seed=<int>`
- `--start-date=<iso>` (opcional)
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

Saida:

- cria a pasta do scenario pack
- grava `manifest.json`, `timeline.jsonl`, `cursors.json`, `report.json`

Perfis:

- `stress`: volume alto (o cenario de teste pesado)
- `projected`: aproximacao da projecao do `modelo-dados.md`
- `custom`: parte do preset `stress` e permite override por flags

## `scenario-materialize` (aplicar estado no DB)

Comando:

```bash
npm run db:scenario:materialize -- [flags]
```

Principais flags:

- `--scenario=<dir|manifest.json>` (obrigatorio)
- `--until=<cursor>` (default `end`)
- `--force` (obrigatorio para escrita real)
- `--cleanup-first=true|false` (default `true`)
- `--dry-run`
- `--db-path=<sqlite>`
- `--report-json=<path>`

Comportamento:

- vincula passphrases das pessoas do cenario
- insere entidades base (`manifest.base.items` + `manifest.base.edges`)
- aplica timeline ate `until` diretamente em `items/edges`
- **nao grava `ops`** (intencional no V1)

## `scenario-replay` (replay de `ops`)

Comando:

```bash
npm run sim:scenario:replay -- [flags]
```

Principais flags:

- `--scenario=<dir|manifest.json>` (obrigatorio)
- `--mode=api-scripted|api-push-only|db-direct`
- `--time-model=burst|replay`
- `--host=http://127.0.0.1:3000` (modos API)
- `--from=<cursor>` / `--until=<cursor>`
- `--actors=<int>` (default: todas as pessoas do cenario)
- `--duration-sec=<int>` (para `burst`, opcional)
- `--replay-duration-sec=<int>` (para `replay`, default `300`)
- `--prepare-db=true|false` (default `true`)
- `--prepare-until-from=true|false` (default `true`)
- `--bootstrap-policy=staggered|all|none` (default `staggered`, so faz efeito em `api-scripted`)
- `--pull-interval-ms=<int>` (default `5000`, so `api-scripted`)
- `--max-inflight-push=<int>` (default `24`)
- `--max-inflight-pull=<int>` (default `12`, so `api-scripted`)
- `--verify-final-state=true|false` (default `false`)
- `--db-path=<sqlite>`
- `--report-json=<path>`
- `--timeline-json=<path>`
- `--warmup-sec=<n>` / `--cooldown-sec=<n>`
- `--force` (obrigatorio)

### Modos de replay

#### `api-scripted` (recomendado para validacao)

- usa `/api/sync/push` com `ops` reais
- faz `pull` periodico (`/api/sync/pull`)
- usa `/api/sync/status` para cursor leve (quando disponivel)
- pode opcionalmente chamar `/api/bootstrap` (`bootstrap-policy`)

Serve para:

- validar backend/sync de forma realista
- medir latencia/throughput/lag de sync

#### `api-push-only`

- usa `/api/sync/push`
- nao faz `pull`
- nao usa `sync/status`
- nao faz bootstrap

Serve para:

- throughput bruto de push (benchmark rapido)
- menor fidelidade de comportamento

#### `db-direct`

- nao usa HTTP
- aplica as `ops` direto no SQLite chamando:
  - `validatePermission()`
  - `applyOp()`

Serve para:

- benchmark local do engine de sync
- testes sem subir server

## `sync/status` (novo endpoint)

Endpoint adicionado no backend:

- `GET /api/sync/status`

Retorna:

- `latest_seq`
- `server_time`

Uso principal:

- inicializacao leve de atores (sem precisar `bootstrap`)
- diagnostico/monitoramento rapido de sync

## Relatorios e metricas

### `scenario-build`

- `report.json` com:
  - config efetiva
  - contagens base por tipo/relacao
  - `timeline_summary` (eventos, ops, action counts)
  - lista de cursores

### `scenario-materialize`

- contagens reais do DB (`items`, `edges`, `ops`)
- hash canonico do estado (`items/edges`)
- tempo de execucao

### `scenario-replay`

- requests `push/pull/status/bootstrap`
- `ops` enviadas/aceitas/rejeitadas
- latencia `p50/p95/p99`
- throughput
- `server_latest_seq`
- `actor_lag_seq`
- timeline por segundo (`--timeline-json`)
- verificacao final de estado (`--verify-final-state=true`)

## Prefixos e cleanup (isolamento dos dados)

O cenario usa prefixos dedicados para IDs:

- `seed_prefix` (entidades base)
- `sim_prefix` (itens/edges dinamicos da timeline)
- `op_prefix` (ops do replay)

Isso permite cleanup seguro sem depender de `creator_id`.

`scenario-materialize` e `scenario-replay` (quando `--prepare-db=true`) limpam os prefixos do scenario antes de preparar o DB.

## Isolamento em worktree (recomendado)

Para nao atrapalhar outro dev na mesma maquina:

- usar `git worktree` separado
- rodar server/client em portas diferentes (ex.: `3001`)
- manter cenarios em `tools/scenario-sim/.tmp/`

Observacao:

- cada worktree tem seu proprio `server/lablab.db` (bom para teste isolado)

## Troubleshooting

### 1) Worktree sem `node_modules`

Se a worktree foi criada em outra pasta (ex.: `/tmp`) e nao tem dependencias:

- rode `npm install` na worktree
- ou crie um symlink temporario para `node_modules` (uso local)

### 2) Replay API falha por host/porta

Cheque:

- server da worktree rodando
- `--host` correto (ex.: `http://127.0.0.1:3001`)
- pessoa/token existe (o replay usa tokens das pessoas do cenario)

### 3) `verify-final-state` falha

Checar:

- replay rodou com todos os atores (`--actors` igual ao total do cenario)
- `--prepare-db=true` e `--prepare-until-from=true` (ou DB previamente preparado de forma equivalente)
- nao houve outra escrita concorrente no mesmo DB durante o replay

### 4) Muito lento para teste local

Opcoes:

- usar cenario menor (`custom`)
- reduzir `--actors`
- usar `--mode=db-direct`
- usar `--mode=api-push-only`

## Exemplos uteis

### Build pequeno (smoke)

```bash
npm run db:scenario:build -- \
  --profile=custom \
  --days=2 \
  --people-total=10 \
  --daily-attendance=5,8 \
  --spaces=3 \
  --posts-per-active-person-per-day=2 \
  --reply-mean=0.5 \
  --chat-peers-per-person=2 \
  --messages-per-conversation-mean=3 \
  --nodes-total=4 \
  --output-dir=tools/scenario-sim/.tmp/scenarios/smoke
```

### Materializar so para inspecionar (dry-run)

```bash
npm run db:scenario:materialize -- \
  --scenario=tools/scenario-sim/.tmp/scenarios/smoke \
  --until=day1:14:00 \
  --dry-run
```

### Replay por API sem pull (push-only)

```bash
npm run sim:scenario:push-only -- \
  --scenario=tools/scenario-sim/.tmp/scenarios/smoke \
  --host=http://127.0.0.1:3001 \
  --time-model=replay \
  --replay-duration-sec=20 \
  --force
```

### Replay direto no DB (sem subir server)

```bash
npm run sim:scenario:db-direct -- \
  --scenario=tools/scenario-sim/.tmp/scenarios/smoke \
  --time-model=replay \
  --replay-duration-sec=5 \
  --verify-final-state=true \
  --force
```

## Observacoes finais (V1)

- `materialize` escreve `items/edges` direto (rapido), nao `ops`
- `replay` grava `ops` reais nos modos API e `db-direct`
- “mesmos dados” significa **mesmo estado final em `items/edges`**, nao mesma tabela `ops`/`seq`
