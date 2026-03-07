import { useState, useMemo, useCallback, useEffect } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';

const CADERNO_PAGE_SIZE = 100;

/**
 * Hook para o Caderno pessoal: posts privados do autor, agrupados por dia.
 */
const EMPTY_CADERNO = { groupedByDay: [], refsByPostId: {}, refItemsById: {} };

export function useCaderno({ skip = false } = {}) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);
  const [limit, setLimit] = useState(CADERNO_PAGE_SIZE);


  const { groupedByDay, refsByPostId, refItemsById } = useMemo(() => {
    if (skip || !personId) return EMPTY_CADERNO;

    // Posts privados raiz do autor (sem reply_to)
    const rows = queryAll(
      `SELECT i.* FROM items i
       WHERE i.type = 'post'
         AND i.deleted_at IS NULL
         AND i.creator_id = ?
         AND json_extract(i.content, '$.is_private') = 1
         AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
       ORDER BY i.created_at DESC
       LIMIT ?`,
      [personId, limit]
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
          isPrivate: true,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        });
      } catch (err) {
        console.warn('[useCaderno] content corrompido, pulando post', r.id, err);
      }
    }

    if (posts.length === 0) {
      return { groupedByDay: [], refsByPostId: {}, refItemsById: {} };
    }

    // References batch
    const postIds = posts.map(p => p.id);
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

    // Group by day
    const dayGroups = {};
    for (const p of posts) {
      const d = new Date(p.createdAt);
      const dateKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      if (!dayGroups[dateKey]) dayGroups[dateKey] = { dateKey, posts: [] };
      dayGroups[dateKey].posts.push(p);
    }

    const groupedByDay = Object.values(dayGroups).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    return { groupedByDay, refsByPostId, refItemsById };
  }, [skip, personId, limit, syncVersion, localVersion]);

  const hasMore = useMemo(() => {
    if (skip || !personId) return false;
    const row = queryOne(
      `SELECT COUNT(*) AS n
       FROM items i
       WHERE i.type = 'post'
         AND i.deleted_at IS NULL
         AND i.creator_id = ?
         AND json_extract(i.content, '$.is_private') = 1
         AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')`,
      [personId]
    );
    return Number(row?.n || 0) > limit;
  }, [skip, personId, limit, syncVersion, localVersion]);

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
        content: JSON.stringify({
          text: text.trim(),
          post_type: postType,
          is_private: isPrivate,
          scope: 'global',
        }),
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

    // Update references if provided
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

  const loadMore = useCallback(() => {
    setLimit(prev => prev + CADERNO_PAGE_SIZE);
  }, []);

  useEffect(() => {
    setLimit(CADERNO_PAGE_SIZE);
  }, [personId]);

  return { groupedByDay, refsByPostId, refItemsById, createPost, updatePost, hasMore, loadMore };
}
