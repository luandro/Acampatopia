import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Days, DayLabels } from '../shared/types.js';
import { normalizeTag } from '../shared/normalize.js';
import { runMigrations, serverMigrationsDir } from '../tools/scenario-sim/db.js';
import { OFFICIAL_SPACE_GEO } from '../shared/campMap.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.join(__dirname, '..');
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(REPO_ROOT, 'server', 'lablab.db');

if (!process.argv.includes('--force')) {
  console.log('⚠️  Este script apaga e recria dados de seed no banco.');
  console.log('   Use --force para confirmar.');
  process.exit(1);
}

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = Database(DB_PATH);
db.pragma('journal_mode = WAL');

// Run migrations first to ensure tables exist
runMigrations(db, serverMigrationsDir(REPO_ROOT));

const SEED_CREATOR = 'seed';
const uuid = () => crypto.randomUUID();
const now = new Date().toISOString();

// ── Pessoas de teste ──
const testPeople = [
  {
    passphrase: ['canela', 'jabuti'],
    content: {
      name: 'LabLabious',
      bio: 'Conta de organização do acampamento. Avisos, logística e suporte.',
      photo_uri: null,
      avatar_emoji: '🏕️',
      contacts: { email: '', phone: '', links: [] },
    },
    tags: [],
  },
  {
    passphrase: ['ipê', 'tucano'],
    content: {
      name: 'Marina Silva',
      bio: 'Agrônoma e entusiasta de permacultura. Cultivo agroflorestal há 8 anos.',
      photo_uri: null,
      contacts: { email: 'marina@teste.com', phone: '', links: [] },
    },
    tags: ['agroecologia', 'permacultura', 'sementes', 'agrofloresta'],
  },
  {
    passphrase: ['aroeira', 'sabiá'],
    content: {
      name: 'João Pedro',
      bio: 'Dev backend, curioso por hardware e IoT. Primeira vez num acampamento assim.',
      photo_uri: null,
      contacts: { email: '', phone: '', links: [{ url: 'https://github.com/joaopedro', label: 'GitHub' }] },
    },
    tags: ['programação', 'arduino', 'sensores', 'dados abertos'],
  },
  {
    passphrase: ['buriti', 'capivara'],
    content: {
      name: 'Ana Clara',
      bio: 'Artista, cozinheira, faz tudo com as mãos. Planto código e colho feijão.',
      photo_uri: null,
      contacts: { email: '', phone: '', links: [] },
    },
    tags: ['fermentação', 'bioconstrução', 'culinária', 'música'],
  },
  {
    passphrase: ['jatobá', 'quati'],
    content: {
      name: 'Carlos Eduardo',
      bio: 'Professor de biologia. Apaixonado por compostagem e cogumelos.',
      photo_uri: null,
      contacts: { email: 'carlos@teste.com', phone: '', links: [] },
    },
    tags: ['compostagem', 'agroecologia', 'educação', 'cogumelos'],
  },
  {
    passphrase: ['mandacaru', 'arara'],
    content: {
      name: 'Gabi Santos',
      bio: 'Marceneira e bioconstrutora. Se tem martelo, eu tô dentro.',
      photo_uri: null,
      contacts: { email: '', phone: '', links: [] },
    },
    tags: ['bioconstrução', 'marcenaria', 'permacultura', 'saneamento ecológico'],
  },
  {
    passphrase: ['pequi', 'coruja'],
    content: {
      name: 'Dani Rocha',
      bio: 'Cartógrafa e ativista por dados abertos. Mapeia tudo.',
      photo_uri: null,
      contacts: { email: '', phone: '', links: [{ url: 'https://openstreetmap.org', label: 'OSM' }] },
    },
    tags: ['dados abertos', 'cartografia', 'programação', 'território'],
  },
  {
    passphrase: ['jacarandá', 'tamanduá'],
    content: {
      name: 'Lucas Nascimento',
      bio: 'Documentarista comunitário. Grava, edita e cuida da memória dos processos.',
      photo_uri: null,
      contacts: { email: '', phone: '', links: [{ url: 'https://peertube.tv', label: 'Canal' }] },
    },
    tags: ['audiovisual', 'documentação', 'rádio livre', 'facilitação'],
  },
  {
    passphrase: ['embaúba', 'garça'],
    content: {
      name: 'Rafaela Menezes',
      bio: 'Facilitadora de grupos e cuidadora. Atua com escuta, mediação e práticas integrativas.',
      photo_uri: null,
      contacts: { email: '', phone: '', links: [] },
    },
    tags: ['cuidado coletivo', 'fitoterapia', 'facilitação', 'acessibilidade'],
  },
  {
    passphrase: ['araucária', 'lobo-guará'],
    content: {
      name: 'Tiago Alves',
      bio: 'Técnico em energias renováveis. Trabalha com captação de água e infraestrutura de baixo custo.',
      photo_uri: null,
      contacts: { email: '', phone: '', links: [] },
    },
    tags: ['energia solar', 'captação de água', 'saneamento ecológico', 'economia solidária'],
  },
  {
    passphrase: ['copaíba', 'beija-flor'],
    content: {
      name: 'Bia Fernandes',
      bio: 'Educadora popular. Gosta de organizar mutirões e facilitar acordos de convivência.',
      photo_uri: null,
      contacts: { email: '', phone: '', links: [] },
    },
    tags: ['governança', 'educação', 'agrofloresta', 'território'],
  },
];

// Catálogo base para o app iniciar com mais tópicos reais (~30)
const baseSeedTags = [
  'agroecologia',
  'permacultura',
  'sementes',
  'fermentação',
  'programação',
  'arduino',
  'sensores',
  'dados abertos',
  'bioconstrução',
  'culinária',
  'música',
  'compostagem',
  'educação',
  'cogumelos',
  'marcenaria',
  'cartografia',
  'território',
  'facilitação',
  'cuidado coletivo',
  'fitoterapia',
  'agrofloresta',
  'rádio livre',
  'energia solar',
  'captação de água',
  'saneamento ecológico',
  'documentação',
  'audiovisual',
  'governança',
  'economia solidária',
  'acessibilidade',
];

// ── Espaços ──
function withGeo(name, base) {
  const geo = OFFICIAL_SPACE_GEO[name];
  if (!geo) return base;
  return {
    ...base,
    x: geo.x,
    y: geo.y,
    lat: geo.lat,
    lng: geo.lng,
  };
}

const spaces = [
  withGeo('Comedoria', { id: uuid(), name: 'Comedoria', x: 80, y: 180, description: 'Refeitório e refeições coletivas' }),
  withGeo('Quintal', { id: uuid(), name: 'Quintal', x: 100, y: 260, description: 'Área aberta, encontros e convívio' }),
  withGeo('Tenda Casa', { id: uuid(), name: 'Tenda Casa', x: 280, y: 170, description: 'Tenda principal, rodas e plenárias' }),
  withGeo('Tenda Café', { id: uuid(), name: 'Tenda Café', x: 180, y: 270, description: 'Café, conversas e descanso' }),
  withGeo('Tenda Agrofloresta', { id: uuid(), name: 'Tenda Agrofloresta', x: 280, y: 60, description: 'Práticas de agrofloresta e plantio' }),
  withGeo('Cozinha', { id: uuid(), name: 'Cozinha', x: 180, y: 150, description: 'Preparo coletivo de refeições' }),
  { id: uuid(), name: 'A decidir', x: 0, y: 0, lat: null, lng: null, description: 'Local a ser definido na reunião da manhã' },
];

// ── Atividades (29, distribuídas em 7 dias dinâmicos) ──
// Days[0..6] = 3 dias antes de hoje, hoje, 3 dias depois
const activities = [
  // creator = índice no testPeople
  // 0=LabLabious, 1=Marina, 2=João, 3=Ana, 4=Carlos, 5=Gabi, 6=Dani, 7=Lucas, 8=Rafaela, 9=Tiago, 10=Bia
  // Dia 0 (3 dias atrás)
  { day: Days[0], time_start: '14:00', time_end: '16:00', title: 'Chegada e acolhimento', desc: 'Recepção dos participantes. Conheça o espaço e as pessoas.', space: 'Quintal', creator: 6 },
  { day: Days[0], time_start: '16:30', time_end: '18:00', title: 'Roda de apresentações', desc: 'Cada pessoa compartilha quem é e o que traz. Sem pressa.', space: 'Tenda Casa', creator: 6 },
  { day: Days[0], time_start: '19:00', time_end: '21:00', title: 'Jantar coletivo + fogueira', desc: 'Primeiro jantar juntos. Cozinha coletiva e depois fogueira pra quem quiser.', space: 'Comedoria', creator: 3 },

  // Dia 1 (2 dias atrás)
  { day: Days[1], time_start: '07:00', time_end: '08:00', title: 'Yoga ao nascer do sol', desc: 'Prática leve, aberta a todos os níveis. Tragam esteira se tiverem.', space: 'Quintal', creator: 1 },
  { day: Days[1], time_start: '09:30', time_end: '10:30', title: 'Café coletivo', desc: 'Café da manhã colaborativo. Cada dia um grupo diferente prepara.', space: 'Tenda Café', creator: 3 },
  { day: Days[1], time_start: '10:30', time_end: '12:30', title: 'Oficina de compostagem', desc: 'Tipos de composteira, bokashi, minhocário. Mão na massa. Traz roupa que pode sujar.', space: 'Tenda Agrofloresta', creator: 4 },
  { day: Days[1], time_start: '14:00', time_end: '17:00', title: 'Trilha na cachoeira', desc: 'Encontro na entrada principal. Trazer água e protetor solar. Caminhada de ~40 min até a cachoeira.', space: 'Quintal', creator: 1 },
  { day: Days[1], time_start: '16:00', time_end: '18:00', title: 'Hack session: sensores', desc: 'Arduino + ESP32 + sensores de umidade e temperatura. Traga seu notebook.', space: 'Tenda Casa', creator: 2 },
  { day: Days[1], time_start: '19:00', time_end: '22:00', title: 'Jantar + roda de histórias', desc: 'Cada pessoa traz uma história curta — pessoal, local, inventada. Sem julgamento, só escuta.', space: 'Comedoria', creator: 3 },

  // Dia 2 (ontem)
  { day: Days[2], time_start: '07:00', time_end: '08:00', title: 'Meditação guiada', desc: 'Prática de atenção plena e respiração. 30 minutos sentados, depois caminhada lenta.', space: 'Quintal', creator: 1 },
  { day: Days[2], time_start: '09:30', time_end: '10:30', title: 'Café coletivo', desc: 'Café da manhã colaborativo.', space: 'Tenda Café', creator: 3 },
  { day: Days[2], time_start: '10:30', time_end: '12:30', title: 'Plantio coletivo', desc: 'Vamos plantar mudas na agrofloresta do sítio. Luvas e ferramentas no galpão.', space: 'Tenda Agrofloresta', creator: 1 },
  { day: Days[2], time_start: '14:00', time_end: '16:00', title: 'Oficina de fermentados', desc: 'Kombucha, kefir, chucrute. Teoria e prática. Receitas pra levar pra casa.', space: 'Cozinha', creator: 3 },
  { day: Days[2], time_start: '19:00', time_end: '22:00', title: 'Sarau aberto', desc: 'Música, poesia, performance. Tudo vale. Inscrições na hora.', space: 'Quintal', creator: 3 },

  // Dia 3 (hoje) — 6 atividades, espalhadas pra ter "now" em horários variados
  { day: Days[3], time_start: '08:00', time_end: '09:30', title: 'Café coletivo', desc: 'Café da manhã colaborativo.', space: 'Tenda Café', creator: 3 },
  { day: Days[3], time_start: '10:00', time_end: '12:00', title: 'Bioconstrução: adobe e bambu', desc: 'Técnicas de construção natural. Vamos construir um banco de adobe juntos.', space: 'Quintal', creator: 5 },
  { day: Days[3], time_start: '14:00', time_end: '16:00', title: 'Dados e território', desc: 'Como usar dados abertos pra mapear e defender territórios. Leve notebook.', space: 'Tenda Casa', creator: 6 },
  { day: Days[3], time_start: '16:00', time_end: '18:00', title: 'Troca de sementes', desc: 'Identificação, troca e conservação de sementes tradicionais. Tragam sementes se tiverem!', space: 'Tenda Agrofloresta', creator: 1 },
  { day: Days[3], time_start: '18:00', time_end: '20:00', title: 'Preparo coletivo do jantar', desc: 'Hoje é caldo de abóbora com gengibre! Quem quiser ajudar, aparece na cozinha.', space: 'Cozinha', creator: 3 },
  { day: Days[3], time_start: '20:30', time_end: '22:00', title: 'Sarau aberto', desc: 'Música, poesia, performance. Tudo vale. Inscrições na hora.', space: 'Quintal', creator: 7 },

  // Dia 4 (amanhã)
  { day: Days[4], time_start: '07:00', time_end: '08:00', title: 'Yoga ao nascer do sol', desc: 'Prática leve. Esteira no quintal.', space: 'Quintal', creator: 8 },
  { day: Days[4], time_start: '10:30', time_end: '12:30', title: 'Rádio livre: montar transmissor', desc: 'Vamos montar um transmissor FM de baixa potência. Solda e eletrônica básica.', space: 'Tenda Casa', creator: 7 },
  { day: Days[4], time_start: '14:00', time_end: '16:00', title: 'Sementes crioulas', desc: 'Identificação, troca e conservação de sementes tradicionais.', space: 'Tenda Agrofloresta', creator: 1 },
  { day: Days[4], time_start: '19:00', time_end: '21:00', title: 'Cine ao ar livre', desc: 'Filme-documentário + debate depois. Pipoca incluída.', space: 'Quintal', creator: 7 },

  // Dia 5 (depois de amanhã)
  { day: Days[5], time_start: '10:30', time_end: '12:30', title: 'Mapas coletivos', desc: 'Mapeamento participativo do território usando OpenStreetMap.', space: 'Tenda Casa', creator: 10 },
  { day: Days[5], time_start: '14:00', time_end: '16:00', title: 'Roda de saberes', desc: 'Cada pessoa ensina algo em 15 minutos. Desde receita de bolo até soldar placa.', space: 'Tenda Café', creator: 4 },
  { day: Days[5], time_start: '19:00', time_end: '21:00', title: 'Festa de encerramento', desc: 'Jantar especial, música, e muita gratidão.', space: 'Comedoria', creator: 7 },

  // Dia 6 (3 dias depois)
  { day: Days[6], time_start: '09:00', time_end: '11:00', title: 'Café + despedidas', desc: 'Último café juntos. Compartilhar aprendizados e combinar próximos passos.', space: 'Tenda Café', creator: 10 },
  { day: Days[6], time_start: '11:00', time_end: '14:00', title: 'Mutirão de limpeza', desc: 'Deixar o espaço melhor do que encontramos. Muitas mãos, trabalho leve.', space: 'Quintal', creator: 9 },
];

// Mapa de interesses por pessoa (índices das atividades)
// Cada pessoa se interessa por ~6-10 atividades espalhadas
// Índices hoje: 14=café, 15=bioconstrução, 16=dados, 17=troca sementes, 18=jantar, 19=sarau
// Índices amanhã(+2): 20=yoga, 21=rádio, 22=sementes crioulas, 23=cine
// Índices dia5(+2): 24=mapas, 25=roda saberes, 26=festa
// Índices dia6(+2): 27=café despedidas, 28=mutirão
const interestMap = [
  // 0: LabLabious (admin do acampamento, sem interesses em atividades)
  [],
  // 1: Marina (agro, fermentação, sementes) → + hoje: café, troca sementes, jantar, sarau
  [0, 3, 4, 5, 6, 11, 12, 14, 17, 18, 19, 22, 27],
  // 2: João (tech, sensores, dados) → + hoje: dados e território
  [1, 4, 7, 16, 21, 24, 25],
  // 3: Ana (culinária, bio, música) → + hoje: bioconstrução, jantar, sarau
  [2, 4, 5, 12, 13, 15, 18, 19, 26],
  // 4: Carlos (bio, compostagem) → + hoje: troca sementes
  [3, 4, 5, 9, 11, 17, 22, 27],
  // 5: Gabi (bioconstrução, marcenaria) → + hoje: bioconstrução, mutirão
  [0, 11, 15, 25, 28],
  // 6: Dani (cartografia, dados) → + hoje: dados, troca sementes
  [7, 16, 17, 21, 24, 25],
  // 7: Lucas (audiovisual, radio, memoria) → + hoje/noite: sarau
  [2, 7, 13, 16, 19, 21, 23, 26],
  // 8: Rafaela (cuidado, facilitação) → + hoje/amanhã: café, cuidados, cine
  [1, 8, 10, 14, 18, 20, 22, 27],
  // 9: Tiago (energia, agua, infra) → + hoje/finais: dados, mapas, mutirão
  [6, 7, 10, 16, 21, 24, 26, 28],
  // 10: Bia (governança, território, agrofloresta) → + finais: mapas e roda de saberes
  [0, 3, 5, 11, 17, 22, 24, 25, 27],
];

// ── Inserir no banco ──
const insertItem = db.prepare(`
  INSERT OR REPLACE INTO items (id, type, creator_id, content, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const insertEdge = db.prepare(`
  INSERT OR IGNORE INTO edges (id, source_id, target_id, relation, creator_id, position, created_at)
  VALUES (?, ?, ?, ?, ?, 0, ?)
`);

const linkPassphrase = db.prepare(`
  UPDATE passphrases SET person_id = ? WHERE word1 = ? AND word2 = ?
`);

// Graceful: coluna pode não existir se migration 005 ainda não rodou
let setLoginName;
try {
  setLoginName = db.prepare(`UPDATE passphrases SET login_name_raw = ?, login_name_norm = ? WHERE person_id = ?`);
} catch {
  setLoginName = null;
}

function normalizeForLogin(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

const seed = db.transaction(() => {
  // Limpar seed anterior (para re-runs) — só dados criados pelo seed
  db.prepare(`DELETE FROM edges WHERE relation = 'interested_in' AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM edges WHERE relation = 'references' AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM edges WHERE relation = 'reply_to' AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM edges WHERE relation IN ('member_of', 'admin_of', 'connected_to', 'child_of', 'posted_in', 'shared_in', 'relates_to', 'tagged_with') AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM items WHERE type = 'space' AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM items WHERE type = 'tag' AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM items WHERE type = 'node' AND creator_id = 'seed'`).run();

  // Cleanup legado: atividades/edges do seed antigo (creator_id = 'seed')
  db.prepare(`DELETE FROM edges WHERE relation IN ('located_at', 'presents') AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM items WHERE type = 'activity' AND creator_id = 'seed'`).run();

  // Limpar pessoas de teste anteriores (só as do seed, não as reais)
  for (const tp of testPeople) {
    const row = db.prepare(`SELECT person_id FROM passphrases WHERE word1 = ? AND word2 = ?`).get(tp.passphrase[0], tp.passphrase[1]);
    if (row?.person_id) {
      // Limpar edges e posts/messages/activities dessa pessoa de teste
      db.prepare(`DELETE FROM edges WHERE source_id = ? AND relation = 'interested_in'`).run(row.person_id);
      db.prepare(`DELETE FROM edges WHERE creator_id = ? AND relation IN ('reply_to', 'references', 'sent_to', 'member_of', 'admin_of', 'connected_to', 'child_of', 'posted_in', 'shared_in', 'relates_to', 'tagged_with', 'located_at', 'presents')`).run(row.person_id);
      db.prepare(`DELETE FROM items WHERE creator_id = ? AND type IN ('post', 'message', 'activity', 'node')`).run(row.person_id);
      db.prepare(`DELETE FROM items WHERE id = ?`).run(row.person_id);
      try {
        db.prepare(`UPDATE passphrases SET person_id = NULL, login_name_raw = NULL, login_name_norm = NULL WHERE word1 = ? AND word2 = ?`).run(tp.passphrase[0], tp.passphrase[1]);
      } catch {
        db.prepare(`UPDATE passphrases SET person_id = NULL WHERE word1 = ? AND word2 = ?`).run(tp.passphrase[0], tp.passphrase[1]);
      }
    }
  }

  // ── Criar pessoas de teste ──
  const personIds = [];
  for (const tp of testPeople) {
    const personId = uuid();
    personIds.push(personId);
    insertItem.run(personId, 'person', personId, JSON.stringify(tp.content), now, now);
    linkPassphrase.run(personId, tp.passphrase[0], tp.passphrase[1]);
    if (setLoginName) setLoginName.run(tp.content.name, normalizeForLogin(tp.content.name), personId);
  }
  console.log(`  ${testPeople.length} pessoas de teste criadas`);

  // ── Criar tag items ──
  const allTagNames = new Set(baseSeedTags);
  for (const tp of testPeople) {
    for (const t of tp.tags) {
      allTagNames.add(t);
    }
  }
  for (const tagName of allTagNames) {
    const tagId = `tag-${normalizeTag(tagName)}`;
    insertItem.run(tagId, 'tag', SEED_CREATOR, JSON.stringify({ name: tagName }), now, now);
  }
  console.log(`  ${allTagNames.size} tags criadas`);

  // ── Criar edges interested_in ──
  let tagEdgeCount = 0;
  for (let p = 0; p < testPeople.length; p++) {
    for (const tagName of testPeople[p].tags) {
      const tagId = `tag-${normalizeTag(tagName)}`;
      insertEdge.run(uuid(), personIds[p], tagId, 'interested_in', SEED_CREATOR, now);
      tagEdgeCount++;
    }
  }
  console.log(`  ${tagEdgeCount} edges interested_in criadas`);

  // ── Inserir espaços ──
  const spaceMap = {};
  for (const sp of spaces) {
    insertItem.run(
      sp.id,
      'space',
      SEED_CREATOR,
      JSON.stringify({
        name: sp.name,
        x: sp.x,
        y: sp.y,
        lat: sp.lat ?? null,
        lng: sp.lng ?? null,
        description: sp.description,
      }),
      now,
      now
    );
    spaceMap[sp.name] = sp.id;
  }
  console.log(`  ${spaces.length} espaços inseridos`);

  // ── Inserir atividades + edges located_at ──
  const activityIds = [];
  for (const a of activities) {
    const id = uuid();
    activityIds.push(id);
    const spaceId = spaceMap[a.space] || null;
    const content = {
      title: a.title,
      description: a.desc,
      time_start: a.time_start,
      time_end: a.time_end,
      space_id: spaceId,
      day: a.day,
    };
    const actCreatorId = personIds[a.creator];
    insertItem.run(id, 'activity', actCreatorId, JSON.stringify(content), now, now);

    if (spaceId) {
      insertEdge.run(uuid(), id, spaceId, 'located_at', actCreatorId, now);
    }
  }
  console.log(`  ${activities.length} atividades inseridas`);

  // ── Criar interesses ──
  let interestCount = 0;
  for (let p = 0; p < personIds.length; p++) {
    const indices = interestMap[p] || [];
    for (const idx of indices) {
      if (activityIds[idx]) {
        insertEdge.run(uuid(), personIds[p], activityIds[idx], 'interested_in', SEED_CREATOR, now);
        interestCount++;
      }
    }
  }
  console.log(`  ${interestCount} interesses criados`);

  // ── Apresentadores (presents edges) — para testar o fluxo ──
  // Oficina de compostagem (5): Carlos é creator, Marina co-apresenta
  insertEdge.run(uuid(), personIds[1], activityIds[5], 'presents', personIds[4], now);
  // Dados e território (16): Dani é creator, João co-apresenta
  insertEdge.run(uuid(), personIds[2], activityIds[16], 'presents', personIds[6], now);
  // Bioconstrução (15): Gabi é creator, Carlos co-apresenta
  insertEdge.run(uuid(), personIds[4], activityIds[15], 'presents', personIds[5], now);
  // Rádio livre (21): Lucas é creator, Tiago co-apresenta
  insertEdge.run(uuid(), personIds[9], activityIds[21], 'presents', personIds[7], now);
  // Mapas coletivos (24): Bia é creator, Dani co-apresenta
  insertEdge.run(uuid(), personIds[6], activityIds[24], 'presents', personIds[10], now);
  console.log(`  5 edges presents criadas`);

  // ── Posts do mural (Registros) ──
  // Gerar timestamps espaçados nos últimos dias
  const postTime = (daysAgo, hour, min = 0) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, min, 0, 0);
    return d.toISOString();
  };

  // ── Rodas (nodes) + conversas/registros/atividades ──
  const nodeIds = {};
  const forumPostsByNode = {};
  let nodeCount = 0;
  let nodeEdgeCount = 0;
  let nodeForumCount = 0;
  let nodeTagCount = 0;

  const nodeDefs = [
    {
      key: 'acampamento',
      creator: 0, // LabLabious
      content: {
        emoji: '🏕️',
        title: 'Acampamento LabLab',
        description: 'Roda geral do acampamento. Avisos, logística e conversas abertas.',
        pinned: true,
        sections: ['conversas', 'registros', 'atividades'],
        discovery: 'listed',
        join_policy: 'open',
        membership_default: 'all_participants',
        write_policy: 'admins',
        invite_code: null,
        custom_tabs: [],
      },
      members: [],
      connectedActivities: [],
      tags: ['território', 'dados abertos'],
      forumPosts: [
        { person: 0, type: 'announce', text: 'Bem-vindas e bem-vindos! Qualquer mudança de horário vai aparecer por aqui.', time: postTime(1, 8, 0) },
        { person: 0, type: 'announce', text: 'Hoje às 18h: mutirão rápido de organização da cozinha. Quem puder, cola junto.', time: postTime(0, 15, 30) },
        { person: 8, type: 'note', text: 'Se alguém precisar de apoio com acessibilidade ou mobilidade, chama por aqui.', time: postTime(0, 16, 10) },
      ],
    },
    {
      key: 'agroecologia',
      creator: 4, // Carlos
      content: {
        emoji: '🌱',
        title: 'Agroecologia',
        description: 'Cultivo, solo, sementes e práticas regenerativas.',
        pinned: false,
        sections: ['conversas', 'registros', 'atividades'],
        discovery: 'listed',
        join_policy: 'open',
        membership_default: 'manual',
        write_policy: 'all',
        invite_code: null,
        custom_tabs: [],
      },
      members: [1, 4, 6, 10],
      connectedActivities: [5, 12], // compostagem, fermentados
      tags: ['agroecologia', 'compostagem', 'sementes', 'permacultura'],
      forumPosts: [
        { person: 4, type: 'note', text: 'Abrindo tópico: quem testou bokashi em casa? Conta o que funcionou.', time: postTime(1, 11, 10) },
        { person: 1, type: 'question', text: 'Alguém topa montar um canteiro demonstrativo amanhã cedo?', time: postTime(0, 9, 5) },
        { person: 10, type: 'idea', text: 'Posso facilitar uma roda curta sobre acordos de cuidado do solo e mutirão.', time: postTime(0, 13, 40) },
      ],
    },
    {
      key: 'hackerspace',
      creator: 2, // João
      content: {
        emoji: '💻',
        title: 'Hackerspace',
        description: 'Hardware livre, sensores, dados e protótipos coletivos.',
        pinned: false,
        sections: ['conversas', 'registros', 'atividades'],
        discovery: 'listed',
        join_policy: 'open',
        membership_default: 'manual',
        write_policy: 'all',
        invite_code: null,
        custom_tabs: [],
      },
      members: [2, 5, 6, 9],
      connectedActivities: [7, 16], // hack session, dados e territorio
      tags: ['programação', 'sensores', 'dados abertos', 'cartografia'],
      forumPosts: [
        { person: 2, type: 'idea', text: 'Thread técnica: padrões de alimentação solar para ESP32 em campo.', time: postTime(1, 14, 20) },
        { person: 6, type: 'tip', text: 'Posso ajudar com visualização de dados. Quem já tem CSV dos sensores?', time: postTime(0, 10, 40) },
        { person: 9, type: 'tip', text: 'Tenho material de captação de água de chuva para integrar nos protótipos.', time: postTime(0, 11, 20) },
      ],
    },
    {
      key: 'receitas',
      creator: 3, // Ana
      content: {
        emoji: '🍳',
        title: 'Receitas coletivas',
        description: 'Receitas testadas durante o acampamento e variações.',
        pinned: false,
        sections: ['conversas', 'registros', 'atividades'],
        discovery: 'listed',
        join_policy: 'open',
        membership_default: 'manual',
        write_policy: 'all',
        invite_code: null,
        custom_tabs: [],
      },
      members: [1, 3, 5, 8],
      connectedActivities: [],
      tags: ['culinária', 'fermentação', 'música'],
      forumPosts: [
        { person: 3, type: 'note', text: 'Vamos centralizar aqui as receitas da semana. Comecei com o caldo de hoje.', time: postTime(0, 12, 5) },
        { person: 5, type: 'tip', text: 'Pra panela grande: ajustar sal só no final, depois de reduzir o caldo.', time: postTime(0, 18, 0) },
        { person: 8, type: 'tip', text: 'Se alguém tiver restrição alimentar, me chama para adaptarmos as receitas.', time: postTime(0, 18, 25) },
      ],
    },
  ];

  for (const def of nodeDefs) {
    const nodeId = uuid();
    nodeIds[def.key] = nodeId;
    forumPostsByNode[def.key] = [];

    insertItem.run(nodeId, 'node', personIds[def.creator], JSON.stringify(def.content), now, now);
    nodeCount += 1;

    insertEdge.run(uuid(), personIds[def.creator], nodeId, 'admin_of', personIds[def.creator], now);
    nodeEdgeCount += 1;

    for (const memberIdx of def.members) {
      insertEdge.run(uuid(), personIds[memberIdx], nodeId, 'member_of', personIds[memberIdx], now);
      nodeEdgeCount += 1;
    }

    for (const activityIdx of def.connectedActivities) {
      if (!activityIds[activityIdx]) continue;
      insertEdge.run(uuid(), nodeId, activityIds[activityIdx], 'connected_to', personIds[def.creator], now);
      nodeEdgeCount += 1;
    }

    for (const tagName of (def.tags || [])) {
      const normalized = normalizeTag(tagName);
      if (!normalized) continue;
      const tagId = `tag-${normalized}`;
      const existingTag = db.prepare(`SELECT id FROM items WHERE id = ? AND type = 'tag' AND deleted_at IS NULL`).get(tagId);
      if (!existingTag) {
        insertItem.run(tagId, 'tag', SEED_CREATOR, JSON.stringify({ name: tagName }), now, now);
      }
      insertEdge.run(uuid(), nodeId, tagId, 'relates_to', personIds[def.creator], now);
      nodeTagCount += 1;
      nodeEdgeCount += 1;
    }

    for (const fp of def.forumPosts) {
      const forumId = uuid();
      insertItem.run(
        forumId,
        'post',
        personIds[fp.person],
        JSON.stringify({
          text: fp.text,
          post_type: fp.type,
          is_private: false,
          scope: 'node',
        }),
        fp.time,
        fp.time
      );
      insertEdge.run(uuid(), forumId, nodeId, 'posted_in', personIds[fp.person], fp.time);
      forumPostsByNode[def.key].push(forumId);
      nodeForumCount += 1;
      nodeEdgeCount += 1;
    }
  }

  // Exemplo de cross-post: um post da Agroecologia compartilhado no Hackerspace
  const agroRootPost = forumPostsByNode.agroecologia?.[0];
  if (agroRootPost && nodeIds.hackerspace) {
    insertEdge.run(uuid(), agroRootPost, nodeIds.hackerspace, 'shared_in', personIds[2], now);
    nodeEdgeCount += 1;
  }

  console.log(`  ${nodeCount} rodas inseridas`);
  console.log(`  ${nodeTagCount} tags conectadas às rodas`);
  console.log(`  ${nodeForumCount} posts de rodas inseridos`);
  console.log(`  ${nodeEdgeCount} edges de rodas criadas`);

  const seedPosts = [
    // Post 0 — Marina, note, 3 dias atrás, ref: atividade "Roda de apresentações"
    { person: 1, type: 'note', text: 'Que roda de apresentações incrível! Tanta gente diversa aqui. Me senti acolhida desde o primeiro minuto.', private: false, time: postTime(3, 17, 30), postedInActivityIdx: 1 },
    // Post 1 — João, moment, 2 dias atrás, ref: atividade "Hack session: sensores"
    { person: 2, type: 'moment', text: 'Primeiro protótipo com ESP32 funcionando! Sensor de umidade do solo lendo dados a cada 5 segundos. Agora falta montar o painel solar.', private: false, time: postTime(2, 16, 45), postedInActivityIdx: 7 },
    // Post 2 — Ana, idea, 2 dias atrás
    { person: 3, type: 'idea', text: 'E se fizéssemos um livro de receitas coletivo do acampamento? Cada dia alguém documenta o que cozinhou.', private: false, time: postTime(2, 12, 0) },
    // Post 3 — Carlos, note, 2 dias atrás, ref: atividade "Oficina de compostagem"
    { person: 4, type: 'note', text: 'Anotações da oficina de compostagem: 3 técnicas — bokashi (fermentação), minhocário (vermicompostagem) e composteira seca. Cada uma tem seu contexto ideal.', private: false, time: postTime(2, 15, 0), postedInActivityIdx: 5 },
    // Post 4 — Gabi, moment, 1 dia atrás, ref: atividade "Bioconstrução: adobe e bambu"
    { person: 5, type: 'moment', text: 'Banco de adobe ficou lindo! Trabalho coletivo é outra coisa. 12 pessoas, 3 horas, e temos um banco que vai durar anos.', private: false, time: postTime(1, 16, 0), postedInActivityIdx: 15 },
    // Post 5 — Dani, announce, hoje, ref: atividade "Dados e território"
    { person: 6, type: 'announce', text: 'Oficina de Dados e Território hoje às 14h no Galpão! Tragam notebook se tiverem. Vamos mapear o sítio no OpenStreetMap juntos.', private: false, time: postTime(0, 9, 30), postedInActivityIdx: 16 },
    // Post 6 — Marina, note, 1 dia atrás
    { person: 1, type: 'note', text: 'Conversa na fogueira ontem me deu muitas ideias sobre integrar sensores com agrofloresta. Preciso encontrar o João pra combinar.', private: false, time: postTime(1, 22, 0) },
    // Post 7 — João, idea, hoje
    { person: 2, type: 'idea', text: 'Ideia: estação meteorológica open source pra ficar no sítio depois do acampamento. ESP32 + painel solar + dados abertos.', private: false, time: postTime(0, 10, 15) },
    // Post 8 — Ana, moment, hoje
    { person: 3, type: 'moment', text: 'Café da manhã hoje: bolo de fubá com goiabada, pão de queijo, e café passado no coador de pano. Cozinha coletiva é amor.', private: false, time: postTime(0, 8, 45) },
    // Post 9 — Carlos, private note (caderno pessoal)
    { person: 4, type: 'note', text: 'Pesquisar mais sobre inoculação de micorrizas em mudas de agrofloresta. O Zé mencionou um artigo ontem.', private: true, time: postTime(1, 21, 0) },
    // Post 10 — Gabi, tip, 2 dias atrás, ref: atividade "Oficina de compostagem"
    { person: 5, type: 'tip', text: 'Dica pra quem vai fazer composteira em casa: não colocar cítricos no minhocário. As minhocas não curtem o pH ácido. Cascas de banana e borra de café são ouro.', private: false, time: postTime(2, 17, 0), postedInActivityIdx: 5 },
    // Post 11 — Dani, note, 1 dia atrás, ref: atividade "Trilha na cachoeira"
    { person: 6, type: 'note', text: 'A trilha até a cachoeira tem 2,3 km. Mapeei o caminho inteiro no OSM com GPS do celular. Quem quiser o arquivo GPX me chama.', private: false, time: postTime(1, 15, 30), postedInActivityIdx: 6 },
    // Post 12 — Marina, question, hoje
    { person: 1, type: 'question', text: 'Alguém trouxe sementes de ora-pro-nóbis? Quero levar muda pra casa. Troco por sementes de moringa.', private: false, time: postTime(0, 7, 30) },
    // Post 13 — João, tip, 1 dia atrás
    { person: 2, type: 'tip', text: 'Pra quem tá com dificuldade de conectar o ESP32: usem o driver CH340, não o CP2102. Link no post fixado da roda de hardware.', private: false, time: postTime(1, 11, 20) },
    // Post 14 — Ana, note, hoje, ref: atividade "Oficina de fermentados"
    { person: 3, type: 'note', text: 'Receita da kombucha do acampamento: 1L de chá verde, 80g de açúcar mascavo, 1 SCOBY. Fermentar 7-10 dias. A Ana Clara tá distribuindo SCOBYs filhotes amanhã!', private: false, time: postTime(0, 11, 0), postedInActivityIdx: 12 },
    // Post 15 — Carlos, idea, hoje
    { person: 4, type: 'idea', text: 'Proposta: montar uma estação de monitoramento de solo aqui no sítio. Umidade, pH, temperatura. Dados abertos pra qualquer pesquisador acessar. Quem topa?', private: false, time: postTime(0, 13, 0) },
    // Post 16 — Marina, private note (caderno pessoal)
    { person: 1, type: 'note', text: 'Lembrar de pegar contato da Gabi. Ela conhece um fornecedor de bambu tratado em Minas. Pode ser bom pro projeto da estufa.', private: true, time: postTime(1, 23, 0) },
    // Post 17 — Gabi, moment, hoje, ref: atividade "Bioconstrução: adobe e bambu"
    { person: 5, type: 'moment', text: 'Turma aprendendo a amarrar bambu com corda de sisal. Técnica simples, firme e bonita. Nenhum prego, nenhum parafuso.', private: false, time: postTime(0, 12, 30), postedInActivityIdx: 15 },
    // Post 18 — Dani, announce, 1 dia atrás
    { person: 6, type: 'announce', text: 'O mapa do sítio tá atualizado no app! Agora com os nomes dos espaços e trilhas. Se acharem erro, me avisem.', private: false, time: postTime(1, 18, 0) },
    // Post 19 — Ana, question, 1 dia atrás
    { person: 3, type: 'question', text: 'Galera da cozinha: amanhã é dia de quê? Pensei em fazer um caldo de abóbora com gengibre pro jantar. Alguém mais quer cozinhar junto?', private: false, time: postTime(1, 19, 30) },
    // Post 20 — Lucas, note, hoje, ref: atividade "Sarau aberto"
    { person: 7, type: 'note', text: 'Gravei depoimentos curtinhos no sarau e ficou lindo. Vou subir os trechos e colocar legenda para facilitar compartilhamento.', private: false, time: postTime(0, 21, 40), postedInActivityIdx: 19 },
    // Post 21 — Rafaela, tip, hoje
    { person: 8, type: 'tip', text: 'No espaço de cuidados temos faixa de alongamento, chá e ponto de escuta. Se alguém estiver sobrecarregado, chega sem cerimônia.', private: false, time: postTime(0, 10, 50) },
    // Post 22 — Tiago, idea, 1 dia atrás, ref: atividade "Hack session: sensores"
    { person: 9, type: 'idea', text: 'Podemos montar uma estação simples de água da chuva com sensor de nível e painel solar. Custo baixo e manutenção fácil.', private: false, time: postTime(1, 16, 10), postedInActivityIdx: 7 },
    // Post 23 — Bia, announce, hoje, ref: atividade "Mapas coletivos"
    { person: 10, type: 'announce', text: 'Mapa coletivo confirmado para sábado cedo. Vamos registrar trilhas, espaços de cuidado e pontos de água.', private: false, time: postTime(0, 9, 5), postedInActivityIdx: 24 },
    // Post 24 — Lucas, private note (caderno pessoal)
    { person: 7, type: 'note', text: 'Separar cartões de memória e organizar release dos vídeos por tema: agro, cozinha, cuidado, infraestrutura.', private: true, time: postTime(0, 23, 15) },
    // Post 25 — Tiago, note, hoje, ref: atividade "Mutirão de limpeza"
    { person: 9, type: 'note', text: 'Checklist de saída: revisar captação da cozinha, recolher mangueiras e deixar filtro limpo para o próximo grupo.', private: false, time: postTime(0, 17, 45), postedInActivityIdx: 28 },
  ];

  const postIds = [];
  let postedInCount = 0;
  for (const sp of seedPosts) {
    const postId = uuid();
    postIds.push(postId);
    const originActivityId = Number.isInteger(sp.postedInActivityIdx) ? activityIds[sp.postedInActivityIdx] : null;
    const content = {
      text: sp.text,
      post_type: sp.type,
      is_private: sp.private,
      scope: originActivityId ? 'activity' : 'global',
    };
    insertItem.run(postId, 'post', personIds[sp.person], JSON.stringify(content), sp.time, sp.time);
    if (originActivityId) {
      insertEdge.run(uuid(), postId, originActivityId, 'posted_in', personIds[sp.person], sp.time);
      postedInCount += 1;
    }
  }
  console.log(`  ${seedPosts.length} posts de mural criados`);
  console.log(`  ${postedInCount} posted_in (atividade) criados`);

  // ── Replies ──
  const seedReplies = [
    // Reply to post 0 (Marina's roda de apresentações)
    { person: 3, text: 'Também me senti! Que energia boa nesse grupo.', replyTo: 0, time: postTime(3, 18, 15) },
    // Reply to post 2 (Ana's livro de receitas idea)
    { person: 1, text: 'Adoro a ideia! Posso ajudar a organizar. Já tenho a receita do bolo de mandioca da minha avó.', replyTo: 2, time: postTime(2, 13, 0) },
    { person: 4, text: 'Bora! Posso documentar os fermentados que a gente tá fazendo na oficina.', replyTo: 2, time: postTime(2, 14, 30) },
    // Reply to post 3 (Carlos's compostagem notes)
    { person: 5, text: 'Carlos, você pode explicar mais sobre o bokashi? Quero implementar no meu sítio.', replyTo: 3, time: postTime(2, 16, 30) },
    // Reply to post 7 (João's estação meteorológica)
    { person: 6, text: 'Boa! Posso ajudar com a parte de dados abertos e visualização. Já fiz isso com estações pluviométricas.', replyTo: 7, time: postTime(0, 11, 0) },
    // Reply to post 12 (Marina's sementes)
    { person: 4, text: 'Eu trouxe! Tenho umas mudas de ora-pro-nóbis roxa também. Me acha na hora do almoço.', replyTo: 12, time: postTime(0, 8, 0) },
    // Reply to post 15 (Carlos's estação de solo)
    { person: 2, text: 'Topo demais! Tenho uns sensores sobrando. Podemos conectar com a estação meteorológica.', replyTo: 15, time: postTime(0, 13, 30) },
    { person: 1, text: 'Seria ótimo pra acompanhar a agrofloresta aqui. Me inclui.', replyTo: 15, time: postTime(0, 14, 0) },
    // Reply to post 19 (Ana's cozinha)
    { person: 1, text: 'Caldo de abóbora com gengibre é perfeito! Eu ajudo. Pode contar comigo das 17h.', replyTo: 19, time: postTime(1, 20, 0) },
    { person: 5, text: 'Tenho umas ervas frescas que peguei na horta. Levo pra vocês.', replyTo: 19, time: postTime(1, 20, 30) },
    // Reply to post 14 (Ana's kombucha)
    { person: 6, text: 'Quero um SCOBY! Nunca fiz kombucha mas sempre quis. Amanhã passo lá.', replyTo: 14, time: postTime(0, 12, 0) },
    // Reply to post 20 (Lucas no sarau)
    { person: 3, text: 'Me marca quando subir os vídeos, quero compartilhar com o pessoal da cozinha.', replyTo: 20, time: postTime(0, 22, 5) },
    // Reply to post 21 (Rafaela cuidados)
    { person: 10, text: 'Valeu por abrir esse espaço. Vou passar lá depois do almoço com uma pessoa nova.', replyTo: 21, time: postTime(0, 11, 20) },
    // Reply to post 22 (Tiago agua + energia)
    { person: 2, text: 'Se topar, eu te ajudo a montar o firmware de leitura do sensor de nível.', replyTo: 22, time: postTime(1, 16, 40) },
    // Reply to post 23 (Bia mapas)
    { person: 6, text: 'Fechado. Já deixo as camadas de trilhas e espaços em aberto pra edição coletiva.', replyTo: 23, time: postTime(0, 9, 20) },
    // Reply to post 25 (Tiago checklist)
    { person: 8, text: 'Posso puxar uma dupla para fechar essa checklist no fim do dia.', replyTo: 25, time: postTime(0, 18, 5) },
  ];

  const replyIds = [];
  for (const sr of seedReplies) {
    const replyId = uuid();
    replyIds.push(replyId);
    const content = {
      text: sr.text,
      post_type: 'note',
      is_private: false,
      scope: 'global',
    };
    insertItem.run(replyId, 'post', personIds[sr.person], JSON.stringify(content), sr.time, sr.time);
    // Edge reply_to: source=reply, target=root
    insertEdge.run(uuid(), replyId, postIds[sr.replyTo], 'reply_to', personIds[sr.person], sr.time);
  }
  console.log(`  ${seedReplies.length} replies criados`);

  // ── References (posts → activities, persons, tags, spaces) ──
  const seedRefs = [
    // Post 0 (Marina) → atividade "Roda de apresentações" (index 1)
    { postIdx: 0, targetId: activityIds[1], person: 1 },
    // Post 1 (João) → atividade "Hack session: sensores" (index 7)
    { postIdx: 1, targetId: activityIds[7], person: 2 },
    // Post 3 (Carlos) → atividade "Oficina de compostagem" (index 5)
    { postIdx: 3, targetId: activityIds[5], person: 4 },
    // Post 4 (Gabi) → atividade "Bioconstrução: adobe e bambu" (index 15)
    { postIdx: 4, targetId: activityIds[15], person: 5 },
    // Post 5 (Dani) → atividade "Dados e território" (index 16)
    { postIdx: 5, targetId: activityIds[16], person: 6 },
    // Post 6 (Marina) → person João (index 2)
    { postIdx: 6, targetId: personIds[2], person: 1 },
    // Post 7 (João) → tag "dados abertos"
    { postIdx: 7, targetId: `tag-${normalizeTag('dados abertos')}`, person: 2 },
    // Post 8 (Ana) → space "Cozinha"
    { postIdx: 8, targetId: spaceMap['Cozinha'], person: 3 },
    // Post 10 (Gabi) → atividade "Oficina de compostagem" (index 5) + tag "compostagem"
    { postIdx: 10, targetId: activityIds[5], person: 5 },
    { postIdx: 10, targetId: `tag-${normalizeTag('compostagem')}`, person: 5 },
    // Post 11 (Dani) → atividade "Trilha na cachoeira" (index 6) + tag "cartografia"
    { postIdx: 11, targetId: activityIds[6], person: 6 },
    { postIdx: 11, targetId: `tag-${normalizeTag('cartografia')}`, person: 6 },
    // Post 14 (Ana) → atividade "Oficina de fermentados" (index 12) + tag "fermentação"
    { postIdx: 14, targetId: activityIds[12], person: 3 },
    { postIdx: 14, targetId: `tag-${normalizeTag('fermentação')}`, person: 3 },
    // Post 15 (Carlos) → tag "sensores" + tag "dados abertos"
    { postIdx: 15, targetId: `tag-${normalizeTag('sensores')}`, person: 4 },
    { postIdx: 15, targetId: `tag-${normalizeTag('dados abertos')}`, person: 4 },
    // Post 17 (Gabi) → atividade "Bioconstrução: adobe e bambu" (index 15) + tag "bioconstrução"
    { postIdx: 17, targetId: activityIds[15], person: 5 },
    { postIdx: 17, targetId: `tag-${normalizeTag('bioconstrução')}`, person: 5 },
    // Post 20 (Lucas) → atividade "Sarau aberto" (index 19) + tag "audiovisual"
    { postIdx: 20, targetId: activityIds[19], person: 7 },
    { postIdx: 20, targetId: `tag-${normalizeTag('audiovisual')}`, person: 7 },
    // Post 21 (Rafaela) → tags de cuidado
    { postIdx: 21, targetId: `tag-${normalizeTag('cuidado coletivo')}`, person: 8 },
    { postIdx: 21, targetId: `tag-${normalizeTag('acessibilidade')}`, person: 8 },
    // Post 22 (Tiago) → atividade "Hack session: sensores" (index 7) + tags de infra
    { postIdx: 22, targetId: activityIds[7], person: 9 },
    { postIdx: 22, targetId: `tag-${normalizeTag('captação de água')}`, person: 9 },
    { postIdx: 22, targetId: `tag-${normalizeTag('energia solar')}`, person: 9 },
    // Post 23 (Bia) → atividade "Mapas coletivos" (index 24) + tag "território"
    { postIdx: 23, targetId: activityIds[24], person: 10 },
    { postIdx: 23, targetId: `tag-${normalizeTag('território')}`, person: 10 },
    // Post 25 (Tiago) → atividade "Mutirão de limpeza" (index 28) + espaço Entrada
    { postIdx: 25, targetId: activityIds[28], person: 9 },
    { postIdx: 25, targetId: spaceMap['Quintal'], person: 9 },
  ];

  for (const sr of seedRefs) {
    insertEdge.run(uuid(), postIds[sr.postIdx], sr.targetId, 'references', personIds[sr.person], now);
  }
  console.log(`  ${seedRefs.length} references criados`);

  // ── Mensagens de chat ──
  const seedMessages = [
    // Marina ↔ João (sobre sensores + agrofloresta)
    { from: 1, to: 2, text: 'Oi João! Vi teu post sobre o ESP32. Queria conversar sobre usar sensores na agrofloresta aqui do sítio.', time: postTime(1, 10, 0) },
    { from: 2, to: 1, text: 'Opa Marina! Tava querendo te achar justamente. Tenho uns sensores de umidade sobrando. Podemos testar amanhã?', time: postTime(1, 10, 15) },
    { from: 1, to: 2, text: 'Perfeito! Depois do café a gente se encontra no Galpão?', time: postTime(1, 10, 20) },
    { from: 2, to: 1, text: 'Fechou. Levo o notebook e os componentes.', time: postTime(1, 10, 25) },
    // Marina ↔ Gabi (sobre bambu)
    { from: 1, to: 5, text: 'Gabi, adorei a oficina de bioconstrução! Queria te perguntar sobre aquele fornecedor de bambu que você mencionou.', time: postTime(1, 17, 0) },
    { from: 5, to: 1, text: 'Oi! É o Seu Zeca, de Ouro Preto. Ele trata o bambu com ácido pirolenhoso, fica ótimo. Te passo o contato.', time: postTime(1, 17, 30) },
    // João ↔ Dani (sobre dados abertos)
    { from: 2, to: 6, text: 'Dani, vi que você mapeou a trilha no OSM. Quer juntar com o projeto da estação meteorológica? Dados de clima + mapa do território.', time: postTime(0, 11, 30) },
    { from: 6, to: 2, text: 'Sim! A gente pode fazer um painel com os dados de sensores + mapa. Tenho experiência com Leaflet. Vamos combinar.', time: postTime(0, 11, 45) },
    // Lucas ↔ Ana (documentacao da cozinha)
    { from: 7, to: 3, text: 'Ana, posso gravar um passo a passo da kombucha com você? Queria deixar em formato curto para o app.', time: postTime(0, 11, 15) },
    { from: 3, to: 7, text: 'Super topo. Depois do almoço a gente monta na bancada da cozinha.', time: postTime(0, 11, 35) },
    // Rafaela ↔ Bia (facilitacao e acolhimento)
    { from: 8, to: 10, text: 'Bia, vamos alinhar uma roda de acolhimento para quem chegou hoje mais tarde?', time: postTime(0, 9, 50) },
    { from: 10, to: 8, text: 'Perfeito. Posso conduzir abertura e você fecha com os combinados de cuidado.', time: postTime(0, 10, 0) },
    // Tiago ↔ João (infra e sensores)
    { from: 9, to: 2, text: 'Tenho sensor de nível aqui. Você consegue me ajudar com leitura no ESP32 antes da oficina?', time: postTime(0, 13, 15) },
    { from: 2, to: 9, text: 'Consigo sim. Te encontro no Galpão em 20 minutos.', time: postTime(0, 13, 20) },
  ];

  let msgCount = 0;
  for (const sm of seedMessages) {
    const msgId = uuid();
    const content = { text: sm.text };
    insertItem.run(msgId, 'message', personIds[sm.from], JSON.stringify(content), sm.time, sm.time);
    // Edge sent_to: source=msg, target=destinatário
    insertEdge.run(uuid(), msgId, personIds[sm.to], 'sent_to', personIds[sm.from], sm.time);
    msgCount++;
  }
  console.log(`  ${msgCount} mensagens de chat criadas`);
});

seed();

console.log('\nSeed concluído!');
console.log(`\nSemana: ${Days.map((d, i) => `${DayLabels[d].short} ${DayLabels[d].num}${i === 3 ? ' (hoje)' : ''}`).join(' · ')}`);
console.log('\nContas de teste:');
for (const tp of testPeople) {
  console.log(`  ${tp.passphrase[0]} · ${tp.passphrase[1]}  →  ${tp.content.name}`);
}

db.close();
