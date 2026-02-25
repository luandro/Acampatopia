import { useMemo } from 'react';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryOne, queryAll } from '../db/helpers.js';

export function usePessoa(personId) {
  const { syncVersion } = useSyncContext();

  const pessoa = useMemo(() => {
    if (!personId) return null;
    const row = queryOne(`SELECT * FROM items WHERE id = ? AND type = 'person'`, [personId]);
    if (!row) return null;

    const c = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;

    // Interesses via edges interested_in
    const tagRows = queryAll(
      `SELECT i.content FROM items i
       JOIN edges e ON e.target_id = i.id
       WHERE e.source_id = ? AND e.relation = 'interested_in'
         AND i.type = 'tag' AND i.deleted_at IS NULL`,
      [personId]
    );
    const interests = tagRows.map(t => {
      const tc = typeof t.content === 'string' ? JSON.parse(t.content) : t.content;
      return tc.name;
    });

    // Rodas que participa (member_of ou following)
    const rodas = queryAll(
      `SELECT DISTINCT i.* FROM items i
       JOIN edges e ON e.target_id = i.id
       WHERE i.type = 'node' AND i.deleted_at IS NULL
         AND e.source_id = ?
         AND e.relation IN ('member_of', 'following')`,
      [personId]
    ).map(n => {
      const nc = typeof n.content === 'string' ? JSON.parse(n.content) : n.content;
      return { id: n.id, emoji: nc.emoji, title: nc.title };
    });

    // Atividades em que tem interesse (interested_in)
    const atividades = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON e.target_id = i.id
       WHERE i.type = 'activity' AND i.deleted_at IS NULL
         AND e.source_id = ?
         AND e.relation = 'interested_in'
       ORDER BY i.created_at ASC`,
      [personId]
    ).map(a => {
      const ac = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
      return { id: a.id, title: ac.title, time_start: ac.time_start, day: ac.day };
    });

    return {
      id: row.id,
      name: c.name || '',
      bio: c.bio || '',
      contacts: c.contacts || {},
      interests,
      rodas,
      atividades,
    };
  }, [personId, syncVersion]);

  return { pessoa };
}
