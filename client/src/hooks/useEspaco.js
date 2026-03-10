import { useMemo } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { hydratePosts } from '../db/hydratePosts.js';
import { Relation } from 'shared/relations.js';
import { Days, TodayKey } from 'shared/types.js';

/**
 * Hook para a página de detalhe de um espaço.
 * Retorna info do espaço, atividades nele e posts que o referenciam.
 */
export function useEspaco(spaceId) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion } = useSyncContext();

  const space = useMemo(() => {
    if (!spaceId) return null;
    const row = queryOne(
      `SELECT * FROM items WHERE id = ? AND type = 'space' AND deleted_at IS NULL`,
      [spaceId]
    );
    if (!row) return null;
    try {
      const content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
      return {
        id: row.id,
        name: content.name || '',
        description: content.description || '',
        x: content.x,
        y: content.y,
      };
    } catch {
      return null;
    }
  }, [spaceId, syncVersion]);

  // Atividades neste espaço (via located_at edges)
  const activities = useMemo(() => {
    if (!spaceId) return [];
    const rows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = ?
       WHERE i.type = 'activity' AND i.deleted_at IS NULL`,
      [spaceId, Relation.LOCATED_AT]
    );

    // Batch interest counts
    const actIds = rows.map(r => r.id);
    const interestCounts = {};
    if (actIds.length > 0) {
      const placeholders = actIds.map(() => '?').join(',');
      const countRows = queryAll(
        `SELECT target_id, COUNT(*) AS n FROM edges WHERE target_id IN (${placeholders}) AND relation = ? GROUP BY target_id`,
        [...actIds, Relation.INTERESTED_IN]
      );
      for (const r of countRows) {
        interestCounts[r.target_id] = r.n;
      }
    }

    // My interests
    const myInterestIds = new Set();
    if (personId && actIds.length > 0) {
      const placeholders = actIds.map(() => '?').join(',');
      const myRows = queryAll(
        `SELECT target_id FROM edges WHERE source_id = ? AND target_id IN (${placeholders}) AND relation = ?`,
        [personId, ...actIds, Relation.INTERESTED_IN]
      );
      for (const r of myRows) {
        myInterestIds.add(r.target_id);
      }
    }

    const result = [];
    for (const row of rows) {
      try {
        const content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
        // Compute temporal status
        const dayIdx = Days.indexOf(content.day);
        const todayIdx = Days.indexOf(TodayKey);
        let status = 'future';
        if (dayIdx < todayIdx) {
          status = 'past';
        } else if (dayIdx === todayIdx) {
          const now = new Date();
          const nowMin = now.getHours() * 60 + now.getMinutes();
          const [eh, em] = (content.time_end || '23:59').split(':').map(Number);
          const [sh, sm] = (content.time_start || '00:00').split(':').map(Number);
          if (nowMin >= eh * 60 + em) status = 'past';
          else if (nowMin >= sh * 60 + sm) status = 'now';
        }

        result.push({
          id: row.id,
          title: content.title || '',
          day: content.day,
          time_start: content.time_start,
          time_end: content.time_end,
          interestCount: interestCounts[row.id] || 0,
          isMine: myInterestIds.has(row.id),
          status,
        });
      } catch {
        // skip corrupted
      }
    }

    // Ordenar por dia cronológico, depois por horário
    result.sort((a, b) => {
      const dayDiff = Days.indexOf(a.day) - Days.indexOf(b.day);
      if (dayDiff !== 0) return dayDiff;
      return (a.time_start || '').localeCompare(b.time_start || '');
    });

    return result;
  }, [spaceId, personId, syncVersion]);

  // Posts que referenciam este espaço (via references edges)
  const { posts, authorsById, refsByPostId, refItemsById, replyCountByRootId } = useMemo(() => {
    if (!spaceId) return { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {} };

    const postRows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = ?
       WHERE i.type = 'post' AND i.deleted_at IS NULL
       ORDER BY i.created_at DESC`,
      [spaceId, Relation.REFERENCES]
    );

    // Filter private posts from others
    const filtered = postRows.filter(r => {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        if (c.is_private && r.creator_id !== personId) return false;
        return true;
      } catch {
        return false;
      }
    });

    return hydratePosts(filtered);
  }, [spaceId, personId, syncVersion]);

  return { space, activities, posts, authorsById, refsByPostId, refItemsById, replyCountByRootId };
}
