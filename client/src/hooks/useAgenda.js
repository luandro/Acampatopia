import { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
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
  const [spaceFilter, setSpaceFilter] = useState([]);
  const [scope, setScope] = useState(0); // 0=todas, 1=interesses, 2=facilito, 3=rodas
  const [topicFilter, setTopicFilter] = useState([]); // tag names
  const [textFilter, setTextFilter] = useState('');
  const [personFilter, setPersonFilter] = useState(null); // { id, name } or null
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

  // IDs das atividades que eu apresento
  const myPresentsIds = useMemo(() => {
    if (!personId) return new Set();
    const rows = queryAll(
      `SELECT target_id FROM edges WHERE source_id = ? AND relation = ?`,
      [personId, Relation.PRESENTS]
    );
    return new Set(rows.map(r => r.target_id));
  }, [personId, version, syncVersion]);

  // IDs das rodas que sou membro
  const myNodeIds = useMemo(() => {
    if (!personId) return new Set();
    const rows = queryAll(
      `SELECT target_id FROM edges WHERE source_id = ? AND relation IN (?, ?)`,
      [personId, Relation.MEMBER_OF, Relation.ADMIN_OF]
    );
    return new Set(rows.map(r => r.target_id));
  }, [personId, version, syncVersion]);

  // Atividades conectadas a rodas (connected_to)
  const activityNodeMap = useMemo(() => {
    if (dayActivities.length === 0) return {};
    const ids = dayActivities.map(a => a.id);
    const placeholders = ids.map(() => '?').join(',');
    const rows = queryAll(
      `SELECT source_id, target_id FROM edges WHERE relation = ? AND (source_id IN (${placeholders}) OR target_id IN (${placeholders}))`,
      [Relation.CONNECTED_TO, ...ids, ...ids]
    );
    const map = {};
    for (const r of rows) {
      const actId = ids.includes(r.source_id) ? r.source_id : r.target_id;
      const nodeId = actId === r.source_id ? r.target_id : r.source_id;
      if (!map[actId]) map[actId] = new Set();
      map[actId].add(nodeId);
    }
    return map;
  }, [dayActivities, version, syncVersion]);

  // Tags por atividade (relates_to)
  const activityTagMap = useMemo(() => {
    if (dayActivities.length === 0) return {};
    const ids = dayActivities.map(a => a.id);
    const placeholders = ids.map(() => '?').join(',');
    const rows = queryAll(
      `SELECT e.source_id, i.content FROM edges e JOIN items i ON i.id = e.target_id WHERE e.relation = ? AND e.source_id IN (${placeholders}) AND i.type = 'tag'`,
      [Relation.RELATES_TO, ...ids]
    );
    const map = {};
    for (const r of rows) {
      try {
        const tc = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        if (!map[r.source_id]) map[r.source_id] = [];
        map[r.source_id].push(tc.name);
      } catch { /* skip */ }
    }
    return map;
  }, [dayActivities, version, syncVersion]);

  // Atividades relacionadas a uma pessoa (presents ou created)
  const personActivityIds = useMemo(() => {
    if (!personFilter) return null;
    const pid = personFilter.id;
    // Activities where the person presents
    const presRows = queryAll(
      `SELECT target_id FROM edges WHERE source_id = ? AND relation = ?`,
      [pid, Relation.PRESENTS]
    );
    // Activities created by the person
    const createdRows = queryAll(
      `SELECT id FROM items WHERE type = 'activity' AND creator_id = ? AND deleted_at IS NULL`,
      [pid]
    );
    const ids = new Set(presRows.map(r => r.target_id));
    for (const r of createdRows) ids.add(r.id);
    return ids;
  }, [personFilter, version, syncVersion]);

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
    // Scope: 1=interesses, 2=facilito, 3=rodas
    if (scope === 1) result = result.filter(a => a.isMine);
    if (scope === 2) result = result.filter(a => myPresentsIds.has(a.id));
    if (scope === 3) result = result.filter(a => {
      const nodes = activityNodeMap[a.id];
      return nodes && [...nodes].some(nid => myNodeIds.has(nid));
    });
    // Space (by name or id)
    if (spaceFilter.length > 0) result = result.filter(a => spaceFilter.includes(a.spaceName) || spaceFilter.includes(a.space_id));
    // Topics
    if (topicFilter.length > 0) result = result.filter(a => {
      const tags = activityTagMap[a.id] || [];
      return topicFilter.some(t => tags.includes(t));
    });
    // Text search
    if (textFilter) {
      const q = textFilter.toLowerCase();
      result = result.filter(a => a.title?.toLowerCase().includes(q) || a.description?.toLowerCase().includes(q));
    }
    // Person filter (presenter or creator)
    if (personActivityIds) {
      result = result.filter(a => personActivityIds.has(a.id));
    }
    return result;
  }, [activities, spaceFilter, scope, myPresentsIds, myNodeIds, activityNodeMap, topicFilter, activityTagMap, textFilter, personActivityIds]);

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

  const futureSpaceNameMap = useMemo(() => buildSpaceNameMap(futureDaysActivities), [futureDaysActivities]);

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

    if (todayUpcoming.length >= 3) return todayUpcoming.slice(0, 3);

    // Preencher com dias futuros
    const remaining = 3 - todayUpcoming.length;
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
        const spaceName = c.space_id ? (futureSpaceNameMap[c.space_id] || null) : null;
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
  }, [todayProcessed, futureDaysActivities, myInterestIds, futureSpaceNameMap]);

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
    spaceFilter,
    setSpaceFilter,
    scope,
    setScope,
    topicFilter,
    setTopicFilter,
    textFilter,
    setTextFilter,
    personFilter,
    setPersonFilter,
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
  const { t } = useTranslation(['agenda', 'common']);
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
        participants.push({ id: p.id, name: pc.name || t('common:fallback.unnamed'), avatar_emoji: pc.avatar_emoji || undefined });
      } catch {
        participants.push({ id: p.id, name: t('common:fallback.unnamed'), avatar_emoji: undefined });
      }
    }

    // Meu interesse
    const isMine = personId
      ? !!queryOne(`SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?`, [personId, activityId, Relation.INTERESTED_IN])
      : false;

    // Apresentadores
    const presenterRows = queryAll(
      `SELECT i.id, i.content FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = ?
       WHERE i.type = 'person' AND i.deleted_at IS NULL`,
      [activityId, Relation.PRESENTS]
    );
    const presenters = [];
    for (const pr of presenterRows) {
      try {
        const pc = typeof pr.content === 'string' ? JSON.parse(pr.content) : pr.content;
        presenters.push({ id: pr.id, name: pc.name || t('common:fallback.unnamed'), avatar_emoji: pc.avatar_emoji || undefined });
      } catch {
        presenters.push({ id: pr.id, name: t('common:fallback.unnamed'), avatar_emoji: undefined });
      }
    }

    // Creator info
    const creatorId = row.creator_id;
    let creatorName = null;
    if (creatorId) {
      const creatorRow = queryOne(`SELECT content FROM items WHERE id = ? AND type = 'person'`, [creatorId]);
      if (creatorRow) {
        try {
          const cc = typeof creatorRow.content === 'string' ? JSON.parse(creatorRow.content) : creatorRow.content;
          creatorName = cc.name || null;
        } catch { /* skip */ }
      }
    }

    // Permissions
    const isCreator = !!personId && creatorId === personId;
    const isPresenter = !!personId && presenters.some(p => p.id === personId);
    const canEdit = isCreator || isPresenter;

    // Rodas relacionadas
    const relatedNodeRows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON (e.source_id = i.id AND e.target_id = ?) OR (e.target_id = i.id AND e.source_id = ?)
       WHERE i.type = 'node' AND e.relation = ? AND i.deleted_at IS NULL`,
      [activityId, activityId, 'connected_to']
    );
    const relatedNodeIds = [...new Set(relatedNodeRows.map((n) => n.id))];
    const tagsByNode = {};
    if (relatedNodeIds.length > 0) {
      const placeholders = relatedNodeIds.map(() => '?').join(',');
      const nodeTagRows = queryAll(
        `SELECT e.source_id AS node_id, i.content AS tag_content
         FROM edges e
         JOIN items i ON i.id = e.target_id
         WHERE e.relation = ?
           AND e.source_id IN (${placeholders})
           AND i.type = 'tag'
           AND i.deleted_at IS NULL`,
        [Relation.RELATES_TO, ...relatedNodeIds]
      );

      for (const row of nodeTagRows) {
        try {
          const tc = typeof row.tag_content === 'string' ? JSON.parse(row.tag_content) : row.tag_content;
          const name = tc.name;
          if (!name) continue;
          if (!tagsByNode[row.node_id]) tagsByNode[row.node_id] = [];
          if (!tagsByNode[row.node_id].includes(name)) tagsByNode[row.node_id].push(name);
        } catch { /* skip */ }
      }
    }

    const relatedNodes = [];
    for (const n of relatedNodeRows) {
      try {
        const nc = typeof n.content === 'string' ? JSON.parse(n.content) : n.content;
        const tags = tagsByNode[n.id] || [];
        relatedNodes.push({ id: n.id, emoji: nc.emoji, title: nc.title, description: nc.description, tags });
      } catch {
        relatedNodes.push({ id: n.id, emoji: undefined, title: t('common:fallback.unnamed'), description: '', tags: [] });
      }
    }

    // Tags da atividade (relates_to → tag)
    const actTagRows = queryAll(
      `SELECT i.id, i.content FROM items i JOIN edges e ON e.target_id = i.id
       WHERE e.source_id = ? AND e.relation = ? AND i.type = 'tag' AND i.deleted_at IS NULL`,
      [activityId, Relation.RELATES_TO]
    );
    const tags = [];
    for (const r of actTagRows) {
      try {
        const tc = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        tags.push({ id: r.id, name: tc.name });
      } catch { /* skip */ }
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
      tags,
      canEdit,
      creatorId,
      creatorName,
      presenters,
    };
  }, [activityId, personId, version, syncVersion, t]);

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
