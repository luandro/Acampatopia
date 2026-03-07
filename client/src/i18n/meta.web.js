export const DEFAULT_WEB_META_LOCALE = 'pt-BR';

const WEB_META_BY_LOCALE = {
  'pt-BR': {
    lang: 'pt-BR',
    title: 'LabLab',
    appName: 'LabLab',
    shortName: 'LabLab',
    description: 'Acampamento — tecnologia · agroecologia · comunidade',
  },
  'en-US': {
    lang: 'en-US',
    title: 'LabLab',
    appName: 'LabLab',
    shortName: 'LabLab',
    description: 'Camp — technology · agroecology · community',
  },
};

export function normalizeWebMetaLocale(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const value = raw.trim().toLowerCase();
  if (!value) return null;
  if (value.startsWith('pt')) return 'pt-BR';
  if (value.startsWith('en')) return 'en-US';
  return null;
}

export function getWebMeta(locale) {
  const normalized = normalizeWebMetaLocale(locale) || DEFAULT_WEB_META_LOCALE;
  return WEB_META_BY_LOCALE[normalized] || WEB_META_BY_LOCALE[DEFAULT_WEB_META_LOCALE];
}
