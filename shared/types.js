export const ItemType = {
  PERSON: 'person',
  ACTIVITY: 'activity',
  POST: 'post',
  NOTE: 'note',
  NODE: 'node',
  LINK: 'link',
  MESSAGE: 'message',
  SPACE: 'space',
  CHAT_SEEN: 'chat_seen',
  TAG: 'tag',
};

export const PostType = {
  NOTE: 'note',
  MOMENT: 'moment',
  IDEA: 'idea',
  QUESTION: 'question',
  TIP: 'tip',
  ANNOUNCE: 'announce',
};

export const POST_TYPES = [
  { key: 'note', label: 'Nota', icon: 'edit', color: 'var(--ink-muted)', bg: 'var(--sand)' },
  { key: 'moment', label: 'Momento', icon: 'image', color: 'var(--clay)', bg: 'var(--clay-light)' },
  { key: 'idea', label: 'Ideia', icon: 'bulb', color: 'var(--gold)', bg: 'var(--gold-bg)' },
  { key: 'question', label: 'Dúvida', icon: 'question', color: 'var(--blue)', bg: 'var(--blue-bg)' },
  { key: 'tip', label: 'Dica', icon: 'book', color: 'var(--leaf)', bg: 'var(--leaf-bg)' },
];

// 7 dias consecutivos: 3 antes de hoje, hoje, 3 depois.
const ALL_ABBRS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const FULL_NAMES = {
  dom: 'Domingo', seg: 'Segunda-feira', ter: 'Terça-feira',
  qua: 'Quarta-feira', qui: 'Quinta-feira', sex: 'Sexta-feira', sab: 'Sábado',
};
const SHORT_NAMES = {
  dom: 'Dom', seg: 'Seg', ter: 'Ter', qua: 'Qua', qui: 'Qui', sex: 'Sex', sab: 'Sáb',
};
const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

function computeWeek() {
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - 3);

  const days = [];
  const labels = {};

  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const abbr = ALL_ABBRS[d.getDay()];
    days.push(abbr);
    labels[abbr] = {
      short: SHORT_NAMES[abbr],
      num: d.getDate(),
      full: `${FULL_NAMES[abbr]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`,
    };
  }

  return { days, labels, todayAbbr: ALL_ABBRS[today.getDay()] };
}

const _week = computeWeek();

export const Days = _week.days;
export const DayLabels = _week.labels;
export const TodayKey = _week.todayAbbr;

export const NodeAccess = {
  OPEN: 'open',
  APPROVAL: 'approval',
};

export function normalizeScope(rawScope) {
  if (rawScope === 'forum') return 'node';
  if (rawScope === 'mural') return 'global';
  if (rawScope === 'activity') return 'activity';
  if (rawScope === 'node') return 'node';
  return 'global';
}

export function sanitizeSectionWritePolicy(sectionWritePolicy, sections, fallbackWritePolicy = 'all') {
  if (!Array.isArray(sections) || sections.length === 0) return {};

  const source = sectionWritePolicy && typeof sectionWritePolicy === 'object' ? sectionWritePolicy : {};
  const fallback = fallbackWritePolicy === 'admins' ? 'admins' : 'all';
  const result = {};

  for (const sectionId of sections) {
    if (typeof sectionId !== 'string' || sectionId.trim().length === 0) continue;
    const value = source[sectionId];
    result[sectionId] = value === 'admins' ? 'admins' : fallback;
  }

  return result;
}
