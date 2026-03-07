# Revisão Inicial do Commit (Rodas + Auth + Caderno)

Data: 2026-03-03  
Objetivo: fornecer um snapshot de qualidade para a primeira revisão do commit completo.

---

## Escopo observado neste commit

- Nova base de Rodas:
  - criação/edição (`NovaRoda`, `EditarRoda`)
  - detalhe de roda com tabs, conexões, atividades e caderno
  - hooks dedicados de roda (`useRodaBase`, `useRodaAtividades`, `useRodaConversas`, `useRodaLinks`, `useRodaRegistros`, `useRodas`)
- Ajustes de auth/bootstrap/offline:
  - loader de bootstrap/sync
  - fix de login com preparação de DB local
  - resiliência de tags em indisponibilidade transitória do DB
- Ajustes de sync/permissões no server:
  - validação de regras para novos fluxos de node/post/edge
- Atualização de docs e screenshots.

---

## Validação executada

### Build
- `npm run build -w client`  
Resultado: **PASSOU**

### E2E (smoke parcial)
- `npm run e2e -- --grep "onboarding renderiza|login inválido"`  
Resultado: **NÃO EXECUTOU** por erro de ambiente:
`EMFILE: too many open files, watch` ao subir `server` com `node --watch`.

---

## Achados iniciais (ordenados por severidade)

## 1) `Pessoa.jsx` pode quebrar com `contacts` ausente
- Severidade: **critical**
- Evidência:
  - `client/src/pages/Pessoa.jsx:25-33`
  - `const { contacts } = pessoa;` seguido de `contacts.email`, `contacts.phone`, `contacts.links`
- Risco:
  - Se `contacts` vier `undefined/null` em algum perfil legado/corrompido, a tela de pessoa quebra.
- Recomendação:
  - Fallback seguro: `const contacts = pessoa.contacts || {};`
  - Guard de array: `Array.isArray(contacts.links)`.

## 2) `useReferencePicker` não é fail-closed em `JSON.parse`
- Severidade: **critical**
- Evidência:
  - `client/src/hooks/useReferencePicker.js:40-45`
  - Parse direto de `r.content` sem `try/catch`.
- Risco:
  - Um item com `content` inválido pode quebrar a busca inteira de referências.
- Recomendação:
  - Envolver parse em `try/catch` e pular item inválido com `console.warn`.

## 3) `useAgenda` ainda tem múltiplos parses sem proteção
- Severidade: **critical**
- Evidência:
  - `client/src/hooks/useAgenda.js:19`
  - `client/src/hooks/useAgenda.js:89, 99`
  - `client/src/hooks/useAgenda.js:225, 232, 245, 261`
- Risco:
  - `content` inválido em atividade/espaço/pessoa/node pode derrubar Agenda e Atividade.
- Recomendação:
  - Padronizar parsing seguro (`try/catch`) com fallback `{}` e skip controlado.

## 4) Interpolação de `personId` em SQL (`useActivityPosts`)
- Severidade: **high**
- Evidência:
  - `client/src/hooks/useRegistros.js:342-353`
  - Monta cláusula SQL com template string:
    - `AND i.creator_id = '${personId}'`
- Risco:
  - Além de smell de segurança, dificulta manutenção e consistência de queries.
- Recomendação:
  - Parametrizar `personId` no array de params (`?`) e montar cláusulas sem interpolação.

## 5) Divergência estrutural Create/Edit de Roda (duplicação)
- Severidade: **medium**
- Evidência:
  - `client/src/pages/NovaRoda.jsx` e `client/src/pages/EditarRoda.jsx` replicam grande parte da UI/lógica de seções/tags/política.
- Risco:
  - Regressões de consistência visual/funcional entre criação e edição.
- Recomendação:
  - Extrair componente compartilhado para seção de configuração de roda (estado controlado por props + flags de disabled globais).

## 6) Gap de automação para gate de PR
- Severidade: **medium**
- Evidência:
  - E2E não sobe por `EMFILE` com `node --watch` no server durante Playwright.
- Risco:
  - Commit pode seguir para revisão sem smoke automatizado mínimo.
- Recomendação:
  - Script de webServer para testes sem watch (ex.: `node src/index.js`) ou ajuste de limites de arquivo no ambiente.

---

## Parecer inicial

- O commit está funcional no build do client e avançou bastante em produto.
- Porém, há **4 pontos de risco alto/crítico** que merecem entrar no ciclo inicial de correção antes de considerar “pronto para merge”.
- Este documento serve como baseline da primeira revisão técnica; o próximo passo recomendado é atacar os itens 1–4 e revalidar smoke.

