# Plano — Performance e Responsividade (Status Atual)

## TL;DR handoff — O QUE FALTA (prioridade)

1. Fechar benchmark antes/depois documentado nas telas criticas (base para comparar regressao).
2. Completar paginacao em `useRodaRegistros` e `useTopicoPosts` (continuacao/cursor + UX de load).
3. Aplicar lazy render adicional em `Caderno`, `Topico` e blocos de `RodaDetalhe`.
4. Split admin/viewer em `useRodaBase` para pular queries caras em nao-admin.
5. Avaliar `useDeferredValue` apenas em hooks nao criticos (evitar burst de requery no sync).
6. Ajustar persistencia fina (`flush`/checkpoint) com validacao de risco de perda de snapshot.

## TL;DR handoff — ESTADO ATUAL

1. PR1 e PR2 concluídos (N+1, memo, índices, picker com debounce/limit).
2. PR3 parcial: `hydratePosts` extraido + perf centralizada no DB layer; benchmark formal ainda pendente.
3. PR4 concluido: modo perf dev-only com bridge `window.acampatopiaPerf`.
4. PR4.1 em andamento: paginacao entregue para Chat, Caderno, Registros e Thread.
5. Persistencia local otimizada: `SAVE_DEBOUNCE_MS` em 500ms.
6. UX de scroll-hide recalibrada com `expandTravel` global em 200px.
7. Scrollbars ocultas globalmente via `tokens.css`.

## Disclaimers explicitos (memo no PostCard)

1. O `memo` do `PostCard` assume **imutabilidade de props**.
2. O comparator compara apenas o que afeta render:
   - campos de `post`,
   - campos de `author`,
   - assinatura visual de `refs/refItems` (target + tipo + label exibida),
   - flags de layout e `replyCount`.
3. O comparator **nao** compara identidade de funcao (`onSave`) para nao invalidar memo a cada render.
4. Se houver mutacao in-place de objetos em algum fluxo, o memo pode mascarar update e deve ser revisado.

## O que ja foi implementado

### PR1 — baixo risco

1. Fix N+1 em `useConversas` (batch de pessoas).
2. Fix N+1 em `useTopico` (batch de interesses por pessoa).
3. Fix N+1 em `useTopicoPosts` (batch de `posted_in`).
4. Fix N+1 em `useAtividade` (batch de tags por node relacionado).
5. `useReferencePicker` com debounce + prefilter SQL + `LIMIT`.

### PR2 — baixo risco

1. `React.memo` em:
   - `ActivityCard`
   - `PersonCard`
   - `ConversationRow`
2. Indices adicionados no schema local:
   - `idx_items_type_alive`
   - `idx_items_creator_type`
3. `PostCard` memoizado com comparator conservador e disclaimers explicitos no codigo.

### PR3 — andamento

1. `hydratePosts` extraido para `client/src/db/hydratePosts.js`.
2. `useRegistros`, `useRodaConversas` e `useRodaRegistros` migrados para o helper compartilhado.
3. Instrumentacao centralizada no DB layer (`queryAll/queryOne/execute/mutate`) com `measureSync(...)` em modo perf (dev-only), sem poluir hooks.
4. **Pendente desta fase**: benchmark documentado antes/depois.

### PR4 — modo de teste continuo de performance (sem impactar producao)

1. Modo perf so ativa com:
   - ambiente dev (`import.meta.env.DEV`)
   - `VITE_ENABLE_PERF=1`
2. Comandos:
   - `npm run dev:client:perf`
   - `npm run dev:perf`
3. Bridge de coleta no browser:
   - `window.acampatopiaPerf.summary()`
   - `window.acampatopiaPerf.snapshot()`
   - `window.acampatopiaPerf.clear()`
4. Em build de producao, a bridge nao e instalada e nao ha coleta.

### PR5 — persistencia local (baixo risco)

1. `SAVE_DEBOUNCE_MS` ajustado de `150ms` para `500ms` em `client/src/db/init.js`.
2. Objetivo: reduzir frequencia de `db.export()` durante bursts de mutacoes.

### PR4.1 — paginacao real (andamento)

1. `useChat` paginado (`LIMIT` desc + reverse), com `hasOlder/loadOlder`.
2. `Chat.jsx` com botao "Carregar mensagens anteriores" e preservacao de scroll.
3. `useCaderno` com `LIMIT` por pagina e `hasMore/loadMore`.
4. `Caderno.jsx` com botao "Carregar anotacoes anteriores".
5. `useRegistros` com `LIMIT` incremental no feed base e `hasMore/loadMore`.
6. `Registros.jsx` com botao "Carregar mais registros" quando esgota lote atual.
7. `useThread` com replies paginadas e `hasOlderReplies/loadOlderReplies`.
8. `Thread.jsx` com botao "Carregar comentarios anteriores" e preservacao de scroll.

## O que falta do plano

1. Fechar benchmark documentado antes/depois nas telas criticas.
2. Fechar cursor/continuacao para `RodaRegistros` e `TopicoPosts` (hoje com listas sem paginacao dedicada).
3. Lazy render adicional em telas fora de `Registros` (ex.: `Caderno`, `Topico`, partes de `RodaDetalhe`).
4. Split admin/viewer em `useRodaBase` para pular queries caras para nao-admin.
5. Avaliar `useDeferredValue` apenas em hooks nao criticos.
6. Ajustes finos de persistencia (`flush`/estrategia de checkpoint) com validacao de risco de perda de snapshot.

## Ordem recomendada daqui pra frente

1. PR3.1 — benchmark antes/depois.
2. PR4.1.1 — validar benchmark antes/depois com novos lotes (chat/caderno/registros).
3. PR4.1.2 — completar paginacao para topico/roda-detalhe.
4. PR4.2 — lazy render adicional + split admin/viewer.
5. PR6 — `useDeferredValue` seletivo e tuning final de persistencia.
