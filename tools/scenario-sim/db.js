import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { REPO_ROOT, compareByCreatedThenId, compareEdges, hashString } from './common.js';

export function serverDbPath(repoRoot = REPO_ROOT) {
  return path.join(repoRoot, 'server', 'lablab.db');
}

export function serverMigrationsDir(repoRoot = REPO_ROOT) {
  return path.join(repoRoot, 'server', 'src', 'db', 'migrations');
}

export function openServerDb({ repoRoot = REPO_ROOT, dbPath = serverDbPath(repoRoot) } = {}) {
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = OFF');
  runMigrations(db, serverMigrationsDir(repoRoot));
  return db;
}

export function runMigrations(db, migrationsDir) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    )
  `);
  const applied = new Set(db.prepare('SELECT filename FROM schema_migrations').all().map(r => r.filename));
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    db.transaction(() => {
      db.exec(sql);
      db.prepare('INSERT INTO schema_migrations (filename, applied_at) VALUES (?, ?)').run(file, new Date().toISOString());
    })();
  }
}

export function prepareInsertStatements(db) {
  return {
    insertItem: db.prepare(`
      INSERT OR REPLACE INTO items (id, type, creator_id, content, created_at, updated_at, deleted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `),
    insertEdge: db.prepare(`
      INSERT OR IGNORE INTO edges (id, source_id, target_id, relation, creator_id, position, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `),
    upsertPassphrase: db.prepare(`
      INSERT OR IGNORE INTO passphrases (word1, word2, person_id, created_at)
      VALUES (?, ?, NULL, ?)
    `),
    linkPassphrase: db.prepare(`UPDATE passphrases SET person_id = ? WHERE word1 = ? AND word2 = ?`),
  };
}

export function insertItem(stmts, row) {
  const content = typeof row.content === 'string' ? row.content : JSON.stringify(row.content);
  stmts.insertItem.run(
    row.id,
    row.type,
    row.creator_id ?? null,
    content,
    row.created_at,
    row.updated_at ?? row.created_at,
    row.deleted_at ?? null,
  );
}

export function insertEdge(stmts, row) {
  stmts.insertEdge.run(
    row.id,
    row.source_id,
    row.target_id,
    row.relation,
    row.creator_id ?? null,
    row.position ?? 0,
    row.created_at,
  );
}

export function ensurePassphrasesForPeople(db, stmts, people) {
  const now = new Date().toISOString();
  for (const p of people) {
    stmts.upsertPassphrase.run(p.passphrase.word1, p.passphrase.word2, now);
    stmts.linkPassphrase.run(p.person_id, p.passphrase.word1, p.passphrase.word2);
  }
}

export function cleanupByPrefixes(db, prefixes) {
  const list = [...new Set((prefixes || []).filter(Boolean))];
  if (list.length === 0) return { items: 0, edges: 0, passphrases: 0, ops: 0 };

  let deletedItems = 0;
  let deletedEdges = 0;
  let clearedPass = 0;
  let deletedOps = 0;

  const delItemLike = db.prepare('DELETE FROM items WHERE id LIKE ?');
  const delEdgeLike = db.prepare('DELETE FROM edges WHERE id LIKE ?');
  const delOpsLike = db.prepare('DELETE FROM ops WHERE id LIKE ?');
  const clearPassLike = db.prepare('UPDATE passphrases SET person_id = NULL WHERE person_id LIKE ?');
  const maxSeqStmt = db.prepare('SELECT COALESCE(MAX(seq), 0) AS n FROM ops');
  const setNextSeqStmt = db.prepare("UPDATE sync_meta SET value = ? WHERE key = 'next_seq'");

  const tx = db.transaction(() => {
    for (const prefix of list) {
      deletedOps += delOpsLike.run(`${prefix}%`).changes;
      deletedEdges += delEdgeLike.run(`${prefix}%`).changes;
      deletedItems += delItemLike.run(`${prefix}%`).changes;
      clearedPass += clearPassLike.run(`${prefix}%`).changes;
    }
    try {
      const maxSeq = maxSeqStmt.get().n || 0;
      setNextSeqStmt.run(String(maxSeq + 1));
    } catch {
      // sync_meta may not exist yet on a brand-new DB before migrations; safe to ignore.
    }
  });

  tx();
  return { items: deletedItems, edges: deletedEdges, passphrases: clearedPass, ops: deletedOps };
}

export function applyDirectOp(db, op) {
  const data = typeof op.data === 'string' ? JSON.parse(op.data) : op.data;

  if (op.type === 'create' && op.table_name === 'items') {
    const content = typeof data.content === 'string' ? data.content : JSON.stringify(data.content);
    db.prepare(
      `INSERT OR REPLACE INTO items (id, type, creator_id, content, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(data.id, data.type, data.creator_id, content, data.created_at, data.updated_at, data.deleted_at ?? null);
    return;
  }

  if (op.type === 'create' && op.table_name === 'edges') {
    db.prepare(
      `INSERT OR IGNORE INTO edges (id, source_id, target_id, relation, creator_id, position, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(data.id, data.source_id, data.target_id, data.relation, data.creator_id ?? null, data.position ?? 0, data.created_at);
    return;
  }

  if (op.type === 'update' && op.table_name === 'items') {
    const content = typeof data.content === 'string' ? data.content : JSON.stringify(data.content);
    db.prepare('UPDATE items SET content = ?, updated_at = ? WHERE id = ?').run(content, data.updated_at, data.id || op.item_id);
    return;
  }

  if (op.type === 'delete' && op.table_name === 'items') {
    const ts = data.deleted_at || op.timestamp || new Date().toISOString();
    db.prepare('UPDATE items SET deleted_at = ?, updated_at = ? WHERE id = ?').run(ts, ts, op.item_id);
    return;
  }

  if (op.type === 'delete' && op.table_name === 'edges') {
    if (data.source_id && data.target_id && data.relation) {
      db.prepare('DELETE FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?')
        .run(data.source_id, data.target_id, data.relation);
    } else {
      db.prepare('DELETE FROM edges WHERE id = ?').run(op.item_id);
    }
    return;
  }

  throw new Error(`Unsupported op for direct apply: ${op.type} ${op.table_name}`);
}

export function collectDbCounts(db) {
  const itemRows = db.prepare("SELECT type, COUNT(*) AS n FROM items WHERE deleted_at IS NULL GROUP BY type ORDER BY type").all();
  const edgeRows = db.prepare('SELECT relation, COUNT(*) AS n FROM edges GROUP BY relation ORDER BY relation').all();
  const itemsByType = Object.fromEntries(itemRows.map(r => [r.type, r.n]));
  const edgesByRelation = Object.fromEntries(edgeRows.map(r => [r.relation, r.n]));
  const totals = {
    items: itemRows.reduce((s, r) => s + r.n, 0),
    edges: edgeRows.reduce((s, r) => s + r.n, 0),
    ops: db.prepare('SELECT COUNT(*) AS n FROM ops').get().n,
  };
  return { itemsByType, edgesByRelation, totals };
}

export function hashStateCanonical(db) {
  const items = db.prepare('SELECT id, type, creator_id, content, created_at, updated_at, deleted_at FROM items WHERE deleted_at IS NULL').all();
  const edges = db.prepare('SELECT id, source_id, target_id, relation, creator_id, position, created_at FROM edges').all();

  items.sort(compareByCreatedThenId);
  edges.sort(compareEdges);

  return hashString(JSON.stringify({ items, edges }));
}
