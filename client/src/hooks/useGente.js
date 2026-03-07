import { useState, useMemo, useCallback } from 'react';
import { useAuth } from './useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll } from '../db/helpers.js';

export function useGente() {
  const { person } = useAuth();
  const personId = person?.id;
  const { syncVersion } = useSyncContext();


  const [searchText, setSearchText] = useState('');
  const [selectedTags, setSelectedTags] = useState(new Set());

  // Batch: todas edges interested_in com nomes resolvidos
  const tagMap = useMemo(() => {
    const tagEdges = queryAll(
      `SELECT e.source_id, i.id as tag_id, i.content as tag_content FROM edges e
       JOIN items i ON i.id = e.target_id
       WHERE e.relation = 'interested_in' AND i.type = 'tag' AND i.deleted_at IS NULL`
    );
    const map = {};
    for (const te of tagEdges) {
      const tc = typeof te.tag_content === 'string' ? JSON.parse(te.tag_content) : te.tag_content;
      if (!map[te.source_id]) map[te.source_id] = [];
      // Evitar duplicatas
      if (!map[te.source_id].some(t => t.id === te.tag_id)) {
        map[te.source_id].push({ id: te.tag_id, name: tc.name });
      }
    }
    return map;
  }, [syncVersion]);

  // Todas as pessoas (exceto o próprio)
  const allPeople = useMemo(() => {
    const rows = queryAll(
      `SELECT * FROM items WHERE type = 'person' AND deleted_at IS NULL`
    );
    return rows
      .filter(r => r.id !== personId)
      .map(r => {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return {
          id: r.id,
          name: c.name || '',
          bio: c.bio || '',
          avatar_emoji: c.avatar_emoji || undefined,
          interests: tagMap[r.id] || [],
        };
      });
  }, [personId, syncVersion, tagMap]);

  // Todas tags únicas (de todas as pessoas, incluindo o próprio)
  const allTags = useMemo(() => {
    const seen = new Map();
    for (const tags of Object.values(tagMap)) {
      for (const t of tags) {
        if (!seen.has(t.name)) seen.set(t.name, t);
      }
    }
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  }, [tagMap]);

  // Filtrar por texto e tags
  const people = useMemo(() => {
    let result = allPeople;

    if (searchText.trim()) {
      const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const q = normalize(searchText.trim());
      result = result.filter(p =>
        normalize(p.name).includes(q) ||
        p.interests.some(t => normalize(t.name).includes(q))
      );
    }

    if (selectedTags.size > 0) {
      result = result.filter(p =>
        [...selectedTags].every(tag => p.interests.some(t => t.name === tag))
      );
    }

    return result.sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  }, [allPeople, searchText, selectedTags]);

  const toggleTag = useCallback((tag) => {
    setSelectedTags(prev => {
      const next = new Set(prev);
      if (next.has(tag)) {
        next.delete(tag);
      } else {
        next.add(tag);
      }
      return next;
    });
  }, []);

  const clearFilters = useCallback(() => {
    setSearchText('');
    setSelectedTags(new Set());
  }, []);

  return {
    people,
    allTags,
    searchText,
    setSearchText,
    selectedTags,
    toggleTag,
    clearFilters,
    totalCount: allPeople.length,
  };
}
