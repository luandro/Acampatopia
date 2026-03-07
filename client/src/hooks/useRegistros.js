import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll, queryOne } from '../db/helpers.js';
import { hydratePosts } from '../db/hydratePosts.js';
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

const REGISTROS_PAGE_SIZE = 100;
const REGISTROS_INITIAL_LIMIT = 120;

/**
 * Hook para o feed de Registros (mural coletivo).
 * Suporta filtros: scope (tudo/minhas atividades/minhas rodas), tipo, topico, texto, espaco e referencia semantica.
 */
const EMPTY_FEED = { posts: [], groupedByDay: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {}, hasMoreBase: false };

function serializeFilters(scopeFilter, typeFilter, textFilter, topicFilter, spaceFilter, entityFilter) {
  return JSON.stringify([
    scopeFilter,
    [...typeFilter].sort(),
    textFilter.trim().toLowerCase(),
    [...topicFilter].sort(),
    spaceFilter,
    entityFilter ? `${entityFilter.id}:${entityFilter.type}` : null,
  ]);
}

function computeRegistrosFeed({ personId, scopeFilter, typeFilter, textFilter, topicFilter, spaceFilter, entityFilter, feedLimit }) {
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

  const conditions = [
    `i.type = 'post'`,
    `i.deleted_at IS NULL`,
    `i.created_at <= ?`,
    `json_extract(i.content, '$.is_private') = 0`,
    `i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')`,
  ];
  const filterParams = [nowIso];

  if (scopeFilter === ScopeFilter.MY_ACTIVITIES) {
    const actIds = [...myActivityIds];
    if (actIds.length > 0) {
      const ph = actIds.map(() => '?').join(',');
      conditions.push(`(pi.target_id IN (${ph}) OR i.id IN (SELECT e.source_id FROM edges e WHERE e.relation = 'references' AND e.target_id IN (${ph})))`);
      filterParams.push(...actIds, ...actIds);
    } else {
      conditions.push('0');
    }
  } else if (scopeFilter === ScopeFilter.MY_NODES) {
    const nodeIds = [...myNodeIds];
    if (nodeIds.length > 0) {
      const ph = nodeIds.map(() => '?').join(',');
      conditions.push(`pi.target_id IN (${ph})`);
      filterParams.push(...nodeIds);
    } else {
      conditions.push('0');
    }
  }

  if (typeFilter.size > 0) {
    const types = [...typeFilter];
    const ph = types.map(() => '?').join(',');
    conditions.push(`json_extract(i.content, '$.post_type') IN (${ph})`);
    filterParams.push(...types);
  }

  if (topicFilter.length > 0) {
    const ph = topicFilter.map(() => '?').join(',');
    conditions.push(`i.id IN (SELECT e.source_id FROM edges e JOIN items t ON t.id = e.target_id AND t.type = 'tag' WHERE e.relation = 'references' AND json_extract(t.content, '$.name') IN (${ph}))`);
    filterParams.push(...topicFilter);
  }

  if (textFilter) {
    conditions.push(`LOWER(json_extract(i.content, '$.text')) LIKE ?`);
    filterParams.push(`%${textFilter.trim().toLowerCase()}%`);
  }

  if (entityFilter?.id) {
    if (entityFilter.type === 'person') {
      conditions.push(`(i.creator_id = ? OR i.id IN (SELECT e.source_id FROM edges e WHERE e.relation = 'references' AND e.target_id = ?))`);
      filterParams.push(entityFilter.id, entityFilter.id);
    } else {
      conditions.push(`(pi.target_id = ? OR i.id IN (SELECT e.source_id FROM edges e WHERE e.relation = 'references' AND e.target_id = ?))`);
      filterParams.push(entityFilter.id, entityFilter.id);
    }
  }

  if (spaceFilter) {
    conditions.push(`(pi.target_id IN (SELECT e.source_id FROM edges e WHERE e.relation = 'located_at' AND e.target_id = ?) OR i.id IN (SELECT ref.source_id FROM edges ref WHERE ref.relation = 'references' AND ref.target_id IN (SELECT e.source_id FROM edges e WHERE e.relation = 'located_at' AND e.target_id = ?)))`);
    filterParams.push(spaceFilter, spaceFilter);
  }

  const whereStr = conditions.join(' AND ');

  const rows = queryAll(
    `SELECT i.*,
            pi.target_id AS node_id,
            n.content AS node_content
     FROM items i
     LEFT JOIN edges pi ON pi.source_id = i.id AND pi.relation = 'posted_in'
     LEFT JOIN items n ON n.id = pi.target_id AND n.type = 'node'
     WHERE ${whereStr}
     ORDER BY i.created_at DESC
     LIMIT ?`,
    [...filterParams, feedLimit]
  );

  const countRow = queryOne(
    `SELECT COUNT(*) AS n
     FROM items i
     LEFT JOIN edges pi ON pi.source_id = i.id AND pi.relation = 'posted_in'
     WHERE ${whereStr}`,
    filterParams
  );
  const hasMoreBase = Number(countRow?.n || 0) > feedLimit;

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

      visible.push({
        id: r.id,
        creatorId: r.creator_id,
        text: c.text || '',
        postType: c.post_type || 'note',
        isPrivate: false,
        scope,
        nodeId,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      });
    } catch (err) {
      console.warn('[useRegistros] content corrompido, pulando post', r.id, err);
    }
  }

  return { ...hydratePosts(visible, { includeGroupedByDay: true }), hasMoreBase };
}

export function useRegistros({ skip = false } = {}) {
  const { t, i18n } = useTranslation('registros');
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

  const [feedLimit, setFeedLimit] = useState(REGISTROS_INITIAL_LIMIT);
  const [feed, setFeed] = useState(EMPTY_FEED);
  const [isPending, setIsPending] = useState(false);

  const timerRef = useRef(null);
  const requestIdRef = useRef(0);
  const lastFilterSigRef = useRef(null);
  const isPendingRef = useRef(false);

  const filterSig = useMemo(
    () => serializeFilters(scopeFilter, typeFilter, textFilter, topicFilter, spaceFilter, entityFilter),
    [scopeFilter, typeFilter, textFilter, topicFilter, spaceFilter, entityFilter]
  );

  // Keep refs in sync for timeout callbacks (avoids stale closures)
  const filtersRef = useRef({ scopeFilter, typeFilter, textFilter, topicFilter, spaceFilter, entityFilter });
  filtersRef.current = { scopeFilter, typeFilter, textFilter, topicFilter, spaceFilter, entityFilter };
  const personIdRef = useRef(personId);
  personIdRef.current = personId;

  // Effect A: filter changes — delay for pill animation + skeleton paint
  useEffect(() => {
    if (skip) return;
    if (lastFilterSigRef.current === filterSig) return;
    lastFilterSigRef.current = filterSig;

    const requestId = ++requestIdRef.current;
    setIsPending(true);
    isPendingRef.current = true;
    setFeedLimit(REGISTROS_INITIAL_LIMIT);

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const result = computeRegistrosFeed({
        ...filtersRef.current,
        personId: personIdRef.current,
        feedLimit: REGISTROS_INITIAL_LIMIT,
      });
      if (requestId === requestIdRef.current) {
        setFeed(result);
        setIsPending(false);
        isPendingRef.current = false;
      }
    }, 120);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      lastFilterSigRef.current = null; // Reset for StrictMode re-mount
    };
  }, [skip, filterSig]);

  // Effect B: non-filter data changes — immediate query
  useEffect(() => {
    if (skip) return;
    if (isPendingRef.current) return;
    const requestId = ++requestIdRef.current;
    const result = computeRegistrosFeed({
      ...filtersRef.current,
      personId,
      feedLimit,
    });
    if (requestId === requestIdRef.current) {
      setFeed(result);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip, personId, syncVersion, localVersion, feedLimit]);

  const loadMore = useCallback(() => {
    setFeedLimit(prev => prev + REGISTROS_PAGE_SIZE);
  }, []);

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
    posts: feed.posts,
    groupedByDay: feed.groupedByDay,
    authorsById: feed.authorsById,
    refsByPostId: feed.refsByPostId,
    refItemsById: feed.refItemsById,
    replyCountByRootId: feed.replyCountByRootId,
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
    hasMore: feed.hasMoreBase,
    loadMore,
    isPending,
  };
}

/**
 * Hook para posts que referenciam uma atividade específica.
 * Retorna posts raiz públicos com edge 'references' apontando pro activityId.
 */
const EMPTY_ACTIVITY_FEED = { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {} };

function computeActivityPostsFeed(activityId, { onlyMine = false, personId } = {}) {
  if (!activityId) return EMPTY_ACTIVITY_FEED;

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

  return hydratePosts(activityPosts);
}

export function useActivityPosts(activityId, { onlyMine = false } = {}) {
  const { t, i18n } = useTranslation('registros');
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);
  const [feed, setFeed] = useState(EMPTY_ACTIVITY_FEED);
  const [isPending, setIsPending] = useState(false);
  const requestIdRef = useRef(0);
  const cacheRef = useRef(new Map());
  const cacheKey = `${personId || 'anon'}:${activityId || ''}:${onlyMine ? 'mine' : 'all'}`;
  const hasCachedFeed = cacheRef.current.has(cacheKey);

  useEffect(() => {
    if (!activityId) {
      setFeed(EMPTY_ACTIVITY_FEED);
      setIsPending(false);
      return;
    }

    const cached = cacheRef.current.get(cacheKey) || null;
    if (cached) setFeed(cached);

    const requestId = ++requestIdRef.current;
    setIsPending(!cached || cached.posts.length === 0);

    const timerId = setTimeout(() => {
      const result = computeActivityPostsFeed(activityId, { onlyMine, personId });
      if (requestId !== requestIdRef.current) return;
      cacheRef.current.set(cacheKey, result);
      setFeed(result);
      setIsPending(false);
    }, 0);

    return () => clearTimeout(timerId);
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

  return {
    posts: feed.posts,
    authorsById: feed.authorsById,
    refsByPostId: feed.refsByPostId,
    refItemsById: feed.refItemsById,
    replyCountByRootId: feed.replyCountByRootId,
    createPost,
    updatePost,
    isPending,
    hasCachedFeed,
  };
}

const TOPICO_PAGE_SIZE = 80;

/**
 * Posts referenciando uma tag. Mesma shape que useActivityPosts.
 */
export function useTopicoPosts(tagId) {
  const { t, i18n } = useTranslation('registros');
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion, schedulePush, bumpSyncVersion } = useSyncContext();
  const [localVersion, setLocalVersion] = useState(0);
  const [limit, setLimit] = useState(TOPICO_PAGE_SIZE);


  useEffect(() => { setLimit(TOPICO_PAGE_SIZE); }, [tagId]);

  const { posts, authorsById, refsByPostId, refItemsById, replyCountByRootId, hasMore } = useMemo(() => {
    if (!tagId) {
      return { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {}, hasMore: false };
    }
    const nowIso = new Date().toISOString();

    const baseWhere = `i.type = 'post'
         AND i.deleted_at IS NULL
         AND i.created_at <= ?
         AND (json_extract(i.content, '$.is_private') = 0 OR i.creator_id = ?)
         AND i.id NOT IN (SELECT source_id FROM edges WHERE relation = 'reply_to')`;

    const countRow = queryOne(
      `SELECT COUNT(*) AS total FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = 'references'
       WHERE ${baseWhere}`,
      [tagId, nowIso, personId || '']
    );
    const totalCount = countRow?.total || 0;

    const rows = queryAll(
      `SELECT i.* FROM items i
       JOIN edges e ON e.source_id = i.id AND e.target_id = ? AND e.relation = 'references'
       WHERE ${baseWhere}
       ORDER BY i.created_at DESC
       LIMIT ?`,
      [tagId, nowIso, personId || '', limit]
    );

    const postIds = rows.map((row) => row.id);
    const postedInByPostId = {};
    if (postIds.length > 0) {
      const placeholders = postIds.map(() => '?').join(',');
      const postedInRows = queryAll(
        `SELECT source_id, target_id
         FROM edges
         WHERE relation = 'posted_in'
           AND source_id IN (${placeholders})`,
        postIds
      );
      for (const edge of postedInRows) {
        if (!postedInByPostId[edge.source_id]) postedInByPostId[edge.source_id] = edge.target_id;
      }
    }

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
          const nodeId = postedInByPostId[r.id];
          if (nodeId && unlistedHidden.has(nodeId)) continue;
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

    return { ...hydratePosts(topicPosts), hasMore: totalCount > limit };
  }, [tagId, personId, syncVersion, localVersion, limit]);

  const loadMore = useCallback(() => {
    setLimit(prev => prev + TOPICO_PAGE_SIZE);
  }, []);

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

  return { posts, authorsById, refsByPostId, refItemsById, replyCountByRootId, hasMore, loadMore, createPost, updatePost };
}

/**
 * Format a date string as a human-readable day header.
 * E.g. "Sábado, 22 de fevereiro"
 */
export function formatDayHeader(dateKey) {
  const d = new Date(`${dateKey}T12:00:00`);
  const rawLocale = String(globalThis?.__LABLAB_LOCALE__ || 'pt-BR').toLowerCase();
  const locale = rawLocale.startsWith('en') ? 'en-US' : 'pt-BR';
  const formatted = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(d);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/**
 * Format relative time from ISO string.
 */
export function formatTimeAgo(isoStr) {
  if (!isoStr) return '';
  const rawLocale = String(globalThis?.__LABLAB_LOCALE__ || 'pt-BR').toLowerCase();
  const isEn = rawLocale.startsWith('en');
  const now = Date.now();
  const then = new Date(isoStr).getTime();
  const diff = now - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return isEn ? 'now' : 'agora';
  if (mins < 60) return `${mins}min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}
