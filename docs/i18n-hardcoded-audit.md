# Auditoria Completa de Texto Hardcoded (i18n)

Data: 2026-03-05

## Objetivo
Mapear todos os locais com texto hardcoded que devem migrar para dict de i18n, sem alterar o comportamento atual em português.

## Regra de Preservacao do PT-BR
- O valor inicial do dicionario `pt-BR` deve ser **identico** aos textos atuais.
- Nenhuma mudanca de copy, pontuacao, acentuacao ou capitalizacao na migracao.
- A migracao deve trocar apenas a origem do texto (hardcoded -> dict), mantendo renderizacao atual.

## Escopo e Metodo
- Escopo auditado: `client/src`, `shared`, `server/src`, `client/index.html`, `client/vite.config.js`, `android/app/src/main/res/values/strings.xml`, `tests/e2e`.
- Inventario em [docs/i18n-hardcoded-inventory.csv](./i18n-hardcoded-inventory.csv).
- Total de ocorrencias auditadas: **567**
- Total de arquivos com ocorrencias: **57**
- Observacao: o inventario e propositalmente exaustivo e inclui algumas linhas tecnicas de contexto (enums/estados) para revisao; as exclusoes recomendadas estao no fim deste documento.

## Resumo por Arquivo (ordem de volume)
- client/src/pages/RodaDetalhe.jsx: 67
- client/src/pages/EditarRoda.jsx: 43
- client/src/pages/Mapa.jsx: 37
- client/src/pages/NovaRoda.jsx: 31
- client/src/pages/EditarAtividade.jsx: 28
- client/src/pages/DayPickerShowcase.jsx: 26
- client/src/pages/Profile.jsx: 26
- client/src/pages/NovaAtividade.jsx: 24
- client/src/components/rodas/SectionEditor.jsx: 22
- client/src/components/ui/BootstrapLoader.jsx: 19
- client/src/pages/Topico.jsx: 18
- client/src/pages/FilterShowcase.jsx: 16
- client/src/components/ui/SyncIndicator.jsx: 14
- client/src/components/registros/CadernoFilterBar.jsx: 12
- client/src/hooks/useSync.js: 12
- client/src/pages/Pessoa.jsx: 12
- client/src/components/registros/Composer.jsx: 11
- server/src/routes/auth.js: 11
- client/src/pages/Onboard.jsx: 10
- client/src/pages/Thread.jsx: 8
- client/src/components/registros/PostCard.jsx: 7
- client/src/pages/Rodas.jsx: 7
- client/src/components/layout/Nav.jsx: 6
- client/src/db/init.js: 6
- client/src/pages/Atividade.jsx: 6
- client/src/pages/Chat.jsx: 6
- client/src/pages/Gente.jsx: 6
- server/src/routes/sync.js: 6
- shared/types.js: 6
- client/src/components/agenda/InterestToggle.jsx: 5
- client/src/config/api.js: 5
- client/src/hooks/useReferencePicker.js: 5
- client/src/pages/Registros.jsx: 5
- android/app/src/main/res/values/strings.xml: 4
- client/src/components/agenda/FilterRow.jsx: 3
- client/src/hooks/useRegistros.js: 3
- client/src/pages/Caderno.jsx: 3
- client/index.html: 2
- client/src/components/agenda/ProximasBanner.jsx: 2
- client/src/components/registros/ReferenceChip.jsx: 2
- client/src/hooks/useAgenda.js: 2
- client/src/hooks/useAuth.jsx: 2
- client/src/hooks/useDb.jsx: 2
- client/src/hooks/usePessoa.js: 2
- client/src/hooks/useThread.js: 2
- client/vite.config.js: 2
- server/src/routes/items.js: 2
- tests/e2e/smoke.spec.js: 2
- client/src/components/agenda/ActivityCard.jsx: 1
- client/src/components/agenda/NowBanner.jsx: 1
- client/src/components/gente/ConversationRow.jsx: 1
- client/src/components/layout/BackButton.jsx: 1
- client/src/components/ui/Tag.jsx: 1
- client/src/contexts/SyncContext.jsx: 1
- client/src/hooks/useRodaBase.js: 1
- client/src/hooks/useRodas.js: 1
- client/src/pages/Agenda.jsx: 1

## Frontend Pages
### client/src/pages/RodaDetalhe.jsx (67)
- L90: ) ? 'admins' : 'all';
- L93: ) ? 'admins' : 'all';
- L96: ) ? 'admins' : 'all';
- L99: ) ? 'admins' : 'all';
- L256: <BackButton label="Rodas" />
- L258: <div className={s.emptyState}>Roda não encontrada.</div>
- L267: <BackButton label="Rodas" />
- L269: <div className={s.emptyState}>Essa roda é privada e não está disponível para você.</div>
- L279: if (result?.reason === 'invite-only') setActionError('Entrada por convite ainda não está disponível no app.');
- L280: else if (result?.reason === 'admin-cannot-leave') setActionError('Admins não podem sair por este fluxo.');
- L281: else if (result?.reason === 'all-participants') setActionError('Essa roda inclui automaticamente todas as pessoas.');
- L282: else setActionError('Não foi possível atualizar sua participação agora.');
- L290: if (result?.reason === 'admins-only') setActionError('Só admins podem escrever nesta seção.');
- L291: else setActionError('Não foi possível publicar agora.');
- L304: setActionError('Não foi possível adicionar o link agora.');
- L316: setActionError('Escolha uma atividade sugerida para conectar.');
- L321: if (result?.reason === 'forbidden') setActionError('Só admins podem conectar atividades nesta seção.');
- L322: else setActionError('Não foi possível conectar essa atividade agora.');
- L334: if (result?.reason === 'forbidden') setActionError('Só admins podem desconectar atividades nesta seção.');
- L335: else setActionError('Não foi possível desconectar essa atividade agora.');
- L343: setActionError('Escolha uma roda sugerida para conectar.');
- L348: if (result?.reason === 'forbidden') setActionError('Só admins podem conectar rodas.');
- L349: else setActionError('Não foi possível conectar essa roda agora.');
- L366: if (result?.reason === 'forbidden') setActionError('Só admins podem desconectar rodas.');
- L367: else setActionError('Não foi possível desconectar essa roda agora.');
- L399: if (result?.reason === 'admins-only') setActionError('Só admins podem escrever nesta seção.');
- L400: else setActionError('Não foi possível publicar no caderno agora.');
- L406: setActionError('Não foi possível publicar no caderno agora.');
- L415: if (result?.reason === 'admins-only') setActionError('Só admins podem escrever nesta seção.');
- L416: else setActionError('Não foi possível salvar este registro agora.');
- L422: setActionError('Não foi possível salvar este registro agora.');
- L428: <BackButton label="Rodas" />
- L445: <span className={`${s.followLabel} ${s.followLabelOn}`}>Admin</span>
- L450: <span className={`${s.followLabel} ${s.followLabelOn}`}>Participando</span>
- L457: <Icon name={isMember ? 'check' : 'plus'} size={14} color={isMember ? 'var(--gold)' : 'var(--ink-light)'} />
- L459: {isMember ? 'Sair' : 'Entrar'}
- L485: <div className={s.emptyState}>Ainda não há conversas nesta roda.</div>
- L504: {activities.length === 0 && <div className={s.emptyState}>Nenhuma atividade conectada ainda.</div>}
- L548: <div className={s.activityConnectLabel}>Conectar atividade</div>
- L554: placeholder="Buscar atividade por nome, dia ou horário"
- L594: <div className={s.activityConnectHint}>Todas as atividades já estão conectadas.</div>
- L605: <span className={s.registroHintText}>Registros públicos conectados à roda ou às suas atividades relacionadas.</span>
- L631: placeholder="Registrar algo para esta roda..."
- L639: <div className={s.lockedHint}>Só admins podem escrever nesta seção.</div>
- L643: <div className={s.emptyState}>Nenhum registro conectado por enquanto.</div>
- L663: {links.length === 0 && <div className={s.emptyState}>Nenhum link nessa roda ainda.</div>}
- L680: <span className={s.addLabel}>Adicionar link</span>
- L688: placeholder="URL"
- L694: placeholder="Título"
- L700: placeholder="Descrição (opcional)"
- L706: <button className={s.linkCancel} onClick={() => setShowLinkForm(false)}>Cancelar</button>
- L707: <button className={s.linkSubmit} onClick={handleAddLink}>Salvar</button>
- L733: <span className={s.infoAdminTitle}>Editar roda</span>
- L734: <span className={s.infoAdminHint}>Ajuste nome, seções e política de escrita</span>
- L743: <div className={s.infoLabel}>Tópicos</div>
- L761: <div className={s.infoLabel}>Rodas relacionadas</div>
- L766: aria-label={isRelatedEditMode ? 'Sair da edição de conexões' : 'Editar conexões de rodas'}
- L774: {relatedNodes.length === 0 && <span className={s.infoEmpty}>Nenhuma conexão entre rodas ainda.</span>}
- L809: <div className={s.infoConnectLabel}>Conectar roda</div>
- L816: placeholder="Buscar roda por nome"
- L852: aria-label="Tipo de relação"
- L867: <div className={s.infoConnectHint}>Todas as rodas listadas já estão conectadas.</div>
- L878: {showNodeConnectForm ? 'Ocultar conexão de roda' : 'Conectar roda'}
- L886: <div className={s.infoReverseLabel}>Sugestões (conexão reversa)</div>
- L922: trailing={m.isAdmin ? <span className={s.memberBadge}>admin</span> : null}
- L934: <Composer mode="reply" onSubmit={handleForumSend} placeholder="Escrever na roda..." />
- L937: <div className={s.lockedHint}>Só admins podem escrever nesta seção.</div>

### client/src/pages/EditarRoda.jsx (43)
- L48: const globalPolicy = node?.writePolicy === 'admins' ? 'admins' : 'all';
- L129: setWritePolicy(node.writePolicy === 'admins' ? 'admins' : 'all');
- L165: desc: 'Seção personalizada (em breve).',
- L210: setSectionWritePolicy((prev) => ({ ...prev, [id]: policy === 'admins' ? 'admins' : 'all' }));
- L230: setError('Digite um nome para a roda.');
- L236: setError('Selecione pelo menos uma seção.');
- L248: writePolicy === 'admins' \|\| sectionWritePolicy[id] === 'admins' ? 'admins' : 'all',
- L263: if (result?.reason === 'not-admin') setError('Só admins podem editar esta roda.');
- L264: else setError('Não foi possível salvar as alterações agora.');
- L274: if (result?.reason === 'forbidden') setError('Só admins podem editar tópicos desta roda.');
- L275: else setError('Não foi possível adicionar esse tópico agora.');
- L286: if (result?.reason === 'forbidden') setError('Só admins podem editar tópicos desta roda.');
- L287: else setError('Não foi possível remover esse tópico agora.');
- L296: <BackButton label="Rodas" />
- L298: <div className={s.error}>Roda não encontrada.</div>
- L307: <BackButton label="Rodas" />
- L309: <div className={s.error}>Essa roda é privada e não está disponível para você.</div>
- L320: <h1 className={s.title}>Editar roda</h1>
- L321: <div className={s.error}>Só admins podem editar a configuração desta roda.</div>
- L332: <h1 className={s.title}>Editar roda</h1>
- L333: <p className={s.sub}>Atualize nome, seções e política de escrita desta roda.</p>
- L336: <div className={s.label}>Ícone</div>
- L352: <div className={s.label}>Nome da roda</div>
- L355: placeholder="Ex.: Agroecologia"
- L362: <div className={s.label}>Descrição <span className={s.optional}>(opcional)</span></div>
- L366: placeholder="Sobre o que é essa roda?"
- L373: <div className={s.label}>Tópicos da roda</div>
- L374: <p className={s.hint}>Esses tópicos ajudam na descoberta e na organização por tema.</p>
- L378: {nodeTags.length === 0 && <span className={s.tagsEmpty}>Nenhum tópico ainda.</span>}
- L396: placeholder="Buscar ou criar tópico"
- L458: hint="Escolha o que essa roda vai ter. A primeira seção vira a aba padrão."
- L462: <div className={s.label}>Política de escrita</div>
- L470: <Icon name="edit" size={14} color={writePolicy === 'all' ? 'var(--leaf)' : 'var(--ink-muted)'} />
- L471: <span className={s.policyTitle}>Todas as pessoas</span>
- L473: <span className={s.policyDesc}>Quem participa da roda pode publicar.</span>
- L482: <Icon name="star" size={14} color={writePolicy === 'admins' ? 'var(--leaf)' : 'var(--ink-muted)'} />
- L483: <span className={s.policyTitle}>Só admins</span>
- L485: <span className={s.policyDesc}>Apenas admins podem publicar nesta roda.</span>
- L491: <div className={s.label}>Entrada e visibilidade</div>
- L494: <span>Descoberta:</span>
- L495: <strong>listada</strong>
- L498: <span>Política de entrada:</span>
- L499: <strong>aberta</strong>

### client/src/pages/Mapa.jsx (37)
- L10: origins: [{ label: 'Organização' }] },
- L12: origins: [{ emoji: '🌻', label: 'Dani' }, { emoji: '🌱', label: 'Agroecologia' }] },
- L14: origins: [{ emoji: '🎸', label: 'Carlos' }] },
- L16: origins: [{ emoji: '🦋', label: 'Ana' }] },
- L18: origins: [{ emoji: '🎨', label: 'Gabi' }, { emoji: '🌱', label: 'Agroecologia' }] },
- L20: origins: [{ emoji: '🎵', label: 'Música no acampamento' }] },
- L22: origins: [{ emoji: '🦋', label: 'Ana' }] },
- L24: origins: [{ emoji: '🌻', label: 'Dani' }] },
- L26: origins: [{ emoji: '📸', label: 'Melhores fotos' }, { emoji: '🔧', label: 'Felipe' }] },
- L30: { id: 'o1', emoji: '🏕️', label: 'Camping', top: '12%', left: '18%', desc: 'Área de barracas', colId: 'espaços', creator: 'Organização', activity: null, roda: null },
- L31: { id: 'o2', emoji: '🔥', label: 'Fogueira', top: '33%', left: '52%', desc: 'Roda noturna, violão', colId: 'espaços', creator: 'Organização', activity: 'Roda de violão', roda: null },
- L32: { id: 'o3', emoji: '🍳', label: 'Cozinha', top: '52%', left: '22%', desc: 'Refeições coletivas', colId: 'espaços', creator: 'Organização', activity: 'Café coletivo', roda: null },
- L33: { id: 'o4', emoji: '🔧', label: 'Galpão', top: '28%', left: '10%', desc: 'Oficinas e workshops', colId: 'espaços', creator: 'Organização', activity: 'Hack session: sensores', roda: null },
- L34: { id: 'o5', emoji: '💧', label: 'Cachoeira', top: '68%', left: '68%', desc: 'Trilha de 15min', colId: 'espaços', creator: 'Organização', activity: null, roda: null },
- L35: { id: 'o6', emoji: '🧘', label: 'Gramado', top: '15%', left: '62%', desc: 'Yoga, alongamento, descanso', colId: 'espaços', creator: 'Organização', activity: 'Yoga ao nascer do sol', roda: null },
- L36: { id: 'o7', emoji: '🚩', label: 'Entrada', top: '85%', left: '38%', desc: 'Recepção e check-in', colId: 'espaços', creator: 'Organização', activity: null, roda: null },
- L37: { id: 'o8', emoji: '🌱', label: 'Horta', top: '48%', left: '72%', desc: 'Canteiros e composteira', colId: 'espaços', creator: 'Organização', activity: null, roda: 'Agroecologia' },
- L38: { id: 'u1', emoji: '🔌', label: 'Tomada externa', top: '40%', left: '15%', desc: 'Funciona! 3 entradas.', colId: 'tomada', creator: 'Carlos', activity: null, roda: null },
- L39: { id: 'u2', emoji: '📶', label: 'Melhor sinal', top: '22%', left: '45%', desc: 'Aqui pega 4G às vezes', colId: 'vistas', creator: 'Ana', activity: null, roda: null },
- L40: { id: 'u3', emoji: '🍄', label: 'Cogumelos!', top: '60%', left: '55%', desc: 'Encontrei uns cogumelos bonitos na trilha', colId: 'achados', creator: 'Dani', activity: null, roda: 'Agroecologia' },
- L41: { id: 'u4', emoji: '🌺', label: 'Orquídea roxa', top: '72%', left: '42%', desc: 'Linda orquídea no tronco caído', colId: 'achados', creator: 'Gabi', activity: null, roda: null },
- L42: { id: 'u5', emoji: '🔌', label: 'Tomada galpão', top: '30%', left: '14%', desc: 'Dentro, atrás da porta', colId: 'tomada', creator: 'Felipe', activity: null, roda: null },
- L78: <TopBar title="Mapa" compact />
- L98: <span className={s.bannerText}>Mapa ainda não está implementado — em breve!</span>
- L130: <span className={s.worldSub}>Mesma lógica de pontos e coleções</span>
- L144: <span className={s.sheetTitle}>Coleções</span>
- L150: >Limpar</span>
- L154: <span className={s.sheetNewLabel}>Nova</span>
- L185: <span className={s.sheetHandleLabel}>{sheetPhase === 2 ? 'Recolher' : 'Ver todas'}</span>
- L200: {sel.colId === 'espaços' && <span className={s.pointDetailOfficial}>oficial</span>}
- L240: <span className={s.addPointTitle}>Novo ponto</span>
- L250: <div className={s.addPointInput}>Nome do ponto</div>
- L251: <div className={s.addPointTextarea}>Descrição (opcional)</div>
- L255: <span>Vincular atividade</span>
- L259: <span>Coleção</span>
- L262: <button className={s.addPointSave}>Salvar ponto</button>
- L327: {col.pinned && <span className={s.colPinned}>fixo</span>}

### client/src/pages/NovaRoda.jsx (31)
- L54: desc: 'Seção personalizada (em breve).',
- L107: setSectionWritePolicy((prev) => ({ ...prev, [id]: policy === 'admins' ? 'admins' : 'all' }));
- L132: setError('Digite um nome para a roda.');
- L143: writePolicy === 'admins' \|\| sectionWritePolicy[id] === 'admins' ? 'admins' : 'all',
- L147: setError('Selecione pelo menos uma seção.');
- L162: setError('Não foi possível criar a roda agora.');
- L170: <BackButton label="Rodas" />
- L173: <h1 className={s.title}>Nova roda</h1>
- L174: <p className={s.sub}>Crie um espaço para organizar conversas, links e conteúdo sobre um tema.</p>
- L177: <div className={s.label}>Ícone</div>
- L192: <div className={s.label}>Nome da roda</div>
- L195: placeholder="Ex.: Agroecologia"
- L202: <div className={s.label}>Descrição <span className={s.optional}>(opcional)</span></div>
- L206: placeholder="Sobre o que é essa roda?"
- L213: <div className={s.label}>Tópicos da roda</div>
- L214: <p className={s.hint}>Escolha tópicos para facilitar descoberta e organização.</p>
- L218: {selectedTags.length === 0 && <span className={s.tagsEmpty}>Nenhum tópico selecionado.</span>}
- L236: placeholder="Buscar ou criar tópico"
- L294: hint="Escolha o que essa roda vai ter. A primeira seção vira a aba padrão. Links e seção customizada ficam disponíveis em breve."
- L298: <div className={s.label}>Política de escrita</div>
- L306: <Icon name="edit" size={14} color={writePolicy === 'all' ? 'var(--leaf)' : 'var(--ink-muted)'} />
- L307: <span className={s.policyTitle}>Todas as pessoas</span>
- L309: <span className={s.policyDesc}>Quem participa da roda pode publicar.</span>
- L318: <Icon name="star" size={14} color={writePolicy === 'admins' ? 'var(--leaf)' : 'var(--ink-muted)'} />
- L319: <span className={s.policyTitle}>Só admins</span>
- L321: <span className={s.policyDesc}>Apenas admins podem publicar nesta roda.</span>
- L327: <div className={s.label}>Entrada e visibilidade</div>
- L330: <span>Descoberta:</span>
- L331: <strong>listada</strong>
- L334: <span>Política de entrada:</span>
- L335: <strong>aberta</strong>

### client/src/pages/EditarAtividade.jsx (28)
- L116: setError('Digite um título para a atividade.');
- L120: setError('Selecione um dia.');
- L124: setError('Informe o horário de início.');
- L138: if (result?.reason === 'forbidden') setError('Você não tem permissão para editar esta atividade.');
- L139: else if (result?.reason === 'not-found') setError('Atividade não encontrada.');
- L140: else setError('Não foi possível salvar as alterações.');
- L151: <BackButton label="Agenda" />
- L153: <div className={s.error}>Atividade não encontrada.</div>
- L163: <BackButton label="Atividade" />
- L165: <h1 className={s.title}>Editar atividade</h1>
- L166: <div className={s.error}>Só o criador ou facilitadores podem editar esta atividade.</div>
- L174: <BackButton label="Atividade" />
- L177: <h1 className={s.title}>Editar atividade</h1>
- L178: <p className={s.sub}>Atualize os detalhes e gerencie a facilitação.</p>
- L181: <div className={s.label}>Título</div>
- L184: placeholder="Ex.: Roda de conversa sobre agroecologia"
- L191: <div className={s.label}>Descrição <span className={s.optional}>(opcional)</span></div>
- L195: placeholder="O que vai acontecer nessa atividade?"
- L202: <div className={s.label}>Dia</div>
- L222: <div className={s.label}>Horário</div>
- L242: <div className={s.label}>Local <span className={s.optional}>(opcional)</span></div>
- L248: <option value="">Nenhum</option>
- L258: <div className={s.label}>Facilitação <span className={s.optional}>(opcional)</span></div>
- L302: placeholder="Buscar pessoa"
- L315: <div className={s.label}>Tópicos <span className={s.optional}>(opcional)</span></div>
- L316: <p className={s.hint}>Conecte a atividade a temas para facilitar a descoberta.</p>
- L320: {activityTags.length === 0 && <span className={s.tagsEmpty}>Nenhum tópico ainda.</span>}
- L338: placeholder="Buscar ou criar tópico"

### client/src/pages/DayPickerShowcase.jsx (26)
- L19: color: active \|\| today ? 'var(--soil-mid)' : 'var(--ink-light)',
- L43: background: active ? 'var(--leaf-bg)' : 'transparent',
- L45: boxShadow: active ? '0 1px 3px rgba(74,124,89,0.1)' : 'none',
- L52: color: active ? 'var(--leaf)' : today ? 'var(--soil)' : 'var(--ink-muted)',
- L84: background: active ? 'var(--clay-light)' : 'transparent',
- L86: boxShadow: active ? '0 1px 3px rgba(198,125,74,0.1)' : 'none',
- L93: color: active ? 'var(--clay)' : today ? 'var(--soil)' : 'var(--ink-muted)',
- L125: background: active ? 'var(--gold-bg)' : 'transparent',
- L127: boxShadow: active ? '0 1px 3px rgba(200,155,42,0.1)' : 'none',
- L134: color: active ? 'var(--gold)' : today ? 'var(--soil)' : 'var(--ink-muted)',
- L165: flex: 1, padding: '6px 0', border: active ? '1.5px solid var(--leaf-soft)' : '1.5px solid transparent',
- L166: background: active ? 'var(--white)' : 'transparent',
- L174: color: active ? 'var(--leaf)' : today ? 'var(--soil)' : 'var(--ink-muted)',
- L205: flex: 1, padding: '6px 0', border: active ? '1.5px solid var(--leaf-soft)' : '1.5px solid transparent',
- L206: background: active ? 'var(--leaf-bg)' : 'transparent',
- L214: color: active ? 'var(--leaf)' : today ? 'var(--soil)' : 'var(--ink-muted)',
- L245: flex: 1, padding: '6px 0', border: active ? '1.5px solid var(--clay)' : '1.5px solid transparent',
- L246: background: active ? 'var(--clay-light)' : 'transparent',
- L254: color: active ? 'var(--clay)' : today ? 'var(--soil)' : 'var(--ink-muted)',
- L285: }}>Seletor de dias</h1>
- L288: <span style={lbl}>1 — Verde pastel (leaf-bg)</span>
- L292: <span style={lbl}>2 — Terracota pastel (clay-light)</span>
- L296: <span style={lbl}>3 — Dourado pastel (gold-bg)</span>
- L300: <span style={lbl}>4 — Branco + borda leaf</span>
- L304: <span style={lbl}>5 — Verde pastel + borda leaf</span>
- L308: <span style={lbl}>6 — Terracota pastel + borda clay</span>

### client/src/pages/Profile.jsx (26)
- L22: { mode: MOTION_MODES.NORMAL, label: 'Normal' },
- L23: { mode: MOTION_MODES.MORE, label: 'Mais' },
- L24: { mode: MOTION_MODES.OFF, label: 'Sem' },
- L135: {edit && <BackButton label="Gente" />}
- L137: <h1 className={s.title}>{edit ? 'Editar perfil' : 'Seu perfil'}</h1>
- L138: {!edit && <p className={s.subtitle}>Preencha o que quiser.</p>}
- L149: <span className={s.emojiChangeLabel}>trocar avatar</span>
- L168: <Input label="Nome *" value={name} onChange={e => setName(e.target.value)} placeholder="Seu nome" />
- L169: <Input label="Bio curta" value={bio} onChange={e => setBio(e.target.value)} placeholder="Ex: planto código e colho feijão" />
- L170: <Input label="Email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Opcional" type="email" />
- L171: <Input label="Telefone / Signal / WhatsApp" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Opcional" type="tel" />
- L175: <span className={s.sectionLabel}>Outros links</span>
- L181: <button type="button" className={s.linkRemove} onClick={() => setLinks(links.filter((_, idx) => idx !== i))} aria-label="Remover link">✕</button>
- L190: placeholder="Adicionar link (site, portfólio, etc.)"
- L201: <span className={s.sectionLabel}>Interesses</span>
- L204: {myTags.length === 0 && <span className={ts.tagsEmpty}>Nenhum interesse ainda.</span>}
- L230: placeholder="Buscar ou criar interesse"
- L265: <span className={s.sectionLabel}>Privacidade</span>
- L274: <span className={s.privacyLabel}>Mostrar atividades e rodas</span>
- L275: <span className={s.privacyHint}>Outros veem em quais atividades e rodas você participa</span>
- L286: <span className={s.privacyLabel}>Mostrar registros</span>
- L287: <span className={s.privacyHint}>Em breve</span>
- L294: <span className={s.sectionLabel}>Movimento</span>
- L295: <div className={s.motionOptions} role="radiogroup" aria-label="Preferência de animação">
- L309: <span className={s.motionHint}>Preferência salva neste aparelho.</span>
- L314: {saving ? 'Salvando...' : edit ? 'Salvar' : 'Continuar'}

### client/src/pages/NovaAtividade.jsx (24)
- L109: setError('Digite um título para a atividade.');
- L113: setError('Selecione um dia.');
- L117: setError('Informe o horário de início.');
- L133: setError('Não foi possível criar a atividade.');
- L141: <BackButton label="Agenda" />
- L144: <h1 className={s.title}>Nova atividade</h1>
- L145: <p className={s.sub}>Proponha uma atividade para a programação do encontro.</p>
- L148: <div className={s.label}>Título</div>
- L151: placeholder="Ex.: Roda de conversa sobre agroecologia"
- L158: <div className={s.label}>Descrição <span className={s.optional}>(opcional)</span></div>
- L162: placeholder="O que vai acontecer nessa atividade?"
- L169: <div className={s.label}>Dia</div>
- L189: <div className={s.label}>Horário</div>
- L196: placeholder="Início"
- L204: placeholder="Fim"
- L211: <div className={s.label}>Local <span className={s.optional}>(opcional)</span></div>
- L217: <option value="">Nenhum</option>
- L227: <div className={s.label}>Facilitação <span className={s.optional}>(opcional)</span></div>
- L228: <p className={s.hint}>Quem vai facilitar ou apresentar essa atividade?</p>
- L270: placeholder="Buscar pessoa"
- L283: <div className={s.label}>Tópicos <span className={s.optional}>(opcional)</span></div>
- L284: <p className={s.hint}>Conecte a atividade a temas para facilitar a descoberta.</p>
- L288: {selectedTags.length === 0 && <span className={s.tagsEmpty}>Nenhum tópico selecionado.</span>}
- L306: placeholder="Buscar ou criar tópico"

### client/src/pages/Topico.jsx (18)
- L32: <BackButton label="Voltar" />
- L33: <div className={s.empty}><p>Tópico não encontrado</p></div>
- L56: <BackButton label="Voltar" />
- L65: <span className={s.badge}>tópico</span>
- L79: <span>Editar</span>
- L89: placeholder="Descreva este tópico..."
- L96: <button className={s.cancelBtn} onClick={() => setEditing(false)}>Cancelar</button>
- L97: <button className={s.saveBtn} onClick={saveDesc}>Salvar</button>
- L108: name={isInterested ? 'check' : 'plus'}
- L110: color={isInterested ? 'var(--leaf)' : 'var(--ink-muted)'}
- L112: <span>Tenho interesse</span>
- L128: title="Rodas"
- L152: title="Atividades"
- L187: title="Pessoas"
- L228: title="Registros"
- L235: placeholder="Registrar algo sobre este tópico..."
- L260: <p className={s.emptyPosts}>Nenhum registro conectado a este tópico ainda.</p>
- L265: <p className={s.emptySection}>Nenhuma conexão ainda.</p>

### client/src/pages/FilterShowcase.jsx (16)
- L124: placeholder="Atividade, pessoa, roda, #topico..."
- L151: <span>Buscar por "<strong>{searchText}</strong>"</span>
- L171: <Icon name={item.type === 'activity' ? 'chevron' : 'plus'} size={13} color={item.type === 'activity' ? 'var(--ink-light)' : 'var(--leaf)'} />
- L189: <Icon name="search" size={13} color={searchText ? 'var(--leaf)' : 'var(--ink-muted)'} />
- L202: <Icon name="search" size={13} color={searchText ? 'var(--leaf)' : 'var(--ink-light)'} />
- L248: color: highlight ? 'var(--soil)' : 'var(--ink-soft)',
- L291: color: isActive ? 'var(--clay)' : isToday ? 'var(--soil)' : 'var(--ink-muted)',
- L295: background: isActive ? 'var(--clay)' : 'var(--leaf-soft)',
- L336: }}>filtrar</span>
- L346: <Icon name="search" size={14} color={searchText ? 'var(--leaf)' : 'var(--ink-muted)'} />
- L371: borderRight: i < 3 ? '1px solid var(--sand-mid)' : 'none',
- L469: }}>x</span>
- L491: lineHeight, margin: 0, fontStyle: italic ? 'italic' : 'normal',
- L542: <span style={{ marginLeft: 2, fontSize: size * 0.75, opacity: 0.5, fontStyle: 'normal', cursor: 'pointer', color: 'var(--leaf)' }}>x</span>
- L704: }}>Frase + Barra</h1>
- L707: <span style={lbl}>Dias + Filtros unificados</span>

### client/src/pages/Pessoa.jsx (12)
- L20: <BackButton label="Gente" />
- L22: <p>Pessoa não encontrada</p>
- L34: if (contacts.email) contactItems.push({ icon: '✉️', label: 'Email', value: contacts.email, href: `mailto:${contacts.email}` });
- L35: if (contacts.phone) contactItems.push({ icon: '📱', label: 'Telefone', value: contacts.phone, href: `tel:${contacts.phone}` });
- L44: <BackButton label="Gente" />
- L80: <div className={s.label}>Contatos</div>
- L101: <p className={s.privacyHintText}>Só você está vendo estas seções por causa das suas configurações de privacidade.</p>
- L108: <div className={s.label}>Participa de</div>
- L124: <div className={s.label}>Tem interesse em</div>
- L139: <div className={s.label}>Seus registros</div>
- L140: <p className={s.recordsHint}>Só você pode ver estes registros.</p>
- L142: <div className={s.recordsEmpty}>Você ainda não escreveu registros.</div>

### client/src/pages/Onboard.jsx (10)
- L58: setError(err instanceof Error ? err : new Error('Erro ao entrar'));
- L104: <p className={s.eyebrow}>acampamento</p>
- L106: <span className="color-leaf">Lab</span>
- L107: <span className="color-clay">Lab</span>
- L112: <p className={s.instructions}>Digite seu nome e as 2 palavras que você recebeu</p>
- L116: <span className={s.fieldLabel}>seu nome</span>
- L122: placeholder="seu nome"
- L162: placeholder="http://192.168.0.10:3000"
- L185: {loading ? 'Entrando...' : 'Entrar'}
- L190: <p className={s.tagline}>tecnologia · agroecologia · comunidade</p>

### client/src/pages/Thread.jsx (8)
- L30: <BackButton label="Voltar" />
- L32: <p>Post não encontrado</p>
- L41: if (result?.reason === 'admins-only') setReplyError('Só admins podem comentar nesta thread.');
- L42: else if (result?.reason === 'restricted-node') setReplyError('Você precisa entrar na roda para comentar.');
- L43: else if (result?.reason === 'private-post') setReplyError('Este post é privado e não permite comentários para você.');
- L44: else setReplyError('Não foi possível enviar seu comentário agora.');
- L52: <BackButton label="Voltar" />
- L101: <Composer mode="reply" onSubmit={handleReply} placeholder="Comentar..." />

### client/src/pages/Rodas.jsx (7)
- L44: <TopBar title="Rodas" sub="Conexões do acampamento" />
- L52: placeholder="Buscar roda..."
- L60: <div className={s.sectionLabel}>Participando</div>
- L78: <span className={s.officialBadge}>GERAL</span>
- L113: <div className={s.sectionLabel}>Explorar</div>
- L136: <span className={s.newLabel}>Nova roda</span>
- L140: <div className={s.emptyExplore}>Nenhuma roda nova encontrada.</div>

### client/src/pages/Atividade.jsx (6)
- L60: <BackButton label="Agenda" />
- L61: <div className={s.empty}>Atividade não encontrada.</div>
- L80: <BackButton label="Agenda" />
- L169: <div className={s.label}>Rodas relacionadas</div>
- L180: <div className={s.label}>Registros desta atividade</div>
- L200: placeholder="Registrar algo sobre esta atividade..."

### client/src/pages/Chat.jsx (6)
- L73: <button type="button" className={s.backBtn} onClick={() => window.history.length > 1 ? navigate(-1) : navigate('/gente')} aria-label="Voltar">
- L76: <span className={s.headerName}>Pessoa não encontrada</span>
- L85: <button type="button" className={s.backBtn} onClick={() => window.history.length > 1 ? navigate(-1) : navigate('/gente')} aria-label="Voltar">
- L95: <p>Nenhuma mensagem ainda</p>
- L125: aria-label="Emojis"
- L136: placeholder="Mensagem..."

### client/src/pages/Gente.jsx (6)
- L47: <TopBar title="Gente" sub={`${totalCount} participantes`} />
- L96: <div className={s.suggestionsLabel}>Filtrar por interesse</div>
- L120: <span className={s.myProfileSub}>Meu perfil</span>
- L122: <span className={s.myProfilePill}>Ver →</span>
- L127: <p>Nenhuma pessoa encontrada</p>
- L141: <p>Nenhuma conversa ainda</p>

### client/src/pages/Registros.jsx (5)
- L82: <TopBar title="Caderno" sub="Diário coletivo do acampamento" compact />
- L89: <span className={s.bannerTitle}>Caderno pessoal</span>
- L90: <span className={s.bannerSub}>Só você vê</span>
- L92: <span className={s.bannerPill}>Abrir →</span>
- L97: <Composer mode="root" placeholder="Registrar algo no caderno coletivo..." onSubmit={handlePost} />

### client/src/pages/Caderno.jsx (3)
- L20: <BackButton label="Caderno" />
- L21: <TopBar title="Caderno" sub="Só você vê" compact />
- L27: placeholder="Anotar algo rápido..."

### client/src/pages/Agenda.jsx (1)
- L57: <TopBar title="Agenda" sub={dayLabel?.full} compact />

## Frontend Components
### client/src/components/rodas/SectionEditor.jsx (22)
- L8: label: 'Conversas',
- L9: desc: 'Canal aberto para discussão. Posts aparecem em thread.',
- L13: label: 'Caderno',
- L14: desc: 'Registros públicos conectados à roda ou às atividades relacionadas.',
- L18: label: 'Links',
- L19: desc: 'Lista curada de referências e recursos externos.',
- L23: label: 'Atividades',
- L24: desc: 'Conexões com atividades da agenda e contexto da roda.',
- L48: <div className={s.label}>Seções da roda</div>
- L81: color={sec.disabled ? 'var(--ink-light)' : (sec.active ? 'var(--leaf)' : 'var(--ink-muted)')}
- L84: {sec.isCustom && <span className={s.customBadge}>custom</span>}
- L85: {sec.disabled && <span className={s.sectionSoonBadge}>em breve</span>}
- L96: {openConfigId === sec.id ? 'Fechar' : 'Configurar'}
- L104: <div className={s.sectionConfigTitle}>Configuração da seção</div>
- L105: <div className={s.sectionConfigHint}>Esse espaço vai receber mais opções em breve.</div>
- L109: <span className={s.sectionPolicyInlineLabel}>Política de escrita</span>
- L147: <span className={s.customToggleText}>Adicionar seção customizada</span>
- L148: <span className={s.sectionSoonBadge}>em breve</span>
- L159: <span className={s.customToggleText}>Adicionar seção customizada</span>
- L170: <div className={s.customLabel}>Criar seção customizada</div>
- L171: <div className={s.customHint}>A aba aparece na roda agora. O conteúdo detalhado entra em breve.</div>
- L187: placeholder="Nome da nova seção"

### client/src/components/ui/BootstrapLoader.jsx (19)
- L6: title: 'Bem-vindo ao LabLab!',
- L7: body: 'Este é o aplicativo do acampamento — aqui você encontra a programação, se conecta com outras pessoas e registra suas experiências.',
- L10: title: 'Agenda',
- L11: body: 'Veja as atividades do dia, descubra o que está acontecendo agora e marque interesse nas que te chamam atenção.',
- L14: title: 'Gente',
- L15: body: 'Conheça quem participa do acampamento, veja os tópicos de cada pessoa e troque mensagens.',
- L18: title: 'Registros',
- L19: body: 'Compartilhe ideias, momentos, perguntas e dicas. Seu caderno pessoal guarda suas anotações privadas.',
- L22: title: 'Rodas',
- L23: body: 'Participe de rodas de conversa, grupos temáticos e espaços colaborativos do acampamento.',
- L26: title: 'Tópicos',
- L27: body: 'Explore os temas do acampamento, marque seus interesses e encontre atividades e pessoas conectadas.',
- L115: <p className={s.eyebrow}>acampamento</p>
- L117: <span className="color-leaf">Lab</span>
- L118: <span className="color-clay">Lab</span>
- L192: <p className={s.errorTitle}>{authError ? 'Sessão expirada' : 'Não foi possível carregar'}</p>
- L200: <button className={s.logoutBtn} onClick={onLogout}>Sair e entrar de novo</button>
- L202: <button className={authError ? s.retryGhostBtn : s.retryBtn} onClick={onRetry}>Tentar de novo</button>
- L227: <p className={s.tagline}>tecnologia · agroecologia · comunidade</p>

### client/src/components/ui/SyncIndicator.jsx (14)
- L44: <span>Acesso perdido</span>
- L60: <span>Desconectado</span>
- L91: <button className={`${s.btn} ${s.disconnectedBadge}`} onClick={handleClick} aria-label="Desconectado">
- L92: <span>Desconectado</span>
- L104: <button className={`${s.btn} ${s.errorBadge}`} onClick={handleClick} aria-label="Acesso perdido">
- L105: <span>Acesso perdido</span>
- L122: <button className={`${s.btn} ${s.errorBadge}`} onClick={handleClick} aria-label="Erro de conexão">
- L123: <span>Erro</span>
- L136: <button className={s.btn} onClick={handleClick} aria-label={isSyncing ? 'Atualizando' : 'Conectado'}>
- L162: <button className={s.confirmCancel} onClick={onCancel}>Cancelar</button>
- L163: <button className={s.confirmLogout} onClick={onConfirm}>Sair</button>
- L176: <span>Sincronização</span>
- L177: <button className={s.panelClose} onClick={onClose} aria-label="Fechar">
- L188: <div className={s.logEmpty}>Nenhuma atividade ainda</div>

### client/src/components/registros/CadernoFilterBar.jsx (12)
- L12: { key: ScopeFilter.ALL, label: 'Tudo', bg: 'rgba(216,208,196,0.55)', fg: 'var(--soil)', border: 'rgba(0,0,0,0.06)' },
- L13: { key: ScopeFilter.MY_ACTIVITIES, label: 'Atividades', bg: 'rgba(74,124,89,0.18)', fg: '#4A7C59', border: 'rgba(74,124,89,0.15)' },
- L14: { key: ScopeFilter.MY_NODES, label: 'Rodas', bg: 'rgba(184,90,69,0.16)', fg: '#B85A45', border: 'rgba(184,90,69,0.13)' },
- L192: placeholder="Termo, atividade, #topico, etc"
- L203: <span>Buscar por "<strong>{localSearchText}</strong>"</span>
- L272: <span className={s.filterLabel}>filtrar</span>
- L283: <Icon name="search" size={13} color={textFilter \|\| entityFilter ? 'var(--leaf)' : 'var(--ink-muted)'} />
- L492: <span className={s.fraseClear} style={{ color: scopeColors[scopeFilter] }} onClick={e => { e.stopPropagation(); setScopeFilter(ScopeFilter.ALL); }}>x</span>
- L507: <span className={s.fraseClear} style={{ color: SPACE_COLOR }}>x</span>
- L524: <span className={s.fraseClear} style={{ color: t.color }} onClick={e => { e.stopPropagation(); toggleTypeInSet(t.key, setTypeFilter); }}>x</span>
- L541: <span className={s.fraseClear} style={{ color: TOPICO_FG }}>x</span>
- L559: <span className={s.fraseClear} style={{ color: ENTITY_COLORS[entityFilter.type] \|\| 'var(--blue)' }}>x</span>

### client/src/components/registros/Composer.jsx (11)
- L161: placeholder="Atividade, pessoa, roda, #tópico..."
- L165: <button type="button" className={s.refCloseBtn} onClick={closeRefs} aria-label="Fechar">
- L177: aria-label="Conectar"
- L179: <Icon name="link" size={16} color={showRefs ? '#5E7A5E' : 'var(--ink-light)'} />
- L240: <span className={s.visibilityText} style={{ color: 'var(--clay)' }}>Só você vê (caderno)</span>
- L248: <Icon name="eye" size={11} color={isPrivate ? 'var(--clay)' : '#5E7A5E'} />
- L249: <span className={s.visibilityText} style={{ color: isPrivate ? 'var(--clay)' : '#5E7A5E' }}>
- L250: {isPrivate ? 'Só você vê (caderno)' : 'Visível para todos'}
- L282: placeholder="Atividade, pessoa, roda, #tópico..."
- L286: <button type="button" className={s.refCloseBtn} onClick={closeRefs} aria-label="Fechar">
- L331: <button className={s.submitBtn} onClick={handleSubmit} disabled={!text.trim()} aria-label={isEdit ? 'Salvar' : 'Registrar'}>

### client/src/components/registros/PostCard.jsx (7)
- L85: {wasEdited && <span className={s.edited}>editado</span>}
- L116: {wasEdited && <span className={s.feedEdited}>(editado)</span>}
- L120: <span>caderno pessoal</span>
- L130: <span className={s.announceBadgeText}>anúncio</span>
- L148: const iconColor = isTag ? 'var(--soil-mid)' : '#5E7A5E';
- L222: <span className={s.time}>{hideAuthor ? formatTimeAgo(post.createdAt) : `· ${formatTimeAgo(post.createdAt)}`}{wasEdited && <span className={s.edited}> · editado</span>}</span>
- L232: <span className={s.announceBadgeText}>anúncio</span>

### client/src/components/layout/Nav.jsx (6)
- L7: { path: '/rodas', icon: 'hash', label: 'Rodas' },
- L8: { path: '/caderno', icon: 'board', label: 'Caderno' },
- L9: { path: '/agenda', icon: 'calendar', label: 'Agenda' },
- L10: { path: '/gente', icon: 'people', label: 'Gente' },
- L11: { path: '/mapa', icon: 'map', label: 'Mapa' },
- L44: <Icon name={t.icon} size={22} color={on ? 'var(--soil)' : 'var(--ink)'} />

### client/src/components/agenda/InterestToggle.jsx (5)
- L9: aria-label="Tenho interesse"
- L18: color={active ? 'var(--white)' : 'var(--ink-light)'}
- L19: fill={active ? 'var(--white)' : 'none'}
- L23: <div className={s.label}>Tenho interesse</div>
- L24: <div className={s.sub}>{active ? 'Aparece na sua agenda' : 'Toque para marcar'}</div>

### client/src/components/agenda/FilterRow.jsx (3)
- L34: <span className={s.pillLabel}>Minha agenda</span>
- L42: <Icon name="pin" size={14} color={spaceFilter ? 'var(--clay)' : 'var(--ink-light)'} />
- L67: <Icon name="pin" size={14} color={isSelected ? 'var(--leaf)' : 'var(--ink-light)'} />

### client/src/components/agenda/ProximasBanner.jsx (2)
- L41: <span className={s.label}>pr&oacute;ximas</span>
- L42: <span className={s.sub}>de interesse</span>

### client/src/components/registros/ReferenceChip.jsx (2)
- L35: const iconColor = isTag ? 'var(--soil-mid)' : '#5E7A5E';
- L54: aria-label="Remover"

### client/src/components/agenda/ActivityCard.jsx (1)
- L43: <div className={s.nowBadge}>● acontecendo agora</div>

### client/src/components/agenda/NowBanner.jsx (1)
- L25: <span className={s.label}>Agora:</span>

### client/src/components/ui/Tag.jsx (1)
- L8: <button type="button" className={s.remove} onClick={onRemove} aria-label="Remover">

## Frontend Hooks
### client/src/hooks/useSync.js (12)
- L76: label: 'Preparando',
- L332: label: 'Sincronizando novidades',
- L344: label: 'Sincronizacao em dia',
- L446: label: 'Carregando do dispositivo',
- L480: label: 'Buscando o acampamento',
- L522: label: 'Buscando o acampamento',
- L543: label: 'Processando dados',
- L561: throw new Error('Resposta inválida do servidor durante o bootstrap.');
- L655: label: 'Guardando no dispositivo',
- L675: label: 'Pronto',
- L701: label: 'Falha ao carregar',
- L705: setError(err);

### client/src/hooks/useAgenda.js (2)
- L33: if (nowMinutes >= startMin && nowMinutes < endMin) return 'now';
- L574: relatedNodes.push({ id: n.id, emoji: undefined, title: 'Sem nome', description: '', tags: [] });

### client/src/hooks/useAuth.jsx (2)
- L64: throw new Error('Não foi possível preparar o armazenamento local. Tente novamente.');
- L132: if (!ctx) throw new Error('useAuth must be used within AuthProvider');

### client/src/hooks/useDb.jsx (2)
- L19: setError(err);
- L57: if (!db) throw new Error('useDb must be used within DbProvider');

### client/src/hooks/useThread.js (2)
- L184: const globalWritePolicy = nodeContent.write_policy === 'admins' ? 'admins' : 'all';
- L188: const conversaWritePolicy = sectionWritePolicy.conversas === 'admins' ? 'admins' : 'all';

### client/src/hooks/useRodaBase.js (1)
- L328: const normalizedWritePolicy = draft?.writePolicy === 'admins' ? 'admins' : 'all';

### client/src/hooks/useRodas.js (1)
- L194: const normalizedWritePolicy = writePolicy === 'admins' ? 'admins' : 'all';

## Frontend Config
### client/src/config/api.js (5)
- L11: throw new Error('Protocolo inválido. Use http:// ou https://.');
- L18: if (!value) throw new Error('Informe uma URL de servidor.');
- L24: throw new Error('URL inválida. Exemplo: http://192.168.0.10:3000');
- L28: throw new Error('Protocolo inválido. Use http:// ou https://.');
- L75: if (!canUseStorage()) throw new Error('Não foi possível salvar no dispositivo.');

## Frontend DB/Infra
### client/src/db/init.js (6)
- L43: req.onerror = () => reject(req.error \|\| new Error('IndexedDB request failed'));
- L50: tx.onabort = () => reject(tx.error \|\| new Error('IndexedDB transaction aborted'));
- L51: tx.onerror = () => reject(tx.error \|\| new Error('IndexedDB transaction error'));
- L68: req.onerror = () => reject(req.error \|\| new Error('IndexedDB open failed'));
- L69: req.onblocked = () => reject(new Error('IndexedDB open blocked'));
- L273: if (!db) throw new Error('Database not initialized. Call openDb() first.');

## Frontend Contexts
### client/src/contexts/SyncContext.jsx (1)
- L36: label: 'Preparando',

## Shared
### shared/types.js (6)
- L24: { key: 'note', label: 'Nota', icon: 'edit', color: 'var(--ink-muted)', bg: 'var(--sand)' },
- L25: { key: 'moment', label: 'Momento', icon: 'image', color: 'var(--clay)', bg: 'var(--clay-light)' },
- L26: { key: 'idea', label: 'Ideia', icon: 'bulb', color: 'var(--gold)', bg: 'var(--gold-bg)' },
- L27: { key: 'question', label: 'Dúvida', icon: 'question', color: 'var(--blue)', bg: 'var(--blue-bg)' },
- L28: { key: 'tip', label: 'Dica', icon: 'book', color: 'var(--leaf)', bg: 'var(--leaf-bg)' },
- L91: const fallback = fallbackWritePolicy === 'admins' ? 'admins' : 'all';

## Backend Routes
### server/src/routes/auth.js (11)
- L28: if (!row) return { error: 'Combinação não encontrada.', status: 401 };
- L37: return { error: 'Nome não confere com o cadastro.', status: 401 };
- L47: return { error: 'Nome não confere com o cadastro.', status: 401 };
- L117: return { error: 'Erro ao vincular passphrase.', status: 500 };
- L134: return reply.status(400).send({ error: 'Formato inválido. Nome e palavras devem ser texto.' });
- L137: return reply.status(400).send({ error: 'Nome é obrigatório.' });
- L140: return reply.status(400).send({ error: 'Duas palavras são necessárias.' });
- L161: if (!token) return reply.status(401).send({ error: 'Token necessário.' });
- L164: if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });
- L172: return reply.status(400).send({ error: 'Nome inválido.' });
- L181: return reply.status(400).send({ error: 'avatar_emoji inválido.' });

### server/src/routes/sync.js (6)
- L11: if (!token) return reply.status(401).send({ error: 'Token necessario.' });
- L14: if (!person) return reply.status(401).send({ error: 'Pessoa nao encontrada.' });
- L23: if (!token) return reply.status(401).send({ error: 'Token necessário.' });
- L26: if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });
- L59: if (!token) return reply.status(401).send({ error: 'Token necessário.' });
- L62: if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });

### server/src/routes/items.js (2)
- L10: if (!token) return reply.status(401).send({ error: 'Token necessário.' });
- L13: if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });

## Web Metadata
### client/index.html (1)
- L10: <title>LabLab</title>

## Android Native
### android/app/src/main/res/values/strings.xml (4)
- L3: <string name="app_name">LabLab</string>
- L4: <string name="title_activity_main">LabLab</string>
- L5: <string name="package_name">com.acampatopia.app</string>
- L6: <string name="custom_url_scheme">com.acampatopia.app</string>

## Notas de Migracao
- Priorizar primeiro `client/src/pages`, `client/src/components`, `client/src/hooks/useSync.js`, `shared/types.js` e `server/src/routes/*`.
- Em backend, trocar mensagem final por `error_code` estavel e traduzir no client para manter consistencia entre idiomas.
- Atualizar testes E2E para `data-testid`/seletores sem dependencia de idioma.

## Hardcodes de Locale (nao sao dict, mas sao obrigatorios no projeto de i18n)
- `client/src/components/ui/SyncIndicator.jsx:9`: `toLocaleTimeString('pt-BR', ...)`.
- `client/src/pages/Chat.jsx:11`: `toLocaleTimeString('pt-BR', ...)`.
- `client/src/components/ui/BootstrapLoader.jsx:220`: `toLocaleString('pt-BR')` para contador.
- `client/src/hooks/useRodas.js:91,159,164,185`: `localeCompare(..., 'pt')`.
- `client/src/hooks/useGente.js:60,82`: `localeCompare(..., 'pt')`.
- `client/src/hooks/useTags.js:35,59`: `localeCompare(..., 'pt')`.
- `client/src/hooks/useRodaBase.js:132,200,210`: `localeCompare(..., 'pt')`.
- `shared/types.js:33-42`: nomes fixos de dias/meses e abreviacoes em portugues.
- `client/src/hooks/useRegistros.js:828-848`: `formatDayHeader` e `formatTimeAgo` com strings fixas (`agora`, `min`, `h`, `d`).

## Exclusoes Tecnicas (nao entram em dict)
- `android/app/src/main/res/values/strings.xml`: `package_name` e `custom_url_scheme`.
- Flags/enums internas de regra de negocio (`'all'`, `'admins'`, `'open'`, `'listed'`, etc.) permanecem como codigo, sem traducao.
- Mensagens de erro tecnicas internas nao exibidas para usuario final (ex.: erros de infraestrutura local) podem ficar fora do dict no MVP.

## Complemento de Cobertura (itens criticos)
- `client/src/components/layout/BackButton.jsx:5`: label default hardcoded (`'Voltar'`).
- `client/src/hooks/useReferencePicker.js:7-11`: labels por tipo (`Atividades`, `Pessoas`, `Rodas`, `#Tópicos`, `Espaços`).
- `client/src/hooks/usePessoa.js:12,20`: prefixos de contexto (`Postado em roda`, `Postado em atividade`).
- `client/src/hooks/useRegistros.js:67,69,830-832,844-847`: fallback (`Sem nome`), dia/mes hardcoded e tempo relativo (`agora`, `min`, `h`, `d`).
- `client/src/hooks/useConversas.js:80,83,87`: fallback de nome (`Sem nome`).
- `client/src/hooks/useRodaAtividades.js:21`: fallback de titulo (`Sem título`).
- `client/src/hooks/useAtividadeForm.js:54,56,72,74`: fallback de nome (`Sem nome`).
- `client/src/hooks/useRodaBase.js:44,127,218,235`: fallback (`Sem título`, `Sem nome`).
- `client/src/hooks/useAgenda.js:503,505,525,527,574`: fallback de nome/titulo (`Sem nome`).
- `client/src/hooks/useRodaRegistros.js:61,64`: fallback (`Sem nome`).
- `client/src/hooks/useRodaConversas.js:57,59`: fallback (`Sem nome`).
- `client/src/hooks/useThread.js:143,145`: fallback (`Sem nome`).
- `client/src/hooks/useRodaLinks.js:35`: fallback (`Sem título`).
- `client/src/hooks/useChat.js:22`: fallback (`Sem nome`).
- `client/src/hooks/useRodas.js:109`: fallback (`Sem título`).
- `client/src/components/gente/PersonCard.jsx:12`: fallback (`Sem nome`).
- `client/src/components/gente/ConversationRow.jsx:12`: tempo relativo (`agora`).
- `client/src/components/agenda/NowBanner.jsx:25`: label de tempo (`Agora:`).
- `client/vite.config.js:29-32`: `manifest.name`, `manifest.short_name` e `manifest.description` hardcoded.
- `client/index.html:2`: `<html lang=\"pt-BR\">`.
- `tests/e2e/smoke.spec.js:25,41,51,55,59,63,67`: asserts por texto em PT (devem migrar para testid/seletor neutro de idioma).
