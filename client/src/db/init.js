import initSqlJs from 'sql.js';
import schema from './schema.sql?raw';

const DB_KEY = 'lablab-db';
let db = null;

export async function openDb() {
  if (db) return db;

  const SQL = await initSqlJs({
    locateFile: () => '/sql-wasm.wasm',
  });

  // Tentar restaurar banco salvo do localStorage
  const saved = localStorage.getItem(DB_KEY);
  if (saved) {
    const buf = Uint8Array.from(atob(saved), c => c.charCodeAt(0));
    db = new SQL.Database(buf);
  } else {
    db = new SQL.Database();
  }

  // Rodar schema (CREATE IF NOT EXISTS é seguro)
  db.run(schema);

  return db;
}

export function getDb() {
  if (!db) throw new Error('Database not initialized. Call openDb() first.');
  return db;
}

export function saveDb() {
  if (!db) return;
  const data = db.export();
  const base64 = btoa(String.fromCharCode(...data));
  localStorage.setItem(DB_KEY, base64);
}

export function closeDb() {
  if (db) {
    saveDb();
    db.close();
    db = null;
  }
}
