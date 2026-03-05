import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Days, DayLabels } from '../shared/types.js';
import { normalizeTag } from '../shared/normalize.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, '..', 'server', 'lablab.db');

if (!process.argv.includes('--force')) {
  console.log('⚠️  Este script apaga e recria dados de seed no banco.');
  console.log('   Use --force para confirmar.');
  process.exit(1);
}

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = Database(DB_PATH);
db.pragma('journal_mode = WAL');

const SEED_CREATOR = 'seed';
const uuid = () => crypto.randomUUID();
const now = new Date().toISOString();

// ── Pessoas de teste ──
const testPeople = [
  {
    passphrase: ['ipê', 'tucano'],
    content: {
      name: 'Marina Silva',
      bio: 'Agrônoma e entusiasta de permacultura. Cultivo agroflorestal há 8 anos.',
      photo_uri: null,
      contacts: { email: 'marina@teste.com', phone: '', links: [] },
    },
    tags: ['agroecologia', 'permacultura', 'sementes', 'fermentação'],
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
    tags: ['bioconstrução', 'marcenaria', 'permacultura'],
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
];

// ── Espaços ──
const spaces = [
  { id: uuid(), name: 'Gramado', x: 120, y: 80, description: 'Área aberta com grama, yoga e encontros' },
  { id: uuid(), name: 'Cozinha', x: 200, y: 150, description: 'Cozinha coletiva e refeitório' },
  { id: uuid(), name: 'Galpão', x: 300, y: 100, description: 'Oficinas, hackerspace, ferramentas' },
  { id: uuid(), name: 'Entrada', x: 50, y: 200, description: 'Ponto de encontro para trilhas e passeios' },
  { id: uuid(), name: 'Área do fogo', x: 250, y: 250, description: 'Fogueira, roda de violão, sarau' },
];

// ── Atividades (29, distribuídas em 7 dias dinâmicos) ──
// Days[0..6] = 3 dias antes de hoje, hoje, 3 dias depois
const activities = [
  // creator = índice no testPeople (0=Marina, 1=João, 2=Ana, 3=Carlos, 4=Gabi, 5=Dani)
  // Dia 0 (3 dias atrás)
  { day: Days[0], time_start: '14:00', time_end: '16:00', title: 'Chegada e acolhimento', desc: 'Recepção dos participantes. Conheça o espaço e as pessoas.', space: 'Entrada', creator: 5 },
  { day: Days[0], time_start: '16:30', time_end: '18:00', title: 'Roda de apresentações', desc: 'Cada pessoa compartilha quem é e o que traz. Sem pressa.', space: 'Gramado', creator: 5 },
  { day: Days[0], time_start: '19:00', time_end: '21:00', title: 'Jantar coletivo + fogueira', desc: 'Primeiro jantar juntos. Cozinha coletiva e depois fogueira pra quem quiser.', space: 'Cozinha', creator: 2 },

  // Dia 1 (2 dias atrás)
  { day: Days[1], time_start: '07:00', time_end: '08:00', title: 'Yoga ao nascer do sol', desc: 'Prática leve, aberta a todos os níveis. Tragam esteira se tiverem.', space: 'Gramado', creator: 0 },
  { day: Days[1], time_start: '09:30', time_end: '10:30', title: 'Café coletivo', desc: 'Café da manhã colaborativo. Cada dia um grupo diferente prepara.', space: 'Cozinha', creator: 2 },
  { day: Days[1], time_start: '10:30', time_end: '12:30', title: 'Oficina de compostagem', desc: 'Tipos de composteira, bokashi, minhocário. Mão na massa. Traz roupa que pode sujar.', space: 'Galpão', creator: 3 },
  { day: Days[1], time_start: '14:00', time_end: '17:00', title: 'Trilha na cachoeira', desc: 'Encontro na entrada principal. Trazer água e protetor solar. Caminhada de ~40 min até a cachoeira.', space: 'Entrada', creator: 0 },
  { day: Days[1], time_start: '16:00', time_end: '18:00', title: 'Hack session: sensores', desc: 'Arduino + ESP32 + sensores de umidade e temperatura. Traga seu notebook.', space: 'Galpão', creator: 1 },
  { day: Days[1], time_start: '19:00', time_end: '22:00', title: 'Jantar + roda de histórias', desc: 'Cada pessoa traz uma história curta — pessoal, local, inventada. Sem julgamento, só escuta.', space: 'Área do fogo', creator: 2 },

  // Dia 2 (ontem)
  { day: Days[2], time_start: '07:00', time_end: '08:00', title: 'Meditação guiada', desc: 'Prática de atenção plena e respiração. 30 minutos sentados, depois caminhada lenta.', space: 'Gramado', creator: 0 },
  { day: Days[2], time_start: '09:30', time_end: '10:30', title: 'Café coletivo', desc: 'Café da manhã colaborativo.', space: 'Cozinha', creator: 2 },
  { day: Days[2], time_start: '10:30', time_end: '12:30', title: 'Plantio coletivo', desc: 'Vamos plantar mudas na agrofloresta do sítio. Luvas e ferramentas no galpão.', space: 'Entrada', creator: 0 },
  { day: Days[2], time_start: '14:00', time_end: '16:00', title: 'Oficina de fermentados', desc: 'Kombucha, kefir, chucrute. Teoria e prática. Receitas pra levar pra casa.', space: 'Cozinha', creator: 2 },
  { day: Days[2], time_start: '19:00', time_end: '22:00', title: 'Sarau aberto', desc: 'Música, poesia, performance. Tudo vale. Inscrições na hora.', space: 'Área do fogo', creator: 2 },

  // Dia 3 (hoje) — 6 atividades, espalhadas pra ter "now" em horários variados
  { day: Days[3], time_start: '08:00', time_end: '09:30', title: 'Café coletivo', desc: 'Café da manhã colaborativo.', space: 'Cozinha', creator: 2 },
  { day: Days[3], time_start: '10:00', time_end: '12:00', title: 'Bioconstrução: adobe e bambu', desc: 'Técnicas de construção natural. Vamos construir um banco de adobe juntos.', space: 'Galpão', creator: 4 },
  { day: Days[3], time_start: '14:00', time_end: '16:00', title: 'Dados e território', desc: 'Como usar dados abertos pra mapear e defender territórios. Leve notebook.', space: 'Galpão', creator: 5 },
  { day: Days[3], time_start: '16:00', time_end: '18:00', title: 'Troca de sementes', desc: 'Identificação, troca e conservação de sementes tradicionais. Tragam sementes se tiverem!', space: 'Gramado', creator: 0 },
  { day: Days[3], time_start: '18:00', time_end: '20:00', title: 'Preparo coletivo do jantar', desc: 'Hoje é caldo de abóbora com gengibre! Quem quiser ajudar, aparece na cozinha.', space: 'Cozinha', creator: 2 },
  { day: Days[3], time_start: '20:30', time_end: '22:00', title: 'Sarau aberto', desc: 'Música, poesia, performance. Tudo vale. Inscrições na hora.', space: 'Área do fogo', creator: 2 },

  // Dia 4 (amanhã)
  { day: Days[4], time_start: '07:00', time_end: '08:00', title: 'Yoga ao nascer do sol', desc: 'Prática leve. Esteira no gramado.', space: 'Gramado', creator: 0 },
  { day: Days[4], time_start: '10:30', time_end: '12:30', title: 'Rádio livre: montar transmissor', desc: 'Vamos montar um transmissor FM de baixa potência. Solda e eletrônica básica.', space: 'Galpão', creator: 1 },
  { day: Days[4], time_start: '14:00', time_end: '16:00', title: 'Sementes crioulas', desc: 'Identificação, troca e conservação de sementes tradicionais.', space: 'Gramado', creator: 0 },
  { day: Days[4], time_start: '19:00', time_end: '21:00', title: 'Cine ao ar livre', desc: 'Filme-documentário + debate depois. Pipoca incluída.', space: 'Área do fogo', creator: 5 },

  // Dia 5 (depois de amanhã)
  { day: Days[5], time_start: '10:30', time_end: '12:30', title: 'Mapas coletivos', desc: 'Mapeamento participativo do território usando OpenStreetMap.', space: 'Galpão', creator: 5 },
  { day: Days[5], time_start: '14:00', time_end: '16:00', title: 'Roda de saberes', desc: 'Cada pessoa ensina algo em 15 minutos. Desde receita de bolo até soldar placa.', space: 'Gramado', creator: 3 },
  { day: Days[5], time_start: '19:00', time_end: '21:00', title: 'Festa de encerramento', desc: 'Jantar especial, música, e muita gratidão.', space: 'Cozinha', creator: 5 },

  // Dia 6 (3 dias depois)
  { day: Days[6], time_start: '09:00', time_end: '11:00', title: 'Café + despedidas', desc: 'Último café juntos. Compartilhar aprendizados e combinar próximos passos.', space: 'Cozinha', creator: 5 },
  { day: Days[6], time_start: '11:00', time_end: '14:00', title: 'Mutirão de limpeza', desc: 'Deixar o espaço melhor do que encontramos. Muitas mãos, trabalho leve.', space: 'Entrada', creator: 4 },
];

// Mapa de interesses por pessoa (índices das atividades)
// Cada pessoa se interessa por ~6-10 atividades espalhadas
// Índices hoje: 14=café, 15=bioconstrução, 16=dados, 17=troca sementes, 18=jantar, 19=sarau
// Índices amanhã(+2): 20=yoga, 21=rádio, 22=sementes crioulas, 23=cine
// Índices dia5(+2): 24=mapas, 25=roda saberes, 26=festa
// Índices dia6(+2): 27=café despedidas, 28=mutirão
const interestMap = [
  // Marina (agro, fermentação, sementes) → + hoje: café, troca sementes, jantar, sarau
  [0, 3, 4, 5, 6, 11, 12, 14, 17, 18, 19, 22, 27],
  // João (tech, sensores, dados) → + hoje: dados e território
  [1, 4, 7, 16, 21, 24, 25],
  // Ana (culinária, bio, música) → + hoje: bioconstrução, jantar, sarau
  [2, 4, 5, 12, 13, 15, 18, 19, 26],
  // Carlos (bio, compostagem) → + hoje: troca sementes
  [3, 4, 5, 9, 11, 17, 22, 27],
  // Gabi (bioconstrução, marcenaria) → + hoje: bioconstrução, mutirão
  [0, 11, 15, 25, 28],
  // Dani (cartografia, dados) → + hoje: dados, troca sementes
  [7, 16, 17, 21, 24, 25],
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
  db.prepare(`DELETE FROM items WHERE type IN ('node', 'link') AND creator_id = 'seed'`).run();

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
      db.prepare(`DELETE FROM items WHERE creator_id = ? AND type IN ('post', 'message', 'activity')`).run(row.person_id);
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
  const allTagNames = new Set();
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
    insertItem.run(sp.id, 'space', SEED_CREATOR, JSON.stringify({ name: sp.name, x: sp.x, y: sp.y, description: sp.description }), now, now);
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
  insertEdge.run(uuid(), personIds[0], activityIds[5], 'presents', personIds[3], now);
  // Dados e território (16): Dani é creator, João co-apresenta
  insertEdge.run(uuid(), personIds[1], activityIds[16], 'presents', personIds[5], now);
  // Bioconstrução (15): Gabi é creator, Carlos co-apresenta
  insertEdge.run(uuid(), personIds[3], activityIds[15], 'presents', personIds[4], now);
  console.log(`  3 edges presents criadas`);

  // ── Posts do mural (Registros) ──
  // Gerar timestamps espaçados nos últimos dias
  const postTime = (daysAgo, hour, min = 0) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, min, 0, 0);
    return d.toISOString();
  };

  // ── Rodas (nodes) + links + conversas ──
  const nodeIds = {};
  const forumPostsByNode = {};
  let nodeCount = 0;
  let nodeEdgeCount = 0;
  let nodeLinkCount = 0;
  let nodeForumCount = 0;
  let nodeTagCount = 0;

  const nodeDefs = [
    {
      key: 'informacoes',
      creator: 5, // Dani
      content: {
        emoji: '📌',
        title: 'Informações importantes',
        description: 'Avisos gerais, logística e comunicação do acampamento.',
        pinned: true,
        sections: ['conversas', 'links'],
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
      links: [
        { url: 'https://example.com/regras-acampamento', title: 'Regras do acampamento', description: 'Convivência, horários e combinados gerais.' },
        { url: 'https://example.com/contatos-emergencia', title: 'Contatos de emergência', description: 'Telefones úteis durante o evento.' },
      ],
      forumPosts: [
        { person: 5, type: 'announce', text: 'Bem-vindas e bem-vindos! Qualquer mudança de horário vai aparecer por aqui.', time: postTime(1, 8, 0) },
        { person: 5, type: 'announce', text: 'Hoje às 18h: mutirão rápido de organização da cozinha. Quem puder, cola junto.', time: postTime(0, 15, 30) },
      ],
    },
    {
      key: 'agroecologia',
      creator: 3, // Carlos
      content: {
        emoji: '🌱',
        title: 'Agroecologia',
        description: 'Cultivo, solo, sementes e práticas regenerativas.',
        pinned: false,
        sections: ['conversas', 'registros', 'atividades', 'links'],
        discovery: 'listed',
        join_policy: 'open',
        membership_default: 'manual',
        write_policy: 'all',
        invite_code: null,
        custom_tabs: [],
      },
      members: [0, 3, 5],
      connectedActivities: [5, 12], // compostagem, fermentados
      tags: ['agroecologia', 'compostagem', 'sementes', 'permacultura'],
      links: [
        { url: 'https://embrapa.br/compostagem', title: 'Manual Embrapa: Compostagem', description: 'Guia técnico de compostagem e manejo de resíduos.' },
        { url: 'https://example.com/agrofloresta-basico', title: 'Agrofloresta para iniciantes', description: 'Resumo prático para começar sistemas agroflorestais.' },
      ],
      forumPosts: [
        { person: 3, type: 'note', text: 'Abrindo tópico: quem testou bokashi em casa? Conta o que funcionou.', time: postTime(1, 11, 10) },
        { person: 0, type: 'question', text: 'Alguém topa montar um canteiro demonstrativo amanhã cedo?', time: postTime(0, 9, 5) },
      ],
    },
    {
      key: 'hackerspace',
      creator: 1, // João
      content: {
        emoji: '💻',
        title: 'Hackerspace',
        description: 'Hardware livre, sensores, dados e protótipos coletivos.',
        pinned: false,
        sections: ['conversas', 'registros', 'atividades', 'links'],
        discovery: 'listed',
        join_policy: 'open',
        membership_default: 'manual',
        write_policy: 'all',
        invite_code: null,
        custom_tabs: [],
      },
      members: [1, 4, 5],
      connectedActivities: [7, 16], // hack session, dados e territorio
      tags: ['programação', 'sensores', 'dados abertos', 'cartografia'],
      links: [
        { url: 'https://arduino.cc', title: 'Arduino', description: 'Documentação oficial da plataforma Arduino.' },
        { url: 'https://esphome.io', title: 'ESPHome', description: 'Automação e sensores com ESP32/ESP8266.' },
      ],
      forumPosts: [
        { person: 1, type: 'idea', text: 'Thread técnica: padrões de alimentação solar para ESP32 em campo.', time: postTime(1, 14, 20) },
        { person: 5, type: 'tip', text: 'Posso ajudar com visualização de dados. Quem já tem CSV dos sensores?', time: postTime(0, 10, 40) },
      ],
    },
    {
      key: 'receitas',
      creator: 2, // Ana
      content: {
        emoji: '🍳',
        title: 'Receitas coletivas',
        description: 'Receitas testadas durante o acampamento e variações.',
        pinned: false,
        sections: ['conversas', 'links'],
        discovery: 'listed',
        join_policy: 'open',
        membership_default: 'manual',
        write_policy: 'all',
        invite_code: null,
        custom_tabs: [],
      },
      members: [0, 2, 4],
      connectedActivities: [],
      tags: ['culinária', 'fermentação', 'música'],
      links: [
        { url: 'https://example.com/caldo-abobora', title: 'Caldo de abóbora com gengibre', description: 'Receita base do jantar coletivo.' },
        { url: 'https://example.com/fermentados-basicos', title: 'Fermentados básicos', description: 'Guia rápido de kombucha, kefir e chucrute.' },
      ],
      forumPosts: [
        { person: 2, type: 'note', text: 'Vamos centralizar aqui as receitas da semana. Comecei com o caldo de hoje.', time: postTime(0, 12, 5) },
        { person: 4, type: 'tip', text: 'Pra panela grande: ajustar sal só no final, depois de reduzir o caldo.', time: postTime(0, 18, 0) },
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

    for (const link of def.links) {
      const linkId = uuid();
      insertItem.run(
        linkId,
        'link',
        personIds[def.creator],
        JSON.stringify({ url: link.url, title: link.title, description: link.description }),
        now,
        now
      );
      insertEdge.run(uuid(), linkId, nodeId, 'child_of', personIds[def.creator], now);
      nodeLinkCount += 1;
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
    insertEdge.run(uuid(), agroRootPost, nodeIds.hackerspace, 'shared_in', personIds[1], now);
    nodeEdgeCount += 1;
  }

  console.log(`  ${nodeCount} rodas inseridas`);
  console.log(`  ${nodeTagCount} tags conectadas às rodas`);
  console.log(`  ${nodeLinkCount} links em rodas inseridos`);
  console.log(`  ${nodeForumCount} posts de rodas inseridos`);
  console.log(`  ${nodeEdgeCount} edges de rodas criadas`);

  const seedPosts = [
    // Post 0 — Marina, note, 3 dias atrás, ref: atividade "Roda de apresentações"
    { person: 0, type: 'note', text: 'Que roda de apresentações incrível! Tanta gente diversa aqui. Me senti acolhida desde o primeiro minuto.', private: false, time: postTime(3, 17, 30), postedInActivityIdx: 1 },
    // Post 1 — João, moment, 2 dias atrás, ref: atividade "Hack session: sensores"
    { person: 1, type: 'moment', text: 'Primeiro protótipo com ESP32 funcionando! Sensor de umidade do solo lendo dados a cada 5 segundos. Agora falta montar o painel solar.', private: false, time: postTime(2, 16, 45), postedInActivityIdx: 7 },
    // Post 2 — Ana, idea, 2 dias atrás
    { person: 2, type: 'idea', text: 'E se fizéssemos um livro de receitas coletivo do acampamento? Cada dia alguém documenta o que cozinhou.', private: false, time: postTime(2, 12, 0) },
    // Post 3 — Carlos, note, 2 dias atrás, ref: atividade "Oficina de compostagem"
    { person: 3, type: 'note', text: 'Anotações da oficina de compostagem: 3 técnicas — bokashi (fermentação), minhocário (vermicompostagem) e composteira seca. Cada uma tem seu contexto ideal.', private: false, time: postTime(2, 15, 0), postedInActivityIdx: 5 },
    // Post 4 — Gabi, moment, 1 dia atrás, ref: atividade "Bioconstrução: adobe e bambu"
    { person: 4, type: 'moment', text: 'Banco de adobe ficou lindo! Trabalho coletivo é outra coisa. 12 pessoas, 3 horas, e temos um banco que vai durar anos.', private: false, time: postTime(1, 16, 0), postedInActivityIdx: 15 },
    // Post 5 — Dani, announce, hoje, ref: atividade "Dados e território"
    { person: 5, type: 'announce', text: 'Oficina de Dados e Território hoje às 14h no Galpão! Tragam notebook se tiverem. Vamos mapear o sítio no OpenStreetMap juntos.', private: false, time: postTime(0, 9, 30), postedInActivityIdx: 16 },
    // Post 6 — Marina, note, 1 dia atrás
    { person: 0, type: 'note', text: 'Conversa na fogueira ontem me deu muitas ideias sobre integrar sensores com agrofloresta. Preciso encontrar o João pra combinar.', private: false, time: postTime(1, 22, 0) },
    // Post 7 — João, idea, hoje
    { person: 1, type: 'idea', text: 'Ideia: estação meteorológica open source pra ficar no sítio depois do acampamento. ESP32 + painel solar + dados abertos.', private: false, time: postTime(0, 10, 15) },
    // Post 8 — Ana, moment, hoje
    { person: 2, type: 'moment', text: 'Café da manhã hoje: bolo de fubá com goiabada, pão de queijo, e café passado no coador de pano. Cozinha coletiva é amor.', private: false, time: postTime(0, 8, 45) },
    // Post 9 — Carlos, private note (caderno pessoal)
    { person: 3, type: 'note', text: 'Pesquisar mais sobre inoculação de micorrizas em mudas de agrofloresta. O Zé mencionou um artigo ontem.', private: true, time: postTime(1, 21, 0) },
    // Post 10 — Gabi, tip, 2 dias atrás, ref: atividade "Oficina de compostagem"
    { person: 4, type: 'tip', text: 'Dica pra quem vai fazer composteira em casa: não colocar cítricos no minhocário. As minhocas não curtem o pH ácido. Cascas de banana e borra de café são ouro.', private: false, time: postTime(2, 17, 0), postedInActivityIdx: 5 },
    // Post 11 — Dani, note, 1 dia atrás, ref: atividade "Trilha na cachoeira"
    { person: 5, type: 'note', text: 'A trilha até a cachoeira tem 2,3 km. Mapeei o caminho inteiro no OSM com GPS do celular. Quem quiser o arquivo GPX me chama.', private: false, time: postTime(1, 15, 30), postedInActivityIdx: 6 },
    // Post 12 — Marina, question, hoje
    { person: 0, type: 'question', text: 'Alguém trouxe sementes de ora-pro-nóbis? Quero levar muda pra casa. Troco por sementes de moringa.', private: false, time: postTime(0, 7, 30) },
    // Post 13 — João, tip, 1 dia atrás
    { person: 1, type: 'tip', text: 'Pra quem tá com dificuldade de conectar o ESP32: usem o driver CH340, não o CP2102. Link no post fixado da roda de hardware.', private: false, time: postTime(1, 11, 20) },
    // Post 14 — Ana, note, hoje, ref: atividade "Oficina de fermentados"
    { person: 2, type: 'note', text: 'Receita da kombucha do acampamento: 1L de chá verde, 80g de açúcar mascavo, 1 SCOBY. Fermentar 7-10 dias. A Ana Clara tá distribuindo SCOBYs filhotes amanhã!', private: false, time: postTime(0, 11, 0), postedInActivityIdx: 12 },
    // Post 15 — Carlos, idea, hoje
    { person: 3, type: 'idea', text: 'Proposta: montar uma estação de monitoramento de solo aqui no sítio. Umidade, pH, temperatura. Dados abertos pra qualquer pesquisador acessar. Quem topa?', private: false, time: postTime(0, 13, 0) },
    // Post 16 — Marina, private note (caderno pessoal)
    { person: 0, type: 'note', text: 'Lembrar de pegar contato da Gabi. Ela conhece um fornecedor de bambu tratado em Minas. Pode ser bom pro projeto da estufa.', private: true, time: postTime(1, 23, 0) },
    // Post 17 — Gabi, moment, hoje, ref: atividade "Bioconstrução: adobe e bambu"
    { person: 4, type: 'moment', text: 'Turma aprendendo a amarrar bambu com corda de sisal. Técnica simples, firme e bonita. Nenhum prego, nenhum parafuso.', private: false, time: postTime(0, 12, 30), postedInActivityIdx: 15 },
    // Post 18 — Dani, announce, 1 dia atrás
    { person: 5, type: 'announce', text: 'O mapa do sítio tá atualizado no app! Agora com os nomes dos espaços e trilhas. Se acharem erro, me avisem.', private: false, time: postTime(1, 18, 0) },
    // Post 19 — Ana, question, 1 dia atrás
    { person: 2, type: 'question', text: 'Galera da cozinha: amanhã é dia de quê? Pensei em fazer um caldo de abóbora com gengibre pro jantar. Alguém mais quer cozinhar junto?', private: false, time: postTime(1, 19, 30) },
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
    { person: 2, text: 'Também me senti! Que energia boa nesse grupo.', replyTo: 0, time: postTime(3, 18, 15) },
    // Reply to post 2 (Ana's livro de receitas idea)
    { person: 0, text: 'Adoro a ideia! Posso ajudar a organizar. Já tenho a receita do bolo de mandioca da minha avó.', replyTo: 2, time: postTime(2, 13, 0) },
    { person: 3, text: 'Bora! Posso documentar os fermentados que a gente tá fazendo na oficina.', replyTo: 2, time: postTime(2, 14, 30) },
    // Reply to post 3 (Carlos's compostagem notes)
    { person: 4, text: 'Carlos, você pode explicar mais sobre o bokashi? Quero implementar no meu sítio.', replyTo: 3, time: postTime(2, 16, 30) },
    // Reply to post 7 (João's estação meteorológica)
    { person: 5, text: 'Boa! Posso ajudar com a parte de dados abertos e visualização. Já fiz isso com estações pluviométricas.', replyTo: 7, time: postTime(0, 11, 0) },
    // Reply to post 12 (Marina's sementes)
    { person: 3, text: 'Eu trouxe! Tenho umas mudas de ora-pro-nóbis roxa também. Me acha na hora do almoço.', replyTo: 12, time: postTime(0, 8, 0) },
    // Reply to post 15 (Carlos's estação de solo)
    { person: 1, text: 'Topo demais! Tenho uns sensores sobrando. Podemos conectar com a estação meteorológica.', replyTo: 15, time: postTime(0, 13, 30) },
    { person: 0, text: 'Seria ótimo pra acompanhar a agrofloresta aqui. Me inclui.', replyTo: 15, time: postTime(0, 14, 0) },
    // Reply to post 19 (Ana's cozinha)
    { person: 0, text: 'Caldo de abóbora com gengibre é perfeito! Eu ajudo. Pode contar comigo das 17h.', replyTo: 19, time: postTime(1, 20, 0) },
    { person: 4, text: 'Tenho umas ervas frescas que peguei na horta. Levo pra vocês.', replyTo: 19, time: postTime(1, 20, 30) },
    // Reply to post 14 (Ana's kombucha)
    { person: 5, text: 'Quero um SCOBY! Nunca fiz kombucha mas sempre quis. Amanhã passo lá.', replyTo: 14, time: postTime(0, 12, 0) },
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
    { postIdx: 0, targetId: activityIds[1], person: 0 },
    // Post 1 (João) → atividade "Hack session: sensores" (index 7)
    { postIdx: 1, targetId: activityIds[7], person: 1 },
    // Post 3 (Carlos) → atividade "Oficina de compostagem" (index 5)
    { postIdx: 3, targetId: activityIds[5], person: 3 },
    // Post 4 (Gabi) → atividade "Bioconstrução: adobe e bambu" (index 15)
    { postIdx: 4, targetId: activityIds[15], person: 4 },
    // Post 5 (Dani) → atividade "Dados e território" (index 16)
    { postIdx: 5, targetId: activityIds[16], person: 5 },
    // Post 6 (Marina) → person João (index 1)
    { postIdx: 6, targetId: personIds[1], person: 0 },
    // Post 7 (João) → tag "dados abertos"
    { postIdx: 7, targetId: `tag-${normalizeTag('dados abertos')}`, person: 1 },
    // Post 8 (Ana) → space "Cozinha"
    { postIdx: 8, targetId: spaceMap['Cozinha'], person: 2 },
    // Post 10 (Gabi) → atividade "Oficina de compostagem" (index 5) + tag "compostagem"
    { postIdx: 10, targetId: activityIds[5], person: 4 },
    { postIdx: 10, targetId: `tag-${normalizeTag('compostagem')}`, person: 4 },
    // Post 11 (Dani) → atividade "Trilha na cachoeira" (index 6) + tag "cartografia"
    { postIdx: 11, targetId: activityIds[6], person: 5 },
    { postIdx: 11, targetId: `tag-${normalizeTag('cartografia')}`, person: 5 },
    // Post 14 (Ana) → atividade "Oficina de fermentados" (index 12) + tag "fermentação"
    { postIdx: 14, targetId: activityIds[12], person: 2 },
    { postIdx: 14, targetId: `tag-${normalizeTag('fermentação')}`, person: 2 },
    // Post 15 (Carlos) → tag "sensores" + tag "dados abertos"
    { postIdx: 15, targetId: `tag-${normalizeTag('sensores')}`, person: 3 },
    { postIdx: 15, targetId: `tag-${normalizeTag('dados abertos')}`, person: 3 },
    // Post 17 (Gabi) → atividade "Bioconstrução: adobe e bambu" (index 15) + tag "bioconstrução"
    { postIdx: 17, targetId: activityIds[15], person: 4 },
    { postIdx: 17, targetId: `tag-${normalizeTag('bioconstrução')}`, person: 4 },
  ];

  for (const sr of seedRefs) {
    insertEdge.run(uuid(), postIds[sr.postIdx], sr.targetId, 'references', personIds[sr.person], now);
  }
  console.log(`  ${seedRefs.length} references criados`);

  // ── Mensagens de chat ──
  const seedMessages = [
    // Marina ↔ João (sobre sensores + agrofloresta)
    { from: 0, to: 1, text: 'Oi João! Vi teu post sobre o ESP32. Queria conversar sobre usar sensores na agrofloresta aqui do sítio.', time: postTime(1, 10, 0) },
    { from: 1, to: 0, text: 'Opa Marina! Tava querendo te achar justamente. Tenho uns sensores de umidade sobrando. Podemos testar amanhã?', time: postTime(1, 10, 15) },
    { from: 0, to: 1, text: 'Perfeito! Depois do café a gente se encontra no Galpão?', time: postTime(1, 10, 20) },
    { from: 1, to: 0, text: 'Fechou. Levo o notebook e os componentes.', time: postTime(1, 10, 25) },
    // Marina ↔ Gabi (sobre bambu)
    { from: 0, to: 4, text: 'Gabi, adorei a oficina de bioconstrução! Queria te perguntar sobre aquele fornecedor de bambu que você mencionou.', time: postTime(1, 17, 0) },
    { from: 4, to: 0, text: 'Oi! É o Seu Zeca, de Ouro Preto. Ele trata o bambu com ácido pirolenhoso, fica ótimo. Te passo o contato.', time: postTime(1, 17, 30) },
    // João ↔ Dani (sobre dados abertos)
    { from: 1, to: 5, text: 'Dani, vi que você mapeou a trilha no OSM. Quer juntar com o projeto da estação meteorológica? Dados de clima + mapa do território.', time: postTime(0, 11, 30) },
    { from: 5, to: 1, text: 'Sim! A gente pode fazer um painel com os dados de sensores + mapa. Tenho experiência com Leaflet. Vamos combinar.', time: postTime(0, 11, 45) },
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
