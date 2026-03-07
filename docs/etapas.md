# Acampatopia — Etapas e Estado do Projeto

Atualizado em: 2026-03-06

## Concluido

### Fundacao (Etapas 0-5)
- [x] Etapa 0: Boilerplate e estrutura de pastas
- [x] Etapa 1: Banco de dados e modelo de dados
- [x] Etapa 2: Autenticacao (passphrase 2 palavras)
- [x] Etapa 3: Layout shell e navegacao (5 tabs)
- [x] Etapa 4: Agenda (lista por dia, filtros, card proxima)
- [x] Etapa 5: Sync + PWA (offline-first, push/pull, bootstrap)

### Features Core (Etapas 6-9)
- [x] Etapa 6: Gente e Chat (busca, perfil, chat 1:1)
- [x] Etapa 7: Registros (feed, composer, thread, caderno pessoal, registros na atividade)
- [x] Etapa 8: Mapa (imagem estatica com labels de espaco)
- [x] Etapa 9: Rodas (grid, detalhe com tabs, criar/editar, membership, conversas)

### Alem das Etapas Originais
- [x] Topicos: tags, interesses, tela de topico, descricao colaborativa
- [x] V1 Fase 1 — Nucleo de uso diario
      Login com nome, avatar emoji, privacidade de perfil,
      fix edicao em Topicos, agenda proximas cross-day
- [x] CadernoFilterBar: filtros multi-eixo colapsaveis (scope/type/topic/space/text)
- [x] Mobile/Capacitor: setup Android, scripts de build
- [x] Performance PR1-PR4: N+1 fixes, React.memo, indices SQL, paginacao parcial
- [x] Scroll behavior: navbar hide, header collapse
- [x] Design system: formalizacao de tokens, audit, guia para agentes

### V1 Fase 2 — Colaboracao Estruturada (parcial)
- [x] Criar/editar atividade (NovaAtividade, EditarAtividade)
- [ ] Compartilhar refs em conversas 1:1 (Composer com botao Conectar no chat)
- [ ] Tipos de mensagem em conversas de roda

## Em Andamento / Pendente

### Performance (restante)
- [ ] Benchmark formal antes/depois
- [ ] Paginacao em useRodaRegistros e useTopicoPosts
- [ ] Lazy render em Caderno, Topico, blocos de RodaDetalhe
- [ ] Split admin/viewer em useRodaBase
→ Detalhes: docs/context/handoff-performance-responsividade.md

### Design System (harmonizacao)
- [ ] Fases restantes do design-system.md (min 10px, radius, spacing, componentes)
→ Detalhes: docs/context/planos/plano-design-harmonizacao.md

## Proximo

### V1 Fase 3 — Conteudo, Mapa e Exportacao
- [ ] Mapa/espacos reais (oficial vs comunitario)
- [ ] Secoes customizaveis → docs/context/planos/plano-custom-sections.md
- [ ] Upload de imagens via MinIO local
- [ ] Exportacao para impressao (atividade/topico)
- [ ] Testes E2E → docs/plano-testes-e2e.md
- [ ] i18n → docs/i18n-migration-plan.md

### V1 Fase 4 — Operacao de Evento
- [ ] Docker Compose (app + minio + backup worker)
- [ ] Backup automatico 10/10 min
- [ ] Procedimento de restore
- [ ] APK Android final + checklist de distribuicao
→ Detalhes: docs/context/planos/plano-v1-pontos.md

## Futuro (pos-V1)
- [ ] SDK Graph-on-SQL → docs/plano-sdk-graph-sql.md
- [ ] Notas wiki colaborativas
- [ ] Sync automatico por deteccao de Wi-Fi

## Referencia
- Etapas originais (0-14): docs/context/.old/etapas-original.md
- Plano V1 detalhado: docs/context/planos/plano-v1-pontos.md
