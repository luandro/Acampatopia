import { useMemo } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryOne } from '../db/helpers.js';
import { Relation } from 'shared/relations.js';

/**
 * Hook leve que retorna boolean: há pelo menos 1 mensagem não lida?
 * Usado pelo Nav pra mostrar dot no tab Gente. Evita o scan completo de useConversas.
 */
export function useHasUnread() {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion } = useSyncContext();

  return useMemo(() => {
    if (!personId) return false;
    const row = queryOne(
      `SELECT 1 AS has FROM items i
       JOIN edges e ON e.source_id = i.id AND e.relation = ?
       WHERE i.type = 'message'
         AND i.deleted_at IS NULL
         AND e.target_id = ?
         AND i.creator_id != ?
         AND i.created_at > COALESCE(
           (SELECT json_extract(s.content, '$.last_seen')
            FROM items s
            WHERE s.id = ? || '-chatseen-' || i.creator_id
              AND s.type = 'chat_seen'),
           ''
         )
       LIMIT 1`,
      [Relation.SENT_TO, personId, personId, personId]
    );
    return !!row;
  }, [personId, syncVersion]);
}
