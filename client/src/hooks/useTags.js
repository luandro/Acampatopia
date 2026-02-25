import { useMemo, useCallback } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { normalizeTag } from 'shared/normalize.js';

export function useTags() {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, bumpSyncVersion, schedulePush } = useSyncContext();

  // Todas as tags existentes
  const allTags = useMemo(() => {
    const rows = queryAll(
      `SELECT id, content FROM items WHERE type = 'tag' AND deleted_at IS NULL`
    );
    return rows
      .map(r => {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return { id: r.id, name: c.name };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  }, [syncVersion]);

  // Tags do usuário atual (via edges interested_in)
  const myTags = useMemo(() => {
    if (!personId) return [];
    const rows = queryAll(
      `SELECT i.id, i.content FROM items i
       JOIN edges e ON e.target_id = i.id
       WHERE e.source_id = ? AND e.relation = 'interested_in'
         AND i.type = 'tag' AND i.deleted_at IS NULL`,
      [personId]
    );
    return rows
      .map(r => {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return { id: r.id, name: c.name };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  }, [personId, syncVersion]);

  // Cria tag item se não existe, retorna tagId
  const findOrCreateTag = useCallback((name) => {
    const normalized = normalizeTag(name);
    const tagId = `tag-${normalized}`;
    const existing = queryOne(`SELECT id FROM items WHERE id = ?`, [tagId]);
    if (!existing) {
      const now = new Date().toISOString();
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
    }
    return tagId;
  }, [personId]);

  const addTag = useCallback((name) => {
    if (!personId || !name.trim()) return;
    const tagId = findOrCreateTag(name);

    // Checar se edge já existe
    const existingEdge = queryOne(
      `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = 'interested_in'`,
      [personId, tagId]
    );
    if (existingEdge) return;

    const edgeId = uuid();
    const now = new Date().toISOString();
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

    bumpSyncVersion();
    schedulePush();
  }, [personId, findOrCreateTag, bumpSyncVersion, schedulePush]);

  const removeTag = useCallback((tagId) => {
    if (!personId) return;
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

    bumpSyncVersion();
    schedulePush();
  }, [personId, bumpSyncVersion, schedulePush]);

  return { allTags, myTags, addTag, removeTag };
}
