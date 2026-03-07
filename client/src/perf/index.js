const PERF_ENABLED = import.meta.env.DEV && String(import.meta.env.VITE_ENABLE_PERF || '') === '1';
const MAX_ENTRIES = 5000;
const entries = [];

function clampEntries() {
  if (entries.length <= MAX_ENTRIES) return;
  const overflow = entries.length - MAX_ENTRIES;
  entries.splice(0, overflow);
}

function pushEntry(entry) {
  if (!PERF_ENABLED) return;
  entries.push(entry);
  clampEntries();
}

function percentile(sortedValues, p) {
  if (sortedValues.length === 0) return 0;
  if (sortedValues.length === 1) return sortedValues[0];
  const idx = Math.min(sortedValues.length - 1, Math.max(0, Math.ceil((p / 100) * sortedValues.length) - 1));
  return sortedValues[idx];
}

export function isPerfEnabled() {
  return PERF_ENABLED;
}

export function measureSync(name, fn, meta = undefined) {
  if (!PERF_ENABLED) return fn();
  const startedAt = performance.now();
  const ts = Date.now();
  let ok = true;
  try {
    return fn();
  } catch (err) {
    ok = false;
    throw err;
  } finally {
    const durationMs = performance.now() - startedAt;
    pushEntry({ name, ts, durationMs, ok, meta });
  }
}

export function getPerfEntries() {
  return entries.slice();
}

export function clearPerfEntries() {
  entries.length = 0;
}

export function getPerfSummary() {
  const byName = new Map();
  for (const e of entries) {
    if (!byName.has(e.name)) byName.set(e.name, []);
    byName.get(e.name).push(e.durationMs);
  }

  const summary = [];
  for (const [name, values] of byName.entries()) {
    const sorted = values.slice().sort((a, b) => a - b);
    const total = values.reduce((acc, v) => acc + v, 0);
    summary.push({
      name,
      count: values.length,
      avgMs: total / values.length,
      p50Ms: percentile(sorted, 50),
      p95Ms: percentile(sorted, 95),
      maxMs: sorted[sorted.length - 1] || 0,
      totalMs: total,
    });
  }

  summary.sort((a, b) => b.totalMs - a.totalMs);
  return summary;
}

export function exportPerfSnapshot() {
  return {
    enabled: PERF_ENABLED,
    capturedAt: new Date().toISOString(),
    entries: getPerfEntries(),
    summary: getPerfSummary(),
  };
}

export function installPerfBridge() {
  if (!PERF_ENABLED) return;
  if (typeof window === 'undefined') return;
  if (window.__acampatopiaPerfInstalled) return;

  window.__acampatopiaPerfInstalled = true;
  window.acampatopiaPerf = {
    enabled: true,
    getEntries: getPerfEntries,
    clear: clearPerfEntries,
    summary: getPerfSummary,
    snapshot: exportPerfSnapshot,
  };

  // Keep this minimal and only in perf mode.
  console.info('[perf] enabled. Use window.acampatopiaPerf.summary()');
}

