import { useState, useMemo, useCallback } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';
import { Days, DayLabels } from 'shared/types.js';

/**
 * Hook para o feed de Registros (mural coletivo).
 * Retorna posts raiz públicos agrupados por dia, com refs e reply counts.
 */
export function useRegistros() {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);

  const { posts, groupedByDay, authorsById, refsByPostId, refItemsById, replyCountByRootId } = useMemo(() => {
    // 1. Posts raiz públicos (sem reply_to, sem posted_in)
    const rows = queryAll(
      `SELECT i.* FROM items i
       WHERE i.type = 'post'
         AND i.deleted_at IS NULL
         AND json_extract(i.content, '$.is_private') = 0
         AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
         AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'posted_in')
       ORDER BY i.created_at DESC`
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
          isPrivate: false,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        });
      } catch (err) {
        console.warn('[useRegistros] content corrompido, pulando post', r.id, err);
      }
    }

    if (posts.length === 0) {
      return { posts: [], groupedByDay: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {} };
    }

    const postIds = posts.map(p => p.id);
    const placeholders = postIds.map(() => '?').join(',');

    // 2. References batch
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
        const c = typeof r.target_content === 'string' ? JSON.parse(r.target_content) : r.target_content;
        refItemsById[r.target_id] = { id: r.target_id, type: r.target_type, content: c };
      }
    }

    // 3. Reply counts batch
    const replyCounts = queryAll(
      `SELECT target_id, COUNT(*) AS count
       FROM edges WHERE relation = 'reply_to' AND target_id IN (${placeholders})
       GROUP BY target_id`,
      postIds
    );
    const replyCountByRootId = {};
    for (const rc of replyCounts) {
      replyCountByRootId[rc.target_id] = rc.count;
    }

    // 4. Authors batch
    const creatorIds = [...new Set(posts.map(p => p.creatorId))];
    const authorPlaceholders = creatorIds.map(() => '?').join(',');
    const authorRows = queryAll(
      `SELECT id, content FROM items WHERE type = 'person' AND id IN (${authorPlaceholders})`,
      creatorIds
    );
    const authorsById = {};
    for (const a of authorRows) {
      const c = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
      authorsById[a.id] = { id: a.id, name: c.name || 'Sem nome' };
    }

    // 5. Group by day
    const dayGroups = {};
    for (const p of posts) {
      const d = new Date(p.createdAt);
      const dateKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      if (!dayGroups[dateKey]) dayGroups[dateKey] = { dateKey, posts: [] };
      dayGroups[dateKey].posts.push(p);
    }

    const groupedByDay = Object.values(dayGroups).sort((a, b) => b.dateKey.localeCompare(a.dateKey));

    return { posts, groupedByDay, authorsById, refsByPostId, refItemsById, replyCountByRootId };
  }, [syncVersion, localVersion]);

  const createPost = useCallback(({ text, postType = 'note', isPrivate = false, referenceIds = [] }) => {
    if (!personId || !text.trim()) return null;

    const now = new Date().toISOString();
    const postId = uuid();

    // Create post item
    mutate({
      opType: 'create',
      table: 'items',
      itemId: postId,
      data: {
        id: postId,
        type: 'post',
        creator_id: personId,
        content: JSON.stringify({ text: text.trim(), post_type: postType, is_private: isPrivate }),
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
      authorId: personId,
    });

    // Create reference edges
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
    return postId;
  }, [personId, schedulePush, bumpSyncVersion]);

  const updatePost = useCallback((postId, newText, { postType, referenceIds } = {}) => {
    if (!personId || !newText.trim()) return;

    // Read current content to preserve other fields
    const row = queryOne(`SELECT content FROM items WHERE id = ?`, [postId]);
    if (!row) return;
    const content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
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

    // Update references if provided
    if (referenceIds) {
      // Remove old references
      const oldRefs = queryAll(
        `SELECT id, target_id FROM edges WHERE source_id = ? AND relation = ?`,
        [postId, Relation.REFERENCES]
      );
      for (const old of oldRefs) {
        mutate({
          opType: 'delete',
          table: 'edges',
          itemId: old.id,
          data: { source_id: postId, target_id: old.target_id, relation: Relation.REFERENCES },
          authorId: personId,
        });
      }
      // Create new references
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
    }

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
  }, [personId, schedulePush, bumpSyncVersion]);

  return { posts, groupedByDay, authorsById, refsByPostId, refItemsById, replyCountByRootId, createPost, updatePost };
}

/**
 * Hook para posts que referenciam uma atividade específica.
 * Retorna posts raiz públicos com edge 'references' apontando pro activityId.
 */
export function useActivityPosts(activityId, { onlyMine = false } = {}) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);

  const { posts, authorsById, refsByPostId, refItemsById, replyCountByRootId } = useMemo(() => {
    if (!activityId) {
      return { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {} };
    }

    // Posts raiz que referenciam esta atividade
    // onlyMine: só os do user (incluindo privados)
    // geral: públicos de todos + meus privados
    const privacyFilter = onlyMine && personId
      ? `AND i.creator_id = '${personId}'`
      : personId
        ? `AND (json_extract(i.content, '$.is_private') = 0 OR i.creator_id = '${personId}')`
        : `AND json_extract(i.content, '$.is_private') = 0`;

    const rows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = 'references'
       WHERE i.type = 'post'
         AND i.deleted_at IS NULL
         ${privacyFilter}
         AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
       ORDER BY i.created_at DESC`,
      [activityId]
    );

    const activityPosts = [];
    for (const r of rows) {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        activityPosts.push({
          id: r.id,
          creatorId: r.creator_id,
          text: c.text || '',
          postType: c.post_type || 'note',
          isPrivate: !!c.is_private,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        });
      } catch (err) {
        console.warn('[useRegistros] content corrompido, pulando post', r.id, err);
      }
    }

    if (activityPosts.length === 0) {
      return { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {} };
    }

    const postIds = activityPosts.map(p => p.id);
    const placeholders = postIds.map(() => '?').join(',');

    // References batch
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
        const c = typeof r.target_content === 'string' ? JSON.parse(r.target_content) : r.target_content;
        refItemsById[r.target_id] = { id: r.target_id, type: r.target_type, content: c };
      }
    }

    // Reply counts batch
    const replyCounts = queryAll(
      `SELECT target_id, COUNT(*) AS count
       FROM edges WHERE relation = 'reply_to' AND target_id IN (${placeholders})
       GROUP BY target_id`,
      postIds
    );
    const replyCountByRootId = {};
    for (const rc of replyCounts) {
      replyCountByRootId[rc.target_id] = rc.count;
    }

    // Authors batch
    const creatorIds = [...new Set(activityPosts.map(p => p.creatorId))];
    const authorPlaceholders = creatorIds.map(() => '?').join(',');
    const authorRows = queryAll(
      `SELECT id, content FROM items WHERE type = 'person' AND id IN (${authorPlaceholders})`,
      creatorIds
    );
    const authorsById = {};
    for (const a of authorRows) {
      const c = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
      authorsById[a.id] = { id: a.id, name: c.name || 'Sem nome' };
    }

    return { posts: activityPosts, authorsById, refsByPostId, refItemsById, replyCountByRootId };
  }, [activityId, onlyMine, personId, syncVersion, localVersion]);

  const createPost = useCallback(({ text, postType = 'note', isPrivate = false, referenceIds = [] }) => {
    if (!personId || !text.trim()) return null;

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
        content: JSON.stringify({ text: text.trim(), post_type: postType, is_private: isPrivate }),
        created_at: now,
        updated_at: now,
        deleted_at: null,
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
    return postId;
  }, [personId, schedulePush, bumpSyncVersion]);

  const updatePost = useCallback((postId, newText, { postType, referenceIds } = {}) => {
    if (!personId || !newText.trim()) return;

    const row = queryOne(`SELECT content FROM items WHERE id = ?`, [postId]);
    if (!row) return;
    const content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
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
      const oldRefs = queryAll(
        `SELECT id, target_id FROM edges WHERE source_id = ? AND relation = ?`,
        [postId, Relation.REFERENCES]
      );
      for (const old of oldRefs) {
        mutate({
          opType: 'delete',
          table: 'edges',
          itemId: old.id,
          data: { source_id: postId, target_id: old.target_id, relation: Relation.REFERENCES },
          authorId: personId,
        });
      }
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
    }

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
  }, [personId, schedulePush, bumpSyncVersion]);

  return { posts, authorsById, refsByPostId, refItemsById, replyCountByRootId, createPost, updatePost };
}

/**
 * Format a date string as a human-readable day header.
 * E.g. "Sábado, 22 de fevereiro"
 */
export function formatDayHeader(dateKey) {
  const d = new Date(dateKey + 'T12:00:00');
  const dayNames = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  const monthNames = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  return `${dayNames[d.getDay()]}, ${d.getDate()} de ${monthNames[d.getMonth()]}`;
}

/**
 * Format relative time from ISO string.
 */
export function formatTimeAgo(isoStr) {
  if (!isoStr) return '';
  const now = Date.now();
  const then = new Date(isoStr).getTime();
  const diff = now - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'agora';
  if (mins < 60) return `${mins}min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}
