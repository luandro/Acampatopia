import { useState, useMemo, useCallback } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';

/**
 * Hook para uma thread: post raiz + replies + refs.
 */
export function useThread(postId) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);

  const { rootPost, replies, authorsById, refsByPostId, refItemsById } = useMemo(() => {
    if (!postId) return { rootPost: null, replies: [], authorsById: {}, refsByPostId: {}, refItemsById: {} };

    // Root post
    const rootRow = queryOne(`SELECT * FROM items WHERE id = ? AND type = 'post' AND deleted_at IS NULL`, [postId]);
    if (!rootRow) return { rootPost: null, replies: [], authorsById: {}, refsByPostId: {}, refItemsById: {} };

    let rootContent;
    try {
      rootContent = typeof rootRow.content === 'string' ? JSON.parse(rootRow.content) : rootRow.content;
    } catch (err) {
      console.warn('[useThread] content corrompido no root post', postId, err);
      return { rootPost: null, replies: [], authorsById: {}, refsByPostId: {}, refItemsById: {} };
    }
    const rootPost = {
      id: rootRow.id,
      creatorId: rootRow.creator_id,
      text: rootContent.text || '',
      postType: rootContent.post_type || 'note',
      isPrivate: !!rootContent.is_private,
      createdAt: rootRow.created_at,
      updatedAt: rootRow.updated_at,
    };

    // Replies (posts with reply_to edge targeting this post)
    const replyRows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON e.source_id = i.id
       WHERE e.relation = 'reply_to' AND e.target_id = ?
         AND i.type = 'post' AND i.deleted_at IS NULL
       ORDER BY i.created_at ASC`,
      [postId]
    );

    const replies = [];
    for (const r of replyRows) {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        replies.push({
          id: r.id,
          creatorId: r.creator_id,
          text: c.text || '',
          postType: c.post_type || 'note',
          isPrivate: !!c.is_private,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        });
      } catch (err) {
        console.warn('[useThread] content corrompido, pulando reply', r.id, err);
      }
    }

    // All post IDs for batch queries
    const allIds = [rootPost.id, ...replies.map(r => r.id)];
    const placeholders = allIds.map(() => '?').join(',');

    // References batch
    const refRows = queryAll(
      `SELECT e.source_id, e.target_id, i.type AS target_type, i.content AS target_content
       FROM edges e
       JOIN items i ON i.id = e.target_id
       WHERE e.relation = 'references' AND e.source_id IN (${placeholders})`,
      allIds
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

    // Authors batch
    const creatorIds = [...new Set(allIds.map(id => {
      if (id === rootPost.id) return rootPost.creatorId;
      const reply = replies.find(r => r.id === id);
      return reply?.creatorId;
    }).filter(Boolean))];
    const authorPlaceholders = creatorIds.map(() => '?').join(',');
    const authorRows = creatorIds.length > 0
      ? queryAll(`SELECT id, content FROM items WHERE type = 'person' AND id IN (${authorPlaceholders})`, creatorIds)
      : [];
    const authorsById = {};
    for (const a of authorRows) {
      const c = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
      authorsById[a.id] = { id: a.id, name: c.name || 'Sem nome' };
    }

    return { rootPost, replies, authorsById, refsByPostId, refItemsById };
  }, [postId, syncVersion, localVersion]);

  const sendReply = useCallback(({ text, referenceIds = [] }) => {
    if (!personId || !postId || !rootPost || !text.trim()) return;

    const now = new Date().toISOString();
    const replyId = uuid();

    // Create reply item (inherit privacy from root)
    mutate({
      opType: 'create',
      table: 'items',
      itemId: replyId,
      data: {
        id: replyId,
        type: 'post',
        creator_id: personId,
        content: JSON.stringify({
          text: text.trim(),
          post_type: 'note',
          is_private: rootPost.isPrivate,
        }),
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
      authorId: personId,
    });

    // Create reply_to edge
    const replyEdgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: replyEdgeId,
      data: {
        id: replyEdgeId,
        source_id: replyId,
        target_id: postId,
        relation: Relation.REPLY_TO,
        creator_id: personId,
        position: 0,
        created_at: now,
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
          source_id: replyId,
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
  }, [personId, postId, rootPost, schedulePush, bumpSyncVersion]);

  const updatePost = useCallback((id, newText, { postType, referenceIds } = {}) => {
    if (!personId || !newText.trim()) return;
    const row = queryOne(`SELECT content FROM items WHERE id = ?`, [id]);
    if (!row) return;
    const content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
    content.text = newText.trim();
    if (postType) content.post_type = postType;
    const now = new Date().toISOString();
    mutate({
      opType: 'update',
      table: 'items',
      itemId: id,
      data: { id, content: JSON.stringify(content), updated_at: now },
      authorId: personId,
    });

    // Update references if provided
    if (referenceIds) {
      const oldRefs = queryAll(
        `SELECT id, target_id FROM edges WHERE source_id = ? AND relation = ?`,
        [id, Relation.REFERENCES]
      );
      for (const old of oldRefs) {
        mutate({
          opType: 'delete',
          table: 'edges',
          itemId: old.id,
          data: { source_id: id, target_id: old.target_id, relation: Relation.REFERENCES },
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
            source_id: id,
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

  return { rootPost, replies, authorsById, refsByPostId, refItemsById, sendReply, updatePost };
}
