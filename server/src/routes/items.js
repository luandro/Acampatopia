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

    // Filtrar items
    const items = [];
    for (const item of allItems) {
      // Excluir posts privados de outros
      if (item.type === 'post') {
        const content = JSON.parse(item.content);
        if (content.is_private && item.creator_id !== token) continue;
      }

      // Excluir messages (chat não implementado ainda)
      if (item.type === 'message') continue;

      // Strip contacts de persons que não são o próprio
      if (item.type === 'person' && item.id !== token) {
        const content = JSON.parse(item.content);
        const sanitized = { ...content, contacts: {} };
        items.push({ ...item, content: JSON.stringify(sanitized) });
        continue;
      }

      items.push(item);
    }

    // Filtrar edges sensíveis
    // TODO: quando rodas restritas (access:"approval") forem implementadas,
    // filtrar edges (posted_in, child_of, connected_to) cujo target seja
    // item dentro de roda restrita onde o user não tem member_of/admin_of.
    const allEdges = db.prepare('SELECT * FROM edges').all();
    const edges = allEdges.filter(e => {
      if (e.relation === 'authored') {
        return e.source_id === token || e.target_id === token;
      }
      return true;
    });

    // latest_seq para o client guardar como ponto de partida do pull incremental
    const seqRow = db.prepare('SELECT COALESCE(MAX(seq), 0) AS latest_seq FROM ops').get();

    return { items, edges, latest_seq: seqRow.latest_seq };
  });
}
