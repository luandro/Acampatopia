# Sprint Final Pré-Evento — Demanda Inicial, Etapas, Considerações e Riscos

Atualizado em: 2026-03-10

## 1) Demanda Inicial (referência direta da lista original)

Tabela de rastreabilidade entre o pedido original, etapa sugerida e áreas do código já identificadas.

| ID | Demanda original | Etapa | Código relacionado (estado atual) | Escopo inicial da entrega |
|---|---|---|---|---|
| P01 | Pensar textos melhores para intro | E1 | `client/src/i18n/locales/pt-BR/*.json` + telas de entrada/perfil | Revisar e reescrever copy da intro com tom mais claro para contexto do evento |
| P02 | Pensar textos | E1 | Mesmos arquivos de i18n + labels de páginas principais | Revisão de microcopy geral (labels, ajudas curtas, descrições) |
| P03 | Corrigir frase dos registros do perfil (não é “só a pessoa vê os posts”, e sim “só vê no perfil dela”) | E1 | `client/src/pages/Pessoa.jsx`, `client/src/pages/Profile.jsx`, `client/src/hooks/usePessoa.js`, `client/src/i18n/locales/pt-BR/people.json` | Ajustar texto de privacidade para refletir corretamente: ocultação no perfil != privacidade global do post |
| P04 | Label das seções de rodas e atividades no perfil precisa deixar mais claro | E1 | `Pessoa.jsx`, `Profile.jsx`, `people.json` | Renomear seções e subtítulos para explicitar “Rodas da pessoa” e “Atividades da pessoa” |
| P05 | Texto pouco legível no label de tópico (página de tópico) | E1 | `client/src/pages/Topico.module.css`, `client/src/pages/Topico.jsx` | Ajustar contraste/cor do texto no chip/label de tópico |
| P06 | Página dos espaços simples (Nome, ver no mapa, descrição, atividades, registros relacionados) | E3 | `client/src/App.jsx` (rota ausente), `client/src/pages/Atividade.jsx`, plano em `docs/plano-espacos.md` | Criar rota/tela de detalhe de espaço com estrutura mínima funcional |
| P07 | Design melhor para seletor de tipo do caderno (nota, ideia...) mostrando menos sem perder clareza | E3 | `client/src/components/registros/Composer.jsx`, `Composer.module.css`, `shared/types.js`, `CadernoFilterBar.jsx` | Reduzir densidade visual do seletor (v1 compacta) mantendo compreensão e acessibilidade |
| P08 | Rodas: botão “participando” está cortando; esconder quando for roda default | E2 | `client/src/pages/RodaDetalhe.jsx`, `RodaDetalhe.module.css`, `client/src/i18n/locales/pt-BR/rodas.json` | Corrigir layout/overflow do estado e remover affordance de botão em roda default |
| P09 | Tabs das rodas - custom | E2 (base), E7 (completa) | `RodaDetalhe.jsx`, `components/rodas/SectionEditor.jsx`, `NovaRoda.jsx`, `EditarRoda.jsx`, `hooks/useRodaBase.js`, plano `docs/context/planos/plano-custom-sections.md` | Fechar ajustes de UX para tabs custom e validar consistência em create/edit/detalhe |
| P10 | Compartilhar posts em outras rodas, atividades ou conversas | E7 | `client/src/hooks/useRodaConversas.js` (já lê `shared_in`), `client/src/hooks/useChat.js`, `client/src/pages/Chat.jsx`, `server/src/sync/permissions.js` | Implementar ação de compartilhar (criação de edges `shared_in`/`references`) com regras de permissão |
| P11 | Avatar emoji: ampliar opções com temas Vale do Paraíba, agroecologia, tecnologia, comunidade, natureza | E7 | `client/src/pages/Profile.jsx` (lista fixa), `server/src/routes/auth.js` (validação genérica) | Expandir catálogo de emoji e organizar por tema sem quebrar compatibilidade |
| P12 | Imagens: MVP online para MinIO local + link e blurhash; ideal com fila offline assíncrona | E8 | `server/src/index.js` (sem endpoint upload), `server/package.json` (`@fastify/multipart`), `client/vite.config.js` (cache `/uploads/`) | Fase 1: upload somente online + persistência de URL/blurhash; Fase 2: fila offline sem bloquear sync |
| P13 | Completar e mergear PR dos mapas; imagem nova sem pontos | E5 | `client/src/pages/Mapa.jsx`, `client/src/i18n/locales/pt-BR/mapa.json`, `client/public/camp-mapa.jpg` | Finalizar integração da nova imagem e remover pontos fake/demo da experiência padrão |
| P14 | Script que imprime posts por atividade e outros filtros (ex: espaço) | E6 | `scripts/` (sem script equivalente hoje), banco SQLite local | Criar script CLI de export/print por filtros operacionais |
| P15 | Testar e criar conteúdos/tópicos/rodas iniciais | E4 | `scripts/seed-activities.js`, fluxos de UI (Rodas, Topicos, Registros), testes em `tests/` | Preparar conteúdo base e validar fluxos reais pré-evento |
| P16 | Fazer deploy na máquina local | E9 | `docker-compose*.yml`, scripts npm e docs de operação | Subir ambiente de evento e validar healthcheck de ponta a ponta |
| P17 | Backup simples (a cada X min copia banco para outro computador) | E9 | infraestrutura Docker/host; docs operacionais pendentes | Implementar rotina periódica de cópia + checklist de restauração |

## 2) Overview Geral das Etapas

### Etapa 1 (S) — Microcopy e clareza de texto ok

Itens cobertos: P01, P02, P03, P04, P05.

Objetivo:
- Corrigir mensagens ambíguas de privacidade.
- Melhorar legibilidade de labels críticos.
- Harmonizar textos curtos da experiência principal.

Pré-requisitos:
- Inventário dos textos atuais em `pt-BR`.
- Validação de contraste na tela de tópico.

Saída esperada:
- Texto correto sobre visibilidade de registros no perfil.
- Seções de perfil explícitas para “rodas” e “atividades”.
- Contraste ajustado no label de tópico.

### Etapa 2 (S) — Ajustes rápidos de UI em Rodas ok

Itens cobertos: P08, parte prática de P09.

Objetivo:
- Resolver corte visual do estado “participando”.
- Clarificar comportamento em roda default (sem pseudo-botão).
- Ajustar tabs já existentes para coerência visual e funcional.

Pré-requisitos:
- Conferência de estados de membership e roda default.
- Revisão CSS sem regressão mobile.

Saída esperada:
- Sem clipping em telas pequenas.
- Estado de participação consistente por tipo de roda.

### Etapa 3 (M) — Espaços + seletor de tipo do caderno (v1)

Itens cobertos: P06, P07.

Objetivo:
- Entregar página de espaço mínima e útil.
- Reduzir complexidade visual do seletor de tipo no caderno.

Pré-requisitos:
- Definir rota de detalhe de espaço em `App.jsx`.
- Definir comportamento de “mostrar menos tipos” no Composer.

Saída esperada:
- Página de espaço com Nome, Mapa, Descrição, Atividades e Registros.
- Seletor de tipo mais compacto, sem perda de entendimento.

### Etapa 4 (S/M) — Conteúdo inicial e testes funcionais

Itens cobertos: P15.

MOVIDO - nao considerar

### Etapa 5 (M) — Finalizar PR de mapas

Itens cobertos: P13.

Objetivo:
- Consolidar mapa final para o evento, sem pontos demo na versão padrão.

Pré-requisitos:
- Localizar branch/PR de mapas em andamento.
- Validar resolução/asset da imagem final.

Saída esperada:
- Mapa com imagem nova ativa e comportamento esperado em mobile.

### Etapa 6 (S) — Script de export/consulta de posts por filtros

Itens cobertos: P14.

Objetivo:
- Dar visibilidade operacional para curadoria durante o evento.

Pré-requisitos:
- Definir formato de saída (terminal/CSV/Markdown).
- Definir filtros mínimos: atividade, espaço, período.

Saída esperada:
- Script executável por CLI com filtros principais e output legível.

### Etapa 7 (M/L) — Compartilhamento entre contextos + expansão de avatares

Itens cobertos: P10, P11 e parte avançada de P09.

Objetivo:
- Permitir reaproveitar conteúdo entre rodas/atividades/conversas.
- Ampliar identidade visual de perfis com catálogo de emojis temáticos.

Pré-requisitos:
- Regra clara de permissão para `shared_in` e referências cruzadas.
- Definição editorial da taxonomia de emojis.

Saída esperada:
- Fluxo de compartilhamento funcional com rastreabilidade do post origem.
- Novo conjunto de emojis disponível no perfil.

### Etapa 8 (L) — Imagens (MVP online + fila offline em fase 2)

Itens cobertos: P12.

Objetivo:
- Priorizar caminho seguro para upload em rede local (MinIO/S3 compatível).
- Deixar fila offline como evolução após estabilizar o MVP.
- Especificação operacional detalhada em `docs/plano-etapa8-imagens.md`.

Pré-requisitos:
- Endpoint de upload no servidor.
- Persistência de `photo_uri` e `blurhash` no conteúdo do post.
- Política de cache local com limite/rotação.

Saída esperada:
- Fase 1: upload online estável, exibição e cache básico.
- Fase 2: queue offline assíncrona sem travar sync principal.

### Etapa 9 (M) — Operação de evento (deploy local + backup)

Itens cobertos: P16, P17.

Objetivo:
- Fechar operação robusta para dias de evento.

Pré-requisitos:
- Ambiente local reproduzível (compose/scripts).
- Rotina de backup com destino externo e teste de restore.

Saída esperada:
- Deploy local validado.
- Backup periódico ativo com procedimento de recuperação documentado.

## 3) Considerações Gerais

- Sequência sugerida para reduzir risco: `E1 -> E2 -> E3 -> E4 -> E5 -> E6 -> E8(MVP) -> E9`, com `E7` em paralelo se houver capacidade.
- O maior ganho rápido de UX está em E1+E2 (baixo custo, impacto imediato).
- O maior risco técnico está em E8 (upload, storage, cache e sincronização offline).
- E4 é obrigatório antes do deploy final: sem conteúdo real, bugs de contexto passam despercebidos.
- E9 precisa incluir teste real de restore; backup sem restore testado não reduz risco operacional.

## 4) Riscos Principais (preliminar)

### Produto e UX

- Risco: microcopy de privacidade continuar ambígua e gerar expectativa errada de visibilidade.
- Mitigação: revisão textual com exemplo explícito na UI (“aparece em outros contextos públicos”).

- Risco: seletor de tipo ficar simplificado demais e reduzir descobribilidade.
- Mitigação: compactar visualmente, mas manter labels claros e estado selecionado evidente.

### Técnico

- Risco: compartilhamento cruzado (P10) violar regras de permissão por contexto.
- Mitigação: validar no `server/src/sync/permissions.js` + testes de criação/remoção de edges.

- Risco: mapa final depender de PR/branch não sincronizado localmente.
- Mitigação: fechar identificação do PR antes da etapa e tratar como gate de integração.

- Risco: upload de imagem degradar sync offline-first.
- Mitigação: separar claramente sync de metadata e pipeline de upload; fasear queue offline.

### Operação

- Risco: backup agendado falhar silenciosamente.
- Mitigação: log de execução + verificação periódica + ensaio de restore em máquina secundária.

- Risco: deploy local instável na rede do evento.
- Mitigação: checklist de validação (healthcheck, latência local, storage livre, restart policy).

## 5) Checklist de Preparação para Execução

- Confirmar owners por etapa e janela de execução.
- Definir critérios de pronto curtos por etapa (DoD).
- Reservar uma janela só para teste integrado com conteúdo real (E4).
- Congelar escopo de E8 fase 2 (fila offline) se prazo apertar.
- Executar dry-run operacional de deploy + backup + restore antes do evento.
