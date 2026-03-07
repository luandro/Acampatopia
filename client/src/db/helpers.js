import { getDb, saveDb } from './init.js';
import { isPerfEnabled, measureSync } from '../perf/index.js';

function summarizeSql(sql) {
  const compact = String(sql || '').replace(/\s+/g, ' ').trim();
  if (!compact) return '';
  return compact.length > 180 ? `${compact.slice(0, 177)}...` : compact;
}

function buildSqlMeta(sql, params) {
  if (!isPerfEnabled()) return undefined;
  return {
    sql: summarizeSql(sql),
    paramCount: Array.isArray(params) ? params.length : 0,
  };
}

/**
 * Run a SELECT query and return all matching rows.
 * sql.js returns [{columns, values}], this converts to [{col: val}].
 */
export function queryAll(sql, params = []) {
  return measureSync('db.queryAll', () => {
    const db = getDb();
    const stmt = db.prepare(sql);
    if (params.length) stmt.bind(params);

    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }, buildSqlMeta(sql, params));
}

/**
 * Run a SELECT query and return the first row, or null.
 */
export function queryOne(sql, params = []) {
  return measureSync('db.queryOne', () => {
    const db = getDb();
    const stmt = db.prepare(sql);
    if (params.length) stmt.bind(params);

    let row = null;
    if (stmt.step()) {
      row = stmt.getAsObject();
    }
    stmt.free();
    return row;
  }, buildSqlMeta(sql, params));
}

/**
 * Execute a mutation (INSERT, UPDATE, DELETE).
 * Uses prepare/bind/step/free explicitly — db.run() com params não funciona no sql.js.
 * Calls saveDb() after mutation so changes persist to localStorage.
 */
export function execute(sql, params = []) {
  return measureSync('db.execute', () => {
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
  }, buildSqlMeta(sql, params));
}
