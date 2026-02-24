import crypto from 'crypto';

/**
 * Lê e incrementa next_seq atomicamente.
 * DEVE ser chamado dentro de uma transação.
 */
export function getNextSeq(db) {
  const row = db.prepare('SELECT value FROM sync_meta WHERE key = ?').get('next_seq');
  const seq = parseInt(row.value, 10);
  db.prepare('UPDATE sync_meta SET value = ? WHERE key = ?').run(String(seq + 1), 'next_seq');
  return seq;
}

/**
 * Aplica uma op recebida via push.
 * DEVE ser chamado dentro de uma transação.
 *
 * @returns {{ duplicate: boolean, seq: number }}
 */
export function applyOp(op, db) {
  // Checar duplicata
  const existing = db.prepare('SELECT seq FROM ops WHERE id = ?').get(op.id);
  if (existing) {
    return { duplicate: true, seq: existing.seq };
  }

  // Atribuir seq
  const seq = getNextSeq(db);

  // Inserir op
  db.prepare(
    `INSERT INTO ops (id, seq, type, table_name, item_id, data, author_id, device_id, timestamp, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
  ).run(op.id, seq, op.type, op.table_name, op.item_id, op.data, op.author_id, op.device_id, op.timestamp);

  // Aplicar no items/edges
  const data = typeof op.data === 'string' ? JSON.parse(op.data) : op.data;

  if (op.type === 'create') {
    if (op.table_name === 'items') {
      const content = typeof data.content === 'string' ? data.content : JSON.stringify(data.content);
      db.prepare(
        `INSERT OR REPLACE INTO items (id, type, creator_id, content, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(data.id, data.type, data.creator_id, content, data.created_at, data.updated_at, data.deleted_at ?? null);
    } else if (op.table_name === 'edges') {
      db.prepare(
        `INSERT OR IGNORE INTO edges (id, source_id, target_id, relation, creator_id, position, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(data.id, data.source_id, data.target_id, data.relation, data.creator_id, data.position ?? 0, data.created_at);
    }
  } else if (op.type === 'update' && op.table_name === 'items') {
    // LWW: comparar contra MAX(updated_at, COALESCE(deleted_at, ''))
    const current = db.prepare('SELECT updated_at, deleted_at FROM items WHERE id = ?').get(op.item_id);
    if (current) {
      const currentMax = current.deleted_at && current.deleted_at > current.updated_at
        ? current.deleted_at
        : current.updated_at;
      if (op.timestamp > currentMax) {
        const content = typeof data.content === 'string' ? data.content : JSON.stringify(data.content);
        db.prepare('UPDATE items SET content = ?, updated_at = ? WHERE id = ?')
          .run(content, data.updated_at, op.item_id);
      }
    }
  } else if (op.type === 'delete') {
    if (op.table_name === 'items') {
      // LWW: comparar contra updated_at. Atualizar ambos para consistência.
      const current = db.prepare('SELECT updated_at FROM items WHERE id = ?').get(op.item_id);
      if (current && op.timestamp > current.updated_at) {
        db.prepare('UPDATE items SET deleted_at = ?, updated_at = ? WHERE id = ?')
          .run(data.deleted_at || op.timestamp, op.timestamp, op.item_id);
      }
    } else if (op.table_name === 'edges') {
      // Delete semântico: se data tem source_id/target_id/relation, deletar por tripla
      // (resolve ghost interest multi-device — UUIDs diferentes para mesma relação lógica)
      if (data.source_id && data.target_id && data.relation) {
        db.prepare('DELETE FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?')
          .run(data.source_id, data.target_id, data.relation);
      } else {
        db.prepare('DELETE FROM edges WHERE id = ?').run(op.item_id);
      }
    }
  }

  return { duplicate: false, seq };
}

/**
 * Cria uma op server-side (device_id='server').
 * Usada pelo auth.js quando cria/atualiza person via API direta.
 * DEVE ser chamada dentro de uma transação.
 */
export function createServerOp(db, { type, table, itemId, data, authorId }) {
  const seq = getNextSeq(db);
  const opId = crypto.randomUUID();
  const now = new Date().toISOString();
  const dataStr = typeof data === 'string' ? data : JSON.stringify(data);

  db.prepare(
    `INSERT INTO ops (id, seq, type, table_name, item_id, data, author_id, device_id, timestamp, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'server', ?, 1)`
  ).run(opId, seq, type, table, itemId, dataStr, authorId, now);

  return { op_id: opId, seq };
}
