import { getDb, saveDb } from './init.js';
import { getDeviceId, uuid } from './device.js';
import { isPerfEnabled, measureSync } from '../perf/index.js';

/**
 * Executa uma mutação atômica: aplica a mudança no banco local E insere uma op
 * na tabela ops, tudo dentro de uma transação SQLite. saveDb() é chamado uma vez.
 *
 * @param {Object} opts
 * @param {'create'|'update'|'delete'} opts.opType
 * @param {'items'|'edges'} opts.table
 * @param {string} opts.itemId
 * @param {Object} opts.data - snapshot completo da row (ver contrato em plano-sync.md)
 * @param {string} opts.authorId
 */
export function mutate({ opType, table, itemId, data, authorId }) {
  const perfMeta = isPerfEnabled() ? { opType, table } : undefined;
  return measureSync('db.mutate', () => {
    const db = getDb();
    const deviceId = getDeviceId();
    const now = new Date().toISOString();
    const opId = uuid();

    db.run('BEGIN');
    try {
      // 1. Aplicar a mutação
      applyMutation(db, opType, table, itemId, data);

      // 2. Inserir a op
      const opStmt = db.prepare(
        `INSERT INTO ops (id, seq, type, table_name, item_id, data, author_id, device_id, timestamp, synced)
         VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, 0)`
      );
      opStmt.bind([opId, opType, table, itemId, JSON.stringify(data), authorId, deviceId, now]);
      opStmt.step();
      opStmt.free();

      db.run('COMMIT');
    } catch (err) {
      db.run('ROLLBACK');
      throw err;
    }

    saveDb();
  }, perfMeta);
}

function applyMutation(db, opType, table, itemId, data) {
  let stmt;

  if (opType === 'create' && table === 'items') {
    stmt = db.prepare(
      `INSERT OR REPLACE INTO items (id, type, creator_id, content, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    stmt.bind([
      data.id, data.type, data.creator_id,
      typeof data.content === 'string' ? data.content : JSON.stringify(data.content),
      data.created_at, data.updated_at, data.deleted_at ?? null,
    ]);
  } else if (opType === 'create' && table === 'edges') {
    stmt = db.prepare(
      `INSERT OR IGNORE INTO edges (id, source_id, target_id, relation, creator_id, position, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    stmt.bind([
      data.id, data.source_id, data.target_id, data.relation,
      data.creator_id, data.position ?? 0, data.created_at,
    ]);
  } else if (opType === 'update' && table === 'items') {
    const content = typeof data.content === 'string' ? data.content : JSON.stringify(data.content);
    stmt = db.prepare(`UPDATE items SET content = ?, updated_at = ? WHERE id = ?`);
    stmt.bind([content, data.updated_at, itemId]);
  } else if (opType === 'delete' && table === 'items') {
    stmt = db.prepare(`UPDATE items SET deleted_at = ?, updated_at = ? WHERE id = ?`);
    stmt.bind([data.deleted_at, data.deleted_at, itemId]);
  } else if (opType === 'delete' && table === 'edges') {
    if (data.source_id && data.target_id && data.relation) {
      stmt = db.prepare(`DELETE FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?`);
      stmt.bind([data.source_id, data.target_id, data.relation]);
    } else {
      stmt = db.prepare(`DELETE FROM edges WHERE id = ?`);
      stmt.bind([itemId]);
    }
  } else {
    throw new Error(`mutate: unknown opType=${opType} table=${table}`);
  }

  stmt.step();
  stmt.free();
}
