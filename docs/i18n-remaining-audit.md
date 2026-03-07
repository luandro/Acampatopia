# Inventario de Pendencias i18n (apos P2)

Data: 2026-03-06

## Resumo
- Total de ocorrencias pendentes: 414
- P3: 172
- P4: 71
- P5: 58
- P6: 113

Fonte: `docs/i18n-hardcoded-inventory.csv` filtrado por `docs/i18n-migration-matrix.csv` (fases P3..P6).

## P3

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

### client/src/hooks/useRodaBase.js (1)
- L328: const normalizedWritePolicy = draft?.writePolicy === 'admins' ? 'admins' : 'all';

### client/src/hooks/useRodas.js (1)
- L194: const normalizedWritePolicy = writePolicy === 'admins' ? 'admins' : 'all';

### client/src/pages/EditarRoda.jsx (43)
- L48: const globalPolicy = node?.writePolicy === 'admins' ? 'admins' : 'all';
- L129: setWritePolicy(node.writePolicy === 'admins' ? 'admins' : 'all');
- L165: desc: 'Seção personalizada (em breve).',
- L210: setSectionWritePolicy((prev) => ({ ...prev, [id]: policy === 'admins' ? 'admins' : 'all' }));
- L230: setError('Digite um nome para a roda.');
- L236: setError('Selecione pelo menos uma seção.');
- L248: writePolicy === 'admins' || sectionWritePolicy[id] === 'admins' ? 'admins' : 'all',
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

### client/src/pages/NovaRoda.jsx (31)
- L54: desc: 'Seção personalizada (em breve).',
- L107: setSectionWritePolicy((prev) => ({ ...prev, [id]: policy === 'admins' ? 'admins' : 'all' }));
- L132: setError('Digite um nome para a roda.');
- L143: writePolicy === 'admins' || sectionWritePolicy[id] === 'admins' ? 'admins' : 'all',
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

### client/src/pages/Rodas.jsx (7)
- L44: <TopBar title="Rodas" sub="Conexões do acampamento" />
- L52: placeholder="Buscar roda..."
- L60: <div className={s.sectionLabel}>Participando</div>
- L78: <span className={s.officialBadge}>GERAL</span>
- L113: <div className={s.sectionLabel}>Explorar</div>
- L136: <span className={s.newLabel}>Nova roda</span>
- L140: <div className={s.emptyExplore}>Nenhuma roda nova encontrada.</div>

## P4

### client/src/components/registros/CadernoFilterBar.jsx (12)
- L12: { key: ScopeFilter.ALL, label: 'Tudo', bg: 'rgba(216,208,196,0.55)', fg: 'var(--soil)', border: 'rgba(0,0,0,0.06)' },
- L13: { key: ScopeFilter.MY_ACTIVITIES, label: 'Atividades', bg: 'rgba(74,124,89,0.18)', fg: '#4A7C59', border: 'rgba(74,124,89,0.15)' },
- L14: { key: ScopeFilter.MY_NODES, label: 'Rodas', bg: 'rgba(184,90,69,0.16)', fg: '#B85A45', border: 'rgba(184,90,69,0.13)' },
- L192: placeholder="Termo, atividade, #topico, etc"
- L203: <span>Buscar por "<strong>{localSearchText}</strong>"</span>
- L272: <span className={s.filterLabel}>filtrar</span>
- L283: <Icon name="search" size={13} color={textFilter || entityFilter ? 'var(--leaf)' : 'var(--ink-muted)'} />
- L492: <span className={s.fraseClear} style={{ color: scopeColors[scopeFilter] }} onClick={e => { e.stopPropagation(); setScopeFilter(ScopeFilter.ALL); }}>x</span>
- L507: <span className={s.fraseClear} style={{ color: SPACE_COLOR }}>x</span>
- L524: <span className={s.fraseClear} style={{ color: t.color }} onClick={e => { e.stopPropagation(); toggleTypeInSet(t.key, setTypeFilter); }}>x</span>
- L541: <span className={s.fraseClear} style={{ color: TOPICO_FG }}>x</span>
- L559: <span className={s.fraseClear} style={{ color: ENTITY_COLORS[entityFilter.type] || 'var(--blue)' }}>x</span>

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

### client/src/components/registros/ReferenceChip.jsx (2)
- L35: const iconColor = isTag ? 'var(--soil-mid)' : '#5E7A5E';
- L54: aria-label="Remover"

### client/src/hooks/useRegistros.js (3)
- L830: const dayNames = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
- L831: const monthNames = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
- L844: if (mins < 1) return 'agora';

### client/src/hooks/useThread.js (2)
- L184: const globalWritePolicy = nodeContent.write_policy === 'admins' ? 'admins' : 'all';
- L188: const conversaWritePolicy = sectionWritePolicy.conversas === 'admins' ? 'admins' : 'all';

### client/src/pages/Caderno.jsx (3)
- L20: <BackButton label="Caderno" />
- L21: <TopBar title="Caderno" sub="Só você vê" compact />
- L27: placeholder="Anotar algo rápido..."

### client/src/pages/Registros.jsx (5)
- L82: <TopBar title="Caderno" sub="Diário coletivo do acampamento" compact />
- L89: <span className={s.bannerTitle}>Caderno pessoal</span>
- L90: <span className={s.bannerSub}>Só você vê</span>
- L92: <span className={s.bannerPill}>Abrir →</span>
- L97: <Composer mode="root" placeholder="Registrar algo no caderno coletivo..." onSubmit={handlePost} />

### client/src/pages/Thread.jsx (8)
- L30: <BackButton label="Voltar" />
- L32: <p>Post não encontrado</p>
- L41: if (result?.reason === 'admins-only') setReplyError('Só admins podem comentar nesta thread.');
- L42: else if (result?.reason === 'restricted-node') setReplyError('Você precisa entrar na roda para comentar.');
- L43: else if (result?.reason === 'private-post') setReplyError('Este post é privado e não permite comentários para você.');
- L44: else setReplyError('Não foi possível enviar seu comentário agora.');
- L52: <BackButton label="Voltar" />
- L101: <Composer mode="reply" onSubmit={handleReply} placeholder="Comentar..." />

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

## P5

### client/src/components/gente/ConversationRow.jsx (1)
- L12: if (diffMin < 1) return 'agora';

### client/src/hooks/usePessoa.js (2)
- L12: prefix: 'Postado em roda',
- L20: prefix: 'Postado em atividade',

### client/src/hooks/useReferencePicker.js (5)
- L7: activity: 'Atividades',
- L8: person: 'Pessoas',
- L9: node: 'Rodas',
- L10: tag: '#Tópicos',
- L11: space: 'Espaços',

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

## P6

### android/app/src/main/res/values/strings.xml (4)
- L3: <string name="app_name">LabLab</string>
- L4: <string name="title_activity_main">LabLab</string>
- L5: <string name="package_name">com.acampatopia.app</string>
- L6: <string name="custom_url_scheme">com.acampatopia.app</string>

### client/src/components/ui/Tag.jsx (1)
- L8: <button type="button" className={s.remove} onClick={onRemove} aria-label="Remover">

### client/src/db/init.js (6)
- L43: req.onerror = () => reject(req.error || new Error('IndexedDB request failed'));
- L50: tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
- L51: tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction error'));
- L68: req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
- L69: req.onblocked = () => reject(new Error('IndexedDB open blocked'));
- L273: if (!db) throw new Error('Database not initialized. Call openDb() first.');

### client/src/hooks/useDb.jsx (2)
- L19: setError(err);
- L57: if (!db) throw new Error('useDb must be used within DbProvider');

### client/src/pages/DayPickerShowcase.jsx (26)
- L19: color: active || today ? 'var(--soil-mid)' : 'var(--ink-light)',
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

### server/src/routes/items.js (2)
- L10: if (!token) return reply.status(401).send({ error: 'Token necessário.' });
- L13: if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });

### server/src/routes/sync.js (6)
- L11: if (!token) return reply.status(401).send({ error: 'Token necessario.' });
- L14: if (!person) return reply.status(401).send({ error: 'Pessoa nao encontrada.' });
- L23: if (!token) return reply.status(401).send({ error: 'Token necessário.' });
- L26: if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });
- L59: if (!token) return reply.status(401).send({ error: 'Token necessário.' });
- L62: if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });

### tests/e2e/smoke.spec.js (2)
- L25: const entrar = page.getByRole('button', { name: 'Entrar' });
- L41: await page.getByRole('button', { name: 'Entrar' }).click();
