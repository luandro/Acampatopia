import { applyOp } from '../sync/apply.js';
import { validatePermission } from '../sync/permissions.js';
import { buildRestrictedVisibility } from '../sync/visibility.js';

export default async function syncRoutes(app) {
  const db = app.db;

  // ── Status (cursor leve para simuladores/diagnostico) ──────────────────────
  app.get('/api/sync/status', async (request, reply) => {
    const token = request.headers['x-token'];
    if (!token) return reply.status(401).send({ error: 'Token necessario.' });

    const person = db.prepare('SELECT id FROM items WHERE id = ? AND type = ?').get(token, 'person');
    if (!person) return reply.status(401).send({ error: 'Pessoa nao encontrada.' });

    const row = db.prepare('SELECT COALESCE(MAX(seq), 0) AS latest_seq FROM ops').get();
    const firstOpRow = db.prepare('SELECT id FROM ops ORDER BY seq ASC LIMIT 1').get();
    return {
      latest_seq: row.latest_seq,
      first_op_id: firstOpRow?.id ?? null,
      server_time: new Date().toISOString(),
    };
  });

  // ── Push ──────────────────────────────────────────────────
  app.post('/api/sync/push', async (request, reply) => {
    const token = request.headers['x-token'];
    if (!token) return reply.status(401).send({ error: 'Token necessário.' });

    const person = db.prepare('SELECT id FROM items WHERE id = ? AND type = ?').get(token, 'person');
    if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });

    const { ops } = request.body || {};
    if (!Array.isArray(ops) || ops.length === 0) {
      return { accepted: [], rejected: [] };
    }

    const accepted = [];
    const rejected = [];

    const pushTxn = db.transaction((opsToProcess) => {
      for (const op of opsToProcess) {
        // Validar permissão
        const perm = validatePermission(op, token, db);
        if (!perm.ok) {
          rejected.push({ op_id: op.id, reason: perm.reason });
          continue;
        }

        // Aplicar (detecta duplicatas internamente)
        const result = applyOp(op, db);
        accepted.push({ op_id: op.id, seq: result.seq });
      }
    });

    pushTxn(ops);

    return { accepted, rejected };
  });

  // ── Pull ──────────────────────────────────────────────────
  app.get('/api/sync/pull', async (request, reply) => {
    const token = request.headers['x-token'];
    if (!token) return reply.status(401).send({ error: 'Token necessário.' });

    const person = db.prepare('SELECT id FROM items WHERE id = ? AND type = ?').get(token, 'person');
    if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });

    const since = parseInt(request.query.since || '0', 10);

    // Query base — capturar latest_seq ANTES de filtrar
    const allOps = db.prepare('SELECT * FROM ops WHERE seq > ? ORDER BY seq ASC').all(since);
    const latestSeqRow = db.prepare('SELECT COALESCE(MAX(seq), 0) AS latest_seq FROM ops').get();
    const firstOpRow = db.prepare('SELECT id FROM ops ORDER BY seq ASC LIMIT 1').get();
    const { hiddenItemIds } = buildRestrictedVisibility(db, token);

    // latest_seq precisa refletir o cursor global do servidor (e nao o since do client),
    // para detectar rewind de seq quando o DB foi resetado/reseedado.
    const latestSeq = latestSeqRow.latest_seq || 0;

    // Build set of private post IDs by others (for edge filtering)
    const privatePostIds = new Set();
    for (const op of allOps) {
      if (op.table_name === 'items') {
        try {
          const d = typeof op.data === 'string' ? JSON.parse(op.data) : op.data;
          if (d.type === 'post' && op.author_id !== token) {
            // Create: type vem no data
            const c = typeof d.content === 'string' ? JSON.parse(d.content) : d.content;
            if (c?.is_private) privatePostIds.add(op.item_id);
          } else if (!d.type && (op.type === 'update' || op.type === 'delete')) {
            // Update/delete: payload parcial, consultar DB
            const dbItem = db.prepare('SELECT type, creator_id, content FROM items WHERE id = ?').get(op.item_id);
            if (dbItem && dbItem.type === 'post' && dbItem.creator_id !== token) {
              const c = typeof dbItem.content === 'string' ? JSON.parse(dbItem.content) : dbItem.content;
              if (c?.is_private) privatePostIds.add(op.item_id);
            }
          }
        } catch {
          continue; // Data inválido — excluir op (fail-closed)
        }
      }
    }

    // Filtrar por privacidade
    const filtered = [];
    for (const op of allOps) {
      // Filter edges that reference private posts by others
      if (op.table_name === 'edges') {
        try {
          const ed = typeof op.data === 'string' ? JSON.parse(op.data) : op.data;
          if (hiddenItemIds.has(ed.source_id) || hiddenItemIds.has(ed.target_id)) {
            continue;
          }
          if (privatePostIds.has(ed.source_id) || privatePostIds.has(ed.target_id)) {
            continue;
          }
          // Also check DB for pre-existing private posts not in this batch
          if (ed.source_id || ed.target_id) {
            const checkId = (id) => {
              if (!id) return false;
              const item = db.prepare('SELECT type, creator_id, content FROM items WHERE id = ?').get(id);
              if (!item || item.type !== 'post' || item.creator_id === token) return false;
              const cnt = typeof item.content === 'string' ? JSON.parse(item.content) : item.content;
              return !!cnt?.is_private;
            };
            if (checkId(ed.source_id) || checkId(ed.target_id)) {
              continue;
            }
          }
        } catch {
          continue; // Edge data inválido — excluir (fail-closed)
        }
        filtered.push(op);
        continue;
      }

      if (op.table_name !== 'items') {
        filtered.push(op);
        continue;
      }

      if (hiddenItemIds.has(op.item_id)) {
        continue;
      }

      let data;
      try {
        data = typeof op.data === 'string' ? JSON.parse(op.data) : op.data;
      } catch {
        continue; // Data inválido — excluir op (fail-closed)
      }

      // Para creates, type vem no data. Para updates/deletes, consultar DB.
      let itemType = data.type;
      let isPrivatePost = false;

      if (!itemType && (op.type === 'update' || op.type === 'delete')) {
        const dbItem = db.prepare('SELECT type, creator_id, content FROM items WHERE id = ?').get(op.item_id);
        if (dbItem) {
          itemType = dbItem.type;
          if (dbItem.type === 'post' && dbItem.creator_id !== token) {
            try {
              const c = typeof dbItem.content === 'string' ? JSON.parse(dbItem.content) : dbItem.content;
              isPrivatePost = !!c?.is_private;
            } catch {
              isPrivatePost = true; // Content inválido — assumir privado (fail-closed)
            }
          }
        }
      }

      // Excluir posts privados de outros
      if (itemType === 'post') {
        if (isPrivatePost) {
          continue;
        }
        // Para creates, checar no data
        if (op.type === 'create') {
          try {
            const content = typeof data.content === 'string' ? JSON.parse(data.content) : data.content;
            if (content?.is_private && op.author_id !== token) {
              continue;
            }
          } catch {
            continue; // Content inválido — excluir (fail-closed)
          }
        }
      }

      // Excluir chat_seen de outros (privacidade)
      if ((itemType === 'chat_seen' || data.type === 'chat_seen') && op.author_id !== token) {
        continue;
      }

      filtered.push(op);
    }

    return {
      ops: filtered,
      latest_seq: latestSeq,
      first_op_id: firstOpRow?.id ?? null,
    };
  });
}
