# Acampatopia

Esse é um protótipo projetado para um acampamento presencial de tecnologia comunitária e agroecologia, organizado no formato de desconferência com convivência, oficinas, rodas e colaboração. Também é um projeto exploratório inserido em um projeto mais amplo, Fractopia.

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

O Acampatopia faz parte do desenvolvimento do Fractopia. Ele é um protótipo exploratório (prova de conceito) para testar, em um caso real, uma ideia central do Fractopia: tratar o sistema como uma camada sobre dados e relações, onde **tudo pode ser um nó e qualquer coisa pode se conectar a qualquer coisa**.

Isso significa deixar menos coisa rígida de antemão e abrir espaço para que parte da organização do conhecimento surja do uso da comunidade. A mesma base pode servir para experiências efêmeras (como um encontro de poucos dias) ou contextos mais contínuos (como um grupo de bairro), sem perder a possibilidade de comunicação entre comunidades.

E o desafio é fazer isso ser simples e intuitivo: mais próximo de mover caixas, ligar coisas num mural e rearranjar relações do que "programar um sistema". Usar essa flexibilidade de forma pragmática, ser acessível sem limitar o usuário. 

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

Hoje já existe base funcional de:

- autenticação por passphrase (2 palavras),
- agenda,
- sync offline-first (SQLite local + ops),
- PWA,
- navegação principal.

As próximas etapas estão descritas em `etapas.md`.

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
├── client/     # app React (PWA)
├── server/     # API Fastify + SQLite
├── shared/     # tipos/constantes compartilhados
├── scripts/    # scripts de banco e seed
├── etapas.md   # plano por etapas
├── devlog.md   # histórico de desenvolvimento
└── modelo-dados.md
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
npm run dev            # client + server
npm run dev:client     # só client
npm run dev:server     # só server
npm run build          # build do client
npm run preview        # preview do client + server

npm run db:init        # passphrases + seed
npm run db:passphrases # só passphrases
npm run db:seed        # só seed de dados

npm run e2e:install    # instala Chromium para Playwright
npm run e2e            # testes e2e
```

## Como o modelo de dados funciona (bem resumido)

O projeto usa um modelo de grafo simples em SQL:

- `items`: qualquer coisa (pessoa, atividade, post, mensagem, roda, espaço...)
- `edges`: relações entre coisas (`interested_in`, `member_of`, `located_at`, etc.)
- `ops`: histórico de operações para sync offline-first

Isso deixa o modelo flexível sem depender de infraestrutura pesada, e funciona bem com SQLite no servidor e no browser.

O sync usa uma terceira tabela (`ops`) para registrar mudanças e sincronizar entre devices e servidor local.

Mais detalhes em `modelo-dados.md`.

## Arquivos importantes para entender rápido

- `CLAUDE.MD`: visão do produto, contexto do evento e princípios
- `etapas.md`: roadmap por etapas
- `devlog.md`: decisões e correções já feitas
- `plano-sync.md`: decisões de sync
- `plano-gente.md`: plano da etapa de Gente/Chat (se estiver em uso)

## Notas práticas

- O banco do server fica em `server/lablab.db`.
- O app cliente mantém um SQLite local no browser (`sql.js`) e sincroniza via API.
- Se quiser “zerar” o banco local do navegador, o logout já limpa o DB local do client.

## Licença

Ainda não definida.
