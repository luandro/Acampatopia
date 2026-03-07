import initSqlJs from 'sql.js';
import schema from './schema.sql?raw';

const LEGACY_DB_KEY = 'lablab-db';

const SNAPSHOT_DB_NAME = 'lablab-offline-cache';
const SNAPSHOT_DB_VERSION = 1;
const SNAPSHOT_STORE = 'kv';
const SNAPSHOT_KEY = 'sqlite-main';

const SAVE_DEBOUNCE_MS = 500;

let db = null;
let sqlPromise = null;

let snapshotPersistenceDisabled = false;
let snapshotKnownPresent = false;

let idbPromise = null;

let saveDirty = false;
let saveTimer = null;
let saveLoopPromise = null;
let saveEpoch = 0;
let saveSuspendedCount = 0;
let resetCleanupPromise = null;

function isQuotaExceeded(err) {
  if (!err) return false;
  if (typeof DOMException !== 'undefined' && err instanceof DOMException) {
    return err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014;
  }
  return String(err?.name || '').includes('QuotaExceeded');
}

function hasIndexedDb() {
  return typeof indexedDB !== 'undefined';
}

function idbRequest(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB request failed'));
  });
}

function idbTxDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction error'));
  });
}

async function openSnapshotStore() {
  if (snapshotPersistenceDisabled || !hasIndexedDb()) return null;
  if (idbPromise) return idbPromise;

  idbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(SNAPSHOT_DB_NAME, SNAPSHOT_DB_VERSION);
    req.onupgradeneeded = () => {
      const idb = req.result;
      if (!idb.objectStoreNames.contains(SNAPSHOT_STORE)) {
        idb.createObjectStore(SNAPSHOT_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    req.onblocked = () => reject(new Error('IndexedDB open blocked'));
  }).catch((err) => {
    console.warn('[db] IndexedDB unavailable; continuing with in-memory DB only.', err);
    snapshotPersistenceDisabled = true;
    idbPromise = null;
    return null;
  });

  return idbPromise;
}

function toUint8Array(value) {
  if (!value) return null;
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
  }
  return null;
}

async function readSnapshotBytes() {
  const idb = await openSnapshotStore();
  if (!idb) return null;
  try {
    const tx = idb.transaction(SNAPSHOT_STORE, 'readonly');
    const req = tx.objectStore(SNAPSHOT_STORE).get(SNAPSHOT_KEY);
    const value = await idbRequest(req);
    return toUint8Array(value);
  } catch (err) {
    console.warn('[db] Failed to read snapshot from IndexedDB.', err);
    return null;
  }
}

async function writeSnapshotBytes(bytes, epochAtStart) {
  if (snapshotPersistenceDisabled) return false;
  if (epochAtStart !== saveEpoch) return false;

  const idb = await openSnapshotStore();
  if (!idb || snapshotPersistenceDisabled) return false;
  if (epochAtStart !== saveEpoch) return false;

  try {
    const tx = idb.transaction(SNAPSHOT_STORE, 'readwrite');
    tx.objectStore(SNAPSHOT_STORE).put(bytes, SNAPSHOT_KEY);
    await idbTxDone(tx);
    if (epochAtStart !== saveEpoch) return false;
    snapshotKnownPresent = true;
    try {
      localStorage.removeItem(LEGACY_DB_KEY);
    } catch {}
    return true;
  } catch (err) {
    if (isQuotaExceeded(err)) {
      snapshotPersistenceDisabled = true;
      snapshotKnownPresent = false;
      console.warn('[db] Snapshot quota exceeded; continuing with in-memory DB for this session.');
      return false;
    }
    console.warn('[db] Failed to persist snapshot in IndexedDB; continuing in-memory.', err);
    snapshotPersistenceDisabled = true;
    snapshotKnownPresent = false;
    return false;
  }
}

async function deleteSnapshotBytes() {
  try {
    localStorage.removeItem(LEGACY_DB_KEY);
  } catch {}

  const idb = await openSnapshotStore();
  if (!idb) return;
  try {
    const tx = idb.transaction(SNAPSHOT_STORE, 'readwrite');
    tx.objectStore(SNAPSHOT_STORE).delete(SNAPSHOT_KEY);
    await idbTxDone(tx);
  } catch (err) {
    console.warn('[db] Failed to delete IndexedDB snapshot.', err);
  }
}

function clearSaveTimer() {
  if (saveTimer != null) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
}

function scheduleSaveLoop(delayMs = SAVE_DEBOUNCE_MS) {
  if (snapshotPersistenceDisabled || !db || saveSuspendedCount > 0) return;
  if (saveLoopPromise || saveTimer != null) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void startSaveLoop();
  }, delayMs);
}

async function startSaveLoop() {
  if (saveLoopPromise || snapshotPersistenceDisabled || !db || saveSuspendedCount > 0) return saveLoopPromise;

  saveLoopPromise = (async () => {
    try {
      while (saveDirty && !snapshotPersistenceDisabled && db && saveSuspendedCount === 0) {
        saveDirty = false;
        const epochAtStart = saveEpoch;
        let bytes;
        try {
          bytes = db.export();
        } catch (err) {
          console.warn('[db] Failed to export SQLite snapshot; will retry later.', err);
          saveDirty = true;
          break;
        }
        const ok = await writeSnapshotBytes(bytes, epochAtStart);
        if (!ok && snapshotPersistenceDisabled) {
          break;
        }
      }
      return !snapshotPersistenceDisabled;
    } catch (err) {
      console.warn('[db] Snapshot save loop failed; will retry later.', err);
      saveDirty = true;
      return false;
    }
  })().finally(() => {
    saveLoopPromise = null;
    if (saveDirty && !snapshotPersistenceDisabled && db && saveSuspendedCount === 0) {
      scheduleSaveLoop(0);
    }
  });

  return saveLoopPromise;
}

function decodeLegacySnapshot(base64) {
  try {
    return Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  } catch (err) {
    console.warn('[db] Failed to decode legacy localStorage snapshot.', err);
    try { localStorage.removeItem(LEGACY_DB_KEY); } catch {}
    return null;
  }
}

export function hasPersistedDbSnapshot() {
  return snapshotKnownPresent;
}

export function suspendDbPersistence() {
  saveSuspendedCount += 1;
}

export function resumeDbPersistence() {
  if (saveSuspendedCount > 0) saveSuspendedCount -= 1;
  if (saveSuspendedCount === 0 && saveDirty && !snapshotPersistenceDisabled && db) {
    scheduleSaveLoop(0);
  }
}

export async function openDb() {
  if (db) return db;
  if (resetCleanupPromise) {
    try { await resetCleanupPromise; } catch {}
  }

  if (!sqlPromise) {
    sqlPromise = initSqlJs({
      locateFile: () => '/sql-wasm.wasm',
    });
  }
  const SQL = await sqlPromise;

  let restored = null;
  restored = await readSnapshotBytes();
  if (restored) {
    snapshotKnownPresent = true;
  } else {
    let legacy = null;
    try {
      legacy = localStorage.getItem(LEGACY_DB_KEY);
    } catch {}
    if (legacy) {
      restored = decodeLegacySnapshot(legacy);
      snapshotKnownPresent = !!restored;
      // Migra em background quando possivel.
      if (restored) {
        setTimeout(() => saveDb(), 0);
      }
    } else {
      snapshotKnownPresent = false;
    }
  }

  db = restored ? new SQL.Database(restored) : new SQL.Database();

  // Rodar schema (CREATE IF NOT EXISTS é seguro)
  db.run(schema);

  return db;
}

export function getDb() {
  if (!db) throw new Error('Database not initialized. Call openDb() first.');
  return db;
}

export function saveDb() {
  if (!db || snapshotPersistenceDisabled) return false;
  saveDirty = true;
  if (saveSuspendedCount > 0) return true;
  scheduleSaveLoop(SAVE_DEBOUNCE_MS);
  return true;
}

export async function flushDbSave() {
  if (!db) return false;
  if (snapshotPersistenceDisabled) return false;
  if (saveSuspendedCount > 0) return false;

  if (!saveDirty && !saveLoopPromise && saveTimer == null) {
    return snapshotKnownPresent;
  }

  clearSaveTimer();
  if (saveDirty && !saveLoopPromise) {
    await startSaveLoop();
  } else if (saveLoopPromise) {
    await saveLoopPromise;
    if (saveDirty && !saveLoopPromise && !snapshotPersistenceDisabled) {
      await startSaveLoop();
    }
  }

  return !snapshotPersistenceDisabled && snapshotKnownPresent;
}

export function resetDb() {
  saveEpoch += 1;
  clearSaveTimer();
  saveDirty = false;
  snapshotKnownPresent = false;
  snapshotPersistenceDisabled = false;
  idbPromise = null;
  saveSuspendedCount = 0;

  const inflight = saveLoopPromise;
  if (db) {
    db.close();
    db = null;
  }

  // Mesmo que exista save em andamento, limpamos depois dele terminar.
  const cleanup = (async () => {
    try { if (inflight) await inflight; } catch {}
    await deleteSnapshotBytes();
  })();
  resetCleanupPromise = cleanup.finally(() => {
    if (resetCleanupPromise === cleanup) {
      resetCleanupPromise = null;
    }
  });
}

export function closeDb() {
  if (!db) return;
  // Best effort: agenda save; o interval do provider normalmente já persiste antes.
  saveDb();
  db.close();
  db = null;
}
