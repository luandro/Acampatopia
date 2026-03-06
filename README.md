# Acampatopia

Esse é um protótipo projetado para um acampamento presencial de tecnologia comunitária e agroecologia, organizado no formato de desconferência com convivência, oficinas, rodas e colaboração. Também é um projeto exploratório inserido em um projeto mais amplo, Fractopia.

> [Read in English](README.en.md)

<p align="center">
  <img src="docs/screenshots/agenda.png" width="220" alt="Agenda" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/atividade.png" width="220" alt="Atividade" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/caderno.png" width="220" alt="Caderno" />
</p>
<p align="center">
  <img src="docs/screenshots/gente.png" width="220" alt="Gente" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/rodas.png" width="220" alt="Rodas" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/login.png" width="220" alt="Login" />
</p>

Parte do contexto orientador :

- Espaço rural,
- Internet instável,
- Muita coisa acontecendo ao mesmo tempo, sem agenda definida previamente,
- Pessoas querendo aproveitar o tempo para se conhecer e compartilhar interesses,
- Conhecimento surgindo em conversas e atividades a qualquer momento
- Riqueza demais para caber bem em grupos de chat, ou para ficar isolada no caderno e nos eletrônicos de cada participante.

A proposta pragmática é ser um lugar comum para agenda, registros coletivos e encontro entre pessoas com interesses em comum, sem depender de internet externa para funcionar.

Não é um "sistema de gestão de eventos". Está mais para um caderno coletivo com estrutura suficiente para potencializar o que está acontecendo no presencial.

E principalmente, esse repositório é um experimento de usabilidade/arquitetura em um caso de uso real, mais do que uma "ferramenta pronta" com pretenção de ser mantida . 

## O que o app tenta resolver

Em eventos assim, a comunicação costuma se espalhar em grupos de chat e ficar difícil de recuperar depois. E a questão não é só "conversar": é também facilitar encontros, organizar contexto, curadoria e conhecimento compartilhado.

- "Quem fez aquela oficina de manhã? Queria perguntar pra ela mas sai antes..."
- "Quem manja de hardware mesmo?"
- "Onde ficou aquele link/livro/anotação que tinham comentado ontem?"
- "Vamos propor um espaço pra galera compartilhar receitas de fermentação?"

Este app tenta facilitar essas conexões, facilitar o cuidado coletivo com nossas  essas coisas em um lugar só, com uma estrutura simples que ajude tanto na coordenação do dia a dia quanto na construção de memória coletiva do que foi vivido e aprendido.

Ele também tem o papel pedagógico de uma experiência compartilhada em uma rede não comercial, aberta e feita com carinho para um fim específico: não para capturar atenção, extrair dados ou virar feed infinito, mas para apoiar um contexto real de convivência.

## A ideia (e a brisa fractópica)

O Acampatopia faz parte do desenvolvimento do Fractopia. Ele é um protótipo exploratório (prova de conceito) para testar, em um caso real, uma ideia central: tratar o sistema como uma camada sobre dados e relações, onde **tudo pode ser um nó e qualquer coisa pode se conectar a qualquer coisa**

Isso significa deixar menos coisa rígida de antemão e abrir espaço para que parte da organização do conhecimento surja do uso da comunidade. A mesma base pode servir para experiências efêmeras (como um encontro de poucos dias) ou contextos mais contínuos (como um grupo de bairro), sem perder a possibilidade de comunicação "Inter comunidades" ( e inter sistemas)

E o desafio é fazer isso ser simples e intuitivo: mais próximo de mover caixas, ligar coisas num mural e rearranjar relações do que "programar um sistema". Usar essa flexibilidade de forma pragmática, ser acessível sem limitar o usuário

## Como isso aparece na arquitetura (resumo)

Tem duas escolhas centrais no projeto:

1. **Offline-first**

O app precisa continuar útil sem internet. Cada dispositivo mantém uma base local (SQLite no browser) e sincroniza quando encontra a rede local do acampamento.

2. **Modelo em grafo (`items` + `edges`)**

Em vez de criar uma tabela diferente para cada tipo de coisa e relação, o projeto usa uma estrutura mais flexível:

- `items` = nós (pessoa, atividade, post, mensagem, roda, espaço...)
- `edges` = links tipados entre nós (`interested_in`, `member_of`, `located_at`, etc.)
- `ops` = histórico de operações usado para sync offline-first

Isso ajuda a conectar conteúdos sem travar o modelo cedo demais. Exemplo: um post pode se conectar a uma atividade, que se conecta a uma roda, e isso permite reorganizar informação sem copiar/colar.

## Estado do projeto

Projeto em desenvolvimento ativo.

Já funcional:

- autenticação por passphrase (2 palavras),
- agenda com filtros (dia, espaço, "minha agenda") e destaque de atividades acontecendo agora,
- detalhe de atividade com interesse, participantes e registros vinculados,
- registros (caderno coletivo) com feed por dia, compositor com tipos e referências,
- threads de resposta,
- caderno pessoal (notas privadas),
- gente: lista de participantes com busca por nome e interesse,
- chat 1:1,
- sync offline-first (SQLite local + ops, push/pull incremental, bootstrap),
- PWA instalável,
- navegação com 5 tabs (Rodas, Caderno, Agenda, Gente, Mapa).

As próximas etapas estão descritas em `docs/etapas.md`.

## Para onde o projeto vai

No curto prazo, o foco é bem pragmático: funcionar bem no evento, com setup simples e sem depender de internet externa.

No médio prazo, a ideia é evoluir:

- melhorar a organização de conhecimento (rodas, notas, links, conexões)
- fortalecer sync multi-device
- deixar o modelo de dados mais bem documentado e interoperável

Existe também uma direção conceitual mais ampla (Fractopia / linked data / interoperabilidade), mas sem pressa: primeiro o app precisa ser útil de verdade no chão do evento.

## Stack (resumo)

- **Client**: React + Vite + PWA (`sql.js` no browser)
- **Server**: Fastify + `better-sqlite3`
- **Modelo de dados**: grafo em SQL (`items` + `edges`)
- **Sync**: event sourcing com tabela `ops`

## Estrutura do repositório

```txt
.
├── client/        # app React (PWA)
├── server/        # API Fastify + SQLite
├── shared/        # tipos/constantes compartilhados
├── scripts/       # scripts de banco, seed e utilitários
├── tools/         # simulador de cenários (load testing)
├── tests/         # testes e2e (Playwright)
├── docs/          # documentação do projeto
│   ├── etapas.md
│   ├── devlog.md
│   ├── modelo-dados.md
│   └── screenshots/
└── wireframes/    # wireframes React (referência visual)
```

## Pré-requisitos

- Node.js 20+ (recomendado)
- npm

## Como rodar localmente

### 1) Instalar dependências

```bash
npm install
```

### 2) Subir o server uma vez (para rodar migrations)

Isso cria o banco e as tabelas principais (`items`, `edges`, `ops`, etc.).

```bash
npm run dev:server
```

Pode parar depois que o server subir.

### 3) Popular banco (passphrases + seed)

```bash
npm run db:init
```

Esse comando:

- gera passphrases no banco (`passphrases`),
- exporta `passphrases.csv`,
- cria dados de teste (pessoas, espaços, atividades, interesses).

### 4) Rodar client + server

```bash
npm run dev
```

Endereços:

- Client (Vite): `https://localhost:5173`
- Server (API): `http://localhost:3000`

Observação: o Vite usa certificado local (`@vitejs/plugin-basic-ssl`), então o navegador pode mostrar aviso na primeira vez.

## Contas de teste (seed)

Depois de rodar `npm run db:init`, dá para entrar com qualquer uma destas passphrases:

- `ipê` + `tucano` (Marina Silva)
- `aroeira` + `sabiá` (João Pedro)
- `buriti` + `capivara` (Ana Clara)
- `jatobá` + `quati` (Carlos Eduardo)
- `mandacaru` + `arara` (Gabi Santos)
- `pequi` + `coruja` (Dani Rocha)

## Scripts úteis

```bash
# Desenvolvimento
npm run dev              # client + server
npm run dev:client       # só client
npm run dev:server       # só server
npm run dev:client:https # client com HTTPS (porta 5173)
npm run dev:client:http  # client com HTTP (porta 5174)
npm run dev:client:dual  # sobe os dois clients (HTTPS + HTTP)
npm run dev:dual         # sobe HTTPS + HTTP + server API
npm run dev:lan          # client + server acessível na rede local (sem SSL)
npm run build            # build do client
npm run preview          # preview do build + server

# Banco de dados
npm run db:init          # passphrases + seed (setup completo)
npm run db:passphrases   # só passphrases
npm run db:seed          # só seed de dados
npm run db:reset:force   # apaga o banco e recria do zero

# Testes
npm run e2e:install      # instala Chromium para Playwright
npm run e2e              # testes e2e
npm run e2e:headed       # testes e2e com browser visível

# Mobile (Capacitor / Android)
npm run mobile:setup:android:macos      # instala toolchain Android (macOS)
npm run mobile:android:keystore:init    # cria keystore local + keystore.properties
npm run mobile:build:web                # build web para empacotar no app
npm run mobile:sync:android             # build + sync para projeto Android
npm run mobile:open:android             # abre Android Studio
npm run mobile:android:assemble:release # gera APK release
npm run mobile:android:bundle:release   # gera AAB release
npm run mobile:android:checksum         # SHA256 do APK release

# Simulação de cenário (load testing com ~200 participantes)
npm run sim:scenario:dev:full   # prepara cenário completo + sobe dev

# Docker: stack isolado de simulação (usa ./data-sim)
npm run docker:sim:up           # sobe api+web de simulação (ports 3002/8082)
npm run docker:sim:run          # inicia o replay (serviço sim) em background
npm run docker:sim:logs         # acompanha logs da simulação
npm run docker:sim:down         # derruba stack de simulação
```

## Simulação 48h com Docker

Use o compose dedicado `docker-compose.sim.yml` para não misturar com o ambiente normal.

1. Suba API + Web da simulação:

```bash
npm run docker:sim:up
```

2. Inicie replay contínuo (padrão: cenário `acampamento-now-hardcore`, dia atual = dia 3):

```bash
npm run docker:sim:run
```

3. Veja logs:

```bash
npm run docker:sim:logs
```

4. Quando quiser parar:

```bash
npm run docker:sim:down
```

Notas:

- API da simulação: `http://127.0.0.1:3002`
- Web da simulação: `http://127.0.0.1:8082`
- Banco isolado da simulação: `./data-sim/lablab.db`
- Para forçar 2 dias mais “cheios”, passe extras no `docker:sim:run`:
  `SIM_EXTRA_ARGS="--people-total=300 --posts-per-active-person-per-day=40 --reply-mean=6 --chat-peers-per-person=16" npm run docker:sim:run`

Os scripts `mobile:android:assemble:release` e `mobile:android:bundle:release` carregam automaticamente `~/.android-sdk-env.sh` (quando existir) e exibem `JAVA_HOME`/`ANDROID_SDK_ROOT` no log.

No modo `dev:dual`, use:
- HTTPS (PWA/navegador): `https://<seu-ip>:5173`
- HTTP (mobile/híbrido/local): `http://<seu-ip>:5174`
- API direta: `http://<seu-ip>:3000`

## Como o modelo de dados funciona (bem resumido)

O projeto usa um modelo de grafo simples em SQL:

- `items`: qualquer coisa (pessoa, atividade, post, mensagem, roda, espaço...)
- `edges`: relações entre coisas (`interested_in`, `member_of`, `located_at`, etc.)
- `ops`: histórico de operações para sync offline-first

Isso deixa o modelo flexível sem depender de infraestrutura pesada, e funciona bem com SQLite no servidor e no browser.

O sync usa uma terceira tabela (`ops`) para registrar mudanças e sincronizar entre devices e servidor local.

Mais detalhes em `docs/modelo-dados.md`.

## Arquivos importantes para entender rápido

- `docs/CLAUDE.MD`: visão do produto, contexto do evento e princípios de design
- `docs/etapas.md`: roadmap por etapas
- `docs/devlog.md`: decisões e correções já feitas
- `docs/modelo-dados.md`: modelo de dados completo (tipos, relações, arquitetura)
- `docs/plano-sync.md`: decisões de sync offline-first
- `docs/plano-mobile-capacitor.md`: plano de empacotamento mobile
- `docs/guia-apk-evento.md`: passo a passo para gerar APK e distribuir no evento

## Notas práticas

- O banco do server fica em `server/lablab.db`.
- O app cliente mantém um SQLite local no browser (`sql.js`) e sincroniza via API.
- Se quiser “zerar” o banco local do navegador, o logout já limpa o DB local do client.

## Licença

Ainda não definida.
