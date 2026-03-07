import { useMemo, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';
import { normalizeTag } from 'shared/normalize.js';

/**
 * Hook for creating and editing activities.
 * @param {string|null} activityId — null for creation mode
 */
export function useAtividadeForm(activityId) {
  const { t } = useTranslation('common');
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);

  // ── Activity data (edit mode) ──
  const activity = useMemo(() => {
    if (!activityId) return null;
    const row = queryOne(`SELECT * FROM items WHERE id = ? AND deleted_at IS NULL`, [activityId]);
    if (!row || row.type !== 'activity') return null;
    try {
      const content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
      return {
        id: row.id,
        creatorId: row.creator_id,
        title: content.title || '',
        description: content.description || '',
        day: content.day || '',
        time_start: content.time_start || '',
        time_end: content.time_end || '',
        space_id: content.space_id || '',
      };
    } catch {
      return null;
    }
  }, [activityId, localVersion, syncVersion]);

  // ── Presenters ──
  const presenters = useMemo(() => {
    if (!activityId) return [];
    const rows = queryAll(
      `SELECT i.id, i.content FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = ?
       WHERE i.type = 'person' AND i.deleted_at IS NULL`,
      [activityId, Relation.PRESENTS]
    );
    return rows.map((r) => {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return { id: r.id, name: c.name || t('fallback.unnamed'), avatar_emoji: c.avatar_emoji || undefined };
      } catch {
        return { id: r.id, name: t('fallback.unnamed'), avatar_emoji: undefined };
      }
    });
  }, [activityId, localVersion, syncVersion]);

  // ── Permissions ──
  const isCreator = !!activity && !!personId && activity.creatorId === personId;
  const isPresenter = !!personId && presenters.some((p) => p.id === personId);
  const canEdit = isCreator || isPresenter;

  // ── Spaces (for dropdown) ──
  const spaces = useMemo(() => {
    const rows = queryAll(`SELECT id, content FROM items WHERE type = 'space' AND deleted_at IS NULL`);
    return rows.map((r) => {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return { id: r.id, name: c.name || t('fallback.unnamed') };
      } catch {
        return { id: r.id, name: t('fallback.unnamed') };
      }
    });
  }, [syncVersion]);

  // ── All people (for facilitator search) ──
  const allPeople = useMemo(() => {
    const rows = queryAll(`SELECT id, content FROM items WHERE type = 'person' AND deleted_at IS NULL`);
    return rows.map((r) => {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return { id: r.id, name: c.name || '', avatar_emoji: c.avatar_emoji || undefined };
      } catch {
        return null;
      }
    }).filter(Boolean);
  }, [syncVersion]);

  // ── All tags (for topic search) ──
  const allTags = useMemo(() => {
    const rows = queryAll(`SELECT id, content FROM items WHERE type = 'tag' AND deleted_at IS NULL`);
    return rows.map((r) => {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return { id: r.id, name: c.name || '' };
      } catch { return null; }
    }).filter(Boolean);
  }, [syncVersion, localVersion]);

  // ── Activity tags (edit mode) ──
  const activityTags = useMemo(() => {
    if (!activityId) return [];
    const rows = queryAll(
      `SELECT i.id, i.content FROM items i JOIN edges e ON e.target_id = i.id
       WHERE e.source_id = ? AND e.relation = ? AND i.type = 'tag' AND i.deleted_at IS NULL`,
      [activityId, Relation.RELATES_TO]
    );
    return rows.map((r) => {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return { id: r.id, name: c.name || '' };
      } catch { return null; }
    }).filter(Boolean);
  }, [activityId, localVersion, syncVersion]);

  // ── Add tag to activity ──
  const addActivityTag = useCallback((tagName) => {
    if (!personId) return null;
    const trimmed = (tagName || '').trim();
    if (!trimmed) return null;
    const normalized = normalizeTag(trimmed);
    if (!normalized) return null;

    const tagId = `tag-${normalized}`;
    const now = new Date().toISOString();

    // Create tag item if it doesn't exist
    const existing = queryOne(`SELECT id FROM items WHERE id = ?`, [tagId]);
    if (!existing) {
      mutate({
        opType: 'create',
        table: 'items',
        itemId: tagId,
        data: {
          id: tagId,
          type: 'tag',
          creator_id: personId,
          content: JSON.stringify({ name: trimmed.toLowerCase() }),
          created_at: now,
          updated_at: now,
          deleted_at: null,
        },
        authorId: personId,
      });
    }

    // Check no duplicate edge
    const existingEdge = queryOne(
      `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?`,
      [activityId, tagId, Relation.RELATES_TO]
    );
    if (existingEdge) return tagId;

    const edgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: edgeId,
      data: {
        id: edgeId,
        source_id: activityId,
        target_id: tagId,
        relation: Relation.RELATES_TO,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    setLocalVersion((v) => v + 1);
    bumpSyncVersion();
    schedulePush();
    return tagId;
  }, [personId, activityId, schedulePush, bumpSyncVersion]);

  // ── Remove tag from activity ──
  const removeActivityTag = useCallback((tagId) => {
    if (!personId || !activityId) return;

    const edge = queryOne(
      `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?`,
      [activityId, tagId, Relation.RELATES_TO]
    );
    if (!edge) return;

    mutate({
      opType: 'delete',
      table: 'edges',
      itemId: edge.id,
      data: { source_id: activityId, target_id: tagId, relation: Relation.RELATES_TO },
      authorId: personId,
    });

    setLocalVersion((v) => v + 1);
    bumpSyncVersion();
    schedulePush();
  }, [personId, activityId, schedulePush, bumpSyncVersion]);

  // ── Create ──
  const createActivity = useCallback(({ title, description, day, time_start, time_end, space_id, facilitatorIds, tagNames }) => {
    if (!personId || !title?.trim() || !day || !time_start) return null;

    const now = new Date().toISOString();
    const actId = uuid();
    const content = {
      title: title.trim(),
      description: (description || '').trim(),
      day,
      time_start: time_start || null,
      time_end: time_end || null,
      space_id: space_id || null,
    };

    mutate({
      opType: 'create',
      table: 'items',
      itemId: actId,
      data: {
        id: actId,
        type: 'activity',
        creator_id: personId,
        content: JSON.stringify(content),
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
      authorId: personId,
    });

    // located_at edge
    if (space_id) {
      const locEdgeId = uuid();
      mutate({
        opType: 'create',
        table: 'edges',
        itemId: locEdgeId,
        data: {
          id: locEdgeId,
          source_id: actId,
          target_id: space_id,
          relation: Relation.LOCATED_AT,
          creator_id: personId,
          position: 0,
          created_at: now,
        },
        authorId: personId,
      });
    }

    // interested_in edge (creator auto-interested)
    const intEdgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: intEdgeId,
      data: {
        id: intEdgeId,
        source_id: personId,
        target_id: actId,
        relation: Relation.INTERESTED_IN,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    // presents edges (facilitators added during creation)
    if (facilitatorIds?.length) {
      for (const fId of facilitatorIds) {
        const edgeId = uuid();
        mutate({
          opType: 'create',
          table: 'edges',
          itemId: edgeId,
          data: {
            id: edgeId,
            source_id: fId,
            target_id: actId,
            relation: Relation.PRESENTS,
            creator_id: personId,
            position: 0,
            created_at: now,
          },
          authorId: personId,
        });
      }
    }

    // relates_to edges (tags)
    if (tagNames?.length) {
      for (const rawName of tagNames) {
        const normalized = normalizeTag(rawName);
        if (!normalized) continue;
        const tagId = `tag-${normalized}`;

        const existingTag = queryOne(`SELECT id FROM items WHERE id = ?`, [tagId]);
        if (!existingTag) {
          mutate({
            opType: 'create',
            table: 'items',
            itemId: tagId,
            data: {
              id: tagId,
              type: 'tag',
              creator_id: personId,
              content: JSON.stringify({ name: rawName.trim().toLowerCase() }),
              created_at: now,
              updated_at: now,
              deleted_at: null,
            },
            authorId: personId,
          });
        }

        const tagEdgeId = uuid();
        mutate({
          opType: 'create',
          table: 'edges',
          itemId: tagEdgeId,
          data: {
            id: tagEdgeId,
            source_id: actId,
            target_id: tagId,
            relation: Relation.RELATES_TO,
            creator_id: personId,
            position: 0,
            created_at: now,
          },
          authorId: personId,
        });
      }
    }

    setLocalVersion((v) => v + 1);
    bumpSyncVersion();
    schedulePush();
    return actId;
  }, [personId, schedulePush, bumpSyncVersion]);

  // ── Update ──
  const updateActivity = useCallback(({ title, description, day, time_start, time_end, space_id }) => {
    if (!personId || !activityId || !canEdit) return { ok: false, reason: 'forbidden' };

    // Read current content and merge
    const row = queryOne(`SELECT content FROM items WHERE id = ?`, [activityId]);
    if (!row) return { ok: false, reason: 'not-found' };

    let currentContent;
    try {
      currentContent = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
    } catch {
      currentContent = {};
    }

    const mergedContent = {
      ...currentContent,
      title: ((title ?? currentContent.title) || '').trim(),
      description: ((description ?? currentContent.description) || '').trim(),
      day: day ?? currentContent.day,
      time_start: time_start !== undefined ? (time_start || null) : (currentContent.time_start || null),
      time_end: time_end !== undefined ? (time_end || null) : (currentContent.time_end || null),
      space_id: space_id !== undefined ? (space_id || null) : (currentContent.space_id || null),
    };

    const now = new Date().toISOString();

    mutate({
      opType: 'update',
      table: 'items',
      itemId: activityId,
      data: {
        content: JSON.stringify(mergedContent),
        updated_at: now,
      },
      authorId: personId,
    });

    // Handle space_id change → update located_at edge
    const oldSpaceId = currentContent.space_id || null;
    const newSpaceId = mergedContent.space_id || null;

    if (oldSpaceId !== newSpaceId) {
      // Delete old located_at if exists
      if (oldSpaceId) {
        const oldEdge = queryOne(
          `SELECT id FROM edges WHERE source_id = ? AND relation = ?`,
          [activityId, Relation.LOCATED_AT]
        );
        if (oldEdge) {
          mutate({
            opType: 'delete',
            table: 'edges',
            itemId: oldEdge.id,
            data: { source_id: activityId, target_id: oldSpaceId, relation: Relation.LOCATED_AT },
            authorId: personId,
          });
        }
      }
      // Create new located_at if needed
      if (newSpaceId) {
        const locEdgeId = uuid();
        mutate({
          opType: 'create',
          table: 'edges',
          itemId: locEdgeId,
          data: {
            id: locEdgeId,
            source_id: activityId,
            target_id: newSpaceId,
            relation: Relation.LOCATED_AT,
            creator_id: personId,
            position: 0,
            created_at: now,
          },
          authorId: personId,
        });
      }
    }

    setLocalVersion((v) => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true };
  }, [personId, activityId, canEdit, schedulePush, bumpSyncVersion]);

  // ── Add presenter ──
  const addPresenter = useCallback((targetPersonId) => {
    if (!personId || !activityId || !canEdit) return;

    // Check no duplicate
    const existing = queryOne(
      `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?`,
      [targetPersonId, activityId, Relation.PRESENTS]
    );
    if (existing) return;

    const now = new Date().toISOString();
    const edgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: edgeId,
      data: {
        id: edgeId,
        source_id: targetPersonId,
        target_id: activityId,
        relation: Relation.PRESENTS,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    setLocalVersion((v) => v + 1);
    bumpSyncVersion();
    schedulePush();
  }, [personId, activityId, canEdit, schedulePush, bumpSyncVersion]);

  // ── Remove presenter ──
  const removePresenter = useCallback((targetPersonId) => {
    if (!personId || !activityId || !canEdit) return;

    const edge = queryOne(
      `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?`,
      [targetPersonId, activityId, Relation.PRESENTS]
    );
    if (!edge) return;

    mutate({
      opType: 'delete',
      table: 'edges',
      itemId: edge.id,
      data: { source_id: targetPersonId, target_id: activityId, relation: Relation.PRESENTS },
      authorId: personId,
    });

    setLocalVersion((v) => v + 1);
    bumpSyncVersion();
    schedulePush();
  }, [personId, activityId, canEdit, schedulePush, bumpSyncVersion]);

  return {
    activity,
    canEdit,
    isCreator,
    isPresenter,
    presenters,
    spaces,
    allPeople,
    allTags,
    activityTags,
    createActivity,
    updateActivity,
    addPresenter,
    removePresenter,
    addActivityTag,
    removeActivityTag,
  };
}
