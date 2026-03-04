import { useMemo } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { Relation } from 'shared/relations.js';

export function useConversas() {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion } = useSyncContext();

  const { conversations, totalUnread } = useMemo(() => {
    if (!personId) return { conversations: [], totalUnread: 0 };

    // Buscar todas as mensagens que envolvem o user
    const rows = queryAll(
      `SELECT i.*, e.target_id AS edge_target
       FROM items i
       JOIN edges e ON e.source_id = i.id AND e.relation = ?
       WHERE i.type = 'message'
         AND (i.creator_id = ? OR e.target_id = ?)
       ORDER BY i.created_at DESC`,
      [Relation.SENT_TO, personId, personId]
    );

    // Buscar todos chat_seen do user
    const seenRows = queryAll(
      `SELECT id, content FROM items WHERE type = 'chat_seen' AND creator_id = ?`,
      [personId]
    );
    const seenMap = {};
    for (const sr of seenRows) {
      const parts = sr.id.split('-chatseen-');
      if (parts.length === 2) {
        try {
          const c = typeof sr.content === 'string' ? JSON.parse(sr.content) : sr.content;
          seenMap[parts[1]] = c.last_seen || '';
        } catch { /* skip corrupted chat_seen */ }
      }
    }

    // Agrupar por "outra pessoa"
    const convMap = new Map();
    for (const row of rows) {
      let c;
      try {
        c = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
      } catch { continue; }
      const otherId = row.creator_id === personId ? row.edge_target : row.creator_id;

      if (!convMap.has(otherId)) {
        convMap.set(otherId, {
          personId: otherId,
          lastMessage: c.text || '',
          lastTime: row.created_at,
          unread: 0,
        });
      }

      // Contar mensagens recebidas não lidas
      if (row.creator_id !== personId) {
        const lastSeen = seenMap[otherId] || '';
        if (row.created_at > lastSeen) {
          convMap.get(otherId).unread++;
        }
      }
    }

    // Enriquecer com nome da pessoa
    const result = [];
    let totalUnread = 0;
    for (const conv of convMap.values()) {
      const personRow = queryOne(
        `SELECT content FROM items WHERE id = ? AND type = 'person'`,
        [conv.personId]
      );
      if (personRow) {
        try {
          const pc = typeof personRow.content === 'string' ? JSON.parse(personRow.content) : personRow.content;
          conv.name = pc.name || 'Sem nome';
          conv.avatar_emoji = pc.avatar_emoji || undefined;
        } catch {
          conv.name = 'Sem nome';
          conv.avatar_emoji = undefined;
        }
      } else {
        conv.name = 'Sem nome';
        conv.avatar_emoji = undefined;
      }
      totalUnread += conv.unread;
      result.push(conv);
    }

    // Ordenar por mais recente
    result.sort((a, b) => b.lastTime.localeCompare(a.lastTime));
    return { conversations: result, totalUnread };
  }, [personId, syncVersion]);

  return { conversations, totalUnread };
}
