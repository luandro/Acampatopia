import { PostType, normalizeScope } from '../../../shared/types.js';
import { isEffectiveMember } from '../../../shared/isEffectiveMember.js';

const VALID_POST_TYPES = Object.values(PostType);
const VALID_POST_SCOPES = new Set(['global', 'node', 'activity', 'mural', 'forum']);
const VALID_DISCOVERY = new Set(['listed', 'unlisted']);
const VALID_JOIN = new Set(['open', 'invite']);
const VALID_MEMBERSHIP_DEFAULT = new Set(['manual', 'all_participants']);
const VALID_WRITE_POLICY = new Set(['all', 'admins']);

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

function getNodeContext(db, nodeId, personId) {
  const nodeRow = db.prepare(
    `SELECT id, creator_id, content
     FROM items
     WHERE id = ? AND type = 'node' AND deleted_at IS NULL`
  ).get(nodeId);
  if (!nodeRow) return null;

  const content = parseJson(nodeRow.content, {}) || {};
  const discovery = content.discovery || 'listed';
  const joinPolicy = content.join_policy || 'open';
  const membershipDefault = content.membership_default || 'manual';
  const writePolicy = content.write_policy || 'all';

  const adminRows = db.prepare(
    `SELECT source_id
     FROM edges
     WHERE relation = 'admin_of' AND target_id = ?`
  ).all(nodeId);
  const memberRows = db.prepare(
    `SELECT source_id
     FROM edges
     WHERE relation = 'member_of' AND target_id = ?`
  ).all(nodeId);
  const adminIds = [...new Set(adminRows.map((r) => r.source_id))];
  const memberIds = [...new Set(memberRows.map((r) => r.source_id))];
  const isAdmin = !!personId && adminIds.includes(personId);
  const isMember = isEffectiveMember(personId, { membershipDefault, adminIds, memberIds });

  return {
    id: nodeRow.id,
    creatorId: nodeRow.creator_id,
    discovery,
    joinPolicy,
    membershipDefault,
    writePolicy,
    isAdmin,
    isMember,
    adminIds,
    memberIds,
    content,
  };
}

function validatePostContent(content, { allowPartial = false } = {}) {
  if (!content || typeof content !== 'object') {
    return { ok: false, reason: 'post: content must be an object' };
  }
  if (!allowPartial || Object.hasOwn(content, 'post_type')) {
    if (content.post_type && !VALID_POST_TYPES.includes(content.post_type)) {
      return { ok: false, reason: 'post: invalid post_type' };
    }
  }
  if (!allowPartial || Object.hasOwn(content, 'text')) {
    if (content.text !== undefined && typeof content.text !== 'string') {
      return { ok: false, reason: 'post: text must be a string' };
    }
  }
  if (!allowPartial || Object.hasOwn(content, 'is_private')) {
    if (content.is_private !== undefined && typeof content.is_private !== 'boolean' && content.is_private !== 0 && content.is_private !== 1) {
      return { ok: false, reason: 'post: is_private must be boolean' };
    }
  }
  if (!allowPartial || Object.hasOwn(content, 'scope')) {
    if (content.scope !== undefined && !VALID_POST_SCOPES.has(content.scope)) {
      return { ok: false, reason: 'post: invalid scope' };
    }
  }
  return { ok: true };
}

function validateTagContent(db, content, itemId, { allowPartial = false } = {}) {
  if (!content || typeof content !== 'object') {
    return { ok: false, reason: 'tag: content must be an object' };
  }
  if (!allowPartial) {
    if (!content.name || typeof content.name !== 'string' || !content.name.trim()) {
      return { ok: false, reason: 'tag: name is required' };
    }
  }
  if (allowPartial) {
    // Tag updates must always include name to prevent accidental erasure
    if (!Object.hasOwn(content, 'name') || typeof content.name !== 'string' || !content.name.trim()) {
      return { ok: false, reason: 'tag: name is required in update' };
    }
    // Block name mutation on update
    if (itemId) {
      const existing = db.prepare('SELECT content FROM items WHERE id = ?').get(itemId);
      if (existing) {
        const cur = parseJson(existing.content, {});
        if (cur.name && content.name !== cur.name) {
          return { ok: false, reason: 'tag: name cannot be changed via update' };
        }
      }
    }
  }
  if (Object.hasOwn(content, 'description') && content.description !== undefined) {
    if (typeof content.description !== 'string') {
      return { ok: false, reason: 'tag: description must be a string' };
    }
  }
  return { ok: true };
}

function validateNodeContent(content) {
  if (!content || typeof content !== 'object') {
    return { ok: false, reason: 'node: content must be an object' };
  }
  if (!content.title || typeof content.title !== 'string') {
    return { ok: false, reason: 'node: title is required' };
  }
  if (content.emoji !== undefined && typeof content.emoji !== 'string') {
    return { ok: false, reason: 'node: emoji must be a string' };
  }
  if (content.description !== undefined && typeof content.description !== 'string') {
    return { ok: false, reason: 'node: description must be a string' };
  }

  const discovery = content.discovery || 'listed';
  const joinPolicy = content.join_policy || 'open';
  const membershipDefault = content.membership_default || 'manual';
  const writePolicy = content.write_policy || 'all';

  if (!VALID_DISCOVERY.has(discovery)) return { ok: false, reason: 'node: invalid discovery' };
  if (!VALID_JOIN.has(joinPolicy)) return { ok: false, reason: 'node: invalid join_policy' };
  if (!VALID_MEMBERSHIP_DEFAULT.has(membershipDefault)) return { ok: false, reason: 'node: invalid membership_default' };
  if (!VALID_WRITE_POLICY.has(writePolicy)) return { ok: false, reason: 'node: invalid write_policy' };
  if (joinPolicy === 'invite' && discovery !== 'unlisted') return { ok: false, reason: 'node: listed+invite is invalid' };
  if (membershipDefault === 'all_participants' && joinPolicy !== 'open') return { ok: false, reason: 'node: all_participants requires open join_policy' };

  if (content.sections !== undefined && !Array.isArray(content.sections)) {
    return { ok: false, reason: 'node: sections must be an array' };
  }
  return { ok: true };
}

function getActivityPresenterIds(db, activityId) {
  const rows = db.prepare(
    `SELECT source_id FROM edges WHERE relation = 'presents' AND target_id = ?`
  ).all(activityId);
  return rows.map((r) => r.source_id);
}

function canEditActivity(db, activityId, tokenPersonId) {
  const activity = db.prepare(
    'SELECT creator_id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL'
  ).get(activityId, 'activity');
  if (!activity) return false;
  if (activity.creator_id === tokenPersonId) return true;
  return getActivityPresenterIds(db, activityId).includes(tokenPersonId);
}

function validateActivityContent(content, { allowPartial = false } = {}) {
  if (!content || typeof content !== 'object') {
    return { ok: false, reason: 'activity: content must be an object' };
  }
  if (!allowPartial || Object.hasOwn(content, 'title')) {
    if (typeof content.title !== 'string' || !content.title.trim()) {
      return { ok: false, reason: 'activity: title is required' };
    }
  }
  if (!allowPartial) {
    if (!content.day || typeof content.day !== 'string' || !content.day.trim()) {
      return { ok: false, reason: 'activity: day is required' };
    }
  }
  if (Object.hasOwn(content, 'day') && content.day !== undefined && content.day !== null) {
    if (typeof content.day !== 'string') {
      return { ok: false, reason: 'activity: day must be a string' };
    }
  }
  if (Object.hasOwn(content, 'description') && content.description !== undefined && content.description !== null) {
    if (typeof content.description !== 'string') {
      return { ok: false, reason: 'activity: description must be a string' };
    }
  }
  if (Object.hasOwn(content, 'time_start') && content.time_start !== undefined && content.time_start !== null) {
    if (typeof content.time_start !== 'string') {
      return { ok: false, reason: 'activity: time_start must be a string' };
    }
  }
  if (Object.hasOwn(content, 'time_end') && content.time_end !== undefined && content.time_end !== null) {
    if (typeof content.time_end !== 'string') {
      return { ok: false, reason: 'activity: time_end must be a string' };
    }
  }
  return { ok: true };
}

function resolveEdgeIdentity(db, op, data) {
  let relation = data.relation;
  let sourceId = data.source_id;
  let targetId = data.target_id;

  if (!relation || !sourceId || !targetId) {
    const edge = db.prepare('SELECT source_id, target_id, relation FROM edges WHERE id = ?').get(op.item_id);
    if (edge) {
      relation = relation || edge.relation;
      sourceId = sourceId || edge.source_id;
      targetId = targetId || edge.target_id;
    }
  }

  return { relation, sourceId, targetId };
}

/**
 * @param {Object} op
 * @param {string} tokenPersonId
 * @param {import('better-sqlite3').Database} db
 * @returns {{ ok: true } | { ok: false, reason: string }}
 */
export function validatePermission(op, tokenPersonId, db) {
  if (op.author_id !== tokenPersonId) {
    return { ok: false, reason: 'author_id does not match authenticated user' };
  }

  const data = parseJson(op.data, null);
  if (!data || typeof data !== 'object') {
    return { ok: false, reason: 'invalid op.data payload' };
  }

  if (op.table_name === 'items' && op.type === 'create') {
    if (data.creator_id && data.creator_id !== tokenPersonId) {
      return { ok: false, reason: 'create item: creator_id must match authenticated user' };
    }
    if (data.id && data.id !== op.item_id) {
      return { ok: false, reason: 'create item: data.id must match item_id' };
    }

    if (data.type === 'chat_seen') {
      if (!data.id || !data.id.startsWith(`${tokenPersonId}-chatseen-`)) {
        return { ok: false, reason: 'chat_seen: id must start with own person id' };
      }
    }

    if (data.type === 'post') {
      const content = parseJson(data.content, null);
      const v = validatePostContent(content, { allowPartial: false });
      if (!v.ok) return v;
    }

    if (data.type === 'node') {
      const content = parseJson(data.content, null);
      const v = validateNodeContent(content);
      if (!v.ok) return v;
    }

    if (data.type === 'activity') {
      const content = parseJson(data.content, null);
      const v = validateActivityContent(content, { allowPartial: false });
      if (!v.ok) return v;
    }

    if (data.type === 'tag') {
      const content = parseJson(typeof data.content === 'string' ? data.content : JSON.stringify(data.content), null);
      const v = validateTagContent(db, content, null);
      if (!v.ok) return v;
    }
  }

  if (op.table_name === 'items' && (op.type === 'update' || op.type === 'delete')) {
    const item = db.prepare('SELECT creator_id, type FROM items WHERE id = ?').get(op.item_id);
    if (item) {
      // Node updates can be made by node admins as well.
      if (op.type === 'update' && item.type === 'node') {
        const nodeCtx = getNodeContext(db, op.item_id, tokenPersonId);
        if (!nodeCtx) return { ok: false, reason: 'update node: target node not found' };
        if (nodeCtx.creatorId !== tokenPersonId && !nodeCtx.isAdmin) {
          return { ok: false, reason: 'update node: only node creator/admin can edit this node' };
        }
      } else if (op.type === 'update' && item.type === 'activity') {
        if (!canEditActivity(db, op.item_id, tokenPersonId)) {
          return { ok: false, reason: 'update activity: only creator or presenter can edit' };
        }
      } else if (op.type === 'update' && item.type === 'tag') {
        // Tags have collaborative description — anyone can update
      } else if (item.creator_id !== tokenPersonId) {
        return { ok: false, reason: 'only the creator can update/delete this item' };
      }
    }

    if (op.type === 'update' && item?.type === 'tag' && data.content) {
      const content = parseJson(data.content, null);
      const v = validateTagContent(db, content, op.item_id, { allowPartial: true });
      if (!v.ok) return v;
    }

    if (op.type === 'update' && item?.type === 'post' && data.content) {
      const content = parseJson(data.content, null);
      const v = validatePostContent(content, { allowPartial: true });
      if (!v.ok) return v;
    }

    if (op.type === 'update' && item?.type === 'node' && data.content) {
      const content = parseJson(data.content, null);
      const v = validateNodeContent(content);
      if (!v.ok) return v;
    }

    if (op.type === 'update' && item?.type === 'activity' && data.content) {
      const content = parseJson(data.content, null);
      const v = validateActivityContent(content, { allowPartial: true });
      if (!v.ok) return v;
    }
  }

  if (op.table_name === 'edges' && op.type === 'create') {
    if (data.id && data.id !== op.item_id) {
      return { ok: false, reason: 'create edge: data.id must match item_id' };
    }
    if (data.creator_id && data.creator_id !== tokenPersonId) {
      return { ok: false, reason: 'create edge: creator_id must match authenticated user' };
    }

    const relation = data.relation;

    if (relation === 'interested_in' || relation === 'following') {
      if (data.source_id !== tokenPersonId) {
        return { ok: false, reason: `${relation}: source_id must be the authenticated user` };
      }
    }

    if (relation === 'member_of') {
      if (data.source_id !== tokenPersonId) {
        return { ok: false, reason: 'member_of: source_id must be the authenticated user' };
      }
      const ctx = getNodeContext(db, data.target_id, tokenPersonId);
      if (!ctx) return { ok: false, reason: 'member_of: target node not found' };
      if (ctx.joinPolicy === 'invite') return { ok: false, reason: 'member_of: invite join is not available in MVP' };
    }

    if (relation === 'admin_of') {
      const ctx = getNodeContext(db, data.target_id, tokenPersonId);
      if (!ctx) return { ok: false, reason: 'admin_of: target node not found' };
      if (!ctx.isAdmin && ctx.creatorId !== tokenPersonId) {
        return { ok: false, reason: 'admin_of: only node creator/admin can assign admins' };
      }
      const targetPerson = db.prepare('SELECT id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL')
        .get(data.source_id, 'person');
      if (!targetPerson) return { ok: false, reason: 'admin_of: source must be an existing person' };
    }

    if (relation === 'posted_in') {
      const srcPost = db.prepare('SELECT creator_id, content FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL')
        .get(data.source_id, 'post');
      if (!srcPost || srcPost.creator_id !== tokenPersonId) {
        return { ok: false, reason: 'posted_in: source must be a post created by you' };
      }
      const postContent = parseJson(srcPost.content, {});
      const scope = normalizeScope(postContent.scope);
      if (scope === 'node') {
        const ctx = getNodeContext(db, data.target_id, tokenPersonId);
        if (!ctx) return { ok: false, reason: 'posted_in: target node not found' };
        if (ctx.discovery === 'unlisted' && !ctx.isMember) {
          return { ok: false, reason: 'posted_in: only members can post in unlisted nodes' };
        }
        if (ctx.writePolicy === 'admins' && !ctx.isAdmin) {
          return { ok: false, reason: 'posted_in: admins only' };
        }
      } else if (scope === 'activity') {
        const activity = db.prepare('SELECT id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL')
          .get(data.target_id, 'activity');
        if (!activity) return { ok: false, reason: 'posted_in: target activity not found' };
      } else {
        return { ok: false, reason: 'posted_in: post scope must be node or activity' };
      }

      const existing = db.prepare(
        `SELECT target_id
         FROM edges
         WHERE source_id = ? AND relation = 'posted_in'
         LIMIT 1`
      ).get(data.source_id);
      if (existing && existing.target_id !== data.target_id) {
        return { ok: false, reason: 'posted_in: source post already has an origin' };
      }
    }

    if (relation === 'child_of') {
      const srcItem = db.prepare('SELECT type, creator_id FROM items WHERE id = ? AND deleted_at IS NULL')
        .get(data.source_id);
      if (!srcItem || srcItem.creator_id !== tokenPersonId) {
        return { ok: false, reason: 'child_of: source must be an item created by you' };
      }
      if (!['link', 'note'].includes(srcItem.type)) {
        return { ok: false, reason: 'child_of: source must be link or note' };
      }

      const target = db.prepare('SELECT type FROM items WHERE id = ? AND deleted_at IS NULL').get(data.target_id);
      if (!target || target.type !== 'node') {
        return { ok: false, reason: 'child_of: target must be a node (MVP)' };
      }

      const ctx = getNodeContext(db, data.target_id, tokenPersonId);
      if (!ctx) return { ok: false, reason: 'child_of: target node not found' };
      if (ctx.discovery === 'unlisted' && !ctx.isMember) {
        return { ok: false, reason: 'child_of: only members can write in unlisted nodes' };
      }
      if (ctx.writePolicy === 'admins' && !ctx.isAdmin) {
        return { ok: false, reason: 'child_of: admins only' };
      }
    }

    if (relation === 'connected_to') {
      const sourceNode = getNodeContext(db, data.source_id, tokenPersonId);
      if (!sourceNode) return { ok: false, reason: 'connected_to: source node not found' };
      if (sourceNode.discovery === 'unlisted' && !sourceNode.isMember) {
        return { ok: false, reason: 'connected_to: only members can edit unlisted nodes' };
      }
      if (sourceNode.writePolicy === 'admins' && !sourceNode.isAdmin) {
        return { ok: false, reason: 'connected_to: admins only' };
      }
      const target = db.prepare('SELECT type FROM items WHERE id = ? AND deleted_at IS NULL').get(data.target_id);
      if (!target || !['activity', 'node'].includes(target.type)) {
        return { ok: false, reason: 'connected_to: target must be activity or node' };
      }
    }

    if (relation === 'relates_to' || relation === 'tagged_with') {
      const target = db.prepare('SELECT type FROM items WHERE id = ? AND deleted_at IS NULL').get(data.target_id);
      if (!target || target.type !== 'tag') {
        return { ok: false, reason: `${relation}: target must be a tag` };
      }

      const source = db.prepare('SELECT type FROM items WHERE id = ? AND deleted_at IS NULL').get(data.source_id);
      if (!source) return { ok: false, reason: `${relation}: source item not found` };

      if (source.type === 'node') {
        const sourceCtx = getNodeContext(db, data.source_id, tokenPersonId);
        if (!sourceCtx) return { ok: false, reason: `${relation}: source node not found` };
        if (sourceCtx.creatorId !== tokenPersonId && !sourceCtx.isAdmin) {
          return { ok: false, reason: `${relation}: only node creator/admin can edit node tags` };
        }
      } else if (source.type === 'activity') {
        if (!canEditActivity(db, data.source_id, tokenPersonId)) {
          return { ok: false, reason: `${relation}: only activity creator/presenter can edit activity tags` };
        }
      }
    }

    if (relation === 'shared_in') {
      const srcPost = db.prepare('SELECT id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL')
        .get(data.source_id, 'post');
      if (!srcPost) return { ok: false, reason: 'shared_in: source must be a post' };

      const origin = db.prepare(
        `SELECT target_id
         FROM edges
         WHERE source_id = ? AND relation = 'posted_in'
         LIMIT 1`
      ).get(data.source_id);
      if (!origin) return { ok: false, reason: 'shared_in: source post has no posted_in origin' };

      const originCtx = getNodeContext(db, origin.target_id, tokenPersonId);
      const targetCtx = getNodeContext(db, data.target_id, tokenPersonId);
      if (!originCtx || !targetCtx) {
        return { ok: false, reason: 'shared_in: origin/target node not found' };
      }
      if (originCtx.discovery !== 'listed' || targetCtx.discovery !== 'listed') {
        return { ok: false, reason: 'shared_in: only listed nodes can exchange shared posts' };
      }
      if (!targetCtx.isMember) {
        return { ok: false, reason: 'shared_in: you must be a member of target node' };
      }
    }

    if (relation === 'reply_to') {
      const srcPost = db.prepare('SELECT creator_id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL')
        .get(data.source_id, 'post');
      if (!srcPost || srcPost.creator_id !== tokenPersonId) {
        return { ok: false, reason: 'reply_to: source must be a post created by you' };
      }
      const tgtPost = db.prepare('SELECT creator_id, content FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL')
        .get(data.target_id, 'post');
      if (!tgtPost) {
        return { ok: false, reason: 'reply_to: target must be an existing post' };
      }
      const tgtContent = parseJson(tgtPost.content, {});
      if (tgtContent.is_private && tgtPost.creator_id !== tokenPersonId) {
        return { ok: false, reason: 'reply_to: cannot reply to a private post by another person' };
      }

      const postedIn = db.prepare(
        `SELECT target_id
         FROM edges
         WHERE source_id = ? AND relation = 'posted_in'
         LIMIT 1`
      ).get(data.target_id);
      if (postedIn) {
        const ctx = getNodeContext(db, postedIn.target_id, tokenPersonId);
        if (ctx && ctx.discovery === 'unlisted' && !ctx.isMember) {
          return { ok: false, reason: 'reply_to: cannot reply to post from restricted node' };
        }
        if (ctx && ctx.writePolicy === 'admins' && !ctx.isAdmin) {
          return { ok: false, reason: 'reply_to: admins only' };
        }
      }
    }

    if (relation === 'references') {
      const srcPost = db.prepare('SELECT creator_id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL')
        .get(data.source_id, 'post');
      if (!srcPost || srcPost.creator_id !== tokenPersonId) {
        return { ok: false, reason: 'references: source must be a post created by you' };
      }
      const allowedTypes = ['activity', 'person', 'node', 'tag', 'space'];
      const tgtItem = db.prepare('SELECT type FROM items WHERE id = ? AND deleted_at IS NULL').get(data.target_id);
      if (!tgtItem || !allowedTypes.includes(tgtItem.type)) {
        return { ok: false, reason: 'references: target must be an existing item of allowed type' };
      }
    }

    if (relation === 'presents') {
      const sourcePerson = db.prepare(
        'SELECT id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL'
      ).get(data.source_id, 'person');
      if (!sourcePerson) {
        return { ok: false, reason: 'presents: source must be an existing person' };
      }
      const targetActivity = db.prepare(
        'SELECT id, creator_id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL'
      ).get(data.target_id, 'activity');
      if (!targetActivity) {
        return { ok: false, reason: 'presents: target must be an existing activity' };
      }
      if (!canEditActivity(db, data.target_id, tokenPersonId)) {
        return { ok: false, reason: 'presents: only creator or presenter can add presenters' };
      }
    }

    if (relation === 'located_at') {
      const srcActivity = db.prepare(
        'SELECT id, creator_id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL'
      ).get(data.source_id, 'activity');
      if (!srcActivity) {
        return { ok: false, reason: 'located_at: source must be an existing activity' };
      }
      if (!canEditActivity(db, data.source_id, tokenPersonId)) {
        return { ok: false, reason: 'located_at: only creator or presenter can set location' };
      }
      const targetSpace = db.prepare(
        'SELECT id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL'
      ).get(data.target_id, 'space');
      if (!targetSpace) {
        return { ok: false, reason: 'located_at: target must be an existing space' };
      }
    }

    if (relation === 'sent_to') {
      const msg = db.prepare('SELECT creator_id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL')
        .get(data.source_id, 'message');
      if (!msg || msg.creator_id !== tokenPersonId) {
        return { ok: false, reason: 'sent_to: source must be a message created by you' };
      }
      const target = db.prepare('SELECT id FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL')
        .get(data.target_id, 'person');
      if (!target) {
        return { ok: false, reason: 'sent_to: target must be an existing person' };
      }
    }
  }

  if (op.table_name === 'edges' && op.type === 'delete') {
    const { relation, sourceId, targetId } = resolveEdgeIdentity(db, op, data);

    if (relation === 'interested_in' || relation === 'following') {
      if (sourceId !== tokenPersonId) {
        return { ok: false, reason: `delete ${relation}: source_id must be the authenticated user` };
      }
    }

    if (relation === 'member_of') {
      const ctx = getNodeContext(db, targetId, tokenPersonId);
      if (!ctx) return { ok: false, reason: 'delete member_of: target node not found' };
      if (sourceId !== tokenPersonId && !ctx.isAdmin) {
        return { ok: false, reason: 'delete member_of: only self or node admin can remove membership' };
      }
    }

    if (relation === 'admin_of') {
      const ctx = getNodeContext(db, targetId, tokenPersonId);
      if (!ctx) return { ok: false, reason: 'delete admin_of: target node not found' };
      if (sourceId !== tokenPersonId && !ctx.isAdmin) {
        return { ok: false, reason: 'delete admin_of: only self or node admin can remove admin' };
      }
      const adminCount = db.prepare(
        `SELECT COUNT(DISTINCT source_id) AS n
         FROM edges
         WHERE relation = 'admin_of' AND target_id = ?`
      ).get(targetId)?.n || 0;
      if (adminCount <= 1) {
        return { ok: false, reason: 'delete admin_of: node must keep at least one admin' };
      }
    }

    if (relation === 'sent_to') {
      if (sourceId) {
        const msg = db.prepare('SELECT creator_id FROM items WHERE id = ?').get(sourceId);
        if (msg && msg.creator_id !== tokenPersonId) {
          return { ok: false, reason: 'delete sent_to: only the message author can delete this edge' };
        }
      }
    }

    if (relation === 'reply_to' || relation === 'references') {
      if (sourceId) {
        const srcPost = db.prepare('SELECT creator_id FROM items WHERE id = ?').get(sourceId);
        if (srcPost && srcPost.creator_id !== tokenPersonId) {
          return { ok: false, reason: `delete ${relation}: only the post author can delete this edge` };
        }
      }
    }

    if (relation === 'posted_in' || relation === 'shared_in') {
      if (sourceId) {
        const srcPost = db.prepare('SELECT creator_id FROM items WHERE id = ?').get(sourceId);
        if (srcPost && srcPost.creator_id !== tokenPersonId) {
          return { ok: false, reason: `delete ${relation}: only the post author can delete this edge` };
        }
      }
    }

    if (relation === 'child_of') {
      if (sourceId) {
        const sourceItem = db.prepare('SELECT creator_id FROM items WHERE id = ?').get(sourceId);
        if (sourceItem && sourceItem.creator_id !== tokenPersonId) {
          return { ok: false, reason: 'delete child_of: only the item author can delete this edge' };
        }
      }
    }

    if (relation === 'connected_to') {
      const sourceCtx = getNodeContext(db, sourceId, tokenPersonId);
      if (!sourceCtx) return { ok: false, reason: 'delete connected_to: source node not found' };
      if (sourceCtx.writePolicy === 'admins' && !sourceCtx.isAdmin) {
        return { ok: false, reason: 'delete connected_to: admins only' };
      }
      if (sourceCtx.writePolicy === 'all' && !tokenPersonId) {
        return { ok: false, reason: 'delete connected_to: authentication required' };
      }
    }

    if (relation === 'presents') {
      if (targetId) {
        if (!canEditActivity(db, targetId, tokenPersonId)) {
          return { ok: false, reason: 'delete presents: only creator or presenter can remove presenters' };
        }
      }
    }

    if (relation === 'located_at') {
      if (sourceId) {
        if (!canEditActivity(db, sourceId, tokenPersonId)) {
          return { ok: false, reason: 'delete located_at: only creator or presenter can remove location' };
        }
      }
    }

    if (relation === 'relates_to' || relation === 'tagged_with') {
      const source = sourceId
        ? db.prepare('SELECT type FROM items WHERE id = ? AND deleted_at IS NULL').get(sourceId)
        : null;
      if (source && source.type === 'node') {
        const sourceCtx = getNodeContext(db, sourceId, tokenPersonId);
        if (!sourceCtx) return { ok: false, reason: `delete ${relation}: source node not found` };
        if (sourceCtx.creatorId !== tokenPersonId && !sourceCtx.isAdmin) {
          return { ok: false, reason: `delete ${relation}: only node creator/admin can edit node tags` };
        }
      } else if (source && source.type === 'activity') {
        if (!canEditActivity(db, sourceId, tokenPersonId)) {
          return { ok: false, reason: `delete ${relation}: only activity creator/presenter can edit activity tags` };
        }
      }
    }
  }

  return { ok: true };
}
