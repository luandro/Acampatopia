import { useMemo } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';

const IN_CHUNK_SIZE = 200;

function isDbUnavailableError(err) {
  const msg = String(err?.message || '');
  return msg.includes('Database not initialized');
}

function safeParse(str) {
  if (!str) return {};
  if (typeof str !== 'string') return str;
  try { return JSON.parse(str); } catch { return {}; }
}

export function useTopico(tagId, { skip = false } = {}) {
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
    if (!tagId || skip) return [];
    try {
      const personRows = queryAll(
        `SELECT i.id, i.content FROM items i
         JOIN edges e ON e.source_id = i.id
         WHERE e.target_id = ? AND e.relation = 'interested_in'
           AND i.type = 'person' AND i.deleted_at IS NULL`,
        [tagId]
      );
      if (personRows.length === 0) return [];

      const personIds = personRows.map((row) => row.id);
      const interestsByPerson = {};
      for (let i = 0; i < personIds.length; i += IN_CHUNK_SIZE) {
        const chunk = personIds.slice(i, i + IN_CHUNK_SIZE);
        const placeholders = chunk.map(() => '?').join(',');
        const interestRows = queryAll(
          `SELECT e.source_id, t.id, t.content
           FROM edges e
           JOIN items t ON t.id = e.target_id
           WHERE e.source_id IN (${placeholders})
             AND e.relation = 'interested_in'
             AND t.type = 'tag'
             AND t.deleted_at IS NULL`,
          chunk
        );

        for (const ir of interestRows) {
          const tagContent = safeParse(ir.content);
          const name = tagContent.name || '';
          if (!name) continue;
          if (!interestsByPerson[ir.source_id]) interestsByPerson[ir.source_id] = [];
          if (interestsByPerson[ir.source_id].some((t) => t.id === ir.id)) continue;
          interestsByPerson[ir.source_id].push({ id: ir.id, name });
        }
      }

      return personRows.map((row) => {
        const c = safeParse(row.content);
        return {
          id: row.id,
          name: c.name || '',
          bio: c.bio || '',
          avatar_emoji: c.avatar_emoji || undefined,
          interests: interestsByPerson[row.id] || [],
        };
      });
    } catch (err) {
      if (isDbUnavailableError(err)) return [];
      throw err;
    }
  }, [tagId, skip, syncVersion]);

  // Rodas associadas (relates_to + tagged_with, filtrar unlisted)
  const rodas = useMemo(() => {
    if (!tagId || skip) return [];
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
  }, [tagId, skip, syncVersion]);

  // Atividades associadas (relates_to)
  const atividades = useMemo(() => {
    if (!tagId || skip) return [];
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
  }, [tagId, skip, syncVersion]);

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
