import crypto from 'crypto';

function normalize(word) {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default async function authRoutes(app) {
  const db = app.db;

  app.post('/api/auth/login', async (request, reply) => {
    const { word1, word2 } = request.body || {};

    if (!word1 || !word2) {
      return reply.status(400).send({ error: 'Duas palavras são necessárias.' });
    }

    const w1 = normalize(word1);
    const w2 = normalize(word2);

    // Tentar busca exata primeiro, depois normalizada
    let row = db.prepare('SELECT word1, word2, person_id FROM passphrases WHERE word1 = ? AND word2 = ?').get(w1, w2);
    if (!row) {
      // Fallback: buscar todas e comparar normalizado (pra aceitar input sem acento)
      row = db.prepare('SELECT word1, word2, person_id FROM passphrases').all()
        .find(r => normalize(r.word1) === w1 && normalize(r.word2) === w2);
    }

    if (!row) {
      return reply.status(401).send({ error: 'Combinação não encontrada.' });
    }

    // Já vinculada — retornar person existente
    if (row.person_id) {
      const person = db.prepare('SELECT * FROM items WHERE id = ?').get(row.person_id);
      return {
        token: row.person_id,
        person: person ? { id: person.id, ...JSON.parse(person.content) } : null,
        isNew: false,
      };
    }

    // Primeiro uso — criar person
    const personId = crypto.randomUUID();
    const now = new Date().toISOString();
    const content = { name: '', bio: '', photo_uri: null, contacts: { email: '', phone: '', links: [] }, interests: [] };

    db.prepare(`
      INSERT INTO items (id, type, creator_id, content, created_at, updated_at)
      VALUES (?, 'person', ?, ?, ?, ?)
    `).run(personId, personId, JSON.stringify(content), now, now);

    db.prepare(`
      UPDATE passphrases SET person_id = ? WHERE word1 = ? AND word2 = ?
    `).run(personId, row.word1, row.word2);

    return {
      token: personId,
      person: { id: personId, ...content },
      isNew: true,
    };
  });

  // Atualizar perfil
  app.put('/api/auth/profile', async (request, reply) => {
    const token = request.headers['x-token'];
    if (!token) return reply.status(401).send({ error: 'Token necessário.' });

    const person = db.prepare('SELECT * FROM items WHERE id = ? AND type = ?').get(token, 'person');
    if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });

    const current = JSON.parse(person.content);
    const updates = request.body || {};
    const merged = { ...current, ...updates };
    const now = new Date().toISOString();

    db.prepare('UPDATE items SET content = ?, updated_at = ? WHERE id = ?')
      .run(JSON.stringify(merged), now, token);

    return { ok: true, person: { id: token, ...merged } };
  });
}
