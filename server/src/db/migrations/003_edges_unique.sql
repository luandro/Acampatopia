-- Evitar duplicação semântica de edges (ex: dois devices criando interested_in pra mesma pessoa+atividade)
CREATE UNIQUE INDEX IF NOT EXISTS idx_edges_semantic ON edges(source_id, target_id, relation);
