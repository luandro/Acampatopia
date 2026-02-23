export default async function itemsRoutes(app) {
  const db = app.db;

  // Bootstrap: retorna todos items + edges para inicialização do client
  // Substituto temporário do sync — client chama uma vez quando não tem dados locais
  app.get('/api/bootstrap', async (request, reply) => {
    const items = db.prepare('SELECT * FROM items WHERE deleted_at IS NULL').all();
    const edges = db.prepare('SELECT * FROM edges').all();
    return { items, edges };
  });
}
