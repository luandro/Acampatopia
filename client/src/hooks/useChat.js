import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';

const CHAT_PAGE_SIZE = 50;

export function useChat(otherPersonId) {
  const { t } = useTranslation('common');
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [version, setVersion] = useState(0);
  const [limit, setLimit] = useState(CHAT_PAGE_SIZE);
  const markedRef = useRef('');


  // Dados da outra pessoa
  const otherPerson = useMemo(() => {
    if (!otherPersonId) return null;
    const row = queryOne(`SELECT * FROM items WHERE id = ? AND type = 'person'`, [otherPersonId]);
    if (!row) return null;
    const c = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
    return { id: row.id, name: c.name || t('fallback.unnamed'), avatar_emoji: c.avatar_emoji || undefined };
  }, [otherPersonId, syncVersion]);

  // Mensagens entre eu e a outra pessoa
  // sent_to: source_id = message.id, target_id = outra pessoa
  const messages = useMemo(() => {
    if (!personId || !otherPersonId) return [];
    const rows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON e.source_id = i.id
       WHERE i.type = 'message'
         AND e.relation = ?
         AND (
           (i.creator_id = ? AND e.target_id = ?)
           OR
           (i.creator_id = ? AND e.target_id = ?)
         )
       ORDER BY i.created_at DESC
       LIMIT ?`,
      [Relation.SENT_TO, personId, otherPersonId, otherPersonId, personId, limit]
    );

    rows.reverse();
    return rows.map(row => {
      const c = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
      return {
        id: row.id,
        text: c.text,
        creatorId: row.creator_id,
        createdAt: row.created_at,
        isMine: row.creator_id === personId,
      };
    });
  }, [personId, otherPersonId, limit, version, syncVersion]);

  const hasOlder = useMemo(() => {
    if (!personId || !otherPersonId) return false;
    const countRow = queryOne(
      `SELECT COUNT(*) AS n
       FROM items i
       JOIN edges e ON e.source_id = i.id
       WHERE i.type = 'message'
         AND e.relation = ?
         AND (
           (i.creator_id = ? AND e.target_id = ?)
           OR
           (i.creator_id = ? AND e.target_id = ?)
         )`,
      [Relation.SENT_TO, personId, otherPersonId, otherPersonId, personId]
    );
    return Number(countRow?.n || 0) > limit;
  }, [personId, otherPersonId, limit, version, syncVersion]);

  const sendMessage = useCallback((text) => {
    if (!personId || !otherPersonId || !otherPerson || !text.trim()) return;

    const now = new Date().toISOString();
    const messageId = uuid();
    const edgeId = uuid();

    // Criar item message
    mutate({
      opType: 'create',
      table: 'items',
      itemId: messageId,
      data: {
        id: messageId,
        type: 'message',
        creator_id: personId,
        content: JSON.stringify({ text: text.trim() }),
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
      authorId: personId,
    });

    // Criar edge sent_to (message → outra pessoa)
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: edgeId,
      data: {
        id: edgeId,
        source_id: messageId,
        target_id: otherPersonId,
        relation: Relation.SENT_TO,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    setVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
  }, [personId, otherPersonId, otherPerson, schedulePush, bumpSyncVersion]);

  const loadOlder = useCallback(() => {
    setLimit(prev => prev + CHAT_PAGE_SIZE);
  }, []);

  useEffect(() => {
    setLimit(CHAT_PAGE_SIZE);
  }, [otherPersonId]);

  // Marcar como lido quando há mensagens recebidas novas
  useEffect(() => {
    if (!personId || !otherPersonId) return;

    const received = messages.filter(m => !m.isMine);
    if (received.length === 0) return;

    const latestReceived = received[received.length - 1];
    const newSeen = latestReceived.createdAt;

    // Evitar op duplicada no mesmo render cycle
    if (markedRef.current === newSeen) return;

    const seenId = `${personId}-chatseen-${otherPersonId}`;
    const existing = queryOne('SELECT * FROM items WHERE id = ?', [seenId]);
    const currentSeen = existing
      ? (JSON.parse(existing.content).last_seen || '')
      : '';

    if (newSeen <= currentSeen) {
      markedRef.current = newSeen;
      return;
    }

    markedRef.current = newSeen;
    const now = new Date().toISOString();
    const content = JSON.stringify({ last_seen: newSeen });

    if (existing) {
      mutate({
        opType: 'update',
        table: 'items',
        itemId: seenId,
        data: {
          id: seenId, type: 'chat_seen', creator_id: personId,
          content, created_at: existing.created_at,
          updated_at: now, deleted_at: null,
        },
        authorId: personId,
      });
    } else {
      mutate({
        opType: 'create',
        table: 'items',
        itemId: seenId,
        data: {
          id: seenId, type: 'chat_seen', creator_id: personId,
          content, created_at: now, updated_at: now, deleted_at: null,
        },
        authorId: personId,
      });
    }
    bumpSyncVersion();
    schedulePush();
  }, [messages, personId, otherPersonId, schedulePush, bumpSyncVersion]);

  return { messages, sendMessage, otherPerson, hasOlder, loadOlder };
}
