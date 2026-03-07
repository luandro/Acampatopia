import { useMemo, useState, useCallback } from 'react';
import i18next from 'i18next';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';

export function useRodaLinks(nodeId, { canView = false, canWrite = false, skip = false } = {}) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);

  const links = useMemo(() => {
    if (!nodeId || !canView || skip) return [];

    const rows = queryAll(
      `SELECT i.*
       FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = 'child_of'
       WHERE i.type = 'link'
         AND i.deleted_at IS NULL
       ORDER BY i.created_at DESC`,
      [nodeId]
    );

    const parsedRows = [];
    for (const r of rows) {
      try {
        const parsed = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        const c = parsed && typeof parsed === 'object' ? parsed : {};
        parsedRows.push({
          id: r.id,
          title: c.title || c.url || i18next.t('common:fallback.untitled'),
          url: c.url || '',
          description: c.description || '',
          creatorId: r.creator_id,
          createdAt: r.created_at,
        });
      } catch (err) {
        console.warn('[useRodaLinks] content corrompido, pulando link', r.id, err);
      }
    }
    return parsedRows;
  }, [nodeId, canView, skip, syncVersion, localVersion]);

  const addLink = useCallback(({ url, title, description }) => {
    if (!personId || !nodeId) return { ok: false, reason: 'invalid' };
    if (!canWrite) return { ok: false, reason: 'forbidden' };
    if (!url?.trim()) return { ok: false, reason: 'url-required' };

    const now = new Date().toISOString();
    const linkId = uuid();

    mutate({
      opType: 'create',
      table: 'items',
      itemId: linkId,
      data: {
        id: linkId,
        type: 'link',
        creator_id: personId,
        content: JSON.stringify({
          url: url.trim(),
          title: title?.trim() || url.trim(),
          description: description?.trim() || '',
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
        source_id: linkId,
        target_id: nodeId,
        relation: Relation.CHILD_OF,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true, linkId };
  }, [personId, nodeId, canWrite, schedulePush, bumpSyncVersion]);

  return { links, addLink };
}
