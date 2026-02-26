import { PostType } from '../../../shared/types.js';

const VALID_POST_TYPES = Object.values(PostType);

/**
 * Validação de permissões v2 (endurecida).
 *
 * @param {Object} op - A op a validar
 * @param {string} tokenPersonId - Person ID derivado do X-Token
 * @param {import('better-sqlite3').Database} db
 * @returns {{ ok: true } | { ok: false, reason: string }}
 */
export function validatePermission(op, tokenPersonId, db) {
  // author_id deve corresponder ao token
  if (op.author_id !== tokenPersonId) {
    return { ok: false, reason: 'author_id does not match authenticated user' };
  }

  const data = typeof op.data === 'string' ? JSON.parse(op.data) : op.data;

  // ── Create de items ──
  if (op.table_name === 'items' && op.type === 'create') {
    // creator_id deve ser o próprio (impede forjar remetente)
    if (data.creator_id && data.creator_id !== tokenPersonId) {
      return { ok: false, reason: 'create item: creator_id must match authenticated user' };
    }
    // data.id deve ser consistente com item_id
    if (data.id && data.id !== op.item_id) {
      return { ok: false, reason: 'create item: data.id must match item_id' };
    }
    // chat_seen: id deve seguir padrão determinístico
    if (data.type === 'chat_seen') {
      if (!data.id || !data.id.startsWith(`${tokenPersonId}-chatseen-`)) {
        return { ok: false, reason: 'chat_seen: id must start with own person id' };
      }
    }
    // post: validar campos básicos
    if (data.type === 'post') {
      const content = typeof data.content === 'string' ? JSON.parse(data.content) : data.content;
      if (content.post_type && !VALID_POST_TYPES.includes(content.post_type)) {
        return { ok: false, reason: 'post: invalid post_type' };
      }
      if (typeof content.text !== 'string') {
        return { ok: false, reason: 'post: text must be a string' };
      }
      if (content.is_private !== undefined && typeof content.is_private !== 'boolean' && content.is_private !== 0 && content.is_private !== 1) {
        return { ok: false, reason: 'post: is_private must be boolean' };
      }
    }
  }

  // ── Create de edges ──
  if (op.table_name === 'edges' && op.type === 'create') {
    // data.id deve ser consistente com item_id
    if (data.id && data.id !== op.item_id) {
      return { ok: false, reason: 'create edge: data.id must match item_id' };
    }
    // creator_id deve ser o próprio
    if (data.creator_id && data.creator_id !== tokenPersonId) {
      return { ok: false, reason: 'create edge: creator_id must match authenticated user' };
    }
    // interested_in, following: source_id deve ser o próprio
    const relation = data.relation;
    if (relation === 'interested_in' || relation === 'following') {
      if (data.source_id !== tokenPersonId) {
        return { ok: false, reason: `${relation}: source_id must be the authenticated user` };
      }
    }
    // reply_to: source must be a post by the author, target must be a post
    if (relation === 'reply_to') {
      const srcPost = db.prepare('SELECT creator_id, content FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL')
        .get(data.source_id, 'post');
      if (!srcPost || srcPost.creator_id !== tokenPersonId) {
        return { ok: false, reason: 'reply_to: source must be a post created by you' };
      }
      const tgtPost = db.prepare('SELECT creator_id, content FROM items WHERE id = ? AND type = ? AND deleted_at IS NULL')
        .get(data.target_id, 'post');
      if (!tgtPost) {
        return { ok: false, reason: 'reply_to: target must be an existing post' };
      }
      // Cannot reply to a private post by another person
      const tgtContent = typeof tgtPost.content === 'string' ? JSON.parse(tgtPost.content) : tgtPost.content;
      if (tgtContent.is_private && tgtPost.creator_id !== tokenPersonId) {
        return { ok: false, reason: 'reply_to: cannot reply to a private post by another person' };
      }
    }
    // references: source must be a post by the author, target must exist and be in whitelist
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
    // sent_to: validar source é message do author, target é person existente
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

  // ── Delete de edges: validar ownership ──
  if (op.table_name === 'edges' && op.type === 'delete') {
    // Se payload não traz a tripla canônica, resolver pelo item_id no banco
    let relation = data.relation;
    let sourceId = data.source_id;
    let targetId = data.target_id;
    if (!relation || !sourceId) {
      const edge = db.prepare('SELECT source_id, target_id, relation, creator_id FROM edges WHERE id = ?').get(op.item_id);
      if (edge) {
        relation = relation || edge.relation;
        sourceId = sourceId || edge.source_id;
        targetId = targetId || edge.target_id;
      }
    }
    if (relation === 'interested_in' || relation === 'following') {
      if (sourceId !== tokenPersonId) {
        return { ok: false, reason: `delete ${relation}: source_id must be the authenticated user` };
      }
    }
    // sent_to: só participante da conversa (remetente da message)
    if (relation === 'sent_to') {
      if (sourceId) {
        const msg = db.prepare('SELECT creator_id FROM items WHERE id = ?').get(sourceId);
        if (msg && msg.creator_id !== tokenPersonId) {
          return { ok: false, reason: 'delete sent_to: only the message author can delete this edge' };
        }
      }
    }
    // reply_to, references: só o autor do post (source) pode deletar
    if (relation === 'reply_to' || relation === 'references') {
      if (sourceId) {
        const srcPost = db.prepare('SELECT creator_id FROM items WHERE id = ?').get(sourceId);
        if (srcPost && srcPost.creator_id !== tokenPersonId) {
          return { ok: false, reason: `delete ${relation}: only the post author can delete this edge` };
        }
      }
    }
  }

  // ── Update/delete de items: creator_id deve ser o autor ──
  if (op.table_name === 'items' && (op.type === 'update' || op.type === 'delete')) {
    const item = db.prepare('SELECT creator_id, type FROM items WHERE id = ?').get(op.item_id);
    if (item && item.creator_id !== tokenPersonId) {
      return { ok: false, reason: 'only the creator can update/delete this item' };
    }
    // Validar shape de post em update (mesmas regras do create)
    if (op.type === 'update' && item && item.type === 'post' && data.content) {
      const content = typeof data.content === 'string' ? JSON.parse(data.content) : data.content;
      if (content.post_type && !VALID_POST_TYPES.includes(content.post_type)) {
        return { ok: false, reason: 'post: invalid post_type' };
      }
      if (content.text !== undefined && typeof content.text !== 'string') {
        return { ok: false, reason: 'post: text must be a string' };
      }
      if (content.is_private !== undefined && typeof content.is_private !== 'boolean' && content.is_private !== 0 && content.is_private !== 1) {
        return { ok: false, reason: 'post: is_private must be boolean' };
      }
    }
  }

  return { ok: true };
}
