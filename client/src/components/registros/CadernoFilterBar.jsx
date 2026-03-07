import { useState, useMemo, useRef, useEffect, useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import Dropdown from '../ui/Dropdown.jsx';
import { POST_TYPES } from 'shared/types.js';
import { ScopeFilter } from '../../hooks/useRegistros.js';
import { useSyncContext } from '../../contexts/SyncContext.jsx';
import { useReferencePicker } from '../../hooks/useReferencePicker.js';
import { queryAll } from '../../db/helpers.js';
import s from './CadernoFilterBar.module.css';

function buildScopeItems(t) {
  return [
    { key: ScopeFilter.ALL, label: t('filter.scope.all'), bg: 'rgba(216,208,196,0.55)', fg: 'var(--soil)', border: 'rgba(0,0,0,0.06)' },
    { key: ScopeFilter.MY_ACTIVITIES, label: t('filter.scope.activities'), bg: 'rgba(74,124,89,0.18)', fg: '#4A7C59', border: 'rgba(74,124,89,0.15)' },
    { key: ScopeFilter.MY_NODES, label: t('filter.scope.nodes'), bg: 'rgba(184,90,69,0.16)', fg: '#B85A45', border: 'rgba(184,90,69,0.13)' },
  ];
}

const TOPICO_FG = 'var(--soil-mid)';
const SPACE_COLOR = 'var(--purple)';
const ENTITY_COLORS = {
  activity: '#4A7C59',
  person: '#5B7FA6',
  node: '#B85A45',
};

const TYPE_PILL_BG = {
  note: 'rgba(160,150,135,0.35)',
  moment: 'rgba(198,125,74,0.22)',
  idea: 'rgba(200,155,42,0.20)',
  question: 'rgba(91,127,166,0.20)',
  tip: 'rgba(74,124,89,0.20)',
};

export default function CadernoFilterBar({
  scopeFilter, setScopeFilter,
  typeFilter, setTypeFilter,
  textFilter, setTextFilter,
  topicFilter, setTopicFilter,
  spaceFilter, setSpaceFilter,
  entityFilter, setEntityFilter,
  disabled = false,
}) {
  const { t, i18n } = useTranslation('registros');
  const scopeItems = useMemo(() => buildScopeItems(t), [t, i18n.resolvedLanguage]);
  const { syncVersion } = useSyncContext();
  const [expanded, setExpanded] = useState(false);
  const [openTopico, setOpenTopico] = useState(false);
  const [openSpace, setOpenSpace] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localSearchText, setLocalSearchText] = useState('');
  const [scopeWobbleKey, setScopeWobbleKey] = useState(0);
  const [typeKeys, setTypeKeys] = useState({});
  const scopeRailRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchWrapRef = useRef(null);
  const [slider, setSlider] = useState({ left: 0, width: 0, ready: false });
  const { setSearchText: setRefSearch, results: searchResults } = useReferencePicker();

  // Measure active scope cell position for sliding highlight (before paint to avoid flicker)
  useLayoutEffect(() => {
    const rail = scopeRailRef.current;
    if (!rail) return;
    const idx = scopeItems.findIndex(si => si.key === scopeFilter);
    const cells = rail.querySelectorAll('[data-scopecell]');
    const cell = cells[idx];
    if (!cell) return;
    setSlider({
      left: cell.offsetLeft,
      width: cell.offsetWidth,
      ready: true,
    });
  }, [scopeFilter, expanded, scopeItems]);

  // Sync local search text to reference picker
  useEffect(() => { setRefSearch(localSearchText); }, [localSearchText, setRefSearch]);

  // Focus search input when opening
  useEffect(() => {
    if (searchOpen && searchInputRef.current) searchInputRef.current.focus();
  }, [searchOpen]);

  // Click outside to close search
  useEffect(() => {
    if (!searchOpen) return;
    const handler = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [searchOpen]);

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && localSearchText.trim()) {
      setTextFilter(localSearchText.trim());
      setLocalSearchText('');
      setSearchOpen(false);
    }
    if (e.key === 'Escape') {
      setLocalSearchText('');
      setSearchOpen(false);
    }
  };

  const handleSearchSelect = (item) => {
    if (item.type === 'tag') {
      const name = item.content.name;
      if (name && !topicFilter.includes(name)) {
        setTopicFilter(prev => [...prev, name]);
      }
    } else if (item.type === 'space') {
      setSpaceFilter(item.id);
    } else if (item.type === 'activity' || item.type === 'person' || item.type === 'node') {
      const label = item.content.title || item.content.name || item.content.label || '';
      setEntityFilter({ id: item.id, type: item.type, label: label || item.id });
    } else {
      // For other types, use the name/title as text search
      setTextFilter(item.content.title || item.content.name || item.content.label || '');
    }
    setLocalSearchText('');
    setSearchOpen(false);
  };

  // Load topic names from DB
  const topicoList = useMemo(() => {
    try {
      return queryAll(`SELECT content FROM items WHERE type = 'tag' AND deleted_at IS NULL`)
        .map(r => { try { return JSON.parse(r.content).name; } catch { return null; } })
        .filter(Boolean);
    } catch { return []; }
  }, [syncVersion]);

  // Load space names from DB
  const spaceList = useMemo(() => {
    try {
      return queryAll(`SELECT id, content FROM items WHERE type = 'space' AND deleted_at IS NULL`)
        .map(r => {
          try {
            const parsed = JSON.parse(r.content);
            if (!parsed?.name) return null;
            return { id: r.id, name: parsed.name };
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    } catch { return []; }
  }, [syncVersion]);

  const spaceNameById = useMemo(() => {
    const map = {};
    for (const sp of spaceList) map[sp.id] = sp.name;
    return map;
  }, [spaceList]);
  const activeSpaceName = spaceFilter ? (spaceNameById[spaceFilter] || spaceFilter) : '';

  const toggleType = (key) => {
    setTypeFilter(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    setTypeKeys(prev => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
  };

  const toggleTopico = (name) => {
    setTopicFilter(prev => prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name]);
  };

  const hasExtraFilters = typeFilter.size > 0 || topicFilter.length > 0 || textFilter || spaceFilter || entityFilter;
  const hasAnyFilter = scopeFilter !== ScopeFilter.ALL || hasExtraFilters;

  const activeScopeItem = scopeItems.find(si => si.key === scopeFilter) || scopeItems[0];

  // Build colored dots for collapsed state
  const dots = [];
  if (typeFilter.size > 0) {
    for (const t of POST_TYPES) {
      if (typeFilter.has(t.key)) dots.push(t.color);
    }
  }
  if (topicFilter.length > 0) dots.push(TOPICO_FG);
  if (spaceFilter) dots.push(SPACE_COLOR);
  if (entityFilter) dots.push(ENTITY_COLORS[entityFilter.type] || 'var(--blue)');
  if (textFilter) dots.push('var(--ink-muted)');

  // ── Search overlay (same pattern as Agenda SearchBar) ──
  const searchOverlay = searchOpen && (
    <div ref={searchWrapRef} className={s.searchOverlay}>
      <div className={s.searchOverlayBar}>
        <Icon name="search" size={14} color="var(--ink-light)" />
        <input
          ref={searchInputRef}
          type="text"
          value={localSearchText}
          onChange={e => setLocalSearchText(e.target.value)}
          onKeyDown={handleSearchKeyDown}
          placeholder={t('filter.search.placeholder')}
          className={s.searchOverlayInput}
        />
        <button className={s.searchOverlayClose} onClick={() => { setLocalSearchText(''); setSearchOpen(false); }}>
          <Icon name="x" size={13} color="var(--ink-muted)" />
        </button>
      </div>
      {localSearchText.trim() && (
        <div className={s.searchOverlayResults}>
          <button className={s.searchResultRow} onClick={() => { setTextFilter(localSearchText.trim()); setLocalSearchText(''); setSearchOpen(false); }}>
            <Icon name="search" size={14} color="var(--ink-muted)" />
            <span>{t('filter.search.searchFor')} "<strong>{localSearchText}</strong>"</span>
          </button>
          {searchResults.length > 0 && <div className={s.searchResultDivider} />}
          {searchResults.map(group => (
            <div key={group.type} className={s.searchResultGroup}>
              <div className={s.searchResultGroupLabel}>{group.label}</div>
              {group.items.slice(0, 5).map(item => (
                <button key={item.id} className={s.searchResultRow} onClick={() => handleSearchSelect(item)}>
                  <span className={s.searchResultName}>
                    {item.content.emoji && <span className={s.searchResultEmoji}>{item.content.emoji}</span>}
                    {item.type === 'tag' ? '#' : ''}{item.content.title || item.content.name || item.content.label}
                  </span>
                  <Icon name="plus" size={13} color="var(--leaf)" />
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // ── Scope buttons (shared) ──
  const scopeButtons = scopeItems.map((si) => {
    const active = scopeFilter === si.key;
    return (
      <button
        key={si.key}
        data-scopecell
        className={s.scopeBtn}
        onClick={() => setScopeFilter(si.key)}
      >
        <span
          className={`${s.scopeLabel} ${active ? s.scopeLabelActive : ''}`}
          style={active ? { color: activeScopeItem.fg } : undefined}
        >{si.label}</span>
      </button>
    );
  });

  const scopeSlider = slider.ready && (
    <div
      className={s.scopeSlider}
      style={{
        left: slider.left,
        width: slider.width,
      }}
      onTransitionEnd={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.propertyName !== 'left') return;
        setScopeWobbleKey(k => k + 1);
      }}
    >
      <span
        key={`sc-${scopeWobbleKey}`}
        className={`${s.scopeSliderPlate} ${scopeWobbleKey > 0 ? s.scopeSliderWobble : ''}`}
        style={{
          background: activeScopeItem.bg,
          borderColor: activeScopeItem.border,
        }}
      />
    </div>
  );

  // ── Collapsed ──
  if (!expanded) {
    return (
      <>
        <div className={`${s.bar} ${disabled ? s.barDisabled : ''}`}>
          <div ref={scopeRailRef} className={s.collapsedRow}>
            {scopeSlider}
            {scopeButtons}
            <span className={s.divider} />
            <button className={s.filterDotsBtn} onClick={() => setExpanded(true)}>
              <span className={s.filterLabel}>{t('filter.label')}</span>
              {dots.length > 0 && (
                <span className={s.dots}>
                  {dots.map((color, i) => (
                    <span key={i} className={s.dot} style={{ background: color }} />
                  ))}
                </span>
              )}
            </button>
            <span className={s.divider} />
            <button className={s.collapsedSearchBtn} onClick={() => { setExpanded(true); setSearchOpen(true); }}>
              <Icon name="search" size={13} color={textFilter || entityFilter ? 'var(--leaf)' : 'var(--ink-muted)'} />
            </button>
          </div>
        </div>
        {hasAnyFilter && (
          <Frase
            scopeFilter={scopeFilter} setScopeFilter={setScopeFilter}
            typeFilter={typeFilter} setTypeFilter={setTypeFilter}
            topicFilter={topicFilter} setTopicFilter={setTopicFilter}
            textFilter={textFilter}
            entityFilter={entityFilter} setEntityFilter={setEntityFilter}
            spaceFilter={spaceFilter} setSpaceFilter={setSpaceFilter}
            spaceLabel={activeSpaceName}
          />
        )}
      </>
    );
  }

  // ── Expanded ──
  return (
    <>
      <div className={`${s.bar} ${disabled ? s.barDisabled : ''}`}>
        <div ref={scopeRailRef} className={s.scopeRow}>
          {scopeSlider}
          {scopeButtons}
        </div>

        {/* Type pills row */}
        <div className={s.typeRow}>
          {POST_TYPES.map(t => {
            const active = typeFilter.has(t.key);
            return (
              <button
                key={`${t.key}-${active ? typeKeys[t.key] || 0 : 'off'}`}
                className={`${s.typeBtn} ${active ? s.typeBtnActive : ''}`}
                onClick={() => toggleType(t.key)}
              >
                {active && <span className={s.typeHighlight} style={{ background: TYPE_PILL_BG[t.key] || t.bg }} />}
                <Icon name={t.icon} size={13} color={active ? t.color : 'var(--ink-light)'} style={{ position: 'relative', zIndex: 1 }} />
                {active && <span style={{ position: 'relative', zIndex: 1, color: t.color }}>{t.label}</span>}
              </button>
            );
          })}
        </div>

        {/* Extras row */}
        <div className={s.extrasRow}>
          {/* Space dropdown (first, like Agenda) */}
          <div className={s.extraCell}>
            <button className={s.extraBtn} onClick={() => setOpenSpace(!openSpace)}>
              {spaceFilter && <span className={s.extraHighlight} style={{ background: 'rgba(139,110,153,0.18)' }} />}
              <Icon name="pin" size={10} color={spaceFilter ? SPACE_COLOR : 'var(--ink-light)'} style={{ position: 'relative', zIndex: 1 }} />
              <span className={s.extraLabel} style={spaceFilter ? { color: SPACE_COLOR, fontWeight: 600, position: 'relative', zIndex: 1 } : { position: 'relative', zIndex: 1 }}>
                {activeSpaceName || t('filter.spaceFallback')}
              </span>
              {spaceFilter && (
                <span className={s.clearBtn} onClick={e => { e.stopPropagation(); setSpaceFilter(null); }}>
                  <Icon name="x" size={8} color={SPACE_COLOR} />
                </span>
              )}
            </button>
            <Dropdown
              open={openSpace}
              setOpen={setOpenSpace}
              items={spaceList}
              selected={spaceFilter}
              onSelect={(sp) => setSpaceFilter(sp.id)}
              color="purple"
              getItemKey={(sp) => sp.id}
              getItemLabel={(sp) => sp.name}
            />
          </div>

          {/* Topico dropdown */}
          <div className={s.extraCell}>
            <button className={s.extraBtn} onClick={() => setOpenTopico(!openTopico)}>
              {topicFilter.length > 0 && <span className={s.extraHighlight} style={{ background: 'rgba(160,150,135,0.25)' }} />}
              <Icon name="tag" size={10} color={topicFilter.length ? TOPICO_FG : 'var(--ink-light)'} style={{ position: 'relative', zIndex: 1 }} />
              <span className={s.extraLabel} style={topicFilter.length ? { color: TOPICO_FG, fontWeight: 600, position: 'relative', zIndex: 1 } : { position: 'relative', zIndex: 1 }}>
                {topicFilter.length
                  ? (topicFilter.length === 1 ? topicFilter[0] : t('filter.topicsCount', { count: topicFilter.length }))
                  : t('filter.topicFallback')}
              </span>
              {topicFilter.length > 0 && (
                <span className={s.clearBtn} onClick={e => { e.stopPropagation(); setTopicFilter([]); }}>
                  <Icon name="x" size={8} color={TOPICO_FG} />
                </span>
              )}
            </button>
            <Dropdown open={openTopico} setOpen={setOpenTopico} items={topicoList} selected={topicFilter} onSelect={toggleTopico} color="sand" align="right" multi />
          </div>

          {/* Search button */}
          <div className={s.searchBtnCell}>
            <button className={s.extraBtn} onClick={() => setSearchOpen(true)}>
              {(textFilter || entityFilter) && <span className={s.extraHighlight} style={{ background: entityFilter ? `${ENTITY_COLORS[entityFilter.type] || 'var(--blue)'}22` : 'rgba(130,130,130,0.15)' }} />}
              <Icon name="search" size={11} color={textFilter || entityFilter ? (entityFilter ? ENTITY_COLORS[entityFilter.type] || 'var(--blue)' : 'var(--ink-muted)') : 'var(--ink-light)'} style={{ position: 'relative', zIndex: 1 }} />
              {(textFilter || entityFilter) && (() => {
                const hasText = !!textFilter;
                const hasEntity = !!entityFilter;
                const count = (hasText ? 1 : 0) + (hasEntity ? 1 : 0);
                const fg = entityFilter ? ENTITY_COLORS[entityFilter.type] || 'var(--blue)' : 'var(--ink-muted)';
                let label;
                if (count > 1) {
                  label = t('filter.search.multiSearch');
                } else if (hasEntity) {
                  const raw = entityFilter.label;
                  label = raw.length > 10 ? raw.slice(0, 10) + '…' : raw;
                } else {
                  label = textFilter.length > 10 ? textFilter.slice(0, 10) + '…' : textFilter;
                }
                return (
                  <span className={s.extraLabel} style={{ color: fg, fontWeight: 600, position: 'relative', zIndex: 1 }}>
                    {label}
                  </span>
                );
              })()}
              {(textFilter || entityFilter) && (
                <span className={s.clearBtn} onClick={e => { e.stopPropagation(); setTextFilter(''); setEntityFilter(null); }}>
                  <Icon name="x" size={8} color={entityFilter ? ENTITY_COLORS[entityFilter.type] || 'var(--blue)' : 'var(--ink-muted)'} />
                </span>
              )}
            </button>
          </div>

          {/* Collapse button */}
          <button className={s.collapseBtn} onClick={() => setExpanded(false)}>
            <span className={s.collapseIcon}>
              <Icon name="chevron" size={10} color="var(--ink-light)" />
            </span>
          </button>
        </div>
        {searchOverlay}
      </div>

      {/* Frase natural */}
      {hasAnyFilter && (
        <Frase
          scopeFilter={scopeFilter} setScopeFilter={setScopeFilter}
          typeFilter={typeFilter} setTypeFilter={setTypeFilter}
          topicFilter={topicFilter} setTopicFilter={setTopicFilter}
          textFilter={textFilter}
          entityFilter={entityFilter} setEntityFilter={setEntityFilter}
          spaceFilter={spaceFilter} setSpaceFilter={setSpaceFilter}
          spaceLabel={activeSpaceName}
        />
      )}
    </>
  );
}

function Frase({
  scopeFilter,
  setScopeFilter,
  typeFilter,
  setTypeFilter,
  topicFilter,
  setTopicFilter,
  textFilter,
  entityFilter,
  setEntityFilter,
  spaceFilter,
  setSpaceFilter,
  spaceLabel,
}) {
  const { t } = useTranslation('registros');
  const scopeLabels = {
    [ScopeFilter.MY_ACTIVITIES]: t('filter.phrase.scopeActivities'),
    [ScopeFilter.MY_NODES]: t('filter.phrase.scopeNodes'),
  };
  const scopeColors = {
    [ScopeFilter.MY_ACTIVITIES]: '#4A7C59',
    [ScopeFilter.MY_NODES]: '#B85A45',
  };

  const typeLabels = POST_TYPES.reduce((acc, t) => { acc[t.key] = t.label.toLowerCase(); return acc; }, {});
  const activeTypes = POST_TYPES.filter(t => typeFilter.has(t.key));

  const hasScope = scopeFilter !== ScopeFilter.ALL;
  const hasTypes = activeTypes.length > 0;
  const hasTopics = topicFilter.length > 0;
  const hasText = !!textFilter;
  const hasEntity = !!entityFilter;
  const hasSpace = !!spaceFilter;

  if (!hasScope && !hasTypes && !hasTopics && !hasText && !hasEntity && !hasSpace) return null;

  const formatList = (items) => {
    if (items.length <= 1) return items.join('');
    return items.slice(0, -1).join(', ') + t('filter.phrase.andSeparator') + items[items.length - 1];
  };

  return (
    <div className={s.frase}>
      <p className={s.fraseText}>
        {t('filter.phrase.prefix')}{' '}

        {hasScope && (
          <>
            <span
              className={s.fraseWord}
              style={{ color: scopeColors[scopeFilter], borderBottom: `1.5px dotted ${scopeColors[scopeFilter]}` }}
              onClick={() => {
                const scopes = [ScopeFilter.MY_ACTIVITIES, ScopeFilter.MY_NODES];
                const idx = scopes.indexOf(scopeFilter);
                setScopeFilter(scopes[(idx + 1) % scopes.length]);
              }}
            >
              {scopeLabels[scopeFilter]}
              <span className={s.fraseClear} style={{ color: scopeColors[scopeFilter] }} onClick={e => { e.stopPropagation(); setScopeFilter(ScopeFilter.ALL); }}>x</span>
            </span>
            {' '}
          </>
        )}

        {hasSpace && (
          <>
            {t('filter.phrase.in')}{' '}
            <span
              className={s.fraseWord}
              style={{ color: SPACE_COLOR, borderBottom: `1.5px dotted ${SPACE_COLOR}` }}
              onClick={() => setSpaceFilter(null)}
            >
              {spaceLabel || spaceFilter}
              <span className={s.fraseClear} style={{ color: SPACE_COLOR }}>x</span>
            </span>
            {' '}
          </>
        )}

        {hasTypes && (
          <>
            {t('filter.phrase.type')}{' '}
            {activeTypes.map((typeItem, i) => (
              <span key={typeItem.key}>
                <span
                  className={s.fraseWord}
                  style={{ color: typeItem.color, borderBottom: `1.5px dotted ${typeItem.color}` }}
                  onClick={() => toggleTypeInSet(typeItem.key, setTypeFilter)}
                >
                  {typeLabels[typeItem.key]}
                  <span className={s.fraseClear} style={{ color: typeItem.color }} onClick={e => { e.stopPropagation(); toggleTypeInSet(typeItem.key, setTypeFilter); }}>x</span>
                </span>
                {i < activeTypes.length - 1 ? (i === activeTypes.length - 2 ? t('filter.phrase.andSeparator') : ', ') : ' '}
              </span>
            ))}
          </>
        )}

        {hasTopics && (
          <>
            {t('filter.phrase.about')}{' '}
            <span
              className={s.fraseWord}
              style={{ color: TOPICO_FG, borderBottom: `1.5px dotted ${TOPICO_FG}` }}
              onClick={() => setTopicFilter([])}
            >
              {formatList(topicFilter)}
              <span className={s.fraseClear} style={{ color: TOPICO_FG }}>x</span>
            </span>
            {' '}
          </>
        )}

        {hasEntity && (
          <>
            {t('filter.phrase.referencing')}{' '}
            <span
              className={s.fraseWord}
              style={{
                color: ENTITY_COLORS[entityFilter.type] || 'var(--blue)',
                borderBottom: `1.5px dotted ${ENTITY_COLORS[entityFilter.type] || 'var(--blue)'}`,
              }}
              onClick={() => setEntityFilter(null)}
            >
              {entityFilter.label}
              <span className={s.fraseClear} style={{ color: ENTITY_COLORS[entityFilter.type] || 'var(--blue)' }}>x</span>
            </span>
            {' '}
          </>
        )}

        {hasText && (
          <>
            {t('filter.phrase.with')} "<span style={{ fontStyle: 'normal', color: 'var(--ink-soft)', fontWeight: 700 }}>{textFilter}</span>"
          </>
        )}
      </p>
    </div>
  );
}

function toggleTypeInSet(key, setter) {
  setter(prev => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  });
}
