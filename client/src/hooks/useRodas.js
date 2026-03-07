import { useMemo, useState, useCallback } from 'react';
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

function normalizeText(value) {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function useRodas() {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);
  const [searchText, setSearchText] = useState('');

  const { mine, explore } = useMemo(() => {
    const rows = queryAll(`SELECT * FROM items WHERE type = 'node' AND deleted_at IS NULL ORDER BY created_at ASC`);
    const personCount = queryOne(`SELECT COUNT(*) AS n FROM items WHERE type = 'person' AND deleted_at IS NULL`)?.n || 0;

    const myRows = personId
      ? queryAll(
        `SELECT relation, target_id
         FROM edges
         WHERE source_id = ?
           AND relation IN ('member_of', 'admin_of')`,
        [personId]
      )
      : [];
    const adminSet = new Set(myRows.filter(r => r.relation === Relation.ADMIN_OF).map(r => r.target_id));
    const memberSet = new Set(myRows.filter(r => r.relation === Relation.MEMBER_OF).map(r => r.target_id));
    const myTagRows = personId
      ? queryAll(
        `SELECT e.target_id
         FROM edges e
         JOIN items i ON i.id = e.target_id
         WHERE e.source_id = ?
           AND e.relation = 'interested_in'
           AND i.type = 'tag'
           AND i.deleted_at IS NULL`,
        [personId]
      )
      : [];
    const myTagIds = new Set(myTagRows.map((row) => row.target_id));

    const memberCountRows = queryAll(
      `SELECT target_id AS node_id, COUNT(DISTINCT source_id) AS n
       FROM edges
       WHERE relation IN ('member_of', 'admin_of')
       GROUP BY target_id`
    );
    const memberCountByNode = {};
    for (const r of memberCountRows) memberCountByNode[r.node_id] = r.n;

    const tagRows = queryAll(
      `SELECT e.source_id AS node_id, i.id AS tag_id, i.content AS tag_content
       FROM edges e
       JOIN items n ON n.id = e.source_id
       JOIN items i ON i.id = e.target_id
       WHERE e.relation IN ('relates_to', 'tagged_with')
         AND n.type = 'node'
         AND n.deleted_at IS NULL
         AND i.type = 'tag'
         AND i.deleted_at IS NULL`
    );
    const tagsByNode = {};
    for (const row of tagRows) {
      let tagContent;
      try {
        tagContent = typeof row.tag_content === 'string' ? JSON.parse(row.tag_content) : row.tag_content;
      } catch {
        continue;
      }
      const name = (tagContent?.name || '').trim();
      if (!name) continue;
      if (!tagsByNode[row.node_id]) tagsByNode[row.node_id] = [];
      if (tagsByNode[row.node_id].some((tag) => tag.id === row.tag_id)) continue;
      tagsByNode[row.node_id].push({ id: row.tag_id, name });
    }
    for (const nodeTags of Object.values(tagsByNode)) {
      nodeTags.sort((a, b) => a.name.localeCompare(b.name, 'pt'));
    }

    const q = normalizeText(searchText);
    const mineNodes = [];
    const exploreNodes = [];

    for (const r of rows) {
      let content;
      try {
        content = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
      } catch {
        continue;
      }

      const nodeId = r.id;
      const discovery = content.discovery || 'listed';
      const membershipDefault = content.membership_default || 'manual';
      const title = content.title || i18next.t('common:fallback.untitled');
      const description = content.description || '';
      const searchable = normalizeText(`${title} ${description}`);
      if (q && !searchable.includes(q)) continue;

      const amAdmin = adminSet.has(nodeId);
      const amMember = isEffectiveMember(personId, {
        membershipDefault,
        adminIds: amAdmin ? [personId] : [],
        memberIds: memberSet.has(nodeId) ? [personId] : [],
      });

      if (discovery === 'unlisted' && !amMember) continue;

      const node = {
        id: nodeId,
        emoji: content.emoji || '#',
        color: content.color,
        title,
        description,
        pinned: !!content.pinned,
        discovery,
        joinPolicy: content.join_policy || 'open',
        membershipDefault,
        writePolicy: content.write_policy || 'all',
        sections: Array.isArray(content.sections) ? content.sections : DEFAULT_NODE_SECTIONS,
        sectionWritePolicy: sanitizeSectionWritePolicy(
          content.section_write_policy,
          Array.isArray(content.sections) ? content.sections : DEFAULT_NODE_SECTIONS,
          content.write_policy || 'all'
        ),
        tags: tagsByNode[nodeId] || [],
        commonTagCount: (tagsByNode[nodeId] || []).reduce(
          (count, tag) => (myTagIds.has(tag.id) ? count + 1 : count),
          0
        ),
        memberCount: membershipDefault === 'all_participants'
          ? personCount
          : (memberCountByNode[nodeId] || 0),
        isMember: amMember,
        isAdmin: amAdmin,
      };

      if (amMember) mineNodes.push(node);
      else if (discovery === 'listed') exploreNodes.push(node);
    }

    mineNodes.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.commonTagCount !== b.commonTagCount) return b.commonTagCount - a.commonTagCount;
      if (a.memberCount !== b.memberCount) return b.memberCount - a.memberCount;
      return a.title.localeCompare(b.title, 'pt');
    });
    exploreNodes.sort((a, b) => {
      if (a.commonTagCount !== b.commonTagCount) return b.commonTagCount - a.commonTagCount;
      if (a.memberCount !== b.memberCount) return b.memberCount - a.memberCount;
      return a.title.localeCompare(b.title, 'pt');
    });

    return { mine: mineNodes, explore: exploreNodes };
  }, [personId, searchText, syncVersion, localVersion]);

  const allTags = useMemo(() => {
    const rows = queryAll(`SELECT id, content FROM items WHERE type = 'tag' AND deleted_at IS NULL`);
    const tags = rows
      .map((row) => {
        let content;
        try {
          content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
        } catch {
          return null;
        }
        const name = (content?.name || '').trim();
        if (!name) return null;
        return { id: row.id, name };
      })
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt'));
    return tags;
  }, [syncVersion, localVersion]);

  const createNode = useCallback(({ emoji, color, title, description, sections, writePolicy, customTabs, sectionWritePolicy, tags }) => {
    if (!personId || !title?.trim()) return null;

    const now = new Date().toISOString();
    const nodeId = uuid();
    const normalizedWritePolicy = writePolicy === 'admins' ? 'admins' : 'all';
    const normalizedSections = Array.isArray(sections) && sections.length > 0 ? sections : DEFAULT_NODE_SECTIONS;
    const sanitizedCustomTabs = Array.isArray(customTabs)
      ? customTabs
        .map((tab) => ({
          id: typeof tab?.id === 'string' ? tab.id.trim() : '',
          label: typeof tab?.label === 'string' ? tab.label.trim() : '',
        }))
        .filter((tab) => tab.id.startsWith('custom:') && tab.label.length > 0)
      : [];
    const sanitizedSectionWritePolicy = sanitizeSectionWritePolicy(
      sectionWritePolicy,
      normalizedSections,
      normalizedWritePolicy
    );
    const nodeContent = {
      emoji: emoji || '✨',
      color: typeof color === 'number' ? color : undefined,
      title: title.trim(),
      description: description?.trim() || '',
      pinned: false,
      sections: normalizedSections,
      discovery: 'listed',
      join_policy: 'open',
      membership_default: 'manual',
      write_policy: normalizedWritePolicy,
      section_write_policy: sanitizedSectionWritePolicy,
      invite_code: null,
      custom_tabs: sanitizedCustomTabs,
    };

    mutate({
      opType: 'create',
      table: 'items',
      itemId: nodeId,
      data: {
        id: nodeId,
        type: 'node',
        creator_id: personId,
        content: JSON.stringify(nodeContent),
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
      authorId: personId,
    });

    const adminEdgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: adminEdgeId,
      data: {
        id: adminEdgeId,
        source_id: personId,
        target_id: nodeId,
        relation: Relation.ADMIN_OF,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    const memberEdgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: memberEdgeId,
      data: {
        id: memberEdgeId,
        source_id: personId,
        target_id: nodeId,
        relation: Relation.MEMBER_OF,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    const parsedTags = Array.isArray(tags)
      ? tags
        .map((tagName) => {
          if (typeof tagName !== 'string') return null;
          const trimmed = tagName.trim();
          if (!trimmed) return null;
          const normalized = normalizeTag(trimmed);
          if (!normalized) return null;
          return { id: `tag-${normalized}`, name: trimmed.toLowerCase() };
        })
        .filter(Boolean)
      : [];
    const uniqueTags = [];
    const seenTagIds = new Set();
    for (const tag of parsedTags) {
      if (seenTagIds.has(tag.id)) continue;
      seenTagIds.add(tag.id);
      uniqueTags.push(tag);
    }

    for (const tag of uniqueTags) {
      const tagId = tag.id;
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
            content: { name: tag.name },
            created_at: now,
            updated_at: now,
            deleted_at: null,
          },
          authorId: personId,
        });
      }

      const existingEdge = queryOne(
        `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation = 'relates_to'`,
        [nodeId, tagId]
      );
      if (existingEdge) continue;

      const tagEdgeId = uuid();
      mutate({
        opType: 'create',
        table: 'edges',
        itemId: tagEdgeId,
        data: {
          id: tagEdgeId,
          source_id: nodeId,
          target_id: tagId,
          relation: Relation.RELATES_TO,
          creator_id: personId,
          position: 0,
          created_at: now,
        },
        authorId: personId,
      });
    }

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
    return nodeId;
  }, [personId, schedulePush, bumpSyncVersion]);

  return { mine, explore, allTags, searchText, setSearchText, createNode };
}
