# LabLab — Issues Conhecidas

Issues documentadas que não estão no escopo da etapa atual, mas precisam ser resolvidas eventualmente.

---

## Formato

```
### [SEVERIDADE] Título curto
- **Onde**: arquivo(s) afetado(s)
- **Descrição**: o que acontece
- **Impacto**: quem/o que é afetado
- **Mitigação atual**: se existe
- **Correção proposta**: o que fazer quando for resolver
- **Descoberto em**: data ou etapa
```

Severidades: `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`

---

### [HIGH] Timestamp poisoning em LWW — qualquer item multi-author

- **Onde**: `server/src/sync/apply.js` (comparação de timestamp no update LWW)
- **Descrição**: O servidor usa `op.timestamp` (do device) para LWW e grava `data.updated_at` como recebido. Um cliente malicioso pode enviar `updated_at` com data muito no futuro (ex: 2099), fazendo com que nenhuma edição legítima posterior "ganhe" do timestamp forjado.
- **Impacto**: Qualquer item editável por múltiplas pessoas fica vulnerável. Hoje o risco é baixo (quase tudo é single-author). Mas com a feature de **descrição colaborativa de tópicos** (tags), vira vetor real — qualquer pessoa autenticada pode travar a descrição de qualquer tag.
- **Mitigação atual**: Nenhuma. O servidor não valida se o timestamp é razoável.
- **Correção proposta**: No `apply.js`, antes de aplicar um update, rejeitar ops onde `op.timestamp` está mais de N minutos no futuro em relação ao clock do servidor. Sugestão: margem de 5 minutos (cobre clock skew de devices). Ops com timestamp futuro demais devem ser rejeitadas com reason clara.
- **Descoberto em**: Revisão do plano de Tópicos (2026-03-04)

---

### [LOW] Pull + revogação de membership em node unlisted

- **Onde**: `server/src/routes/sync.js:70-75`
- **Descrição**: Quando admin remove alguém de uma roda `unlisted`, a op de delete do `member_of` é filtrada pelo `hiddenItemIds` no pull. O client avança o cursor mas nunca recebe a revogação — mantém dados stale localmente.
- **Impacto**: Escritas são bloqueadas server-side (permissions.js). Risco baixo no MVP (quase tudo listed+open, remoção é rara).
- **Mitigação atual**: Bloqueio server-side de escritas.
- **Correção proposta**: Enviar tombstones para conteúdo previamente visível.
- **Descoberto em**: Etapa 9 (Rodas)

---

### [LOW] privacy_show_records sem consumidor

- **Onde**: `client/src/pages/Pessoa.jsx`
- **Descrição**: A seção de registros foi adicionada na Pessoa, mas permanece intencionalmente privada (visível só para a própria pessoa). O toggle `privacy_show_records` ainda não altera comportamento.
- **Impacto**: Baixo no momento. O campo existe, mas não gera efeito funcional na UI atual.
- **Mitigação atual**: Registros no perfil são sempre privados por padrão.
- **Correção proposta**: Quando existir modo de exibir registros para terceiros, aplicar guard com `privacy_show_records`.
- **Descoberto em**: Revisão Fase 1 (2026-03-04), atualizado em 2026-03-04

---

### [LOW] PostCard miniAvatars hardcoded

- **Onde**: `client/src/components/registros/PostCard.jsx` (linha ~260)
- **Descrição**: No variant "social", mini avatars de participantes de replies são hardcoded como `🌱` em vez de usar os emojis reais dos autores.
- **Impacto**: Cosmético. Os avatares não refletem os emojis escolhidos pelos usuários.
- **Mitigação atual**: Nenhuma.
- **Correção proposta**: Passar dados de reply authors ao PostCard e usar avatar_emoji real.
- **Descoberto em**: Revisão Fase 1 (2026-03-04)

---

### [LOW] normalizeTag não sanitiza caracteres URL-unsafe

- **Onde**: `shared/normalize.js`
- **Descrição**: `normalizeTag` remove acentos e faz lowercase, mas não remove `/`, `?`, `#`, `&` e outros caracteres que quebram rotas. Se alguém criar uma tag com `/` no nome, o ID gerado (`tag-algo/outro`) quebraria a rota `/topicos/:tagId`.
- **Impacto**: Baixo — tags são criadas via autocomplete e é improvável alguém digitar `/`. Mas não há proteção.
- **Mitigação atual**: Nenhuma.
- **Correção proposta**: Adicionar `.replace(/[^a-z0-9\s-]/g, '')` no `normalizeTag`, ou usar `encodeURIComponent` ao navegar e `decodeURIComponent` ao ler o param.
- **Descoberto em**: Revisão do plano de Tópicos (2026-03-04)
