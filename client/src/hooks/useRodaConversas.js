import { useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { hydratePosts } from '../db/hydratePosts.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';

const RODA_CONVERSAS_PAGE_SIZE = 80;
const EMPTY_FEED = { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {}, hasMore: false };

function computeRodaConversasFeed(nodeId, limit) {
  const nowIso = new Date().toISOString();

  const baseWhere = `e.target_id = ?
       AND e.relation IN ('posted_in', 'shared_in')
       AND i.type = 'post'
       AND i.deleted_at IS NULL
       AND i.created_at <= ?
       AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')`;

  const countRow = queryOne(
    `SELECT COUNT(DISTINCT i.id) AS total FROM items i
     JOIN edges e ON e.source_id = i.id
     WHERE ${baseWhere}`,
    [nodeId, nowIso]
  );
  const totalCount = countRow?.total || 0;

  const rows = queryAll(
    `SELECT DISTINCT i.* FROM items i
     JOIN edges e ON e.source_id = i.id
     WHERE ${baseWhere}
     ORDER BY i.created_at DESC
     LIMIT ?`,
    [nodeId, nowIso, limit]
  );

  const posts = [];
  for (const r of rows) {
    try {
      const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
      posts.push({
        id: r.id,
        creatorId: r.creator_id,
        text: c.text || '',
        postType: c.post_type || 'note',
        isPrivate: !!c.is_private,
        scope: c.scope || 'node',
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      });
    } catch (err) {
      console.warn('[useRodaConversas] content corrompido, pulando post', r.id, err);
    }
  }

  return { ...hydratePosts(posts), hasMore: totalCount > limit };
}

export function useRodaConversas(nodeId, { canView = false, writePolicy = 'all', isAdmin = false, skip = false } = {}) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);
  const [limit, setLimit] = useState(RODA_CONVERSAS_PAGE_SIZE);
  const [feed, setFeed] = useState(EMPTY_FEED);
  const [isPending, setIsPending] = useState(false);
  const requestIdRef = useRef(0);
  const cacheRef = useRef(new Map());
  const cacheKey = `${personId || 'anon'}:${nodeId || ''}`;
  const hasCachedFeed = cacheRef.current.has(cacheKey);

  useEffect(() => {
    setLimit(RODA_CONVERSAS_PAGE_SIZE);
  }, [nodeId]);

  useEffect(() => {
    if (!nodeId || !canView) {
      setFeed(EMPTY_FEED);
      setIsPending(false);
      return;
    }
    if (skip) return;

    const cached = cacheRef.current.get(cacheKey) || null;
    if (cached) setFeed(cached);

    const requestId = ++requestIdRef.current;
    setIsPending(!cached || cached.posts.length === 0);

    const timerId = setTimeout(() => {
      const result = computeRodaConversasFeed(nodeId, limit);
      if (requestId !== requestIdRef.current) return;
      cacheRef.current.set(cacheKey, result);
      setFeed(result);
      setIsPending(false);
    }, 0);

    return () => clearTimeout(timerId);
  }, [nodeId, canView, skip, personId, syncVersion, localVersion, limit]);

  const loadMore = useCallback(() => {
    setLimit(prev => prev + RODA_CONVERSAS_PAGE_SIZE);
  }, []);

  const sendForumPost = useCallback((payload) => {
    const text = typeof payload === 'string' ? payload : payload?.text;
    const referenceIds = Array.isArray(payload?.referenceIds) ? payload.referenceIds : [];
    if (!personId || !nodeId || !text?.trim()) return { ok: false, reason: 'invalid' };
    if (writePolicy === 'admins' && !isAdmin) return { ok: false, reason: 'admins-only' };

    const now = new Date().toISOString();
    const postId = uuid();

    mutate({
      opType: 'create',
      table: 'items',
      itemId: postId,
      data: {
        id: postId,
        type: 'post',
        creator_id: personId,
        content: JSON.stringify({
          text: text.trim(),
          post_type: 'note',
          is_private: false,
          scope: 'node',
        }),
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
      authorId: personId,
    });

    const edgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: edgeId,
      data: {
        id: edgeId,
        source_id: postId,
        target_id: nodeId,
        relation: Relation.POSTED_IN,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    for (const refId of referenceIds) {
      const refEdgeId = uuid();
      mutate({
        opType: 'create',
        table: 'edges',
        itemId: refEdgeId,
        data: {
          id: refEdgeId,
          source_id: postId,
          target_id: refId,
          relation: Relation.REFERENCES,
          creator_id: personId,
          position: 0,
          created_at: now,
        },
        authorId: personId,
      });
    }

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true, postId };
  }, [personId, nodeId, writePolicy, isAdmin, schedulePush, bumpSyncVersion]);

  return { ...feed, sendForumPost, loadMore, isPending, hasCachedFeed };
}
