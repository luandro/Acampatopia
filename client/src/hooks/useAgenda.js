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
function getActivityStatus(activity, selectedDay) {
  const content = typeof activity.content === 'string' ? JSON.parse(activity.content) : activity.content;

  const dayIdx = Days.indexOf(selectedDay);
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
    const rows = queryAll(
      `SELECT * FROM items WHERE type = 'activity' AND json_extract(content, '$.day') = ? AND deleted_at IS NULL ORDER BY json_extract(content, '$.time_start')`,
      [selectedDay]
    );
    return rows;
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

  // Contagem de interessados por atividade
  const interestCounts = useMemo(() => {
    const counts = {};
    for (const act of dayActivities) {
      const row = queryOne(
        `SELECT COUNT(*) AS n FROM edges WHERE target_id = ? AND relation = ?`,
        [act.id, Relation.INTERESTED_IN]
      );
      counts[act.id] = row?.n || 0;
    }
    return counts;
  }, [dayActivities, version, syncVersion]);

  // Lista de espaços (para dropdown do filtro)
  const spaces = useMemo(() => {
    return queryAll(`SELECT * FROM items WHERE type = 'space' AND deleted_at IS NULL`);
  }, [version, syncVersion]);

  // Atividades processadas com status, interesse, etc.
  const activities = useMemo(() => {
    return dayActivities.map(act => {
      const content = typeof act.content === 'string' ? JSON.parse(act.content) : act.content;
      const status = getActivityStatus(act, selectedDay);
      const isMine = myInterestIds.has(act.id);
      const count = interestCounts[act.id] || 0;

      // Resolver nome do espaço
      let spaceName = null;
      if (content.space_id) {
        const space = queryOne(`SELECT content FROM items WHERE id = ?`, [content.space_id]);
        if (space) {
          const sc = typeof space.content === 'string' ? JSON.parse(space.content) : space.content;
          spaceName = sc.name;
        }
      }

      return {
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
      };
    });
  }, [dayActivities, myInterestIds, interestCounts]);

  // Aplicar filtros
  const filtered = useMemo(() => {
    let result = activities;
    if (onlyMine) result = result.filter(a => a.isMine);
    if (spaceFilter) result = result.filter(a => a.space_id === spaceFilter);
    return result;
  }, [activities, onlyMine, spaceFilter]);

  // Próxima atividade na minha agenda (qualquer dia, future/now, com interesse)
  const nextUp = useMemo(() => {
    if (!personId) return null;

    // Buscar todas atividades em que tenho interesse
    const rows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON e.target_id = i.id AND e.source_id = ? AND e.relation = ?
       WHERE i.type = 'activity' AND i.deleted_at IS NULL`,
      [personId, Relation.INTERESTED_IN]
    );

    const dayOrder = {};
    Days.forEach((d, i) => { dayOrder[d] = i; });

    const currentDayIdx = dayOrder[TodayKey] ?? 0;
    const nowMinutes = getNowMinutes();

    // Ordenar cronologicamente (por posição real do dia, depois por horário)
    rows.sort((a, b) => {
      const ca = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
      const cb = typeof b.content === 'string' ? JSON.parse(b.content) : b.content;
      const dA = dayOrder[ca.day] ?? 0;
      const dB = dayOrder[cb.day] ?? 0;
      if (dA !== dB) return dA - dB;
      return (ca.time_start || '00:00').localeCompare(cb.time_start || '00:00');
    });

    for (const row of rows) {
      const c = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
      const dIdx = dayOrder[c.day] ?? 0;
      if (dIdx < currentDayIdx) continue;

      const [sh, sm] = (c.time_start || '00:00').split(':').map(Number);
      const startMin = sh * 60 + sm;

      if (dIdx === currentDayIdx && startMin <= nowMinutes) continue;

      // Resolver espaço
      let spaceName = null;
      if (c.space_id) {
        const space = queryOne(`SELECT content FROM items WHERE id = ?`, [c.space_id]);
        if (space) {
          const sc = typeof space.content === 'string' ? JSON.parse(space.content) : space.content;
          spaceName = sc.name;
        }
      }

      // Minutos até o início
      let minutesUntil = 0;
      if (dIdx === currentDayIdx) {
        minutesUntil = startMin - nowMinutes;
      } else {
        minutesUntil = (dIdx - currentDayIdx) * 24 * 60 + startMin - nowMinutes;
      }

      return {
        id: row.id,
        title: c.title,
        spaceName,
        minutesUntil,
      };
    }
    return null;
  }, [personId, selectedDay, version, syncVersion]);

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
    nextUp,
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

    const content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;

    // Espaço
    let spaceName = null;
    if (content.space_id) {
      const space = queryOne(`SELECT content FROM items WHERE id = ?`, [content.space_id]);
      if (space) {
        const sc = typeof space.content === 'string' ? JSON.parse(space.content) : space.content;
        spaceName = sc.name;
      }
    }

    // Interessados
    const interested = queryAll(
      `SELECT i.id, i.content FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = ?
       WHERE i.type = 'person'`,
      [activityId, Relation.INTERESTED_IN]
    );
    const participants = interested.map(p => {
      const pc = typeof p.content === 'string' ? JSON.parse(p.content) : p.content;
      return { id: p.id, name: pc.name || 'Sem nome' };
    });

    // Meu interesse
    const isMine = personId
      ? !!queryOne(`SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?`, [personId, activityId, Relation.INTERESTED_IN])
      : false;

    // Rodas relacionadas
    const relatedNodes = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON (e.source_id = i.id AND e.target_id = ?) OR (e.target_id = i.id AND e.source_id = ?)
       WHERE i.type = 'node' AND e.relation = ? AND i.deleted_at IS NULL`,
      [activityId, activityId, 'connected_to']
    ).map(n => {
      const nc = typeof n.content === 'string' ? JSON.parse(n.content) : n.content;
      return { id: n.id, emoji: nc.emoji, title: nc.title, description: nc.description };
    });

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
