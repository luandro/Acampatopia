# Plano Rodas (clarificação + plano incremental)

Objetivo desta rodada: fechar ambiguidades de design/modelo/UX antes de detalhar implementação.

## Decisões já fechadas (até agora)

- MVP de Rodas inclui tab `Registros` (auto-linkado), porque o reuso de queries/componentes já existe.
- Tab `Notas` ainda está em aberto (investigar esforço antes de decidir).
- Formato canônico de `sections` no `node`: array ordenado (ex.: `["conversas", "registros", "links", "atividades"]`).
- Tab `Info` é explícita/fixa na UI (não precisa entrar no array `sections`).
- Relação canônica para vínculos de post com activity/pessoa/roda/tag/espaço: `references` (substitui `tagged_with` na prática).
- Nome da tab global `/registros` continua `Caderno` (mudança de nomenclatura mantida).
- Thread contextual de roda é necessário para posts da tab `Conversas` (para back/navigation não quebrar).
- Posts da tab `Registros` da roda (auto-linkados do mural) continuam usando thread global, sem contexto de roda.
- Não vamos diferenciar `seguindo` vs `membro` na experiência do usuário.
- Conceito principal na UI: `Participando` (favoritar separado não faz sentido para este contexto).

## Implicações de modelo (provisórias, mas alinhadas com as decisões)

- Relação principal de participação: `member_of`.
- Relação `following` deixa de ser usada na UI de Rodas (pode permanecer no código por compatibilidade, mas sem protagonismo).
- `admin_of` continua existindo para moderação/controle.
- Criador da roda tende a virar automaticamente `member_of` + `admin_of` (precisa fechar regra de permissão simples no server).

## Ponto novo importante levantado: escrita restrita por roda

Caso de uso real: roda da organização do evento onde nem todo mundo pode postar/editar.

Isso é diferente de `access=approval`.

- `access=approval` controla entrada/visibilidade/participação (mais caro de implementar).
- "Só algumas pessoas escrevem" controla publicação/edição dentro da roda (mais barato e resolve caso da organização).

## Proposta simples de permissões (recomendada)

Separar em duas dimensões:

- `access`: quem pode participar/entrar na roda
- `post_policy` (ou `write_policy`): quem pode postar na roda

Proposta de valores:

- `access`: `open` | `approval`
- `post_policy`: `members` | `admins`

Recomendação pragmática para MVP:

- Implementar primeiro `post_policy` (`members`/`admins`) para resolver rodas da organização.
- Manter `access="open"` como comportamento efetivo no MVP até termos backend completo de aprovação.
- Se a UI mostrar `approval` antes do backend estar pronto, precisa deixar muito claro que ainda não está valendo. Melhor evitar isso.

## Regras simples de permissão (draft para v1 de Rodas)

- Criar roda: qualquer pessoa autenticada.
- Ao criar roda: criar automaticamente `member_of` e `admin_of` para o criador.
- Participar/sair de roda (`member_of`): a própria pessoa (enquanto `access=open`).
- Postar em `Conversas` (`posted_in`): autor do post + política da roda (`members` ou `admins`).
- Conectar atividade/roda (`connected_to`): `admin_of` (simples) ou `member_of` (mais aberto). Decidir.
- Criar link da roda (`child_of` para `link` -> `node`): `admin_of` (simples) ou `member_of`. Decidir.
- Editar/deletar conteúdo da roda: autor ou admin da roda (precisa definir escopo exato por tipo).

## Decisões ainda abertas (próxima rodada)

- `Notas` entra no MVP ou fica para depois.
- `access=approval` entra na UI de criação agora ou não.
- Se entrar na UI, qual status:
- "funcional"
- "salva mas ainda sem efeito"
- "campo oculto / advanced"
- Quem pode conectar atividades e links: só admins ou participantes.
- Se tab `Registros` da roda mostra apenas posts relacionados por atividade ou também posts que referenciam a própria roda diretamente (`references -> node`).

## Clareza de navegação (thread contextual)

"Thread contextual" aqui significa:

- Post de `Conversas` dentro de uma roda deve abrir uma rota que preserve o contexto da roda.
- Exemplo de direção: `/rodas/:nodeId/thread/:postId`.
- Isso evita o botão voltar cair em `/registros` por engano.

Posts de `Registros` (mural) mostrados dentro da roda podem continuar abrindo `/thread/:postId`, porque o contexto primário deles é o mural.

## Plano incremental (alto nível)

## Fase 1 — Contrato canônico de Rodas (docs)

- Consolidar decisões de `sections`, `references`, nomenclatura e participação.
- Registrar claramente o que é MVP e o que é v2.
- Atualizar docs que ainda usam `tagged_with` e `following` como conceito principal.

## Fase 2 — Dados de teste (seed) para Rodas

- Adicionar `node` items.
- Adicionar `member_of` / `admin_of`.
- Adicionar `connected_to` (roda -> atividade/roda).
- Adicionar `posted_in` para posts de conversas da roda.
- Adicionar links (`type='link'` + `child_of`) se tab Links entrar no MVP.

Sem seed, a UI de Rodas fica difícil de validar.

## Fase 3 — Grid de Rodas (read-first)

- Página `Rodas` com busca.
- Seções visuais precisam ser revisitadas porque "seguindo" deixa de existir como conceito.
- Sugestão de organização visual:
- `Fixadas`
- `Participando`
- `Outras`
- Card `Nova roda`.

## Fase 4 — Detalhe da Roda (MVP base)

- Header (emoji, título, descrição, criador, contagem).
- Botão `Participar` / `Saindo` (toggle `member_of`).
- Tabs dinâmicas a partir de `sections` + `Info` fixa.
- `Conversas`: posts com `posted_in` + composer.
- `Atividades`: `connected_to`.
- `Links`: `child_of`.
- `Info`: membros, rodas relacionadas, metadados.

## Fase 5 — Registros da Roda (auto-linkado)

- Tab `Registros` usando reuso das queries/posts do mural.
- Primeira versão pode ser baseada em:
- atividades conectadas à roda
- posts públicos que referenciam essas atividades (`references`)
- Opcional depois: incluir posts que referenciam a própria roda.

## Fase 6 — Thread contextual para Conversas da Roda

- Rota própria para thread de post de conversa da roda.
- Back correto para `/rodas/:nodeId`.
- Reuso de `Thread`/`useThread` com contexto.

## Fase 7 — Criar Roda (MVP)

- Emoji, nome, descrição.
- `sections` com checkbox + ordem.
- `post_policy` (`members`/`admins`) se decidirmos incluir já.
- `access`:
- ou só `open` no MVP
- ou seletor visível se o backend de `approval` estiver pronto
- Conectar atividades (opcional no create, pode entrar no detalhe também).

## Fase 8 — Aprovação (se entrar nesta etapa)

- `pending_member_of`.
- Aprovar/rejeitar (admins).
- Filtros de privacidade no `bootstrap` e `/sync/pull` para conteúdo interno de rodas restritas.
- Validações de permissão no `/sync/push`.

Esta fase é a mais cara. Não misturar com MVP se o objetivo for destravar uso real rápido.

## Próxima rodada (investigação sugerida)

- Medir esforço real de `Notas` (query, editor, navegação, permissões, sync).
- Definir o menor conjunto de permissões que resolve "roda da organização".
- Decidir se `approval` entra agora ou fica para v2.
- Fechar query canônica da tab `Registros` da roda (`references` por activity e/ou por node).
