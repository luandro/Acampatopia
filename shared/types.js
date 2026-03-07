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

const SHARED_LOCALE_STORAGE_KEY = 'lablab-locale';
const DEFAULT_SHARED_LOCALE = 'pt-BR';

const SHARED_DICTIONARY = {
  'pt-BR': {
    postTypeLabels: {
      note: 'Nota',
      moment: 'Momento',
      idea: 'Ideia',
      question: 'Dúvida',
      tip: 'Dica',
    },
    weekdays: {
      dom: { short: 'Dom', full: 'Domingo' },
      seg: { short: 'Seg', full: 'Segunda-feira' },
      ter: { short: 'Ter', full: 'Terça-feira' },
      qua: { short: 'Qua', full: 'Quarta-feira' },
      qui: { short: 'Qui', full: 'Quinta-feira' },
      sex: { short: 'Sex', full: 'Sexta-feira' },
      sab: { short: 'Sáb', full: 'Sábado' },
    },
    months: [
      'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
      'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
    ],
    format: {
      fullDay: 'pt',
    },
  },
  'en-US': {
    postTypeLabels: {
      note: 'Note',
      moment: 'Moment',
      idea: 'Idea',
      question: 'Question',
      tip: 'Tip',
    },
    weekdays: {
      dom: { short: 'Sun', full: 'Sunday' },
      seg: { short: 'Mon', full: 'Monday' },
      ter: { short: 'Tue', full: 'Tuesday' },
      qua: { short: 'Wed', full: 'Wednesday' },
      qui: { short: 'Thu', full: 'Thursday' },
      sex: { short: 'Fri', full: 'Friday' },
      sab: { short: 'Sat', full: 'Saturday' },
    },
    months: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ],
    format: {
      fullDay: 'en',
    },
  },
};

function normalizeSharedLocale(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const value = raw.trim().toLowerCase();
  if (!value) return null;
  if (value.startsWith('pt')) return 'pt-BR';
  if (value.startsWith('en')) return 'en-US';
  return null;
}

function resolveSharedLocale() {
  const fromGlobal = normalizeSharedLocale(globalThis?.__LABLAB_LOCALE__);
  if (fromGlobal) return fromGlobal;

  if (typeof window !== 'undefined' && window?.localStorage) {
    try {
      const fromStorage = normalizeSharedLocale(window.localStorage.getItem(SHARED_LOCALE_STORAGE_KEY));
      if (fromStorage) return fromStorage;
    } catch {
      // noop
    }
  }

  if (typeof navigator !== 'undefined') {
    const fromNavigator = normalizeSharedLocale(navigator.language);
    if (fromNavigator) return fromNavigator;
  }

  return DEFAULT_SHARED_LOCALE;
}

function getSharedDictionary(locale) {
  return SHARED_DICTIONARY[locale] || SHARED_DICTIONARY[DEFAULT_SHARED_LOCALE];
}

const SHARED_I18N = getSharedDictionary(resolveSharedLocale());

const POST_TYPE_STYLE_MAP = {
  note: { icon: 'edit', color: 'var(--ink-muted)', bg: 'var(--sand)' },
  moment: { icon: 'image', color: 'var(--clay)', bg: 'var(--clay-light)' },
  idea: { icon: 'bulb', color: 'var(--gold)', bg: 'var(--gold-bg)' },
  question: { icon: 'question', color: 'var(--blue)', bg: 'var(--blue-bg)' },
  tip: { icon: 'book', color: 'var(--leaf)', bg: 'var(--leaf-bg)' },
};

export const POST_TYPES = ['note', 'moment', 'idea', 'question', 'tip'].map((key) => ({
  key,
  label: SHARED_I18N.postTypeLabels[key],
  ...POST_TYPE_STYLE_MAP[key],
}));

// 7 dias consecutivos: 3 antes de hoje, hoje, 3 depois.
const ALL_ABBRS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];

function formatFullDayLabel(dayName, dayNumber, monthName) {
  if (SHARED_I18N.format.fullDay === 'en') {
    return `${dayName}, ${monthName} ${dayNumber}`;
  }
  return `${dayName}, ${dayNumber} de ${monthName}`;
}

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
    const weekday = SHARED_I18N.weekdays[abbr];
    const month = SHARED_I18N.months[d.getMonth()];
    days.push(abbr);
    labels[abbr] = {
      short: weekday.short,
      num: d.getDate(),
      full: formatFullDayLabel(weekday.full, d.getDate(), month),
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
