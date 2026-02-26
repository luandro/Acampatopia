#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { REPO_ROOT, parseArgs, parseBool } from './common.js';

function usage() {
  console.log(
    'Usage: node tools/scenario-sim/db-reset.js [--dry-run] [--force]\n\n' +
    'Default is dry-run. Use --force to actually remove server/lablab.db and SQLite sidecar files (-wal, -shm, -journal).'
  );
}

function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    process.exit(0);
  }

  const force = parseBool(args.force, false);
  const dryRun = parseBool(args['dry-run'], false) || !force;
  const dbBase = path.join(REPO_ROOT, 'server', 'lablab.db');
  const targets = [dbBase, `${dbBase}-wal`, `${dbBase}-shm`, `${dbBase}-journal`];

  if (!force) {
    console.log('Running in DRY-RUN mode (default). Pass --force to actually remove files.');
    console.log('Tip with npm: use `npm run db:reset -- --force` (note the extra `--`).');
  }

  let removed = 0;
  let missing = 0;

  for (const file of targets) {
    if (!fs.existsSync(file)) {
      console.log(`${dryRun ? 'Would skip (missing)' : 'Skip (missing)'}: ${file}`);
      missing += 1;
      continue;
    }

    if (dryRun) {
      console.log(`Would remove: ${file}`);
      removed += 1;
      continue;
    }

    try {
      fs.rmSync(file, { force: true });
      console.log(`Removed: ${file}`);
      removed += 1;
    } catch (err) {
      console.error(`Failed: ${file}`);
      console.error(err.message || err);
      process.exitCode = 1;
    }
  }

  if (dryRun) {
    console.log(`Dry run complete. Existing files: ${removed}; missing: ${missing}.`);
  } else {
    console.log(`DB reset complete. Removed: ${removed}; missing: ${missing}.`);
  }
}

main();
