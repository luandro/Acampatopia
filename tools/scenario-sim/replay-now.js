#!/usr/bin/env node
import path from 'path';
import { spawnSync } from 'child_process';
import { REPO_ROOT, forEachJsonl, loadScenarioPack, parseArgs, parseBool, parseIntStrict } from './common.js';

const WRAPPER_KEYS = new Set([
  'help', 'h',
  'day-now',
  'reset',
  'scenario-name',
  'scenario-dir',
  'output-dir',
  'dry-run',
  'host',
  'from',
  'until',
  'start-date',
  'profile',
  'mode',
  'time-model',
  'timestamp-mode',
  'actors',
  'replay-duration-sec',
  'warmup-sec',
  'cooldown-sec',
  'bootstrap-policy',
  'bootstrap-sample-size',
  'pull-interval-ms',
  'max-inflight-push',
  'max-inflight-pull',
  'verify-final-state',
  'report-json',
  'timeline-json',
  'db-path',
  'prepare-db',
  'prepare-until-from',
  'force',
]);

function usage() {
  console.log(
    'Usage: node tools/scenario-sim/replay-now.js [overrides]\n\n' +
    'Prepara um cenario alinhado ao relogio atual (por padrao: hoje = ultimo dia do cenario) e inicia o replay em tempo real.\n\n' +
    'Defaults do wrapper:\n' +
    '  day-now=<days do cenario>\n' +
    '  profile=custom (preset grande/usavel)\n' +
    '  replay em 1x real sem replay-duration-sec\n' +
    '  timestamp-mode=wall-clock (evita registros "do futuro" no feed)\n' +
    '  until=end\n\n' +
    'Wrapper flags:\n' +
    '  --day-now=<int>           (default: <days do cenario>)\n' +
    '  --reset=true|false        (default: true)\n' +
    '  --host=http://127.0.0.1:3000\n' +
    '  --scenario-name=<name>    (default: acampamento-now)\n' +
    '  --scenario-dir=<path>     (or --output-dir)\n' +
    '  --from=<cursor>           (override; se omitido usa "agora")\n' +
    '  --until=<cursor>          (default: end)\n' +
    '  --dry-run                 (so imprime comandos/cursor)\n\n' +
    'Aceita overrides do scenario-build (people-total, days, posts..., etc).\n\n' +
    'Exemplo:\n' +
    '  npm run sim:scenario:replay:now\n' +
    '  npm run sim:scenario:replay:now -- --day-now=2 --people-total=120 --posts-per-active-person-per-day=4\n'
  );
}

function runNodeScript(scriptRelPath, args = [], dryRun = false) {
  const scriptPath = path.join(REPO_ROOT, scriptRelPath);
  if (dryRun) {
    console.log(`[dry-run] node ${path.relative(REPO_ROOT, scriptPath)} ${args.join(' ')}`);
    return;
  }
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if ((result.status ?? 0) !== 0) process.exit(result.status ?? 1);
}

function localMidnightDate(daysAgo = 0) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d;
}

function buildArgTokens(parsedArgs, { exclude = new Set() } = {}) {
  const out = [];
  for (const [key, value] of Object.entries(parsedArgs)) {
    if (key === '_' || exclude.has(key) || value === undefined) continue;
    if (value === true) out.push(`--${key}`);
    else if (value === false) out.push(`--${key}=false`);
    else out.push(`--${key}=${String(value)}`);
  }
  return out;
}

function pickScenarioDir(args, defaultName) {
  if (args['scenario-dir']) return path.resolve(String(args['scenario-dir']));
  if (args['output-dir']) return path.resolve(String(args['output-dir']));
  return path.join(REPO_ROOT, 'tools', 'scenario-sim', '.tmp', 'scenarios', defaultName);
}

async function resolveFromCursorByNow(pack, nowMs) {
  let lastBeforeOrAt = null;
  let firstTs = null;
  let lastTs = null;

  await forEachJsonl(pack.timelinePath, async (event) => {
    const t = Date.parse(event.sim_timestamp);
    if (!Number.isFinite(t)) return;
    if (firstTs == null) firstTs = t;
    lastTs = t;
    if (t <= nowMs) {
      lastBeforeOrAt = { event_index: event.event_index, sim_timestamp: event.sim_timestamp };
    }
  });

  if (lastBeforeOrAt) return { cursor: `event:${lastBeforeOrAt.event_index}`, match: lastBeforeOrAt, firstTs, lastTs };
  return { cursor: 'start', match: null, firstTs, lastTs };
}

function buildDefaultCustomConfig() {
  return {
    profile: 'custom',
    'rng-seed': 42,
    days: 5,
    'people-total': 200,
    'daily-attendance': '100,130,160,200,200',
    spaces: 5,
    'posts-per-active-person-per-day': 6,
    'reply-max': 10,
    'reply-mean': 1.0,
    'chat-peers-per-person': 8,
    'messages-per-conversation-mean': 18,
  };
}

async function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    process.exit(0);
  }
  if (args['time-model'] !== undefined && String(args['time-model']) !== 'replay') {
    throw new Error(`Invalid --time-model=${args['time-model']}. Only \"replay\" is supported.`);
  }

  const inferredDays = parseIntStrict(args.days, 5);
  const dayNow = parseIntStrict(args['day-now'], inferredDays);
  if (!Number.isFinite(dayNow) || dayNow < 1 || dayNow > 14) {
    throw new Error(`Invalid --day-now=${args['day-now']}; expected 1..14`);
  }
  const reset = parseBool(args.reset, true);
  const dryRun = parseBool(args['dry-run'], false);
  const host = String(args.host || 'http://127.0.0.1:3000');
  const profile = String(args.profile || 'custom');
  const scenarioName = String(args['scenario-name'] || 'acampamento-now');
  const scenarioDir = pickScenarioDir(args, scenarioName);
  const until = String(args.until || 'end');
  const timestampMode = String(args['timestamp-mode'] || 'wall-clock');

  const startDateIso = args['start-date']
    ? String(args['start-date'])
    : localMidnightDate(dayNow - 1).toISOString();

  const buildUserArgs = buildArgTokens(args, { exclude: new Set([...WRAPPER_KEYS]) });
  const buildArgs = [];
  if (profile === 'custom') {
    buildArgs.push('--profile=custom');
    const defaults = buildDefaultCustomConfig();
    for (const [key, value] of Object.entries(defaults)) {
      if (key === 'profile') continue;
      if (args[key] !== undefined) continue;
      buildArgs.push(`--${key}=${String(value)}`);
    }
  } else {
    buildArgs.push(`--profile=${profile}`);
    if (args['rng-seed'] === undefined) buildArgs.push('--rng-seed=42');
  }
  buildArgs.push(`--start-date=${startDateIso}`, `--output-dir=${scenarioDir}`, ...buildUserArgs);

  console.log(`Replay-now: day-now=${dayNow} (hoje mapeia para dia ${dayNow})`);
  console.log(`Scenario dir: ${scenarioDir}`);
  console.log(`Start date: ${startDateIso}`);
  console.log(`Replay host: ${host}`);

  if (reset) {
    runNodeScript('tools/scenario-sim/db-reset.js', ['--force'], dryRun);
  } else {
    console.log('Skipping DB reset (--reset=false)');
  }

  runNodeScript('tools/scenario-sim/scenario-build.js', buildArgs, dryRun);
  if (dryRun) return;

  const pack = loadScenarioPack(scenarioDir);
  const nowInfo = !args.from ? await resolveFromCursorByNow(pack, Date.now()) : null;
  const replayFrom = args.from ? String(args.from) : nowInfo.cursor;

  if (nowInfo) {
    if (nowInfo.match) {
      console.log(`Resolved now cursor: ${nowInfo.cursor} (last event <= now at ${nowInfo.match.sim_timestamp})`);
    } else {
      console.log(`Resolved now cursor: start (now is before first event timestamp)`);
    }
  } else {
    console.log(`Using explicit --from=${replayFrom}`);
  }

  runNodeScript('tools/scenario-sim/scenario-materialize.js', [
    `--scenario=${scenarioDir}`,
    `--until=${replayFrom}`,
    '--force',
  ]);
  runNodeScript('tools/scenario-sim/accounts-report.js', ['--limit-existing=12', '--limit-free=12']);

  const replayArgs = [
    `--scenario=${scenarioDir}`,
    `--host=${host}`,
    `--from=${replayFrom}`,
    `--until=${until}`,
    '--mode=api-scripted',
    '--time-model=replay',
    `--timestamp-mode=${timestampMode}`,
    '--prepare-db=false',
    '--prepare-until-from=false',
    '--force',
  ];

  // Permite overrides do replay (atores, bootstrap-policy, etc.) sem conflitar com defaults.
  const replayOverrideArgs = buildArgTokens(args, {
    exclude: new Set([
      ...WRAPPER_KEYS,
      // build-only common keys to avoid noise/duplicate flags
      'people-total', 'days', 'daily-attendance', 'spaces', 'slot-fill-rate', 'gap-rate',
      'posts-per-active-person-per-day', 'public-post-ratio', 'reply-max', 'reply-mean',
      'references-per-root-mean', 'chat-peers-per-person', 'messages-per-conversation-mean',
      'tags-total', 'tags-per-person-mean', 'activity-interests-per-active-person-per-day-mean',
      'nodes-total', 'with-nodes', 'with-posted-in', 'profile', 'rng-seed'
    ]),
  });
  replayArgs.push(...replayOverrideArgs);

  runNodeScript('tools/scenario-sim/scenario-replay.js', replayArgs);
}

main().catch((err) => {
  console.error(err.stack || err.message || err);
  process.exit(1);
});
