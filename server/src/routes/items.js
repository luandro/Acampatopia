import { buildRestrictedVisibility } from '../sync/visibility.js';

export default async function itemsRoutes(app) {
  const db = app.db;

  // Bootstrap: retorna items + edges filtrados para inicialização do client
  // Usado no primeiro acesso (quando client não tem last_seq)
  app.get('/api/bootstrap', async (request, reply) => {
    const token = request.headers['x-token'];
    if (!token) return reply.status(401).send({ error: 'Token necessário.' });

    const person = db.prepare('SELECT id FROM items WHERE id = ? AND type = ?').get(token, 'person');
    if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });

    const allItems = db.prepare('SELECT * FROM items WHERE deleted_at IS NULL').all();
    const { hiddenItemIds } = buildRestrictedVisibility(db, token);

    // Filtrar items
    const items = [];
    for (const item of allItems) {
      if (hiddenItemIds.has(item.id)) continue;

      // Excluir posts privados de outros
      if (item.type === 'post') {
        try {
          const content = JSON.parse(item.content);
          if (content.is_private && item.creator_id !== token) continue;
        } catch {
          continue; // Content inválido — excluir item (fail-closed)
        }
      }

      // Excluir chat_seen de outros (privacidade)
      if (item.type === 'chat_seen' && item.creator_id !== token) continue;

      items.push(item);
    }

    // Build set of private post IDs by others for edge filtering
    const privatePostIdSet = new Set();
    for (const item of allItems) {
      if (item.type === 'post' && item.creator_id !== token) {
        try {
          const c = JSON.parse(item.content);
          if (c.is_private) privatePostIdSet.add(item.id);
        } catch {
          privatePostIdSet.add(item.id); // Content inválido — assumir privado (fail-closed)
        }
      }
    }

    // Filtrar edges sensíveis
    const allEdges = db.prepare('SELECT * FROM edges').all();
    const edges = allEdges.filter(e => {
      if (hiddenItemIds.has(e.source_id) || hiddenItemIds.has(e.target_id)) {
        return false;
      }
      // Exclude edges referencing private posts by others
      if (privatePostIdSet.has(e.source_id) || privatePostIdSet.has(e.target_id)) {
        return false;
      }
      return true;
    });

    // latest_seq para o client guardar como ponto de partida do pull incremental
    const seqRow = db.prepare('SELECT COALESCE(MAX(seq), 0) AS latest_seq FROM ops').get();
    const firstOpRow = db.prepare('SELECT id FROM ops ORDER BY seq ASC LIMIT 1').get();

    // Serialize manually so Content-Length is set before streaming starts,
    // allowing the client to show download progress.
    const body = JSON.stringify({
      items,
      edges,
      latest_seq: seqRow.latest_seq,
      first_op_id: firstOpRow?.id ?? null,
    });
    return reply
      .header('Content-Length', Buffer.byteLength(body))
      .type('application/json')
      .send(body);
  });
}
