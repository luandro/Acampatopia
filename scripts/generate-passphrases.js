import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, '..', 'server', 'lablab.db');
const CSV_PATH = path.join(__dirname, '..', 'passphrases.csv');

const flora = [
  'jatobá', 'ipê', 'aroeira', 'babaçu', 'buriti', 'pequi',
  'jacarandá', 'embaúba', 'mandacaru', 'seringueira', 'pau-brasil', 'cedro',
  'imbuia', 'peroba', 'sucupira', 'guapuruvu', 'araucária', 'jequitibá',
  'canela', 'sassafrás', 'palmito', 'bacuri', 'murici', 'umbu',
  'sapucaia', 'maçaranduba', 'copaíba', 'andiroba', 'faveiro', 'angico',
];

const fauna = [
  'tucano', 'sabiá', 'quati', 'capivara', 'arara', 'guará',
  'tamanduá', 'jaguatirica', 'uirapuru', 'tatu', 'jabuti', 'sagui',
  'boto', 'sucuri', 'jacaré', 'piranha', 'garça', 'coruja',
  'beija-flor', 'papagaio', 'lontra', 'anta', 'paca', 'preguiça',
  'mico', 'lobo-guará', 'seriema', 'ema', 'jacú', 'curió',
];

// Abrir banco (precisa existir — rodar o server antes ou criar aqui)
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = Database(DB_PATH);
db.pragma('journal_mode = WAL');

// Criar tabela se não existir
db.exec(`
  CREATE TABLE IF NOT EXISTS passphrases (
    word1      TEXT NOT NULL,
    word2      TEXT NOT NULL,
    person_id  TEXT,
    created_at TEXT NOT NULL,
    PRIMARY KEY (word1, word2)
  );
`);

const insert = db.prepare(`
  INSERT OR IGNORE INTO passphrases (word1, word2, person_id, created_at)
  VALUES (?, ?, NULL, ?)
`);

const now = new Date().toISOString();
let count = 0;
const csvLines = ['flora,fauna'];

const insertAll = db.transaction(() => {
  for (const f of flora) {
    for (const a of fauna) {
      insert.run(f, a, now);
      csvLines.push(`${f},${a}`);
      count++;
    }
  }
});

insertAll();

// Exportar CSV
fs.writeFileSync(CSV_PATH, csvLines.join('\n') + '\n', 'utf-8');

console.log(`${count} passphrases geradas e inseridas no banco.`);
console.log(`CSV exportado para: ${CSV_PATH}`);

db.close();
