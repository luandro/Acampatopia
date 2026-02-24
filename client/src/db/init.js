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
  // Serializar em chunks pra não estourar call stack com spread
  const chunks = [];
  const chunkSize = 8192;
  for (let i = 0; i < data.length; i += chunkSize) {
    chunks.push(String.fromCharCode.apply(null, data.subarray(i, i + chunkSize)));
  }
  const base64 = btoa(chunks.join(''));
  localStorage.setItem(DB_KEY, base64);
}

export function resetDb() {
  if (db) { db.close(); db = null; }
  localStorage.removeItem(DB_KEY);
}

export function closeDb() {
  if (db) {
    saveDb();
    db.close();
    db = null;
  }
}
