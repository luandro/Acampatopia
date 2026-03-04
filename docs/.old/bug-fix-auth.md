# Bug Fix Auth

## Problema
Ao fazer login com passphrase válida de primeiro acesso (ainda sem usuário vinculado previamente), o app podia cair em tela vazia.

## Sintoma
- Login retorna sucesso.
- O app entra no fluxo autenticado.
- Em seguida, algumas telas/hook que consultam SQLite local falham com erro equivalente a `Database not initialized`, quebrando a renderização.

## Causa raiz
Condição de corrida entre:
1. transição para estado autenticado (`token/person`),
2. ciclo de vida do DB local após `logout/resetDb` (DB global fechado),
3. hooks que consultam DB imediatamente (ex.: tags no Profile).

Se o DB local estivesse fechado naquele momento, hooks com `queryAll/queryOne` podiam lançar erro em render.

## Correção aplicada
1. **Login só conclui após DB local pronto**
   - `useAuth.login()` agora executa `openDb()` antes de persistir sessão.
   - Se `openDb()` falhar, o login não conclui e retorna mensagem amigável.

2. **Resiliência em hooks de tags**
   - `useTags` agora trata indisponibilidade transitória do DB (`Database not initialized`) e retorna fallback seguro (`[]`) em leituras.
   - Operações de escrita de tags também ignoram esse erro transitório sem quebrar UI.

3. **Parsing robusto de erro no login**
   - `login` agora faz parse de payload de forma segura (inclusive quando a resposta não for JSON válido).

## Critérios de aceite
- Passphrase inválida: permanece no Onboard com erro inline.
- Passphrase válida de primeiro acesso: abre perfil sem tela vazia.
- Logout e novo login na mesma sessão SPA: sem crash por DB não inicializado.

## Arquivos alterados
- `client/src/hooks/useAuth.jsx`
- `client/src/hooks/useTags.js`
- `docs/bug-fix-auth.md`
