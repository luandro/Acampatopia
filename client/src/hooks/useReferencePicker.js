import { useState, useMemo, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { queryAll } from '../db/helpers.js';

const ALLOWED_TYPES = ['activity', 'person', 'node', 'tag', 'space'];
const PICKER_DEBOUNCE_MS = 250;
const MAX_RESULTS = 30;

/**
 * Hook para o ReferencePicker: busca items por tipo com LIKE no content.
 */
export function useReferencePicker() {
  const { t, i18n } = useTranslation('registros');
  const [searchText, setSearchText] = useState('');
  const [debouncedText, setDebouncedText] = useState('');
  const [selectedRefs, setSelectedRefs] = useState([]);
  const typeLabels = useMemo(() => ({
    activity: t('referencePicker.typeLabels.activity'),
    person: t('referencePicker.typeLabels.person'),
    node: t('referencePicker.typeLabels.node'),
    tag: t('referencePicker.typeLabels.tag'),
    space: t('referencePicker.typeLabels.space'),
  }), [t, i18n.resolvedLanguage]);

  useEffect(() => {
    if (!searchText.trim()) {
      setDebouncedText('');
      return;
    }
    const timer = setTimeout(() => setDebouncedText(searchText), PICKER_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText]);

  const results = useMemo(() => {
    const q = debouncedText.trim();
    if (q.length < 1) return [];

    const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const nq = normalize(q);

    // Prefilter in SQL and keep the final accent-insensitive match in JS.
    const placeholders = ALLOWED_TYPES.map(() => '?').join(',');
    const rows = queryAll(
      `SELECT id, type, content FROM items
       WHERE type IN (${placeholders})
         AND deleted_at IS NULL
         AND lower(content) LIKE lower(?)
       ORDER BY created_at DESC
       LIMIT ?`,
      [...ALLOWED_TYPES, `%${q}%`, MAX_RESULTS]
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
      if (!groups[item.type]) groups[item.type] = { type: item.type, label: typeLabels[item.type] || item.type, items: [] };
      groups[item.type].items.push(item);
    }

    return Object.values(groups);
  }, [debouncedText, typeLabels]);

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
