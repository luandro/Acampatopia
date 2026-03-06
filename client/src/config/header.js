export const HEADER_SIZE_KEY = 'acampatopia-header-size';
export const HEADER_SIZE_CHANGE_EVENT = 'acampatopia:header-size-change';

export const HEADER_SIZES = Object.freeze({
  LARGE: 'large',
  MEDIUM: 'medium',
  COMPACT: 'compact',
});

const VALID_HEADER_SIZES = new Set(Object.values(HEADER_SIZES));

function canUseWindow() {
  return typeof window !== 'undefined';
}

function canUseStorage() {
  return canUseWindow() && typeof window.localStorage !== 'undefined';
}

function normalizeHeaderSize(size) {
  if (VALID_HEADER_SIZES.has(size)) return size;
  return HEADER_SIZES.MEDIUM;
}

function readStoredHeaderSize() {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(HEADER_SIZE_KEY);
    return raw ? normalizeHeaderSize(raw) : null;
  } catch {
    return null;
  }
}

export function readHeaderSize() {
  return readStoredHeaderSize() || HEADER_SIZES.MEDIUM;
}

export function applyHeaderSize(size) {
  if (!canUseWindow() || !document?.documentElement) return;
  const normalized = normalizeHeaderSize(size);
  document.documentElement.setAttribute('data-header-size', normalized);
}

export function setHeaderSize(size) {
  const normalized = normalizeHeaderSize(size);
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(HEADER_SIZE_KEY, normalized);
    } catch {
      // No-op; keep runtime application even if persistence fails.
    }
  }
  applyHeaderSize(normalized);
  if (canUseWindow()) {
    window.dispatchEvent(new CustomEvent(HEADER_SIZE_CHANGE_EVENT, { detail: normalized }));
  }
  return normalized;
}

export function initHeaderSize() {
  const size = readHeaderSize();
  applyHeaderSize(size);
  return size;
}
