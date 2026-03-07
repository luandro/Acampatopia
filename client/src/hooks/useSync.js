import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  flushDbSave,
  getDb,
  openDb,
  hasPersistedDbSnapshot,
  resumeDbPersistence,
  saveDb,
  suspendDbPersistence,
} from '../db/init.js';
import { queryAll, queryOne } from '../db/helpers.js';
import { getDeviceId } from '../db/device.js';
import { buildApiUrl, isHtmlDocument } from '../config/api.js';

const SEQ_KEY = 'lablab-last-seq';
const EPOCH_KEY = 'lablab-sync-epoch';
const MAX_LOG = 30;
const INITIAL_CATCHUP_MAX_PULL_ROUNDS = 20;
const BOOTSTRAP_CHUNK_SIZE = 250;
const BOOTSTRAP_SAVEPOINT = 'bootstrap_load';
const INITIAL_LOADER_MIN_MS = import.meta.env.DEV ? 6000 : 0;
const DEFAULT_SYNC_POLL_MS = import.meta.env.DEV ? 10000 : 20000;
const SYNC_POLL_MS = (() => {
  const raw = Number(import.meta.env.VITE_SYNC_POLL_MS ?? DEFAULT_SYNC_POLL_MS);
  return Number.isFinite(raw) && raw >= 1000 ? raw : DEFAULT_SYNC_POLL_MS;
})();

let initialLoadQueue = Promise.resolve();

function runInitialLoadExclusive(task) {
  const next = initialLoadQueue.then(task, task);
  // Mantem a fila viva mesmo se uma execucao falhar.
  initialLoadQueue = next.catch(() => {});
  return next;
}

function yieldToBrowser() {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
      return;
    }
    setTimeout(resolve, 0);
  });
}

async function ensureMinLoaderTime(startedAtMs) {
  if (!INITIAL_LOADER_MIN_MS) return;
  const elapsed = Date.now() - startedAtMs;
  if (elapsed >= INITIAL_LOADER_MIN_MS) return;
  await new Promise((resolve) => setTimeout(resolve, INITIAL_LOADER_MIN_MS - elapsed));
}

function createBootstrapNetworkError(cause, message) {
  const err = new Error(message);
  err.code = 'bootstrap-network';
  err.cause = cause;
  return err;
}

function isDbUnavailableError(err) {
  const msg = String(err?.message || '');
  return msg.includes('Database not initialized');
}

function isAuthError(err) {
  if (!err) return false;
  if (err.status === 401) return true;
  const msg = String(err?.message || '');
  return msg.includes('401');
}

function isSeqResetError(err) {
  return err?.code === 'sync-seq-reset';
}

function deriveServerEpoch(payload) {
  const firstOpId = payload?.first_op_id;
  return firstOpId ? `first-op:${String(firstOpId)}` : null;
}


/**
 * Hook de sync: initial load (bootstrap) e sync incremental (push/pull).
 * Gerencia initial load (bootstrap) e sync incremental (push/pull).
 */
export function useSync(token, personId, { onPullApplied } = {}) {
  const { t } = useTranslation('sync');
  const [initialLoading, setInitialLoading] = useState(true);
  const [initialLoadStatus, setInitialLoadStatus] = useState({
    phase: 'idle',
    label: t('loader.preparing'),
    detail: '',
    processed: 0,
    total: 0,
    percent: null,
  });
  const [error, setError] = useState(null);
  const [syncState, setSyncState] = useState('idle'); // idle | syncing | error | disconnected | auth-error
  const [hasPendingOps, setHasPendingOps] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncLog, setSyncLog] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const syncingRef = useRef(false);
  const bootstrapRunning = useRef(false);
  const syncStateRef = useRef(syncState);
  const sessionSeqRef = useRef(null);
  const sessionEpochRef = useRef(null);
  const durableCursorRef = useRef(true);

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

  const setLoadStatus = useCallback((next) => {
    setInitialLoadStatus((prev) => ({
      ...prev,
      ...next,
    }));
  }, []);

  const updatePendingCount = useCallback(() => {
    try {
      const row = queryOne('SELECT COUNT(*) AS n FROM ops WHERE synced = 0');
      const n = row?.n || 0;
      setHasPendingOps(n > 0);
      setPendingCount(n);
    } catch (err) {
      if (isDbUnavailableError(err)) {
        setHasPendingOps(false);
        setPendingCount(0);
        return;
      }
      throw err;
    }
  }, []);

  // ── Push: envia ops pendentes ──
  const push = useCallback(async () => {
    let pendingOps = [];
    try {
      pendingOps = queryAll('SELECT * FROM ops WHERE synced = 0 ORDER BY rowid ASC');
    } catch (err) {
      if (isDbUnavailableError(err)) return 0;
      throw err;
    }
    if (pendingOps.length === 0) return 0;

    const res = await fetch(buildApiUrl('/api/sync/push'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Token': token },
      body: JSON.stringify({ ops: pendingOps }),
    });

    if (!res.ok) {
      const err = new Error(t('errors.pushFailed', { status: res.status }));
      err.status = res.status;
      throw err;
    }

    const { accepted, rejected } = await res.json();
    let db;
    try {
      db = getDb();
    } catch (err) {
      if (isDbUnavailableError(err)) return 0;
      throw err;
    }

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
  }, [token, addLog, t]);

  // ── Pull: recebe ops novas ──
  const pull = useCallback(async () => {
    const lastSeq = sessionSeqRef.current ?? localStorage.getItem(SEQ_KEY) ?? '0';
    const lastSeqNum = Number(lastSeq);
    const knownEpoch = sessionEpochRef.current ?? localStorage.getItem(EPOCH_KEY);

    const res = await fetch(buildApiUrl(`/api/sync/pull?since=${encodeURIComponent(lastSeq)}`), {
      headers: { 'X-Token': token },
    });

    if (!res.ok) {
      const err = new Error(t('errors.pullFailed', { status: res.status }));
      err.status = res.status;
      throw err;
    }

    const payload = await res.json();
    const ops = payload?.ops || [];
    const latest_seq = payload?.latest_seq ?? 0;
    const serverEpoch = deriveServerEpoch(payload);
    const latestSeqNum = Number(latest_seq);

    if (knownEpoch && serverEpoch && knownEpoch !== serverEpoch) {
      const err = new Error(t('errors.serverRestartedReloadingBase'));
      err.code = 'sync-seq-reset';
      err.client_epoch = knownEpoch;
      err.server_epoch = serverEpoch;
      err.client_seq = lastSeqNum;
      err.server_seq = latestSeqNum;
      throw err;
    }

    if (Number.isFinite(lastSeqNum) && Number.isFinite(latestSeqNum) && latestSeqNum < lastSeqNum) {
      const err = new Error(t('errors.serverRestartedReloadingBase'));
      err.code = 'sync-seq-reset';
      err.client_seq = lastSeqNum;
      err.server_seq = latestSeqNum;
      throw err;
    }

    if (ops.length > 0) {
      let db;
      try {
        db = getDb();
      } catch (err) {
        if (isDbUnavailableError(err)) return 0;
        throw err;
      }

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
      const persisted = await flushDbSave();
      durableCursorRef.current = persisted;

      // Notificar que dados novos chegaram
      if (onPullApplied) onPullApplied();
    }

    const myDevice = getDeviceId();
    const fromOthers = ops.filter(op => op.device_id !== myDevice).length;
    if (fromOthers > 0) {
      addLog({ type: 'pull', received: fromOthers });
    }

    // Atualizar cursor da sessão sempre; persistir em localStorage só se snapshot persistido.
    sessionSeqRef.current = String(latest_seq);
    sessionEpochRef.current = serverEpoch;
    if (durableCursorRef.current) {
      localStorage.setItem(SEQ_KEY, String(latest_seq));
      if (serverEpoch) localStorage.setItem(EPOCH_KEY, serverEpoch);
      else localStorage.removeItem(EPOCH_KEY);
    } else {
      try { localStorage.removeItem(SEQ_KEY); } catch {}
      try { localStorage.removeItem(EPOCH_KEY); } catch {}
    }

    return ops.length;
  }, [token, onPullApplied, addLog, t]);

  const restartFromBootstrap = useCallback(() => {
    try { localStorage.removeItem(SEQ_KEY); } catch {}
    try { localStorage.removeItem(EPOCH_KEY); } catch {}
    sessionSeqRef.current = null;
    sessionEpochRef.current = null;
    setError(null);
    setInitialLoading(true);
    setAttempt((a) => a + 1);
  }, []);

  // ── Catch-up inicial: drena pulls até zerar (com limite) ──
  const drainPullUntilIdle = useCallback(async () => {
    let rounds = 0;
    let totalPulled = 0;

    while (rounds < INITIAL_CATCHUP_MAX_PULL_ROUNDS) {
      setLoadStatus({
        phase: 'catchup',
        label: t('loader.catchup.title'),
        detail: rounds === 0
          ? t('loader.catchup.firstDetail')
          : t('loader.catchup.roundDetail', { round: rounds + 1, total: totalPulled }),
        percent: null,
      });
      const pulled = await pull();
      rounds += 1;
      totalPulled += pulled;
      if (pulled === 0) {
        setLoadStatus({
          phase: 'catchup',
          label: t('loader.catchup.upToDateTitle'),
          detail: totalPulled > 0
            ? t('loader.catchup.upToDateWithOps', { count: totalPulled })
            : t('loader.catchup.nothingNew'),
          percent: 100,
        });
        return { rounds, totalPulled, drained: true };
      }
    }

    addLog({ type: 'catchup-cap', rounds, pulled: totalPulled });
    return { rounds, totalPulled, drained: false };
  }, [pull, addLog, setLoadStatus, t]);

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
      if (isDbUnavailableError(err)) {
        setSyncState('idle');
      } else if (isSeqResetError(err)) {
        setSyncState('syncing');
        addLog({ type: 'error', message: t('errors.serverResetReloadingData') });
        restartFromBootstrap();
      } else if (isAuthError(err)) {
        setSyncState('auth-error');
        addLog({ type: 'auth-error' });
      } else if (err instanceof TypeError || !navigator.onLine) {
        // TypeError = fetch failed (servidor inacessível)
        setSyncState('disconnected');
        addLog({ type: 'disconnected' });
      } else {
        console.error('Sync error:', err);
        setSyncState('error');
        addLog({ type: 'error', message: err.message });
      }
    } finally {
      syncingRef.current = false;
      updatePendingCount();
    }
  }, [push, pull, updatePendingCount, addLog, restartFromBootstrap, t]);

  // ── schedulePush: debounce 1s antes de sync ──
  const pushTimerRef = useRef(null);

  const schedulePush = useCallback(() => {
    updatePendingCount();
    if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
    pushTimerRef.current = setTimeout(() => {
      doSync().catch(() => {});
    }, 1000);
  }, [doSync, updatePendingCount]);

  useEffect(() => () => {
    if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
  }, []);

  // ── Polling: sync periódico (para se auth-error) ──
  useEffect(() => {
    if (initialLoading || !token || syncState === 'auth-error') return;
    const id = setInterval(() => {
      if (navigator.onLine && !syncingRef.current) {
        doSync().catch(() => {});
      }
    }, SYNC_POLL_MS);
    return () => clearInterval(id);
  }, [initialLoading, token, doSync, syncState]);

  // ── Initial load ──
  useEffect(() => {
    let cancelled = false;

    async function initialLoad() {
      if (bootstrapRunning.current) return;
      bootstrapRunning.current = true;
      const initialLoadStartedAt = Date.now();

      try {
        const db = await openDb();
        if (cancelled) return;
        const lastSeq = localStorage.getItem(SEQ_KEY);
        const storedEpoch = localStorage.getItem(EPOCH_KEY);
        const hasSavedDb = hasPersistedDbSnapshot();

        sessionSeqRef.current = lastSeq;
        sessionEpochRef.current = storedEpoch;
        durableCursorRef.current = true;

        if (lastSeq !== null && hasSavedDb && storedEpoch) {
          // Snapshot local existe: fazer catch-up imediato antes de liberar a UI.
          setLoadStatus({
            phase: 'catchup',
            label: t('loader.fromDevice.title'),
            detail: t('loader.fromDevice.detail'),
            processed: 0,
            total: 0,
            percent: null,
          });
          setSyncState('syncing');
          await push();
          if (queryOne('SELECT COUNT(*) AS n FROM ops WHERE synced = 0')?.n === 0) {
            await flushDbSave();
          }
          await drainPullUntilIdle();
          await ensureMinLoaderTime(initialLoadStartedAt);
          // Let the user see the completed bar before dismissing
          await new Promise(r => setTimeout(r, 600));
          if (!cancelled) {
            setInitialLoading(false);
            setSyncState('idle');
            updatePendingCount();
          }
          return;
        }

        if (lastSeq !== null && hasSavedDb && !storedEpoch) {
          // Migração de clientes antigos: força bootstrap completo uma vez para
          // inicializar epoch e evitar mix de dados após reset/reseed do servidor.
          try { localStorage.removeItem(SEQ_KEY); } catch {}
          try { localStorage.removeItem(EPOCH_KEY); } catch {}
          sessionSeqRef.current = null;
          sessionEpochRef.current = null;
        }

        if (lastSeq !== null && !hasSavedDb) {
          // Evita estado inconsistente: cursor existe, mas snapshot local sumiu (ex.: quota).
          try { localStorage.removeItem(SEQ_KEY); } catch {}
          try { localStorage.removeItem(EPOCH_KEY); } catch {}
          sessionEpochRef.current = null;
        }

        // Primeiro acesso — bootstrap
        // Download phase = 0–40%, insertion phase = 40–100%
        const DOWNLOAD_WEIGHT = 0.85;

        setLoadStatus({
          phase: 'bootstrap-fetch',
          label: t('loader.fetch.title'),
          detail: t('loader.fetch.detail'),
          processed: 0,
          total: 0,
          percent: 0,
        });
        let res;
        try {
          res = await fetch(buildApiUrl('/api/bootstrap'), {
            headers: { 'X-Token': token },
          });
        } catch (fetchErr) {
          throw createBootstrapNetworkError(fetchErr, t('errors.network'));
        }
        if (!res.ok) {
          const err = new Error(t('errors.bootstrapFailed', { status: res.status }));
          err.status = res.status;
          throw err;
        }

        // Stream the response to show download progress
        const contentLength = Number(res.headers.get('content-length')) || 0;
        let downloadedBytes = 0;
        let bodyText;

        if (contentLength > 0 && res.body) {
          const reader = res.body.getReader();
          const chunks = [];
          let lastYield = performance.now();

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            downloadedBytes += value.length;

            const now = performance.now();
            if (now - lastYield > 60) {
              lastYield = now;
              const dlPercent = Math.round((downloadedBytes / contentLength) * DOWNLOAD_WEIGHT * 100);
              setLoadStatus({
                phase: 'bootstrap-fetch',
                label: t('loader.fetch.title'),
                detail: t('loader.fetch.progress', {
                  downloadedKb: (downloadedBytes / 1024).toFixed(0),
                  totalKb: (contentLength / 1024).toFixed(0),
                }),
                processed: downloadedBytes,
                total: contentLength,
                percent: Math.min(dlPercent, Math.round(DOWNLOAD_WEIGHT * 100) - 1),
              });
              await yieldToBrowser();
            }
          }

          // Concat chunks into text, then release chunk references
          const decoder = new TextDecoder();
          bodyText = chunks.map(c => decoder.decode(c, { stream: true })).join('') + decoder.decode();
          chunks.length = 0;
        } else {
          // Fallback: no content-length, show indeterminate then parse
          bodyText = await res.text();
        }

        setLoadStatus({
          phase: 'bootstrap-fetch',
          label: t('loader.processing'),
          detail: '',
          processed: 0,
          total: 0,
          percent: Math.round(DOWNLOAD_WEIGHT * 100),
        });
        await yieldToBrowser();

        let data;
        try {
          data = JSON.parse(bodyText);
        } catch (parseErr) {
          if (isHtmlDocument(bodyText)) {
            throw createBootstrapNetworkError(
              parseErr,
              t('errors.invalidServerHtml')
            );
          }
          throw new Error(t('errors.invalidBootstrapResponse'));
        }
        const items = data.items || [];
        const edges = data.edges || [];
        const totalRows = items.length + edges.length;

        let processedRows = 0;
        let lastUiYield = performance.now();
        const publishBootstrapProgress = (phase, label, detail) => {
          const insertFraction = totalRows > 0 ? processedRows / totalRows : 1;
          const percent = Math.round((DOWNLOAD_WEIGHT + insertFraction * (1 - DOWNLOAD_WEIGHT)) * 100);
          setLoadStatus({
            phase,
            label,
            detail,
            processed: processedRows,
            total: totalRows,
            percent: Math.min(percent, 99),
            totalBytes: contentLength || 0,
          });
        };
        const maybeYieldDuringBootstrap = async () => {
          const now = performance.now();
          if (now - lastUiYield < 24) return;
          lastUiYield = now;
          await yieldToBrowser();
        };

        suspendDbPersistence();
        db.run(`SAVEPOINT ${BOOTSTRAP_SAVEPOINT}`);
        try {
          // Limpar tabelas locais dentro do savepoint para rollback completo em caso de falha.
          db.run('DELETE FROM edges');
          db.run('DELETE FROM items');

          // Inserir items em lotes
          const insertItem = db.prepare(
            `INSERT OR REPLACE INTO items (id, type, creator_id, content, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          );
          for (let start = 0; start < items.length; start += BOOTSTRAP_CHUNK_SIZE) {
            const chunk = items.slice(start, start + BOOTSTRAP_CHUNK_SIZE);
            for (const item of chunk) {
              insertItem.bind([
                item.id, item.type, item.creator_id ?? null,
                item.content, item.created_at, item.updated_at, item.deleted_at ?? null,
              ]);
              insertItem.step();
              insertItem.reset();
            }
            processedRows += chunk.length;
            publishBootstrapProgress(
              'bootstrap-apply-items',
              t('loader.planting.title'),
              t('loader.planting.detail', { processed: processedRows, total: totalRows })
            );
            await maybeYieldDuringBootstrap();
          }
          insertItem.free();

          // Inserir edges em lotes
          const insertEdge = db.prepare(
            `INSERT OR IGNORE INTO edges (id, source_id, target_id, relation, creator_id, position, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          );
          for (let start = 0; start < edges.length; start += BOOTSTRAP_CHUNK_SIZE) {
            const chunk = edges.slice(start, start + BOOTSTRAP_CHUNK_SIZE);
            for (const edge of chunk) {
              insertEdge.bind([
                edge.id, edge.source_id, edge.target_id,
                edge.relation, edge.creator_id ?? null, edge.position ?? 0, edge.created_at,
              ]);
              insertEdge.step();
              insertEdge.reset();
            }
            processedRows += chunk.length;
            publishBootstrapProgress(
              'bootstrap-apply-edges',
              t('loader.connecting.title'),
              t('loader.connecting.detail', { processed: processedRows, total: totalRows })
            );
            await maybeYieldDuringBootstrap();
          }
          insertEdge.free();
          db.run(`RELEASE SAVEPOINT ${BOOTSTRAP_SAVEPOINT}`);
        } catch (e) {
          try { db.run(`ROLLBACK TO SAVEPOINT ${BOOTSTRAP_SAVEPOINT}`); } catch {}
          try { db.run(`RELEASE SAVEPOINT ${BOOTSTRAP_SAVEPOINT}`); } catch {}
          throw e;
        } finally {
          resumeDbPersistence();
        }

        setLoadStatus({
          phase: 'bootstrap-save',
          label: t('loader.saving.title'),
          detail: t('loader.saving.detail'),
          processed: totalRows,
          total: totalRows,
          percent: 99,
        });
        saveDb();
        const persisted = await flushDbSave();
        durableCursorRef.current = persisted;
        const serverEpoch = deriveServerEpoch(data);
        sessionSeqRef.current = String(data.latest_seq ?? 0);
        sessionEpochRef.current = serverEpoch;
        if (persisted) {
          localStorage.setItem(SEQ_KEY, String(data.latest_seq ?? 0));
          if (serverEpoch) localStorage.setItem(EPOCH_KEY, serverEpoch);
          else localStorage.removeItem(EPOCH_KEY);
        } else {
          try { localStorage.removeItem(SEQ_KEY); } catch {}
          try { localStorage.removeItem(EPOCH_KEY); } catch {}
        }

        await ensureMinLoaderTime(initialLoadStartedAt);
        if (!cancelled) {
          setLoadStatus({
            phase: 'done',
            label: t('loader.done.title'),
            detail: persisted
              ? t('loader.done.saved')
              : t('loader.done.sessionOnly'),
            processed: totalRows,
            total: totalRows,
            percent: 100,
          });
          // Let the user see the full bar at 100% before dismissing
          await new Promise(r => setTimeout(r, 600));
          if (!cancelled) {
            // Sync pending ops (e.g. from onboarding) before unlocking UI
            await doSync().catch(() => {});
            setInitialLoading(false);
            updatePendingCount();
          }
        }
      } catch (err) {
        if (cancelled) return;
        if (!isAuthError(err) && !isDbUnavailableError(err)) {
          console.error('Initial load error:', err);
        }
        await ensureMinLoaderTime(initialLoadStartedAt);
        setLoadStatus({
          phase: 'error',
          label: t('loader.failed'),
          detail: err.message || String(err),
          percent: null,
        });
        setError(err);
        setInitialLoading(false);
      } finally {
        bootstrapRunning.current = false;
      }
    }

    if (token) {
      runInitialLoadExclusive(initialLoad).catch(() => {});
    }

    return () => { cancelled = true; bootstrapRunning.current = false; };
  }, [token, attempt, push, drainPullUntilIdle, setLoadStatus, updatePendingCount, t, doSync]);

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
    initialLoadStatus,
    doSync,
    schedulePush,
  };
}
