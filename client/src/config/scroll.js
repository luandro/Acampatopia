const SCROLL_HIDE_BASE = Object.freeze({
  threshold: 10,
  topOffset: 8,
  expandTravel: 200,
});

export const SCROLL_HIDE_PRESETS = Object.freeze({
  agenda: Object.freeze({ ...SCROLL_HIDE_BASE, collapseOffset: 88 }),
  gente: Object.freeze({ ...SCROLL_HIDE_BASE, collapseOffset: 72 }),
  rodas: Object.freeze({ ...SCROLL_HIDE_BASE, collapseOffset: 72 }),
  registros: Object.freeze({ ...SCROLL_HIDE_BASE, collapseOffset: 84 }),
});
