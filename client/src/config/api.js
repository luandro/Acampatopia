import i18n from '../i18n/index.js';

const API_BASE_STORAGE_KEY = 'lablab-api-base-url';
const RAW_ENV_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim();

function tApi(key) {
  return i18n.t(`api.${key}`, { ns: 'errors' });
}

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function normalizeProtocolPrefix(raw) {
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^[a-z]+:\/\//i.test(raw)) {
    throw new Error(tApi('invalidProtocol'));
  }
  return `http://${raw}`;
}

function normalizeBaseUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) throw new Error(tApi('serverUrlRequired'));

  let parsed;
  try {
    parsed = new URL(normalizeProtocolPrefix(value));
  } catch {
    throw new Error(tApi('invalidUrlExample'));
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(tApi('invalidProtocol'));
  }

  return `${parsed.protocol}//${parsed.host}`;
}

function readDefaultBaseUrl() {
  if (!RAW_ENV_API_BASE) return '';
  try {
    return normalizeBaseUrl(RAW_ENV_API_BASE);
  } catch (err) {
    console.warn('[api] VITE_API_BASE_URL inválida; usando fallback relativo.', err);
    return '';
  }
}

const DEFAULT_API_BASE_URL = readDefaultBaseUrl();

function readStoredBaseUrl() {
  if (!canUseStorage()) return '';
  const raw = window.localStorage.getItem(API_BASE_STORAGE_KEY);
  if (!raw) return '';

  try {
    return normalizeBaseUrl(raw);
  } catch {
    try { window.localStorage.removeItem(API_BASE_STORAGE_KEY); } catch {}
    return '';
  }
}

function normalizePath(path) {
  if (!path) return '/';
  if (/^https?:\/\//i.test(path)) return path;
  return path.startsWith('/') ? path : `/${path}`;
}

export function getDefaultApiBaseUrl() {
  return DEFAULT_API_BASE_URL;
}

export function getApiBaseUrl() {
  return readStoredBaseUrl() || DEFAULT_API_BASE_URL;
}

export function setApiBaseUrl(raw) {
  const normalized = normalizeBaseUrl(raw);
  if (!canUseStorage()) throw new Error(tApi('saveOnDeviceFailed'));
  window.localStorage.setItem(API_BASE_STORAGE_KEY, normalized);
  return normalized;
}

export function resetApiBaseUrl() {
  if (canUseStorage()) {
    try { window.localStorage.removeItem(API_BASE_STORAGE_KEY); } catch {}
  }
  return getApiBaseUrl();
}

export function buildApiUrl(path) {
  const normalizedPath = normalizePath(path);
  if (/^https?:\/\//i.test(normalizedPath)) return normalizedPath;

  const base = getApiBaseUrl();
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export { API_BASE_STORAGE_KEY };

export function isHtmlDocument(text) {
  const sample = String(text || '').trimStart().slice(0, 256).toLowerCase();
  return sample.startsWith('<!doctype html') || sample.startsWith('<html');
}
