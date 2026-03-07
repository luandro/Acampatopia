import { useState, useRef, useCallback, useEffect } from 'react';
import FeedSkeleton from './FeedSkeleton.jsx';

const DEFAULT_BATCH = 20;

export default function LazyFeed({
  items,
  loading = false,
  hasMore = false,
  loadMore,
  renderItem,
  batchSize = DEFAULT_BATCH,
  emptyMessage = '',
  skeletonCount = 4,
  className,
  grouped = false,
  renderGroupHeader,
}) {
  const [renderLimit, setRenderLimit] = useState(batchSize);
  const observerRef = useRef(null);

  const itemCount = grouped
    ? items.reduce((sum, g) => sum + g.posts.length, 0)
    : items.length;

  useEffect(() => {
    if (loading) setRenderLimit(batchSize);
  }, [loading, batchSize]);

  const sentinelRef = useCallback((node) => {
    if (observerRef.current) observerRef.current.disconnect();
    if (!node) return;
    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        setRenderLimit(prev => {
          const next = prev + batchSize;
          if (next >= itemCount && hasMore && loadMore) loadMore();
          return Math.min(next, itemCount);
        });
      }
    });
    observerRef.current.observe(node);
  }, [itemCount, batchSize, hasMore, loadMore]);

  if (loading) {
    return <div className={className}><FeedSkeleton count={skeletonCount} /></div>;
  }

  if (itemCount === 0) {
    return (
      <div className={className}>
        {hasMore && loadMore ? (
          <div ref={sentinelRef}><FeedSkeleton count={2} /></div>
        ) : (
          emptyMessage && <div style={{
            textAlign: 'center', padding: '48px 24px',
            fontFamily: 'var(--font-mono)', fontSize: 12,
            color: 'var(--ink-muted)', letterSpacing: 0.3,
          }}>{emptyMessage}</div>
        )}
      </div>
    );
  }

  if (grouped && renderGroupHeader) {
    let rendered = 0;
    const visibleGroups = [];
    for (const group of items) {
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
      <div className={className}>
        {visibleGroups.map(group => (
          <div key={group.key}>
            {renderGroupHeader(group)}
            {group.posts.map((item, i) => renderItem(item, i))}
          </div>
        ))}
        {(rendered < itemCount || hasMore) && (
          <div ref={sentinelRef}><FeedSkeleton count={2} /></div>
        )}
      </div>
    );
  }

  const visible = items.slice(0, renderLimit);
  return (
    <div className={className}>
      {visible.map((item, i) => renderItem(item, i))}
      {(renderLimit < itemCount || hasMore) && (
        <div ref={sentinelRef}><FeedSkeleton count={2} /></div>
      )}
    </div>
  );
}
