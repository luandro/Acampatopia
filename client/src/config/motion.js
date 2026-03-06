export const MOTION_MODE_KEY = 'acampatopia-motion-mode';

export const MOTION_MODES = Object.freeze({
  NORMAL: 'normal',
  MORE: 'more',
  OFF: 'off',
});

const VALID_MOTION_MODES = new Set(Object.values(MOTION_MODES));

function canUseWindow() {
  return typeof window !== 'undefined';
}

function canUseStorage() {
  return canUseWindow() && typeof window.localStorage !== 'undefined';
}

function normalizeMotionMode(mode) {
  if (VALID_MOTION_MODES.has(mode)) return mode;
  return MOTION_MODES.NORMAL;
}

function readStoredMotionMode() {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(MOTION_MODE_KEY);
    return raw ? normalizeMotionMode(raw) : null;
  } catch {
    return null;
  }
}

export function readMotionMode() {
  return readStoredMotionMode() || MOTION_MODES.NORMAL;
}

export function applyMotionMode(mode) {
  if (!canUseWindow() || !document?.documentElement) return;
  const normalized = normalizeMotionMode(mode);
  document.documentElement.setAttribute('data-motion', normalized);
}

export function setMotionMode(mode) {
  const normalized = normalizeMotionMode(mode);
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(MOTION_MODE_KEY, normalized);
    } catch {
      // No-op; keep runtime application even if persistence fails.
    }
  }
  applyMotionMode(normalized);
  return normalized;
}

export function initMotionMode() {
  const mode = readMotionMode();
  applyMotionMode(mode);
  return mode;
}

