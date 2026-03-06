import { useState, useMemo, useCallback } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { mutate } from '../db/mutate.js';
import { uuid } from '../db/device.js';
import { Relation } from 'shared/relations.js';
import { isEffectiveMember } from 'shared/isEffectiveMember.js';
import { normalizeScope } from 'shared/types.js';

export const ScopeFilter = {
  ALL: 'all',
  MY_ACTIVITIES: 'my_activities',
  MY_NODES: 'my_nodes',
};

function hydratePosts(postRows) {
  if (postRows.length === 0) {
    return { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {}, groupedByDay: [] };
  }

  const postIds = postRows.map(p => p.id);
  const placeholders = postIds.map(() => '?').join(',');

  const refRows = queryAll(
    `SELECT e.source_id, e.target_id, i.type AS target_type, i.content AS target_content
     FROM edges e
     JOIN items i ON i.id = e.target_id
     WHERE e.relation = 'references' AND e.source_id IN (${placeholders})`,
    postIds
  );
  const refsByPostId = {};
  const refItemsById = {};
  for (const r of refRows) {
    if (!refsByPostId[r.source_id]) refsByPostId[r.source_id] = [];
    refsByPostId[r.source_id].push({ targetId: r.target_id, targetType: r.target_type });
    if (!refItemsById[r.target_id]) {
      try {
        const c = typeof r.target_content === 'string' ? JSON.parse(r.target_content) : r.target_content;
        refItemsById[r.target_id] = { id: r.target_id, type: r.target_type, content: c || {} };
      } catch {
        refItemsById[r.target_id] = { id: r.target_id, type: r.target_type, content: {} };
      }
    }
  }

  const replyCounts = queryAll(
    `SELECT target_id, COUNT(*) AS count
     FROM edges WHERE relation = 'reply_to' AND target_id IN (${placeholders})
     GROUP BY target_id`,
    postIds
  );
  const replyCountByRootId = {};
  for (const rc of replyCounts) {
    replyCountByRootId[rc.target_id] = rc.count;
  }

  const creatorIds = [...new Set(postRows.map(p => p.creatorId))];
  const authorPlaceholders = creatorIds.map(() => '?').join(',');
  const authorRows = creatorIds.length > 0
    ? queryAll(`SELECT id, content FROM items WHERE type = 'person' AND id IN (${authorPlaceholders})`, creatorIds)
    : [];
  const authorsById = {};
  for (const a of authorRows) {
    try {
      const c = typeof a.content === 'string' ? JSON.parse(a.content) : a.content;
      authorsById[a.id] = { id: a.id, name: c?.name || 'Sem nome', avatar_emoji: c?.avatar_emoji || undefined };
    } catch {
      authorsById[a.id] = { id: a.id, name: 'Sem nome', avatar_emoji: undefined };
    }
  }

  const dayGroups = {};
  for (const p of postRows) {
    const d = new Date(p.createdAt);
    const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!dayGroups[dateKey]) dayGroups[dateKey] = { dateKey, posts: [] };
    dayGroups[dateKey].posts.push(p);
  }
  const groupedByDay = Object.values(dayGroups).sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  return { posts: postRows, authorsById, refsByPostId, refItemsById, replyCountByRootId, groupedByDay };
}

/**
 * Hook para o feed de Registros (mural coletivo).
 * Suporta filtros: scope (tudo/minhas atividades/minhas rodas), tipo, topico, texto, espaco e referencia semantica.
 */
export function useRegistros() {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);
  const [scopeFilter, setScopeFilter] = useState(ScopeFilter.ALL);
  const [typeFilter, setTypeFilter] = useState(() => new Set());
  const [textFilter, setTextFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState([]);
  const [spaceFilter, setSpaceFilter] = useState(null); // space item id
  const [entityFilter, setEntityFilter] = useState(null); // { id, type, label }

  const {
    posts,
    groupedByDay,
    authorsById,
    refsByPostId,
    refItemsById,
    replyCountByRootId,
  } = useMemo(() => {
    const membershipRows = personId
      ? queryAll(
        `SELECT relation, target_id
         FROM edges
         WHERE source_id = ?
           AND relation IN ('member_of', 'admin_of')`,
        [personId]
      )
      : [];
    const adminSet = new Set(membershipRows.filter(r => r.relation === 'admin_of').map(r => r.target_id));
    const memberSet = new Set(membershipRows.filter(r => r.relation === 'member_of').map(r => r.target_id));
    const myNodeIds = new Set([...adminSet, ...memberSet]);

    // Activities the user is interested in
    const interestRows = personId
      ? queryAll(
        `SELECT e.target_id FROM edges e
         JOIN items i ON i.id = e.target_id AND i.type = 'activity'
         WHERE e.source_id = ? AND e.relation = 'interested_in'`,
        [personId]
      )
      : [];
    const myActivityIds = new Set(interestRows.map(r => r.target_id));
    const nowIso = new Date().toISOString();

    const rows = queryAll(
      `SELECT i.*,
              pi.target_id AS node_id,
              n.content AS node_content
       FROM items i
       LEFT JOIN edges pi ON pi.source_id = i.id AND pi.relation = 'posted_in'
       LEFT JOIN items n ON n.id = pi.target_id AND n.type = 'node'
       WHERE i.type = 'post'
         AND i.deleted_at IS NULL
         AND i.created_at <= ?
         AND json_extract(i.content, '$.is_private') = 0
         AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
       ORDER BY i.created_at DESC`,
      [nowIso]
    );

    // Build maps for posts → referenced activity/tag IDs (batch)
    const allPostIds = rows.map(r => r.id);
    const postRefMap = {};   // postId → Set of referenced target_ids
    const postTagMap = {};   // postId → Set of referenced tag names
    if (allPostIds.length > 0) {
      const ph = allPostIds.map(() => '?').join(',');
      const refRows = queryAll(
        `SELECT e.source_id, e.target_id, i.type AS target_type, i.content AS target_content
         FROM edges e
         JOIN items i ON i.id = e.target_id
         WHERE e.relation = 'references' AND e.source_id IN (${ph})`,
        allPostIds
      );
      for (const r of refRows) {
        if (!postRefMap[r.source_id]) postRefMap[r.source_id] = new Set();
        postRefMap[r.source_id].add(r.target_id);
        if (r.target_type === 'tag') {
          try {
            const tc = typeof r.target_content === 'string' ? JSON.parse(r.target_content) : r.target_content;
            if (tc?.name) {
              if (!postTagMap[r.source_id]) postTagMap[r.source_id] = new Set();
              postTagMap[r.source_id].add(tc.name);
            }
          } catch { /* skip */ }
        }
      }
    }

    // Build set of activity IDs in the selected space (for space filter)
    let activitiesInSpace = null;
    if (spaceFilter) {
      activitiesInSpace = new Set();
      try {
        const spaceRows = queryAll(
          `SELECT e.source_id FROM edges e
           WHERE e.relation = 'located_at' AND e.target_id = ?`,
          [spaceFilter]
        );
        for (const sr of spaceRows) activitiesInSpace.add(sr.source_id);
      } catch { /* skip */ }
    }

    const visible = [];

    for (const r of rows) {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        const scope = normalizeScope(c.scope);
        const nodeId = r.node_id || null;

        let canSee = true;
        if (scope === 'node') {
          if (!nodeId || !personId || !r.node_content) {
            canSee = false;
          } else {
            const nodeContent = typeof r.node_content === 'string' ? JSON.parse(r.node_content) : r.node_content;
            canSee = isEffectiveMember(personId, {
              membershipDefault: nodeContent.membership_default || 'manual',
              adminIds: adminSet.has(nodeId) ? [personId] : [],
              memberIds: memberSet.has(nodeId) ? [personId] : [],
            });
          }
        }
        if (!canSee) continue;

        const post = {
          id: r.id,
          creatorId: r.creator_id,
          text: c.text || '',
          postType: c.post_type || 'note',
          isPrivate: false,
          scope,
          nodeId,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        };

        // Scope filter
        if (scopeFilter === ScopeFilter.MY_ACTIVITIES) {
          const refs = postRefMap[post.id];
          const postedInActivity = scope === 'activity' && nodeId && myActivityIds.has(nodeId);
          const refsActivity = refs && [...refs].some(id => myActivityIds.has(id));
          if (!postedInActivity && !refsActivity) continue;
        } else if (scopeFilter === ScopeFilter.MY_NODES) {
          if (!nodeId || !myNodeIds.has(nodeId)) continue;
        }

        // Type filter
        if (typeFilter.size > 0 && !typeFilter.has(post.postType)) continue;

        // Topic filter
        if (topicFilter.length > 0) {
          const tags = postTagMap[post.id];
          if (!tags || !topicFilter.some(t => tags.has(t))) continue;
        }

        // Text filter
        if (textFilter) {
          const q = textFilter.toLowerCase().trim();
          if (!post.text.toLowerCase().includes(q)) continue;
        }

        // Entity filter (search select for activity/person/node)
        if (entityFilter?.id) {
          const refs = postRefMap[post.id];
          const hasRef = refs ? refs.has(entityFilter.id) : false;
          let matches = hasRef;
          if (entityFilter.type === 'activity' || entityFilter.type === 'node') {
            matches = matches || nodeId === entityFilter.id;
          }
          if (entityFilter.type === 'person') {
            matches = matches || post.creatorId === entityFilter.id;
          }
          if (!matches) continue;
        }

        // Space filter (posts referencing activities in selected space)
        if (activitiesInSpace) {
          const refs = postRefMap[post.id];
          const inSpace = (refs && [...refs].some(id => activitiesInSpace.has(id)))
            || (nodeId && activitiesInSpace.has(nodeId));
          if (!inSpace) continue;
        }

        visible.push(post);
      } catch (err) {
        console.warn('[useRegistros] content corrompido, pulando post', r.id, err);
      }
    }

    return hydratePosts(visible);
  }, [personId, scopeFilter, typeFilter, textFilter, topicFilter, spaceFilter, entityFilter, syncVersion, localVersion]);

  const createPost = useCallback(({ text, postType = 'note', isPrivate = false, referenceIds = [] }) => {
    if (!personId || !text.trim()) return null;

    const now = new Date().toISOString();
    const postId = uuid();

    mutate({
      opType: 'create',
      table: 'items',
      itemId: postId,
      data: {
        id: postId,
        type: 'post',
        creator_id: personId,
        content: JSON.stringify({
          text: text.trim(),
          post_type: postType,
          is_private: isPrivate,
          scope: 'global',
        }),
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
      authorId: personId,
    });

    for (const refId of referenceIds) {
      const refEdgeId = uuid();
      mutate({
        opType: 'create',
        table: 'edges',
        itemId: refEdgeId,
        data: {
          id: refEdgeId,
          source_id: postId,
          target_id: refId,
          relation: Relation.REFERENCES,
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
    return postId;
  }, [personId, schedulePush, bumpSyncVersion]);

  const updatePost = useCallback((postId, newText, { postType, referenceIds } = {}) => {
    if (!personId || !newText.trim()) return;

    const row = queryOne(
      `SELECT creator_id, content FROM items WHERE id = ? AND type = 'post' AND deleted_at IS NULL`,
      [postId]
    );
    if (!row) return;
    if (row.creator_id !== personId) return;
    let content;
    try {
      content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
    } catch {
      content = {};
    }
    content.text = newText.trim();
    if (postType) content.post_type = postType;

    const now = new Date().toISOString();
    mutate({
      opType: 'update',
      table: 'items',
      itemId: postId,
      data: {
        id: postId,
        content: JSON.stringify(content),
        updated_at: now,
      },
      authorId: personId,
    });

    if (referenceIds) {
      const oldRefs = queryAll(
        `SELECT id, target_id FROM edges WHERE source_id = ? AND relation = ?`,
        [postId, Relation.REFERENCES]
      );
      for (const old of oldRefs) {
        mutate({
          opType: 'delete',
          table: 'edges',
          itemId: old.id,
          data: { source_id: postId, target_id: old.target_id, relation: Relation.REFERENCES },
          authorId: personId,
        });
      }
      for (const refId of referenceIds) {
        const refEdgeId = uuid();
        mutate({
          opType: 'create',
          table: 'edges',
          itemId: refEdgeId,
          data: {
            id: refEdgeId,
            source_id: postId,
            target_id: refId,
            relation: Relation.REFERENCES,
            creator_id: personId,
            position: 0,
            created_at: now,
          },
          authorId: personId,
        });
      }
    }

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
  }, [personId, schedulePush, bumpSyncVersion]);

  return {
    posts,
    groupedByDay,
    authorsById,
    refsByPostId,
    refItemsById,
    replyCountByRootId,
    createPost,
    updatePost,
    scopeFilter,
    setScopeFilter,
    typeFilter,
    setTypeFilter,
    textFilter,
    setTextFilter,
    topicFilter,
    setTopicFilter,
    spaceFilter,
    setSpaceFilter,
    entityFilter,
    setEntityFilter,
  };
}

/**
 * Hook para posts que referenciam uma atividade específica.
 * Retorna posts raiz públicos com edge 'references' apontando pro activityId.
 */
export function useActivityPosts(activityId, { onlyMine = false } = {}) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);

  const { posts, authorsById, refsByPostId, refItemsById, replyCountByRootId } = useMemo(() => {
    if (!activityId) {
      return { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {} };
    }

    const privacyFilter = onlyMine && personId
      ? `AND i.creator_id = ?`
      : `AND json_extract(i.content, '$.is_private') = 0`;
    const nowIso = new Date().toISOString();
    const params = onlyMine && personId ? [activityId, nowIso, personId] : [activityId, nowIso];

    const rows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = 'references'
       WHERE i.type = 'post'
         AND i.deleted_at IS NULL
         AND i.created_at <= ?
         ${privacyFilter}
         AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
       ORDER BY i.created_at DESC`,
      params
    );

    const activityPosts = [];
    for (const r of rows) {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        activityPosts.push({
          id: r.id,
          creatorId: r.creator_id,
          text: c.text || '',
          postType: c.post_type || 'note',
          isPrivate: !!c.is_private,
          scope: normalizeScope(c.scope),
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        });
      } catch (err) {
        console.warn('[useRegistros] content corrompido, pulando post', r.id, err);
      }
    }

    const hydrated = hydratePosts(activityPosts);
    return hydrated;
  }, [activityId, onlyMine, personId, syncVersion, localVersion]);

  const createPost = useCallback(({ text, postType = 'note', isPrivate = false, referenceIds = [] }) => {
    if (!activityId || !personId || !text.trim()) return null;

    const now = new Date().toISOString();
    const postId = uuid();

    mutate({
      opType: 'create',
      table: 'items',
      itemId: postId,
      data: {
        id: postId,
        type: 'post',
        creator_id: personId,
        content: JSON.stringify({
          text: text.trim(),
          post_type: postType,
          is_private: isPrivate,
          scope: 'activity',
        }),
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
      authorId: personId,
    });

    // Origem canônica do post de atividade.
    const postedInEdgeId = uuid();
    mutate({
      opType: 'create',
      table: 'edges',
      itemId: postedInEdgeId,
      data: {
        id: postedInEdgeId,
        source_id: postId,
        target_id: activityId,
        relation: Relation.POSTED_IN,
        creator_id: personId,
        position: 0,
        created_at: now,
      },
      authorId: personId,
    });

    for (const refId of referenceIds) {
      const refEdgeId = uuid();
      mutate({
        opType: 'create',
        table: 'edges',
        itemId: refEdgeId,
        data: {
          id: refEdgeId,
          source_id: postId,
          target_id: refId,
          relation: Relation.REFERENCES,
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
    return postId;
  }, [personId, activityId, schedulePush, bumpSyncVersion]);

  const updatePost = useCallback((postId, newText, { postType, referenceIds } = {}) => {
    if (!personId || !newText.trim()) return;

    const row = queryOne(
      `SELECT creator_id, content FROM items WHERE id = ? AND type = 'post' AND deleted_at IS NULL`,
      [postId]
    );
    if (!row) return;
    if (row.creator_id !== personId) return;
    let content;
    try {
      content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
    } catch {
      content = {};
    }
    content.text = newText.trim();
    if (postType) content.post_type = postType;

    const now = new Date().toISOString();
    mutate({
      opType: 'update',
      table: 'items',
      itemId: postId,
      data: {
        id: postId,
        content: JSON.stringify(content),
        updated_at: now,
      },
      authorId: personId,
    });

    if (referenceIds) {
      const oldRefs = queryAll(
        `SELECT id, target_id FROM edges WHERE source_id = ? AND relation = ?`,
        [postId, Relation.REFERENCES]
      );
      for (const old of oldRefs) {
        mutate({
          opType: 'delete',
          table: 'edges',
          itemId: old.id,
          data: { source_id: postId, target_id: old.target_id, relation: Relation.REFERENCES },
          authorId: personId,
        });
      }
      for (const refId of referenceIds) {
        const refEdgeId = uuid();
        mutate({
          opType: 'create',
          table: 'edges',
          itemId: refEdgeId,
          data: {
            id: refEdgeId,
            source_id: postId,
            target_id: refId,
            relation: Relation.REFERENCES,
            creator_id: personId,
            position: 0,
            created_at: now,
          },
          authorId: personId,
        });
      }
    }

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
  }, [personId, schedulePush, bumpSyncVersion]);

  return { posts, authorsById, refsByPostId, refItemsById, replyCountByRootId, createPost, updatePost };
}

/**
 * Posts referenciando uma tag. Mesma shape que useActivityPosts.
 */
export function useTopicoPosts(tagId) {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);

  const { posts, authorsById, refsByPostId, refItemsById, replyCountByRootId } = useMemo(() => {
    if (!tagId) {
      return { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {} };
    }
    const nowIso = new Date().toISOString();

    const rows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = 'references'
       WHERE i.type = 'post'
         AND i.deleted_at IS NULL
         AND i.created_at <= ?
         AND (json_extract(i.content, '$.is_private') = 0 OR i.creator_id = ?)
         AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')
       ORDER BY i.created_at DESC
       LIMIT 30`,
      [tagId, nowIso, personId || '']
    );

    // Build set of unlisted nodes where current user is NOT a member
    const unlistedHidden = new Set();
    try {
      const unlistedNodes = queryAll(
        `SELECT id, content FROM items WHERE type = 'node' AND deleted_at IS NULL`
      );
      for (const n of unlistedNodes) {
        try {
          const nc = typeof n.content === 'string' ? JSON.parse(n.content) : n.content;
          if (nc.discovery !== 'unlisted') continue;
          if (!personId) { unlistedHidden.add(n.id); continue; }
          const mem = queryOne(
            `SELECT id FROM edges WHERE source_id = ? AND target_id = ? AND relation IN ('member_of','admin_of')`,
            [personId, n.id]
          );
          if (!mem) unlistedHidden.add(n.id);
        } catch { /* skip */ }
      }
    } catch { /* skip */ }

    const topicPosts = [];
    for (const r of rows) {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        // Filter node-scoped posts from unlisted nodes where user is not a member
        if (normalizeScope(c.scope) === 'node') {
          const postedIn = queryOne(
            `SELECT target_id FROM edges WHERE source_id = ? AND relation = 'posted_in' LIMIT 1`,
            [r.id]
          );
          if (postedIn && unlistedHidden.has(postedIn.target_id)) continue;
        }
        topicPosts.push({
          id: r.id,
          creatorId: r.creator_id,
          text: c.text || '',
          postType: c.post_type || 'note',
          isPrivate: !!c.is_private,
          scope: normalizeScope(c.scope),
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        });
      } catch {
        // skip corrupted
      }
    }

    return hydratePosts(topicPosts);
  }, [tagId, personId, syncVersion, localVersion]);

  const createPost = useCallback(({ text, postType = 'note', isPrivate = false, referenceIds = [] }) => {
    if (!personId || !text.trim()) return null;

    const now = new Date().toISOString();
    const postId = uuid();

    mutate({
      opType: 'create',
      table: 'items',
      itemId: postId,
      data: {
        id: postId,
        type: 'post',
        creator_id: personId,
        content: JSON.stringify({
          text: text.trim(),
          post_type: postType,
          is_private: isPrivate,
          scope: 'global',
        }),
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
      authorId: personId,
    });

    for (const refId of referenceIds) {
      const refEdgeId = uuid();
      mutate({
        opType: 'create',
        table: 'edges',
        itemId: refEdgeId,
        data: {
          id: refEdgeId,
          source_id: postId,
          target_id: refId,
          relation: Relation.REFERENCES,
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
    return postId;
  }, [personId, schedulePush, bumpSyncVersion]);

  const updatePost = useCallback((postId, newText, { postType, referenceIds } = {}) => {
    if (!personId || !newText.trim()) return;

    const row = queryOne(
      `SELECT creator_id, content FROM items WHERE id = ? AND type = 'post' AND deleted_at IS NULL`,
      [postId]
    );
    if (!row) return;
    if (row.creator_id !== personId) return;
    let content;
    try {
      content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content;
    } catch {
      content = {};
    }
    content.text = newText.trim();
    if (postType) content.post_type = postType;

    const now = new Date().toISOString();
    mutate({
      opType: 'update',
      table: 'items',
      itemId: postId,
      data: {
        id: postId,
        content: JSON.stringify(content),
        updated_at: now,
      },
      authorId: personId,
    });

    if (referenceIds) {
      const oldRefs = queryAll(
        `SELECT id, target_id FROM edges WHERE source_id = ? AND relation = ?`,
        [postId, Relation.REFERENCES]
      );
      for (const old of oldRefs) {
        mutate({
          opType: 'delete',
          table: 'edges',
          itemId: old.id,
          data: { source_id: postId, target_id: old.target_id, relation: Relation.REFERENCES },
          authorId: personId,
        });
      }
      for (const refId of referenceIds) {
        const refEdgeId = uuid();
        mutate({
          opType: 'create',
          table: 'edges',
          itemId: refEdgeId,
          data: {
            id: refEdgeId,
            source_id: postId,
            target_id: refId,
            relation: Relation.REFERENCES,
            creator_id: personId,
            position: 0,
            created_at: now,
          },
          authorId: personId,
        });
      }
    }

    setLocalVersion(v => v + 1);
    bumpSyncVersion();
    schedulePush();
  }, [personId, schedulePush, bumpSyncVersion]);

  return { posts, authorsById, refsByPostId, refItemsById, replyCountByRootId, createPost, updatePost };
}

/**
 * Format a date string as a human-readable day header.
 * E.g. "Sábado, 22 de fevereiro"
 */
export function formatDayHeader(dateKey) {
  const d = new Date(`${dateKey}T12:00:00`);
  const dayNames = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  const monthNames = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  return `${dayNames[d.getDay()]}, ${d.getDate()} de ${monthNames[d.getMonth()]}`;
}

/**
 * Format relative time from ISO string.
 */
export function formatTimeAgo(isoStr) {
  if (!isoStr) return '';
  const now = Date.now();
  const then = new Date(isoStr).getTime();
  const diff = now - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'agora';
  if (mins < 60) return `${mins}min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}
