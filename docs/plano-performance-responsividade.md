# Plano — Performance e Responsividade (Banco Local Grande)

## Contexto

Teste de carga mostrou queda de responsividade com muitos dados no banco local (`sql.js` em main thread, queries sincronos, parse pesado e invalidação ampla por `syncVersion`).

Objetivo: telas e botoes nunca travarem. Loading e paginacao sao aceitaveis.

---

## Matriz de Riscos

| Item | Prob. | Impacto | Nivel | Risco principal | Mitigacao |
|------|------:|--------:|-------|-----------------|-----------|
| `React.memo` em `PersonCard/ActivityCard/ConversationRow` | Baixa | Media | Baixo | comparator quebrar atualizacao | comparator minimo + testes de render |
| `React.memo` em `PostCard` | Media | Alta | Medio | UI stale com props complexas (`refs/refItems`) | adiar para fase 2, com props estabilizadas |
| Fix N+1 em `useConversas` | Baixa | Alta | Baixo | erro no map de pessoas | batch `IN (...)` + fallback de nome/avatar |
| Fix N+1 em `useTopico` | Baixa | Alta | Baixo | limite de parametros SQL com lista grande | chunk de IDs (ex.: 200) |
| Fix N+1 em `useTopicoPosts` (`posted_in`) | Baixa | Media | Baixo | map incorreto de `source_id` | teste em posts de roda e fora de roda |
| Fix N+1 em `useAtividade` | Baixa | Media | Baixo | perda de tags no merge | teste da tela de atividade |
| Debounce + prefilter + `LIMIT` no picker | Baixa | Alta | Baixo | busca lenta demais | debounce curto (150-250ms) |
| Indices SQL (`type + deleted_at`, `creator + type`) | Baixa | Media | Baixo | escrita um pouco mais cara | medir antes/depois |
| Extrair `hydratePosts` | Baixa | Baixa | Baixo | regressao por refactor | snapshot da saida dos hooks |
| `LIMIT` fixo sem paginacao real | Alta | Alta | Alto | dados antigos parecem sumir | cursor + `loadMore` |
| Lazy render em telas novas | Media | Media | Medio | truncar lista por erro de sentinel | reset de limite em troca de filtro/tab |
| `useDeferredValue` em hooks | Media | Alta | Medio | dados atrasados em tela critica | aplicar so em hooks nao criticos |
| Chat paginado (`loadOlder`) | Media | Media | Medio | duplicado/gap em ordem | cursor estavel `(created_at,id)` |
| Split admin/viewer em `useRodaBase` | Media | Media | Medio | divergencia de permissao por branch | testes admin vs membro vs visitante |
| Aumentar debounce de `saveDb` | Media | Alta | Medio | perda de snapshot em fechamento abrupto | `flushDbSave()` em pontos criticos |

---

## Fase 1 — Somente Itens de Baixo Risco

### PR1 — N+1 + Picker

Escopo:
- Batch de pessoas em `useConversas`
- Batch de interesses em `useTopico`
- Batch `posted_in` em `useTopicoPosts`
- Batch de tags de nodes relacionados em `useAtividade`
- Debounce + prefilter + `LIMIT` em `useReferencePicker`

Arquivos:
- `client/src/hooks/useConversas.js`
- `client/src/hooks/useTopico.js`
- `client/src/hooks/useRegistros.js`
- `client/src/hooks/useAgenda.js`
- `client/src/hooks/useReferencePicker.js`

Checklist:
1. Conversas, Topico, Atividade e Registros com mesmo resultado funcional.
2. Busca de referencia sem travar ao digitar.
3. Sem erro SQL por excesso de parametros (`IN` chunked).

### PR2 — Memo Seguro + Indices

Escopo:
- `React.memo` em componentes simples:
  - `PersonCard`
  - `ActivityCard`
  - `ConversationRow`
- Novos indices em schema local:
  - `idx_items_type_alive`
  - `idx_items_creator_type`

Arquivos:
- `client/src/components/gente/PersonCard.jsx`
- `client/src/components/agenda/ActivityCard.jsx`
- `client/src/components/gente/ConversationRow.jsx`
- `client/src/db/schema.sql`

Checklist:
1. Sem regressao visual/comportamental nas listas.
2. Ganho medivel em queries comuns (`type + deleted_at`, `creator + type`).
3. Build limpo.

### PR3 — Refactor Seguro do Hydrate + Benchmark

Escopo:
- Extrair `hydratePosts` para modulo compartilhado.
- Consumir no:
  - `useRegistros`
  - `useRodaConversas`
  - `useRodaRegistros`
- Registrar benchmark antes/depois (tempo de query/hidratacao nas telas criticas).

Arquivos:
- `client/src/db/hydratePosts.js` (novo)
- `client/src/hooks/useRegistros.js`
- `client/src/hooks/useRodaConversas.js`
- `client/src/hooks/useRodaRegistros.js`

Checklist:
1. Mesma shape de retorno dos hooks.
2. Sem regressao em refs/reply counts/autores.
3. Comparativo antes/depois documentado.

---

## Fora da Fase 1 (Fase 2+)

1. `React.memo` em `PostCard`.
2. `LIMIT` em feeds sem cursor/paginacao real.
3. Lazy render em telas adicionais.
4. `useDeferredValue` por hook.
5. Chat paginado com `loadOlder`.
6. Split admin/viewer em `useRodaBase`.
7. Ajuste de debounce de persistencia (`saveDb`).

