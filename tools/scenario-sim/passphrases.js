export const flora = [
  'jatoba', 'ipe', 'aroeira', 'babacu', 'buriti', 'pequi',
  'jacaranda', 'embauba', 'mandacaru', 'seringueira', 'pau-brasil', 'cedro',
  'imbuia', 'peroba', 'sucupira', 'guapuruvu', 'araucaria', 'jequitiba',
  'canela', 'sassafras', 'palmito', 'bacuri', 'murici', 'umbu',
  'sapucaia', 'macaranduba', 'copaiba', 'andiroba', 'faveiro', 'angico',
];

export const fauna = [
  'tucano', 'sabia', 'quati', 'capivara', 'arara', 'guara',
  'tamandua', 'jaguatirica', 'uirapuru', 'tatu', 'jabuti', 'sagui',
  'boto', 'sucuri', 'jacare', 'piranha', 'garca', 'coruja',
  'beija-flor', 'papagaio', 'lontra', 'anta', 'paca', 'preguica',
  'mico', 'lobo-guara', 'seriema', 'ema', 'jacu', 'curio',
];

export function generatePassphrasePool() {
  const out = [];
  for (const f of flora) {
    for (const a of fauna) {
      out.push({ word1: f, word2: a });
    }
  }
  return out;
}

export function takePassphrases(count) {
  const pool = generatePassphrasePool();
  if (count > pool.length) {
    throw new Error(`Need ${count} passphrases but pool has only ${pool.length}`);
  }
  return pool.slice(0, count);
}
