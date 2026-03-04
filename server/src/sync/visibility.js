import { isEffectiveMember } from '../../../shared/isEffectiveMember.js';

function parseJson(value, fallback = null) {
  if (value == null) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value;
}

/**
 * Build hidden node/item sets for unlisted+invite nodes that the user does not belong to.
 * This is used in bootstrap and pull responses.
 */
export function buildRestrictedVisibility(db, personId) {
  const hiddenNodeIds = new Set();
  const hiddenItemIds = new Set();

  const nodeRows = db.prepare(
    `SELECT id, content
     FROM items
     WHERE type = 'node' AND deleted_at IS NULL`
  ).all();

  if (nodeRows.length === 0) {
    return { hiddenNodeIds, hiddenItemIds };
  }

  const adminRows = db.prepare(
    `SELECT source_id, target_id
     FROM edges
     WHERE relation = 'admin_of'`
  ).all();
  const memberRows = db.prepare(
    `SELECT source_id, target_id
     FROM edges
     WHERE relation = 'member_of'`
  ).all();

  const adminMap = {};
  const memberMap = {};
  for (const r of adminRows) {
    if (!adminMap[r.target_id]) adminMap[r.target_id] = [];
    adminMap[r.target_id].push(r.source_id);
  }
  for (const r of memberRows) {
    if (!memberMap[r.target_id]) memberMap[r.target_id] = [];
    memberMap[r.target_id].push(r.source_id);
  }

  for (const row of nodeRows) {
    const content = parseJson(row.content, {}) || {};
    const discovery = content.discovery || 'listed';
    const joinPolicy = content.join_policy || 'open';
    if (discovery !== 'unlisted') continue;

    const membershipDefault = content.membership_default || 'manual';
    const adminIds = adminMap[row.id] || [];
    const memberIds = memberMap[row.id] || [];
    const allowed = isEffectiveMember(personId, { membershipDefault, adminIds, memberIds });
    if (!allowed) {
      hiddenNodeIds.add(row.id);
      hiddenItemIds.add(row.id);
    }
  }

  if (hiddenNodeIds.size === 0) {
    return { hiddenNodeIds, hiddenItemIds };
  }

  const edges = db.prepare('SELECT source_id, target_id, relation FROM edges').all();
  let changed = true;
  while (changed) {
    changed = false;
    for (const e of edges) {
      if ((e.relation === 'posted_in' || e.relation === 'shared_in') && hiddenNodeIds.has(e.target_id)) {
        if (!hiddenItemIds.has(e.source_id)) {
          hiddenItemIds.add(e.source_id);
          changed = true;
        }
      }
      if ((e.relation === 'child_of' || e.relation === 'reply_to') && hiddenItemIds.has(e.target_id)) {
        if (!hiddenItemIds.has(e.source_id)) {
          hiddenItemIds.add(e.source_id);
          changed = true;
        }
      }
    }
  }

  return { hiddenNodeIds, hiddenItemIds };
}
