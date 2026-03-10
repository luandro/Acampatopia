import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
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

const TAB_LABEL_KEY = {
  conversas: 'detail.tabs.conversas',
  atividades: 'detail.tabs.atividades',
  links: 'detail.tabs.links',
  registros: 'detail.tabs.registros',
  info: 'detail.tabs.info',
};

function normalizeSection(section) {
  if (section === 'conversas') return 'conversas';
  if (section === 'atividades') return 'atividades';
  if (section === 'links') return 'links';
  if (section === 'registros' || section === 'registro' || section === 'caderno') return 'registros';
  return null;
}

function getDefaultTabId(tabs) {
  const firstContentTab = tabs.find((item) => item.id !== 'info');
  return firstContentTab?.id || tabs[0]?.id || 'info';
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
  const { t } = useTranslation('rodas');
  useNavAlwaysHidden();
  const navigate = useNavigate();
  const { nodeId } = useParams();
  const { person } = useAuth();

  const [tab, setTab] = useState('');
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
    if (!node) return [{ id: 'info', label: t(TAB_LABEL_KEY.info) }];
    const customById = new Map((node.customTabs || []).map((tabDef) => [tabDef.id, tabDef.label]));
    const seen = new Set();
    const ordered = [];
    for (const sec of node.sections || []) {
      const normalized = normalizeSection(sec);
      if (normalized) {
        if (seen.has(normalized)) continue;
        seen.add(normalized);
        ordered.push({ id: normalized, label: t(TAB_LABEL_KEY[normalized]) || normalized });
        continue;
      }

      if (typeof sec === 'string' && sec.startsWith('custom:') && !seen.has(sec)) {
        seen.add(sec);
        ordered.push({ id: sec, label: customById.get(sec) || t('detail.customSectionFallback') });
      }
    }
    ordered.push({ id: 'info', label: t(TAB_LABEL_KEY.info) });
    return ordered;
  }, [node, t]);
  const defaultTabId = useMemo(() => getDefaultTabId(tabs), [tabs]);
  const activeTab = useMemo(
    () => tabs.find((item) => item.id === tab) || null,
    [tabs, tab]
  );

  useEffect(() => {
    if (!nodeId || !defaultTabId) return;
    setTab(defaultTabId);
  }, [nodeId, defaultTabId]);

  useEffect(() => {
    if (!node || !defaultTabId) return;
    if (!tabs.some((item) => item.id === tab)) {
      setTab(defaultTabId);
    }
  }, [node, tabs, tab, defaultTabId]);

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
        <BackButton label={t('common.backList')} />
        <div className={s.scroll}>
          <div className={s.emptyState}>{t('errors.notFound')}</div>
        </div>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className={s.pageWrap}>
        <BackButton label={t('common.backList')} />
        <div className={s.scroll}>
          <div className={s.emptyState}>{t('errors.privateUnavailable')}</div>
        </div>
      </div>
    );
  }

  const isDefaultMembershipNode = node.membershipDefault === 'all_participants';

  const handleMembership = () => {
    setActionError('');
    const result = isMember ? leave() : join();
    if (!result?.ok) {
      if (result?.reason === 'invite-only') setActionError(t('errors.inviteOnlyUnavailable'));
      else if (result?.reason === 'admin-cannot-leave') setActionError(t('errors.adminCannotLeave'));
      else if (result?.reason === 'all-participants') setActionError(t('errors.allParticipants'));
      else setActionError(t('errors.membershipUpdateFailed'));
    }
  };

  const handleForumSend = ({ text, referenceIds }) => {
    if (!text?.trim()) return;
    const result = sendForumPost({ text, referenceIds });
    if (!result?.ok) {
      if (result?.reason === 'admins-only') setActionError(t('errors.adminOnlyWriteSection'));
      else setActionError(t('errors.publishFailed'));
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
      setActionError(t('errors.addLinkFailed'));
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
      setActionError(t('errors.chooseActivityToConnect'));
      return;
    }
    const result = connectActivity(connectCandidateId);
    if (!result?.ok) {
      if (result?.reason === 'forbidden') setActionError(t('errors.adminOnlyConnectActivities'));
      else setActionError(t('errors.connectActivityFailed'));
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
      if (result?.reason === 'forbidden') setActionError(t('errors.adminOnlyDisconnectActivities'));
      else setActionError(t('errors.disconnectActivityFailed'));
      return;
    }
    setActionError('');
  };

  const handleConnectNode = (targetId = connectNodeCandidateId) => {
    if (!targetId) {
      setActionError(t('errors.chooseNodeToConnect'));
      return;
    }
    const result = connectNode(targetId);
    if (!result?.ok) {
      if (result?.reason === 'forbidden') setActionError(t('errors.adminOnlyConnectNodes'));
      else setActionError(t('errors.connectNodeFailed'));
      return;
    }
    setNodeSearchText('');
    setSelectedNodeId('');
    setShowNodeSuggestions(false);
    setShowNodeConnectForm(false);
    setActionError('');
  };

  const handleDisconnectNode = (targetId, targetTitle = '') => {
    if (!targetId) return;
    const confirmed = window.confirm(
      t('detail.info.disconnectConfirm', { title: targetTitle || t('detail.info.thisNode') })
    );
    if (!confirmed) return;

    const result = disconnectNode(targetId);
    if (!result?.ok) {
      if (result?.reason === 'forbidden') setActionError(t('errors.adminOnlyDisconnectNodes'));
      else setActionError(t('errors.disconnectNodeFailed'));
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
        if (result?.reason === 'admins-only') setActionError(t('errors.adminOnlyWriteSection'));
        else setActionError(t('errors.publishNotebookFailed'));
        return;
      }
      setActionError('');
    } catch (err) {
      console.error('[RodaDetalhe] falha ao criar registro', err);
      setActionError(t('errors.publishNotebookFailed'));
    }
  };

  const handleSaveRegistro = (postId, text, opts = {}) => {
    try {
      const refs = ensureNodeReference(opts.referenceIds || []);
      const result = updateRegistroPost(postId, text, { ...opts, referenceIds: refs });
      if (!result?.ok) {
        if (result?.reason === 'admins-only') setActionError(t('errors.adminOnlyWriteSection'));
        else setActionError(t('errors.saveNotebookFailed'));
        return;
      }
      setActionError('');
    } catch (err) {
      console.error('[RodaDetalhe] falha ao salvar registro', err);
      setActionError(t('errors.saveNotebookFailed'));
    }
  };

  return (
    <div className={s.pageWrapHidden}>
      <BackButton label={t('common.backList')} />

      <div className={s.scroll}>
        <div className={s.header}>
          <div className={s.headerEmoji}>{node.emoji}</div>
          <div className={s.headerBody}>
            <div className={s.headerTop}>
              <div className={s.headerTitleWrap}>
                <h1 className={s.headerTitle}>{node.title}</h1>
                {!isDefaultMembershipNode && (
                  <span className={s.headerPeople}>
                    <Icon name="people" size={12} color="var(--ink-light)" />
                    <span>{memberCount}</span>
                  </span>
                )}
              </div>
              {!isDefaultMembershipNode && (
                isAdmin ? (
                  <button className={`${s.followBtn} ${s.followBtnOn}`} disabled>
                    <Icon name="star" size={14} color="var(--gold)" />
                    <span className={`${s.followLabel} ${s.followLabelOn}`}>{t('detail.membership.admin')}</span>
                  </button>
                ) : (
                  <button
                    className={`${s.followBtn} ${isMember ? s.followBtnOn : s.followBtnOff}`}
                    onClick={handleMembership}
                  >
                    <Icon name={isMember ? 'check' : 'plus'} size={14} color={isMember ? 'var(--gold)' : 'var(--ink-light)'} />
                    <span className={`${s.followLabel} ${isMember ? s.followLabelOn : s.followLabelOff}`}>
                      {isMember ? t('detail.membership.leave') : t('detail.membership.enter')}
                    </span>
                  </button>
                )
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
            emptyMessage={t('detail.conversas.empty')}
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
            {activities.length === 0 && <div className={s.emptyState}>{t('detail.activities.empty')}</div>}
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
                        <span className={s.actInterestedText}>{t('detail.activities.interestedCount', { count: a.interestedCount })}</span>
                        {canWriteAtividades && (
                          <button
                            type="button"
                            className={s.actDisconnectBtn}
                            onClick={(e) => { e.stopPropagation(); handleDisconnectActivity(a.id); }}
                          >
                            {t('detail.activities.disconnect')}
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
                        placeholder={t('detail.activities.searchPlaceholder')}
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
                      {t('detail.activities.connect')}
                    </button>
                  </div>
                  <button type="button" className={s.activityCancelBtn} onClick={() => { setShowActivityConnect(false); setActivitySearchText(''); setSelectedActivityId(''); }}>
                    {t('detail.activities.cancel')}
                  </button>
                </div>
              ) : (
                <button type="button" className={s.activityAddDashed} onClick={() => setShowActivityConnect(true)}>
                  <Icon name="plus" size={16} color="var(--ink-muted)" />
                  <span className={s.activityAddLabel}>{t('detail.activities.connectActivity')}</span>
                </button>
              )
            )}
          </>
        )}

        {tab === 'registros' && (
          <>
            <div className={s.registroHint}>
              <span className={s.emojiSm}>✨</span>
              <span className={s.registroHintText}>{t('detail.records.hint')}</span>
            </div>

            <div className={s.registrosHeader}>
              <div className={s.registrosFilterToggle}>
                <button
                  type="button"
                  className={`${s.registrosFilterOption} ${!onlyMyRegistros ? s.registrosFilterOptionAll : ''}`}
                  onClick={() => setOnlyMyRegistros(false)}
                >
                  {t('detail.records.scopeAll')}
                </button>
                <button
                  type="button"
                  className={`${s.registrosFilterOption} ${onlyMyRegistros ? s.registrosFilterOptionMine : ''}`}
                  onClick={() => setOnlyMyRegistros(true)}
                >
                  {t('detail.records.scopePersonal')}
                </button>
              </div>
            </div>

            {canWriteRegistros ? (
              <div className={s.registrosComposer}>
                <Composer
                  mode="root"
                  placeholder={t('detail.records.composerPlaceholder')}
                  defaultPrivate={onlyMyRegistros}
                  initialValues={{ refs: [{ id: nodeId, type: 'node', content: { title: node.title, emoji: node.emoji } }] }}
                  noPadding
                  onSubmit={handleCreateRegistro}
                />
              </div>
            ) : (
              <div className={s.lockedHint}>{t('detail.lockedHint')}</div>
            )}

            <LazyFeed
              items={registroPosts}
              loading={!isViewReady || ((!registroHasCachedFeed || registroIsPending) && registroPosts.length === 0)}
              hasMore={registroHasMore}
              loadMore={registroLoadMore}
              emptyMessage={t('detail.records.empty')}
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
            {links.length === 0 && <div className={s.emptyState}>{t('detail.links.empty')}</div>}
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
                <span className={s.addLabel}>{t('detail.links.add')}</span>
              </button>
            )}

            {canWriteLinks && showLinkForm && (
              <div className={s.linkForm}>
                <input
                  className={s.linkInput}
                  placeholder={t('detail.links.urlPlaceholder')}
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                />
                <input
                  className={s.linkInput}
                  placeholder={t('detail.links.titlePlaceholder')}
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                />
                <textarea
                  className={s.linkTextarea}
                  placeholder={t('detail.links.descriptionPlaceholder')}
                  value={linkDescription}
                  onChange={(e) => setLinkDescription(e.target.value)}
                  rows={2}
                />
                <div className={s.linkActions}>
                  <button className={s.linkCancel} onClick={() => setShowLinkForm(false)}>{t('detail.links.cancel')}</button>
                  <button className={s.linkSubmit} onClick={handleAddLink}>{t('detail.links.save')}</button>
                </div>
              </div>
            )}
          </>
        )}

        {tab.startsWith('custom:') && (
          <div className={s.customSectionCard}>
            <div className={s.customSectionBadge}>
              {activeTab?.label || t('detail.customSectionFallback')}
            </div>
            <p className={s.customSectionText}>{t('detail.customSectionEmpty')}</p>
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
                    <span className={s.infoAdminTitle}>{t('detail.info.editNodeTitle')}</span>
                    <span className={s.infoAdminHint}>{t('detail.info.editNodeHint')}</span>
                  </span>
                  <span className={s.infoAdminChevron}>›</span>
                </button>
              </div>
            )}

            {nodeTags.length > 0 && (
              <div className={s.infoCard}>
                <div className={s.infoLabel}>{t('detail.info.topics')}</div>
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
                <div className={s.infoLabel}>{t('detail.info.relatedNodes')}</div>
                {isAdmin && relatedNodes.length > 0 && (
                  <button
                    type="button"
                    className={`${s.infoNodeEditBtn} ${isRelatedEditMode ? s.infoNodeEditBtnActive : ''}`}
                    aria-label={isRelatedEditMode ? t('detail.info.exitEditConnectionsAria') : t('detail.info.editConnectionsAria')}
                    onClick={() => setIsRelatedEditMode((prev) => !prev)}
                  >
                    <Icon name={isRelatedEditMode ? 'check' : 'edit'} size={12} color="var(--ink-muted)" />
                  </button>
                )}
              </div>
              <div className={s.infoNodeChips}>
                {relatedNodes.length === 0 && <span className={s.infoEmpty}>{t('detail.info.emptyRelatedNodes')}</span>}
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
                        aria-label={t('detail.info.disconnectNodeAria', { title: n.title })}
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
                      <div className={s.infoConnectLabel}>{t('detail.info.connectNodeLabel')}</div>
                      {availableNodesToConnect.length > 0 ? (
                        <div className={s.infoConnectRow}>
                          <div className={s.infoSearchWrap} ref={nodeSearchWrapRef}>
                            <input
                              ref={nodeSearchInputRef}
                              className={s.infoSearchInput}
                              placeholder={t('detail.info.searchNodePlaceholder')}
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
                              value={t('detail.info.genericRelationValue')}
                              disabled
                              readOnly
                              aria-label={t('detail.info.relationTypeAria')}
                            />
                          </div>
                          <div className={s.infoConnectActions}>
                            <button
                              type="button"
                              className={s.infoConnectAction}
                              onClick={() => handleConnectNode()}
                              disabled={!connectNodeCandidateId}
                            >
                              {t('detail.info.connectAction')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className={s.infoConnectHint}>{t('detail.info.allConnectedHint')}</div>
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
                      {showNodeConnectForm ? t('detail.info.hideConnectNode') : t('detail.info.connectNode')}
                    </span>
                  </button>
                </div>
              )}

              {isAdmin && reverseConnectedSuggestions.length > 0 && (
                <div className={s.infoReverseBlock}>
                  <div className={s.infoReverseLabel}>{t('detail.info.reverseSuggestions')}</div>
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
                          {t('detail.info.connectAction')}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={s.infoCard}>
              <div className={s.infoLabel}>
                {isDefaultMembershipNode ? t('detail.info.people') : t('detail.info.peopleCount', { count: memberCount })}
              </div>
              <div className={s.memberList}>
                {members.map((m) => (
                  <ListRow
                    key={m.id}
                    className={s.memberRow}
                    onClick={() => navigate(`/gente/${m.id}`)}
                    leading={<Avatar size={30} emoji={m.avatar_emoji} />}
                    body={<span className={s.memberName}>{m.name}</span>}
                    trailing={m.isAdmin ? <span className={s.memberBadge}>{t('detail.info.memberAdmin')}</span> : null}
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
            <Composer mode="reply" onSubmit={handleForumSend} placeholder={t('detail.conversas.composerPlaceholder')} />
          ) : (
            <div className={s.inputBar}>
              <div className={s.lockedHint}>{t('detail.lockedHint')}</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
