import { useState, useEffect, useCallback, useRef } from 'react';
import { getDb, saveDb } from '../db/init.js';
import { queryAll, queryOne } from '../db/helpers.js';
import { getDeviceId } from '../db/device.js';

const API = '/api';
const SEQ_KEY = 'lablab-last-seq';
const MAX_LOG = 30;


/**
 * Hook de sync que substitui useSeedLoader.
 * Gerencia initial load (bootstrap) e sync incremental (push/pull).
 */
export function useSync(token, personId, { onPullApplied } = {}) {
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncState, setSyncState] = useState('idle'); // idle | syncing | error | disconnected | auth-error
  const [hasPendingOps, setHasPendingOps] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncLog, setSyncLog] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const syncingRef = useRef(false);
  const bootstrapRunning = useRef(false);
  const syncStateRef = useRef(syncState);

  const addLog = useCallback((entry) => {
    setSyncLog(prev => {
      // Dedup apenas status-entries repetitivas (disconnected, auth-error)
      const statusTypes = ['disconnected', 'auth-error'];
      if (prev.length > 0 && prev[0].type === entry.type && statusTypes.includes(entry.type)) {
        return prev;
      }
      return [{ ...entry, time: new Date().toISOString() }, ...prev].slice(0, MAX_LOG);
    });
  }, []);

  // Manter ref atualizada sem recriar listeners
  useEffect(() => { syncStateRef.current = syncState; }, [syncState]);

  const updatePendingCount = useCallback(() => {
    const row = queryOne('SELECT COUNT(*) AS n FROM ops WHERE synced = 0');
    const n = row?.n || 0;
    setHasPendingOps(n > 0);
    setPendingCount(n);
  }, []);

  // ── Push: envia ops pendentes ──
  const push = useCallback(async () => {
    const pendingOps = queryAll('SELECT * FROM ops WHERE synced = 0 ORDER BY rowid ASC');
    if (pendingOps.length === 0) return 0;

    const res = await fetch(`${API}/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Token': token },
      body: JSON.stringify({ ops: pendingOps }),
    });

    if (!res.ok) throw new Error(`Push falhou: ${res.status}`);

    const { accepted, rejected } = await res.json();
    const db = getDb();

    // Marcar accepted como synced=1
    if (accepted.length > 0) {
      const stmt = db.prepare('UPDATE ops SET synced = 1 WHERE id = ?');
      for (const { op_id } of accepted) {
        stmt.bind([op_id]);
        stmt.step();
        stmt.reset();
      }
      stmt.free();
    }

    // Marcar rejected como synced=-1 com envelope de erro
    if (rejected.length > 0) {
      const stmt = db.prepare('UPDATE ops SET synced = -1, data = ? WHERE id = ?');
      for (const { op_id, reason } of rejected) {
        // Ler data atual para criar envelope
        const current = queryOne('SELECT data FROM ops WHERE id = ?', [op_id]);
        const envelope = JSON.stringify({
          original_data: current ? JSON.parse(current.data) : null,
          reject_reason: reason,
        });
        stmt.bind([envelope, op_id]);
        stmt.step();
        stmt.reset();
        console.warn(`Op ${op_id} rejected: ${reason}`);
      }
      stmt.free();
    }

    saveDb();

    if (accepted.length > 0) {
      addLog({ type: 'push', sent: accepted.length });
    }
    if (rejected.length > 0) {
      addLog({ type: 'push-rejected', count: rejected.length, reasons: rejected.map(r => r.reason) });
    }

    return accepted.length;
  }, [token, addLog]);

  // ── Pull: recebe ops novas ──
  const pull = useCallback(async () => {
    const lastSeq = localStorage.getItem(SEQ_KEY) || '0';

    const res = await fetch(`${API}/sync/pull?since=${lastSeq}`, {
      headers: { 'X-Token': token },
    });

    if (!res.ok) throw new Error(`Pull falhou: ${res.status}`);

    const { ops, latest_seq } = await res.json();

    if (ops.length > 0) {
      const db = getDb();

      for (const op of ops) {
        const data = typeof op.data === 'string' ? JSON.parse(op.data) : op.data;

        if (op.table_name === 'items') {
          if (op.type === 'create') {
            const content = typeof data.content === 'string' ? data.content : JSON.stringify(data.content);
            const stmt = db.prepare(
              `INSERT OR REPLACE INTO items (id, type, creator_id, content, created_at, updated_at, deleted_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)`
            );
            stmt.bind([
              data.id, data.type, data.creator_id, content,
              data.created_at, data.updated_at, data.deleted_at ?? null,
            ]);
            stmt.step();
            stmt.free();
          } else if (op.type === 'update') {
            // LWW: só aplicar se mais recente que o local
            const itemId = data.id || op.item_id;
            const chk = db.prepare('SELECT updated_at FROM items WHERE id = ?');
            chk.bind([itemId]);
            let localUpdatedAt = null;
            if (chk.step()) {
              const row = chk.getAsObject();
              localUpdatedAt = row.updated_at;
            }
            chk.free();
            if (localUpdatedAt && data.updated_at && localUpdatedAt >= data.updated_at) {
              continue; // Op stale — ignorar
            }
            const content = typeof data.content === 'string' ? data.content : JSON.stringify(data.content);
            const stmt = db.prepare(`UPDATE items SET content = ?, updated_at = ? WHERE id = ?`);
            stmt.bind([content, data.updated_at, itemId]);
            stmt.step();
            stmt.free();
          } else if (op.type === 'delete') {
            const stmt = db.prepare('UPDATE items SET deleted_at = ?, updated_at = ? WHERE id = ?');
            stmt.bind([data.deleted_at || op.timestamp, op.timestamp, op.item_id]);
            stmt.step();
            stmt.free();
          }
        } else if (op.table_name === 'edges') {
          if (op.type === 'create') {
            const stmt = db.prepare(
              `INSERT OR IGNORE INTO edges (id, source_id, target_id, relation, creator_id, position, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)`
            );
            stmt.bind([
              data.id, data.source_id, data.target_id, data.relation,
              data.creator_id, data.position ?? 0, data.created_at,
            ]);
            stmt.step();
            stmt.free();
          } else if (op.type === 'delete') {
            // Delete semântico: se data tem source_id/target_id/relation, deletar por tripla
            if (data.source_id && data.target_id && data.relation) {
              const stmt = db.prepare('DELETE FROM edges WHERE source_id = ? AND target_id = ? AND relation = ?');
              stmt.bind([data.source_id, data.target_id, data.relation]);
              stmt.step();
              stmt.free();
            } else {
              const stmt = db.prepare('DELETE FROM edges WHERE id = ?');
              stmt.bind([op.item_id]);
              stmt.step();
              stmt.free();
            }
          }
        }
      }

      saveDb();

      // Notificar que dados novos chegaram
      if (onPullApplied) onPullApplied();
    }

    const myDevice = getDeviceId();
    const fromOthers = ops.filter(op => op.device_id !== myDevice).length;
    if (fromOthers > 0) {
      addLog({ type: 'pull', received: fromOthers });
    }

    // Atualizar cursor (avança mesmo que ops esteja vazio)
    localStorage.setItem(SEQ_KEY, String(latest_seq));

    return ops.length;
  }, [token, onPullApplied, addLog]);

  // ── doSync: push + pull ──
  const doSync = useCallback(async () => {
    if (syncingRef.current) return;
    if (!navigator.onLine) {
      setSyncState('disconnected');
      return;
    }

    syncingRef.current = true;
    setSyncState('syncing');
    const t0 = Date.now();

    try {
      await push();
      await pull();
      // Garantir que o estado 'syncing' fique visível por pelo menos 1.2s
      const elapsed = Date.now() - t0;
      if (elapsed < 1200) await new Promise(r => setTimeout(r, 1200 - elapsed));
      setSyncState('idle');
    } catch (err) {
      console.error('Sync error:', err);
      if (err.message?.includes('401')) {
        setSyncState('auth-error');
        addLog({ type: 'auth-error' });
      } else if (err instanceof TypeError || !navigator.onLine) {
        // TypeError = fetch failed (servidor inacessível)
        setSyncState('disconnected');
        addLog({ type: 'disconnected' });
      } else {
        setSyncState('error');
        addLog({ type: 'error', message: err.message });
      }
    } finally {
      syncingRef.current = false;
      updatePendingCount();
    }
  }, [push, pull, updatePendingCount, addLog]);

  // ── schedulePush: debounce 1s antes de sync ──
  const pushTimerRef = useRef(null);

  const schedulePush = useCallback(() => {
    updatePendingCount();
    if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
    pushTimerRef.current = setTimeout(() => {
      doSync().catch(() => {});
    }, 1000);
  }, [doSync, updatePendingCount]);

  // ── Polling: sync periódico a cada 30s (para se auth-error) ──
  useEffect(() => {
    if (initialLoading || !token || syncState === 'auth-error') return;
    const id = setInterval(() => {
      if (navigator.onLine && !syncingRef.current) {
        doSync().catch(() => {});
      }
    }, 30_000);
    return () => clearInterval(id);
  }, [initialLoading, token, doSync, syncState]);

  // ── Initial load ──
  useEffect(() => {
    let cancelled = false;

    async function initialLoad() {
      if (bootstrapRunning.current) return;
      bootstrapRunning.current = true;

      try {
        const db = getDb();
        const lastSeq = localStorage.getItem(SEQ_KEY);

        if (lastSeq !== null) {
          // Já fez bootstrap antes — ir direto pro sync
          if (!cancelled) {
            setInitialLoading(false);
            updatePendingCount();
          }
          doSync().catch(() => {});
          return;
        }

        // Primeiro acesso — bootstrap
        const res = await fetch(`${API}/bootstrap`, {
          headers: { 'X-Token': token },
        });
        if (!res.ok) throw new Error(`Bootstrap falhou: ${res.status}`);

        const data = await res.json();
        const items = data.items || [];
        const edges = data.edges || [];

        // Limpar tabelas locais antes de inserir
        db.run('DELETE FROM edges');
        db.run('DELETE FROM items');

        // Inserir items
        const insertItem = db.prepare(
          `INSERT OR REPLACE INTO items (id, type, creator_id, content, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        );
        for (const item of items) {
          insertItem.bind([
            item.id, item.type, item.creator_id ?? null,
            item.content, item.created_at, item.updated_at, item.deleted_at ?? null,
          ]);
          insertItem.step();
          insertItem.reset();
        }
        insertItem.free();

        // Inserir edges
        const insertEdge = db.prepare(
          `INSERT OR IGNORE INTO edges (id, source_id, target_id, relation, creator_id, position, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        );
        for (const edge of edges) {
          insertEdge.bind([
            edge.id, edge.source_id, edge.target_id,
            edge.relation, edge.creator_id ?? null, edge.position ?? 0, edge.created_at,
          ]);
          insertEdge.step();
          insertEdge.reset();
        }
        insertEdge.free();

        saveDb();
        localStorage.setItem(SEQ_KEY, String(data.latest_seq ?? 0));

        if (!cancelled) {
          setInitialLoading(false);
          updatePendingCount();
        }

        // Sync silencioso após bootstrap
        doSync().catch(() => {});
      } catch (err) {
        console.error('Initial load error:', err);
        if (!cancelled) {
          setError(err);
          setInitialLoading(false);
        }
      } finally {
        bootstrapRunning.current = false;
      }
    }

    if (token) {
      initialLoad();
    }

    return () => { cancelled = true; bootstrapRunning.current = false; };
  }, [token, attempt]);

  // ── Network listeners ──
  useEffect(() => {
    const handleOnline = () => {
      if (syncStateRef.current !== 'auth-error') {
        setSyncState('idle');
        doSync().catch(() => {});
      }
    };
    const handleOffline = () => setSyncState('disconnected');

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (!navigator.onLine) setSyncState('disconnected');

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [doSync]);

  const retry = useCallback(() => {
    setError(null);
    setInitialLoading(true);
    setAttempt(a => a + 1);
  }, []);

  return {
    initialLoading,
    error,
    retry,
    syncState,
    hasPendingOps,
    pendingCount,
    syncLog,
    doSync,
    schedulePush,
  };
}
