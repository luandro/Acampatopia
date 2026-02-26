import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import readline from 'readline';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

export const __filename = fileURLToPath(import.meta.url);
export const __dirname = path.dirname(__filename);
export const REPO_ROOT = path.resolve(__dirname, '..', '..');
export const DEFAULT_SCENARIO_BASE = path.join(REPO_ROOT, 'tools', 'scenario-sim', '.tmp', 'scenarios');

export function parseArgs(argv = process.argv.slice(2)) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (!tok.startsWith('--')) {
      args._.push(tok);
      continue;
    }
    const keyVal = tok.slice(2);
    if (keyVal.includes('=')) {
      const idx = keyVal.indexOf('=');
      const k = keyVal.slice(0, idx);
      const v = keyVal.slice(idx + 1);
      args[k] = v;
    } else {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[keyVal] = next;
        i++;
      } else {
        args[keyVal] = true;
      }
    }
  }
  return args;
}

export function parseBool(v, fallback = false) {
  if (v === undefined) return fallback;
  if (typeof v === 'boolean') return v;
  const s = String(v).toLowerCase();
  if (['1', 'true', 'yes', 'y', 'on'].includes(s)) return true;
  if (['0', 'false', 'no', 'n', 'off'].includes(s)) return false;
  return fallback;
}

export function parseNum(v, fallback) {
  if (v === undefined || v === null || v === '') return fallback;
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return n;
}

export function parseIntStrict(v, fallback) {
  if (v === undefined || v === null || v === '') return fallback;
  const n = Number.parseInt(v, 10);
  if (!Number.isFinite(n)) return fallback;
  return n;
}

export function parseCsvNumbers(v) {
  if (!v) return null;
  const nums = String(v).split(',').map(s => Number(s.trim()));
  if (nums.some(n => !Number.isFinite(n))) {
    throw new Error(`Invalid CSV number list: ${v}`);
  }
  return nums;
}

export function mulberry32(seed) {
  let t = seed >>> 0;
  return function rng() {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng, min, maxInclusive) {
  return min + Math.floor(rng() * (maxInclusive - min + 1));
}

export function randChoice(rng, arr) {
  if (!arr.length) throw new Error('randChoice on empty array');
  return arr[Math.floor(rng() * arr.length)];
}

export function weightedChoice(rng, entries) {
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  let x = rng() * total;
  for (const e of entries) {
    x -= e.weight;
    if (x <= 0) return e.value;
  }
  return entries[entries.length - 1].value;
}

export function shuffleInPlace(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function sampleWithoutReplacement(rng, arr, count) {
  if (count >= arr.length) return [...arr];
  const copy = [...arr];
  shuffleInPlace(rng, copy);
  return copy.slice(0, count);
}

export function poisson(rng, lambda) {
  if (lambda <= 0) return 0;
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rng();
  } while (p > L);
  return k - 1;
}

export function poissonTruncated(rng, lambda, min = 0, max = Infinity) {
  if (max < min) return min;
  for (let i = 0; i < 100; i++) {
    const v = poisson(rng, lambda);
    if (v >= min && v <= max) return v;
  }
  return Math.max(min, Math.min(max, Math.round(lambda)));
}

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export async function ensureDirAsync(dir) {
  await fsp.mkdir(dir, { recursive: true });
  return dir;
}

export function writeJson(filePath, data) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

export function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function nowIso() {
  return new Date().toISOString();
}

export function isoAt(baseMs, offsetMs) {
  return new Date(baseMs + offsetMs).toISOString();
}

export function dayKeyFromDate(d) {
  return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][d.getDay()];
}

export function startOfLocalDayIso(inputDate = new Date()) {
  const d = new Date(inputDate);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export function parseTimeHm(s) {
  const [hh, mm] = String(s).split(':').map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) throw new Error(`Invalid time HH:MM: ${s}`);
  return { hh, mm };
}

export function setTimeOnDate(date, hh, mm) {
  const d = new Date(date);
  d.setHours(hh, mm, 0, 0);
  return d;
}

export function slugify(s) {
  return String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'x';
}

export function hashString(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function makeRunId(prefix = 'scenario') {
  return `${prefix}-${new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').replace('Z', '')}`;
}

export function quantiles(values) {
  if (!values.length) return { p50: 0, p95: 0, p99: 0, max: 0, min: 0, count: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  const at = (q) => sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * q))];
  return {
    p50: at(0.50),
    p95: at(0.95),
    p99: at(0.99),
    min: sorted[0],
    max: sorted[sorted.length - 1],
    count: sorted.length,
  };
}

export async function writeJsonl(filePath, records) {
  await ensureDirAsync(path.dirname(filePath));
  const stream = fs.createWriteStream(filePath, { encoding: 'utf8' });
  for (const rec of records) {
    if (!stream.write(JSON.stringify(rec) + '\n')) {
      await new Promise(resolve => stream.once('drain', resolve));
    }
  }
  await new Promise((resolve, reject) => {
    stream.end(err => (err ? reject(err) : resolve()));
  });
}

export async function forEachJsonl(filePath, onRecord) {
  const input = fs.createReadStream(filePath, { encoding: 'utf8' });
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  let lineNo = 0;
  for await (const line of rl) {
    lineNo++;
    if (!line.trim()) continue;
    let rec;
    try {
      rec = JSON.parse(line);
    } catch (err) {
      err.message = `JSONL parse error at ${filePath}:${lineNo}: ${err.message}`;
      throw err;
    }
    await onRecord(rec, lineNo);
  }
}

export function resolveScenarioDir(input) {
  if (!input) throw new Error('Missing --scenario (manifest path or scenario dir)');
  const p = path.resolve(input);
  const stat = fs.existsSync(p) ? fs.statSync(p) : null;
  if (!stat) throw new Error(`Scenario path not found: ${p}`);
  if (stat.isDirectory()) return p;
  if (path.basename(p) === 'manifest.json') return path.dirname(p);
  throw new Error(`Expected scenario directory or manifest.json path: ${p}`);
}

export function loadScenarioPack(input) {
  const dir = resolveScenarioDir(input);
  const manifestPath = path.join(dir, 'manifest.json');
  const cursorsPath = path.join(dir, 'cursors.json');
  const timelinePath = path.join(dir, 'timeline.jsonl');
  if (!fs.existsSync(manifestPath)) throw new Error(`manifest.json not found in ${dir}`);
  if (!fs.existsSync(cursorsPath)) throw new Error(`cursors.json not found in ${dir}`);
  if (!fs.existsSync(timelinePath)) throw new Error(`timeline.jsonl not found in ${dir}`);
  return {
    dir,
    manifestPath,
    cursorsPath,
    timelinePath,
    manifest: readJson(manifestPath),
    cursors: readJson(cursorsPath),
  };
}

export function resolveCursor(cursors, raw, fallback) {
  const value = raw || fallback;
  if (!value) throw new Error('Cursor value missing');
  if (typeof value === 'number') return { name: `event:${value}`, event_index: value };
  if (String(value).startsWith('event:')) {
    const n = Number.parseInt(String(value).slice(6), 10);
    if (!Number.isFinite(n)) throw new Error(`Invalid event cursor: ${value}`);
    return { name: String(value), event_index: n };
  }
  if (cursors[value]) return { name: value, ...cursors[value] };
  throw new Error(`Unknown cursor: ${value}`);
}

export function compareByCreatedThenId(a, b) {
  const ac = a.created_at || '';
  const bc = b.created_at || '';
  if (ac !== bc) return ac.localeCompare(bc);
  return String(a.id).localeCompare(String(b.id));
}

export function compareEdges(a, b) {
  const keysA = [a.created_at || '', a.relation || '', a.source_id || '', a.target_id || '', a.id || ''];
  const keysB = [b.created_at || '', b.relation || '', b.source_id || '', b.target_id || '', b.id || ''];
  for (let i = 0; i < keysA.length; i++) {
    if (keysA[i] !== keysB[i]) return String(keysA[i]).localeCompare(String(keysB[i]));
  }
  return 0;
}
