# Briefing + Prompt de Wireframes — Mídia Social com Painel Pessoal

## 1) Estrutura da ideia (a partir da sua fala)

### Visão do produto
Uma mídia social com foco em conexões humanas e organização de contexto, onde a primeira tela é um **painel pessoal** (tipo Netflix em linhas horizontais), não um feed genérico.

### Conceito central da navegação
- **Tela inicial = painel pessoal**
- Painel composto por **linhas/categorias horizontais** (carrosséis)
- Exemplos de categorias: `Amigos pessoais`, `Revistas`, `Jornais`, `Compras`, `Trocas`
- Cada card representa uma pessoa/perfil/fonte que a pessoa usuária segue
- Ao tocar no card, abre a **página de perfil**

### Página de perfil (hub da pessoa)
- Bloco de **links de 1 clique** (blog, site, portfólio, outros canais)
- Bloco de **histórias/conteúdos curtos**
- Dois modos de consumo de histórias:
  - **Horizontal**: sequência rápida de cards curtos
  - **Vertical**: sequência mais imersiva por “capítulos”/entradas

### Diferença desejada em relação a redes comuns
- Menos foco em captura de atenção e publicidade
- Mais foco em acesso rápido a pessoas, referências e contexto
- Conteúdo com utilidade e memória (não só consumo efêmero)

---

## 2) Alinhamento com preceitos deste repositório

Baseado em:
- `docs/CLAUDE.MD`
- `README.md`
- `docs/modelo-dados.md`

Diretrizes obrigatórias para o wireframe:
- **Offline-first** (funciona sem internet, sync quando disponível)
- **Rede não comercial** (sem mecânicas de vício/feed infinito/publicidade)
- **Baixa fricção e linguagem acolhedora**
- **Conhecimento persistente e conectado**
- **Fractopia: tudo é nó, tudo é link** (`items` + `edges`)

Tradução para seu conceito:
- O painel pessoal vira um **acesso organizado** às conexões relevantes
- Perfis funcionam como **nós-hub** com links e histórias
- Categorias do painel podem ser modeladas como relações tipadas (edges)
- Histórias podem se conectar a pessoas, temas (rodas), links e atividades

---

## 3) Prompt estruturado (para gerar wireframes)

Use o texto abaixo em uma IA de UX/UI ou como prompt interno para prototipação:

```text
Você é uma pessoa Senior Product Designer e UX Architect.
Crie wireframes mobile-first (baixa/média fidelidade) para um app social offline-first, comunitário e não comercial, inspirado em modelo de grafo (tudo é nó, tudo é link), sem publicidade e sem feed infinito.

## Objetivo
Projetar uma experiência de mídia social em que a tela principal seja um painel pessoal organizado por linhas horizontais (estilo catálogo), e não um feed único.

## Contexto do produto
- Rede comunitária, foco em convivência real e troca de conhecimento.
- Deve funcionar com internet instável (offline-first).
- Linguagem simples, acolhedora, sem jargão.
- Conteúdo deve permanecer útil e conectado, não se perder em rolagem infinita.

## Conceito principal da Home
Home = "Painel Pessoal"
- Estrutura em linhas horizontais (carrosséis), cada linha é uma categoria.
- Categorias iniciais: Amigos pessoais, Revistas, Jornais, Compras, Trocas.
- Cada card representa um perfil/fonte seguida.
- Ao tocar no card, abrir Perfil.
- Incluir mecanismo para editar ordem e visibilidade das categorias (personalização).

## Perfil (tela de destino do card)
Criar wireframe da página de perfil com:
1. Cabeçalho com nome, bio curta e estado de conexão/seguindo.
2. Bloco de links de 1 clique (blog, site, portfólio, etc.).
3. Bloco de histórias em dois modos:
   - trilha horizontal de histórias curtas;
   - trilha vertical de histórias aprofundadas.
4. Sinalização clara de conteúdo offline/pendente de sync.

## Fluxos que devem aparecer nos wireframes
1. Abrir app → Home/Painel Pessoal
2. Deslizar categorias horizontalmente
3. Abrir um perfil a partir de um card
4. Clicar em link externo do perfil (1 toque)
5. Navegar histórias horizontais e depois verticalizadas
6. Voltar ao painel sem perder contexto

## Requisitos de UX
- Sem dark patterns de engajamento.
- Sem indicadores de publicidade.
- Priorizar legibilidade e orientação espacial.
- Mostrar estados: vazio, offline, sincronizando, erro leve.
- Ações de criação/edição com baixa fricção.

## Informação e arquitetura
Proponha estrutura de informação para:
- Entidades: pessoa, história, link, categoria, tema/roda.
- Relações (grafo): segue, pertence à categoria, referencia link, conectado a tema.
- Como essas relações aparecem na interface sem complexidade técnica.

## Entregáveis
Gerar:
1. Mapa de telas (fluxo)
2. Wireframes de 6 a 8 telas principais
3. Notas curtas por tela: objetivo, ação primária, decisões de UX
4. Lista de componentes reutilizáveis (cards, carrossel, bloco de links, viewer de histórias, status offline)
5. 2 variações de layout para a Home (mais "catálogo" vs mais "social")

## Tom visual do wireframe
- Orgânico, humano, comunitário
- Sem estética de startup genérica
- Hierarquia clara, textos curtos, ícones simples
- Espaço para paleta terrosa e tipografia acolhedora na fase visual seguinte
```

---

## 4) Versão curta (prompt rápido)

```text
Crie wireframes mobile-first para uma rede social comunitária offline-first e não comercial. A Home deve ser um Painel Pessoal com linhas horizontais por categoria (Amigos pessoais, Revistas, Jornais, Compras, Trocas), com cards clicáveis para perfis. Cada perfil precisa ter links de 1 clique e histórias em dois formatos (horizontal curto + vertical aprofundado). Evite feed infinito e padrões de captura de atenção. Entregue fluxo de telas, 6-8 wireframes, componentes reutilizáveis e 2 variações da Home, alinhando com o princípio "tudo é nó, tudo é link".
```
