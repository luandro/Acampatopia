# Plano de Implementacao - Registros: animacao do pill antes do SQL + skeleton de filtros

## 1. Contexto do projeto
1. Stack: React 18 + `sql.js` (SQLite sincrono no browser, main thread).
2. Tela afetada: feed de `Registros` com filtros `scope/type/topic/text/space/entity`.
3. Componentes relevantes:
   1. `client/src/hooks/useRegistros.js`
   2. `client/src/components/registros/CadernoFilterBar.jsx`
   3. `client/src/components/registros/CadernoFilterBar.module.css`
   4. `client/src/pages/Registros.jsx`
4. Estado visual desejado:
   1. Pill de scope (slider com transition em `left/width`) deve comecar a animar imediatamente ao clique.
   2. Skeleton deve aparecer no feed durante recompute.
   3. SQL deve rodar depois da janela visual inicial da animacao.

## 2. Problema atual
1. O texto do botao ativo muda na hora.
2. O plate do slider so "salta" depois que os dados chegam.
3. Causa: SQL sincrono ainda esta no caminho de render (via `useMemo` em `useRegistros`), entao o main thread trava cedo demais e impede frames da transition.
4. O mecanismo atual de skip/pending (`prevFiltersRef`, `computedFiltersRef`, `filtersChanged`, `recomputeTick`) e fragil e pode destravar SQL em re-renders intermediarios.
5. Re-renders intermediarios relevantes:
   1. reset de `feedLimit` no hook
   2. reset de `renderLimit` na pagina
6. Ja foi tentada migracao do slider para `transform`; visualmente quebrou posicionamento. Nao repetir essa parte agora.

## 3. Objetivo funcional
1. Remover SQL do caminho de render em `useRegistros`.
2. Executar SQL em `useEffect`, com state machine explicita de pending.
3. Manter slider em `left/width` como esta (posicionamento correto).
4. Garantir ordem:
   1. clique no filtro
   2. pill atualiza e transition comeca
   3. skeleton no feed
   4. SQL roda
   5. feed final substitui skeleton

## 4. Nao objetivos (neste PR)
1. Nao otimizar queries SQL.
2. Nao mexer em `useTopico`, `useCaderno`, `useRoda*`.
3. Nao alterar design do pill/rail.
4. Nao mexer em paginacao infinita alem do necessario para manter comportamento atual.

## 5. Estrategia tecnica
1. Em `useRegistros`, substituir `useMemo` que computa o feed por:
   1. `useState` para `feed`
   2. `useState` para `isPending`
   3. `useEffect` para disparar recompute
2. Extrair a logica SQL/hidratacao atual para uma funcao pura interna:
   1. Nome sugerido: `computeRegistrosFeed(params)`
   2. Reutilizar a mesma logica de filtros ja existente.
3. Criar assinatura estavel de filtros para detectar mudanca real:
   1. `scopeFilter`
   2. `typeFilter` serializado ordenado
   3. `textFilter` normalizado
   4. `topicFilter` serializado ordenado
   5. `spaceFilter`
   6. `entityFilter` (`id` + `type`)
4. Separar "mudanca de filtro" de "mudanca de dados":
   1. Mudanca de filtro: pending `true`, atraso de 2 frames, depois query.
   2. Mudanca de dados (`syncVersion`, `localVersion`, `feedLimit`, `personId`): query imediata, sem atraso de animacao.
5. Adotar protecao contra resultado obsoleto com sequencia (`requestIdRef`):
   1. Cada agendamento incrementa ID.
   2. So aplica resultado se ID for o mais recente.
6. Cancelar `requestAnimationFrame` pendente ao mudar filtro novamente e no unmount.
7. Manter retorno publico do hook compativel:
   1. `posts/groupedByDay/...`
   2. `hasMore`, `loadMore`
   3. `isPending`

## 6. Passos de implementacao (ordem exata)
1. `useRegistros.js`: criar estados novos:
   1. `feed` com `EMPTY_FEED`
   2. `isPending`
   3. refs de controle (`rafIdsRef`, `requestIdRef`, `lastFilterSigRef`)
2. `useRegistros.js`: implementar `serializeFilters(...)` estavel.
3. `useRegistros.js`: mover bloco SQL/hidratacao atual para `computeRegistrosFeed(...)`.
4. `useRegistros.js`: remover bloco de `useMemo` que hoje roda SQL no render.
5. `useRegistros.js`: efeito A (filtros):
   1. detectar alteracao de assinatura
   2. `setIsPending(true)`
   3. reset `feedLimit` para inicial
   4. aguardar 2 `rAF`
   5. rodar `computeRegistrosFeed(...)`
   6. aplicar resultado se request atual
   7. `setIsPending(false)`
6. `useRegistros.js`: efeito B (dados nao-filtro):
   1. deps: `personId`, `syncVersion`, `localVersion`, `feedLimit`
   2. se nao houver pending de filtro em curso, rodar query imediata
7. `useRegistros.js`: garantir `loadMore` so incrementa `feedLimit` e mantem comportamento atual de `hasMore`.
8. `Registros.jsx`: manter uso atual `!ready || isPending ? <FeedSkeleton /> : ...` sem mudancas estruturais.
9. `CadernoFilterBar.jsx/.css`: nao alterar a geometria atual do slider (`left/width`).

## 7. Regras importantes para evitar regressao
1. Nunca chamar `queryAll/queryOne` no corpo de render do hook.
2. Nao usar `setState` dentro de `useMemo`.
3. Nao usar comparacao por referencia crua para decidir pending de filtro.
4. Nao reintroduzir `transform` no slider neste PR.
5. Em troca rapida de filtros, so o ultimo resultado pode ser aplicado.

## 8. Pseudocodigo de referencia
```js
const [feed, setFeed] = useState(EMPTY_FEED);
const [isPending, setIsPending] = useState(false);
const [feedLimit, setFeedLimit] = useState(REGISTROS_INITIAL_LIMIT);

const rafIdsRef = useRef([]);
const requestIdRef = useRef(0);
const lastFilterSigRef = useRef(null);

const filterSig = useMemo(() => serializeFilters(...), [scopeFilter, typeFilter, textFilter, topicFilter, spaceFilter, entityFilter]);

function runQueryNow(snapshot, requestId) {
  const result = computeRegistrosFeed(snapshot);
  if (requestId !== requestIdRef.current) return;
  setFeed(result);
}

useEffect(() => {
  if (skip) return;
  if (lastFilterSigRef.current === filterSig) return;
  lastFilterSigRef.current = filterSig;

  cancelPendingRafs();
  const requestId = ++requestIdRef.current;
  setIsPending(true);
  setFeedLimit(REGISTROS_INITIAL_LIMIT);

  waitTwoRafs(() => {
    runQueryNow({ filters..., feedLimit: REGISTROS_INITIAL_LIMIT, personId, syncVersion, localVersion }, requestId);
    if (requestId === requestIdRef.current) setIsPending(false);
  });
}, [skip, filterSig, personId, syncVersion, localVersion]);

useEffect(() => {
  if (skip) return;
  if (isPending) return;
  const requestId = ++requestIdRef.current;
  runQueryNow({ filters..., feedLimit, personId, syncVersion, localVersion }, requestId);
}, [skip, personId, syncVersion, localVersion, feedLimit]);
```

## 9. Checklist de validacao
1. Build:
   1. `npm run -s build`
2. Comportamento visual:
   1. clicar em `Tudo/Atividades/Rodas` e ver o plate iniciar movimento imediatamente
   2. skeleton aparece durante pending
   3. conteudo final substitui skeleton apos query
3. Stress:
   1. clicar rapido em varios pills seguidos
   2. resultado final deve corresponder ao ultimo clique
4. Paginacao:
   1. scroll ate o fim
   2. `loadMore` continua funcionando
5. Integridade:
   1. sem warnings de hook/deps
   2. sem state update em componente desmontado

## 10. Criterio de aceite
1. SQL fora do render em `useRegistros`.
2. Pill anima visivelmente antes do bloqueio de query.
3. Skeleton de filtros permanece.
4. Sem regressao de filtros e paginacao.
