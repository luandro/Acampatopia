import crypto from 'crypto';
import { createServerOp } from '../sync/apply.js';

function normalize(word) {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function asTrimmedString(value) {
  return typeof value === 'string' ? value.trim() : null;
}

export default async function authRoutes(app) {
  const db = app.db;

  // Transação atômica para primeiro login
  const firstLoginTxn = db.transaction((w1, w2, originalWord1, originalWord2, nameRaw) => {
    // Busca exata primeiro, depois normalizada
    let row = db.prepare('SELECT word1, word2, person_id, login_name_raw, login_name_norm FROM passphrases WHERE word1 = ? AND word2 = ?').get(w1, w2);
    if (!row) {
      row = db.prepare('SELECT word1, word2, person_id, login_name_raw, login_name_norm FROM passphrases').all()
        .find(r => normalize(r.word1) === w1 && normalize(r.word2) === w2);
    }

    if (!row) return { error: 'Combinação não encontrada.', status: 401 };

    // Já vinculada — login subsequente
    if (row.person_id) {
      const nameNorm = normalize(nameRaw);

      if (row.login_name_norm) {
        // Validar nome
        if (nameNorm !== row.login_name_norm) {
          return { error: 'Nome não confere com o cadastro.', status: 401 };
        }
      } else {
        // Conta pré-migração: validar contra nome do perfil se existir
        const person = db.prepare('SELECT * FROM items WHERE id = ?').get(row.person_id);
        if (person) {
          let pc;
          try { pc = JSON.parse(person.content); } catch { return { error: 'Dados de perfil corrompidos.', status: 500 }; }
          if (pc.name) {
            // Perfil já tem nome — validar contra ele
            if (nameNorm !== normalize(pc.name)) {
              return { error: 'Nome não confere com o cadastro.', status: 401 };
            }
          } else {
            // Perfil sem nome — setar do input
            pc.name = nameRaw.trim();
            const now = new Date().toISOString();
            db.prepare('UPDATE items SET content = ?, updated_at = ? WHERE id = ?')
              .run(JSON.stringify(pc), now, row.person_id);
            createServerOp(db, {
              type: 'update',
              table: 'items',
              itemId: row.person_id,
              data: { id: row.person_id, type: 'person', creator_id: row.person_id, content: pc, created_at: person.created_at, updated_at: now, deleted_at: null },
              authorId: row.person_id,
            });
          }
        }
        // Fixar login_name usando o nome validado (do perfil ou do input)
        let finalName = nameRaw.trim();
        if (person) { try { finalName = JSON.parse(person.content).name || finalName; } catch { /* keep nameRaw */ } }
        db.prepare('UPDATE passphrases SET login_name_raw = ?, login_name_norm = ? WHERE word1 = ? AND word2 = ?')
          .run(finalName, normalize(finalName), row.word1, row.word2);
      }

      const person = db.prepare('SELECT * FROM items WHERE id = ?').get(row.person_id);
      let personData = null;
      if (person) { try { personData = { id: person.id, ...JSON.parse(person.content) }; } catch { personData = { id: person.id }; } }
      return {
        token: row.person_id,
        person: personData,
        isNew: false,
      };
    }

    // Primeiro uso — criar person atomicamente
    const personId = crypto.randomUUID();
    const now = new Date().toISOString();
    const content = { name: nameRaw.trim(), bio: '', photo_uri: null, contacts: { email: '', phone: '', links: [] } };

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
      UPDATE passphrases SET person_id = ?, login_name_raw = ?, login_name_norm = ? WHERE word1 = ? AND word2 = ? AND person_id IS NULL
    `).run(personId, nameRaw.trim(), normalize(nameRaw), row.word1, row.word2);

    if (result.changes !== 1) {
      // Outro device vinculou entre a leitura e o update — ler o person_id real
      const updated = db.prepare('SELECT person_id FROM passphrases WHERE word1 = ? AND word2 = ?').get(row.word1, row.word2);
      // Limpar o person e a op órfãos que acabamos de criar
      db.prepare('DELETE FROM items WHERE id = ?').run(personId);
      db.prepare('DELETE FROM ops WHERE item_id = ? AND author_id = ?').run(personId, personId);

      if (updated?.person_id) {
        const person = db.prepare('SELECT * FROM items WHERE id = ?').get(updated.person_id);
        let personData = null;
        if (person) { try { personData = { id: person.id, ...JSON.parse(person.content) }; } catch { personData = { id: person.id }; } }
        return {
          token: updated.person_id,
          person: personData,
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
    const { name, word1, word2 } = request.body || {};
    const nameValue = asTrimmedString(name);
    const word1Value = asTrimmedString(word1);
    const word2Value = asTrimmedString(word2);

    if (nameValue === null || word1Value === null || word2Value === null) {
      return reply.status(400).send({ error: 'Formato inválido. Nome e palavras devem ser texto.' });
    }
    if (!nameValue) {
      return reply.status(400).send({ error: 'Nome é obrigatório.' });
    }
    if (!word1Value || !word2Value) {
      return reply.status(400).send({ error: 'Duas palavras são necessárias.' });
    }

    const w1 = normalize(word1Value);
    const w2 = normalize(word2Value);

    const result = firstLoginTxn(w1, w2, word1Value, word2Value, nameValue);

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

    let current;
    try { current = JSON.parse(person.content); }
    catch { return reply.status(400).send({ error: 'Dados de perfil corrompidos.' }); }
    const updates = request.body && typeof request.body === 'object' ? { ...request.body } : {};

    if (updates.name !== undefined) {
      const trimmedName = asTrimmedString(updates.name);
      if (trimmedName === null || !trimmedName) {
        return reply.status(400).send({ error: 'Nome inválido.' });
      }
      updates.name = trimmedName;
    }

    // Validar avatar_emoji se presente
    if (updates.avatar_emoji !== undefined) {
      const trimmedEmoji = asTrimmedString(updates.avatar_emoji);
      if (trimmedEmoji === null || !trimmedEmoji || trimmedEmoji.length > 8) {
        return reply.status(400).send({ error: 'avatar_emoji inválido.' });
      }
      updates.avatar_emoji = trimmedEmoji;
    }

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

      // Atualizar login_name na passphrase se nome mudou
      if (updates.name && updates.name.trim()) {
        db.prepare('UPDATE passphrases SET login_name_raw = ?, login_name_norm = ? WHERE person_id = ?')
          .run(updates.name.trim(), normalize(updates.name), token);
      }
    });

    updateProfileTxn();

    return { ok: true, person: { id: token, ...merged } };
  });
}
