import { useState, useEffect, useCallback } from 'react';
import { getDb, saveDb } from '../db/init.js';
import { buildApiUrl } from '../config/api.js';

/**
 * Carrega dados iniciais do servidor se o banco local estiver vazio.
 * Retorna { loading, error, retry } para o componente pai poder reagir.
 */
export function useSeedLoader() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setAttempt((a) => a + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const db = getDb();

        // Verificar se já tem atividades locais
        const stmt = db.prepare("SELECT COUNT(*) AS n FROM items WHERE type = 'activity'");
        stmt.step();
        const { n } = stmt.getAsObject();
        stmt.free();

        if (n > 0) {
          if (!cancelled) setLoading(false);
          return;
        }

        // Buscar bootstrap do servidor
        const res = await fetch(buildApiUrl('/api/bootstrap'));
        if (!res.ok) throw new Error(`Bootstrap falhou: ${res.status}`);
        const data = await res.json();

        const items = data.items || [];
        const edges = data.edges || [];

        // Inserir items (usa prepare/bind/step/reset — db.run() não funciona em loop no sql.js)
        const insertItem = db.prepare(
          `INSERT OR REPLACE INTO items (id, type, creator_id, content, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        );
        for (const item of items) {
          insertItem.bind([
            item.id,
            item.type,
            item.creator_id ?? null,
            item.content,
            item.created_at,
            item.updated_at,
            item.deleted_at ?? null,
          ]);
          insertItem.step();
          insertItem.reset();
        }
        insertItem.free();

        // Inserir edges
        const insertEdge = db.prepare(
          `INSERT OR IGNORE INTO edges (id, source_id, target_id, relation, creator_id, position, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        );
        for (const edge of edges) {
          insertEdge.bind([
            edge.id,
            edge.source_id,
            edge.target_id,
            edge.relation,
            edge.creator_id ?? null,
            edge.position ?? 0,
            edge.created_at,
          ]);
          insertEdge.step();
          insertEdge.reset();
        }
        insertEdge.free();

        saveDb();
        if (!cancelled) setLoading(false);
      } catch (err) {
        console.error('Seed loader error:', err);
        if (!cancelled) {
          setError(err);
          setLoading(false);
        }
      }
    }

    load();
    return () => { cancelled = true; };
  }, [attempt]);

  return { loading, error, retry };
}
