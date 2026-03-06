#!/usr/bin/env node
import path from 'path';
import { spawnSync } from 'child_process';
import { parseArgs, parseBool, REPO_ROOT } from './common.js';
import {
  DEFAULT_SCENARIO_CONFIG_DIR,
  listScenarioNames,
  loadScenarioConfig,
} from './scenario-config.js';

const CLI_KEYS = new Set([
  'help',
  'h',
  'list',
  'name',
  'file',
  'config',
  'action',
  'scenarios-dir',
]);

const BUILD_KEYS = new Set([
  'profile',
  'rng-seed',
  'start-date',
  'days',
  'people-total',
  'daily-attendance',
  'spaces',
  'slot-fill-rate',
  'gap-rate',
  'posts-per-active-person-per-day',
  'public-post-ratio',
  'reply-max',
  'reply-mean',
  'references-per-root-mean',
  'chat-peers-per-person',
  'messages-per-conversation-mean',
  'tags-total',
  'tags-per-person-mean',
  'activity-interests-per-active-person-per-day-mean',
  'nodes-total',
  'with-nodes',
  'with-posted-in',
  'output-dir',
  'run-id',
]);

const MATERIALIZE_KEYS = new Set([
  'until',
  'cleanup-first',
  'db-path',
  'report-json',
  'dry-run',
  'force',
]);

const REPLAY_KEYS = new Set([
  'mode',
  'time-model',
  'timestamp-mode',
  'host',
  'from',
  'until',
  'actors',
  'duration-sec',
  'replay-duration-sec',
  'warmup-sec',
  'cooldown-sec',
  'prepare-db',
  'prepare-until-from',
  'verify-final-state',
  'bootstrap-policy',
  'bootstrap-sample-size',
  'pull-interval-ms',
  'max-inflight-push',
  'max-inflight-pull',
  'report-json',
  'timeline-json',
  'db-path',
  'force',
]);

function usage() {
  console.log(
    'Usage: node tools/scenario-sim/scenario-cli.js [--name=<scenario>] [--action=<build|materialize|prepare|replay|replay-now>] [overrides]\n\n' +
    'Examples:\n' +
    '  npm run sim:scenario -- --list\n' +
    '  npm run sim:scenario -- --name=acampamento-full --action=prepare\n' +
    '  npm run sim:scenario -- --name=stress-mobile --action=replay --from=day4:start --until=end --time-model=replay --replay-duration-sec=180\n'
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
  if ((result.status ?? 0) !== 0) {
    process.exit(result.status ?? 1);
  }
}

function pickKeys(obj, allowSet) {
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (!allowSet.has(k) || v === undefined) continue;
    out[k] = v;
  }
  return out;
}

function extractOverrides(args) {
  const out = {};
  for (const [k, v] of Object.entries(args || {})) {
    if (k === '_' || CLI_KEYS.has(k) || v === undefined) continue;
    out[k] = v;
  }
  return out;
}

function toArgTokens(flagObj) {
  const out = [];
  for (const [key, value] of Object.entries(flagObj || {})) {
    if (value === undefined) continue;
    if (value === true) {
      out.push(`--${key}`);
      continue;
    }
    if (value === false) {
      out.push(`--${key}=false`);
      continue;
    }
    if (Array.isArray(value)) {
      out.push(`--${key}=${value.join(',')}`);
      continue;
    }
    out.push(`--${key}=${String(value)}`);
  }
  return out;
}

function mergeFlags(...parts) {
  const out = {};
  for (const part of parts) {
    if (!part || typeof part !== 'object') continue;
    for (const [k, v] of Object.entries(part)) {
      if (v === undefined) continue;
      out[k] = v;
    }
  }
  return out;
}

function defaultScenarioDir(name, configBuildOutputDir) {
  if (configBuildOutputDir) return path.resolve(String(configBuildOutputDir));
  return path.join(REPO_ROOT, 'tools', 'scenario-sim', '.tmp', 'scenarios', name);
}

function runBuild({ config, overrides, name }) {
  const configBuild = config.build || {};
  const buildFlags = mergeFlags(
    configBuild,
    { 'output-dir': defaultScenarioDir(name, configBuild['output-dir']) },
    pickKeys(overrides, BUILD_KEYS),
  );
  runNodeScript('tools/scenario-sim/scenario-build.js', toArgTokens(buildFlags));
}

function runMaterialize({ config, overrides, name }) {
  const configBuild = config.build || {};
  const scenarioDir = defaultScenarioDir(name, configBuild['output-dir']);
  const configMaterialize = config.materialize || {};
  const materializeFlags = mergeFlags(
    { scenario: scenarioDir, until: 'end', 'cleanup-first': true },
    configMaterialize,
    pickKeys(overrides, MATERIALIZE_KEYS),
  );
  const dryRun = parseBool(materializeFlags['dry-run'], false);
  if (!dryRun && materializeFlags.force === undefined) materializeFlags.force = true;
  runNodeScript('tools/scenario-sim/scenario-materialize.js', toArgTokens(materializeFlags));
}

function runPrepare({ config, overrides, name }) {
  const configBuild = config.build || {};
  const configPrepare = config.prepare || {};
  const scenarioDir = defaultScenarioDir(name, configBuild['output-dir']);

  const dryRun = parseBool(overrides['dry-run'], parseBool(configPrepare['dry-run'], false));
  const doReset = parseBool(overrides.reset, parseBool(configPrepare.reset, true));
  const until = String(overrides.until ?? configPrepare.until ?? 'day4:start');

  const buildFlags = mergeFlags(
    configBuild,
    { 'output-dir': scenarioDir },
    pickKeys(overrides, BUILD_KEYS),
  );

  if (doReset) {
    runNodeScript('tools/scenario-sim/db-reset.js', dryRun ? ['--dry-run'] : ['--force'], dryRun);
  }
  runNodeScript('tools/scenario-sim/scenario-build.js', toArgTokens(buildFlags), dryRun);

  const materializeFlags = {
    scenario: scenarioDir,
    until,
    ...(dryRun ? { 'dry-run': true } : { force: true }),
  };
  runNodeScript('tools/scenario-sim/scenario-materialize.js', toArgTokens(materializeFlags), dryRun);
  runNodeScript('tools/scenario-sim/accounts-report.js', ['--limit-existing=12', '--limit-free=12'], dryRun);
}

function runReplay({ config, overrides, name }) {
  const configBuild = config.build || {};
  const scenarioDir = defaultScenarioDir(name, configBuild['output-dir']);
  const configReplay = config.replay || {};
  const replayFlags = mergeFlags(
    { scenario: scenarioDir },
    configReplay,
    pickKeys(overrides, REPLAY_KEYS),
  );
  if (replayFlags.force === undefined) replayFlags.force = true;
  runNodeScript('tools/scenario-sim/scenario-replay.js', toArgTokens(replayFlags));
}

function runReplayNow({ config, overrides, name }) {
  const configBuild = config.build || {};
  const scenarioDir = defaultScenarioDir(name, configBuild['output-dir']);
  const replayNowFlags = mergeFlags(
    config.replay_now || {},
    configBuild,
    overrides,
    {
      'scenario-name': name,
      'scenario-dir': scenarioDir,
    },
  );
  runNodeScript('tools/scenario-sim/replay-now.js', toArgTokens(replayNowFlags));
}

function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    process.exit(0);
  }

  const scenariosDir = args['scenarios-dir']
    ? path.resolve(String(args['scenarios-dir']))
    : DEFAULT_SCENARIO_CONFIG_DIR;

  if (args.list) {
    const names = listScenarioNames({ scenariosDir });
    if (!names.length) {
      console.log(`No scenario configs found in ${scenariosDir}`);
      return;
    }
    console.log(`Scenarios (${names.length}):`);
    for (const name of names) console.log(`- ${name}`);
    return;
  }

  const loaded = loadScenarioConfig({
    name: args.name,
    file: args.file || args.config,
    scenariosDir,
  });
  const config = loaded.config;
  const action = String(args.action || config.default_action || 'prepare');
  const overrides = extractOverrides(args);

  console.log(`Scenario config: ${loaded.filePath}`);
  console.log(`Action: ${action}`);

  if (action === 'build') {
    runBuild({ config, overrides, name: loaded.name });
    return;
  }
  if (action === 'materialize') {
    runMaterialize({ config, overrides, name: loaded.name });
    return;
  }
  if (action === 'prepare') {
    runPrepare({ config, overrides, name: loaded.name });
    return;
  }
  if (action === 'replay') {
    runReplay({ config, overrides, name: loaded.name });
    return;
  }
  if (action === 'replay-now') {
    runReplayNow({ config, overrides, name: loaded.name });
    return;
  }

  throw new Error(`Unsupported --action=${action}`);
}

main();
