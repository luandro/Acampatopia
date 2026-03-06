#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { REPO_ROOT, parseArgs, parseBool } from './common.js';

function usage() {
  console.log(
    'Usage: node tools/scenario-sim/db-reset.js [--dry-run] [--force] [--mode=truncate|files]\n\n' +
    'Default mode is truncate (in-place) to avoid breaking a running server connection.\n' +
    'Use --mode=files to remove server/lablab.db and sidecar files (-wal, -shm, -journal).'
  );
}

function resetByTruncate({ dbBase, dryRun }) {
  if (dryRun) {
    console.log(`Would truncate tables in place: ${dbBase}`);
    console.log('Would clear: ops, edges, items, passphrases; reset sync_meta.next_seq=1.');
    return;
  }

  const db = new Database(dbBase);
  try {
    db.pragma('foreign_keys = OFF');
    const tx = db.transaction(() => {
      db.prepare('DELETE FROM ops').run();
      db.prepare('DELETE FROM edges').run();
      db.prepare('DELETE FROM items').run();
      db.prepare('DELETE FROM passphrases').run();
      db.prepare("INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('next_seq', '1')").run();
    });
    tx();
    try {
      db.pragma('wal_checkpoint(TRUNCATE)');
    } catch {
      // not critical
    }
    console.log(`Reset in-place complete: ${dbBase}`);
  } finally {
    db.close();
  }
}

function resetByFileRemoval({ dbBase, dryRun }) {
  const targets = [dbBase, `${dbBase}-wal`, `${dbBase}-shm`, `${dbBase}-journal`];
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

function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    process.exit(0);
  }

  const force = parseBool(args.force, false);
  const dryRun = parseBool(args['dry-run'], false) || !force;
  const mode = String(args.mode || 'truncate');
  if (!['truncate', 'files'].includes(mode)) {
    console.error(`Invalid --mode=${mode}; expected truncate|files`);
    process.exit(1);
  }
  const dbBase = path.join(REPO_ROOT, 'server', 'lablab.db');

  if (!force) {
    console.log('Running in DRY-RUN mode (default). Pass --force to actually execute reset.');
    console.log('Tip with npm: use `npm run db:reset -- --force` (note the extra `--`).');
  }
  console.log(`Reset mode: ${mode}`);
  if (mode === 'truncate') {
    resetByTruncate({ dbBase, dryRun });
  } else {
    resetByFileRemoval({ dbBase, dryRun });
  }
}

main();
