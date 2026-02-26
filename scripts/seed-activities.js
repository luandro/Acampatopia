import Database from 'better-sqlite3';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { Days, DayLabels } from '../shared/types.js';
import { normalizeTag } from '../shared/normalize.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'server', 'lablab.db');

if (!process.argv.includes('--force')) {
  console.log('⚠️  Este script apaga e recria dados de seed no banco.');
  console.log('   Use --force para confirmar.');
  process.exit(1);
}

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

// ── Atividades (27, distribuídas em 7 dias dinâmicos) ──
// Days[0..6] = 3 dias antes de hoje, hoje, 3 dias depois
const activities = [
  // Dia 0 (3 dias atrás)
  { day: Days[0], time_start: '14:00', time_end: '16:00', title: 'Chegada e acolhimento', desc: 'Recepção dos participantes. Conheça o espaço e as pessoas.', space: 'Entrada' },
  { day: Days[0], time_start: '16:30', time_end: '18:00', title: 'Roda de apresentações', desc: 'Cada pessoa compartilha quem é e o que traz. Sem pressa.', space: 'Gramado' },
  { day: Days[0], time_start: '19:00', time_end: '21:00', title: 'Jantar coletivo + fogueira', desc: 'Primeiro jantar juntos. Cozinha coletiva e depois fogueira pra quem quiser.', space: 'Cozinha' },

  // Dia 1 (2 dias atrás)
  { day: Days[1], time_start: '07:00', time_end: '08:00', title: 'Yoga ao nascer do sol', desc: 'Prática leve, aberta a todos os níveis. Tragam esteira se tiverem.', space: 'Gramado' },
  { day: Days[1], time_start: '09:30', time_end: '10:30', title: 'Café coletivo', desc: 'Café da manhã colaborativo. Cada dia um grupo diferente prepara.', space: 'Cozinha' },
  { day: Days[1], time_start: '10:30', time_end: '12:30', title: 'Oficina de compostagem', desc: 'Tipos de composteira, bokashi, minhocário. Mão na massa. Traz roupa que pode sujar.', space: 'Galpão' },
  { day: Days[1], time_start: '14:00', time_end: '17:00', title: 'Trilha na cachoeira', desc: 'Encontro na entrada principal. Trazer água e protetor solar. Caminhada de ~40 min até a cachoeira.', space: 'Entrada' },
  { day: Days[1], time_start: '16:00', time_end: '18:00', title: 'Hack session: sensores', desc: 'Arduino + ESP32 + sensores de umidade e temperatura. Traga seu notebook.', space: 'Galpão' },
  { day: Days[1], time_start: '19:00', time_end: '22:00', title: 'Jantar + roda de histórias', desc: 'Cada pessoa traz uma história curta — pessoal, local, inventada. Sem julgamento, só escuta.', space: 'Área do fogo' },

  // Dia 2 (ontem)
  { day: Days[2], time_start: '07:00', time_end: '08:00', title: 'Meditação guiada', desc: 'Prática de atenção plena e respiração. 30 minutos sentados, depois caminhada lenta.', space: 'Gramado' },
  { day: Days[2], time_start: '09:30', time_end: '10:30', title: 'Café coletivo', desc: 'Café da manhã colaborativo.', space: 'Cozinha' },
  { day: Days[2], time_start: '10:30', time_end: '12:30', title: 'Plantio coletivo', desc: 'Vamos plantar mudas na agrofloresta do sítio. Luvas e ferramentas no galpão.', space: 'Entrada' },
  { day: Days[2], time_start: '14:00', time_end: '16:00', title: 'Oficina de fermentados', desc: 'Kombucha, kefir, chucrute. Teoria e prática. Receitas pra levar pra casa.', space: 'Cozinha' },
  { day: Days[2], time_start: '19:00', time_end: '22:00', title: 'Sarau aberto', desc: 'Música, poesia, performance. Tudo vale. Inscrições na hora.', space: 'Área do fogo' },

  // Dia 3 (hoje)
  { day: Days[3], time_start: '09:30', time_end: '10:30', title: 'Café coletivo', desc: 'Café da manhã colaborativo.', space: 'Cozinha' },
  { day: Days[3], time_start: '10:30', time_end: '12:30', title: 'Bioconstrução: adobe e bambu', desc: 'Técnicas de construção natural. Vamos construir um banco de adobe juntos.', space: 'Galpão' },
  { day: Days[3], time_start: '14:00', time_end: '16:00', title: 'Dados e território', desc: 'Como usar dados abertos pra mapear e defender territórios. Leve notebook.', space: 'Galpão' },
  { day: Days[3], time_start: '19:00', time_end: '21:00', title: 'Roda de violão', desc: 'Traga seu instrumento ou só a voz. Repertório livre.', space: 'Área do fogo' },

  // Dia 4 (amanhã)
  { day: Days[4], time_start: '07:00', time_end: '08:00', title: 'Yoga ao nascer do sol', desc: 'Prática leve. Esteira no gramado.', space: 'Gramado' },
  { day: Days[4], time_start: '10:30', time_end: '12:30', title: 'Rádio livre: montar transmissor', desc: 'Vamos montar um transmissor FM de baixa potência. Solda e eletrônica básica.', space: 'Galpão' },
  { day: Days[4], time_start: '14:00', time_end: '16:00', title: 'Sementes crioulas', desc: 'Identificação, troca e conservação de sementes tradicionais.', space: 'Gramado' },
  { day: Days[4], time_start: '19:00', time_end: '21:00', title: 'Cine ao ar livre', desc: 'Filme-documentário + debate depois. Pipoca incluída.', space: 'Área do fogo' },

  // Dia 5 (depois de amanhã)
  { day: Days[5], time_start: '10:30', time_end: '12:30', title: 'Mapas coletivos', desc: 'Mapeamento participativo do território usando OpenStreetMap.', space: 'Galpão' },
  { day: Days[5], time_start: '14:00', time_end: '16:00', title: 'Roda de saberes', desc: 'Cada pessoa ensina algo em 15 minutos. Desde receita de bolo até soldar placa.', space: 'Gramado' },
  { day: Days[5], time_start: '19:00', time_end: '21:00', title: 'Festa de encerramento', desc: 'Jantar especial, música, e muita gratidão.', space: 'Cozinha' },

  // Dia 6 (3 dias depois)
  { day: Days[6], time_start: '09:00', time_end: '11:00', title: 'Café + despedidas', desc: 'Último café juntos. Compartilhar aprendizados e combinar próximos passos.', space: 'Cozinha' },
  { day: Days[6], time_start: '11:00', time_end: '14:00', title: 'Mutirão de limpeza', desc: 'Deixar o espaço melhor do que encontramos. Muitas mãos, trabalho leve.', space: 'Entrada' },
];

// Mapa de interesses por pessoa (índices das atividades)
// Cada pessoa se interessa por ~6-10 atividades espalhadas
const interestMap = [
  // Marina (agro, fermentação, sementes) → compostagem, plantio, fermentados, sementes, trilha, cafés
  [0, 3, 4, 5, 6, 11, 12, 20, 25],
  // João (tech, sensores, dados) → hack session, dados, rádio, mapas, roda saberes, cafés
  [1, 4, 7, 16, 19, 22, 23],
  // Ana (culinária, bio, música) → jantar, compostagem, fermentados, sarau, bioconstrução, violão, festa
  [2, 4, 5, 12, 13, 15, 17, 24],
  // Carlos (bio, compostagem) → yoga, compostagem, plantio, sementes, cafés
  [3, 4, 5, 9, 11, 20, 25],
  // Gabi (bioconstrução, marcenaria) → bioconstrução, plantio, mutirão, roda saberes
  [0, 11, 15, 23, 26],
  // Dani (cartografia, dados) → dados, mapas, hack session, roda saberes, sementes
  [7, 16, 19, 22, 23],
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

const seed = db.transaction(() => {
  // Limpar seed anterior (para re-runs) — só dados criados pelo seed
  db.prepare(`DELETE FROM edges WHERE relation = 'located_at' AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM edges WHERE relation = 'interested_in' AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM edges WHERE relation = 'references' AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM edges WHERE relation = 'reply_to' AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM items WHERE type = 'activity' AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM items WHERE type = 'space' AND creator_id = 'seed'`).run();
  db.prepare(`DELETE FROM items WHERE type = 'tag' AND creator_id = 'seed'`).run();

  // Limpar pessoas de teste anteriores (só as do seed, não as reais)
  for (const tp of testPeople) {
    const row = db.prepare(`SELECT person_id FROM passphrases WHERE word1 = ? AND word2 = ?`).get(tp.passphrase[0], tp.passphrase[1]);
    if (row?.person_id) {
      // Limpar edges e posts dessa pessoa de teste
      db.prepare(`DELETE FROM edges WHERE source_id = ? AND relation = 'interested_in'`).run(row.person_id);
      db.prepare(`DELETE FROM edges WHERE creator_id = ? AND relation IN ('reply_to', 'references')`).run(row.person_id);
      db.prepare(`DELETE FROM items WHERE creator_id = ? AND type = 'post'`).run(row.person_id);
      db.prepare(`DELETE FROM items WHERE id = ?`).run(row.person_id);
      db.prepare(`UPDATE passphrases SET person_id = NULL WHERE word1 = ? AND word2 = ?`).run(tp.passphrase[0], tp.passphrase[1]);
    }
  }

  // ── Criar pessoas de teste ──
  const personIds = [];
  for (const tp of testPeople) {
    const personId = uuid();
    personIds.push(personId);
    insertItem.run(personId, 'person', personId, JSON.stringify(tp.content), now, now);
    linkPassphrase.run(personId, tp.passphrase[0], tp.passphrase[1]);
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
    insertItem.run(id, 'activity', SEED_CREATOR, JSON.stringify(content), now, now);

    if (spaceId) {
      insertEdge.run(uuid(), id, spaceId, 'located_at', SEED_CREATOR, now);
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

  // ── Posts do mural (Registros) ──
  // Gerar timestamps espaçados nos últimos dias
  const postTime = (daysAgo, hour, min = 0) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, min, 0, 0);
    return d.toISOString();
  };

  const seedPosts = [
    // Post 0 — Marina, note, 3 dias atrás, ref: atividade "Roda de apresentações"
    { person: 0, type: 'note', text: 'Que roda de apresentações incrível! Tanta gente diversa aqui. Me senti acolhida desde o primeiro minuto.', private: false, time: postTime(3, 17, 30) },
    // Post 1 — João, moment, 2 dias atrás, ref: atividade "Hack session: sensores"
    { person: 1, type: 'moment', text: 'Primeiro protótipo com ESP32 funcionando! Sensor de umidade do solo lendo dados a cada 5 segundos. Agora falta montar o painel solar.', private: false, time: postTime(2, 16, 45) },
    // Post 2 — Ana, idea, 2 dias atrás
    { person: 2, type: 'idea', text: 'E se fizéssemos um livro de receitas coletivo do acampamento? Cada dia alguém documenta o que cozinhou.', private: false, time: postTime(2, 12, 0) },
    // Post 3 — Carlos, note, 2 dias atrás, ref: atividade "Oficina de compostagem"
    { person: 3, type: 'note', text: 'Anotações da oficina de compostagem: 3 técnicas — bokashi (fermentação), minhocário (vermicompostagem) e composteira seca. Cada uma tem seu contexto ideal.', private: false, time: postTime(2, 15, 0) },
    // Post 4 — Gabi, moment, 1 dia atrás, ref: atividade "Bioconstrução: adobe e bambu"
    { person: 4, type: 'moment', text: 'Banco de adobe ficou lindo! Trabalho coletivo é outra coisa. 12 pessoas, 3 horas, e temos um banco que vai durar anos.', private: false, time: postTime(1, 16, 0) },
    // Post 5 — Dani, announce, hoje, ref: atividade "Dados e território"
    { person: 5, type: 'announce', text: 'Oficina de Dados e Território hoje às 14h no Galpão! Tragam notebook se tiverem. Vamos mapear o sítio no OpenStreetMap juntos.', private: false, time: postTime(0, 9, 30) },
    // Post 6 — Marina, note, 1 dia atrás
    { person: 0, type: 'note', text: 'Conversa na fogueira ontem me deu muitas ideias sobre integrar sensores com agrofloresta. Preciso encontrar o João pra combinar.', private: false, time: postTime(1, 22, 0) },
    // Post 7 — João, idea, hoje
    { person: 1, type: 'idea', text: 'Ideia: estação meteorológica open source pra ficar no sítio depois do acampamento. ESP32 + painel solar + dados abertos.', private: false, time: postTime(0, 10, 15) },
    // Post 8 — Ana, moment, hoje
    { person: 2, type: 'moment', text: 'Café da manhã hoje: bolo de fubá com goiabada, pão de queijo, e café passado no coador de pano. Cozinha coletiva é amor.', private: false, time: postTime(0, 8, 45) },
    // Post 9 — Carlos, private note (caderno pessoal)
    { person: 3, type: 'note', text: 'Pesquisar mais sobre inoculação de micorrizas em mudas de agrofloresta. O Zé mencionou um artigo ontem.', private: true, time: postTime(1, 21, 0) },
  ];

  const postIds = [];
  for (const sp of seedPosts) {
    const postId = uuid();
    postIds.push(postId);
    const content = {
      text: sp.text,
      post_type: sp.type,
      is_private: sp.private,
    };
    // Posts seed: creator_id = pessoa de teste, mas seed flag via SEED_CREATOR para cleanup
    insertItem.run(postId, 'post', personIds[sp.person], JSON.stringify(content), sp.time, sp.time);
  }
  console.log(`  ${seedPosts.length} posts de mural criados`);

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
  ];

  const replyIds = [];
  for (const sr of seedReplies) {
    const replyId = uuid();
    replyIds.push(replyId);
    const content = {
      text: sr.text,
      post_type: 'note',
      is_private: false,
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
  ];

  for (const sr of seedRefs) {
    insertEdge.run(uuid(), postIds[sr.postIdx], sr.targetId, 'references', personIds[sr.person], now);
  }
  console.log(`  ${seedRefs.length} references criados`);
});

seed();

console.log('\nSeed concluído!');
console.log(`\nSemana: ${Days.map((d, i) => `${DayLabels[d].short} ${DayLabels[d].num}${i === 3 ? ' (hoje)' : ''}`).join(' · ')}`);
console.log('\nContas de teste:');
for (const tp of testPeople) {
  console.log(`  ${tp.passphrase[0]} · ${tp.passphrase[1]}  →  ${tp.content.name}`);
}

db.close();
