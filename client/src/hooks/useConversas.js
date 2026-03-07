import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll } from '../db/helpers.js';
import { Relation } from 'shared/relations.js';

const IN_CHUNK_SIZE = 200;

export function useConversas() {
  const { t } = useTranslation('common');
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

    const peopleById = {};
    const allOtherIds = [...convMap.keys()].filter(Boolean);
    for (let i = 0; i < allOtherIds.length; i += IN_CHUNK_SIZE) {
      const chunk = allOtherIds.slice(i, i + IN_CHUNK_SIZE);
      const placeholders = chunk.map(() => '?').join(',');
      const personRows = queryAll(
        `SELECT id, content FROM items WHERE type = 'person' AND id IN (${placeholders})`,
        chunk
      );
      for (const personRow of personRows) {
        try {
          const pc = typeof personRow.content === 'string' ? JSON.parse(personRow.content) : personRow.content;
          peopleById[personRow.id] = {
            name: pc.name || t('fallback.unnamed'),
            avatar_emoji: pc.avatar_emoji || undefined,
          };
        } catch {
          peopleById[personRow.id] = {
            name: t('fallback.unnamed'),
            avatar_emoji: undefined,
          };
        }
      }
    }

    // Enriquecer com nome da pessoa
    const result = [];
    let totalUnread = 0;
    for (const conv of convMap.values()) {
      const personInfo = peopleById[conv.personId];
      conv.name = personInfo?.name || t('fallback.unnamed');
      conv.avatar_emoji = personInfo?.avatar_emoji;
      totalUnread += conv.unread;
      result.push(conv);
    }

    // Ordenar por mais recente
    result.sort((a, b) => b.lastTime.localeCompare(a.lastTime));
    return { conversations: result, totalUnread };
  }, [personId, syncVersion]);

  return { conversations, totalUnread };
}
