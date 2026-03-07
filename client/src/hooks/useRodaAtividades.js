import { useMemo, useState, useCallback } from 'react';
import i18next from 'i18next';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';
import { Days, DayLabels } from 'shared/types.js';

function parseItemContent(raw, fallback = {}) {
  if (raw == null) return fallback;
  if (typeof raw === 'string') return JSON.parse(raw);
  return raw;
}

function mapActivities(parsedRows, interestById, spaceById) {
  return parsedRows.map(({ row: r, content: c }) => {
    const dayLabel = DayLabels[c.day];
    return {
      id: r.id,
      title: c.title || i18next.t('common:fallback.untitled'),
      day: c.day,
      dayLabel: dayLabel?.short || c.day,
      timeStart: c.time_start || '',
      timeEnd: c.time_end || '',
      spaceName: c.space_id ? (spaceById[c.space_id] || i18next.t('common:fallback.noLocation')) : i18next.t('common:fallback.noLocation'),
      interestedCount: interestById[r.id] || 0,
    };
  });
}

export function useRodaAtividades(nodeId, { canView = false, canWrite = false, skip = false } = {}) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);

  const { activities, availableActivities } = useMemo(() => {
    if (!nodeId || !canView || skip) return { activities: [], availableActivities: [] };

    const connectedRows = queryAll(
      `SELECT i.*
       FROM items i
       JOIN edges e ON e.target_id = i.id AND e.source_id = ? AND e.relation = 'connected_to'
       WHERE i.type = 'activity'
         AND i.deleted_at IS NULL
       ORDER BY i.created_at ASC`,
      [nodeId]
    );

    const availableRows = queryAll(
      `SELECT i.*
       FROM items i
       WHERE i.type = 'activity'
         AND i.deleted_at IS NULL
         AND i.id NOT IN (
           SELECT target_id
           FROM edges
           WHERE source_id = ? AND relation = 'connected_to'
         )
       ORDER BY i.created_at ASC`,
      [nodeId]
    );

    const connectedParsedRows = [];
    for (const r of connectedRows) {
      try {
        const parsed = parseItemContent(r.content, {});
        const content = parsed && typeof parsed === 'object' ? parsed : {};
        connectedParsedRows.push({ row: r, content });
      } catch (err) {
        console.warn('[useRodaAtividades] content corrompido, pulando atividade conectada', r.id, err);
      }
    }

    const availableParsedRows = [];
    for (const r of availableRows) {
      try {
        const parsed = parseItemContent(r.content, {});
        const content = parsed && typeof parsed === 'object' ? parsed : {};
        availableParsedRows.push({ row: r, content });
      } catch (err) {
        console.warn('[useRodaAtividades] content corrompido, pulando atividade disponível', r.id, err);
      }
    }

    availableParsedRows.sort((a, b) => {
      const da = Days.indexOf(a.content.day);
      const db = Days.indexOf(b.content.day);
      if (da !== db) return da - db;
      return (a.content.time_start || '').localeCompare(b.content.time_start || '');
    });

    const allParsedRows = [...connectedParsedRows, ...availableParsedRows];
    if (allParsedRows.length === 0) return { activities: [], availableActivities: [] };

    const ids = [...new Set(allParsedRows.map(({ row }) => row.id))];
    const placeholders = ids.map(() => '?').join(',');
    const interestRows = queryAll(
      `SELECT target_id, COUNT(*) AS n
       FROM edges
       WHERE relation = 'interested_in'
         AND target_id IN (${placeholders})
       GROUP BY target_id`,
      ids
    );
    const interestById = {};
    for (const r of interestRows) interestById[r.target_id] = r.n;

    const spaceIds = [...new Set(allParsedRows.map(({ content }) => content.space_id).filter(Boolean))];
    const spaceById = {};
    if (spaceIds.length > 0) {
      const p = spaceIds.map(() => '?').join(',');
      const spaceRows = queryAll(
        `SELECT id, content FROM items WHERE type = 'space' AND id IN (${p})`,
        spaceIds
      );
      for (const s of spaceRows) {
        try {
          const parsed = parseItemContent(s.content, {});
          const sc = parsed && typeof parsed === 'object' ? parsed : {};
          spaceById[s.id] = sc.name || i18next.t('common:fallback.noLocation');
        } catch (err) {
          console.warn('[useRodaAtividades] content corrompido em space, pulando', s.id, err);
        }
      }
    }

    return {
      activities: mapActivities(connectedParsedRows, interestById, spaceById),
      availableActivities: mapActivities(availableParsedRows, interestById, spaceById),
    };
  }, [nodeId, canView, skip, syncVersion, localVersion]);

  const connectActivity = useCallback((activityId) => {
    if (!personId || !nodeId || !activityId) return { ok: false, reason: 'invalid' };
    if (!canWrite) return { ok: false, reason: 'forbidden' };

    const activity = queryOne(
      `SELECT id
       FROM items
       WHERE id = ? AND type = 'activity' AND deleted_at IS NULL`,
      [activityId]
    );
    if (!activity) return { ok: false, reason: 'activity-not-found' };

    const existing = queryOne(
      `SELECT id
       FROM edges
       WHERE source_id = ? AND target_id = ? AND relation = 'connected_to'
       LIMIT 1`,
      [nodeId, activityId]
    );
    if (existing) return { ok: true, alreadyConnected: true };

    const now = new Date().toISOString();
    const edgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: edgeId,
      data: {
        id: edgeId,
        source_id: nodeId,
        target_id: activityId,
        relation: Relation.CONNECTED_TO,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    setLocalVersion((v) => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true };
  }, [personId, nodeId, canWrite, schedulePush, bumpSyncVersion]);

  const disconnectActivity = useCallback((activityId) => {
    if (!personId || !nodeId || !activityId) return { ok: false, reason: 'invalid' };
    if (!canWrite) return { ok: false, reason: 'forbidden' };

    const existing = queryOne(
      `SELECT id
       FROM edges
       WHERE source_id = ? AND target_id = ? AND relation = 'connected_to'
       LIMIT 1`,
      [nodeId, activityId]
    );
    if (!existing) return { ok: true };

    mutate({
      opType: 'delete',
      table: 'edges',
      itemId: existing.id,
      data: {
        source_id: nodeId,
        target_id: activityId,
        relation: Relation.CONNECTED_TO,
      },
      authorId: personId,
    });

    setLocalVersion((v) => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true };
  }, [personId, nodeId, canWrite, schedulePush, bumpSyncVersion]);

  return { activities, availableActivities, connectActivity, disconnectActivity };
}
