import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/layout/TopBar.jsx';
import Icon from '../components/ui/Icon.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import Composer from '../components/registros/Composer.jsx';
import CadernoFilterBar from '../components/registros/CadernoFilterBar.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useRegistros, formatDayHeader } from '../hooks/useRegistros.js';
import { useScrollBehavior } from '../hooks/useScrollBehavior.js';
import { useNavHiddenOnScroll } from '../hooks/useShellNav.js';
import { SCROLL_HIDE_PRESETS } from '../config/scroll.js';
import s from './Registros.module.css';

const BATCH_SIZE = 20;

export default function Registros() {
  const navigate = useNavigate();
  const { person } = useAuth();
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
  } = useRegistros();

  const [renderLimit, setRenderLimit] = useState(BATCH_SIZE);
  const [composerFocusSignal, setComposerFocusSignal] = useState(null);
  const observerRef = useRef(null);
  const feedRef = useRef(null);
  const {
    collapsed,
    onScroll,
    expand,
    reset,
  } = useScrollBehavior(SCROLL_HIDE_PRESETS.registros);
  const { setNavHidden } = useNavHiddenOnScroll(collapsed);
  useEffect(() => () => reset(), [reset]);

  // Flatten to count for lazy render
  const totalPosts = groupedByDay.reduce((sum, g) => sum + g.posts.length, 0);

  // Sentinel callback for lazy loading
  const sentinelRef = useCallback((node) => {
    if (observerRef.current) observerRef.current.disconnect();
    if (!node) return;
    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        setRenderLimit(prev => Math.min(prev + BATCH_SIZE, totalPosts));
      }
    });
    observerRef.current.observe(node);
  }, [totalPosts]);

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

  // Render posts up to the limit, grouped by day
  let rendered = 0;
  const visibleGroups = [];
  for (const group of groupedByDay) {
    if (rendered >= renderLimit) break;
    const visiblePosts = [];
    for (const post of group.posts) {
      if (rendered >= renderLimit) break;
      visiblePosts.push(post);
      rendered++;
    }
    if (visiblePosts.length > 0) {
      visibleGroups.push({ ...group, posts: visiblePosts, totalCount: group.posts.length });
    }
  }

  return (
    <div className={s.page}>
      <TopBar title="Caderno" sub="Diário coletivo do acampamento" collapsed={collapsed} />

      {/* Banner caderno pessoal */}
      <div className={`${s.bannerWrap} ${collapsed ? s.chromeHidden : ''}`}>
        <button className={s.banner} onClick={() => navigate('/caderno/pessoal')}>
          <Icon name="book" size={14} color="var(--clay)" />
          <div className={s.bannerText}>
            <span className={s.bannerTitle}>Caderno pessoal</span>
            <span className={s.bannerSub}>Só você vê</span>
          </div>
          <span className={s.bannerPill}>Abrir →</span>
        </button>
      </div>

      {/* Composer */}
      <div className={`${s.composerWrap} ${collapsed ? s.chromeHidden : ''}`}>
        <Composer
          mode="root"
          placeholder="Registrar algo no caderno coletivo..."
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
      />

      {/* Feed */}
      <div className={s.feed} ref={feedRef} onScroll={onScroll}>
        {visibleGroups.length === 0 ? (
          <div className={s.empty}>
            Nenhum registro encontrado.
          </div>
        ) : (
          visibleGroups.map(group => (
            <div key={group.dateKey}>
              <div className={s.dayHeader}>
                <span className={s.dayLabel}>{formatDayHeader(group.dateKey)}</span>
                <span className={s.dayLine} />
                <span className={s.dayCount}>{group.totalCount}</span>
              </div>
              {group.posts.map(post => (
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
              ))}
            </div>
          ))
        )}

        {/* Lazy load sentinel */}
        {rendered < totalPosts && (
          <div ref={sentinelRef} className={s.sentinel} />
        )}
      </div>

      <button
        type="button"
        className={`${s.fab} ${collapsed ? s.fabVisible : ''}`}
        onClick={handleFabClick}
        aria-label="Abrir compositor"
      >
        <Icon name="edit" size={20} color="var(--bg)" />
      </button>
    </div>
  );
}
