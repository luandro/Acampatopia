import crypto from 'crypto';
import { createServerOp } from '../sync/apply.js';

function normalize(word) {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default async function authRoutes(app) {
  const db = app.db;

  // Transação atômica para primeiro login
  const firstLoginTxn = db.transaction((w1, w2, originalWord1, originalWord2) => {
    // Busca exata primeiro, depois normalizada
    let row = db.prepare('SELECT word1, word2, person_id FROM passphrases WHERE word1 = ? AND word2 = ?').get(w1, w2);
    if (!row) {
      row = db.prepare('SELECT word1, word2, person_id FROM passphrases').all()
        .find(r => normalize(r.word1) === w1 && normalize(r.word2) === w2);
    }

    if (!row) return { error: 'Combinação não encontrada.', status: 401 };

    // Já vinculada — retornar person existente
    if (row.person_id) {
      const person = db.prepare('SELECT * FROM items WHERE id = ?').get(row.person_id);
      return {
        token: row.person_id,
        person: person ? { id: person.id, ...JSON.parse(person.content) } : null,
        isNew: false,
      };
    }

    // Primeiro uso — criar person atomicamente
    const personId = crypto.randomUUID();
    const now = new Date().toISOString();
    const content = { name: '', bio: '', photo_uri: null, contacts: { email: '', phone: '', links: [] }, interests: [] };

    db.prepare(`
      INSERT INTO items (id, type, creator_id, content, created_at, updated_at)
      VALUES (?, 'person', ?, ?, ?, ?)
    `).run(personId, personId, JSON.stringify(content), now, now);

    // Criar op server-side para sync
    createServerOp(db, {
      type: 'create',
      table: 'items',
      itemId: personId,
      data: { id: personId, type: 'person', creator_id: personId, content, created_at: now, updated_at: now, deleted_at: null },
      authorId: personId,
    });

    // UPDATE condicional: só vincula se person_id ainda é NULL
    const result = db.prepare(`
      UPDATE passphrases SET person_id = ? WHERE word1 = ? AND word2 = ? AND person_id IS NULL
    `).run(personId, row.word1, row.word2);

    if (result.changes !== 1) {
      // Outro device vinculou entre a leitura e o update — ler o person_id real
      const updated = db.prepare('SELECT person_id FROM passphrases WHERE word1 = ? AND word2 = ?').get(row.word1, row.word2);
      // Limpar o person e a op órfãos que acabamos de criar
      db.prepare('DELETE FROM items WHERE id = ?').run(personId);
      db.prepare('DELETE FROM ops WHERE item_id = ? AND author_id = ?').run(personId, personId);

      if (updated?.person_id) {
        const person = db.prepare('SELECT * FROM items WHERE id = ?').get(updated.person_id);
        return {
          token: updated.person_id,
          person: person ? { id: person.id, ...JSON.parse(person.content) } : null,
          isNew: false,
        };
      }
      return { error: 'Erro ao vincular passphrase.', status: 500 };
    }

    return {
      token: personId,
      person: { id: personId, ...content },
      isNew: true,
    };
  });

  app.post('/api/auth/login', async (request, reply) => {
    const { word1, word2 } = request.body || {};

    if (!word1 || !word2) {
      return reply.status(400).send({ error: 'Duas palavras são necessárias.' });
    }

    const w1 = normalize(word1);
    const w2 = normalize(word2);

    const result = firstLoginTxn(w1, w2, word1, word2);

    if (result.error) {
      return reply.status(result.status).send({ error: result.error });
    }

    return result;
  });

  // Atualizar perfil
  // Faz shallow merge: { ...currentContent, ...body }
  // Campos de primeiro nível são substituídos inteiros (ex: contacts, interests).
  // Para atualizar só contacts.email, o client deve enviar contacts completo.
  app.put('/api/auth/profile', async (request, reply) => {
    const token = request.headers['x-token'];
    if (!token) return reply.status(401).send({ error: 'Token necessário.' });

    const person = db.prepare('SELECT * FROM items WHERE id = ? AND type = ?').get(token, 'person');
    if (!person) return reply.status(401).send({ error: 'Pessoa não encontrada.' });

    const current = JSON.parse(person.content);
    const updates = request.body || {};
    const merged = { ...current, ...updates };
    const now = new Date().toISOString();

    const updateProfileTxn = db.transaction(() => {
      db.prepare('UPDATE items SET content = ?, updated_at = ? WHERE id = ?')
        .run(JSON.stringify(merged), now, token);

      createServerOp(db, {
        type: 'update',
        table: 'items',
        itemId: token,
        data: { id: token, type: 'person', creator_id: token, content: merged, created_at: person.created_at, updated_at: now, deleted_at: null },
        authorId: token,
      });
    });

    updateProfileTxn();

    return { ok: true, person: { id: token, ...merged } };
  });
}
