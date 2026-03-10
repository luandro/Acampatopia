#!/usr/bin/env node
import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { PostType, POST_TYPES } from '../shared/types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

function serverDbPath() {
  return path.join(REPO_ROOT, 'server', 'lablab.db');
}

// ── CLI parsing ──────────────────────────────────────────────────

function parseArgs(argv = process.argv.slice(2)) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (!tok.startsWith('--')) { args._.push(tok); continue; }
    const key = tok.slice(2);
    if (key.includes('=')) {
      const idx = key.indexOf('=');
      args[key.slice(0, idx)] = key.slice(idx + 1);
    } else {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) { args[key] = next; i++; }
      else { args[key] = true; }
    }
  }
  return args;
}

// ── Post type labels & ANSI colors ──────────────────────────────

const POST_TYPE_LABELS = {
  note: 'nota',
  moment: 'momento',
  idea: 'ideia',
  question: 'dúvida',
  tip: 'dica',
  announce: 'aviso',
};

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  italic: '\x1b[3m',
  note: '\x1b[37m',       // white
  moment: '\x1b[33m',     // yellow
  idea: '\x1b[93m',       // bright yellow
  question: '\x1b[34m',   // blue
  tip: '\x1b[32m',        // green
  announce: '\x1b[31m',   // red
};

// ── Weekday helpers ─────────────────────────────────────────────

const WEEKDAYS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function formatDayShort(dayKey) {
  const map = { dom: 'Dom', seg: 'Seg', ter: 'Ter', qua: 'Qua', qui: 'Qui', sex: 'Sex', sab: 'Sáb' };
  return map[dayKey] || dayKey;
}

// ── Period resolution ───────────────────────────────────────────

function resolvePeriod(args) {
  const now = new Date();

  if (args.ontem) {
    const ontem6h = new Date(now);
    ontem6h.setDate(ontem6h.getDate() - 1);
    ontem6h.setHours(6, 0, 0, 0);
    const hoje6h = new Date(now);
    hoje6h.setHours(6, 0, 0, 0);
    const end = now < hoje6h ? now : hoje6h;
    return { from: ontem6h.toISOString(), to: end.toISOString() };
  }

  if (args.hoje) {
    const hoje6h = new Date(now);
    hoje6h.setHours(6, 0, 0, 0);
    return { from: hoje6h.toISOString(), to: now.toISOString() };
  }

  if (args.from || args.to) {
    const from = args.from
      ? new Date(args.from + 'T06:00:00').toISOString()
      : new Date('2000-01-01').toISOString();
    const to = args.to
      ? new Date(args.to + 'T06:00:00').toISOString()
      : now.toISOString();
    return { from, to };
  }

  return null; // no period filter
}

function formatPeriodLabel(period) {
  if (!period) return 'Todos os registros';
  const fmtDate = (iso) => {
    const d = new Date(iso);
    return `${d.getDate()}/${d.getMonth() + 1} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  return `${fmtDate(period.from)} → ${fmtDate(period.to)}`;
}

// ── Text resolvers (text → ID) ─────────────────────────────────

function resolveActivity(db, input) {
  if (!input) return null;
  // Try UUID match
  const direct = db.prepare("SELECT id, content FROM items WHERE type = 'activity' AND deleted_at IS NULL AND id = ?").get(input);
  if (direct) return direct;
  // LIKE search on title
  const matches = db.prepare(`
    SELECT id, content FROM items
    WHERE type = 'activity' AND deleted_at IS NULL
      AND json_extract(content, '$.title') LIKE ?
  `).all(`%${input}%`);
  if (matches.length === 1) return matches[0];
  if (matches.length === 0) { console.error(`Nenhuma atividade encontrada para "${input}"`); process.exit(1); }
  console.error(`Múltiplas atividades para "${input}":`);
  for (const m of matches) {
    const c = safeParse(m.content);
    console.error(`  ${m.id}  ${c.title || '(sem título)'}`);
  }
  process.exit(1);
}

function resolveSpace(db, input) {
  if (!input) return null;
  const direct = db.prepare("SELECT id, content FROM items WHERE type = 'space' AND deleted_at IS NULL AND id = ?").get(input);
  if (direct) return direct;
  const matches = db.prepare(`
    SELECT id, content FROM items
    WHERE type = 'space' AND deleted_at IS NULL
      AND json_extract(content, '$.name') LIKE ?
  `).all(`%${input}%`);
  if (matches.length === 1) return matches[0];
  if (matches.length === 0) { console.error(`Nenhum espaço encontrado para "${input}"`); process.exit(1); }
  console.error(`Múltiplos espaços para "${input}":`);
  for (const m of matches) {
    const c = safeParse(m.content);
    console.error(`  ${m.id}  ${c.name || '(sem nome)'}`);
  }
  process.exit(1);
}

// ── Safe JSON parse ─────────────────────────────────────────────

function safeParse(content) {
  if (typeof content === 'object' && content !== null) return content;
  try { return JSON.parse(content); }
  catch { return {}; }
}

// ── Listing commands ────────────────────────────────────────────

function listActivities(db) {
  const rows = db.prepare(`
    SELECT i.id, i.content,
           json_extract(s.content, '$.name') AS space_name
    FROM items i
    LEFT JOIN edges e ON e.source_id = i.id AND e.relation = 'located_at'
    LEFT JOIN items s ON s.id = e.target_id AND s.type = 'space' AND s.deleted_at IS NULL
    WHERE i.type = 'activity' AND i.deleted_at IS NULL
    ORDER BY json_extract(i.content, '$.day'), json_extract(i.content, '$.time_start')
  `).all();

  const table = rows.map(r => {
    const c = safeParse(r.content);
    return {
      id: r.id.slice(0, 8) + '…',
      título: c.title || '',
      dia: formatDayShort(c.day),
      horário: c.time_start ? `${c.time_start}–${c.time_end || '?'}` : '',
      espaço: r.space_name || '',
    };
  });
  console.table(table);
}

function listSpaces(db) {
  const rows = db.prepare(`
    SELECT id, content FROM items
    WHERE type = 'space' AND deleted_at IS NULL
    ORDER BY json_extract(content, '$.name')
  `).all();
  const table = rows.map(r => {
    const c = safeParse(r.content);
    return { id: r.id.slice(0, 8) + '…', nome: c.name || '' };
  });
  console.table(table);
}

// ── Query: activities report ────────────────────────────────────

function queryActivitiesReport(db, { activityId, period, typeFilter, includeReplies }) {
  // 1. Fetch activities
  let activities;
  if (activityId) {
    activities = db.prepare(`
      SELECT id, content FROM items
      WHERE type = 'activity' AND deleted_at IS NULL AND id = ?
    `).all(activityId);
  } else {
    activities = db.prepare(`
      SELECT id, content FROM items
      WHERE type = 'activity' AND deleted_at IS NULL
    `).all();
  }

  const activityIds = activities.map(a => a.id);
  if (activityIds.length === 0) return [];

  // 2. Batch query: posts referencing any of these activities
  const placeholders = activityIds.map(() => '?').join(',');
  let sql = `
    SELECT i.id, i.content, i.creator_id, i.created_at, e.target_id AS activity_id
    FROM items i
    JOIN edges e ON e.source_id = i.id AND e.relation = 'references' AND e.target_id IN (${placeholders})
    WHERE i.type = 'post'
      AND i.deleted_at IS NULL
      AND COALESCE(json_extract(i.content, '$.is_private'), 0) != 1
  `;
  const params = [...activityIds];

  if (period) {
    sql += ' AND i.created_at >= ? AND i.created_at <= ?';
    params.push(period.from, period.to);
  }
  if (typeFilter) {
    const types = typeFilter.split(',').map(t => t.trim());
    sql += ` AND json_extract(i.content, '$.post_type') IN (${types.map(() => '?').join(',')})`;
    params.push(...types);
  }
  sql += ' ORDER BY i.created_at ASC';

  const posts = db.prepare(sql).all(...params);

  // Group posts by activity
  const postsByActivity = new Map();
  for (const p of posts) {
    const list = postsByActivity.get(p.activity_id) || [];
    list.push(p);
    postsByActivity.set(p.activity_id, list);
  }

  // Fetch replies if --replies
  let repliesByParent = new Map();
  if (includeReplies) {
    const postIds = posts.map(p => p.id);
    if (postIds.length > 0) {
      const rPlaceholders = postIds.map(() => '?').join(',');
      const replies = db.prepare(`
        SELECT i.id, i.content, i.creator_id, i.created_at,
               e.target_id AS parent_id
        FROM items i
        JOIN edges e ON e.source_id = i.id AND e.relation = 'reply_to' AND e.target_id IN (${rPlaceholders})
        WHERE i.type = 'post' AND i.deleted_at IS NULL
          AND COALESCE(json_extract(i.content, '$.is_private'), 0) != 1
        ORDER BY i.created_at ASC
      `).all(...postIds);
      for (const r of replies) {
        const list = repliesByParent.get(r.parent_id) || [];
        list.push(r);
        repliesByParent.set(r.parent_id, list);
      }
    }
  }

  // Build activity groups sorted by day+time
  const DAY_ORDER = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
  const activityMap = new Map(activities.map(a => [a.id, a]));

  const groups = activityIds.map(aid => {
    const act = activityMap.get(aid);
    const c = safeParse(act.content);
    const actPosts = postsByActivity.get(aid) || [];
    return {
      activityId: aid,
      title: c.title || '(sem título)',
      day: c.day,
      timeStart: c.time_start,
      timeEnd: c.time_end,
      posts: actPosts,
      replies: repliesByParent,
    };
  });

  // Sort by day (chronological) then time_start
  groups.sort((a, b) => {
    const da = DAY_ORDER.indexOf(a.day);
    const db2 = DAY_ORDER.indexOf(b.day);
    if (da !== db2) return da - db2;
    return (a.timeStart || '').localeCompare(b.timeStart || '');
  });

  return groups;
}

// ── Query: spaces report ────────────────────────────────────────

function querySpacesReport(db, { spaceId, period }) {
  // 1. Fetch spaces
  let spaces;
  if (spaceId) {
    spaces = db.prepare(`
      SELECT id, content FROM items WHERE type = 'space' AND deleted_at IS NULL AND id = ?
    `).all(spaceId);
  } else {
    spaces = db.prepare(`
      SELECT id, content FROM items WHERE type = 'space' AND deleted_at IS NULL
    `).all();
  }

  if (spaces.length === 0) return [];

  const groups = [];

  for (const space of spaces) {
    const sc = safeParse(space.content);
    let sql = `
      SELECT DISTINCT i.id, i.content, i.creator_id, i.created_at
      FROM items i
      JOIN edges ref ON ref.source_id = i.id AND ref.relation = 'references'
      LEFT JOIN edges loc ON loc.source_id = ref.target_id AND loc.relation = 'located_at'
      WHERE i.type = 'post'
        AND i.deleted_at IS NULL
        AND json_extract(i.content, '$.post_type') = 'announce'
        AND COALESCE(json_extract(i.content, '$.is_private'), 0) != 1
        AND (ref.target_id = ? OR loc.target_id = ?)
    `;
    const params = [space.id, space.id];

    if (period) {
      sql += ' AND i.created_at >= ? AND i.created_at <= ?';
      params.push(period.from, period.to);
    }
    sql += ' ORDER BY i.created_at ASC';

    const posts = db.prepare(sql).all(...params);

    groups.push({
      spaceId: space.id,
      name: sc.name || '(sem nome)',
      posts,
    });
  }

  return groups;
}

// ── Hydration (batch) ───────────────────────────────────────────

function hydratePostsBatch(db, allPosts, activityIds) {
  if (allPosts.length === 0) return { authors: new Map(), tagsByPost: new Map(), replyCountByPost: new Map(), spaceByActivity: new Map() };

  const postIds = allPosts.map(p => p.id);
  const creatorIds = [...new Set(allPosts.map(p => p.creator_id).filter(Boolean))];

  // 1. Authors
  const authors = new Map();
  if (creatorIds.length > 0) {
    const ph = creatorIds.map(() => '?').join(',');
    const rows = db.prepare(`SELECT id, content FROM items WHERE type = 'person' AND id IN (${ph})`).all(...creatorIds);
    for (const r of rows) {
      const c = safeParse(r.content);
      authors.set(r.id, { name: c.name || '?', emoji: c.avatar_emoji || undefined });
    }
  }

  // 2. Tags referenced by posts
  const tagsByPost = new Map();
  if (postIds.length > 0) {
    const ph = postIds.map(() => '?').join(',');
    const rows = db.prepare(`
      SELECT e.source_id AS post_id, json_extract(t.content, '$.name') AS tag_name
      FROM edges e
      JOIN items t ON t.id = e.target_id AND t.type = 'tag'
      WHERE e.relation = 'references' AND e.source_id IN (${ph})
    `).all(...postIds);
    for (const r of rows) {
      const list = tagsByPost.get(r.post_id) || [];
      list.push(r.tag_name);
      tagsByPost.set(r.post_id, list);
    }
  }

  // 3. Reply counts
  const replyCountByPost = new Map();
  if (postIds.length > 0) {
    const ph = postIds.map(() => '?').join(',');
    const rows = db.prepare(`
      SELECT target_id, COUNT(*) AS cnt
      FROM edges WHERE relation = 'reply_to' AND target_id IN (${ph})
      GROUP BY target_id
    `).all(...postIds);
    for (const r of rows) {
      replyCountByPost.set(r.target_id, r.cnt);
    }
  }

  // 4. Space by activity
  const spaceByActivity = new Map();
  if (activityIds && activityIds.length > 0) {
    const ph = activityIds.map(() => '?').join(',');
    const rows = db.prepare(`
      SELECT e.source_id AS activity_id, json_extract(s.content, '$.name') AS space_name
      FROM edges e
      JOIN items s ON s.id = e.target_id AND s.type = 'space'
      WHERE e.relation = 'located_at' AND e.source_id IN (${ph})
    `).all(...activityIds);
    for (const r of rows) {
      spaceByActivity.set(r.activity_id, r.space_name);
    }
  }

  return { authors, tagsByPost, replyCountByPost, spaceByActivity };
}

function hydratePost(post, hydration) {
  const c = safeParse(post.content);
  const author = hydration.authors.get(post.creator_id) || { name: '?', emoji: undefined };
  const created = new Date(post.created_at);
  const time = `${String(created.getHours()).padStart(2, '0')}:${String(created.getMinutes()).padStart(2, '0')}`;

  return {
    id: post.id,
    text: c.text || '',
    postType: c.post_type || 'note',
    authorName: author.name,
    authorEmoji: author.emoji,
    tags: hydration.tagsByPost.get(post.id) || [],
    replyCount: hydration.replyCountByPost.get(post.id) || 0,
    time,
    created_at: post.created_at,
  };
}

// ── Format: data (terminal) ─────────────────────────────────────

function formatDataActivities(groups, hydration, period) {
  const W = 55;
  const line = '═'.repeat(W);
  const thin = '─'.repeat(W);
  let totalPosts = 0;
  let groupsWithPosts = 0;
  const out = [];

  for (const g of groups) {
    const spaceName = hydration.spaceByActivity.get(g.activityId) || '';
    const timeStr = g.timeStart ? `${g.timeStart}–${g.timeEnd || '?'}` : '';
    const subtitle = [formatDayShort(g.day), timeStr, spaceName].filter(Boolean).join(' · ');

    out.push('');
    out.push(line);
    out.push(` ${ANSI.bold}${g.title}${ANSI.reset}`);
    out.push(` ${ANSI.dim}${subtitle}${ANSI.reset}`);
    out.push(line);

    if (g.posts.length === 0) {
      out.push(` ${ANSI.dim}(sem registros)${ANSI.reset}`);
    } else {
      groupsWithPosts++;
      for (let i = 0; i < g.posts.length; i++) {
        const hp = hydratePost(g.posts[i], hydration);
        totalPosts++;

        const typeColor = ANSI[hp.postType] || ANSI.note;
        const typeLabel = POST_TYPE_LABELS[hp.postType] || hp.postType;
        out.push('');
        out.push(` ${typeColor}[${typeLabel}]${ANSI.reset} ${hp.authorName} · ${hp.time}`);

        // Text (indent)
        const lines = hp.text.split('\n');
        for (const l of lines) {
          out.push(` ${l}`);
        }

        // Tags
        if (hp.tags.length > 0) {
          out.push(` ${ANSI.dim}${ANSI.italic}${hp.tags.map(t => '#' + t).join(' ')}${ANSI.reset}`);
        }

        // Reply count
        if (hp.replyCount > 0) {
          out.push(` ${ANSI.dim}${hp.replyCount} resposta${hp.replyCount > 1 ? 's' : ''}${ANSI.reset}`);
        }

        // Replies inline
        if (g.replies && g.replies.has(hp.id)) {
          for (const reply of g.replies.get(hp.id)) {
            const hr = hydratePost(reply, hydration);
            out.push(`   ${ANSI.dim}↳ ${hr.authorName} · ${hr.time}: ${hr.text}${ANSI.reset}`);
          }
        }

        if (i < g.posts.length - 1) {
          out.push('');
          out.push(` ${thin}`);
        }
      }
    }
  }

  out.push('');
  out.push(thin);
  out.push(`Resumo: ${totalPosts} registro${totalPosts !== 1 ? 's' : ''} em ${groupsWithPosts} atividade${groupsWithPosts !== 1 ? 's' : ''}`);
  if (period) out.push(`Período: ${formatPeriodLabel(period)}`);
  out.push('');

  return out.join('\n');
}

function formatDataSpaces(groups, hydration, period) {
  const W = 55;
  const line = '═'.repeat(W);
  const thin = '─'.repeat(W);
  let totalPosts = 0;
  const out = [];

  for (const g of groups) {
    out.push('');
    out.push(line);
    out.push(` ${ANSI.bold}${g.name}${ANSI.reset}`);
    out.push(line);

    if (g.posts.length === 0) {
      out.push(` ${ANSI.dim}(sem avisos)${ANSI.reset}`);
    } else {
      for (let i = 0; i < g.posts.length; i++) {
        const hp = hydratePost(g.posts[i], hydration);
        totalPosts++;
        out.push('');
        out.push(` ${ANSI.announce}[aviso]${ANSI.reset} ${hp.authorName} · ${hp.time}`);
        const lines = hp.text.split('\n');
        for (const l of lines) out.push(` ${l}`);
        if (hp.tags.length > 0) {
          out.push(` ${ANSI.dim}${ANSI.italic}${hp.tags.map(t => '#' + t).join(' ')}${ANSI.reset}`);
        }
        if (i < g.posts.length - 1) {
          out.push('');
          out.push(` ${thin}`);
        }
      }
    }
  }

  out.push('');
  out.push(thin);
  out.push(`Resumo: ${totalPosts} aviso${totalPosts !== 1 ? 's' : ''} em ${groups.filter(g => g.posts.length > 0).length} espaço${groups.filter(g => g.posts.length > 0).length !== 1 ? 's' : ''}`);
  if (period) out.push(`Período: ${formatPeriodLabel(period)}`);
  out.push('');

  return out.join('\n');
}

// ── Format: print (HTML) ────────────────────────────────────────

function generateHTML(groups, hydration, { report, period }) {
  const isSpaces = report === 'spaces';
  const periodLabel = formatPeriodLabel(period);
  const reportTitle = isSpaces ? 'Avisos por Espaço' : 'Registros por Atividade';

  // Collect all cards
  const cards = [];

  for (const g of groups) {
    const groupLabel = isSpaces ? g.name : g.title;
    const subtitle = isSpaces ? '' : (() => {
      const spaceName = hydration.spaceByActivity.get(g.activityId) || '';
      const timeStr = g.timeStart ? `${g.timeStart}–${g.timeEnd || '?'}` : '';
      return [formatDayShort(g.day), timeStr, spaceName].filter(Boolean).join(' · ');
    })();

    if (g.posts.length === 0) continue; // omit empty groups in print

    for (const post of g.posts) {
      const hp = hydratePost(post, hydration);
      const typeLabel = (POST_TYPE_LABELS[hp.postType] || hp.postType).toUpperCase();
      const truncatedText = hp.text.length > 300 ? hp.text.slice(0, 297) + '…' : hp.text;

      cards.push({
        groupLabel,
        subtitle,
        typeLabel,
        text: truncatedText,
        authorName: hp.authorName,
        authorEmoji: hp.authorEmoji,
        time: hp.time,
        tags: hp.tags,
        replyCount: hp.replyCount,
      });
    }
  }

  const totalPosts = cards.length;
  const groupCount = isSpaces
    ? groups.filter(g => g.posts.length > 0).length
    : groups.filter(g => g.posts.length > 0).length;

  const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const cardsHtml = cards.map(card => `
    <div class="card">
      <div class="card-header">
        <span class="card-group">${escHtml(card.groupLabel)}</span>
        ${card.subtitle ? `<span class="card-subtitle">${escHtml(card.subtitle)}</span>` : ''}
      </div>
      <div class="card-type">${escHtml(card.typeLabel)}</div>
      <div class="card-text">${escHtml(card.text).replace(/\n/g, '<br>')}</div>
      <div class="card-footer">
        ${card.authorEmoji ? `<span class="card-emoji">${card.authorEmoji}</span>` : ''}${escHtml(card.authorName)} · ${card.time}${card.tags.length > 0 ? ` · <span class="card-tags">${card.tags.map(t => '#' + escHtml(t)).join(' ')}</span>` : ''}${card.replyCount > 0 ? ` · ${card.replyCount} resposta${card.replyCount > 1 ? 's' : ''}` : ''}
      </div>
    </div>
  `).join('\n');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Acampatopia — ${escHtml(reportTitle)}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 11px;
    line-height: 1.4;
    color: #000;
    background: #fff;
    padding: 12px;
  }
  .page-header {
    text-align: center;
    margin-bottom: 16px;
    padding-bottom: 8px;
    border-bottom: 1px solid #ccc;
  }
  .page-header h1 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 18px;
    font-weight: bold;
    margin-bottom: 4px;
  }
  .page-header .period {
    font-size: 12px;
    color: #666;
  }
  .legend {
    display: flex;
    justify-content: center;
    gap: 16px;
    margin-bottom: 16px;
    font-size: 10px;
    color: #666;
  }
  .legend span { font-variant: small-caps; font-weight: bold; color: #333; }
  .grid {
    column-count: 2;
    column-gap: 12px;
  }
  .card {
    border: 1px dashed #999;
    padding: 8px 10px;
    margin-bottom: 10px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .card-header {
    margin-bottom: 4px;
  }
  .card-group {
    font-family: Georgia, 'Times New Roman', serif;
    font-weight: bold;
    font-size: 11px;
    color: #333;
  }
  .card-subtitle {
    font-size: 10px;
    color: #888;
    margin-left: 4px;
  }
  .card-type {
    font-variant: small-caps;
    font-weight: bold;
    font-size: 10px;
    letter-spacing: 0.5px;
    color: #444;
    margin-bottom: 4px;
  }
  .card-text {
    font-size: 12px;
    line-height: 1.45;
    margin-bottom: 6px;
  }
  .card-footer {
    font-size: 10px;
    color: #666;
  }
  .card-emoji {
    margin-right: 2px;
  }
  .card-tags {
    font-style: italic;
    color: #888;
  }
  .summary {
    text-align: center;
    margin-top: 16px;
    padding-top: 8px;
    border-top: 1px solid #ccc;
    font-size: 11px;
    color: #666;
  }

  @media print {
    body { padding: 0; }
    .page-header { margin-bottom: 10px; }
    .grid { column-gap: 8px; }
    .card { margin-bottom: 8px; }
    .summary { margin-top: 10px; }
  }
</style>
</head>
<body>
  <div class="page-header">
    <h1>Acampatopia — ${escHtml(reportTitle)}</h1>
    <div class="period">${escHtml(periodLabel)}</div>
  </div>
  <div class="legend">
    <div><span>Nota</span> — anotação geral</div>
    <div><span>Ideia</span> — proposta/sugestão</div>
    <div><span>Dúvida</span> — pergunta</div>
    <div><span>Dica</span> — recomendação</div>
    <div><span>Momento</span> — registro visual</div>
    ${isSpaces ? '<div><span>Aviso</span> — comunicado</div>' : ''}
  </div>
  <div class="grid">
    ${cardsHtml}
  </div>
  <div class="summary">
    ${totalPosts} registro${totalPosts !== 1 ? 's' : ''} em ${groupCount} ${isSpaces ? 'espaço' : 'atividade'}${groupCount !== 1 ? 's' : ''}
  </div>
</body>
</html>`;
}

// ── Usage ───────────────────────────────────────────────────────

function usage() {
  console.log(`
Uso: node scripts/export-posts.js [opções]

Relatórios:
  --report activities       Registros agrupados por atividade (default)
  --report spaces           Avisos (announce) agrupados por espaço

Atalhos de período:
  --ontem                   Ontem 6h → hoje 6h (ou agora se antes das 6h)
  --hoje                    Hoje 6h → agora

Filtros (opcionais):
  --activity <id|texto>     Filtrar uma atividade específica
  --space <id|texto>        Filtrar um espaço específico
  --from <YYYY-MM-DD>       Data início
  --to <YYYY-MM-DD>         Data fim
  --type <tipo[,tipo]>      Filtrar tipo(s) de post

Saída:
  --format <data|print>     data=terminal, print=HTML (default: data)
  --out <caminho>           Salvar HTML em arquivo (default: stdout / abre no browser)
  --replies                 Incluir replies nos threads

Utilitários:
  --list-activities         Listar atividades e sair
  --list-spaces             Listar espaços e sair
  --help                    Ajuda

Exemplos:
  npm run db:export -- --ontem --format print
  npm run db:export -- --ontem
  npm run db:export -- --report spaces --ontem --format print
  npm run db:export -- --activity "compostagem"
  npm run db:export -- --from 2026-03-09 --to 2026-03-10 --format print --out semana.html
`.trim());
}

// ── Main ────────────────────────────────────────────────────────

function main() {
  const args = parseArgs();

  if (args.help || args.h) {
    usage();
    process.exit(0);
  }

  const dbPath = args['db-path'] ? path.resolve(String(args['db-path'])) : serverDbPath();
  const db = new Database(dbPath, { readonly: true });

  // Quick-exit listing commands
  if (args['list-activities']) { listActivities(db); db.close(); process.exit(0); }
  if (args['list-spaces']) { listSpaces(db); db.close(); process.exit(0); }

  const report = args.report || 'activities';
  const format = args.format || 'data';
  const period = resolvePeriod(args);
  const includeReplies = !!args.replies;

  if (report === 'activities') {
    const activityMatch = resolveActivity(db, args.activity);
    const activityId = activityMatch ? activityMatch.id : null;

    const groups = queryActivitiesReport(db, {
      activityId,
      period,
      typeFilter: args.type,
      includeReplies,
    });

    // Collect all posts for batch hydration
    const allPosts = [];
    const allReplies = [];
    for (const g of groups) {
      allPosts.push(...g.posts);
      if (g.replies) {
        for (const [, replies] of g.replies) {
          allReplies.push(...replies);
        }
      }
    }
    const hydration = hydratePostsBatch(db, [...allPosts, ...allReplies], groups.map(g => g.activityId));

    if (format === 'print') {
      const html = generateHTML(groups, hydration, { report, period });
      outputHTML(html, args.out);
    } else {
      console.log(formatDataActivities(groups, hydration, period));
    }
  } else if (report === 'spaces') {
    const spaceMatch = resolveSpace(db, args.space);
    const spaceId = spaceMatch ? spaceMatch.id : null;

    const groups = querySpacesReport(db, { spaceId, period });

    const allPosts = [];
    for (const g of groups) allPosts.push(...g.posts);
    const hydration = hydratePostsBatch(db, allPosts, []);

    if (format === 'print') {
      const html = generateHTML(groups, hydration, { report, period });
      outputHTML(html, args.out);
    } else {
      console.log(formatDataSpaces(groups, hydration, period));
    }
  } else {
    console.error(`Relatório desconhecido: ${report}. Use "activities" ou "spaces".`);
    process.exit(1);
  }

  db.close();
}

function outputHTML(html, outPath) {
  if (outPath) {
    fs.writeFileSync(outPath, html, 'utf8');
    console.error(`HTML salvo em: ${outPath}`);
  } else {
    const tmpPath = `/tmp/lablab-export-${Date.now()}.html`;
    fs.writeFileSync(tmpPath, html, 'utf8');
    console.error(`HTML salvo em: ${tmpPath}`);
    try {
      execSync(`open "${tmpPath}"`, { stdio: 'ignore' });
    } catch {
      console.error('Não foi possível abrir o browser automaticamente.');
    }
  }
}

main();
