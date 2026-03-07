import { useState, useMemo, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';
import { isEffectiveMember } from 'shared/isEffectiveMember.js';

const THREAD_PAGE_SIZE = 80;

/**
 * Hook para uma thread: post raiz + replies + refs.
 */
export function useThread(postId) {
  const { t, i18n } = useTranslation('registros');
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);
  const [replyLimit, setReplyLimit] = useState(THREAD_PAGE_SIZE);


  const {
    rootPost,
    replies,
    totalReplies,
    hasOlderReplies,
    authorsById,
    refsByPostId,
    refItemsById,
    canReply,
    replyRestrictionReason,
  } = useMemo(() => {
    if (!postId) {
      return {
        rootPost: null,
        replies: [],
        totalReplies: 0,
        hasOlderReplies: false,
        authorsById: {},
        refsByPostId: {},
        refItemsById: {},
        canReply: false,
        replyRestrictionReason: 'invalid',
      };
    }

    // Root post
    const rootRow = queryOne(`SELECT * FROM items WHERE id = ? AND type = 'post' AND deleted_at IS NULL`, [postId]);
    if (!rootRow) {
      return {
        rootPost: null,
        replies: [],
        totalReplies: 0,
        hasOlderReplies: false,
        authorsById: {},
        refsByPostId: {},
        refItemsById: {},
        canReply: false,
        replyRestrictionReason: 'not-found',
      };
    }

    let rootContent;
    try {
      rootContent = typeof rootRow.content === 'string' ? JSON.parse(rootRow.content) : rootRow.content;
    } catch (err) {
      console.warn('[useThread] content corrompido no root post', postId, err);
      return {
        rootPost: null,
        replies: [],
        totalReplies: 0,
        hasOlderReplies: false,
        authorsById: {},
        refsByPostId: {},
        refItemsById: {},
        canReply: false,
        replyRestrictionReason: 'corrupt-root',
      };
    }
    const rootPost = {
      id: rootRow.id,
      creatorId: rootRow.creator_id,
      text: rootContent.text || '',
      postType: rootContent.post_type || 'note',
      isPrivate: !!rootContent.is_private,
      scope: rootContent.scope || 'global',
      createdAt: rootRow.created_at,
      updatedAt: rootRow.updated_at,
    };

    // Replies (posts with reply_to edge targeting this post)
    const replyCountRow = queryOne(
      `SELECT COUNT(*) AS n FROM edges e
       JOIN items i ON i.id = e.source_id
       WHERE e.relation = 'reply_to' AND e.target_id = ?
         AND i.type = 'post' AND i.deleted_at IS NULL`,
      [postId]
    );
    const totalReplies = Number(replyCountRow?.n || 0);
    const hasOlderReplies = totalReplies > replyLimit;

    const replyRows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON e.source_id = i.id
       WHERE e.relation = 'reply_to' AND e.target_id = ?
         AND i.type = 'post' AND i.deleted_at IS NULL
       ORDER BY i.created_at DESC
       LIMIT ?`,
      [postId, replyLimit]
    );
    replyRows.reverse();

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
          scope: c.scope || rootPost.scope || 'global',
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
        try {
          const c = typeof r.target_content === 'string' ? JSON.parse(r.target_content) : r.target_content;
          refItemsById[r.target_id] = { id: r.target_id, type: r.target_type, content: c || {} };
        } catch {
          refItemsById[r.target_id] = { id: r.target_id, type: r.target_type, content: {} };
        }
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
      try {
        const c = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
        authorsById[a.id] = { id: a.id, name: c?.name || t('common.unnamed'), avatar_emoji: c?.avatar_emoji || undefined };
      } catch {
        authorsById[a.id] = { id: a.id, name: t('common.unnamed'), avatar_emoji: undefined };
      }
    }

    let canReply = !!personId;
    let replyRestrictionReason = canReply ? null : 'not-authenticated';

    if (canReply && rootPost.isPrivate && rootPost.creatorId !== personId) {
      canReply = false;
      replyRestrictionReason = 'private-post';
    }

    if (canReply) {
      const postedIn = queryOne(
        `SELECT target_id
         FROM edges
         WHERE source_id = ? AND relation = 'posted_in'
         LIMIT 1`,
        [postId]
      );

      if (postedIn?.target_id) {
        const nodeRow = queryOne(
          `SELECT content
           FROM items
           WHERE id = ? AND type = 'node' AND deleted_at IS NULL`,
          [postedIn.target_id]
        );
        let nodeContent = null;
        if (nodeRow) {
          try {
            nodeContent = typeof nodeRow.content === 'string' ? JSON.parse(nodeRow.content) : nodeRow.content;
          } catch {
            nodeContent = null;
          }
        }

        if (nodeContent) {
          const membershipDefault = nodeContent.membership_default || 'manual';
          const globalWritePolicy = nodeContent.write_policy === 'admins' ? 'admins' : 'all';
          const sectionWritePolicy = nodeContent.section_write_policy && typeof nodeContent.section_write_policy === 'object'
            ? nodeContent.section_write_policy
            : {};
          const conversaWritePolicy = sectionWritePolicy.conversas === 'admins' ? 'admins' : 'all';
          const effectiveWritePolicy = (globalWritePolicy === 'admins' || conversaWritePolicy === 'admins')
            ? 'admins'
            : 'all';
          const adminRows = queryAll(
            `SELECT source_id FROM edges WHERE relation = 'admin_of' AND target_id = ?`,
            [postedIn.target_id]
          );
          const memberRows = queryAll(
            `SELECT source_id FROM edges WHERE relation = 'member_of' AND target_id = ?`,
            [postedIn.target_id]
          );
          const adminIds = [...new Set(adminRows.map((r) => r.source_id))];
          const memberIds = [...new Set(memberRows.map((r) => r.source_id))];
          const isAdmin = adminIds.includes(personId);
          const isMember = isEffectiveMember(personId, { membershipDefault, adminIds, memberIds });

          const discovery = nodeContent.discovery || 'listed';
          if (discovery === 'unlisted' && !isMember) {
            canReply = false;
            replyRestrictionReason = 'restricted-node';
          } else if (effectiveWritePolicy === 'admins' && !isAdmin) {
            canReply = false;
            replyRestrictionReason = 'admins-only';
          }
        }
      }
    }

    return {
      rootPost,
      replies,
      totalReplies,
      hasOlderReplies,
      authorsById,
      refsByPostId,
      refItemsById,
      canReply,
      replyRestrictionReason,
    };
  }, [postId, personId, replyLimit, syncVersion, localVersion, t, i18n.resolvedLanguage]);

  const sendReply = useCallback(({ text, referenceIds = [] }) => {
    if (!personId || !postId || !rootPost || !text.trim()) return { ok: false, reason: 'invalid' };
    if (!canReply) return { ok: false, reason: replyRestrictionReason || 'forbidden' };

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
          scope: rootPost.scope || 'global',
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
    return { ok: true, replyId };
  }, [personId, postId, rootPost, canReply, replyRestrictionReason, schedulePush, bumpSyncVersion]);

  const updatePost = useCallback((id, newText, { postType, referenceIds } = {}) => {
    if (!personId || !newText.trim()) return;
    const row = queryOne(
      `SELECT creator_id, content FROM items WHERE id = ? AND type = 'post' AND deleted_at IS NULL`,
      [id]
    );
    if (!row) return;
    if (row.creator_id !== personId) return;
    let content;
    try {
      content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
    } catch {
      content = {};
    }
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

  const loadOlderReplies = useCallback(() => {
    setReplyLimit(prev => prev + THREAD_PAGE_SIZE);
  }, []);

  useEffect(() => {
    setReplyLimit(THREAD_PAGE_SIZE);
  }, [postId]);

  return {
    rootPost,
    replies,
    totalReplies,
    hasOlderReplies,
    loadOlderReplies,
    authorsById,
    refsByPostId,
    refItemsById,
    canReply,
    replyRestrictionReason,
    sendReply,
    updatePost,
  };
}
