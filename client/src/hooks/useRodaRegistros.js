import { useMemo, useState, useCallback } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';
import { normalizeScope } from 'shared/types.js';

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
        const parsed = typeof r.target_content === 'string' ? JSON.parse(r.target_content) : r.target_content;
        const c = parsed && typeof parsed === 'object' ? parsed : {};
        refItemsById[r.target_id] = { id: r.target_id, type: r.target_type, content: c };
      } catch (err) {
        console.warn('[useRodaRegistros] ref item com content corrompido, usando fallback', r.target_id, err);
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
      const parsed = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
      const c = parsed && typeof parsed === 'object' ? parsed : {};
      authorsById[a.id] = { id: a.id, name: c.name || 'Sem nome', avatar_emoji: c.avatar_emoji || undefined };
    } catch (err) {
      console.warn('[useRodaRegistros] autor com content corrompido, usando fallback', a.id, err);
      authorsById[a.id] = { id: a.id, name: 'Sem nome', avatar_emoji: undefined };
    }
  }

  return { posts: postRows, authorsById, refsByPostId, refItemsById, replyCountByRootId };
}

export function useRodaRegistros(nodeId, { canView = false, onlyMine = false, writePolicy = 'all', isAdmin = false } = {}) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);

  const feed = useMemo(() => {
    if (!nodeId || !canView) {
      return { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {} };
    }

    const privacyFilter = onlyMine && personId
      ? `AND i.creator_id = ?`
      : `AND json_extract(i.content, '$.is_private') = 0`;

    const nowIso = new Date().toISOString();
    const queryParams = [nowIso];
    if (onlyMine && personId) queryParams.push(personId);
    queryParams.push(nodeId, nodeId);

    const rows = queryAll(
      `SELECT DISTINCT i.*
       FROM items i
       JOIN edges ref ON ref.source_id = i.id AND ref.relation = 'references'
       WHERE i.type = 'post'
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
         )
       ORDER BY i.created_at DESC`,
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

    return hydratePosts(posts);
  }, [nodeId, canView, onlyMine, personId, syncVersion, localVersion]);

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

  return { ...feed, createPost, updatePost };
}
