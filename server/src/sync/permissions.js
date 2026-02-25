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
    // sent_to: validar source é message do author, target é person existente
    if (relation === 'sent_to') {
      const msg = db.prepare('SELECT creator_id FROM items WHERE id = ? AND type = ?')
        .get(data.source_id, 'message');
      if (!msg || msg.creator_id !== tokenPersonId) {
        return { ok: false, reason: 'sent_to: source must be a message created by you' };
      }
      const target = db.prepare('SELECT id FROM items WHERE id = ? AND type = ?')
        .get(data.target_id, 'person');
      if (!target) {
        return { ok: false, reason: 'sent_to: target must be an existing person' };
      }
    }
  }

  // ── Delete de edges: validar ownership ──
  if (op.table_name === 'edges' && op.type === 'delete') {
    const relation = data.relation;
    if (relation === 'interested_in' || relation === 'following') {
      if (data.source_id !== tokenPersonId) {
        return { ok: false, reason: `delete ${relation}: source_id must be the authenticated user` };
      }
    }
    // sent_to: só participante da conversa (remetente da message)
    if (relation === 'sent_to') {
      if (data.source_id) {
        const msg = db.prepare('SELECT creator_id FROM items WHERE id = ?').get(data.source_id);
        if (msg && msg.creator_id !== tokenPersonId) {
          return { ok: false, reason: 'delete sent_to: only the message author can delete this edge' };
        }
      }
    }
  }

  // ── Update/delete de items: creator_id deve ser o autor ──
  if (op.table_name === 'items' && (op.type === 'update' || op.type === 'delete')) {
    const item = db.prepare('SELECT creator_id FROM items WHERE id = ?').get(op.item_id);
    if (item && item.creator_id !== tokenPersonId) {
      return { ok: false, reason: 'only the creator can update/delete this item' };
    }
  }

  return { ok: true };
}
