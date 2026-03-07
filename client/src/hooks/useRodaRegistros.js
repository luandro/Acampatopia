import { useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { hydratePosts } from '../db/hydratePosts.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';
import { normalizeScope } from 'shared/types.js';

const RODA_REGISTROS_PAGE_SIZE = 80;
const EMPTY_FEED = { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {}, hasMore: false };

function computeRodaRegistrosFeed({ nodeId, onlyMine, personId, limit }) {
  const privacyFilter = onlyMine && personId
    ? `AND i.creator_id = ?`
    : `AND json_extract(i.content, '$.is_private') = 0`;

  const nowIso = new Date().toISOString();

  const baseWhere = `i.type = 'post'
       AND i.deleted_at IS NULL
       AND i.created_at <= ?
       AND COALESCE(json_extract(i.content, '$.scope'), 'global') NOT IN ('node', 'forum')
       ${privacyFilter}
       AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
       AND (
         ref.target_id = ?
         OR ref.target_id IN (
           SELECT e.target_id
           FROM edges e
           JOIN items a ON a.id = e.target_id
           WHERE e.source_id = ?
             AND e.relation = 'connected_to'
             AND a.type = 'activity'
             AND a.deleted_at IS NULL
         )
       )`;

  const countParams = [nowIso];
  if (onlyMine && personId) countParams.push(personId);
  countParams.push(nodeId, nodeId);

  const countRow = queryOne(
    `SELECT COUNT(DISTINCT i.id) AS total
     FROM items i
     JOIN edges ref ON ref.source_id = i.id AND ref.relation = 'references'
     WHERE ${baseWhere}`,
    countParams
  );
  const totalCount = countRow?.total || 0;

  const queryParams = [...countParams, limit];
  const rows = queryAll(
    `SELECT DISTINCT i.*
     FROM items i
     JOIN edges ref ON ref.source_id = i.id AND ref.relation = 'references'
     WHERE ${baseWhere}
     ORDER BY i.created_at DESC
     LIMIT ?`,
    queryParams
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
        scope: normalizeScope(c.scope),
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      });
    } catch (err) {
      console.warn('[useRodaRegistros] content corrompido, pulando post', r.id, err);
    }
  }

  return { ...hydratePosts(posts), hasMore: totalCount > limit };
}

export function useRodaRegistros(nodeId, { canView = false, onlyMine = false, writePolicy = 'all', isAdmin = false, skip = false } = {}) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);
  const [limit, setLimit] = useState(RODA_REGISTROS_PAGE_SIZE);
  const [feed, setFeed] = useState(EMPTY_FEED);
  const [isPending, setIsPending] = useState(false);
  const requestIdRef = useRef(0);
  const cacheRef = useRef(new Map());
  const cacheKey = `${personId || 'anon'}:${nodeId || ''}:${onlyMine ? 'mine' : 'all'}`;
  const hasCachedFeed = cacheRef.current.has(cacheKey);

  useEffect(() => {
    setLimit(RODA_REGISTROS_PAGE_SIZE);
  }, [nodeId, onlyMine]);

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
      const result = computeRodaRegistrosFeed({ nodeId, onlyMine, personId, limit });
      if (requestId !== requestIdRef.current) return;
      cacheRef.current.set(cacheKey, result);
      setFeed(result);
      setIsPending(false);
    }, 0);

    return () => clearTimeout(timerId);
  }, [nodeId, canView, skip, onlyMine, personId, syncVersion, localVersion, limit]);

  const loadMore = useCallback(() => {
    setLimit(prev => prev + RODA_REGISTROS_PAGE_SIZE);
  }, []);

  const createPost = useCallback(({ text, postType = 'note', isPrivate = false, referenceIds = [] }) => {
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
          post_type: postType,
          is_private: !!isPrivate,
          scope: 'global',
        }),
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
      authorId: personId,
    });

    const refs = [...new Set([nodeId, ...referenceIds].filter(Boolean))];
    for (const refId of refs) {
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

  const updatePost = useCallback((postId, newText, { postType, referenceIds } = {}) => {
    if (!personId || !postId || !newText?.trim()) return { ok: false, reason: 'invalid' };
    if (writePolicy === 'admins' && !isAdmin) return { ok: false, reason: 'admins-only' };

    const row = queryOne(
      `SELECT creator_id, content FROM items WHERE id = ? AND type = 'post' AND deleted_at IS NULL`,
      [postId]
    );
    if (!row) return { ok: false, reason: 'not-found' };
    if (row.creator_id !== personId) return { ok: false, reason: 'forbidden' };

    let content = {};
    try {
      const parsed = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
      content = parsed && typeof parsed === 'object' ? parsed : {};
    } catch (err) {
      console.warn('[useRodaRegistros] content corrompido ao editar, usando fallback', postId, err);
    }
    content.text = newText.trim();
    if (postType) content.post_type = postType;

    const now = new Date().toISOString();
    mutate({
      opType: 'update',
      table: 'items',
      itemId: postId,
      data: {
        id: postId,
        content: JSON.stringify(content),
        updated_at: now,
      },
      authorId: personId,
    });

    if (referenceIds) {
      const refs = [...new Set([nodeId, ...referenceIds].filter(Boolean))];
      const oldRefs = queryAll(
        `SELECT id, target_id FROM edges WHERE source_id = ? AND relation = ?`,
        [postId, Relation.REFERENCES]
      );

      for (const old of oldRefs) {
        mutate({
          opType: 'delete',
          table: 'edges',
          itemId: old.id,
          data: {
            source_id: postId,
            target_id: old.target_id,
            relation: Relation.REFERENCES,
          },
          authorId: personId,
        });
      }

      for (const refId of refs) {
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
    }

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true };
  }, [personId, nodeId, writePolicy, isAdmin, schedulePush, bumpSyncVersion]);

  return { ...feed, createPost, updatePost, loadMore, isPending, hasCachedFeed };
}
