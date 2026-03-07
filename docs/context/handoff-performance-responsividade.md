# Handoff — Performance e Responsividade (2026-03-06)

## Objetivo
Evitar travamentos de UI com banco local grande (sql.js/WASM na main thread), aceitando `loading`, paginação e render incremental.

## Estado atual (implementado)
1. PR1 e PR2 concluídos.
2. Correções de N+1 em hooks críticos (`useConversas`, `useTopico`, `useTopicoPosts`, `useAgenda`).
3. `React.memo` aplicado em cards/list rows (`PostCard`, `PersonCard`, `ActivityCard`, `ConversationRow`).
4. Índices SQL adicionados no schema local (`idx_items_type_alive`, `idx_items_creator_type`).
5. `useReferencePicker` com debounce, prefilter no SQL e `LIMIT`.
6. PR3 parcial com `hydratePosts` extraído para helper compartilhado.
7. Instrumentação de performance centralizada na camada DB (`query/mutate`) em modo perf.
8. PR4 concluído com modo de medição dev-only e bridge `window.acampatopiaPerf`.
9. PR4.1 em andamento com paginação em Chat, Caderno, Registros e Thread.
10. Botões de carregar mais e preservação de scroll implementados nesses fluxos.
11. Persistência local ajustada com `SAVE_DEBOUNCE_MS` de 150ms para 500ms.
12. UX de scroll recalibrada com `expandTravel` global em 200px.
13. Scrollbars ocultas globalmente via `tokens.css`.

## O que falta (prioridade)
1. Fechar benchmark antes/depois documentado nas telas críticas.
2. Completar paginação em `useRodaRegistros` e `useTopicoPosts`.
3. Aplicar lazy render adicional em `Caderno`, `Topico` e blocos de `RodaDetalhe`.
4. Split admin/viewer em `useRodaBase` para pular queries caras em não-admin.
5. Avaliar `useDeferredValue` apenas em hooks não críticos.
6. Ajustar estratégia fina de persistência (`flush`/checkpoint) com validação de risco.

## Riscos e disclaimers importantes
1. `React.memo` só é seguro com props imutáveis.
2. No `PostCard`, comparator ignora identidade de função (`onSave`) para evitar invalidar memo a cada render.
3. Edição de post deve atualizar ao mudar campos comparados (conteúdo, autor, refs, flags visuais, contadores).
4. Qualquer mutação in-place pode mascarar atualização e exige revisão do comparator.
5. `LIMIT` sem estratégia de continuação pode gerar percepção de “sumiço” de itens antigos.

## Ordem sugerida de execução
1. Benchmark formal antes/depois (baseline confiável).
2. Fechar paginação pendente (`RodaRegistros` + `TopicoPosts`).
3. Completar lazy render nas telas restantes.
4. Fazer split admin/viewer em `useRodaBase`.
5. Rodar experimento controlado com `useDeferredValue` só em hooks não críticos.
6. Tuning final de persistência e checkpoint.

## Como validar rápido
1. Rodar client em modo perf e reproduzir scroll/navegação das telas críticas.
2. Coletar `summary()` e `snapshot()` da bridge em cenários com banco carregado.
3. Comparar frame drops e tempo de query/hydrate antes/depois por tela.
4. Confirmar que botões e navegação continuam responsivos durante carga.

## Fontes de verdade (docs)
1. `docs/context/planos/plano-performance-responsividade.md`
2. `docs/context/devlog.md`
