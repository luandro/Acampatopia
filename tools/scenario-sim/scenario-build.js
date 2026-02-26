#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import {
  DEFAULT_SCENARIO_BASE,
  ensureDir,
  makeRunId,
  parseArgs,
  parseBool,
  parseCsvNumbers,
  parseIntStrict,
  parseNum,
  mulberry32,
  poissonTruncated,
  randChoice,
  randInt,
  sampleWithoutReplacement,
  setTimeOnDate,
  startOfLocalDayIso,
  dayKeyFromDate,
  slugify,
  weightedChoice,
  writeJson,
} from './common.js';
import { getPreset } from './presets.js';
import { takePassphrases } from './passphrases.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const SPACE_TEMPLATES = [
  { name: 'Terreiro', size: 'lg', x: 120, y: 80, description: 'Area aberta grande para rodas e praticas' },
  { name: 'Galpao', size: 'md', x: 280, y: 90, description: 'Oficinas tecnicas, ferramentas e mutiroes' },
  { name: 'Cozinha', size: 'md', x: 180, y: 170, description: 'Cozinha coletiva e experimentos de fermentacao' },
  { name: 'Bosque', size: 'sm', x: 90, y: 230, description: 'Encontros menores, meditacao e conversa' },
  { name: 'Fogueira', size: 'sm', x: 260, y: 250, description: 'Noite, sarau, historias e bate papo' },
  { name: 'Entrada', size: 'sm', x: 40, y: 150, description: 'Ponto de encontro e saida para trilhas' },
  { name: 'Horta', size: 'sm', x: 330, y: 170, description: 'Agrofloresta, plantio, compostagem' },
];

const FIRST_NAMES = ['Ana', 'Joao', 'Marina', 'Carlos', 'Lia', 'Pedro', 'Aline', 'Rafa', 'Dani', 'Iara', 'Caio', 'Bia', 'Tainara', 'Nina', 'Luiz', 'Maya', 'Igor', 'Paula', 'Gabi', 'Yuri'];
const LAST_NAMES = ['Silva', 'Souza', 'Rocha', 'Santos', 'Almeida', 'Pereira', 'Oliveira', 'Costa', 'Moura', 'Lima', 'Ferreira', 'Barbosa', 'Teixeira', 'Melo', 'Nogueira'];
const TAG_WORDS = ['agroecologia', 'permacultura', 'dados', 'mapas', 'radio', 'cozinha', 'fermentacao', 'sementes', 'mutirao', 'madeira', 'bambu', 'argila', 'arduino', 'esp32', 'energia', 'agua', 'residuos', 'compostagem', 'openstreetmap', 'territorio', 'musica', 'sarau', 'poesia', 'cartografia', 'solda', 'hacklab', 'bioconstrucao', 'cultivo', 'educacao', 'saude', 'fitoterapia', 'trilhas', 'video', 'audio', 'documentacao', 'biblioteca', 'comunidade', 'cuidados', 'facilitacao', 'governanca'];
const NODE_EMOJIS = ['🔥', '🌱', '🛠️', '📡', '🗺️', '🍲', '🎶', '📚', '🧪', '🪵', '🧵', '🌀'];
const NODE_TITLES = ['Radio livre', 'Mutirao de cozinha', 'Mapeamento do sitio', 'Grupo de compostagem', 'Roda de musica', 'Cuidado e saude', 'Documentacao coletiva', 'Bioconstrucao', 'Energia e sensores', 'Sementes crioulas'];
const ACTIVITY_WORDS = [
  ['Roda', 'de', 'apresentacoes'],
  ['Oficina', 'de', 'compostagem'],
  ['Mutirao', 'de', 'cozinha'],
  ['Pratica', 'de', 'escuta'],
  ['Mapa', 'coletivo', 'do', 'territorio'],
  ['Laboratorio', 'de', 'sensores'],
  ['Troca', 'de', 'sementes'],
  ['Bioconstrucao', 'com', 'bambu'],
  ['Roda', 'de', 'cuidados'],
  ['Sarau', 'aberto'],
  ['Radio', 'livre'],
  ['OpenStreetMap', 'na', 'pratica'],
  ['Trilha', 'e', 'observacao'],
  ['Agua', 'e', 'infraestrutura'],
  ['Planejamento', 'do', 'dia'],
];
const POST_PHRASES = [
  'anotei varios pontos', 'ideia boa para seguir depois', 'isso aqui merece virar roda',
  'muito potente a conversa de hoje', 'precisamos registrar melhor', 'deu vontade de testar de novo',
  'funcionou bem com o grupo', 'tem algo aqui para aprofundar', 'vale puxar continuidade amanha',
  'fica a pergunta para quem topar'
];
const MESSAGE_PHRASES = [
  'onde voce ta?', 'vai colar agora?', 'to saindo do galpao', 'traz o caderno por favor',
  'vamos fechar isso depois da janta?', 'to na cozinha', 'partiu fogueira?', 'manda local',
  'boa, encontrei aqui', 'chego em 10 min', 'topa puxar uma roda curta?', 'depois me chama'
];

function usage() {
  console.log(`Usage: node tools/scenario-sim/scenario-build.js [options]\n\n` +
    `  --profile=stress|projected|custom\n` +
    `  --output-dir=/path/to/scenario-dir\n` +
    `  --rng-seed=42\n` +
    `  --days=5 --people-total=200 --daily-attendance=100,130,160,200,200\n`);
}

function buildConfig(args) {
  const profile = args.profile || 'stress';
  const base = profile === 'custom' ? getPreset('stress') : getPreset(profile);
  base.profile = profile;

  if (args['people-total'] !== undefined) base.peopleTotal = parseIntStrict(args['people-total'], base.peopleTotal);
  if (args.days !== undefined) base.days = parseIntStrict(args.days, base.days);
  if (args['daily-attendance'] !== undefined) base.dailyAttendance = parseCsvNumbers(args['daily-attendance']);
  if (args.spaces !== undefined) base.spaces = parseIntStrict(args.spaces, base.spaces);
  if (args['slot-fill-rate'] !== undefined) base.slotFillRate = parseNum(args['slot-fill-rate'], base.slotFillRate);
  if (args['gap-rate'] !== undefined) base.gapRate = parseNum(args['gap-rate'], base.gapRate);
  if (args['posts-per-active-person-per-day'] !== undefined) base.postsPerActivePersonPerDay = parseNum(args['posts-per-active-person-per-day'], base.postsPerActivePersonPerDay);
  if (args['public-post-ratio'] !== undefined) base.publicPostRatio = parseNum(args['public-post-ratio'], base.publicPostRatio);
  if (args['reply-max'] !== undefined) base.replyMax = parseIntStrict(args['reply-max'], base.replyMax);
  if (args['reply-mean'] !== undefined) base.replyMean = parseNum(args['reply-mean'], base.replyMean);
  if (args['references-per-root-mean'] !== undefined) base.referencesPerRootMean = parseNum(args['references-per-root-mean'], base.referencesPerRootMean);
  if (args['chat-peers-per-person'] !== undefined) base.chatPeersPerPerson = parseIntStrict(args['chat-peers-per-person'], base.chatPeersPerPerson);
  if (args['messages-per-conversation-mean'] !== undefined) base.messagesPerConversationMean = parseNum(args['messages-per-conversation-mean'], base.messagesPerConversationMean);
  if (args['tags-total'] !== undefined) base.tagsTotal = parseIntStrict(args['tags-total'], base.tagsTotal);
  if (args['tags-per-person-mean'] !== undefined) base.tagsPerPersonMean = parseNum(args['tags-per-person-mean'], base.tagsPerPersonMean);
  if (args['activity-interests-per-active-person-per-day-mean'] !== undefined) base.activityInterestsPerActivePersonPerDayMean = parseNum(args['activity-interests-per-active-person-per-day-mean'], base.activityInterestsPerActivePersonPerDayMean);
  if (args['nodes-total'] !== undefined) base.nodesTotal = parseIntStrict(args['nodes-total'], base.nodesTotal);
  if (args['with-nodes'] !== undefined) base.withNodes = parseBool(args['with-nodes'], base.withNodes);
  if (args['with-posted-in'] !== undefined) base.withPostedIn = parseBool(args['with-posted-in'], base.withPostedIn);

  base.rngSeed = parseIntStrict(args['rng-seed'], 42);
  base.startDateIso = args['start-date'] || startOfLocalDayIso();

  if (!Array.isArray(base.dailyAttendance)) {
    base.dailyAttendance = Array.from({ length: base.days }, (_, i) => Math.min(base.peopleTotal, 100 + i * 20));
  }
  if (base.dailyAttendance.length !== base.days) {
    throw new Error(`dailyAttendance length (${base.dailyAttendance.length}) must equal days (${base.days})`);
  }
  if (base.dailyAttendance.some(n => n < 0 || n > base.peopleTotal)) {
    throw new Error('dailyAttendance values must be within 0..peopleTotal');
  }
  if (base.spaces < 1 || base.spaces > SPACE_TEMPLATES.length) {
    throw new Error(`spaces must be between 1 and ${SPACE_TEMPLATES.length}`);
  }
  if (base.days < 1 || base.days > 14) throw new Error('days must be between 1 and 14');

  return base;
}

function createIdFactory({ seedPrefix, simPrefix, opPrefix }) {
  const c = { baseItem: 0, baseEdge: 0, dynItem: 0, dynEdge: 0, op: 0 };
  return {
    baseItem(kind) { c.baseItem += 1; return `${seedPrefix}item:${kind}:${c.baseItem}`; },
    baseEdge(kind) { c.baseEdge += 1; return `${seedPrefix}edge:${kind}:${c.baseEdge}`; },
    dynItem(kind) { c.dynItem += 1; return `${simPrefix}item:${kind}:${c.dynItem}`; },
    dynEdge(kind) { c.dynEdge += 1; return `${simPrefix}edge:${kind}:${c.dynEdge}`; },
    op(kind) { c.op += 1; return `${opPrefix}${kind}:${c.op}`; },
    counters() { return { ...c }; },
  };
}

function buildPeople(config, rng, ids) {
  const passphrases = takePassphrases(config.peopleTotal);
  const people = [];
  const baseItems = [];
  for (let i = 0; i < config.peopleTotal; i++) {
    const personId = ids.baseItem('person');
    const name = `${randChoice(rng, FIRST_NAMES)} ${randChoice(rng, LAST_NAMES)} ${String(i + 1).padStart(3, '0')}`;
    const content = {
      name,
      bio: `Pessoa participante do evento. Interesses em ${randChoice(rng, TAG_WORDS)}, ${randChoice(rng, TAG_WORDS)} e ${randChoice(rng, TAG_WORDS)}.`,
      photo_uri: null,
      contacts: { email: '', phone: '', links: [] },
    };
    baseItems.push({ id: personId, type: 'person', creator_id: personId, content, created_at: config.startDateIso, updated_at: config.startDateIso });
    people.push({
      idx: i,
      person_id: personId,
      token: personId,
      passphrase: passphrases[i],
      name,
    });
  }
  return { people, baseItems };
}

function buildTags(config, ids) {
  const tags = [];
  const baseItems = [];
  for (let i = 0; i < config.tagsTotal; i++) {
    const a = TAG_WORDS[i % TAG_WORDS.length];
    const b = TAG_WORDS[(i * 7 + 3) % TAG_WORDS.length];
    const name = i < TAG_WORDS.length ? a : `${a}-${b}-${(i % 5) + 1}`;
    const id = `${ids.baseItem('tag')}:${slugify(name)}`;
    tags.push({ id, name });
    baseItems.push({ id, type: 'tag', creator_id: 'seed', content: { name }, created_at: config.startDateIso, updated_at: config.startDateIso });
  }
  return { tags, baseItems };
}

function buildSpaces(config, ids) {
  const spaces = SPACE_TEMPLATES.slice(0, config.spaces).map((sp, i) => ({
    ...sp,
    id: ids.baseItem('space'),
    capacity: sp.size === 'lg' ? 120 : sp.size === 'md' ? 60 : 30,
    idx: i,
  }));
  const baseItems = spaces.map(sp => ({
    id: sp.id,
    type: 'space',
    creator_id: 'seed',
    content: { name: sp.name, x: sp.x, y: sp.y, description: sp.description, capacity: sp.capacity },
    created_at: config.startDateIso,
    updated_at: config.startDateIso,
  }));
  return { spaces, baseItems };
}

function buildDays(config) {
  const start = new Date(config.startDateIso);
  start.setHours(0, 0, 0, 0);
  return Array.from({ length: config.days }, (_, i) => {
    const date = new Date(start.getTime() + i * DAY_MS);
    return {
      dayIndex: i,
      dateIso: date.toISOString(),
      dayKey: dayKeyFromDate(date),
      startMs: date.getTime(),
      label: `day${i + 1}`,
    };
  });
}

function makeActivityTitle(rng) {
  const words = randChoice(rng, ACTIVITY_WORDS);
  return words.join(' ');
}

function buildActivities(config, rng, ids, days, spaces) {
  const baseItems = [];
  const baseEdges = [];
  const activitiesByDay = days.map(() => []);
  const sizeBias = { lg: 0.10, md: 0.03, sm: -0.08 };

  for (const day of days) {
    for (const sp of spaces) {
      for (let slotIndex = 0; slotIndex < config.scheduleSlots.length; slotIndex++) {
        const [timeStart, timeEnd] = config.scheduleSlots[slotIndex];
        const fill = Math.max(0, Math.min(1, config.slotFillRate + (sizeBias[sp.size] ?? 0)));
        if (rng() > fill) continue;
        if (rng() < config.gapRate * (sp.size === 'sm' ? 1.2 : 0.8)) continue;

        const id = ids.baseItem('activity');
        const title = makeActivityTitle(rng);
        const content = {
          title,
          description: `${title}. Espaco para troca pratica e registro coletivo.`,
          time_start: timeStart,
          time_end: timeEnd,
          space_id: sp.id,
          day: day.dayKey,
        };
        baseItems.push({ id, type: 'activity', creator_id: 'seed', content, created_at: day.dateIso, updated_at: day.dateIso });
        baseEdges.push({ id: ids.baseEdge('located_at'), source_id: id, target_id: sp.id, relation: 'located_at', creator_id: 'seed', position: 0, created_at: day.dateIso });
        activitiesByDay[day.dayIndex].push({ id, title, space_id: sp.id, dayIndex: day.dayIndex, dayKey: day.dayKey, slotIndex, time_start: timeStart, time_end: timeEnd });
      }
    }
  }

  return { baseItems, baseEdges, activitiesByDay };
}

function buildNodes(config, rng, ids, days, activitiesByDay) {
  if (!config.withNodes) return { baseItems: [], baseEdges: [], nodes: [] };
  const baseItems = [];
  const baseEdges = [];
  const nodes = [];
  for (let i = 0; i < config.nodesTotal; i++) {
    const title = `${randChoice(rng, NODE_TITLES)} ${String(i + 1).padStart(2, '0')}`;
    const id = ids.baseItem('node');
    nodes.push({ id, title });
    baseItems.push({
      id,
      type: 'node',
      creator_id: 'seed',
      content: { emoji: randChoice(rng, NODE_EMOJIS), title, description: `Roda/espaco emergente: ${title}.`, access: 'open' },
      created_at: days[0].dateIso,
      updated_at: days[0].dateIso,
    });
  }

  const allActivities = activitiesByDay.flat();
  for (const node of nodes) {
    const count = Math.min(allActivities.length, Math.max(1, poissonTruncated(rng, 2.2, 1, 6)));
    const picks = sampleWithoutReplacement(rng, allActivities, count);
    for (const act of picks) {
      baseEdges.push({ id: ids.baseEdge('connected_to'), source_id: node.id, target_id: act.id, relation: 'connected_to', creator_id: 'seed', position: 0, created_at: days[act.dayIndex].dateIso });
    }
  }

  return { baseItems, baseEdges, nodes };
}

function buildBaseRelations(config, rng, ids, days, people, tags, nodes) {
  const baseEdges = [];
  for (const p of people) {
    const tagCount = Math.min(tags.length, Math.max(1, poissonTruncated(rng, config.tagsPerPersonMean, 1, 15)));
    for (const tag of sampleWithoutReplacement(rng, tags, tagCount)) {
      baseEdges.push({ id: ids.baseEdge('person_tag_interest'), source_id: p.person_id, target_id: tag.id, relation: 'interested_in', creator_id: p.person_id, position: 0, created_at: days[0].dateIso });
    }
  }

  if (nodes.length) {
    for (const p of people) {
      const followCount = poissonTruncated(rng, 1.2, 0, 4);
      const memberCount = poissonTruncated(rng, 0.8, 0, 3);
      for (const n of sampleWithoutReplacement(rng, nodes, Math.min(nodes.length, followCount))) {
        baseEdges.push({ id: ids.baseEdge('following'), source_id: p.person_id, target_id: n.id, relation: 'following', creator_id: p.person_id, position: 0, created_at: days[0].dateIso });
      }
      for (const n of sampleWithoutReplacement(rng, nodes, Math.min(nodes.length, memberCount))) {
        baseEdges.push({ id: ids.baseEdge('member_of'), source_id: p.person_id, target_id: n.id, relation: 'member_of', creator_id: p.person_id, position: 0, created_at: days[0].dateIso });
      }
      if (rng() < 0.04 && nodes.length > 0) {
        const n = randChoice(rng, nodes);
        baseEdges.push({ id: ids.baseEdge('admin_of'), source_id: p.person_id, target_id: n.id, relation: 'admin_of', creator_id: p.person_id, position: 0, created_at: days[0].dateIso });
      }
      if (rng() < 0.07 && nodes.length > 0) {
        const n = randChoice(rng, nodes);
        baseEdges.push({ id: ids.baseEdge('pending_member_of'), source_id: p.person_id, target_id: n.id, relation: 'pending_member_of', creator_id: p.person_id, position: 0, created_at: days[0].dateIso });
      }
    }
  }

  return { baseEdges };
}

function buildConversationPairs(config, rng, people) {
  const targetDegree = config.chatPeersPerPerson;
  const n = people.length;
  const degrees = Array(n).fill(0);
  const pairs = [];
  const seen = new Set();
  const attempts = n * targetDegree * 20;

  for (let t = 0; t < attempts; t++) {
    const i = randInt(rng, 0, n - 1);
    const j = randInt(rng, 0, n - 1);
    if (i === j) continue;
    const a = Math.min(i, j);
    const b = Math.max(i, j);
    if (degrees[a] >= targetDegree && degrees[b] >= targetDegree) continue;
    const key = `${a}:${b}`;
    if (seen.has(key)) continue;
    if (degrees[a] >= targetDegree || degrees[b] >= targetDegree) {
      if (rng() < 0.75) continue;
    }
    seen.add(key);
    degrees[a]++;
    degrees[b]++;
    pairs.push({ aIndex: a, bIndex: b, aId: people[a].person_id, bId: people[b].person_id });
    if (degrees.every(d => d >= targetDegree)) break;
  }

  return pairs;
}

function pickPostType(rng, mix) {
  return weightedChoice(rng, Object.entries(mix).map(([value, weight]) => ({ value, weight })));
}

function makePostText(rng, personName, context) {
  const phrase = randChoice(rng, POST_PHRASES);
  const extra = rng() < 0.25 ? ` Referencia: ${context}.` : '';
  const lenClass = weightedChoice(rng, [
    { value: 'short', weight: 45 },
    { value: 'mid', weight: 40 },
    { value: 'long', weight: 15 },
  ]);
  if (lenClass === 'short') return `${phrase}.`;
  if (lenClass === 'mid') return `${phrase}. ${personName} registrando para lembrar depois.${extra}`;
  return `${phrase}. ${personName} registrando com mais detalhe porque surgiu uma conexao forte no encontro. Tem coisa pratica para testar e tambem uma pergunta para a roda continuar.${extra}`;
}

function buildRootPostOpBundle({ ids, actorId, postId, createdAt, text, postType, isPrivate, refs = [], postedInNodeId = null }) {
  const ops = [];
  ops.push({
    id: ids.op('item_create_post'),
    type: 'create',
    table_name: 'items',
    item_id: postId,
    data: {
      id: postId,
      type: 'post',
      creator_id: actorId,
      content: { text, post_type: postType, is_private: isPrivate },
      created_at: createdAt,
      updated_at: createdAt,
      deleted_at: null,
    },
    author_id: actorId,
    device_id: `simdev:${actorId}`,
    timestamp: createdAt,
  });

  for (const targetId of refs) {
    const edgeId = ids.dynEdge('references');
    ops.push({
      id: ids.op('edge_create_references'),
      type: 'create',
      table_name: 'edges',
      item_id: edgeId,
      data: {
        id: edgeId,
        source_id: postId,
        target_id: targetId,
        relation: 'references',
        creator_id: actorId,
        position: 0,
        created_at: createdAt,
      },
      author_id: actorId,
      device_id: `simdev:${actorId}`,
      timestamp: createdAt,
    });
  }

  if (postedInNodeId) {
    const edgeId = ids.dynEdge('posted_in');
    ops.push({
      id: ids.op('edge_create_posted_in'),
      type: 'create',
      table_name: 'edges',
      item_id: edgeId,
      data: {
        id: edgeId,
        source_id: postId,
        target_id: postedInNodeId,
        relation: 'posted_in',
        creator_id: actorId,
        position: 0,
        created_at: createdAt,
      },
      author_id: actorId,
      device_id: `simdev:${actorId}`,
      timestamp: createdAt,
    });
  }

  return ops;
}

function buildReplyOps({ ids, actorId, rootPostId, createdAt, text }) {
  const replyId = ids.dynItem('post_reply');
  const edgeId = ids.dynEdge('reply_to');
  const ops = [
    {
      id: ids.op('item_create_reply'),
      type: 'create',
      table_name: 'items',
      item_id: replyId,
      data: {
        id: replyId,
        type: 'post',
        creator_id: actorId,
        content: { text, post_type: 'note', is_private: false },
        created_at: createdAt,
        updated_at: createdAt,
        deleted_at: null,
      },
      author_id: actorId,
      device_id: `simdev:${actorId}`,
      timestamp: createdAt,
    },
    {
      id: ids.op('edge_create_reply_to'),
      type: 'create',
      table_name: 'edges',
      item_id: edgeId,
      data: {
        id: edgeId,
        source_id: replyId,
        target_id: rootPostId,
        relation: 'reply_to',
        creator_id: actorId,
        position: 0,
        created_at: createdAt,
      },
      author_id: actorId,
      device_id: `simdev:${actorId}`,
      timestamp: createdAt,
    },
  ];
  return { replyId, ops };
}

function buildMessageOps({ ids, senderId, recipientId, createdAt, text }) {
  const messageId = ids.dynItem('message');
  const edgeId = ids.dynEdge('sent_to');
  return [
    {
      id: ids.op('item_create_message'),
      type: 'create',
      table_name: 'items',
      item_id: messageId,
      data: {
        id: messageId,
        type: 'message',
        creator_id: senderId,
        content: { text },
        created_at: createdAt,
        updated_at: createdAt,
        deleted_at: null,
      },
      author_id: senderId,
      device_id: `simdev:${senderId}`,
      timestamp: createdAt,
    },
    {
      id: ids.op('edge_create_sent_to'),
      type: 'create',
      table_name: 'edges',
      item_id: edgeId,
      data: {
        id: edgeId,
        source_id: messageId,
        target_id: recipientId,
        relation: 'sent_to',
        creator_id: senderId,
        position: 0,
        created_at: createdAt,
      },
      author_id: senderId,
      device_id: `simdev:${senderId}`,
      timestamp: createdAt,
    },
  ];
}

function buildChatSeenOps({ ids, actorId, otherId, createdAt, existing }) {
  const seenId = `${actorId}-chatseen-${otherId}`;
  const content = { last_seen: createdAt };
  if (!existing) {
    return [{
      id: ids.op('item_create_chat_seen'),
      type: 'create',
      table_name: 'items',
      item_id: seenId,
      data: {
        id: seenId,
        type: 'chat_seen',
        creator_id: actorId,
        content,
        created_at: createdAt,
        updated_at: createdAt,
        deleted_at: null,
      },
      author_id: actorId,
      device_id: `simdev:${actorId}`,
      timestamp: createdAt,
    }];
  }

  return [{
    id: ids.op('item_update_chat_seen'),
    type: 'update',
    table_name: 'items',
    item_id: seenId,
    data: {
      id: seenId,
      type: 'chat_seen',
      creator_id: actorId,
      content,
      updated_at: createdAt,
    },
    author_id: actorId,
    device_id: `simdev:${actorId}`,
    timestamp: createdAt,
  }];
}

function chooseReferenceTargets(rng, n, { activities, tags, spaces, people, nodes }) {
  const targets = new Set();
  const pools = [
    { weight: 45, arr: activities.map(a => a.id) },
    { weight: 20, arr: tags.map(t => t.id) },
    { weight: 15, arr: spaces.map(s => s.id) },
    { weight: 15, arr: people.map(p => p.person_id) },
    { weight: 5, arr: (nodes || []).map(n => n.id) },
  ].filter(p => p.arr.length > 0);

  for (let i = 0; i < n; i++) {
    const pool = weightedChoice(rng, pools.map(p => ({ value: p, weight: p.weight })));
    targets.add(randChoice(rng, pool.arr));
  }
  return [...targets];
}

function stochasticCount(rng, value) {
  const base = Math.floor(value);
  const frac = value - base;
  return base + (rng() < frac ? 1 : 0);
}

async function buildScenario(config, args) {
  const rng = mulberry32(config.rngSeed);
  const runId = args['run-id'] || makeRunId('scenario');
  const outputDir = path.resolve(args['output-dir'] || path.join(DEFAULT_SCENARIO_BASE, runId));
  const seedPrefix = `seedload:${runId}:`;
  const simPrefix = `sim:${runId}:`;
  const opPrefix = `simop:${runId}:`;
  const ids = createIdFactory({ seedPrefix, simPrefix, opPrefix });

  const days = buildDays(config);
  const { people, baseItems: personItems } = buildPeople(config, rng, ids);
  const { tags, baseItems: tagItems } = buildTags(config, ids);
  const { spaces, baseItems: spaceItems } = buildSpaces(config, ids);
  const { baseItems: activityItems, baseEdges: activityEdges, activitiesByDay } = buildActivities(config, rng, ids, days, spaces);
  const { baseItems: nodeItems, baseEdges: nodeEdges, nodes } = buildNodes(config, rng, ids, days, activitiesByDay);
  const { baseEdges: socialBaseEdges } = buildBaseRelations(config, rng, ids, days, people, tags, nodes);

  const baseItems = [...personItems, ...tagItems, ...spaceItems, ...activityItems, ...nodeItems];
  const baseEdges = [...activityEdges, ...nodeEdges, ...socialBaseEdges];

  ensureDir(outputDir);
  const timelinePath = path.join(outputDir, 'timeline.jsonl');
  const timelineStream = fs.createWriteStream(timelinePath, { encoding: 'utf8' });

  let eventIndex = 0;
  let totalOps = 0;
  const actionCounts = {};
  const cursors = {
    start: { position: 0, event_index: -1, sim_time_ms: 0, sim_timestamp: new Date(days[0].startMs).toISOString() },
  };

  const rootPublicPool = [];
  const rootPublicByDay = days.map(() => []);
  const chatSeenState = new Map();
  const conversationPairs = buildConversationPairs(config, rng, people);
  const conversationPlans = conversationPairs.map(pair => {
    const totalMsgs = poissonTruncated(rng, config.messagesPerConversationMean, 3, Math.max(8, Math.round(config.messagesPerConversationMean * 4)));
    const alloc = Array(config.days).fill(0);
    for (let i = 0; i < totalMsgs; i++) alloc[randInt(rng, 0, config.days - 1)]++;
    return { ...pair, totalMsgs, alloc };
  });

  const activeByDay = [];
  for (let d = 0; d < config.days; d++) {
    const active = sampleWithoutReplacement(rng, people, config.dailyAttendance[d]);
    activeByDay.push(active);
  }

  const writeEvent = (event) => {
    timelineStream.write(JSON.stringify(event) + '\n');
    totalOps += event.ops.length;
    actionCounts[event.action_type] = (actionCounts[event.action_type] || 0) + 1;
    eventIndex += 1;
  };

  for (const day of days) {
    const dayEvents = [];
    const pushDayEvent = ({ simTimeMs, actorId, actionType, ops, tags = {} }) => {
      const globalSimTimeMs = day.dayIndex * DAY_MS + simTimeMs;
      dayEvents.push({
        event_index: -1,
        sim_time_ms: globalSimTimeMs,
        sim_timestamp: new Date(days[0].startMs + globalSimTimeMs).toISOString(),
        actor_id: actorId,
        kind: 'push_batch',
        action_type: actionType,
        ops,
        tags: { day: day.label, ...tags },
      });
    };

    const activePeople = activeByDay[day.dayIndex];
    const activities = activitiesByDay[day.dayIndex];

    const dayStartPos = eventIndex;
    const dayStat = { first: null, last: null, at1400: null };

    for (const p of activePeople) {
      if (activities.length > 0) {
        const interestCount = Math.min(activities.length, poissonTruncated(rng, config.activityInterestsPerActivePersonPerDayMean, 0, 8));
        const picks = sampleWithoutReplacement(rng, activities, interestCount);
        for (const act of picks) {
          const tsOffset = randInt(rng, 30 * 60 * 1000, 18 * 60 * 60 * 1000);
          const createdAt = new Date(day.startMs + tsOffset).toISOString();
          const edgeId = ids.dynEdge('activity_interest');
          pushDayEvent({
            simTimeMs: tsOffset,
            actorId: p.person_id,
            actionType: 'activity_interest',
            ops: [{
              id: ids.op('edge_create_interest_activity'),
              type: 'create',
              table_name: 'edges',
              item_id: edgeId,
              data: {
                id: edgeId,
                source_id: p.person_id,
                target_id: act.id,
                relation: 'interested_in',
                creator_id: p.person_id,
                position: 0,
                created_at: createdAt,
              },
              author_id: p.person_id,
              device_id: `simdev:${p.person_id}`,
              timestamp: createdAt,
            }],
            tags: { activity_id: act.id },
          });
        }
      }
    }
    for (const p of activePeople) {
      const count = stochasticCount(rng, config.postsPerActivePersonPerDay);
      for (let i = 0; i < count; i++) {
        const slotBand = weightedChoice(rng, [
          { value: [8, 11], weight: 25 },
          { value: [11, 15], weight: 20 },
          { value: [14, 18], weight: 28 },
          { value: [18, 23], weight: 27 },
        ]);
        const hour = randInt(rng, slotBand[0], slotBand[1]);
        const minute = randInt(rng, 0, 59);
        const createdAt = setTimeOnDate(day.startMs, hour, minute).toISOString();
        const simTimeMs = new Date(createdAt).getTime() - day.startMs;
        const isPrivate = rng() > config.publicPostRatio;
        const postType = pickPostType(rng, config.postMix);
        const postId = ids.dynItem('post_root');

        const refCount = poissonTruncated(rng, config.referencesPerRootMean, 0, 4);
        const refs = refCount > 0
          ? chooseReferenceTargets(rng, refCount, { activities, tags, spaces, people: activePeople, nodes })
          : [];
        const postedInNodeId = config.withPostedIn && nodes.length > 0 && !isPrivate && rng() < 0.20 ? randChoice(rng, nodes).id : null;

        const text = makePostText(rng, p.name, activities.length ? randChoice(rng, activities).title : 'o encontro do dia');
        const ops = buildRootPostOpBundle({ ids, actorId: p.person_id, postId, createdAt, text, postType, isPrivate, refs, postedInNodeId });

        pushDayEvent({ simTimeMs, actorId: p.person_id, actionType: isPrivate ? 'post_root_private' : 'post_root_public', ops, tags: { private: isPrivate } });

        const meta = { id: postId, actorId: p.person_id, createdAt, simTimeMs, dayIndex: day.dayIndex, isPrivate };
        if (!isPrivate) {
          rootPublicByDay[day.dayIndex].push(meta);
          rootPublicPool.push(meta);
        }
      }
    }

    const replyTargets = [...rootPublicByDay[day.dayIndex], ...rootPublicPool.filter(r => r.dayIndex < day.dayIndex && rng() < 0.15)];
    for (const root of replyTargets) {
      if (rng() < 0.35) continue;
      const replyCount = poissonTruncated(rng, config.replyMean, 0, config.replyMax);
      if (replyCount === 0) continue;
      for (let i = 0; i < replyCount; i++) {
        const replierPool = activePeople.filter(p => p.person_id !== root.actorId);
        const actor = replierPool.length ? randChoice(rng, replierPool) : randChoice(rng, activePeople);
        const rootMs = new Date(root.createdAt).getTime();
        const lower = Math.max(day.startMs, rootMs + 2 * 60 * 1000);
        const upper = Math.min(day.startMs + DAY_MS - 1000, lower + 8 * 60 * 60 * 1000);
        const ts = randInt(rng, lower, upper);
        const createdAt = new Date(ts).toISOString();
        const simTimeMs = ts - day.startMs;
        const text = `reply ${i + 1}: ${randChoice(rng, POST_PHRASES)}.`;
        const { ops } = buildReplyOps({ ids, actorId: actor.person_id, rootPostId: root.id, createdAt, text });
        pushDayEvent({ simTimeMs, actorId: actor.person_id, actionType: 'reply', ops, tags: { root: root.id } });
      }
    }

    const dayConversations = conversationPlans.filter(cp => cp.alloc[day.dayIndex] > 0);
    for (const conv of dayConversations) {
      const nMsgs = conv.alloc[day.dayIndex];
      if (!nMsgs) continue;
      let senderIsA = rng() < 0.5;
      let lastForA = null;
      let lastForB = null;
      for (let i = 0; i < nMsgs; i++) {
        const senderId = senderIsA ? conv.aId : conv.bId;
        const recipientId = senderIsA ? conv.bId : conv.aId;
        senderIsA = rng() < 0.45 ? !senderIsA : senderIsA;

        const hour = weightedChoice(rng, [
          { value: randInt(rng, 8, 11), weight: 20 },
          { value: randInt(rng, 12, 17), weight: 40 },
          { value: randInt(rng, 18, 23), weight: 40 },
        ]);
        const minute = randInt(rng, 0, 59);
        const createdAt = setTimeOnDate(day.startMs, hour, minute).toISOString();
        const simTimeMs = new Date(createdAt).getTime() - day.startMs;
        const msgOps = buildMessageOps({ ids, senderId, recipientId, createdAt, text: randChoice(rng, MESSAGE_PHRASES) });
        pushDayEvent({ simTimeMs, actorId: senderId, actionType: 'chat_message', ops: msgOps, tags: { peer: recipientId } });
        if (senderId === conv.aId) lastForB = createdAt; else lastForA = createdAt;
      }

      if (lastForA && rng() < 0.8) {
        const key = `${conv.aId}|${conv.bId}`;
        const existed = chatSeenState.has(key);
        chatSeenState.set(key, lastForA);
        const simTimeMs = new Date(lastForA).getTime() - day.startMs + randInt(rng, 30 * 1000, 20 * 60 * 1000);
        const createdAt = new Date(day.startMs + Math.max(0, Math.min(simTimeMs, DAY_MS - 1000))).toISOString();
        const ops = buildChatSeenOps({ ids, actorId: conv.aId, otherId: conv.bId, createdAt, existing: existed });
        pushDayEvent({ simTimeMs: new Date(createdAt).getTime() - day.startMs, actorId: conv.aId, actionType: 'chat_seen', ops, tags: { peer: conv.bId } });
      }
      if (lastForB && rng() < 0.8) {
        const key = `${conv.bId}|${conv.aId}`;
        const existed = chatSeenState.has(key);
        chatSeenState.set(key, lastForB);
        const simTimeMs = new Date(lastForB).getTime() - day.startMs + randInt(rng, 30 * 1000, 20 * 60 * 1000);
        const createdAt = new Date(day.startMs + Math.max(0, Math.min(simTimeMs, DAY_MS - 1000))).toISOString();
        const ops = buildChatSeenOps({ ids, actorId: conv.bId, otherId: conv.aId, createdAt, existing: existed });
        pushDayEvent({ simTimeMs: new Date(createdAt).getTime() - day.startMs, actorId: conv.bId, actionType: 'chat_seen', ops, tags: { peer: conv.aId } });
      }
    }

    dayEvents.sort((a, b) => {
      if (a.sim_time_ms !== b.sim_time_ms) return a.sim_time_ms - b.sim_time_ms;
      if (a.actor_id !== b.actor_id) return String(a.actor_id).localeCompare(String(b.actor_id));
      return a.action_type.localeCompare(b.action_type);
    });

    const cursorTime1400 = 14 * 60 * 60 * 1000;
    for (const event of dayEvents) {
      const globalEventIndex = eventIndex;
      event.event_index = globalEventIndex;
      event.sim_timestamp = new Date(days[0].startMs + event.sim_time_ms).toISOString();
      writeEvent(event);
      if (dayStat.first == null) dayStat.first = globalEventIndex;
      dayStat.last = globalEventIndex;
      const localSimMs = event.sim_time_ms - day.dayIndex * DAY_MS;
      if (dayStat.at1400 == null && localSimMs >= cursorTime1400) {
        dayStat.at1400 = globalEventIndex;
      }
    }
    cursors[`${day.label}:start`] = {
      position: dayStartPos,
      event_index: dayStartPos - 1,
      sim_time_ms: day.dayIndex * DAY_MS,
      sim_timestamp: new Date(day.startMs).toISOString(),
    };
    const dayEndPos = eventIndex;
    cursors[`${day.label}:end`] = {
      position: dayEndPos,
      event_index: dayEndPos - 1,
      sim_time_ms: (day.dayIndex + 1) * DAY_MS,
      sim_timestamp: new Date(day.startMs + DAY_MS).toISOString(),
    };
    const midIndex = dayStat.at1400 ?? (dayStat.last ?? (dayStartPos - 1));
    const midPos = midIndex >= 0 ? midIndex + 1 : dayStartPos;
    cursors[`${day.label}:14:00`] = {
      position: midPos,
      event_index: midPos - 1,
      sim_time_ms: day.dayIndex * DAY_MS + 14 * 60 * 60 * 1000,
      sim_timestamp: new Date(day.startMs + 14 * 60 * 60 * 1000).toISOString(),
    };
  }

  await new Promise((resolve, reject) => {
    timelineStream.end(err => (err ? reject(err) : resolve()));
  });

  const totalEvents = eventIndex;
  cursors.end = {
    position: totalEvents,
    event_index: totalEvents - 1,
    sim_time_ms: config.days * DAY_MS,
    sim_timestamp: new Date(days[0].startMs + config.days * DAY_MS).toISOString(),
  };

  const manifest = {
    version: 1,
    run_id: runId,
    created_at: new Date().toISOString(),
    seed_prefix: seedPrefix,
    sim_prefix: simPrefix,
    op_prefix: opPrefix,
    config,
    days: days.map(d => ({ dayIndex: d.dayIndex, dayKey: d.dayKey, dateIso: d.dateIso, label: d.label })),
    daily_attendance: config.dailyAttendance,
    people,
    spaces: spaces.map(s => ({ id: s.id, name: s.name, size: s.size, capacity: s.capacity })),
    activities: activitiesByDay.flat(),
    tags,
    nodes,
    base: {
      items: baseItems,
      edges: baseEdges,
    },
    timeline_summary: {
      total_events: totalEvents,
      total_ops: totalOps,
      action_counts: actionCounts,
      id_counters: ids.counters(),
      chat_conversation_pairs: conversationPairs.length,
    },
    cursor_aliases: Object.keys(cursors).sort(),
  };

  const report = {
    run_id: runId,
    profile: config.profile,
    config,
    output_dir: outputDir,
    base_counts: {
      items: baseItems.length,
      edges: baseEdges.length,
      items_by_type: countBy(baseItems, 'type'),
      edges_by_relation: countBy(baseEdges, 'relation'),
    },
    timeline_summary: manifest.timeline_summary,
    cursors: Object.keys(cursors),
  };

  writeJson(path.join(outputDir, 'manifest.json'), manifest);
  writeJson(path.join(outputDir, 'cursors.json'), cursors);
  writeJson(path.join(outputDir, 'report.json'), report);

  return { outputDir, report };
}

function countBy(rows, key) {
  const out = {};
  for (const row of rows) out[row[key]] = (out[row[key]] || 0) + 1;
  return out;
}

async function main() {
  const args = parseArgs();
  if (args.help || args.h) {
    usage();
    process.exit(0);
  }
  const t0 = Date.now();
  const config = buildConfig(args);
  const { outputDir, report } = await buildScenario(config, args);
  const elapsed = Date.now() - t0;
  console.log(`Scenario created: ${outputDir}`);
  console.log(`Profile: ${report.profile}`);
  console.log(`Base items: ${report.base_counts.items} | Base edges: ${report.base_counts.edges}`);
  console.log(`Timeline events: ${report.timeline_summary.total_events} | ops: ${report.timeline_summary.total_ops}`);
  console.log(`Action counts: ${Object.entries(report.timeline_summary.action_counts).map(([k, v]) => `${k}=${v}`).join(', ')}`);
  console.log(`Elapsed: ${elapsed}ms`);
}

main().catch((err) => {
  console.error(err.stack || err.message || err);
  process.exit(1);
});
