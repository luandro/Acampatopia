CREATE UNIQUE INDEX IF NOT EXISTS idx_edges_posted_in_singular ON edges(source_id) WHERE relation = 'posted_in';
