import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Icon from '../components/ui/Icon.jsx';
import LazyFeed from '../components/ui/LazyFeed.jsx';
import { useNavAlwaysHidden } from '../hooks/useShellNav.js';
import ListRow from '../components/lists/ListRow.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import Composer from '../components/registros/Composer.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useRodaBase } from '../hooks/useRodaBase.js';
import { useRodaConversas } from '../hooks/useRodaConversas.js';
import { useRodaAtividades } from '../hooks/useRodaAtividades.js';
import { useRodaLinks } from '../hooks/useRodaLinks.js';
import { useRodaRegistros } from '../hooks/useRodaRegistros.js';
import s from './RodaDetalhe.module.css';

const TAB_LABEL = {
  conversas: 'Conversas',
  atividades: 'Atividades',
  links: 'Links',
  registros: 'Caderno',
  info: 'Info',
};

function normalizeSection(section) {
  if (section === 'conversas') return 'conversas';
  if (section === 'atividades') return 'atividades';
  if (section === 'links') return 'links';
  if (section === 'registros' || section === 'registro' || section === 'caderno') return 'registros';
  return null;
}

function normalizeText(value) {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function buildActivitySearchLabel(activity) {
  return `${activity.title} · ${activity.dayLabel} · ${activity.timeStart}`;
}

export default function RodaDetalhe() {
  useNavAlwaysHidden();
  const navigate = useNavigate();
  const { nodeId } = useParams();
  const { person } = useAuth();

  const [tab, setTab] = useState('conversas');
  const [actionError, setActionError] = useState('');
  const [onlyMyRegistros, setOnlyMyRegistros] = useState(false);
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkDescription, setLinkDescription] = useState('');
  const [activitySearchText, setActivitySearchText] = useState('');
  const [selectedActivityId, setSelectedActivityId] = useState('');
  const [showActivityConnect, setShowActivityConnect] = useState(false);
  const [showActivitySuggestions, setShowActivitySuggestions] = useState(false);
  const activitySearchWrapRef = useRef(null);
  const [nodeSearchText, setNodeSearchText] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState('');
  const [showNodeSuggestions, setShowNodeSuggestions] = useState(false);
  const [showNodeConnectForm, setShowNodeConnectForm] = useState(false);
  const [isRelatedEditMode, setIsRelatedEditMode] = useState(false);
  const [readyNodeId, setReadyNodeId] = useState(null);
  const nodeSearchWrapRef = useRef(null);
  const nodeSearchInputRef = useRef(null);
  const relatedNodesCardRef = useRef(null);

  useEffect(() => {
    setReadyNodeId(null);
    const frameId = requestAnimationFrame(() => setReadyNodeId(nodeId));
    return () => cancelAnimationFrame(frameId);
  }, [nodeId]);

  const isViewReady = readyNodeId === nodeId;
  const {
    node,
    isMember,
    isAdmin,
    canWrite,
    memberCount,
    members,
    relatedNodes,
    reverseConnectedSuggestions,
    availableNodesToConnect,
    nodeTags,
    join,
    leave,
    connectNode,
    disconnectNode,
  } = useRodaBase(nodeId, { loadDetails: isViewReady && tab === 'info' });

  const canView = !!node && (node.discovery === 'listed' || isMember);
  const conversaWritePolicy = (
    node?.writePolicy === 'admins' || node?.sectionWritePolicy?.conversas === 'admins'
  ) ? 'admins' : 'all';
  const linksWritePolicy = (
    node?.writePolicy === 'admins' || node?.sectionWritePolicy?.links === 'admins'
  ) ? 'admins' : 'all';
  const atividadesWritePolicy = (
    node?.writePolicy === 'admins' || node?.sectionWritePolicy?.atividades === 'admins'
  ) ? 'admins' : 'all';
  const registrosWritePolicy = (
    node?.writePolicy === 'admins' || node?.sectionWritePolicy?.registros === 'admins'
  ) ? 'admins' : 'all';
  const canWriteConversas = conversaWritePolicy === 'admins' ? isAdmin : canWrite;
  const canWriteLinks = linksWritePolicy === 'admins' ? isAdmin : canWrite;
  const canWriteAtividades = atividadesWritePolicy === 'admins' ? isAdmin : canWrite;
  const canWriteRegistros = registrosWritePolicy === 'admins' ? isAdmin : canWrite;

  const {
    posts: forumPosts,
    authorsById: forumAuthorsById,
    refsByPostId: forumRefsByPostId,
    refItemsById: forumRefItemsById,
    replyCountByRootId: forumReplyCountByRootId,
    hasMore: forumHasMore,
    loadMore: forumLoadMore,
    isPending: forumIsPending,
    hasCachedFeed: forumHasCachedFeed,
    sendForumPost,
  } = useRodaConversas(nodeId, { canView, writePolicy: conversaWritePolicy, isAdmin, skip: !isViewReady || tab !== 'conversas' });

  const {
    activities,
    availableActivities,
    connectActivity,
    disconnectActivity,
  } = useRodaAtividades(nodeId, { canView, canWrite: canWriteAtividades, skip: !isViewReady || tab !== 'atividades' });
  const { links, addLink } = useRodaLinks(nodeId, { canView, canWrite: canWriteLinks, skip: !isViewReady || tab !== 'links' });
  const {
    posts: registroPosts,
    authorsById: registroAuthorsById,
    refsByPostId: registroRefsByPostId,
    refItemsById: registroRefItemsById,
    replyCountByRootId: registroReplyCountByRootId,
    createPost: createRegistroPost,
    updatePost: updateRegistroPost,
    hasMore: registroHasMore,
    loadMore: registroLoadMore,
    isPending: registroIsPending,
    hasCachedFeed: registroHasCachedFeed,
  } = useRodaRegistros(nodeId, {
    canView,
    onlyMine: onlyMyRegistros,
    writePolicy: registrosWritePolicy,
    isAdmin,
    skip: !isViewReady || tab !== 'registros',
  });

  const tabs = useMemo(() => {
    if (!node) return [{ id: 'info', label: TAB_LABEL.info }];
    const customById = new Map((node.customTabs || []).map((tabDef) => [tabDef.id, tabDef.label]));
    const seen = new Set();
    const ordered = [];
    for (const sec of node.sections || []) {
      const normalized = normalizeSection(sec);
      if (normalized) {
        if (seen.has(normalized)) continue;
        seen.add(normalized);
        ordered.push({ id: normalized, label: TAB_LABEL[normalized] || normalized });
        continue;
      }

      if (typeof sec === 'string' && sec.startsWith('custom:') && !seen.has(sec)) {
        seen.add(sec);
        ordered.push({ id: sec, label: customById.get(sec) || 'Seção customizada' });
      }
    }
    ordered.push({ id: 'info', label: TAB_LABEL.info });
    return ordered;
  }, [node]);

  useEffect(() => {
    if (!node) return;
    if (!tabs.some(t => t.id === tab)) {
      setTab(tabs.find((t) => t.id === 'conversas')?.id || tabs[0]?.id || 'conversas');
    }
  }, [node, tabs, tab]);

  useEffect(() => {
    if (!showActivitySuggestions && !showNodeSuggestions) return;
    const handleClickOutside = (e) => {
      if (
        showActivitySuggestions &&
        activitySearchWrapRef.current &&
        !activitySearchWrapRef.current.contains(e.target)
      ) {
        setShowActivitySuggestions(false);
      }
      if (
        showNodeSuggestions &&
        nodeSearchWrapRef.current &&
        !nodeSearchWrapRef.current.contains(e.target)
      ) {
        setShowNodeSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showActivitySuggestions, showNodeSuggestions]);

  useEffect(() => {
    if (selectedActivityId && availableActivities.some((a) => a.id === selectedActivityId)) return;
    setSelectedActivityId('');
    setActivitySearchText('');
  }, [availableActivities, selectedActivityId]);

  useEffect(() => {
    if (selectedNodeId && availableNodesToConnect.some((n) => n.id === selectedNodeId)) return;
    setSelectedNodeId('');
    setNodeSearchText('');
  }, [availableNodesToConnect, selectedNodeId]);

  useEffect(() => {
    if (!showNodeConnectForm) {
      setShowNodeSuggestions(false);
      return;
    }
    nodeSearchInputRef.current?.focus();
    setShowNodeSuggestions(true);
  }, [showNodeConnectForm]);

  useEffect(() => {
    if (!isRelatedEditMode) return;
    const handleOutsideRelatedNodesCard = (e) => {
      if (relatedNodesCardRef.current && !relatedNodesCardRef.current.contains(e.target)) {
        setIsRelatedEditMode(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideRelatedNodesCard);
    return () => document.removeEventListener('mousedown', handleOutsideRelatedNodesCard);
  }, [isRelatedEditMode]);

  useEffect(() => {
    if (!isAdmin || relatedNodes.length === 0) {
      setIsRelatedEditMode(false);
    }
  }, [isAdmin, relatedNodes.length]);

  const filteredAvailableActivities = useMemo(() => {
    const query = normalizeText(activitySearchText);
    if (!query) return availableActivities.slice(0, 8);
    return availableActivities
      .filter((a) => normalizeText(`${a.title} ${a.dayLabel} ${a.timeStart} ${a.spaceName}`).includes(query))
      .slice(0, 8);
  }, [availableActivities, activitySearchText]);

  const connectCandidateId = useMemo(() => {
    if (selectedActivityId && availableActivities.some((a) => a.id === selectedActivityId)) return selectedActivityId;
    if (activitySearchText.trim() && filteredAvailableActivities.length === 1) return filteredAvailableActivities[0].id;
    return '';
  }, [selectedActivityId, availableActivities, activitySearchText, filteredAvailableActivities]);

  const filteredAvailableNodes = useMemo(() => {
    const query = normalizeText(nodeSearchText);
    if (!query) return availableNodesToConnect.slice(0, 8);
    return availableNodesToConnect
      .filter((n) => normalizeText(n.title).includes(query))
      .slice(0, 8);
  }, [availableNodesToConnect, nodeSearchText]);

  const connectNodeCandidateId = useMemo(() => {
    if (selectedNodeId && availableNodesToConnect.some((n) => n.id === selectedNodeId)) return selectedNodeId;
    if (nodeSearchText.trim() && filteredAvailableNodes.length === 1) return filteredAvailableNodes[0].id;
    return '';
  }, [selectedNodeId, availableNodesToConnect, nodeSearchText, filteredAvailableNodes]);

  if (!node) {
    return (
      <div className={s.pageWrap}>
        <BackButton label="Rodas" />
        <div className={s.scroll}>
          <div className={s.emptyState}>Roda não encontrada.</div>
        </div>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className={s.pageWrap}>
        <BackButton label="Rodas" />
        <div className={s.scroll}>
          <div className={s.emptyState}>Essa roda é privada e não está disponível para você.</div>
        </div>
      </div>
    );
  }

  const handleMembership = () => {
    setActionError('');
    const result = isMember ? leave() : join();
    if (!result?.ok) {
      if (result?.reason === 'invite-only') setActionError('Entrada por convite ainda não está disponível no app.');
      else if (result?.reason === 'admin-cannot-leave') setActionError('Admins não podem sair por este fluxo.');
      else if (result?.reason === 'all-participants') setActionError('Essa roda inclui automaticamente todas as pessoas.');
      else setActionError('Não foi possível atualizar sua participação agora.');
    }
  };

  const handleForumSend = ({ text, referenceIds }) => {
    if (!text?.trim()) return;
    const result = sendForumPost({ text, referenceIds });
    if (!result?.ok) {
      if (result?.reason === 'admins-only') setActionError('Só admins podem escrever nesta seção.');
      else setActionError('Não foi possível publicar agora.');
      return;
    }
    setActionError('');
  };

  const handleAddLink = () => {
    const result = addLink({
      url: linkUrl,
      title: linkTitle,
      description: linkDescription,
    });
    if (!result?.ok) {
      setActionError('Não foi possível adicionar o link agora.');
      return;
    }
    setShowLinkForm(false);
    setLinkUrl('');
    setLinkTitle('');
    setLinkDescription('');
    setActionError('');
  };

  const handleConnectActivity = () => {
    if (!connectCandidateId) {
      setActionError('Escolha uma atividade sugerida para conectar.');
      return;
    }
    const result = connectActivity(connectCandidateId);
    if (!result?.ok) {
      if (result?.reason === 'forbidden') setActionError('Só admins podem conectar atividades nesta seção.');
      else setActionError('Não foi possível conectar essa atividade agora.');
      return;
    }
    setActivitySearchText('');
    setSelectedActivityId('');
    setShowActivitySuggestions(false);
    setShowActivityConnect(false);
    setActionError('');
  };

  const handleDisconnectActivity = (activityId) => {
    const result = disconnectActivity(activityId);
    if (!result?.ok) {
      if (result?.reason === 'forbidden') setActionError('Só admins podem desconectar atividades nesta seção.');
      else setActionError('Não foi possível desconectar essa atividade agora.');
      return;
    }
    setActionError('');
  };

  const handleConnectNode = (targetId = connectNodeCandidateId) => {
    if (!targetId) {
      setActionError('Escolha uma roda sugerida para conectar.');
      return;
    }
    const result = connectNode(targetId);
    if (!result?.ok) {
      if (result?.reason === 'forbidden') setActionError('Só admins podem conectar rodas.');
      else setActionError('Não foi possível conectar essa roda agora.');
      return;
    }
    setNodeSearchText('');
    setSelectedNodeId('');
    setShowNodeSuggestions(false);
    setShowNodeConnectForm(false);
    setActionError('');
  };

  const handleDisconnectNode = (targetId, targetTitle = 'esta roda') => {
    if (!targetId) return;
    const confirmed = window.confirm(`Desconectar "${targetTitle}" desta roda?`);
    if (!confirmed) return;

    const result = disconnectNode(targetId);
    if (!result?.ok) {
      if (result?.reason === 'forbidden') setActionError('Só admins podem desconectar rodas.');
      else setActionError('Não foi possível desconectar essa roda agora.');
      return;
    }

    setActionError('');
  };

  const handleToggleNodeConnectForm = () => {
    if (showNodeConnectForm) {
      setShowNodeConnectForm(false);
      setNodeSearchText('');
      setSelectedNodeId('');
      setShowNodeSuggestions(false);
      return;
    }
    setShowNodeConnectForm(true);
  };

  const ensureNodeReference = (referenceIds = []) => {
    const list = Array.isArray(referenceIds) ? referenceIds : [];
    return [...new Set([nodeId, ...list].filter(Boolean))];
  };

  const handleCreateRegistro = ({ text, postType, isPrivate, referenceIds }) => {
    try {
      const result = createRegistroPost({
        text,
        postType,
        isPrivate,
        referenceIds: ensureNodeReference(referenceIds),
      });
      if (!result?.ok) {
        if (result?.reason === 'admins-only') setActionError('Só admins podem escrever nesta seção.');
        else setActionError('Não foi possível publicar no caderno agora.');
        return;
      }
      setActionError('');
    } catch (err) {
      console.error('[RodaDetalhe] falha ao criar registro', err);
      setActionError('Não foi possível publicar no caderno agora.');
    }
  };

  const handleSaveRegistro = (postId, text, opts = {}) => {
    try {
      const refs = ensureNodeReference(opts.referenceIds || []);
      const result = updateRegistroPost(postId, text, { ...opts, referenceIds: refs });
      if (!result?.ok) {
        if (result?.reason === 'admins-only') setActionError('Só admins podem escrever nesta seção.');
        else setActionError('Não foi possível salvar este registro agora.');
        return;
      }
      setActionError('');
    } catch (err) {
      console.error('[RodaDetalhe] falha ao salvar registro', err);
      setActionError('Não foi possível salvar este registro agora.');
    }
  };

  return (
    <div className={s.pageWrapHidden}>
      <BackButton label="Rodas" />

      <div className={s.scroll}>
        <div className={s.header}>
          <div className={s.headerEmoji}>{node.emoji}</div>
          <div className={s.headerBody}>
            <div className={s.headerTop}>
              <div className={s.headerTitleWrap}>
                <h1 className={s.headerTitle}>{node.title}</h1>
                <span className={s.headerPeople}>
                  <Icon name="people" size={12} color="var(--ink-light)" />
                  <span>{memberCount}</span>
                </span>
              </div>
              {isAdmin ? (
                <button className={`${s.followBtn} ${s.followBtnOn}`} disabled>
                  <Icon name="star" size={14} color="var(--gold)" />
                  <span className={`${s.followLabel} ${s.followLabelOn}`}>Admin</span>
                </button>
              ) : node.membershipDefault === 'all_participants' ? (
                <button className={`${s.followBtn} ${s.followBtnOn}`} disabled>
                  <Icon name="check" size={14} color="var(--gold)" />
                  <span className={`${s.followLabel} ${s.followLabelOn}`}>Participando</span>
                </button>
              ) : (
                <button
                  className={`${s.followBtn} ${isMember ? s.followBtnOn : s.followBtnOff}`}
                  onClick={handleMembership}
                >
                  <Icon name={isMember ? 'check' : 'plus'} size={14} color={isMember ? 'var(--gold)' : 'var(--ink-light)'} />
                  <span className={`${s.followLabel} ${isMember ? s.followLabelOn : s.followLabelOff}`}>
                    {isMember ? 'Sair' : 'Entrar'}
                  </span>
                </button>
              )}
            </div>
            <p className={s.headerDesc}>{node.description}</p>
          </div>
        </div>

        {actionError && <div className={s.membershipError}>{actionError}</div>}

        <div className={s.tabs}>
          {tabs.map(t => (
            <button
              key={t.id}
              className={`${s.tab} ${tab === t.id ? s.tabActive : ''}`}
              onClick={() => setTab(t.id)}
            >
              <span className={s.tabLabel}>{t.label}</span>
            </button>
          ))}
        </div>

        {tab === 'conversas' && (
          <LazyFeed
            items={forumPosts}
            loading={!isViewReady || ((!forumHasCachedFeed || forumIsPending) && forumPosts.length === 0)}
            hasMore={forumHasMore}
            loadMore={forumLoadMore}
            emptyMessage="Ainda não há conversas nesta roda."
            renderItem={(post) => (
              <PostCard
                key={post.id}
                post={post}
                author={forumAuthorsById[post.creatorId]}
                refs={forumRefsByPostId[post.id] || []}
                refItems={forumRefItemsById}
                replyCount={forumReplyCountByRootId[post.id] || 0}
                variant="social"
              />
            )}
          />
        )}

        {tab === 'atividades' && (
          <>
            {activities.length === 0 && <div className={s.emptyState}>Nenhuma atividade conectada ainda.</div>}
            {activities.map((a) => (
              <div key={a.id} className={s.actCard}>
                <ListRow
                  className={s.actOpenBtn}
                  onClick={() => navigate(`/atividade/${a.id}`)}
                  leading={(
                    <div className={s.actIcon}>
                      <Icon name="calendar" size={20} color="var(--leaf)" />
                    </div>
                  )}
                  body={(
                    <div className={s.actBody}>
                      <div className={s.actTitle}>{a.title}</div>
                      <div className={s.actMeta}>
                        <span className={s.actMetaText}>{a.dayLabel}</span>
                        <span className={s.metaDot} />
                        <span className={s.actMetaText}>{a.timeStart}</span>
                        <span className={s.metaDot} />
                        <span className={s.actMetaText}>{a.spaceName}</span>
                      </div>
                      <div className={s.actInterested}>
                        <span className={s.actInterestedText}>{a.interestedCount} interessados</span>
                        {canWriteAtividades && (
                          <button
                            type="button"
                            className={s.actDisconnectBtn}
                            onClick={(e) => { e.stopPropagation(); handleDisconnectActivity(a.id); }}
                          >
                            Desconectar
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  trailing={<span className={s.actChevron}>›</span>}
                />
              </div>
            ))}

            {canWriteAtividades && availableActivities.length > 0 && (
              showActivityConnect ? (
                <div className={s.activityConnectBox}>
                  <div className={s.activityConnectRow}>
                    <div className={s.activitySearchWrap} ref={activitySearchWrapRef}>
                      <input
                        className={s.activityInput}
                        placeholder="Buscar atividade por nome, dia ou horário"
                        value={activitySearchText}
                        onFocus={() => setShowActivitySuggestions(true)}
                        onChange={(e) => {
                          setActivitySearchText(e.target.value);
                          setSelectedActivityId('');
                          setShowActivitySuggestions(true);
                        }}
                      />
                      {showActivitySuggestions && filteredAvailableActivities.length > 0 && (
                        <div className={s.activitySuggestions}>
                          {filteredAvailableActivities.map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              className={s.activitySuggestion}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setSelectedActivityId(a.id);
                                setActivitySearchText(buildActivitySearchLabel(a));
                                setShowActivitySuggestions(false);
                              }}
                            >
                              <span className={s.activitySuggestionTitle}>{a.title}</span>
                              <span className={s.activitySuggestionMeta}>{a.dayLabel} · {a.timeStart} · {a.spaceName}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className={s.activityConnectBtn}
                      onClick={handleConnectActivity}
                      disabled={!connectCandidateId}
                    >
                      Conectar
                    </button>
                  </div>
                  <button type="button" className={s.activityCancelBtn} onClick={() => { setShowActivityConnect(false); setActivitySearchText(''); setSelectedActivityId(''); }}>
                    Cancelar
                  </button>
                </div>
              ) : (
                <button type="button" className={s.activityAddDashed} onClick={() => setShowActivityConnect(true)}>
                  <Icon name="plus" size={16} color="var(--ink-muted)" />
                  <span className={s.activityAddLabel}>Conectar atividade</span>
                </button>
              )
            )}
          </>
        )}

        {tab === 'registros' && (
          <>
            <div className={s.registroHint}>
              <span className={s.emojiSm}>✨</span>
              <span className={s.registroHintText}>Registros públicos conectados à roda ou às suas atividades relacionadas.</span>
            </div>

            <div className={s.registrosHeader}>
              <div className={s.registrosFilterToggle}>
                <button
                  type="button"
                  className={`${s.registrosFilterOption} ${!onlyMyRegistros ? s.registrosFilterOptionAll : ''}`}
                  onClick={() => setOnlyMyRegistros(false)}
                >
                  Geral
                </button>
                <button
                  type="button"
                  className={`${s.registrosFilterOption} ${onlyMyRegistros ? s.registrosFilterOptionMine : ''}`}
                  onClick={() => setOnlyMyRegistros(true)}
                >
                  Pessoal
                </button>
              </div>
            </div>

            {canWriteRegistros ? (
              <div className={s.registrosComposer}>
                <Composer
                  mode="root"
                  placeholder="Registrar algo para esta roda..."
                  defaultPrivate={onlyMyRegistros}
                  initialValues={{ refs: [{ id: nodeId, type: 'node', content: { title: node.title, emoji: node.emoji } }] }}
                  noPadding
                  onSubmit={handleCreateRegistro}
                />
              </div>
            ) : (
              <div className={s.lockedHint}>Só admins podem escrever nesta seção.</div>
            )}

            <LazyFeed
              items={registroPosts}
              loading={!isViewReady || ((!registroHasCachedFeed || registroIsPending) && registroPosts.length === 0)}
              hasMore={registroHasMore}
              loadMore={registroLoadMore}
              emptyMessage="Nenhum registro conectado por enquanto."
              renderItem={(post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  author={registroAuthorsById[post.creatorId]}
                  refs={registroRefsByPostId[post.id] || []}
                  refItems={registroRefItemsById}
                  replyCount={registroReplyCountByRootId[post.id] || 0}
                  currentUserId={person?.id}
                  onSave={canWriteRegistros ? handleSaveRegistro : undefined}
                />
              )}
            />
          </>
        )}

        {tab === 'links' && (
          <>
            {links.length === 0 && <div className={s.emptyState}>Nenhum link nessa roda ainda.</div>}
            {links.map((l) => (
              <a key={l.id} className={s.linkCard} href={l.url} target="_blank" rel="noreferrer">
                <div className={s.linkIcon}>
                  <Icon name="link" size={16} color="var(--leaf)" />
                </div>
                <div className={s.linkBody}>
                  <div className={s.linkTitle}>{l.title}</div>
                  {l.description && <div className={s.linkDesc}>{l.description}</div>}
                  <div className={s.linkUrl}>{l.url}</div>
                </div>
              </a>
            ))}

            {canWriteLinks && !showLinkForm && (
              <button className={s.addCard} onClick={() => setShowLinkForm(true)}>
                <Icon name="plus" size={16} color="var(--ink-muted)" />
                <span className={s.addLabel}>Adicionar link</span>
              </button>
            )}

            {canWriteLinks && showLinkForm && (
              <div className={s.linkForm}>
                <input
                  className={s.linkInput}
                  placeholder="URL"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                />
                <input
                  className={s.linkInput}
                  placeholder="Título"
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                />
                <textarea
                  className={s.linkTextarea}
                  placeholder="Descrição (opcional)"
                  value={linkDescription}
                  onChange={(e) => setLinkDescription(e.target.value)}
                  rows={2}
                />
                <div className={s.linkActions}>
                  <button className={s.linkCancel} onClick={() => setShowLinkForm(false)}>Cancelar</button>
                  <button className={s.linkSubmit} onClick={handleAddLink}>Salvar</button>
                </div>
              </div>
            )}
          </>
        )}

        {tab.startsWith('custom:') && (
          <div className={s.emptyState}>
            Essa seção foi criada e já aparece na roda. A tela de conteúdo dela entra numa próxima versão.
          </div>
        )}

        {tab === 'info' && (
          <>
            {isAdmin && (
              <div className={s.infoAdminTop}>
                <button
                  type="button"
                  className={s.infoAdminBtn}
                  onClick={() => navigate(`/rodas/${nodeId}/editar`)}
                >
                  <span className={s.infoAdminIconWrap}>
                    <Icon name="edit" size={15} color="var(--leaf)" />
                  </span>
                  <span className={s.infoAdminTextWrap}>
                    <span className={s.infoAdminTitle}>Editar roda</span>
                    <span className={s.infoAdminHint}>Ajuste nome, seções e política de escrita</span>
                  </span>
                  <span className={s.infoAdminChevron}>›</span>
                </button>
              </div>
            )}

            {nodeTags.length > 0 && (
              <div className={s.infoCard}>
                <div className={s.infoLabel}>Tópicos</div>
                <div className={s.infoTagChips}>
                  {nodeTags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      className={s.infoTagChip}
                      onClick={() => navigate(`/topicos/${encodeURIComponent(tag.id)}`)}
                    >
                      {tag.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={s.infoCard} ref={relatedNodesCardRef}>
              <div className={s.infoCardTop}>
                <div className={s.infoLabel}>Rodas relacionadas</div>
                {isAdmin && relatedNodes.length > 0 && (
                  <button
                    type="button"
                    className={`${s.infoNodeEditBtn} ${isRelatedEditMode ? s.infoNodeEditBtnActive : ''}`}
                    aria-label={isRelatedEditMode ? 'Sair da edição de conexões' : 'Editar conexões de rodas'}
                    onClick={() => setIsRelatedEditMode((prev) => !prev)}
                  >
                    <Icon name={isRelatedEditMode ? 'check' : 'edit'} size={12} color="var(--ink-muted)" />
                  </button>
                )}
              </div>
              <div className={s.infoNodeChips}>
                {relatedNodes.length === 0 && <span className={s.infoEmpty}>Nenhuma conexão entre rodas ainda.</span>}
                {relatedNodes.map((n) => (
                  <div key={n.id} className={s.infoNodeChipWrap}>
                    <button
                      type="button"
                      className={`${s.infoNodeChip} ${isAdmin ? s.infoNodeChipAdmin : ''} ${isRelatedEditMode ? s.infoNodeChipEditing : ''}`}
                      onClick={() => {
                        if (isRelatedEditMode) return;
                        navigate(`/rodas/${n.id}`);
                      }}
                    >
                      <span className={s.emojiSm}>{n.emoji}</span>
                      <span className={s.infoNodeChipText}>{n.title}</span>
                    </button>
                    {isAdmin && isRelatedEditMode && (
                      <button
                        type="button"
                        className={s.infoNodeChipRemove}
                        aria-label={`Desconectar ${n.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDisconnectNode(n.id, n.title);
                        }}
                      >
                        <Icon name="x" size={10} color="var(--red)" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {isAdmin && (
                <div className={s.infoConnectBlock}>
                  {showNodeConnectForm && (
                    <div className={s.infoConnectForm}>
                      <div className={s.infoConnectLabel}>Conectar roda</div>
                      {availableNodesToConnect.length > 0 ? (
                        <div className={s.infoConnectRow}>
                          <div className={s.infoSearchWrap} ref={nodeSearchWrapRef}>
                            <input
                              ref={nodeSearchInputRef}
                              className={s.infoSearchInput}
                              placeholder="Buscar roda por nome"
                              value={nodeSearchText}
                              onFocus={() => setShowNodeSuggestions(true)}
                              onChange={(e) => {
                                setNodeSearchText(e.target.value);
                                setSelectedNodeId('');
                                setShowNodeSuggestions(true);
                              }}
                            />
                            {showNodeSuggestions && filteredAvailableNodes.length > 0 && (
                              <div className={s.infoSuggestions}>
                                {filteredAvailableNodes.map((n) => (
                                  <button
                                    key={n.id}
                                    type="button"
                                    className={s.infoSuggestion}
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      setSelectedNodeId(n.id);
                                      setNodeSearchText(n.title);
                                      setShowNodeSuggestions(false);
                                    }}
                                  >
                                    <span className={s.emojiXs}>{n.emoji}</span>
                                    <span className={s.infoSuggestionText}>{n.title}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className={s.infoRelationWrap}>
                            <input
                              className={s.infoRelationInput}
                              value="~relação genérica~"
                              disabled
                              readOnly
                              aria-label="Tipo de relação"
                            />
                          </div>
                          <div className={s.infoConnectActions}>
                            <button
                              type="button"
                              className={s.infoConnectAction}
                              onClick={() => handleConnectNode()}
                              disabled={!connectNodeCandidateId}
                            >
                              Conectar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className={s.infoConnectHint}>Todas as rodas listadas já estão conectadas.</div>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    className={s.infoConnectBtn}
                    onClick={handleToggleNodeConnectForm}
                  >
                    <Icon name={showNodeConnectForm ? 'x' : 'plus'} size={13} color="var(--ink-light)" />
                    <span className={s.infoConnectText}>
                      {showNodeConnectForm ? 'Ocultar conexão de roda' : 'Conectar roda'}
                    </span>
                  </button>
                </div>
              )}

              {isAdmin && reverseConnectedSuggestions.length > 0 && (
                <div className={s.infoReverseBlock}>
                  <div className={s.infoReverseLabel}>Sugestões (conexão reversa)</div>
                  <div className={s.infoReverseList}>
                    {reverseConnectedSuggestions.map((n) => (
                      <div key={n.id} className={s.infoReverseItem}>
                        <button
                          type="button"
                          className={s.infoReverseNode}
                          onClick={() => navigate(`/rodas/${n.id}`)}
                        >
                          <span className={s.emojiXs}>{n.emoji}</span>
                          <span className={s.infoReverseNodeText}>{n.title}</span>
                        </button>
                        <button
                          type="button"
                          className={s.infoReverseConnect}
                          onClick={() => handleConnectNode(n.id)}
                        >
                          Conectar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={s.infoCard}>
              <div className={s.infoLabel}>Pessoas · {memberCount}</div>
              <div className={s.memberList}>
                {members.map((m) => (
                  <ListRow
                    key={m.id}
                    className={s.memberRow}
                    onClick={() => navigate(`/gente/${m.id}`)}
                    leading={<Avatar size={30} emoji={m.avatar_emoji} />}
                    body={<span className={s.memberName}>{m.name}</span>}
                    trailing={m.isAdmin ? <span className={s.memberBadge}>admin</span> : null}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {tab === 'conversas' && (
        <>
          {canWriteConversas ? (
            <Composer mode="reply" onSubmit={handleForumSend} placeholder="Escrever na roda..." />
          ) : (
            <div className={s.inputBar}>
              <div className={s.lockedHint}>Só admins podem escrever nesta seção.</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
