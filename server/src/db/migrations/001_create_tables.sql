-- Items (entidade universal)
CREATE TABLE IF NOT EXISTS items (
  id         TEXT PRIMARY KEY,
  type       TEXT NOT NULL,
  creator_id TEXT,
  content    TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

-- Edges (relação universal)
CREATE TABLE IF NOT EXISTS edges (
  id         TEXT PRIMARY KEY,
  source_id  TEXT NOT NULL,
  target_id  TEXT NOT NULL,
  relation   TEXT NOT NULL,
  creator_id TEXT,
  position   INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);

-- Ops (event sourcing / sync)
CREATE TABLE IF NOT EXISTS ops (
  id          TEXT PRIMARY KEY,
  seq         INTEGER,
  type        TEXT NOT NULL,
  table_name  TEXT NOT NULL,
  item_id     TEXT NOT NULL,
  data        TEXT NOT NULL,
  author_id   TEXT NOT NULL,
  device_id   TEXT NOT NULL,
  timestamp   TEXT NOT NULL,
  synced      INTEGER DEFAULT 0
);

-- Passphrases (autenticação)
CREATE TABLE IF NOT EXISTS passphrases (
  word1      TEXT NOT NULL,
  word2      TEXT NOT NULL,
  person_id  TEXT,
  created_at TEXT NOT NULL,
  PRIMARY KEY (word1, word2)
);

-- Índices essenciais
CREATE INDEX IF NOT EXISTS idx_items_type         ON items(type);
CREATE INDEX IF NOT EXISTS idx_items_type_created  ON items(type, created_at);
CREATE INDEX IF NOT EXISTS idx_items_creator       ON items(creator_id);
CREATE INDEX IF NOT EXISTS idx_edges_source_rel    ON edges(source_id, relation);
CREATE INDEX IF NOT EXISTS idx_edges_target_rel    ON edges(target_id, relation);
CREATE INDEX IF NOT EXISTS idx_edges_relation      ON edges(relation);

-- Índices JSON
CREATE INDEX IF NOT EXISTS idx_items_day     ON items(json_extract(content, '$.day'))        WHERE type = 'activity';
CREATE INDEX IF NOT EXISTS idx_items_private ON items(json_extract(content, '$.is_private'))  WHERE type = 'post';
CREATE INDEX IF NOT EXISTS idx_items_pinned  ON items(json_extract(content, '$.pinned'))      WHERE type IN ('node', 'note');
CREATE INDEX IF NOT EXISTS idx_items_space   ON items(json_extract(content, '$.space_id'))    WHERE type = 'activity';

-- Índices sync
CREATE INDEX IF NOT EXISTS idx_ops_synced ON ops(synced) WHERE synced = 0;
CREATE INDEX IF NOT EXISTS idx_ops_seq    ON ops(seq);
