/**
 * Validação de permissões v1 (mínima).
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

  // Edges: interested_in e following — source_id deve ser o próprio
  if (op.table_name === 'edges' && op.type === 'create') {
    const relation = data.relation;
    if (relation === 'interested_in' || relation === 'following') {
      if (data.source_id !== tokenPersonId) {
        return { ok: false, reason: `${relation}: source_id must be the authenticated user` };
      }
    }
  }

  // Items update/delete: creator_id deve ser o autor
  if (op.table_name === 'items' && (op.type === 'update' || op.type === 'delete')) {
    const item = db.prepare('SELECT creator_id FROM items WHERE id = ?').get(op.item_id);
    if (item && item.creator_id !== tokenPersonId) {
      return { ok: false, reason: 'only the creator can update/delete this item' };
    }
  }

  return { ok: true };
}
