import { useMemo, useCallback } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { normalizeTag } from 'shared/normalize.js';

function isDbUnavailableError(err) {
  const msg = String(err?.message || '');
  return msg.includes('Database not initialized');
}

export function useTags() {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, bumpSyncVersion, schedulePush } = useSyncContext();

  // Todas as tags existentes
  const allTags = useMemo(() => {
    let rows = [];
    try {
      rows = queryAll(
        `SELECT id, content FROM items WHERE type = 'tag' AND deleted_at IS NULL`
      );
    } catch (err) {
      if (isDbUnavailableError(err)) return [];
      throw err;
    }
    return rows
      .map(r => {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return { id: r.id, name: c.name, description: c.description || '' };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  }, [syncVersion]);

  // Tags do usuário atual (via edges interested_in)
  const myTags = useMemo(() => {
    if (!personId) return [];
    let rows = [];
    try {
      rows = queryAll(
        `SELECT i.id, i.content FROM items i
         JOIN edges e ON e.target_id = i.id
         WHERE e.source_id = ? AND e.relation = 'interested_in'
           AND i.type = 'tag' AND i.deleted_at IS NULL`,
        [personId]
      );
    } catch (err) {
      if (isDbUnavailableError(err)) return [];
      throw err;
    }
    return rows
      .map(r => {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return { id: r.id, name: c.name, description: c.description || '' };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  }, [personId, syncVersion]);

  // Cria tag item se não existe, retorna tagId
  const findOrCreateTag = useCallback((name) => {
    const normalized = normalizeTag(name);
    const tagId = `tag-${normalized}`;
    let existing;
    try {
      existing = queryOne(`SELECT id FROM items WHERE id = ?`, [tagId]);
    } catch (err) {
      if (isDbUnavailableError(err)) return null;
      throw err;
    }
    if (!existing) {
      const now = new Date().toISOString();
      try {
        mutate({
          opType: 'create',
          table: 'items',
          itemId: tagId,
          data: {
            id: tagId,
            type: 'tag',
            creator_id: personId,
            content: { name: name.trim().toLowerCase() },
            created_at: now,
            updated_at: now,
            deleted_at: null,
          },
          authorId: personId,
        });
      } catch (err) {
        if (isDbUnavailableError(err)) return null;
        throw err;
      }
    }
    return tagId;
  }, [personId]);

  const addTag = useCallback((name) => {
    if (!personId || !name.trim()) return;
    const tagId = findOrCreateTag(name);
    if (!tagId) return;

    // Checar se edge já existe
    let existingEdge;
    try {
      existingEdge = queryOne(
        `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = 'interested_in'`,
        [personId, tagId]
      );
    } catch (err) {
      if (isDbUnavailableError(err)) return;
      throw err;
    }
    if (existingEdge) return;

    const edgeId = uuid();
    const now = new Date().toISOString();
    try {
      mutate({
        opType: 'create',
        table: 'edges',
        itemId: edgeId,
        data: {
          id: edgeId,
          source_id: personId,
          target_id: tagId,
          relation: 'interested_in',
          creator_id: personId,
          position: 0,
          created_at: now,
        },
        authorId: personId,
      });
    } catch (err) {
      if (isDbUnavailableError(err)) return;
      throw err;
    }

    bumpSyncVersion();
    schedulePush();
  }, [personId, findOrCreateTag, bumpSyncVersion, schedulePush]);

  const removeTag = useCallback((tagId) => {
    if (!personId) return;
    try {
      mutate({
        opType: 'delete',
        table: 'edges',
        itemId: uuid(),
        data: {
          source_id: personId,
          target_id: tagId,
          relation: 'interested_in',
        },
        authorId: personId,
      });
    } catch (err) {
      if (isDbUnavailableError(err)) return;
      throw err;
    }

    bumpSyncVersion();
    schedulePush();
  }, [personId, bumpSyncVersion, schedulePush]);

  const updateDescription = useCallback((tagId, description) => {
    if (!personId || !tagId) return;
    let row;
    try {
      row = queryOne(
        `SELECT content FROM items WHERE id = ? AND type = 'tag' AND deleted_at IS NULL`,
        [tagId]
      );
    } catch (err) {
      if (isDbUnavailableError(err)) return;
      throw err;
    }
    if (!row) return;

    let currentContent;
    try {
      currentContent = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
    } catch {
      currentContent = {};
    }

    const trimmed = (description || '').trim();
    if (trimmed === (currentContent.description || '')) return;

    const merged = { ...currentContent, description: trimmed };
    const now = new Date().toISOString();
    try {
      mutate({
        opType: 'update',
        table: 'items',
        itemId: tagId,
        data: {
          content: JSON.stringify(merged),
          updated_at: now,
        },
        authorId: personId,
      });
    } catch (err) {
      if (isDbUnavailableError(err)) return;
      throw err;
    }

    bumpSyncVersion();
    schedulePush();
  }, [personId, bumpSyncVersion, schedulePush]);

  const toggleInterest = useCallback((tagId, tagName, add) => {
    if (add) {
      addTag(tagName);
    } else {
      removeTag(tagId);
    }
  }, [addTag, removeTag]);

  return { allTags, myTags, addTag, removeTag, toggleInterest, updateDescription };
}
