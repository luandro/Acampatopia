import i18next from 'i18next';
import { queryAll } from './helpers.js';

function safeParseContent(raw, fallback = {}) {
  if (raw == null) return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Hydrates post rows with:
 * - authorsById
 * - refsByPostId
 * - refItemsById
 * - replyCountByRootId
 * Optionally returns groupedByDay.
 */
export function hydratePosts(postRows, { includeGroupedByDay = false } = {}) {
  if (!Array.isArray(postRows) || postRows.length === 0) {
    return includeGroupedByDay
      ? { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {}, groupedByDay: [] }
      : { posts: [], authorsById: {}, refsByPostId: {}, refItemsById: {}, replyCountByRootId: {} };
  }

  const postIds = postRows.map((p) => p.id);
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
  for (const row of refRows) {
    if (!refsByPostId[row.source_id]) refsByPostId[row.source_id] = [];
    refsByPostId[row.source_id].push({ targetId: row.target_id, targetType: row.target_type });

    if (!refItemsById[row.target_id]) {
      const parsed = safeParseContent(row.target_content, {});
      const content = parsed && typeof parsed === 'object' ? parsed : {};
      refItemsById[row.target_id] = { id: row.target_id, type: row.target_type, content };
    }
  }

  const replyCountByRootId = {};
  const replyRows = queryAll(
    `SELECT target_id, COUNT(*) AS count
     FROM edges
     WHERE relation = 'reply_to' AND target_id IN (${placeholders})
     GROUP BY target_id`,
    postIds
  );
  for (const row of replyRows) {
    replyCountByRootId[row.target_id] = row.count;
  }

  const creatorIds = [...new Set(postRows.map((p) => p.creatorId).filter(Boolean))];
  const authorsById = {};
  if (creatorIds.length > 0) {
    const authorPlaceholders = creatorIds.map(() => '?').join(',');
    const authorRows = queryAll(
      `SELECT id, content FROM items WHERE type = 'person' AND id IN (${authorPlaceholders})`,
      creatorIds
    );
    for (const row of authorRows) {
      const parsed = safeParseContent(row.content, {});
      const content = parsed && typeof parsed === 'object' ? parsed : {};
      authorsById[row.id] = {
        id: row.id,
        name: content.name || i18next.t('common:fallback.unnamed'),
        avatar_emoji: content.avatar_emoji || undefined,
      };
    }
  }

  if (!includeGroupedByDay) {
    return { posts: postRows, authorsById, refsByPostId, refItemsById, replyCountByRootId };
  }

  const dayGroups = {};
  for (const post of postRows) {
    const d = new Date(post.createdAt);
    const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!dayGroups[dateKey]) dayGroups[dateKey] = { dateKey, posts: [] };
    dayGroups[dateKey].posts.push(post);
  }

  const groupedByDay = Object.values(dayGroups).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  return { posts: postRows, authorsById, refsByPostId, refItemsById, replyCountByRootId, groupedByDay };
}

