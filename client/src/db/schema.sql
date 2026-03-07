CREATE TABLE IF NOT EXISTS items (
  id         TEXT PRIMARY KEY,
  type       TEXT NOT NULL,
  creator_id TEXT,
  content    TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS edges (
  id         TEXT PRIMARY KEY,
  source_id  TEXT NOT NULL,
  target_id  TEXT NOT NULL,
  relation   TEXT NOT NULL,
  creator_id TEXT,
  position   INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);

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

CREATE INDEX IF NOT EXISTS idx_items_type         ON items(type);
CREATE INDEX IF NOT EXISTS idx_items_type_created  ON items(type, created_at);
CREATE INDEX IF NOT EXISTS idx_items_creator       ON items(creator_id);
CREATE INDEX IF NOT EXISTS idx_items_type_alive    ON items(type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_items_creator_type  ON items(creator_id, type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_edges_source_rel    ON edges(source_id, relation);
CREATE INDEX IF NOT EXISTS idx_edges_target_rel    ON edges(target_id, relation);
CREATE INDEX IF NOT EXISTS idx_edges_relation      ON edges(relation);
CREATE UNIQUE INDEX IF NOT EXISTS idx_edges_semantic ON edges(source_id, target_id, relation);
CREATE INDEX IF NOT EXISTS idx_items_scope         ON items(json_extract(content, '$.scope')) WHERE type = 'post';
CREATE INDEX IF NOT EXISTS idx_items_pinned        ON items(json_extract(content, '$.pinned')) WHERE type = 'node';
CREATE UNIQUE INDEX IF NOT EXISTS idx_edges_posted_in_singular ON edges(source_id) WHERE relation = 'posted_in';
CREATE INDEX IF NOT EXISTS idx_ops_synced          ON ops(synced) WHERE synced = 0;
CREATE INDEX IF NOT EXISTS idx_ops_seq             ON ops(seq);
