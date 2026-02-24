import { applyOp } from '../sync/apply.js';
import { validatePermission } from '../sync/permissions.js';

export default async function syncRoutes(app) {
  const db = app.db;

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

    // latest_seq é o maior seq da query base (avança mesmo que tudo seja filtrado)
    const latestSeq = allOps.length > 0
      ? allOps[allOps.length - 1].seq
      : since;

    // Filtrar por privacidade
    const filtered = [];
    for (const op of allOps) {
      // Filtrar edges sensíveis
      // TODO: quando rodas restritas (access:"approval") forem implementadas,
      // filtrar edges (posted_in, child_of, connected_to) cujo target seja
      // item dentro de roda restrita onde o user não tem member_of/admin_of.
      if (op.table_name === 'edges') {
        let edgeData;
        try {
          edgeData = typeof op.data === 'string' ? JSON.parse(op.data) : op.data;
        } catch {
          edgeData = {};
        }
        if (edgeData.relation === 'authored') {
          if (edgeData.source_id !== token && edgeData.target_id !== token) {
            continue;
          }
        }
        filtered.push(op);
        continue;
      }

      if (op.table_name !== 'items') {
        filtered.push(op);
        continue;
      }

      let data;
      try {
        data = typeof op.data === 'string' ? JSON.parse(op.data) : op.data;
      } catch {
        filtered.push(op);
        continue;
      }

      // Excluir posts privados de outros
      if (data.type === 'post') {
        const content = typeof data.content === 'string' ? JSON.parse(data.content) : data.content;
        if (content?.is_private && op.author_id !== token) {
          continue;
        }
      }

      // Strip contacts de persons que não são o próprio
      if (data.type === 'person' && op.author_id !== token) {
        const content = typeof data.content === 'string' ? JSON.parse(data.content) : data.content;
        if (content?.contacts) {
          const sanitized = { ...content, contacts: {} };
          const sanitizedData = { ...data, content: JSON.stringify(sanitized) };
          filtered.push({ ...op, data: JSON.stringify(sanitizedData) });
          continue;
        }
      }

      filtered.push(op);
    }

    return { ops: filtered, latest_seq: latestSeq };
  });
}
