import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import commonPt from './locales/pt-BR/common.json';
import navPt from './locales/pt-BR/nav.json';
import onboardingPt from './locales/pt-BR/onboarding.json';
import syncPt from './locales/pt-BR/sync.json';
import errorsPt from './locales/pt-BR/errors.json';
import agendaPt from './locales/pt-BR/agenda.json';
import rodasPt from './locales/pt-BR/rodas.json';
import registrosPt from './locales/pt-BR/registros.json';
import peoplePt from './locales/pt-BR/people.json';
import mapaPt from './locales/pt-BR/mapa.json';
import showcasePt from './locales/pt-BR/showcase.json';
import spacesPt from './locales/pt-BR/spaces.json';

import commonEn from './locales/en-US/common.json';
import navEn from './locales/en-US/nav.json';
import onboardingEn from './locales/en-US/onboarding.json';
import syncEn from './locales/en-US/sync.json';
import errorsEn from './locales/en-US/errors.json';
import agendaEn from './locales/en-US/agenda.json';
import rodasEn from './locales/en-US/rodas.json';
import registrosEn from './locales/en-US/registros.json';
import peopleEn from './locales/en-US/people.json';
import mapaEn from './locales/en-US/mapa.json';
import showcaseEn from './locales/en-US/showcase.json';
import spacesEn from './locales/en-US/spaces.json';

export const SUPPORTED_LOCALES = ['pt-BR', 'en-US'];
export const DEFAULT_LOCALE = 'pt-BR';
export const LOCALE_STORAGE_KEY = 'lablab-locale';

const resources = {
  'pt-BR': {
    common: commonPt,
    nav: navPt,
    onboarding: onboardingPt,
    sync: syncPt,
    errors: errorsPt,
    agenda: agendaPt,
    rodas: rodasPt,
    registros: registrosPt,
    people: peoplePt,
    mapa: mapaPt,
    showcase: showcasePt,
    spaces: spacesPt,
  },
  'en-US': {
    common: commonEn,
    nav: navEn,
    onboarding: onboardingEn,
    sync: syncEn,
    errors: errorsEn,
    agenda: agendaEn,
    rodas: rodasEn,
    registros: registrosEn,
    people: peopleEn,
    mapa: mapaEn,
    showcase: showcaseEn,
    spaces: spacesEn,
  },
};

function normalizeLocale(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const value = raw.trim();
  if (!value) return null;
  if (value.toLowerCase().startsWith('pt')) return 'pt-BR';
  if (value.toLowerCase().startsWith('en')) return 'en-US';
  return null;
}

function readStoredLocale() {
  if (typeof window === 'undefined') return null;
  try {
    return normalizeLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
  } catch {
    return null;
  }
}

function readBrowserLocale() {
  if (typeof navigator === 'undefined') return null;
  return normalizeLocale(navigator.language);
}

function writeStoredLocale(locale) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // noop
  }
}

function applyDocumentLanguage(locale) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
}

function applyGlobalLocale(locale) {
  try {
    globalThis.__LABLAB_LOCALE__ = locale;
  } catch {
    // noop
  }
}

const initialLocale = readStoredLocale() || readBrowserLocale() || DEFAULT_LOCALE;

if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      resources,
      lng: initialLocale,
      fallbackLng: DEFAULT_LOCALE,
      supportedLngs: SUPPORTED_LOCALES,
      ns: ['common', 'nav', 'onboarding', 'sync', 'errors', 'agenda', 'rodas', 'registros', 'people', 'mapa', 'showcase', 'spaces'],
      defaultNS: 'common',
      interpolation: { escapeValue: false },
      returnNull: false,
      returnEmptyString: false,
    });

  applyDocumentLanguage(initialLocale);
  applyGlobalLocale(initialLocale);
  i18n.on('languageChanged', (locale) => {
    applyDocumentLanguage(locale);
    applyGlobalLocale(locale);
    writeStoredLocale(locale);
  });
}

export function getCurrentLocale() {
  return i18n.resolvedLanguage || i18n.language || DEFAULT_LOCALE;
}

export function setLocale(locale) {
  const normalized = normalizeLocale(locale) || DEFAULT_LOCALE;
  return i18n.changeLanguage(normalized);
}

export default i18n;
