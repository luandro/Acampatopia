#!/usr/bin/env node
import path from 'path';
import {
  forEachJsonl,
  loadScenarioPack,
  parseArgs,
  parseBool,
  resolveCursor,
  writeJson,
} from './common.js';
import {
  applyDirectOp,
  cleanupByPrefixes,
  collectDbCounts,
  ensurePassphrasesForPeople,
  hashStateCanonical,
  insertEdge,
  insertItem,
  openServerDb,
  prepareInsertStatements,
  serverDbPath,
} from './db.js';

export async function materializeScenario({
  scenario,
  until = 'end',
  cleanupFirst = true,
  dryRun = false,
  dbPath,
  reportJson,
} = {}) {
  const pack = typeof scenario === 'string' ? loadScenarioPack(scenario) : scenario;
  const untilCursor = resolveCursor(pack.cursors, until, 'end');
  const untilPos = untilCursor.position ?? ((untilCursor.event_index ?? -1) + 1);
  const timelineLimit = Math.max(0, untilPos);

  let scannedEvents = 0;
  let appliedEvents = 0;
  let timelineOps = 0;
  let timelineItemsCreates = 0;
  let timelineEdgesCreates = 0;

  if (dryRun) {
    await forEachJsonl(pack.timelinePath, async (event) => {
      scannedEvents++;
      if (event.event_index >= timelineLimit) return;
      appliedEvents++;
      for (const op of event.ops || []) {
        timelineOps++;
        if (op.type === 'create' && op.table_name === 'items') timelineItemsCreates++;
        if (op.type === 'create' && op.table_name === 'edges') timelineEdgesCreates++;
      }
    });

    const report = {
      mode: 'dry-run',
      scenario_dir: pack.dir,
      run_id: pack.manifest.run_id,
      until_cursor: untilCursor,
      timeline_limit_position: timelineLimit,
      estimates: {
        base_items: pack.manifest.base.items.length,
        base_edges: pack.manifest.base.edges.length,
        timeline_events_applied: appliedEvents,
        timeline_ops_applied: timelineOps,
        timeline_item_creates: timelineItemsCreates,
        timeline_edge_creates: timelineEdgesCreates,
      },
    };
    if (reportJson) writeJson(path.resolve(reportJson), report);
    return report;
  }

  const resolvedDbPath = dbPath ? path.resolve(dbPath) : serverDbPath();
  const db = openServerDb({ dbPath: resolvedDbPath });
  const stmts = prepareInsertStatements(db);

  const t0 = Date.now();
  const cleanupStats = cleanupFirst
    ? cleanupByPrefixes(db, [pack.manifest.seed_prefix, pack.manifest.sim_prefix, pack.manifest.op_prefix])
    : { items: 0, edges: 0, passphrases: 0, ops: 0 };

  const tx = db.transaction(() => {
    ensurePassphrasesForPeople(db, stmts, pack.manifest.people);
    for (const item of pack.manifest.base.items) insertItem(stmts, item);
    for (const edge of pack.manifest.base.edges) insertEdge(stmts, edge);
  });
  tx();

  // better-sqlite3 transactions are sync, so do timeline pass outside tx wrapper and wrap each event set manually is simpler
  // We still want a single tx for timeline writes:
  db.exec('BEGIN');
  try {
    await forEachJsonl(pack.timelinePath, async (event) => {
      scannedEvents++;
      if (event.event_index >= timelineLimit) return;
      appliedEvents++;
      for (const op of event.ops || []) {
        applyDirectOp(db, op);
        timelineOps++;
      }
    });
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    db.close();
    throw err;
  }

  const counts = collectDbCounts(db);
  const stateHash = hashStateCanonical(db);
  const elapsedMs = Date.now() - t0;

  const report = {
    mode: 'materialize',
    scenario_dir: pack.dir,
    run_id: pack.manifest.run_id,
    db_path: resolvedDbPath,
    until_cursor: untilCursor,
    timeline_limit_position: timelineLimit,
    cleanup_first: cleanupFirst,
    cleanup: cleanupStats,
    base_counts: {
      items: pack.manifest.base.items.length,
      edges: pack.manifest.base.edges.length,
    },
    applied: {
      events: appliedEvents,
      ops: timelineOps,
    },
    db_counts: counts,
    state_hash: stateHash,
    elapsed_ms: elapsedMs,
  };

  if (reportJson) writeJson(path.resolve(reportJson), report);
  db.close();
  return report;
}

function usage() {
  console.log(`Usage: node tools/scenario-sim/scenario-materialize.js --scenario=<dir|manifest.json> [--until=end] --force [--cleanup-first=true]`);
}

async function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    process.exit(0);
  }
  const dryRun = parseBool(args['dry-run'], false);
  if (!dryRun && !parseBool(args.force, false)) {
    console.error('Refusing to write without --force. Use --dry-run to inspect.');
    process.exit(1);
  }
  const report = await materializeScenario({
    scenario: args.scenario,
    until: args.until || 'end',
    cleanupFirst: parseBool(args['cleanup-first'], true),
    dryRun,
    dbPath: args['db-path'],
    reportJson: args['report-json'],
  });
  console.log(`Scenario: ${report.run_id}`);
  console.log(`Until: ${report.until_cursor.name || args.until || 'end'} (position ${report.timeline_limit_position})`);
  if (report.mode === 'dry-run') {
    console.log(`Dry run estimate: base_items=${report.estimates.base_items}, base_edges=${report.estimates.base_edges}, timeline_events=${report.estimates.timeline_events_applied}, timeline_ops=${report.estimates.timeline_ops_applied}`);
  } else {
    console.log(`Applied events=${report.applied.events}, ops=${report.applied.ops}`);
    console.log(`DB totals: items=${report.db_counts.totals.items}, edges=${report.db_counts.totals.edges}, ops=${report.db_counts.totals.ops}`);
    console.log(`State hash: ${report.state_hash}`);
    console.log(`Elapsed: ${report.elapsed_ms}ms`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err.stack || err.message || err);
    process.exit(1);
  });
}
