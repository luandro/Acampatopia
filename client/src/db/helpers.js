import { getDb, saveDb } from './init.js';

/**
 * Run a SELECT query and return all matching rows.
 * sql.js returns [{columns, values}], this converts to [{col: val}].
 */
export function queryAll(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);

  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

/**
 * Run a SELECT query and return the first row, or null.
 */
export function queryOne(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);

  let row = null;
  if (stmt.step()) {
    row = stmt.getAsObject();
  }
  stmt.free();
  return row;
}

/**
 * Execute a mutation (INSERT, UPDATE, DELETE).
 * Uses prepare/bind/step/free explicitly — db.run() com params não funciona no sql.js.
 * Calls saveDb() after mutation so changes persist to localStorage.
 */
export function execute(sql, params = []) {
  const db = getDb();
  if (params.length) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    stmt.step();
    stmt.free();
  } else {
    db.run(sql);
  }
  saveDb();
}
