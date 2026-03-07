import { useState, useRef, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import BackButton from '../components/layout/BackButton.jsx';
import TopBar from '../components/layout/TopBar.jsx';
import FeedSkeleton from '../components/ui/FeedSkeleton.jsx';
import Composer from '../components/registros/Composer.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useCaderno } from '../hooks/useCaderno.js';
import { formatDayHeader } from '../hooks/useRegistros.js';
import { useNavAlwaysHidden } from '../hooks/useShellNav.js';
import s from './Caderno.module.css';

const BATCH_SIZE = 10;

export default function Caderno() {
  const { t } = useTranslation('registros');
  useNavAlwaysHidden();
  const { person } = useAuth();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const { groupedByDay, refsByPostId, refItemsById, createPost, updatePost, hasMore, loadMore } = useCaderno({ skip: !ready });

  const [renderLimit, setRenderLimit] = useState(BATCH_SIZE);
  const observerRef = useRef(null);

  const totalPosts = groupedByDay.reduce((sum, g) => sum + g.posts.length, 0);

  const sentinelRef = useCallback((node) => {
    if (observerRef.current) observerRef.current.disconnect();
    if (!node) return;
    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        setRenderLimit(prev => {
          const next = prev + BATCH_SIZE;
          if (next >= totalPosts && hasMore) {
            loadMore();
          }
          return Math.min(next, totalPosts);
        });
      }
    });
    observerRef.current.observe(node);
  }, [totalPosts]);

  const handlePost = (payload) => {
    createPost(payload);
  };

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
      visibleGroups.push({ ...group, posts: visiblePosts });
    }
  }

  return (
    <>
      <BackButton label={t('personal.back')} />
      <TopBar title={t('personal.topBar.title')} sub={t('personal.topBar.sub')} />

      <Composer
        mode="root"
        forcePrivate
        onSubmit={handlePost}
        placeholder={t('personal.composerPlaceholder')}
      />

      <div className={s.content}>
        {!ready ? (
          <FeedSkeleton count={3} />
        ) : visibleGroups.length === 0 && !hasMore ? (
          <div className={s.empty}>
            {t('personal.emptyLine1')}<br />
            {t('personal.emptyLine2')}
          </div>
        ) : (
          <>
            {visibleGroups.map(group => (
              <div key={group.dateKey}>
                <div className={s.dayHeader}>
                  <span className={s.dayLabel}>{formatDayHeader(group.dateKey)}</span>
                  <span className={s.dayLine} />
                </div>
                {group.posts.map(post => (
                  <PostCard
                    key={post.id}
                    post={post}
                    refs={refsByPostId[post.id] || []}
                    refItems={refItemsById}
                    hideComments
                    hideAuthor
                    currentUserId={person?.id}
                    onSave={updatePost}
                  />
                ))}
              </div>
            ))}
            {(rendered < totalPosts || hasMore) && (
              <div ref={sentinelRef}>
                <FeedSkeleton count={2} />
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
