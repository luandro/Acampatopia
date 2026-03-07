# Pontos para Fechar V1 — Acampatopia

## Resumo
Este documento fecha os pontos da V1 com decisões já tomadas e sem ambiguidades para implementação.
As frentes estão separadas para execução incremental: identidade/privacidade, atividades, conversas, agenda/caderno, mapa/espaços, mídia local, exportação e operação de evento.

## Decisões Fechadas
1. Storage de imagem em S3-compatible local com MinIO.
2. Acesso de imagens público na LAN do evento.
3. Backup automático a cada 10 minutos para segundo servidor LAN.
4. Foto desativada em posts privados (caderno pessoal).
5. Criação de atividade permitida para qualquer pessoa logada.
6. Espaços: oficial criado por admin; comunitário criado por qualquer pessoa.

## Sequência Recomendada de Entrega
1. Fase 1 (diário): auth/perfil/privacidade + fix de tópicos + agenda de próximas.
2. Fase 2 (colaboração): criação/edição de atividades + compartilhamento em conversas + tipos em conversa de roda.
3. Fase 3 (conteúdo): mapa/espaços reais + mídia local + exportação printável.
4. Fase 4 (operação): docker, backup/restore e APK.

## Mudanças de API, Interfaces e Tipos

### API
1. `POST /api/auth/login` passa a receber `{ name, word1, word2 }`.
2. `PUT /api/auth/profile` mantém endpoint e valida consistência com credencial de nome.
3. Novo `POST /api/upload` (multipart), retorno `{ uri, key, mime, size }`.
4. Health operacional ampliado com sinal de MinIO e backup.

### Tipos no modelo de dados
1. `person.content` ganha:
   - `privacy_show_activities: boolean`
   - `privacy_show_records: boolean`
   - `avatar_emoji: string`
2. `space.content` ganha:
   - `kind: "official" | "community"`
   - `official_space_id?: string`
3. Nova relação de grafo:
   - `presents` (`person -> activity`)
4. `message` passa a suportar compartilhamento via edges `references`.

### Migrações previstas
1. Tabela `passphrases` ganha:
   - `login_name_raw TEXT`
   - `login_name_norm TEXT`
2. Seed/migração de contas existentes:
   - preencher `login_name_*` a partir do `person.content.name` atual.
3. Validações server-side para bloquear divergência de nome no login.

## Fase 1 — Núcleo de uso diário
1. Auth com nome + 2 palavras no onboarding.
2. Remover labels "flora/fauna" na UI.
3. Regra de consistência:
   - primeiro login fixa `login_name_norm`;
   - logins seguintes exigem match de nome normalizado.
4. Perfil com privacidade:
   - Mostrar atividades?
   - Mostrar registros?
5. Avatar por emoji no perfil.
6. Tópicos:
   - corrigir falta de edição dos próprios registros na tela de tópico.
7. Agenda:
   - manter "próximas atividades" independente do dia selecionado. precisa corrigir o bug da estimativa de tempo para outros dias 

## Fase 2 — Colaboração estruturada
1. UI de criar atividade (`/atividade/nova`) e editar (`/atividade/:id/editar`), mesmo sem botão no menu.
2. Relação de apresentador da atividade:
   - criador e apresentador são papéis distintos (criador não vira apresentador automaticamente);
   - criador/apresentador pode ajustar apresentadores.
3. Permissões de atividade no servidor:
   - criador/apresentador pode editar atividade;
   - terceiros são bloqueados.
4. Conversas 1:1:
   - botão conectar no composer para compartilhar atividade/pessoa/roda/tópico/espaço.
   - renderizar referências compartilhadas na conversa.
5. Conversas de roda:
   - habilitar escolha de tipo de mensagem (reuso do Composer completo).

## Fase 3 — Conteúdo, mapa e exportação
2. Espaços e pontos:
   - oficiais (admin); por enquanto podem vir do seed mesmo. podemos deixar um script pronto para adicionar espaço se precisar 
- pontos comiunitarioos sao pontos no mapa que podem ser linkados com uma atividade. nao sao a mesma logica dos espaços 
3. Vínculo de ponto com espaço oficial e atividade.
4. Upload de imagens via MinIO local.
5. sem imagem em conteúdo privado.
6. Exportação por atividade e tópico para impressão (print-first em HTML/CSS).

## Fase 4 — Operação de evento
1. Docker Compose com:
   - app (server/client),
   - minio,
   - worker de backup.
2. Backup 10/10 min de banco + imagens para segundo servidor LAN.
3. Procedimento de restore documentado e validado em ambiente limpo.
4. APK Android com Capacitor + checklist de distribuição local (QR/link).

## Casos de Teste e Cenários
1. Auth:
   - login válido com nome+2 palavras;
   - rejeição de nome divergente;
   - edição de nome mantendo acesso.
2. Perfil/privacidade:
   - ocultar atividades quando `privacy_show_activities=false`;
   - ocultar registros quando `privacy_show_records=false`.
3. Atividades:
   - usuário comum cria atividade;
   - criador/apresentador edita;
   - terceiro sem permissão recebe rejeição.
4. Conversas:
   - chat 1:1 envia item compartilhado;
   - conversa de roda publica com tipo selecionado.
5. Tópicos:
   - autor edita post na tela de tópico sem perder referência-base.
6. Agenda:
   - próximas aparecem mesmo quando dia selecionado não é hoje.
7. Mídia:
   - upload de post público funciona;
   - upload em post privado é bloqueado.
8. Mapa:
   - admin cria espaço oficial;
   - pessoa cria ponto comunitário com vínculo.
9. Export:
   - atividade/tópico imprimem com conteúdo completo.
10. Operação:
   - backup roda a cada 10 min;
   - restore recupera banco + mídia.

## Critérios de Aceite V1
1. Login e perfil funcionando com novo fluxo de identidade.
2. Privacidade de atividades/registros respeitada nas telas.
3. Atividade criada/alterada com permissões corretas.
4. Compartilhamento em chat e conversa de roda funcionando.
5. Agenda e filtros úteis para uso diário no evento.
6. Mapa com espaços/pontos reais operando.
7. Upload local de mídia funcionando para conteúdo público.
8. Exportação de atividade/tópico imprimível.
9. Deploy replicável em outro computador no dia.
10. Backup e restore testados com sucesso.

## Assumptions e Defaults
1. Tipos de mensagem em roda mantêm os 6 tipos já usados no app.
2. Imagem privada fica fora da V1 por decisão de privacidade operacional.
3. Exportação inicial será print de página (não PDF server-side).
4. Acesso de imagens limitado ao ambiente de rede local do evento.
