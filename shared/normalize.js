/**
 * Normaliza uma tag: remove acentos, lowercase, trim.
 * Usada pra gerar IDs determinísticos e comparações.
 */
export function normalizeTag(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
