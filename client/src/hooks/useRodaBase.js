import { useState, useCallback, useMemo } from 'react';
import i18next from 'i18next';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';
import { isEffectiveMember } from 'shared/isEffectiveMember.js';
import { normalizeTag } from 'shared/normalize.js';
import { sanitizeSectionWritePolicy } from 'shared/types.js';

const DEFAULT_NODE_SECTIONS = ['conversas', 'registros', 'atividades'];

function buildInPlaceholders(values) {
  return values.map(() => '?').join(',');
}

function sanitizeCustomTabs(customTabs) {
  return Array.isArray(customTabs)
    ? customTabs
      .map((tab) => ({
        id: typeof tab?.id === 'string' ? tab.id.trim() : '',
        label: typeof tab?.label === 'string' ? tab.label.trim() : '',
      }))
      .filter((tab) => tab.id.startsWith('custom:') && tab.label.length > 0)
    : [];
}

function parseJsonContent(raw, fallback = {}) {
  if (raw == null) return fallback;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }
  return raw;
}

function parseNodePreview(row) {
  const content = parseJsonContent(row?.content, {});
  return {
    id: row.id,
    emoji: content?.emoji || '#',
    title: content?.title || i18next.t('common:fallback.untitled'),
  };
}

const EMPTY_RODA_BASE = {
  node: null,
  isMember: false,
  isAdmin: false,
  canWrite: false,
  memberCount: 0,
  members: [],
  relatedNodes: [],
  reverseConnectedSuggestions: [],
  availableNodesToConnect: [],
  nodeTags: [],
  availableTags: [],
  creatorName: '',
  adminCount: 0,
};

function computeRodaBase(nodeId, personId, { loadDetails = true } = {}) {
  if (!nodeId) return EMPTY_RODA_BASE;

  const row = queryOne(`SELECT * FROM items WHERE id = ? AND type = 'node' AND deleted_at IS NULL`, [nodeId]);
  if (!row) return EMPTY_RODA_BASE;

  const content = parseJsonContent(row.content, {});
  const membershipDefault = content.membership_default || 'manual';
  const writePolicy = content.write_policy || 'all';
  const joinPolicy = content.join_policy || 'open';
  const discovery = content.discovery || 'listed';
  const sections = Array.isArray(content.sections) ? content.sections : DEFAULT_NODE_SECTIONS;
  const customTabs = sanitizeCustomTabs(content.custom_tabs);
  const sectionWritePolicy = sanitizeSectionWritePolicy(content.section_write_policy, sections, writePolicy);

  const adminRows = queryAll(`SELECT source_id FROM edges WHERE relation = 'admin_of' AND target_id = ?`, [nodeId]);
  const memberRows = queryAll(`SELECT source_id FROM edges WHERE relation = 'member_of' AND target_id = ?`, [nodeId]);
  const adminIds = [...new Set(adminRows.map(r => r.source_id))];
  const memberIds = [...new Set(memberRows.map(r => r.source_id))];

  const isAdmin = !!personId && adminIds.includes(personId);
  const isMember = isEffectiveMember(personId, { membershipDefault, adminIds, memberIds });
  const canWrite = !!personId && (writePolicy === 'all' || isAdmin);

  const creatorName = queryOne(`SELECT content FROM items WHERE id = ? AND type = 'person'`, [row.creator_id]);
  const creatorContent = creatorName ? parseJsonContent(creatorName.content, {}) : null;

  const memberIdsSet = new Set([...adminIds, ...memberIds]);
  const memberIdsList = [...memberIdsSet];

  let memberCount = 0;
  if (membershipDefault === 'all_participants') {
    const peopleCountRow = queryOne(`SELECT COUNT(*) AS n FROM items WHERE type = 'person' AND deleted_at IS NULL`);
    memberCount = Number(peopleCountRow?.n || 0);
  } else if (memberIdsList.length > 0) {
    const placeholders = buildInPlaceholders(memberIdsList);
    const peopleCountRow = queryOne(
      `SELECT COUNT(*) AS n
       FROM items
       WHERE type = 'person' AND deleted_at IS NULL AND id IN (${placeholders})`,
      memberIdsList
    );
    memberCount = Number(peopleCountRow?.n || 0);
  }

  let members = [];
  let relatedNodes = [];
  let nodeTags = [];

  // Admin-only queries: skip expensive lookups for non-admins
  let reverseConnectedSuggestions = [];
  let availableNodesToConnect = [];
  let availableTags = [];

  if (loadDetails) {
    const peopleRows = membershipDefault === 'all_participants'
      ? queryAll(`SELECT id, content FROM items WHERE type = 'person' AND deleted_at IS NULL ORDER BY created_at ASC`)
      : (() => {
        if (memberIdsList.length === 0) return [];
        const placeholders = buildInPlaceholders(memberIdsList);
        return queryAll(
          `SELECT id, content FROM items
           WHERE type = 'person' AND deleted_at IS NULL AND id IN (${placeholders})`,
          memberIdsList
        );
      })();

    members = peopleRows
      .map((p) => {
        const pc = parseJsonContent(p.content, {});
        return {
          id: p.id,
          name: pc.name || i18next.t('common:fallback.unnamed'),
          avatar_emoji: pc.avatar_emoji || undefined,
          isAdmin: adminIds.includes(p.id),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt'));
    memberCount = members.length;

    const relatedRows = queryAll(
      `SELECT DISTINCT i.*
       FROM items i
       JOIN edges e ON e.target_id = i.id
       WHERE e.relation = 'connected_to'
         AND e.source_id = ?
         AND i.type = 'node'
         AND i.id != ?
         AND i.deleted_at IS NULL`,
      [nodeId, nodeId]
    );
    relatedNodes = relatedRows.map(parseNodePreview);

    if (isAdmin) {
      const reverseSuggestionRows = queryAll(
        `SELECT DISTINCT i.*
         FROM items i
         JOIN edges e ON e.source_id = i.id
         WHERE e.relation = 'connected_to'
           AND e.target_id = ?
           AND i.type = 'node'
           AND i.id != ?
           AND i.deleted_at IS NULL
           AND NOT EXISTS (
             SELECT 1 FROM edges back
             WHERE back.relation = 'connected_to'
               AND back.source_id = ?
               AND back.target_id = i.id
           )`,
        [nodeId, nodeId, nodeId]
      );
      reverseConnectedSuggestions = reverseSuggestionRows.map(parseNodePreview);

      const availableNodeRows = queryAll(
        `SELECT i.*
         FROM items i
         WHERE i.type = 'node'
           AND i.deleted_at IS NULL
           AND i.id != ?
           AND COALESCE(json_extract(i.content, '$.discovery'), 'listed') = 'listed'
           AND i.id NOT IN (
             SELECT target_id
             FROM edges
             WHERE source_id = ? AND relation = 'connected_to'
           )
         ORDER BY json_extract(i.content, '$.title') COLLATE NOCASE ASC, i.created_at ASC`,
        [nodeId, nodeId]
      );
      availableNodesToConnect = availableNodeRows.map(parseNodePreview);
    }

    const nodeTagRows = queryAll(
      `SELECT i.id, i.content
       FROM items i
       JOIN edges e ON e.target_id = i.id
       WHERE e.source_id = ?
         AND e.relation IN ('relates_to', 'tagged_with')
         AND i.type = 'tag'
         AND i.deleted_at IS NULL`,
      [nodeId]
    );
    const nodeTagMap = new Map();
    for (const tagRow of nodeTagRows) {
      const parsed = parseJsonContent(tagRow.content, {});
      const name = (parsed?.name || '').trim();
      if (!name || nodeTagMap.has(tagRow.id)) continue;
      nodeTagMap.set(tagRow.id, { id: tagRow.id, name });
    }
    nodeTags = [...nodeTagMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt'));

    if (isAdmin) {
      const allTagRows = queryAll(`SELECT id, content FROM items WHERE type = 'tag' AND deleted_at IS NULL`);
      const allTagMap = new Map();
      for (const tagRow of allTagRows) {
        const parsed = parseJsonContent(tagRow.content, {});
        const name = (parsed?.name || '').trim();
        if (!name || allTagMap.has(tagRow.id)) continue;
        allTagMap.set(tagRow.id, { id: tagRow.id, name });
      }
      const allTags = [...allTagMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt'));
      const nodeTagIdSet = new Set(nodeTags.map((tag) => tag.id));
      availableTags = allTags.filter((tag) => !nodeTagIdSet.has(tag.id));
    }
  }

  const node = {
    id: row.id,
    creatorId: row.creator_id,
    emoji: content.emoji || '#',
    color: content.color,
    title: content.title || i18next.t('common:fallback.untitled'),
    description: content.description || '',
    pinned: !!content.pinned,
    sections,
    customTabs,
    sectionWritePolicy,
    discovery,
    joinPolicy,
    membershipDefault,
    writePolicy,
  };

  return {
    node,
    isMember,
    isAdmin,
    canWrite,
    creatorName: creatorContent?.name || i18next.t('common:fallback.unnamed'),
    memberCount,
    members,
    relatedNodes,
    reverseConnectedSuggestions,
    availableNodesToConnect,
    nodeTags,
    availableTags,
    adminCount: adminIds.length,
  };
}

export function useRodaBase(nodeId, { skip = false, loadDetails = true } = {}) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);

  const data = useMemo(
    () => (skip ? EMPTY_RODA_BASE : computeRodaBase(nodeId, personId, { loadDetails })),
    [nodeId, personId, skip, loadDetails, syncVersion, localVersion]
  );

  const join = useCallback(() => {
    if (!personId || !data.node) return { ok: false, reason: 'not-authenticated' };
    if (data.node.joinPolicy === 'invite') return { ok: false, reason: 'invite-only' };
    if (data.isMember) return { ok: true };

    const now = new Date().toISOString();
    const edgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: edgeId,
      data: {
        id: edgeId,
        source_id: personId,
        target_id: data.node.id,
        relation: Relation.MEMBER_OF,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true };
  }, [personId, data, schedulePush, bumpSyncVersion]);

  const leave = useCallback(() => {
    if (!personId || !data.node) return { ok: false, reason: 'not-authenticated' };
    if (data.isAdmin) return { ok: false, reason: 'admin-cannot-leave' };
    if (data.node.membershipDefault === 'all_participants') return { ok: false, reason: 'all-participants' };
    if (!data.isMember) return { ok: true };

    const existing = queryOne(
      `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = 'member_of'`,
      [personId, data.node.id]
    );
    if (!existing) return { ok: true };

    mutate({
      opType: 'delete',
      table: 'edges',
      itemId: existing.id,
      data: {
        source_id: personId,
        target_id: data.node.id,
        relation: Relation.MEMBER_OF,
      },
      authorId: personId,
    });

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true };
  }, [personId, data, schedulePush, bumpSyncVersion]);

  const updateNodeConfig = useCallback((draft) => {
    if (!personId || !data.node) return { ok: false, reason: 'not-authenticated' };
    if (!data.isAdmin) return { ok: false, reason: 'not-admin' };

    const row = queryOne(`SELECT content FROM items WHERE id = ? AND type = 'node' AND deleted_at IS NULL`, [data.node.id]);
    if (!row) return { ok: false, reason: 'not-found' };

    const title = (draft?.title || '').trim();
    if (!title) return { ok: false, reason: 'missing-title' };

    const sections = Array.isArray(draft?.sections)
      ? draft.sections
        .filter((sec) => typeof sec === 'string' && sec.trim().length > 0)
        .map((sec) => sec.trim())
      : [];
    if (sections.length === 0) return { ok: false, reason: 'missing-sections' };

    const sanitizedCustomTabs = sanitizeCustomTabs(draft?.customTabs);
    const customIds = new Set(sanitizedCustomTabs.map((tab) => tab.id));
    const normalizedSections = sections.filter((sec) => !sec.startsWith('custom:') || customIds.has(sec));

    if (normalizedSections.length === 0) return { ok: false, reason: 'missing-sections' };
    const normalizedWritePolicy = draft?.writePolicy === 'admins' ? 'admins' : 'all';
    const sanitizedSectionWritePolicy = sanitizeSectionWritePolicy(
      draft?.sectionWritePolicy,
      normalizedSections,
      normalizedWritePolicy
    );

    const current = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
    const nextContent = {
      ...current,
      emoji: (draft?.emoji || '').trim() || current.emoji || '#',
      color: typeof draft?.color === 'number' ? draft.color : current.color,
      title,
      description: (draft?.description || '').trim(),
      sections: normalizedSections,
      write_policy: normalizedWritePolicy,
      section_write_policy: sanitizedSectionWritePolicy,
      custom_tabs: sanitizedCustomTabs,
      discovery: current?.discovery || 'listed',
      join_policy: current?.join_policy || 'open',
      membership_default: current?.membership_default || 'manual',
    };

    const now = new Date().toISOString();
    mutate({
      opType: 'update',
      table: 'items',
      itemId: data.node.id,
      data: {
        id: data.node.id,
        content: JSON.stringify(nextContent),
        updated_at: now,
      },
      authorId: personId,
    });

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true };
  }, [personId, data, schedulePush, bumpSyncVersion]);

  const connectNode = useCallback((targetNodeId) => {
    if (!personId || !data.node || !targetNodeId) return { ok: false, reason: 'invalid' };
    if (!data.isAdmin) return { ok: false, reason: 'forbidden' };
    if (targetNodeId === data.node.id) return { ok: false, reason: 'self' };

    const target = queryOne(
      `SELECT id FROM items WHERE id = ? AND type = 'node' AND deleted_at IS NULL`,
      [targetNodeId]
    );
    if (!target) return { ok: false, reason: 'not-found' };

    const existing = queryOne(
      `SELECT id
       FROM edges
       WHERE source_id = ? AND target_id = ? AND relation = 'connected_to'
       LIMIT 1`,
      [data.node.id, targetNodeId]
    );
    if (existing) return { ok: true, alreadyConnected: true };

    const now = new Date().toISOString();
    const edgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: edgeId,
      data: {
        id: edgeId,
        source_id: data.node.id,
        target_id: targetNodeId,
        relation: Relation.CONNECTED_TO,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true };
  }, [personId, data, schedulePush, bumpSyncVersion]);

  const disconnectNode = useCallback((targetNodeId) => {
    if (!personId || !data.node || !targetNodeId) return { ok: false, reason: 'invalid' };
    if (!data.isAdmin) return { ok: false, reason: 'forbidden' };

    const existing = queryOne(
      `SELECT id
       FROM edges
       WHERE source_id = ? AND target_id = ? AND relation = 'connected_to'
       LIMIT 1`,
      [data.node.id, targetNodeId]
    );
    if (!existing) return { ok: true };

    mutate({
      opType: 'delete',
      table: 'edges',
      itemId: existing.id,
      data: {
        source_id: data.node.id,
        target_id: targetNodeId,
        relation: Relation.CONNECTED_TO,
      },
      authorId: personId,
    });

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true };
  }, [personId, data, schedulePush, bumpSyncVersion]);

  const addNodeTag = useCallback((name) => {
    if (!personId || !data.node) return { ok: false, reason: 'not-authenticated' };
    if (!data.isAdmin) return { ok: false, reason: 'forbidden' };

    const normalized = normalizeTag(name);
    if (!normalized) return { ok: false, reason: 'invalid-tag' };

    const now = new Date().toISOString();
    const tagId = `tag-${normalized}`;
    const existingTag = queryOne(`SELECT id FROM items WHERE id = ? AND type = 'tag' AND deleted_at IS NULL`, [tagId]);
    if (!existingTag) {
      mutate({
        opType: 'create',
        table: 'items',
        itemId: tagId,
        data: {
          id: tagId,
          type: 'tag',
          creator_id: personId,
          content: { name: name.trim().toLowerCase() },
          created_at: now,
          updated_at: now,
          deleted_at: null,
        },
        authorId: personId,
      });
    }

    const existingEdge = queryOne(
      `SELECT id
       FROM edges
       WHERE source_id = ? AND target_id = ? AND relation IN ('relates_to', 'tagged_with')
       LIMIT 1`,
      [data.node.id, tagId]
    );
    if (existingEdge) return { ok: true, alreadyExists: true };

    const edgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: edgeId,
      data: {
        id: edgeId,
        source_id: data.node.id,
        target_id: tagId,
        relation: Relation.RELATES_TO,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true };
  }, [personId, data, schedulePush, bumpSyncVersion]);

  const removeNodeTag = useCallback((tagId) => {
    if (!personId || !data.node || !tagId) return { ok: false, reason: 'invalid' };
    if (!data.isAdmin) return { ok: false, reason: 'forbidden' };

    const existingEdge = queryOne(
      `SELECT id, relation
       FROM edges
       WHERE source_id = ? AND target_id = ? AND relation IN ('relates_to', 'tagged_with')
       ORDER BY CASE WHEN relation = 'relates_to' THEN 0 ELSE 1 END
       LIMIT 1`,
      [data.node.id, tagId]
    );
    if (!existingEdge) return { ok: true };

    mutate({
      opType: 'delete',
      table: 'edges',
      itemId: existingEdge.id,
      data: {
        source_id: data.node.id,
        target_id: tagId,
        relation: existingEdge.relation,
      },
      authorId: personId,
    });

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
    return { ok: true };
  }, [personId, data, schedulePush, bumpSyncVersion]);

  return {
    ...data,
    join,
    leave,
    updateNodeConfig,
    connectNode,
    disconnectNode,
    addNodeTag,
    removeNodeTag,
  };
}
