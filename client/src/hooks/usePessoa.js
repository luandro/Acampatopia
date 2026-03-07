import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryOne, queryAll } from '../db/helpers.js';
import { normalizeScope } from 'shared/types.js';

function buildContextMeta(postedIn, t) {
  if (!postedIn?.type) return null;
  if (postedIn.type === 'node') {
    return {
      type: 'node',
      id: postedIn.id || null,
      prefix: t('profile.records.postedInNodePrefix'),
      label: postedIn.title || t('profile.records.nodeFallback'),
    };
  }
  if (postedIn.type === 'activity') {
    return {
      type: 'activity',
      id: postedIn.id || null,
      prefix: t('profile.records.postedInActivityPrefix'),
      label: postedIn.title || t('profile.records.activityFallback'),
    };
  }
  return null;
}

export function usePessoa(personId) {
  const { t, i18n } = useTranslation('people');
  const { syncVersion } = useSyncContext();


  const pessoa = useMemo(() => {
    if (!personId) return null;
    const row = queryOne(`SELECT * FROM items WHERE id = ? AND type = 'person'`, [personId]);
    if (!row) return null;

    let c;
    try {
      c = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
    } catch {
      c = {};
    }

    // Interesses via edges interested_in
    const tagRows = queryAll(
      `SELECT i.id, i.content FROM items i
       JOIN edges e ON e.target_id = i.id
       WHERE e.source_id = ? AND e.relation = 'interested_in'
         AND i.type = 'tag' AND i.deleted_at IS NULL`,
      [personId]
    );
    const interests = tagRows.map(t => {
      try {
        const tc = typeof t.content === 'string' ? JSON.parse(t.content) : t.content;
        return { id: t.id, name: tc?.name };
      } catch {
        return null;
      }
    }).filter(Boolean);

    // Rodas que participa (member_of/admin_of ou membership_default=all_participants)
    const rodas = queryAll(
      `SELECT DISTINCT i.* FROM items i
       LEFT JOIN edges e ON e.target_id = i.id
                        AND e.source_id = ?
                        AND e.relation IN ('member_of', 'admin_of')
       WHERE i.type = 'node' AND i.deleted_at IS NULL
         AND (
           e.id IS NOT NULL
           OR json_extract(i.content, '$.membership_default') = 'all_participants'
         )`,
      [personId]
    ).map(n => {
      try {
        const nc = typeof n.content === 'string' ? JSON.parse(n.content) : n.content;
        return { id: n.id, emoji: nc?.emoji, title: nc?.title };
      } catch {
        return null;
      }
    }).filter(Boolean);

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
      try {
        const ac = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
        return { id: a.id, title: ac?.title, time_start: ac?.time_start, day: ac?.day };
      } catch {
        return null;
      }
    }).filter(Boolean);

    // Registros da pessoa (posts raiz)
    const registrosBase = queryAll(
      `SELECT i.id, i.content, i.created_at, i.updated_at
       FROM items i
       WHERE i.type = 'post'
         AND i.deleted_at IS NULL
         AND i.creator_id = ?
         AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
       ORDER BY i.created_at DESC
       LIMIT 20`,
      [personId]
    ).map(p => {
      try {
        const pc = typeof p.content === 'string' ? JSON.parse(p.content) : p.content;
        return {
          id: p.id,
          text: pc?.text || '',
          post_type: pc?.post_type || 'note',
          is_private: !!pc?.is_private,
          scope: normalizeScope(pc?.scope),
          created_at: p.created_at,
          updated_at: p.updated_at,
        };
      } catch {
        return null;
      }
    }).filter(Boolean);

    const replyCountByPostId = {};
    if (registrosBase.length > 0) {
      const postIds = registrosBase.map(r => r.id);
      const placeholders = postIds.map(() => '?').join(',');
      const replyRows = queryAll(
        `SELECT e.target_id, COUNT(*) AS n
         FROM edges e
         JOIN items i ON i.id = e.source_id
         WHERE e.relation = 'reply_to'
           AND e.target_id IN (${placeholders})
           AND i.type = 'post'
           AND i.deleted_at IS NULL
         GROUP BY e.target_id`,
        postIds
      );
      for (const row of replyRows) {
        replyCountByPostId[row.target_id] = row.n;
      }
    }

    const refsByRecordId = {};
    const refItemsById = {};
    if (registrosBase.length > 0) {
      const postIds = registrosBase.map(r => r.id);
      const placeholders = postIds.map(() => '?').join(',');
      const refRows = queryAll(
        `SELECT e.source_id, e.target_id, i.type AS target_type, i.content AS target_content
         FROM edges e
         JOIN items i ON i.id = e.target_id
         WHERE e.relation = 'references'
           AND e.source_id IN (${placeholders})
           AND i.deleted_at IS NULL`,
        postIds
      );

      for (const row of refRows) {
        if (!refsByRecordId[row.source_id]) refsByRecordId[row.source_id] = [];
        refsByRecordId[row.source_id].push({ targetId: row.target_id, targetType: row.target_type });

        if (!refItemsById[row.target_id]) {
          try {
            const rc = typeof row.target_content === 'string' ? JSON.parse(row.target_content) : row.target_content;
            refItemsById[row.target_id] = { id: row.target_id, type: row.target_type, content: rc || {} };
          } catch {
            refItemsById[row.target_id] = { id: row.target_id, type: row.target_type, content: {} };
          }
        }
      }
    }

    const postedInByPostId = {};
    if (registrosBase.length > 0) {
      const postIds = registrosBase.map(r => r.id);
      const placeholders = postIds.map(() => '?').join(',');
      const postedInRows = queryAll(
        `SELECT e.source_id, e.target_id, t.type AS target_type, t.content AS target_content
         FROM edges e
         JOIN items t ON t.id = e.target_id
         WHERE e.relation = 'posted_in'
           AND e.source_id IN (${placeholders})
           AND t.deleted_at IS NULL`,
        postIds
      );
      for (const row of postedInRows) {
        if (postedInByPostId[row.source_id]) continue;
        try {
          const tc = typeof row.target_content === 'string' ? JSON.parse(row.target_content) : row.target_content;
          postedInByPostId[row.source_id] = { type: row.target_type, id: row.target_id, title: tc?.title || '' };
        } catch {
          postedInByPostId[row.source_id] = { type: row.target_type, id: row.target_id, title: '' };
        }
      }
    }

    const registros = registrosBase.map(r => {
      const context = buildContextMeta(postedInByPostId[r.id], t);
      return {
        ...r,
        reply_count: replyCountByPostId[r.id] || 0,
        context_label: context ? `${context.prefix} ${context.label}` : '',
        context_prefix: context?.prefix || '',
        context_target_type: context?.type || '',
        context_target_id: context?.id || '',
        context_target_label: context?.label || '',
      };
    });

    return {
      id: row.id,
      name: c.name || '',
      bio: c.bio || '',
      contacts: c.contacts || {},
      avatar_emoji: c.avatar_emoji || undefined,
      privacy_show_activities: c.privacy_show_activities !== false,
      privacy_show_records: c.privacy_show_records !== false,
      interests,
      rodas,
      atividades,
      registros,
      refsByRecordId,
      refItemsById,
    };
  }, [personId, syncVersion, t, i18n.resolvedLanguage]);

  return { pessoa };
}
