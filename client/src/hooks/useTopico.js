import { useMemo } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';

function isDbUnavailableError(err) {
  const msg = String(err?.message || '');
  return msg.includes('Database not initialized');
}

function safeParse(str) {
  if (!str) return {};
  if (typeof str !== 'string') return str;
  try { return JSON.parse(str); } catch { return {}; }
}

export function useTopico(tagId) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion } = useSyncContext();

  // Tag info
  const tag = useMemo(() => {
    if (!tagId) return null;
    try {
      const row = queryOne(
        `SELECT id, content FROM items WHERE id = ? AND type = 'tag' AND deleted_at IS NULL`,
        [tagId]
      );
      if (!row) return null;
      const c = safeParse(row.content);
      return { id: row.id, name: c.name || '', description: c.description || '' };
    } catch (err) {
      if (isDbUnavailableError(err)) return null;
      throw err;
    }
  }, [tagId, syncVersion]);

  // Pessoas interessadas
  const pessoas = useMemo(() => {
    if (!tagId) return [];
    try {
      const rows = queryAll(
        `SELECT i.id, i.content FROM items i
         JOIN edges e ON e.source_id = i.id
         WHERE e.target_id = ? AND e.relation = 'interested_in'
           AND i.type = 'person' AND i.deleted_at IS NULL`,
        [tagId]
      );
      return rows.map(r => {
        const c = safeParse(r.content);
        // Buscar interesses desta pessoa
        const tagRows = queryAll(
          `SELECT t.id, t.content FROM items t
           JOIN edges e2 ON e2.target_id = t.id
           WHERE e2.source_id = ? AND e2.relation = 'interested_in'
             AND t.type = 'tag' AND t.deleted_at IS NULL`,
          [r.id]
        );
        const interests = tagRows.map(tr => {
          const tc = safeParse(tr.content);
          return { id: tr.id, name: tc.name || '' };
        }).filter(t => t.name);
        return { id: r.id, name: c.name || '', bio: c.bio || '', avatar_emoji: c.avatar_emoji || undefined, interests };
      });
    } catch (err) {
      if (isDbUnavailableError(err)) return [];
      throw err;
    }
  }, [tagId, syncVersion]);

  // Rodas associadas (relates_to + tagged_with, filtrar unlisted)
  const rodas = useMemo(() => {
    if (!tagId) return [];
    try {
      const rows = queryAll(
        `SELECT DISTINCT i.id, i.content FROM items i
         JOIN edges e ON e.source_id = i.id
         WHERE e.target_id = ? AND e.relation IN ('relates_to', 'tagged_with')
           AND i.type = 'node' AND i.deleted_at IS NULL`,
        [tagId]
      );
      return rows
        .map(r => {
          const c = safeParse(r.content);
          if (c.discovery === 'unlisted') return null;
          return { id: r.id, title: c.title || '', emoji: c.emoji || '', description: c.description || '' };
        })
        .filter(Boolean);
    } catch (err) {
      if (isDbUnavailableError(err)) return [];
      throw err;
    }
  }, [tagId, syncVersion]);

  // Atividades associadas (relates_to)
  const atividades = useMemo(() => {
    if (!tagId) return [];
    try {
      const rows = queryAll(
        `SELECT i.id, i.content FROM items i
         JOIN edges e ON e.source_id = i.id
         WHERE e.target_id = ? AND e.relation = 'relates_to'
           AND i.type = 'activity' AND i.deleted_at IS NULL`,
        [tagId]
      );
      return rows.map(r => {
        const c = safeParse(r.content);
        return { id: r.id, title: c.title || '', day: c.day || '', timeStart: c.time_start || '' };
      });
    } catch (err) {
      if (isDbUnavailableError(err)) return [];
      throw err;
    }
  }, [tagId, syncVersion]);

  // isInterested
  const isInterested = useMemo(() => {
    if (!tagId || !personId) return false;
    try {
      const row = queryOne(
        `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = 'interested_in'`,
        [personId, tagId]
      );
      return !!row;
    } catch (err) {
      if (isDbUnavailableError(err)) return false;
      throw err;
    }
  }, [tagId, personId, syncVersion]);

  return { tag, pessoas, rodas, atividades, isInterested };
}
