import { useState, useMemo, useCallback } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { Days, DayLabels, TodayKey } from 'shared/types.js';
import { Relation } from 'shared/relations.js';

function getNowMinutes() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

/**
 * Calcula status temporal de uma atividade comparando com hora real.
 * Só aplica past/now/future no dia de hoje — dias passados são all past, futuros all future.
 */
function getActivityStatus(content, dayKey) {
  const dayIdx = Days.indexOf(dayKey);
  const todayIdx = Days.indexOf(TodayKey);

  if (dayIdx < todayIdx) return 'past';
  if (dayIdx > todayIdx) return 'future';

  // Dia de hoje — comparar horário
  const nowMinutes = getNowMinutes();
  const [sh, sm] = (content.time_start || '00:00').split(':').map(Number);
  const [eh, em] = (content.time_end || '23:59').split(':').map(Number);
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;

  if (nowMinutes >= endMin) return 'past';
  if (nowMinutes >= startMin && nowMinutes < endMin) return 'now';
  return 'future';
}

/**
 * Batch resolve space names from a list of activities.
 * Returns a map: spaceId → spaceName
 */
function buildSpaceNameMap(activities) {
  const spaceIds = [...new Set(
    activities
      .map(a => {
        try {
          const c = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
          return c.space_id;
        } catch { return null; }
      })
      .filter(Boolean)
  )];
  if (spaceIds.length === 0) return {};
  const placeholders = spaceIds.map(() => '?').join(',');
  const rows = queryAll(`SELECT id, content FROM items WHERE id IN (${placeholders})`, spaceIds);
  const map = {};
  for (const r of rows) {
    try {
      const sc = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
      map[r.id] = sc.name || null;
    } catch {
      map[r.id] = null;
    }
  }
  return map;
}

/**
 * Process raw activity rows into enriched objects.
 */
function processActivities(rows, dayKey, myInterestIds, interestCounts, spaceNameMap) {
  const result = [];
  for (const act of rows) {
    try {
      const content = typeof act.content === 'string' ? JSON.parse(act.content) : act.content;
      const status = getActivityStatus(content, dayKey);
      const isMine = myInterestIds.has(act.id);
      const count = interestCounts[act.id] || 0;
      const spaceName = content.space_id ? (spaceNameMap[content.space_id] || null) : null;

      result.push({
        id: act.id,
        title: content.title,
        description: content.description,
        time_start: content.time_start,
        time_end: content.time_end,
        day: content.day,
        space_id: content.space_id,
        spaceName,
        status,
        isMine,
        interestCount: count,
      });
    } catch (err) {
      console.warn('[useAgenda] content corrompido, pulando atividade', act.id, err);
    }
  }
  return result;
}

export function useAgenda() {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();

  const [selectedDay, setSelectedDay] = useState(TodayKey);
  const [onlyMine, setOnlyMine] = useState(false);
  const [spaceFilter, setSpaceFilter] = useState(null);
  const [version, setVersion] = useState(0); // bump to re-query after mutations

  // Todas atividades do dia selecionado
  const dayActivities = useMemo(() => {
    return queryAll(
      `SELECT * FROM items WHERE type = 'activity' AND json_extract(content, '$.day') = ? AND deleted_at IS NULL ORDER BY json_extract(content, '$.time_start')`,
      [selectedDay]
    );
  }, [selectedDay, version, syncVersion]);

  // IDs das atividades que o user tem interesse
  const myInterestIds = useMemo(() => {
    if (!personId) return new Set();
    const rows = queryAll(
      `SELECT target_id FROM edges WHERE source_id = ? AND relation = ?`,
      [personId, Relation.INTERESTED_IN]
    );
    return new Set(rows.map(r => r.target_id));
  }, [personId, version, syncVersion]);

  // T8: Batch interest counts
  const interestCounts = useMemo(() => {
    if (dayActivities.length === 0) return {};
    const ids = dayActivities.map(a => a.id);
    const placeholders = ids.map(() => '?').join(',');
    const rows = queryAll(
      `SELECT target_id, COUNT(*) AS n FROM edges WHERE target_id IN (${placeholders}) AND relation = ? GROUP BY target_id`,
      [...ids, Relation.INTERESTED_IN]
    );
    const counts = {};
    for (const r of rows) {
      counts[r.target_id] = r.n;
    }
    return counts;
  }, [dayActivities, version, syncVersion]);

  // Lista de espaços (para dropdown do filtro)
  const spaces = useMemo(() => {
    return queryAll(`SELECT * FROM items WHERE type = 'space' AND deleted_at IS NULL`);
  }, [version, syncVersion]);

  // T8: Batch space name map for selected day
  const spaceNameMap = useMemo(() => {
    return buildSpaceNameMap(dayActivities);
  }, [dayActivities]);

  // Atividades processadas com status, interesse, etc.
  const activities = useMemo(() => {
    return processActivities(dayActivities, selectedDay, myInterestIds, interestCounts, spaceNameMap);
  }, [dayActivities, selectedDay, myInterestIds, interestCounts, spaceNameMap]);

  // Aplicar filtros
  const filtered = useMemo(() => {
    let result = activities;
    if (onlyMine) result = result.filter(a => a.isMine);
    if (spaceFilter) result = result.filter(a => a.space_id === spaceFilter);
    return result;
  }, [activities, onlyMine, spaceFilter]);

  // T7: Atividades de hoje (independente do dia selecionado)
  const todayActivities = useMemo(() => {
    if (selectedDay === TodayKey) return dayActivities;
    return queryAll(
      `SELECT * FROM items WHERE type = 'activity' AND json_extract(content, '$.day') = ? AND deleted_at IS NULL ORDER BY json_extract(content, '$.time_start')`,
      [TodayKey]
    );
  }, [selectedDay, dayActivities, version, syncVersion]);

  // T8: Batch interest counts for today (reuse if same day)
  const todayInterestCounts = useMemo(() => {
    if (selectedDay === TodayKey) return interestCounts;
    if (todayActivities.length === 0) return {};
    const ids = todayActivities.map(a => a.id);
    const placeholders = ids.map(() => '?').join(',');
    const rows = queryAll(
      `SELECT target_id, COUNT(*) AS n FROM edges WHERE target_id IN (${placeholders}) AND relation = ? GROUP BY target_id`,
      [...ids, Relation.INTERESTED_IN]
    );
    const counts = {};
    for (const r of rows) {
      counts[r.target_id] = r.n;
    }
    return counts;
  }, [selectedDay, todayActivities, interestCounts, version, syncVersion]);

  // T8: Batch space names for today
  const todaySpaceNameMap = useMemo(() => {
    if (selectedDay === TodayKey) return spaceNameMap;
    return buildSpaceNameMap(todayActivities);
  }, [selectedDay, todayActivities, spaceNameMap]);

  // T7: Processed today activities
  const todayProcessed = useMemo(() => {
    if (selectedDay === TodayKey) return activities;
    return processActivities(todayActivities, TodayKey, myInterestIds, todayInterestCounts, todaySpaceNameMap);
  }, [selectedDay, activities, todayActivities, myInterestIds, todayInterestCounts, todaySpaceNameMap]);

  // T7: Atividades acontecendo agora com interesse do usuário (sempre de hoje)
  const nowActivities = useMemo(() => {
    return todayProcessed
      .filter(a => a.status === 'now' && a.isMine)
      .map(a => ({ id: a.id, title: a.title, loc: a.spaceName }));
  }, [todayProcessed]);

  // Atividades de dias futuros (para banner próximas cross-day)
  const futureDaysActivities = useMemo(() => {
    const todayIdx = Days.indexOf(TodayKey);
    const futureDays = Days.slice(todayIdx + 1);
    if (futureDays.length === 0) return [];
    const placeholders = futureDays.map(() => '?').join(',');
    const rows = queryAll(
      `SELECT * FROM items WHERE type = 'activity' AND json_extract(content, '$.day') IN (${placeholders}) AND deleted_at IS NULL`,
      futureDays
    );
    // Ordenar por dia cronológico, depois por horário
    rows.sort((a, b) => {
      try {
        const ca = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
        const cb = typeof b.content === 'string' ? JSON.parse(b.content) : b.content;
        const dayDiff = Days.indexOf(ca.day) - Days.indexOf(cb.day);
        if (dayDiff !== 0) return dayDiff;
        return (ca.time_start || '00:00').localeCompare(cb.time_start || '00:00');
      } catch { return 0; }
    });
    return rows;
  }, [syncVersion, version]);

  // Próximas atividades com interesse: hoje + dias futuros
  const upcomingActivities = useMemo(() => {
    const nowMin = getNowMinutes();
    const todayIdx = Days.indexOf(TodayKey);

    // Hoje: atividades futuras de interesse
    const todayUpcoming = todayProcessed
      .filter(a => a.status === 'future' && a.isMine)
      .map(a => {
        const [sh, sm] = (a.time_start || '00:00').split(':').map(Number);
        const startMin = sh * 60 + sm;
        return { id: a.id, title: a.title, time: a.time_start, loc: a.spaceName, mins: startMin - nowMin, dayLabel: null };
      });

    if (todayUpcoming.length >= 4) return todayUpcoming.slice(0, 4);

    // Preencher com dias futuros
    const remaining = 4 - todayUpcoming.length;
    const futureUpcoming = [];
    for (const row of futureDaysActivities) {
      if (!myInterestIds.has(row.id)) continue;
      if (futureUpcoming.length >= remaining) break;
      try {
        const c = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
        const dayIdx = Days.indexOf(c.day);
        const daysAway = dayIdx - todayIdx;
        const [sh, sm] = (c.time_start || '00:00').split(':').map(Number);
        const targetMin = sh * 60 + sm;
        const minsAway = daysAway * 24 * 60 + targetMin - nowMin;
        let spaceName = null;
        if (c.space_id) {
          const sp = queryOne(`SELECT content FROM items WHERE id = ?`, [c.space_id]);
          if (sp) {
            try {
              const sc = typeof sp.content === 'string' ? JSON.parse(sp.content) : sp.content;
              spaceName = sc.name || null;
            } catch { /* skip */ }
          }
        }
        futureUpcoming.push({
          id: row.id,
          title: c.title,
          time: c.time_start,
          loc: spaceName,
          mins: minsAway,
          dayLabel: DayLabels[c.day]?.short || c.day,
        });
      } catch { /* skip corrupted */ }
    }

    return [...todayUpcoming, ...futureUpcoming];
  }, [todayProcessed, futureDaysActivities, myInterestIds]);

  // Toggle interesse
  const toggleInterest = useCallback((activityId) => {
    if (!personId) return;

    const existing = queryOne(
      `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?`,
      [personId, activityId, Relation.INTERESTED_IN]
    );

    if (existing) {
      mutate({
        opType: 'delete',
        table: 'edges',
        itemId: existing.id,
        data: { source_id: personId, target_id: activityId, relation: Relation.INTERESTED_IN },
        authorId: personId,
      });
    } else {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      mutate({
        opType: 'create',
        table: 'edges',
        itemId: id,
        data: {
          id,
          source_id: personId,
          target_id: activityId,
          relation: Relation.INTERESTED_IN,
          creator_id: personId,
          position: 0,
          created_at: now,
        },
        authorId: personId,
      });
    }

    setVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
  }, [personId, schedulePush, bumpSyncVersion]);

  return {
    // State
    selectedDay,
    setSelectedDay,
    onlyMine,
    setOnlyMine,
    spaceFilter,
    setSpaceFilter,
    // Data
    activities: filtered,
    allDayCount: activities.length,
    spaces,
    nowActivities,
    upcomingActivities,
    // Actions
    toggleInterest,
    dayLabel: DayLabels[selectedDay],
  };
}

/**
 * Hook para tela de detalhe de uma atividade.
 */
export function useAtividade(activityId) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [version, setVersion] = useState(0);

  const activity = useMemo(() => {
    if (!activityId) return null;
    const row = queryOne(`SELECT * FROM items WHERE id = ?`, [activityId]);
    if (!row) return null;

    let content;
    try {
      content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
    } catch (err) {
      console.warn('[useAtividade] content corrompido', activityId, err);
      return null;
    }

    // Espaço
    let spaceName = null;
    if (content.space_id) {
      const space = queryOne(`SELECT content FROM items WHERE id = ?`, [content.space_id]);
      if (space) {
        try {
          const sc = typeof space.content === 'string' ? JSON.parse(space.content) : space.content;
          spaceName = sc.name;
        } catch { /* skip */ }
      }
    }

    // Interessados
    const interested = queryAll(
      `SELECT i.id, i.content FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = ?
       WHERE i.type = 'person'`,
      [activityId, Relation.INTERESTED_IN]
    );
    const participants = [];
    for (const p of interested) {
      try {
        const pc = typeof p.content === 'string' ? JSON.parse(p.content) : p.content;
        participants.push({ id: p.id, name: pc.name || 'Sem nome', avatar_emoji: pc.avatar_emoji || undefined });
      } catch {
        participants.push({ id: p.id, name: 'Sem nome', avatar_emoji: undefined });
      }
    }

    // Meu interesse
    const isMine = personId
      ? !!queryOne(`SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?`, [personId, activityId, Relation.INTERESTED_IN])
      : false;

    // Rodas relacionadas
    const relatedNodeRows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON (e.source_id = i.id AND e.target_id = ?) OR (e.target_id = i.id AND e.source_id = ?)
       WHERE i.type = 'node' AND e.relation = ? AND i.deleted_at IS NULL`,
      [activityId, activityId, 'connected_to']
    );
    const relatedNodes = [];
    for (const n of relatedNodeRows) {
      try {
        const nc = typeof n.content === 'string' ? JSON.parse(n.content) : n.content;
        relatedNodes.push({ id: n.id, emoji: nc.emoji, title: nc.title, description: nc.description });
      } catch {
        relatedNodes.push({ id: n.id, emoji: undefined, title: 'Sem nome', description: '' });
      }
    }

    const dayLabel = DayLabels[content.day];

    return {
      id: row.id,
      title: content.title,
      description: content.description,
      time_start: content.time_start,
      time_end: content.time_end,
      day: content.day,
      dayLabel: dayLabel?.full || content.day,
      spaceName,
      space_id: content.space_id,
      isMine,
      participants,
      interestCount: participants.length,
      relatedNodes,
    };
  }, [activityId, personId, version, syncVersion]);

  const toggleInterest = useCallback(() => {
    if (!personId || !activityId) return;

    const existing = queryOne(
      `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?`,
      [personId, activityId, Relation.INTERESTED_IN]
    );

    if (existing) {
      mutate({
        opType: 'delete',
        table: 'edges',
        itemId: existing.id,
        data: { source_id: personId, target_id: activityId, relation: Relation.INTERESTED_IN },
        authorId: personId,
      });
    } else {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      mutate({
        opType: 'create',
        table: 'edges',
        itemId: id,
        data: {
          id,
          source_id: personId,
          target_id: activityId,
          relation: Relation.INTERESTED_IN,
          creator_id: personId,
          position: 0,
          created_at: now,
        },
        authorId: personId,
      });
    }

    setVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
  }, [personId, activityId, schedulePush, bumpSyncVersion]);

  return { activity, toggleInterest };
}
