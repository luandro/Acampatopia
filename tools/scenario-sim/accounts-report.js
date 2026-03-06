#!/usr/bin/env node
import path from 'path';
import Database from 'better-sqlite3';
import { parseArgs, parseIntStrict } from './common.js';
import { serverDbPath } from './db.js';

function usage() {
  console.log(
    'Usage: node tools/scenario-sim/accounts-report.js [--db-path=/path/to/lablab.db] [--limit-existing=12] [--limit-free=12]\n\n' +
    'Imprime usuarios ja existentes (nome + passphrase) e passphrases livres para novos logins.'
  );
}

function asLimit(raw, fallback) {
  const n = parseIntStrict(raw, fallback);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, n);
}

function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    process.exit(0);
  }

  const dbPath = args['db-path'] ? path.resolve(String(args['db-path'])) : serverDbPath();
  const limitExisting = asLimit(args['limit-existing'], 12);
  const limitFree = asLimit(args['limit-free'], 12);

  const db = new Database(dbPath, { readonly: true });
  const totals = db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN person_id IS NOT NULL THEN 1 ELSE 0 END) AS linked,
      SUM(CASE WHEN person_id IS NULL THEN 1 ELSE 0 END) AS free
    FROM passphrases
  `).get();

  const existing = limitExisting > 0
    ? db.prepare(`
      SELECT
        COALESCE(json_extract(i.content, '$.name'), '(sem nome)') AS nome,
        p.word1,
        p.word2,
        p.person_id
      FROM passphrases p
      LEFT JOIN items i ON i.id = p.person_id AND i.type = 'person' AND i.deleted_at IS NULL
      WHERE p.person_id IS NOT NULL
      ORDER BY COALESCE(i.created_at, '') DESC, p.word1 ASC, p.word2 ASC
      LIMIT ?
    `).all(limitExisting)
    : [];

  const free = limitFree > 0
    ? db.prepare(`
      SELECT word1, word2
      FROM passphrases
      WHERE person_id IS NULL
      ORDER BY word1 ASC, word2 ASC
      LIMIT ?
    `).all(limitFree)
    : [];

  db.close();

  console.log(`DB: ${dbPath}`);
  console.log(`Passphrases: total=${totals.total} | vinculadas=${totals.linked || 0} | livres=${totals.free || 0}`);

  console.log('\nUsuarios existentes (amostra):');
  if (existing.length === 0) {
    console.log('- nenhum');
  } else {
    console.table(existing.map((row) => ({
      nome: row.nome,
      codigo: `${row.word1} + ${row.word2}`,
      person_id: row.person_id,
    })));
  }

  console.log('\nTokens livres (amostra):');
  if (free.length === 0) {
    console.log('- nenhum');
    console.log('Dica: rode `npm run db:passphrases` para gerar mais combinacoes.');
  } else {
    console.table(free.map((row) => ({ codigo: `${row.word1} + ${row.word2}` })));
  }
}

main();
