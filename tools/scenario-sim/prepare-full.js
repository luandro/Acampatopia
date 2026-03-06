#!/usr/bin/env node
import path from 'path';
import { spawnSync } from 'child_process';
import { REPO_ROOT, parseArgs, parseBool } from './common.js';

const WRAPPER_ONLY_KEYS = new Set([
  'help',
  'h',
  'until',
  'reset',
  'dry-run',
  'scenario-name',
  'scenario-dir',
]);

function usage() {
  console.log(
    'Usage: node tools/scenario-sim/prepare-full.js [overrides]\n\n' +
    'Reseta o DB, gera o cenario "acampamento-full" e materializa ate um cursor.\n' +
    'Aceita overrides do scenario-build (ex.: --people-total=120, --days=3, --profile=stress).\n\n' +
    'Wrapper flags:\n' +
    '  --until=<cursor>          (default: day4:start)\n' +
    '  --reset=true|false        (default: true)\n' +
    '  --dry-run                 (so imprime comandos, sem escrever no DB)\n' +
    '  --scenario-name=<name>    (default: acampamento-full)\n' +
    '  --scenario-dir=<path>     (override do output-dir)\n\n' +
    'Exemplos:\n' +
    '  npm run sim:scenario:prepare:full\n' +
    '  npm run sim:scenario:prepare:full -- --people-total=120 --days=4\n' +
    '  npm run sim:scenario:prepare:full -- --profile=stress --until=day3:14:00\n'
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

function buildUserArgTokens(parsedArgs) {
  const out = [];
  for (const [key, value] of Object.entries(parsedArgs)) {
    if (key === '_' || WRAPPER_ONLY_KEYS.has(key) || value === undefined) continue;
    if (value === true) out.push(`--${key}`);
    else if (value === false) out.push(`--${key}=false`);
    else out.push(`--${key}=${String(value)}`);
  }
  return out;
}

function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    process.exit(0);
  }

  const profile = String(args.profile || 'custom');
  const until = String(args.until || 'day4:start');
  const doReset = parseBool(args.reset, true);
  const dryRun = parseBool(args['dry-run'], false);
  const scenarioName = String(args['scenario-name'] || 'acampamento-full');
  const outputDir = args['scenario-dir']
    ? path.resolve(String(args['scenario-dir']))
    : path.join(REPO_ROOT, 'tools', 'scenario-sim', '.tmp', 'scenarios', scenarioName);

  const userBuildArgs = buildUserArgTokens(args);

  const buildArgs = [];
  if (profile === 'custom') {
    buildArgs.push(
      '--profile=custom',
      '--rng-seed=42',
      '--days=5',
      '--people-total=200',
      '--daily-attendance=100,130,160,200,200',
      '--spaces=5',
      '--posts-per-active-person-per-day=6',
      '--reply-max=10',
      '--reply-mean=1.0',
      '--chat-peers-per-person=8',
      '--messages-per-conversation-mean=18',
    );
  } else {
    buildArgs.push(`--profile=${profile}`);
    if (args['rng-seed'] === undefined) {
      buildArgs.push('--rng-seed=42');
    }
  }

  // output-dir sempre definido por este wrapper, mas o usuario ainda pode sobrescrever via --output-dir.
  if (args['output-dir'] === undefined) {
    buildArgs.push(`--output-dir=${outputDir}`);
  }

  buildArgs.push(...userBuildArgs);

  console.log(`Scenario prepare: profile=${profile} | until=${until}`);
  console.log(`Scenario dir: ${args['output-dir'] || outputDir}`);

  if (doReset) {
    runNodeScript('tools/scenario-sim/db-reset.js', [dryRun ? '--dry-run' : '--force'], dryRun);
  } else {
    console.log('Skipping DB reset (--reset=false)');
  }

  runNodeScript('tools/scenario-sim/scenario-build.js', buildArgs, dryRun);

  const materializeScenarioArg = `--scenario=${args['output-dir'] || outputDir}`;
  const materializeArgs = [
    materializeScenarioArg,
    `--until=${until}`,
  ];
  if (dryRun) {
    materializeArgs.push('--dry-run');
  } else {
    materializeArgs.push('--force');
  }
  runNodeScript('tools/scenario-sim/scenario-materialize.js', materializeArgs, dryRun);
  runNodeScript('tools/scenario-sim/accounts-report.js', ['--limit-existing=12', '--limit-free=12'], dryRun);
}

main();
