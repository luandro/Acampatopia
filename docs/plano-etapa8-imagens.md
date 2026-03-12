# Plano da Etapa 8 — Imagens

Atualizado em: 2026-03-11

## Objetivo

Fechar um MVP de imagens seguro e funcional para o evento sem degradar o sync offline-first existente.

Princípios:
- upload de binário não entra no pipeline de `ops`
- o front usa um contrato estável, independente de `filesystem` ou `MinIO`
- fila offline real fica fora do MVP

## Decisões Fechadas

1. O front conhece apenas:
   - `POST /api/upload`
   - `GET /uploads/:key`
2. `photo_uri` salvo no post é sempre relativo, por exemplo `"/uploads/abc.webp"`.
3. O upload pode apontar hoje para o servidor principal e depois para um upload-service em outra máquina, sem refatorar a UI.
4. Post privado com imagem é bloqueado server-side.
5. `blurhash` é gerado no cliente, não no servidor.
6. Compressão e resize acontecem no cliente, não no servidor.
7. A cota diária de fotos é consumida no momento em que o post com foto é publicado, não no upload.
8. Upload órfão expira e é removido depois por TTL.
9. Auth no upload: `X-Token` obrigatório no `POST /api/upload`, mesma lógica dos outros endpoints. Sem camada extra — ambiente seguro (rede local).
10. Dimensões: max 1200px no lado mais longo, WebP quality 75%, alvo 100-300KB (~3.4GB total estimado no evento).
11. Progresso: spinner simples sem percentual (na rede local ~400KB é <1s).
12. MVP: 1 imagem por post (`photo_uri` singular). Sem `photo_uris[]` — migração futura é trivial.
13. Fotos em replies: não no MVP. Replies são só texto.
14. Edição de post com foto: não permite remover/trocar foto no MVP. Errou? Deleta o post e posta de novo.
15. Imagem offline (outro device): blurhash como fallback via `onError`. Sem retry loop.
16. Cache-Control: `public, max-age=31536000, immutable` (nomes únicos).
17. Lib blurhash: `blurhash` no npm (~4KB gzip, usa canvas).

## Arquitetura

### Contrato estável

- `POST /api/upload`
- resposta:

```json
{
  "key": "abc123.webp",
  "uri": "/uploads/abc123.webp",
  "mime": "image/webp",
  "size": 412312
}
```

- `GET /uploads/:key`

### Infra permitida

O contrato acima deve permanecer estável nestes cenários:

1. MVP inicial:
   - proxy -> app principal -> storage local
2. Evolução:
   - proxy -> upload-service -> MinIO em outra máquina

O front nao deve depender de host fixo do storage. O ideal é trocar somente proxy/env.

## Dados

### Conteúdo de `post`

Adicionar ao `content` do post:

```json
{
  "text": "texto",
  "post_type": "moment",
  "photo_uri": "/uploads/abc123.webp",
  "blurhash": "LEHV6nWB2yk8pyo0adR*.7kCMdnj",
  "is_private": false,
  "scope": "global"
}
```

Campos opcionais:
- `photo_uri`
- `blurhash`

## MVP da Fase 1

### Fluxo

1. Pessoa escolhe uma imagem.
2. Cliente comprime e redimensiona.
3. Cliente gera `blurhash`.
4. Cliente verifica disponibilidade do upload.
5. Cliente envia o arquivo para `POST /api/upload`.
6. Se o upload concluir, cria ou atualiza o post com `photo_uri` e `blurhash`.

Regra operacional:
- se a imagem falhar, o post nao é criado com foto quebrada
- o texto precisa continuar no composer

### Regras do backend

- aceitar apenas 1 arquivo por request
- `X-Token` obrigatório (mesma lógica dos outros endpoints)
- permitir apenas `image/jpeg`, `image/png`, `image/webp`
- tamanho maximo baixo, sugerido `4 MB`
- nome sempre gerado no servidor
- sem overwrite
- timeout curto
- `Cache-Control: public, max-age=31536000, immutable` para `/uploads/*`
- bloquear `photo_uri` fora de `/uploads/`
- bloquear path traversal (`../`, `..%2F`) em `photo_uri`
- bloquear `photo_uri` em post privado

### Tabela de metadados

```sql
CREATE TABLE uploads (
  key TEXT PRIMARY KEY,
  person_id TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
```

Permite rastrear quem enviou, quando (para TTL), e quais estão vinculados a posts.

### Validação em permissions.js

Adicionar em `validatePostContent()`:
- Rejeitar `photo_uri` que não começa com `/uploads/`
- Rejeitar path traversal (`../`, `..%2F`)
- Rejeitar se `is_private === true` e `photo_uri` presente

### Cota server-side

Verificação em `validatePermission()` no push:
```sql
SELECT COUNT(*) FROM items
WHERE type = 'post'
  AND creator_id = ?
  AND json_extract(content, '$.photo_uri') IS NOT NULL
  AND DATE(created_at) = DATE('now')
  AND deleted_at IS NULL
```
Client mostra contador como UX, mas a verdade está no servidor.

### Resize e compressão (client-side)

Acontece automaticamente antes do upload, invisível pra pessoa. Usa canvas do browser:
1. Carrega imagem num `<canvas>`
2. Redimensiona pro max do lado longo
3. Exporta como WebP com quality configurada
4. Gera blurhash do canvas reduzido

Dimensões:
- Max **1200px** no lado mais longo (suficiente pra qualquer tela mobile)
- Formato: WebP, quality **75%**
- Alvo: **100-300KB** após compressão (~3.4GB total estimado no evento vs 6.7GB com 1600px)
- Blurhash gerado via lib `blurhash` (npm, ~4KB gzip, canvas)

Input: `<input type="file" accept="image/*" capture="environment">` — abre câmera ou galeria nativa.

## Disponibilidade de Upload

`navigator.onLine` sozinho nao é suficiente. O estado de upload deve ser separado do estado de sync.

Criar um estado derivado de disponibilidade:
- `false` se `syncState === 'disconnected'`
- `false` se `GET /api/upload/health` falhar
- `true` apenas se o healthcheck responder
- `unknown` durante verificacao inicial

Uso na UI:
- botão de foto desabilitado quando `uploadAvailable === false`
- mensagem: `Fotos so funcionam na rede do evento.`

## Estados do Composer

Estados minimos para a UI de imagem:

1. `disabled`
   - upload indisponivel
   - botão de foto desabilitado
   - texto de apoio: `Fotos so funcionam na rede do evento.`

2. `checking`
   - verificando conectividade com o upload
   - botão bloqueado temporariamente

3. `ready`
   - upload disponivel
   - pessoa pode escolher imagem

4. `selected`
   - preview local pronta
   - imagem ainda nao enviada

5. `uploading`
   - envio em andamento
   - `Publicar` com foto fica bloqueado
   - exibir progresso simples ou spinner

6. `failed`
   - upload falhou
   - manter texto e preview local
   - acoes:
     - `Tentar de novo`
     - `Publicar sem foto`

7. `uploaded`
   - upload concluido
   - criar/salvar post com `photo_uri`

## Manejo de Erros

### Sem rede antes de escolher imagem

- botão de foto desabilitado
- nao oferecer fluxo que vai falhar

### Rede cai durante upload

- abortar ou deixar o request falhar por timeout
- manter texto e preview local
- mostrar erro claro:
  - `A foto nao foi enviada. Tente novamente ou publique sem foto.`

### Upload conclui, mas o post falha ao salvar

- nao criar post quebrado
- arquivo fica órfão temporariamente
- limpeza posterior por TTL

### Pessoa fecha a tela durante upload

- cancelar com `AbortController`
- manter estado local minimo apenas no composer do turno atual
- sem promessa de retomada offline no MVP

## Cota Diária de Fotos

Conceito editorial:
- cada pessoa tem um "filme" por dia de evento

Regra inicial sugerida:
- `6` fotos por pessoa por dia

Regras:
- a cota baixa quando o post com `photo_uri` é publicado
- apagar post nao devolve cota
- upload sem post nao consome cota

Mensagem de UI:
- `Voce ainda tem {n} fotos hoje.`
- ao zerar:
  - `Seu filme de hoje acabou.`

## Limpeza de Órfãos

Uploads que nao virarem post devem expirar.

Regra simples do MVP:
- TTL de 24h para arquivos sem vinculo

Implementação pode ser:
- script cron
- rotina do upload-service
- rotina operacional manual inicialmente, se necessario

## Pré-requisito: Delete de Posts

Imagens dependem de poder deletar posts ("errou a foto, deleta e posta de novo"). Delete de posts ainda não existe na UI.

### Implementação

- **Soft delete**: op de delete seta `deleted_at` no item. Queries já filtram por `deleted_at IS NULL`.
- **Sem peso no sync**: bootstrap filtra `deleted_at IS NULL`, pessoa nova não recebe deletados. Op de delete no pull é leve (poucos bytes).
- **Edges órfãs**: ficam no banco mas queries fazem JOIN com items + filtro `deleted_at IS NULL`, então não aparecem.
- **Post com replies**: mostra "Post removido pelo autor" como tombstone no thread. Replies continuam visíveis abaixo.
- **Post sem replies**: some do feed sem rastro.
- **UI**: botão deletar no PostCard, visível só pro autor. Confirm dialog antes de executar.
- **Hook**: `deletePost(postId)` em useRegistros/useThread — mutate com op type 'delete', verifica creator_id.

### Rendering no PostCard

- Imagem acima do texto, full-width do card
- `max-height: 300px`, `object-fit: cover`
- Blurhash como placeholder (preserva aspect ratio via CSS)
- `onError` no `<img>` troca pra blurhash (device offline, imagem não carregou)
- Tap na imagem: expandir (lightbox simples ou tela cheia)
- Só em posts raiz no MVP (replies sem foto)

### Monitoramento de disco

- Rejeitar uploads com HTTP 507 quando disco livre < 500MB
- Backup periódico (cron) deve incluir pasta `uploads/`

## Fase 2 — Fila Offline

Fica explicitamente fora do MVP.

Quando entrar:
- usar tabela local separada, por exemplo `media_jobs`
- nao usar `ops` para carregar binário
- post pode nascer sem imagem
- upload posterior faz `update` no post com `photo_uri` e `blurhash`

Estados minimos:
- `queued`
- `uploading`
- `failed`
- `done`

## Ordem de Implementação

1. **Delete de posts** — pré-requisito (hook + UI no PostCard + tombstone em threads)
2. **Server**: rota de upload (`POST /api/upload` + `GET /uploads/:key`) + tabela uploads + auth
3. **Server**: validação — `validatePostContent` aceitar/validar `photo_uri` + `blurhash` + bloquear em privado + cota
4. **Client**: hook `useImageUpload` — compressão, resize, blurhash, upload, estados
5. **Client**: Composer — integrar botão de foto, preview, estados da máquina
6. **Client**: PostCard — renderizar `photo_uri` com blurhash fallback
7. **Server**: limpeza — script/cron de TTL para uploads órfãos
8. **Testes manuais** — upload, cota, offline, sync entre devices, delete+repost

## Critérios de Pronto

- delete de post funciona (com e sem replies)
- post publico com foto funciona ponta a ponta
- post privado com foto é rejeitado
- feed exibe imagem com blurhash fallback e cache em `/uploads/`
- botão de foto fica desabilitado fora da rede do evento
- erro de upload nao apaga texto digitado
- cota diaria é respeitada server-side
- uploads órfãos expiram
- sync principal continua independente do upload
