#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import {
  forEachJsonl,
  loadScenarioPack,
  nowIso,
  parseArgs,
  parseBool,
  parseIntStrict,
  parseNum,
  quantiles,
  resolveCursor,
  writeJson,
} from './common.js';
import { hashStateCanonical, openServerDb, serverDbPath } from './db.js';
import { materializeScenario } from './scenario-materialize.js';
import { applyOp } from '../../server/src/sync/apply.js';
import { validatePermission } from '../../server/src/sync/permissions.js';

function usage() {
  console.log(`Usage: node tools/scenario-sim/scenario-replay.js --scenario=<dir> --mode=api-scripted|api-push-only|db-direct --time-model=burst|replay [--timestamp-mode=event|wall-clock] --force`);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function parseIsoOrNull(value) {
  const ts = Date.parse(String(value || ''));
  return Number.isFinite(ts) ? ts : null;
}

function retimeDataPayload(data, op, timestampIso) {
  if (!data || typeof data !== 'object') return data;
  const out = { ...data };

  if (op.table_name === 'items') {
    if (op.type === 'create') {
      if ('created_at' in out) out.created_at = timestampIso;
      if ('updated_at' in out) out.updated_at = timestampIso;
      if ('deleted_at' in out && out.deleted_at) out.deleted_at = timestampIso;
    } else if (op.type === 'update') {
      if ('updated_at' in out) out.updated_at = timestampIso;
    } else if (op.type === 'delete') {
      if ('deleted_at' in out) out.deleted_at = timestampIso;
      if ('updated_at' in out) out.updated_at = timestampIso;
    }
  } else if (op.table_name === 'edges') {
    if (op.type === 'create' && 'created_at' in out) out.created_at = timestampIso;
  }

  return out;
}

function retimeOpForReplay(rawOp, timestampIso) {
  const parsed = typeof rawOp.data === 'string' ? JSON.parse(rawOp.data) : rawOp.data;
  const data = retimeDataPayload(parsed, rawOp, timestampIso);
  return {
    ...rawOp,
    data: JSON.stringify(data),
    timestamp: timestampIso,
  };
}

function wireOpsForEvent(event, cfg, plannedWallMs) {
  if (cfg.timestampMode !== 'wall-clock') {
    return (event.ops || []).map((op) => ({
      ...op,
      data: typeof op.data === 'string' ? op.data : JSON.stringify(op.data),
    }));
  }

  const plannedIso = new Date(Math.max(Date.now(), plannedWallMs || Date.now())).toISOString();
  const eventIsoMs = parseIsoOrNull(event.sim_timestamp);
  const eventBaseMs = Number.isFinite(eventIsoMs) ? eventIsoMs : null;

  return (event.ops || []).map((op) => {
    const opIsoMs = parseIsoOrNull(op.timestamp);
    if (!Number.isFinite(eventBaseMs) || !Number.isFinite(opIsoMs)) {
      return retimeOpForReplay(op, plannedIso);
    }
    const deltaMs = opIsoMs - eventBaseMs;
    const retimedMs = Math.max(Date.now(), (plannedWallMs || Date.now()) + deltaMs);
    return retimeOpForReplay(op, new Date(retimedMs).toISOString());
  });
}

function parseConfig(args, pack) {
  const mode = args.mode || 'api-scripted';
  const timeModel = args['time-model'] || 'replay';
  const timestampMode = args['timestamp-mode'] || 'event';
  if (!['api-scripted', 'api-push-only', 'db-direct'].includes(mode)) {
    throw new Error(`Unsupported --mode: ${mode}`);
  }
  if (!['burst', 'replay'].includes(timeModel)) {
    throw new Error(`Invalid --time-model: ${timeModel}`);
  }
  if (!['event', 'wall-clock'].includes(timestampMode)) {
    throw new Error(`Invalid --timestamp-mode: ${timestampMode}`);
  }

  const actorsRequested = parseIntStrict(args.actors, pack.manifest.people.length);
  const actorPeople = pack.manifest.people.slice(0, actorsRequested);
  const actorIds = new Set(actorPeople.map(p => p.person_id));

  return {
    mode,
    timeModel,
    timestampMode,
    host: String(args.host || 'http://localhost:3000').replace(/\/$/, ''),
    from: args.from || 'start',
    until: args.until || 'end',
    actorsRequested,
    actorPeople,
    actorIds,
    useHttp: mode !== 'db-direct',
    enablePull: mode === 'api-scripted',
    enableStatus: mode === 'api-scripted',
    enableBootstrap: mode === 'api-scripted',
    pullIntervalMs: parseIntStrict(args['pull-interval-ms'], 5000),
    maxInflightPush: parseIntStrict(args['max-inflight-push'], 24),
    maxInflightPull: parseIntStrict(args['max-inflight-pull'], 12),
    bootstrapPolicy: args['bootstrap-policy'] || 'staggered',
    bootstrapSampleSize: parseIntStrict(args['bootstrap-sample-size'], Math.min(12, actorPeople.length)),
    prepareDb: parseBool(args['prepare-db'], true),
    prepareUntilFrom: parseBool(args['prepare-until-from'], true),
    verifyFinalState: parseBool(args['verify-final-state'], false),
    durationSec: parseNum(args['duration-sec'], null),
    replayDurationSec: parseNum(args['replay-duration-sec'], 300),
    warmupSec: parseNum(args['warmup-sec'], 1),
    cooldownSec: parseNum(args['cooldown-sec'], 2),
    reportJson: args['report-json'] ? path.resolve(args['report-json']) : null,
    timelineJson: args['timeline-json'] ? path.resolve(args['timeline-json']) : null,
    dbPath: args['db-path'] ? path.resolve(args['db-path']) : serverDbPath(),
  };
}

async function loadTimelineSlice(pack, fromCursor, untilCursor, actorIds) {
  const fromPos = fromCursor.position ?? ((fromCursor.event_index ?? -1) + 1);
  const untilPos = untilCursor.position ?? ((untilCursor.event_index ?? -1) + 1);
  const selected = [];
  let scanned = 0;
  let fromCursorEvent = null;
  let untilCursorEvent = null;
  await forEachJsonl(pack.timelinePath, async (event) => {
    scanned++;
    if (
      fromCursorEvent == null &&
      Number.isFinite(fromCursor?.event_index) &&
      event.event_index === fromCursor.event_index
    ) {
      fromCursorEvent = {
        event_index: event.event_index,
        sim_time_ms: event.sim_time_ms,
        sim_timestamp: event.sim_timestamp,
      };
    }
    if (
      untilCursorEvent == null &&
      Number.isFinite(untilCursor?.event_index) &&
      event.event_index === untilCursor.event_index
    ) {
      untilCursorEvent = {
        event_index: event.event_index,
        sim_time_ms: event.sim_time_ms,
        sim_timestamp: event.sim_timestamp,
      };
    }
    const pos = event.event_index + 1;
    if (pos <= fromPos) return;
    if (pos > untilPos) return;
    if (actorIds && !actorIds.has(event.actor_id)) return;
    selected.push(event);
  });
  return { events: selected, scanned, fromPos, untilPos, fromCursorEvent, untilCursorEvent };
}

function makeMetrics() {
  return {
    started_at: nowIso(),
    push_requests_total: 0,
    pull_requests_total: 0,
    status_requests_total: 0,
    bootstrap_requests_total: 0,
    http_errors_total: 0,
    ops_sent_total: 0,
    ops_accepted_total: 0,
    ops_rejected_total: 0,
    accepted_by_action: {},
    rejected_by_reason: {},
    action_events_replayed: {},
    latencies: { push: [], pull: [], status: [], bootstrap: [] },
    actor_lag_samples: [],
    server_latest_seq: 0,
    timeline_events_replayed: 0,
    timeline_ops_replayed: 0,
    timeline_events_total_slice: 0,
    timeline_ops_total_slice: 0,
    timeline_buckets: {},
  };
}

function recordTimelineBucket(metrics, wallTimeMs, key, count = 1) {
  const sec = Math.floor(wallTimeMs / 1000);
  if (!metrics.timeline_buckets[sec]) metrics.timeline_buckets[sec] = { push_events: 0, accepted_ops: 0, rejected_ops: 0, pulls: 0, errors: 0 };
  metrics.timeline_buckets[sec][key] += count;
}

async function fetchJsonWithTiming(url, options, latencyArr) {
  const t0 = Date.now();
  const res = await fetch(url, options);
  const ms = Date.now() - t0;
  latencyArr.push(ms);
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { res, json, ms };
}

async function bootstrapActors(cfg, metrics, actors) {
  if (cfg.bootstrapPolicy === 'none' || actors.length === 0) return;
  let sample = [];
  if (cfg.bootstrapPolicy === 'all') sample = actors;
  else sample = actors.slice(0, Math.max(0, Math.min(cfg.bootstrapSampleSize, actors.length)));

  for (const actor of sample) {
    metrics.bootstrap_requests_total++;
    try {
      const { res, json } = await fetchJsonWithTiming(`${cfg.host}/api/bootstrap`, {
        headers: { 'X-Token': actor.token },
      }, metrics.latencies.bootstrap);
      if (!res.ok) throw new Error(`bootstrap ${res.status}`);
      if (json && Number.isFinite(json.latest_seq)) {
        actor.latestSeq = Math.max(actor.latestSeq, json.latest_seq);
        metrics.server_latest_seq = Math.max(metrics.server_latest_seq, json.latest_seq);
      }
    } catch (err) {
      metrics.http_errors_total++;
      actor.errors.push(String(err.message || err));
    }
  }
}

async function getSyncStatus(cfg, metrics, anyActorToken) {
  metrics.status_requests_total++;
  const { res, json } = await fetchJsonWithTiming(`${cfg.host}/api/sync/status`, {
    headers: { 'X-Token': anyActorToken },
  }, metrics.latencies.status);
  if (!res.ok) throw new Error(`sync/status ${res.status}`);
  return json;
}

async function prepareReplayContext(pack, cfg) {
  const metrics = makeMetrics();
  const actors = cfg.actorPeople.map(p => ({
    personId: p.person_id,
    token: p.token,
    deviceId: `simdev:${p.person_id}`,
    latestSeq: 0,
    nextPullAt: 0,
    pulling: false,
    errors: [],
    stats: { pushes: 0, pulls: 0, accepted: 0, rejected: 0 },
  }));
  const actorById = new Map(actors.map(a => [a.personId, a]));

  const fromCursor = resolveCursor(pack.cursors, cfg.from, 'start');
  const untilCursor = resolveCursor(pack.cursors, cfg.until, 'end');
  const slice = await loadTimelineSlice(pack, fromCursor, untilCursor, cfg.actorIds);
  const events = slice.events;
  metrics.timeline_events_total_slice = events.length;
  metrics.timeline_ops_total_slice = events.reduce((s, e) => s + (e.ops?.length || 0), 0);

  if (cfg.prepareDb) {
    const prepareUntil = cfg.prepareUntilFrom ? fromCursor.name || cfg.from : 'start';
    await materializeScenario({
      scenario: pack,
      until: prepareUntil,
      cleanupFirst: true,
      dryRun: false,
      dbPath: cfg.dbPath,
    });
  }

  return { metrics, actors, actorById, fromCursor, untilCursor, slice, events };
}

async function runReplayApi(pack, cfg) {
  const { metrics, actors, actorById, fromCursor, untilCursor, slice, events } = await prepareReplayContext(pack, cfg);

  let statusAvailable = true;
  if (cfg.enableStatus) {
    try {
      if (actors[0]) {
        const status = await getSyncStatus(cfg, metrics, actors[0].token);
        if (Number.isFinite(status?.latest_seq)) {
          metrics.server_latest_seq = status.latest_seq;
          for (const actor of actors) actor.latestSeq = status.latest_seq;
        }
      }
    } catch (err) {
      statusAvailable = false;
    }
  } else {
    statusAvailable = false;
  }

  if (cfg.enableBootstrap) {
    await bootstrapActors(cfg, metrics, actors);
  }

  if (events.length === 0) {
    const now = Date.now();
    return {
      metrics,
      actors,
      fromCursor,
      untilCursor,
      slice,
      statusAvailable,
      wallElapsedMs: 0,
      endWallPlanned: now,
      speed: 0,
    };
  }

  const fromPos = slice.fromPos;
  const untilPos = slice.untilPos;
  const fromSimMs = Number.isFinite(fromCursor.sim_time_ms)
    ? fromCursor.sim_time_ms
    : (Number.isFinite(slice.fromCursorEvent?.sim_time_ms) ? slice.fromCursorEvent.sim_time_ms : events[0].sim_time_ms);
  const untilSimMs = Number.isFinite(untilCursor.sim_time_ms)
    ? untilCursor.sim_time_ms
    : (Number.isFinite(slice.untilCursorEvent?.sim_time_ms) ? slice.untilCursorEvent.sim_time_ms : events[events.length - 1].sim_time_ms);
  const segmentSpanMs = Math.max(1, untilSimMs - fromSimMs);

  let targetWallSpanMs;
  if (cfg.timeModel === 'replay') {
    targetWallSpanMs = Math.max(1, Math.round(cfg.replayDurationSec * 1000));
  } else if (cfg.durationSec != null) {
    targetWallSpanMs = Math.max(1, Math.round(cfg.durationSec * 1000));
  } else {
    targetWallSpanMs = segmentSpanMs;
  }
  const speed = segmentSpanMs / targetWallSpanMs;

  const startWall = Date.now() + Math.round(cfg.warmupSec * 1000);
  const endWallPlanned = startWall + targetWallSpanMs;
  let nextStatusPollAt = startWall;
  let statusPolling = false;

  const pushInFlight = new Set();
  const pullInFlight = new Set();
  let nextEventIdx = 0;
  const t0 = Date.now();

  const schedulePull = (actor, reason = 'periodic') => {
    if (!cfg.enablePull) return false;
    if (actor.pulling) return false;
    if (pullInFlight.size >= cfg.maxInflightPull) return false;
    actor.pulling = true;
    const p = (async () => {
      metrics.pull_requests_total++;
      actor.stats.pulls++;
      recordTimelineBucket(metrics, Date.now() - startWall, 'pulls', 1);
      try {
        const { res, json } = await fetchJsonWithTiming(`${cfg.host}/api/sync/pull?since=${actor.latestSeq}`, {
          headers: { 'X-Token': actor.token },
        }, metrics.latencies.pull);
        if (!res.ok) throw new Error(`pull ${res.status}`);
        if (Number.isFinite(json?.latest_seq)) {
          actor.latestSeq = Math.max(actor.latestSeq, json.latest_seq);
          metrics.server_latest_seq = Math.max(metrics.server_latest_seq, json.latest_seq);
        }
        if (Number.isFinite(metrics.server_latest_seq)) {
          metrics.actor_lag_samples.push(Math.max(0, metrics.server_latest_seq - actor.latestSeq));
        }
      } catch (err) {
        metrics.http_errors_total++;
        actor.errors.push(`${reason}: ${String(err.message || err)}`);
        recordTimelineBucket(metrics, Date.now() - startWall, 'errors', 1);
      } finally {
        actor.nextPullAt = Date.now() + cfg.pullIntervalMs + Math.floor(Math.random() * 500);
        actor.pulling = false;
      }
    })();
    pullInFlight.add(p);
    p.finally(() => pullInFlight.delete(p));
    return true;
  };

  const schedulePush = (event, eventWallMs) => {
    if (pushInFlight.size >= cfg.maxInflightPush) return false;
    const actor = actorById.get(event.actor_id);
    if (!actor) return false;
    const wireOps = wireOpsForEvent(event, cfg, eventWallMs);

    const p = (async () => {
      metrics.push_requests_total++;
      metrics.ops_sent_total += wireOps.length;
      metrics.timeline_events_replayed += 1;
      metrics.timeline_ops_replayed += wireOps.length;
      metrics.action_events_replayed[event.action_type] = (metrics.action_events_replayed[event.action_type] || 0) + 1;
      actor.stats.pushes++;
      recordTimelineBucket(metrics, Date.now() - startWall, 'push_events', 1);

      try {
        const { res, json } = await fetchJsonWithTiming(`${cfg.host}/api/sync/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Token': actor.token },
          body: JSON.stringify({ ops: wireOps }),
        }, metrics.latencies.push);
        if (!res.ok) throw new Error(`push ${res.status}`);
        const accepted = Array.isArray(json?.accepted) ? json.accepted : [];
        const rejected = Array.isArray(json?.rejected) ? json.rejected : [];
        metrics.ops_accepted_total += accepted.length;
        metrics.ops_rejected_total += rejected.length;
        actor.stats.accepted += accepted.length;
        actor.stats.rejected += rejected.length;
        metrics.accepted_by_action[event.action_type] = (metrics.accepted_by_action[event.action_type] || 0) + accepted.length;
        for (const r of rejected) {
          metrics.rejected_by_reason[r.reason || 'unknown'] = (metrics.rejected_by_reason[r.reason || 'unknown'] || 0) + 1;
        }
        if (accepted.length) {
          const maxSeq = Math.max(...accepted.map(a => Number(a.seq) || 0));
          metrics.server_latest_seq = Math.max(metrics.server_latest_seq, maxSeq);
          recordTimelineBucket(metrics, Date.now() - startWall, 'accepted_ops', accepted.length);
        }
        if (rejected.length) {
          recordTimelineBucket(metrics, Date.now() - startWall, 'rejected_ops', rejected.length);
        }
      } catch (err) {
        metrics.http_errors_total++;
        actor.errors.push(`push: ${String(err.message || err)}`);
        recordTimelineBucket(metrics, Date.now() - startWall, 'errors', 1);
      }
    })();

    pushInFlight.add(p);
    p.finally(() => pushInFlight.delete(p));
    return true;
  };

  // Warmup before scheduled start.
  while (Date.now() < startWall) {
    await sleep(20);
  }

  let finishedEventsAt = null;
  while (true) {
    const now = Date.now();

    if (cfg.enableStatus && statusAvailable && actors[0] && now >= nextStatusPollAt && !statusPolling) {
      nextStatusPollAt = now + 1000;
      statusPolling = true;
      getSyncStatus(cfg, metrics, actors[0].token)
        .then(status => {
          if (Number.isFinite(status?.latest_seq)) {
            metrics.server_latest_seq = Math.max(metrics.server_latest_seq, status.latest_seq);
          }
        })
        .catch(() => {
          statusAvailable = false;
        })
        .finally(() => {
          statusPolling = false;
        });
    }

    while (nextEventIdx < events.length) {
      const event = events[nextEventIdx];
      const eventWall = startWall + Math.floor((event.sim_time_ms - fromSimMs) / speed);
      if (eventWall > now) break;
      if (!schedulePush(event, eventWall)) break;
      nextEventIdx++;
    }

    if (cfg.enablePull) {
      for (const actor of actors) {
        if (now >= actor.nextPullAt) {
          if (!schedulePull(actor, 'periodic')) break;
        }
      }
    }

    if (nextEventIdx >= events.length && !finishedEventsAt) {
      finishedEventsAt = now;
      for (const actor of actors) actor.nextPullAt = Math.min(actor.nextPullAt, now + 10);
    }

    const cooldownDone = finishedEventsAt && now >= finishedEventsAt + Math.round(cfg.cooldownSec * 1000);
    if (nextEventIdx >= events.length && pushInFlight.size === 0 && pullInFlight.size === 0 && cooldownDone) {
      break;
    }

    await sleep(10);
  }

  const wallElapsedMs = Date.now() - t0;
  return { metrics, actors, fromCursor, untilCursor, slice: { ...slice, fromPos, untilPos }, statusAvailable, wallElapsedMs, endWallPlanned, speed };
}

async function runReplayDbDirect(pack, cfg) {
  const { metrics, actors, actorById, fromCursor, untilCursor, slice, events } = await prepareReplayContext(pack, cfg);
  const db = openServerDb({ dbPath: cfg.dbPath });
  const applyBatchTxn = db.transaction((event) => {
    const actor = actorById.get(event.actor_id);
    if (!actor) return { acceptedCount: 0, rejectedCount: 0 };

    metrics.push_requests_total++;
    actor.stats.pushes++;
    metrics.timeline_events_replayed += 1;
    metrics.action_events_replayed[event.action_type] = (metrics.action_events_replayed[event.action_type] || 0) + 1;

    const accepted = [];
    const rejected = [];

    for (const rawOp of (event.ops || [])) {
      const op = cfg.timestampMode === 'wall-clock'
        ? retimeOpForReplay(rawOp, new Date().toISOString())
        : {
            ...rawOp,
            data: typeof rawOp.data === 'string' ? rawOp.data : JSON.stringify(rawOp.data),
          };
      metrics.ops_sent_total += 1;
      metrics.timeline_ops_replayed += 1;

      const perm = validatePermission(op, actor.token, db);
      if (!perm.ok) {
        rejected.push({ op_id: op.id, reason: perm.reason });
        continue;
      }

      const result = applyOp(op, db);
      accepted.push({ op_id: op.id, seq: result.seq, duplicate: result.duplicate });
    }

    metrics.ops_accepted_total += accepted.length;
    metrics.ops_rejected_total += rejected.length;
    actor.stats.accepted += accepted.length;
    actor.stats.rejected += rejected.length;
    metrics.accepted_by_action[event.action_type] = (metrics.accepted_by_action[event.action_type] || 0) + accepted.length;
    for (const r of rejected) {
      const key = r.reason || 'unknown';
      metrics.rejected_by_reason[key] = (metrics.rejected_by_reason[key] || 0) + 1;
    }
    if (accepted.length) {
      const maxSeq = Math.max(...accepted.map(a => Number(a.seq) || 0));
      metrics.server_latest_seq = Math.max(metrics.server_latest_seq, maxSeq);
    }

    return { acceptedCount: accepted.length, rejectedCount: rejected.length };
  });

  let fromSimMs = 0;
  let untilSimMs = 0;
  let segmentSpanMs = 1;
  let targetWallSpanMs = 1;
  let speed = 1;
  let startWall = Date.now() + Math.round(cfg.warmupSec * 1000);
  let endWallPlanned = startWall;

  if (events.length > 0) {
    fromSimMs = Number.isFinite(fromCursor.sim_time_ms)
      ? fromCursor.sim_time_ms
      : (Number.isFinite(slice.fromCursorEvent?.sim_time_ms) ? slice.fromCursorEvent.sim_time_ms : events[0].sim_time_ms);
    untilSimMs = Number.isFinite(untilCursor.sim_time_ms)
      ? untilCursor.sim_time_ms
      : (Number.isFinite(slice.untilCursorEvent?.sim_time_ms) ? slice.untilCursorEvent.sim_time_ms : events[events.length - 1].sim_time_ms);
    segmentSpanMs = Math.max(1, untilSimMs - fromSimMs);
    if (cfg.timeModel === 'replay') {
      targetWallSpanMs = Math.max(1, Math.round(cfg.replayDurationSec * 1000));
    } else if (cfg.durationSec != null) {
      targetWallSpanMs = Math.max(1, Math.round(cfg.durationSec * 1000));
    } else {
      targetWallSpanMs = segmentSpanMs;
    }
    speed = segmentSpanMs / targetWallSpanMs;
    endWallPlanned = startWall + targetWallSpanMs;
  }

  const t0 = Date.now();
  while (Date.now() < startWall) {
    await sleep(10);
  }

  for (const actor of actors) {
    actor.nextPullAt = Number.POSITIVE_INFINITY;
  }

  for (const event of events) {
    if (events.length > 0) {
      const eventWall = startWall + Math.floor((event.sim_time_ms - fromSimMs) / speed);
      while (Date.now() < eventWall) {
        await sleep(1);
      }
      recordTimelineBucket(metrics, Date.now() - startWall, 'push_events', 1);
    }

    const tBatch = Date.now();
    try {
      const batchResult = applyBatchTxn(event) || { acceptedCount: 0, rejectedCount: 0 };
      metrics.latencies.push.push(Date.now() - tBatch);
      const actor = actorById.get(event.actor_id);
      if (actor && Number.isFinite(metrics.server_latest_seq)) {
        actor.latestSeq = metrics.server_latest_seq;
      }
      if (batchResult.acceptedCount > 0) recordTimelineBucket(metrics, Date.now() - startWall, 'accepted_ops', batchResult.acceptedCount);
      if (batchResult.rejectedCount > 0) recordTimelineBucket(metrics, Date.now() - startWall, 'rejected_ops', batchResult.rejectedCount);
    } catch (err) {
      metrics.http_errors_total++;
      const actor = actorById.get(event.actor_id);
      if (actor) actor.errors.push(`db-direct: ${String(err.message || err)}`);
      recordTimelineBucket(metrics, Date.now() - startWall, 'errors', 1);
    }
  }

  const cooldownUntil = Date.now() + Math.round(cfg.cooldownSec * 1000);
  while (Date.now() < cooldownUntil) {
    await sleep(5);
  }

  // Approximate lag samples as zero in db-direct because no pull loop exists.
  for (const actor of actors) metrics.actor_lag_samples.push(0);

  db.close();
  const wallElapsedMs = Date.now() - t0;
  return {
    metrics,
    actors,
    fromCursor,
    untilCursor,
    slice,
    statusAvailable: false,
    wallElapsedMs,
    endWallPlanned,
    speed,
  };
}

async function runReplay(pack, cfg) {
  if (cfg.mode === 'db-direct') return runReplayDbDirect(pack, cfg);
  if (cfg.mode === 'api-scripted' || cfg.mode === 'api-push-only') return runReplayApi(pack, cfg);
  throw new Error(`Unsupported replay mode: ${cfg.mode}`);
}

async function maybeVerifyFinalState(cfg, pack, replayResult) {
  if (!cfg.verifyFinalState) return null;
  if (cfg.actorsRequested !== pack.manifest.people.length) {
    return { skipped: true, reason: 'actors subset used' };
  }
  const tempDbPath = path.join(pack.dir, '.tmp-verify.db');
  try {
    if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
  } catch {}

  const materialized = await materializeScenario({
    scenario: pack,
    until: 'end',
    cleanupFirst: true,
    dryRun: false,
    dbPath: tempDbPath,
  });

  const liveDb = openServerDb({ dbPath: cfg.dbPath });
  const liveHash = hashStateCanonical(liveDb);
  liveDb.close();

  return {
    expected_hash: materialized.state_hash,
    live_hash: liveHash,
    equal: materialized.state_hash === liveHash,
    temp_db_path: tempDbPath,
  };
}

function summarizeActors(actors) {
  const errors = actors.flatMap(a => a.errors.map(e => ({ actor: a.personId, error: e })));
  return {
    total: actors.length,
    with_errors: actors.filter(a => a.errors.length > 0).length,
    sample_errors: errors.slice(0, 20),
  };
}

async function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    process.exit(0);
  }
  if (!parseBool(args.force, false)) {
    console.error('Refusing to run replay without --force (it mutates the DB and hits the API).');
    process.exit(1);
  }

  const pack = loadScenarioPack(args.scenario);
  const cfg = parseConfig(args, pack);

  const replayResult = await runReplay(pack, cfg);
  const verify = await maybeVerifyFinalState(cfg, pack, replayResult);

  const metrics = replayResult.metrics;
  const report = {
    mode: cfg.mode,
    time_model: cfg.timeModel,
    timestamp_mode: cfg.timestampMode,
    host: cfg.host,
    scenario_dir: pack.dir,
    scenario_run_id: pack.manifest.run_id,
    db_path: cfg.dbPath,
    from_cursor: replayResult.fromCursor,
    until_cursor: replayResult.untilCursor,
    actor_count: cfg.actorsRequested,
    prepare_db: cfg.prepareDb,
    prepare_until_from: cfg.prepareUntilFrom,
    status_available: replayResult.statusAvailable,
    speed_factor: replayResult.speed,
    wall_elapsed_ms: replayResult.wallElapsedMs,
    wall_target_end: new Date(replayResult.endWallPlanned).toISOString(),
    timeline_slice: {
      scanned_events: replayResult.slice.scanned,
      selected_events: metrics.timeline_events_total_slice,
      selected_ops: metrics.timeline_ops_total_slice,
      from_position: replayResult.slice.fromPos,
      until_position: replayResult.slice.untilPos,
    },
    metrics: {
      push_requests_total: metrics.push_requests_total,
      pull_requests_total: metrics.pull_requests_total,
      status_requests_total: metrics.status_requests_total,
      bootstrap_requests_total: metrics.bootstrap_requests_total,
      http_errors_total: metrics.http_errors_total,
      ops_sent_total: metrics.ops_sent_total,
      ops_accepted_total: metrics.ops_accepted_total,
      ops_rejected_total: metrics.ops_rejected_total,
      accepted_by_action: metrics.accepted_by_action,
      rejected_by_reason: metrics.rejected_by_reason,
      action_events_replayed: metrics.action_events_replayed,
      server_latest_seq: metrics.server_latest_seq,
      throughput_ops_per_sec: replayResult.wallElapsedMs > 0 ? Number((metrics.ops_accepted_total / (replayResult.wallElapsedMs / 1000)).toFixed(2)) : 0,
      throughput_pushes_per_sec: replayResult.wallElapsedMs > 0 ? Number((metrics.push_requests_total / (replayResult.wallElapsedMs / 1000)).toFixed(2)) : 0,
      throughput_pulls_per_sec: replayResult.wallElapsedMs > 0 ? Number((metrics.pull_requests_total / (replayResult.wallElapsedMs / 1000)).toFixed(2)) : 0,
      latency_ms: {
        push: quantiles(metrics.latencies.push),
        pull: quantiles(metrics.latencies.pull),
        status: quantiles(metrics.latencies.status),
        bootstrap: quantiles(metrics.latencies.bootstrap),
      },
      actor_lag_seq: quantiles(metrics.actor_lag_samples),
    },
    actors: summarizeActors(replayResult.actors),
    verify_final_state: verify,
    finished_at: nowIso(),
  };

  if (cfg.reportJson) writeJson(cfg.reportJson, report);
  if (cfg.timelineJson) {
    const rows = Object.entries(metrics.timeline_buckets)
      .map(([sec, v]) => ({ sec: Number(sec), ...v }))
      .sort((a, b) => a.sec - b.sec);
    writeJson(cfg.timelineJson, rows);
  }

  console.log(`Replay finished: scenario=${report.scenario_run_id}`);
  console.log(`Events replayed: ${report.timeline_slice.selected_events}, ops sent=${report.metrics.ops_sent_total}, accepted=${report.metrics.ops_accepted_total}, rejected=${report.metrics.ops_rejected_total}`);
  console.log(`HTTP: push=${report.metrics.push_requests_total}, pull=${report.metrics.pull_requests_total}, errors=${report.metrics.http_errors_total}`);
  console.log(`Latency push p95=${report.metrics.latency_ms.push.p95}ms | pull p95=${report.metrics.latency_ms.pull.p95}ms`);
  console.log(`Throughput accepted ops/s=${report.metrics.throughput_ops_per_sec}`);
  if (verify && !verify.skipped) {
    console.log(`Verify final state: ${verify.equal ? 'OK' : 'MISMATCH'} (${verify.live_hash} vs ${verify.expected_hash})`);
  } else if (verify?.skipped) {
    console.log(`Verify final state skipped: ${verify.reason}`);
  }
}

main().catch((err) => {
  console.error(err.stack || err.message || err);
  process.exit(1);
});
