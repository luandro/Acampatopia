import { useState, useMemo, useCallback } from 'react';
import { queryAll } from '../db/helpers.js';

const ALLOWED_TYPES = ['activity', 'person', 'node', 'tag', 'space'];

const TYPE_LABELS = {
  activity: 'Atividades',
  person: 'Pessoas',
  node: 'Rodas',
  tag: '#Tópicos',
  space: 'Espaços',
};

/**
 * Hook para o ReferencePicker: busca items por tipo com LIKE no content.
 */
export function useReferencePicker() {
  const [searchText, setSearchText] = useState('');
  const [selectedRefs, setSelectedRefs] = useState([]);

  const results = useMemo(() => {
    const q = searchText.trim();
    if (q.length < 1) return [];

    const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const nq = normalize(q);

    // Query all allowed types
    const placeholders = ALLOWED_TYPES.map(() => '?').join(',');
    const rows = queryAll(
      `SELECT id, type, content FROM items
       WHERE type IN (${placeholders})
         AND deleted_at IS NULL
       ORDER BY type, created_at DESC`,
      ALLOWED_TYPES
    );

    // Filter by content fields matching search
    const matched = [];
    for (const r of rows) {
      try {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        const searchable = [c.name, c.title, c.label, c.emoji].filter(Boolean).join(' ');
        if (normalize(searchable).includes(nq)) {
          matched.push({ id: r.id, type: r.type, content: c });
        }
      } catch {
        continue;
      }
    }

    // Group by type
    const groups = {};
    for (const item of matched) {
      if (!groups[item.type]) groups[item.type] = { type: item.type, label: TYPE_LABELS[item.type] || item.type, items: [] };
      groups[item.type].items.push(item);
    }

    return Object.values(groups);
  }, [searchText]);

  const addRef = useCallback((item) => {
    setSelectedRefs(prev => {
      if (prev.some(r => r.id === item.id)) return prev;
      return [...prev, item];
    });
  }, []);

  const removeRef = useCallback((id) => {
    setSelectedRefs(prev => prev.filter(r => r.id !== id));
  }, []);

  const clearRefs = useCallback(() => {
    setSelectedRefs([]);
    setSearchText('');
  }, []);

  return { searchText, setSearchText, results, selectedRefs, addRef, removeRef, clearRefs };
}
