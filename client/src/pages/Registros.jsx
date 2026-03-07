import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/layout/TopBar.jsx';
import Icon from '../components/ui/Icon.jsx';
import LazyFeed from '../components/ui/LazyFeed.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import Composer from '../components/registros/Composer.jsx';
import CadernoFilterBar from '../components/registros/CadernoFilterBar.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useRegistros, formatDayHeader } from '../hooks/useRegistros.js';
import { useScrollBehavior } from '../hooks/useScrollBehavior.js';
import { useNavHiddenOnScroll } from '../hooks/useShellNav.js';
import { SCROLL_HIDE_PRESETS } from '../config/scroll.js';
import s from './Registros.module.css';

export default function Registros() {
  const { t } = useTranslation('registros');
  const navigate = useNavigate();
  const { person } = useAuth();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const {
    groupedByDay,
    authorsById,
    refsByPostId,
    refItemsById,
    replyCountByRootId,
    createPost,
    updatePost,
    scopeFilter,
    setScopeFilter,
    typeFilter,
    setTypeFilter,
    textFilter,
    setTextFilter,
    topicFilter,
    setTopicFilter,
    spaceFilter,
    setSpaceFilter,
    entityFilter,
    setEntityFilter,
    hasMore,
    loadMore,
    isPending,
  } = useRegistros({ skip: !ready });

  const [composerFocusSignal, setComposerFocusSignal] = useState(null);
  const feedRef = useRef(null);
  const {
    collapsed,
    onScroll,
    expand,
    reset,
  } = useScrollBehavior(SCROLL_HIDE_PRESETS.registros);
  const { setNavHidden } = useNavHiddenOnScroll(collapsed);
  useEffect(() => () => reset(), [reset]);

  // Scroll to top when filters change
  useEffect(() => {
    feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [scopeFilter, typeFilter, textFilter, topicFilter, spaceFilter, entityFilter]);

  const handlePost = ({ text, postType, isPrivate, referenceIds }) => {
    const postId = createPost({ text, postType, isPrivate, referenceIds });
    if (isPrivate && postId) {
      navigate('/caderno/pessoal');
    }
  };

  const handleFabClick = () => {
    expand();
    setNavHidden?.(false);
    feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setComposerFocusSignal(v => (typeof v === 'number' ? v + 1 : 1));
  };

  return (
    <div className={s.page}>
      <TopBar title={t('feed.topBar.title')} sub={t('feed.topBar.sub')} collapsed={collapsed} />

      {/* Banner caderno pessoal */}
      <div className={`${s.bannerWrap} ${collapsed ? s.chromeHidden : ''}`}>
        <button className={s.banner} onClick={() => navigate('/caderno/pessoal')}>
          <Icon name="book" size={14} color="var(--clay)" />
          <div className={s.bannerText}>
            <span className={s.bannerTitle}>{t('feed.personalNotebook.title')}</span>
            <span className={s.bannerSub}>{t('feed.personalNotebook.sub')}</span>
          </div>
          <span className={s.bannerPill}>{t('feed.personalNotebook.open')}</span>
        </button>
      </div>

      {/* Composer */}
      <div className={`${s.composerWrap} ${collapsed ? s.chromeHidden : ''}`}>
        <Composer
          mode="root"
          placeholder={t('feed.composerPlaceholder')}
          onSubmit={handlePost}
          openAndFocusSignal={composerFocusSignal}
        />
      </div>

      <CadernoFilterBar
        scopeFilter={scopeFilter}
        setScopeFilter={setScopeFilter}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        textFilter={textFilter}
        setTextFilter={setTextFilter}
        topicFilter={topicFilter}
        setTopicFilter={setTopicFilter}
        spaceFilter={spaceFilter}
        setSpaceFilter={setSpaceFilter}
        entityFilter={entityFilter}
        setEntityFilter={setEntityFilter}
        disabled={false}
      />

      {/* Feed */}
      <div className={s.feed} ref={feedRef} onScroll={onScroll}>
        <LazyFeed
          items={groupedByDay.map(g => ({ ...g, key: g.dateKey }))}
          loading={!ready || isPending}
          hasMore={hasMore}
          loadMore={loadMore}
          grouped
          renderGroupHeader={(group) => (
            <div className={s.dayHeader}>
              <span className={s.dayLabel}>{formatDayHeader(group.dateKey)}</span>
              <span className={s.dayLine} />
              <span className={s.dayCount}>{group.posts.length}</span>
            </div>
          )}
          renderItem={(post) => (
            <PostCard
              key={post.id}
              post={post}
              author={authorsById[post.creatorId]}
              refs={refsByPostId[post.id] || []}
              refItems={refItemsById}
              replyCount={replyCountByRootId[post.id] || 0}
              currentUserId={person?.id}
              onSave={updatePost}
            />
          )}
          emptyMessage={t('feed.empty')}
        />
      </div>

      <button
        type="button"
        className={`${s.fab} ${collapsed ? s.fabVisible : ''}`}
        onClick={handleFabClick}
        aria-label={t('feed.openComposerAria')}
      >
        <Icon name="edit" size={20} color="var(--bg)" />
      </button>
    </div>
  );
}
