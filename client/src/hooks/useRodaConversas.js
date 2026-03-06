import { useMemo, useState, useCallback } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';

function hydratePosts(postRows) {
  if (postRows.length === 0) {
    return { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {} };
  }

  const postIds = postRows.map(p => p.id);
  const placeholders = postIds.map(() => '?').join(',');

  const refRows = queryAll(
    `SELECT e.source_id, e.target_id, i.type AS target_type, i.content AS target_content
     FROM edges e
     JOIN items i ON i.id = e.target_id
     WHERE e.relation = 'references' AND e.source_id IN (${placeholders})`,
    postIds
  );
  const refsByPostId = {};
  const refItemsById = {};
  for (const r of refRows) {
    if (!refsByPostId[r.source_id]) refsByPostId[r.source_id] = [];
    refsByPostId[r.source_id].push({ targetId: r.target_id, targetType: r.target_type });
    if (!refItemsById[r.target_id]) {
      try {
        const c = typeof r.target_content === 'string' ? JSON.parse(r.target_content) : r.target_content;
        refItemsById[r.target_id] = { id: r.target_id, type: r.target_type, content: c || {} };
      } catch {
        refItemsById[r.target_id] = { id: r.target_id, type: r.target_type, content: {} };
      }
    }
  }

  const replyCounts = queryAll(
    `SELECT target_id, COUNT(*) AS count
     FROM edges WHERE relation = 'reply_to' AND target_id IN (${placeholders})
     GROUP BY target_id`,
    postIds
  );
  const replyCountByRootId = {};
  for (const rc of replyCounts) replyCountByRootId[rc.target_id] = rc.count;

  const creatorIds = [...new Set(postRows.map(p => p.creatorId))];
  const authorPlaceholders = creatorIds.map(() => '?').join(',');
  const authorRows = creatorIds.length > 0
    ? queryAll(`SELECT id, content FROM items WHERE type = 'person' AND id IN (${authorPlaceholders})`, creatorIds)
    : [];
  const authorsById = {};
  for (const a of authorRows) {
    try {
      const c = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
      authorsById[a.id] = { id: a.id, name: c?.name || 'Sem nome', avatar_emoji: c?.avatar_emoji || undefined };
    } catch {
      authorsById[a.id] = { id: a.id, name: 'Sem nome', avatar_emoji: undefined };
    }
  }

  return { posts: postRows, authorsById, refsByPostId, refItemsById, replyCountByRootId };
}

export function useRodaConversas(nodeId, { canView = false, writePolicy = 'all', isAdmin = false } = {}) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);

  const feed = useMemo(() => {
    if (!nodeId || !canView) {
      return { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {} };
    }
    const nowIso = new Date().toISOString();

    const rows = queryAll(
      `SELECT DISTINCT i.* FROM items i
       JOIN edges e ON e.source_id = i.id
       WHERE e.target_id = ?
         AND e.relation IN ('posted_in', 'shared_in')
         AND i.type = 'post'
         AND i.deleted_at IS NULL
         AND i.created_at <= ?
         AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
       ORDER BY i.created_at DESC`,
      [nodeId, nowIso]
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

    return hydratePosts(posts);
  }, [nodeId, canView, syncVersion, localVersion]);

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

  return { ...feed, sendForumPost };
}
