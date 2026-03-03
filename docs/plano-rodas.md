# Plano Rodas (canônico)

Objetivo: consolidar decisões de produto e modelo para implementação gradual de Rodas, com utilidade real desde o começo e espaço para evolução "fractópica".

## Decisões fechadas

- MVP de Rodas inclui `Registros` (auto-linkado) além de `Conversas`, `Atividades`, `Links` e `Info`.
- `Notas` permanece em aberto para decisão posterior (após estimativa de esforço).
- `sections` é array ordenado no `node` e define a ordem das tabs dinâmicas.
- `Info` é tab fixa da UI e não precisa ser armazenada dentro de `sections`.
- Relação canônica para vincular posts a atividades/pessoas/rodas/tags/espaços: `references`.
- Nome da tab global `/caderno` permanece **Caderno**.
- Não diferenciar `seguindo` vs `membro` na UX. Conceito principal: `Participando`.
- Thread contextual é obrigatório para posts da tab `Conversas` de uma roda.
- Posts da tab `Registros` da roda continuam abrindo thread global do mural.

## Modelo canônico da roda (`node.content`)

```json
{
  "emoji": "🌱",
  "title": "Agroecologia",
  "description": "Cultivo, solo, sementes e técnicas.",
  "pinned": false,
  "sections": ["conversas", "registros", "atividades", "links"],
  "discovery": "listed",
  "join_policy": "open",
  "membership_default": "manual",
  "write_policy": "members",
  "invite_code": null,
  "custom_tabs": []
}
```

### Campos

- `discovery`: `listed | unlisted`
- `join_policy`: `open | invite`
- `membership_default`: `manual | all_participants`
- `write_policy`: `members | admins`
- `invite_code`: string aleatória usada em link/QR quando `join_policy=invite`
- `custom_tabs`: abas avançadas configuráveis (ver seção de tabs customizadas)

### Regras de consistência

- `membership_default=all_participants` só permitido com `join_policy=open`.
- `join_policy=invite` exige `discovery=unlisted` (combinação `listed+invite` é inválida).
- Roda `unlisted` não aparece em lista/busca para não participantes.
- Participantes/admins veem normalmente suas rodas (inclusive unlisted).

## Participação e permissões

### Participação

- Relação principal: `member_of`.
- `admin_of` continua para moderação.
- `following` fica legado/compatibilidade, sem papel no UX de Rodas.

### Membro efetivo (server-side)

`isEffectiveMember(person, node)`:

1. Se `admin_of` → é membro.
2. Se `membership_default=all_participants` → é membro.
3. Senão precisa de `member_of`.

`all_participants` é universal e dinâmico: vale para pessoas atuais e futuras, sem necessidade de materializar edges `member_of` em massa.

### Escrita

- `write_policy=members` → membro efetivo pode escrever.
- `write_policy=admins` → apenas `admin_of` escreve.

Esse padrão cobre o caso da roda da organização: todo mundo participa, só admin publica.

## Convite por link/QR e rodas não listadas

### Conceito

- `join_policy=invite` controla entrada por link/QR.
- `discovery=unlisted` controla descoberta/listagem.
- Não é "privado total". É "não listado + convite direto".

### Comportamento alvo

- Não participante: não vê em lista nem busca.
- Com link/QR válido: abre a roda e entra (ou confirma entrada, se decidirmos esse passo extra).
- Participante/admin: roda aparece normalmente na lista pessoal.

### Link estável (MVP)

- Um `invite_code` estável por roda.
- QR representa o mesmo link.
- Rotação de código fica para fase posterior.

## Rodas automáticas para todos (`membership_default`)

### Uso

- Rodas institucionais/gerais que devem começar com todo mundo dentro.

### Regra de segurança

- Não expor `all_participants` para qualquer pessoa no create/edit normal.
- No MVP, alterar esse campo apenas por seed/script administrativo.

### Script de emergência (break-glass)

Criar script administrativo para mudar `membership_default` de uma roda sem editar DB manualmente.

Comandos propostos:

```bash
node scripts/roda-admin.js show --node <node_id>
node scripts/roda-admin.js set-membership-default --node <node_id> --value manual|all_participants --author <person_id> [--force]
```

Requisito: script deve gerar op server-side (não só UPDATE direto), para sincronizar em todos os devices.

## Tabs customizadas (gradual, "gostinho fractópico")

Além das tabs padrão, roda pode ter tabs avançadas configuráveis.

Cada tab customizada define:

- `title`
- `view`: `list | grid | feed`
- `allowed_content_kinds`: tipos de conteúdo permitidos
- `allowed_semantic_types`: tipos semânticos da tab (ex.: `book`, `book_recommendation`)

### Tipos de conteúdo (roadmap)

- `text` (texto curto)
- `page` (texto longo, abre tela inteira)
- `image`
- `record` (ficha estruturada com campos)

No input universal, usuário só vê opções permitidas naquela tab.

## Navegação de thread

- Conversas da roda: usar rota contextual (`/rodas/:rodaId/thread/:postId`).
- Registros auto-linkados da roda: continuar em `/thread/:postId`.

## Plano incremental

### Fase 1 — Contrato e docs

- Consolidar este contrato nos docs canônicos.
- Remover referências ativas a `approval` no plano de implementação de Rodas.

### Fase 2 — Seed mínimo de Rodas

- Inserir `node`, `member_of`, `admin_of`, `connected_to`, `posted_in`, `link + child_of`.
- Garantir cenários: open/listed, invite/unlisted, all_participants.

### Fase 3 — Rodas read-first

- Grid com busca e agrupamentos:
- Fixadas
- Participando
- Explorar
- Detalhe com tabs dinâmicas + `Info` fixa.

### Fase 4 — Rodas funcionais

- Participar/sair (`member_of`) com regras de join policy.
- Conversas com `posted_in`.
- Links (`child_of`) e atividades (`connected_to`).
- Registros auto-linkados via `references`.

### Fase 5 — Permissões server-side

- Implementar `isEffectiveMember`.
- Aplicar `write_policy` em criação/edição de conteúdo da roda.
- Bloquear no servidor `join_policy=invite` com `discovery=listed`.
- Restringir campos sensíveis (`membership_default`, `invite_code`) para admin/script.

### Fase 6 — Convite por link/QR

- Resolver rota de convite por `invite_code`.
- Gerar e exibir link/QR para admins.
- Tratar entrada e participação para `join_policy=invite`.

### Fase 7 — Tabs customizadas v0

- Habilitar criação de 1+ custom tabs com `view` e tipos permitidos.
- Entregar primeiro com `text` + `page`.
- Expandir para `image` e `record` nas fases seguintes.

## Pendências abertas

- `Notas` entra no MVP ou passa para fase posterior.
- Registros da roda devem incluir só posts via atividade conectada ou também posts que referenciam diretamente a roda.
- Fluxo de convite: entrada direta ou confirmação explícita.
