import { useState, useRef, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import Icon from '../components/ui/Icon.jsx';
import Dropdown from '../components/ui/Dropdown.jsx';
import { Days, DayLabels, TodayKey } from 'shared/types.js';
import { useReferencePicker } from '../hooks/useReferencePicker.js';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { queryAll } from '../db/helpers.js';

function formatList(list) {
  if (list.length === 0) return '';
  if (list.length === 1) return list[0];
  return list.slice(0, -1).join(', ') + ' e ' + list[list.length - 1];
}

function useFilterLists() {
  const { t, i18n } = useTranslation('showcase');
  const fallbackSpaces = useMemo(
    () => t('filter.fallback.spaces', { returnObjects: true }),
    [t, i18n.resolvedLanguage]
  );
  const fallbackTopicos = useMemo(
    () => t('filter.fallback.topics', { returnObjects: true }),
    [t, i18n.resolvedLanguage]
  );
  const { syncVersion } = useSyncContext();
  const spaces = useMemo(() => {
    try {
      const rows = queryAll(`SELECT content FROM items WHERE type = 'space' AND deleted_at IS NULL`);
      return rows.map(r => {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return c.name;
      }).filter(Boolean);
    } catch { return fallbackSpaces; }
  }, [syncVersion, fallbackSpaces]);
  const topicos = useMemo(() => {
    try {
      const rows = queryAll(`SELECT content FROM items WHERE type = 'tag' AND deleted_at IS NULL`);
      return rows.map(r => {
        const c = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        return c.name;
      }).filter(Boolean);
    } catch { return fallbackTopicos; }
  }, [syncVersion, fallbackTopicos]);
  return {
    spaces: spaces.length ? spaces : fallbackSpaces,
    topicos: topicos.length ? topicos : fallbackTopicos,
  };
}

/* Cores por scope — paleta harmonizada com CadernoFilterBar (rgba semi-transparente) */
const SCOPE_COLORS = [
  { bg: 'rgba(216,208,196,0.55)', fg: 'var(--soil)', border: 'rgba(0,0,0,0.06)' },         // Todas — creme
  { bg: 'rgba(74,124,89,0.18)', fg: '#4A7C59', border: 'rgba(74,124,89,0.15)' },           // Interesses — verde suave
  { bg: 'rgba(91,127,166,0.18)', fg: '#5B7FA6', border: 'rgba(91,127,166,0.15)' },         // Facilito — azul suave
  { bg: 'rgba(184,90,69,0.16)', fg: '#B85A45', border: 'rgba(184,90,69,0.13)' },           // Rodas — vermelho quente
];

/* Cor fg dos topicos */
const TOPICO_FG = 'var(--soil-mid)';

/* Cor do espaco (roxo terroso, igual ao CadernoFilterBar) */
const SPACE_COLOR = 'var(--purple)';

/* Barra de busca expansivel com autocomplete */
function SearchBar({ searchText, setSearchText, onSelectItem, onTextSearch, collapsed = false }) {
  const { t } = useTranslation('showcase');
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);
  const wrapRef = useRef(null);
  const { setSearchText: setRefSearch, results } = useReferencePicker();

  // Sync search text to reference picker
  useEffect(() => {
    setRefSearch(searchText);
  }, [searchText, setRefSearch]);

  // Auto-open when searchText is set externally (e.g. editing active search)
  useEffect(() => {
    if (searchText && !open) setOpen(true);
  }, [searchText]);

  // Focus input when opening
  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  // Click outside to close
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && searchText.trim()) {
      onTextSearch(searchText.trim());
      setOpen(false);
    }
    if (e.key === 'Escape') {
      setSearchText('');
      setOpen(false);
    }
  };

  const handleSelect = (item) => {
    if (item.type === 'activity') {
      navigate(`/atividade/${item.id}`);
      return;
    }
    onSelectItem(item);
    setSearchText('');
    setOpen(false);
  };

  const searchOverlay = open && (
    <div ref={wrapRef} style={{ position: 'absolute', top: collapsed ? -4 : 0, left: 0, right: 0, zIndex: 20 }}>
      <div style={{
        display: 'flex', alignItems: 'center', height: 38,
        background: 'var(--white)', borderRadius: '0 0 12px 12px',
        padding: '0 12px', gap: 8,
        border: '1px solid var(--sand)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
        animation: 'motion-wobble-settle var(--motion-duration-wobble) var(--motion-ease-out) 50ms',
        transformOrigin: 'center center',
      }}>
        <Icon name="search" size={14} color="var(--ink-light)" />
        <input
          ref={inputRef}
          type="text"
          value={searchText}
          onChange={e => setSearchText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('filter.search.placeholder')}
          style={{
            flex: 1, border: 'none', outline: 'none', background: 'transparent',
            fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink)',
          }}
        />
        <button onClick={() => { setSearchText(''); setOpen(false); }} style={{
          border: 'none', cursor: 'pointer', background: 'transparent', padding: 4,
          display: 'flex', alignItems: 'center',
        }}>
          <Icon name="x" size={13} color="var(--ink-muted)" />
        </button>
      </div>
      {searchText.trim() && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4,
          background: 'var(--white)', borderRadius: 12, padding: 6,
          border: '1px solid var(--sand)', boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
          maxHeight: 300, overflowY: 'auto',
        }}>
          <button onClick={() => { onTextSearch(searchText.trim()); setOpen(false); }} style={{
            display: 'flex', alignItems: 'center', gap: 8,
            width: '100%', padding: '10px 10px', background: 'none', border: 'none',
            borderRadius: 8, cursor: 'pointer', fontFamily: 'var(--font-body)',
            fontSize: 13, color: 'var(--ink)', textAlign: 'left',
          }}>
            <Icon name="search" size={14} color="var(--ink-muted)" />
            <span>{t('filter.search.searchFor')} "<strong>{searchText}</strong>"</span>
          </button>
          {results.length > 0 && <div style={{ height: 1, background: 'var(--sand)', margin: '4px 8px' }} />}
          {results.map(group => (
            <div key={group.type} style={{ marginBottom: 4 }}>
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-muted)',
                textTransform: 'uppercase', letterSpacing: 1, padding: '6px 8px 3px',
              }}>{group.label}</div>
              {group.items.slice(0, 5).map(item => (
                <button key={item.id} onClick={() => handleSelect(item)} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  width: '100%', padding: '8px 10px', background: 'none', border: 'none',
                  borderRadius: 8, cursor: 'pointer', fontFamily: 'var(--font-body)',
                  fontSize: 13, color: 'var(--ink)', textAlign: 'left',
                }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.content.emoji && <span style={{ fontSize: 15 }}>{item.content.emoji}</span>}
                    {item.type === 'tag' ? '#' : ''}{item.content.title || item.content.name || item.content.label}
                  </span>
                  <Icon name={item.type === 'activity' ? 'chevron' : 'plus'} size={13} color={item.type === 'activity' ? 'var(--ink-light)' : 'var(--leaf)'} />
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // In collapsed mode, render the overlay via portal into the parent container
  if (collapsed) {
    return <>
      <button onClick={() => setOpen(true)} style={{
        width: 36, height: 24, borderRadius: '0 0 10px 0',
        background: 'transparent', border: 'none', borderLeft: '1px solid var(--sand-mid)',
        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name="search" size={13} color={searchText ? 'var(--leaf)' : 'var(--ink-muted)'} />
      </button>
      {searchOverlay}
    </>;
  }

  if (!open) {
    return (
      <div style={{ width: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderLeft: '1px solid var(--sand-mid)' }}>
        <button onClick={() => setOpen(true)} style={{
          border: 'none', cursor: 'pointer', background: 'transparent', padding: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon name="search" size={13} color={searchText ? 'var(--leaf)' : 'var(--ink-light)'} />
        </button>
      </div>
    );
  }

  return searchOverlay;
}

/* Barra wobble reutilizavel — colapsavel, com dias integrados */
function BarraWobble({ scope, setScope, space, setSpace, topicos, setTopicos, keys, bump, searchText, setSearchText, onSelectItem, onTextSearch, selectedDay, onSelectDay, spaceList = [], topicoList = [] }) {
  const { t } = useTranslation('showcase');
  const [expanded, setExpanded] = useState(false);
  const [openSpace, setOpenSpace] = useState(false);
  const [openTopico, setOpenTopico] = useState(false);
  const scopeLabels = [
    t('filter.scope.all'),
    t('filter.scope.interests'),
    t('filter.scope.facilitate'),
    t('filter.scope.nodes'),
  ];
  const toggleSpace = (sp) => {
    setSpace(prev => prev.includes(sp) ? prev.filter(x => x !== sp) : [...prev, sp]);
    bump('space');
  };
  const toggleTopico = (t) => {
    setTopicos(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);
    bump('topico');
  };

  const hasFilters = scope > 0 || space.length > 0 || topicos.length > 0;
  const sc = SCOPE_COLORS[scope];

  // Day slider
  const railRef = useRef(null);
  const scopeRailRef = useRef(null);
  const [slider, setSlider] = useState({ left: 0, width: 0, ready: false });
  const [scopeSlider, setScopeSlider] = useState({ left: 0, width: 0, ready: false });
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const idx = Days.indexOf(selectedDay);
    const cells = rail.querySelectorAll('[data-daycell]');
    const cell = cells[idx];
    if (!cell) return;
    setSlider({ left: cell.offsetLeft, width: cell.offsetWidth, ready: true });
  }, [selectedDay]);

  useEffect(() => {
    const rail = scopeRailRef.current;
    if (!rail) return;
    const cells = rail.querySelectorAll('[data-scopecell]');
    const cell = cells[scope];
    if (!cell) return;
    setScopeSlider({ left: cell.offsetLeft, width: cell.offsetWidth, ready: true });
  }, [scope, expanded]);

  const weekdayRow = (
    <div style={{ display: 'flex', padding: '6px 6px 3px' }}>
      {Days.map(day => {
        const label = DayLabels[day];
        const highlight = day === selectedDay || day === TodayKey;
        return (
          <span key={day} style={{
            flex: 1, textAlign: 'center',
            fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 0.5,
            textTransform: 'uppercase',
            color: highlight ? 'var(--soil)' : 'var(--ink-soft)',
            fontWeight: highlight ? 700 : 500,
          }}>{label.short}</span>
        );
      })}
    </div>
  );

  const dayRail = (
    <div ref={railRef} style={{
      display: 'flex', position: 'relative', padding: '4px 3px',
      borderRadius: '10px 10px 0 0',
      borderBottom: '1px solid rgba(0,0,0,0.04)',
    }}>
      {slider.ready && <div style={{
        position: 'absolute', top: 2, bottom: 2, left: slider.left, width: slider.width,
        borderRadius: 8,
        pointerEvents: 'none',
        transition: 'left var(--motion-duration-fast) var(--motion-ease-out), width var(--motion-duration-fast) var(--motion-ease-out)',
        willChange: 'left, width',
      }}>
        <span key={`dw-${selectedDay}`} style={{
          position: 'absolute', inset: 0, borderRadius: 8,
          background: 'rgba(191, 58, 48, 0.12)',
          border: '1.5px solid rgba(191, 58, 48, 0.22)',
          animation: 'motion-wobble-settle var(--motion-duration-wobble) var(--motion-ease-out) var(--motion-delay-wobble)',
          transformOrigin: 'center center',
        }} />
      </div>}
      {Days.map(day => {
        const label = DayLabels[day];
        const isActive = day === selectedDay;
        const isToday = day === TodayKey;
        return (
          <button key={day} data-daycell onClick={() => onSelectDay(day)} style={{
            flex: 1, padding: '7px 0', border: 'none', background: 'transparent',
            borderRadius: 8, cursor: 'pointer', position: 'relative', zIndex: 1,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            WebkitTapHighlightColor: 'transparent',
          }}>
            <span style={{
              fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1,
              fontWeight: isActive || isToday ? 700 : 500,
              color: isActive ? 'var(--red)' : isToday ? 'var(--soil)' : 'var(--ink-muted)',
            }}>{label.num}</span>
            {isToday && <span style={{
              width: 12, height: 2, borderRadius: 1,
              background: isActive ? 'var(--red)' : 'var(--leaf-soft)',
              position: 'absolute', bottom: 3,
            }} />}
          </button>
        );
      })}
    </div>
  );

  // Collapsed: days + thin filter strip
  if (!expanded) {
    const dots = [];
    if (scope > 0) dots.push({ color: SCOPE_COLORS[scope].fg });
    if (topicos.length > 0) dots.push({ color: TOPICO_FG });

    return (
      <div style={{ margin: '0 20px' }}>
        {weekdayRow}
        <div style={{ background: 'var(--sand)', borderRadius: 10, padding: '3px 0 0', position: 'relative', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)' }}>
        {dayRail}
        <div style={{ display: 'flex', alignItems: 'center', height: 28, position: 'relative' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <button onClick={() => setOpenSpace(!openSpace)} style={{
              height: 30, border: 'none', cursor: 'pointer',
              background: 'transparent',
              borderRadius: 8, position: 'relative',
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '0 16px 0 20px',
            }}>
              {space.length > 0 && <span key={`sp-c-${keys.space}`} style={{
                position: 'absolute', inset: 0, borderRadius: 8,
                background: 'rgba(139,110,153,0.18)', border: '1.5px solid rgba(139,110,153,0.18)', zIndex: 0,
                animation: 'motion-wobble-settle var(--motion-duration-wobble) var(--motion-ease-out) var(--motion-delay-wobble)',
                transformOrigin: 'center center',
              }} />}
              <span style={{ position: 'relative', zIndex: 1, display: 'flex' }}><Icon name="pin" size={11} color={space.length > 0 ? SPACE_COLOR : 'var(--ink-light)'} /></span>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: space.length > 0 ? SPACE_COLOR : 'var(--ink-light)', fontWeight: space.length > 0 ? 600 : 500, position: 'relative', zIndex: 1 }}>
                {space.length > 0 ? (space.length === 1 ? space[0] : `${space.length} espacos`) : 'Espaço'}
              </span>
              {space.length > 0 && <span onClick={e => { e.stopPropagation(); setSpace([]); bump('space'); }} style={{ display: 'flex', position: 'relative', zIndex: 2 }}><Icon name="x" size={9} color={SPACE_COLOR} /></span>}
            </button>
            <Dropdown open={openSpace} setOpen={setOpenSpace} items={spaceList} selected={space} onSelect={toggleSpace} color="purple" multi />
          </div>
          <span style={{ flex: 1 }} />
          <button onClick={() => setExpanded(true)} style={{
            height: '100%', border: 'none', cursor: 'pointer',
            background: 'transparent',
            display: 'flex', alignItems: 'center', gap: 5,
            padding: '0 0 0 12px',
          }}>
            {dots.length > 0 ? (
              <span style={{ display: 'flex', gap: 3 }}>
                {dots.map((d, i) => (
                  <span key={i} style={{
                    width: 5, height: 5, borderRadius: '50%', background: d.color,
                  }} />
                ))}
              </span>
            ) : (
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600,
                color: 'var(--ink-muted)', letterSpacing: 0.5,
              }}>{t('filter.label')}</span>
            )}
            <Icon name="filter" size={12} color={hasFilters ? sc.fg : 'var(--ink-muted)'} />
          </button>
          <span style={{ width: 1, height: 12, background: 'rgba(0,0,0,0.1)', margin: '0 6px' }} />
          <button onClick={() => setExpanded(true)} style={{
            height: '100%', border: 'none', cursor: 'pointer',
            background: 'transparent', padding: '0 14px 0 6px',
            display: 'flex', alignItems: 'center',
          }}>
            <Icon name="search" size={14} color={searchText ? 'var(--leaf)' : 'var(--ink-muted)'} />
          </button>
        </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ margin: '0 20px' }}>
      {weekdayRow}
      <div style={{ background: 'var(--sand)', borderRadius: 10, padding: '3px 0 0', position: 'relative', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)' }}>
      {dayRail}
      {/* Scope pills */}
      <div ref={scopeRailRef} style={{
        display: 'flex', height: 28,
        position: 'relative',
        borderBottom: '1px solid var(--sand-mid)',
      }}>
        {scopeSlider.ready && <div style={{
          position: 'absolute', top: 2, bottom: 2, left: scopeSlider.left, width: scopeSlider.width,
          borderRadius: 7, pointerEvents: 'none', zIndex: 0,
          transition: 'left var(--motion-duration-lens-slide) var(--motion-ease-out), width var(--motion-duration-lens-slide) var(--motion-ease-out)',
          willChange: 'left, width',
        }}>
          <span key={`sc-${keys.scope}`} style={{
            position: 'absolute', inset: 0, borderRadius: 7,
            background: sc.bg, border: `1.5px solid ${sc.border}`,
            animation: 'motion-wobble-settle var(--motion-duration-wobble) var(--motion-ease-out) var(--motion-delay-wobble)',
            transformOrigin: 'center center',
          }} />
        </div>}
        {scopeLabels.map((label, i) => {
          const sc = SCOPE_COLORS[i];
          return (
            <button key={i} data-scopecell onClick={() => { setScope(i === scope ? 0 : i); bump('scope'); }} style={{
              flex: 1, border: 'none', cursor: 'pointer', position: 'relative', zIndex: 1,
              background: 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRight: i < scopeLabels.length - 1 ? '1px solid var(--sand-mid)' : 'none',
            }}>
              <span style={{
                fontFamily: 'var(--font-body)', fontSize: 12,
                color: scope === i ? sc.fg : 'var(--ink-light)',
                fontWeight: scope === i ? 600 : 400,
              }}>{label}</span>
            </button>
          );
        })}
      </div>
      {/* Bottom row: espaco + topico + busca + colapsar */}
      <div style={{
        display: 'flex', height: 24, position: 'relative',
      }}>
        <div style={{ flex: 1, position: 'relative', borderRight: '1px solid var(--sand-mid)' }}>
          <button onClick={() => setOpenSpace(!openSpace)} style={{
            width: '100%', height: '100%', border: 'none', cursor: 'pointer',
            background: 'transparent', position: 'relative', zIndex: 1,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
          }}>
            {space.length > 0 && <span key={`sp-${keys.space}`} style={{
              position: 'absolute', inset: 2, borderRadius: 6,
              background: 'rgba(139,110,153,0.18)', border: '1.5px solid rgba(139,110,153,0.13)', zIndex: -1,
              animation: 'motion-wobble-settle var(--motion-duration-wobble) var(--motion-ease-out) var(--motion-delay-wobble)',
              transformOrigin: 'center center',
            }} />}
            <Icon name="pin" size={10} color={space.length > 0 ? SPACE_COLOR : 'var(--ink-light)'} />
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: space.length > 0 ? SPACE_COLOR : 'var(--ink-light)', fontWeight: space.length > 0 ? 600 : 400 }}>
              {space.length > 0 ? (space.length === 1 ? space[0] : `${space.length} ${t('filter.spacesCount')}`) : t('filter.spaceFallback')}
            </span>
            {space.length > 0 && <span onClick={e => { e.stopPropagation(); setSpace([]); bump('space'); }} style={{ display: 'flex', zIndex: 2 }}><Icon name="x" size={8} color={SPACE_COLOR} /></span>}
          </button>
          <Dropdown open={openSpace} setOpen={setOpenSpace} items={spaceList} selected={space} onSelect={toggleSpace} color="purple" multi />
        </div>
        <div style={{ flex: 1, position: 'relative', borderRight: '1px solid var(--sand-mid)' }}>
          <button onClick={() => setOpenTopico(!openTopico)} style={{
            width: '100%', height: '100%', border: 'none', cursor: 'pointer',
            background: 'transparent', position: 'relative', zIndex: 1,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
          }}>
            {topicos.length > 0 && <span key={`tp-${keys.topico}`} style={{
              position: 'absolute', inset: 2, borderRadius: 6,
              background: 'rgba(160,150,135,0.25)', border: '1.5px solid rgba(160,150,135,0.15)', zIndex: -1,
              animation: 'motion-wobble-settle var(--motion-duration-wobble) var(--motion-ease-out) var(--motion-delay-wobble)',
              transformOrigin: 'center center',
            }} />}
            <Icon name="tag" size={10} color={topicos.length ? TOPICO_FG : 'var(--ink-light)'} />
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: topicos.length ? TOPICO_FG : 'var(--ink-light)', fontWeight: topicos.length ? 600 : 400 }}>
              {topicos.length ? (topicos.length === 1 ? topicos[0] : t('filter.topicsCount', { count: topicos.length })) : t('filter.topicFallback')}
            </span>
            {topicos.length > 0 && <span onClick={e => { e.stopPropagation(); setTopicos([]); bump('topico'); }} style={{ display: 'flex', zIndex: 2 }}><Icon name="x" size={8} color={TOPICO_FG} /></span>}
          </button>
          <Dropdown open={openTopico} setOpen={setOpenTopico} items={topicoList} selected={topicos} onSelect={toggleTopico} color="sand" align="right" multi />
        </div>
        <SearchBar searchText={searchText} setSearchText={setSearchText} onSelectItem={onSelectItem} onTextSearch={onTextSearch} />
        <div style={{ width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderLeft: '1px solid var(--sand-mid)' }}>
          <button onClick={() => setExpanded(false)} style={{
            border: 'none', cursor: 'pointer', background: 'transparent', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transform: 'rotate(180deg)',
          }}>
            <Icon name="chevron" size={10} color="var(--ink-light)" />
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}

/* Frase reutilizavel */
function Frase({ scope, setScope, space, setSpace, topicos, setTopicos, searchText, personFilter, setPersonFilter, bump, style: fs, spaceList = [], topicoList = [] }) {
  const { t } = useTranslation('showcase');
  const [openSpace, setOpenSpace] = useState(false);
  const [openTopico, setOpenTopico] = useState(false);
  const scopeFrase = [
    t('filter.phrase.scopeAll'),
    t('filter.phrase.scopeInterest'),
    t('filter.phrase.scopeFacilitate'),
    t('filter.phrase.scopeNodes'),
  ];
  const scopeColors = [null, '#4A7C59', '#5B7FA6', '#B85A45'];

  const { font, size, baseColor, wordColor, weight, italic, underline, lineHeight } = fs;

  const word = (active, fgColor, onClick, text, extra) => (
    <span onClick={onClick} style={{
      color: active ? fgColor : wordColor,
      fontWeight: weight, cursor: 'pointer', fontStyle: 'normal',
      borderBottom: `1.5px ${underline} ${active ? fgColor : 'var(--sand-mid)'}`,
      paddingBottom: 1,
      transition: 'color var(--motion-duration-base) var(--motion-ease-standard)',
    }}>{text}{extra}</span>
  );

  const clearX = (fgColor, onClear) => (
    <span onClick={e => { e.stopPropagation(); onClear(); }} style={{
      marginLeft: 2, fontSize: size * 0.75, opacity: 0.5, fontStyle: 'normal',
      cursor: 'pointer', color: fgColor,
    }}>x</span>
  );

  const toggleTopico = (t) => {
    setTopicos(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);
    bump('topico');
  };

  const formatTopicos = (list) => {
    if (list.length <= 1) return list.join('');
    return list.slice(0, -1).join(', ') + t('filter.phrase.andSeparator') + list[list.length - 1];
  };
  const topicosText = formatTopicos(topicos);

  const toggleSpace = (sp) => {
    setSpace(prev => prev.includes(sp) ? prev.filter(x => x !== sp) : [...prev, sp]);
    bump('space');
  };

  const hasAny = scope > 0 || space.length > 0 || topicos.length > 0 || searchText || personFilter;

  if (!hasAny) return null;

  return (
    <div style={{ padding: '8px 24px 6px' }}>
      <p style={{
        fontFamily: font, fontSize: size, color: baseColor,
        lineHeight, margin: 0, fontStyle: italic ? 'italic' : 'normal',
      }}>
        {t('filter.phrase.prefix')}{' '}

        {/* Scope */}
        {scope > 0 && <>
          {word(true, scopeColors[scope], () => setScope((scope % 3) + 1), scopeFrase[scope],
            clearX(scopeColors[scope], () => setScope(0))
          )}
          {' '}
        </>}

        {/* Espaco */}
        {space.length > 0 && <>
          {t('filter.phrase.in')}{' '}
          <span style={{ position: 'relative', display: 'inline' }}>
            {word(true, SPACE_COLOR, () => setOpenSpace(!openSpace),
              formatList(space),
              clearX(SPACE_COLOR, () => { setSpace([]); bump('space'); })
            )}
            <Dropdown open={openSpace} setOpen={setOpenSpace} items={spaceList}
              selected={space} onSelect={toggleSpace} color="purple" multi />
          </span>
          {' '}
        </>}

        {/* Topicos */}
        {topicos.length > 0 && <>
          {t('filter.phrase.about')}{' '}
          <span style={{ position: 'relative', display: 'inline' }}>
            {word(true, TOPICO_FG, () => setOpenTopico(!openTopico), topicosText,
              clearX(TOPICO_FG, () => { setTopicos([]); bump('topico'); })
            )}
            <Dropdown open={openTopico} setOpen={setOpenTopico} items={topicoList}
              selected={topicos} onSelect={toggleTopico} color="sand" align="right" multi />
          </span>
          {' '}
        </>}

        {/* Busca por texto */}
        {searchText && <>
          {' '}{t('filter.phrase.with')} "<span style={{ fontStyle: 'normal', color: 'var(--ink-soft)', fontWeight: weight }}>{searchText}</span>"
        </>}

        {/* Filtro por pessoa */}
        {personFilter && <>
          {' '}{t('filter.phrase.by')}{' '}
          <span style={{ fontStyle: 'normal', color: 'var(--leaf)', fontWeight: weight, cursor: 'pointer',
            borderBottom: `1.5px ${underline} var(--leaf)`, paddingBottom: 1 }}
            onClick={() => setPersonFilter(null)}>
            {personFilter.name}
            <span style={{ marginLeft: 2, fontSize: size * 0.75, opacity: 0.5, fontStyle: 'normal', cursor: 'pointer', color: 'var(--leaf)' }}>x</span>
          </span>
        </>}
      </p>
    </div>
  );
}

/* Banner de busca ativa com botao de cancelar */
function SearchActiveBanner({ textFilter, onClear, onEdit }) {
  const { t } = useTranslation('showcase');
  return (
    <div style={{
      margin: '10px 20px 0', padding: '10px 14px',
      background: 'var(--white)', borderRadius: 10,
      border: '1px solid var(--sand)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    }}>
      <span onClick={onEdit} style={{
        fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-muted)',
        display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer',
      }}>
        <Icon name="search" size={13} color="var(--ink-light)" />
        {t('filter.search.active')} "<strong style={{ color: 'var(--ink)', fontWeight: 600 }}>{textFilter}</strong>"
      </span>
      <button onClick={onClear} style={{
        border: 'none', cursor: 'pointer', padding: '4px 12px',
        borderRadius: 6, background: 'var(--sand)',
        fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 600,
        color: 'var(--red)', display: 'flex', alignItems: 'center', gap: 4,
      }}>
        <Icon name="x" size={10} color="var(--red)" />
        {t('filter.search.clear')}
      </button>
    </div>
  );
}

/* Combo: frase + barra + day/results
   layout: 'frase-barra-days' | 'barra-frase-days' | 'barra-days-frase' | 'days-barra-frase'
*/
export function FilterCombo({ fraseStyle, selectedDay, onSelectDay, scope, onScopeChange, spaceName, onSpaceChange, topicFilter, onTopicChange, textFilter: extTextFilter, onTextFilterChange, personFilter: extPersonFilter, onPersonFilterChange }) {
  return <Combo fraseStyle={fraseStyle} selectedDay={selectedDay} onSelectDay={onSelectDay}
    extScope={scope} onScopeChange={onScopeChange}
    extSpace={spaceName} onSpaceChange={onSpaceChange}
    extTopicos={topicFilter} onTopicChange={onTopicChange}
    extTextFilter={extTextFilter} onTextFilterChange={onTextFilterChange}
    extPersonFilter={extPersonFilter} onPersonFilterChange={onPersonFilterChange} />;
}

function Combo({ fraseStyle, selectedDay: extSel, onSelectDay: extOnSelect, extScope, onScopeChange, extSpace, onSpaceChange, extTopicos, onTopicChange, extTextFilter, onTextFilterChange, extPersonFilter, onPersonFilterChange }) {
  // Use external state if provided, internal otherwise
  const [intScope, setIntScope] = useState(0);
  const scope = extScope ?? intScope;
  const setScope = onScopeChange ?? setIntScope;

  const [intSpace, setIntSpace] = useState([]);
  const space = extSpace ?? intSpace;
  const setSpace = onSpaceChange ?? setIntSpace;

  const [intTopicos, setIntTopicos] = useState([]);
  const topicos = extTopicos ?? intTopicos;
  const setTopicos = onTopicChange ?? setIntTopicos;

  const [searchText, setSearchText] = useState('');

  const [intTextFilter, setIntTextFilter] = useState('');
  const textFilter = extTextFilter ?? intTextFilter;
  const setTextFilter = onTextFilterChange ?? setIntTextFilter;

  const [intPersonFilter, setIntPersonFilter] = useState(null);
  const personFilter = extPersonFilter ?? intPersonFilter;
  const setPersonFilter = onPersonFilterChange ?? setIntPersonFilter;

  const [intSel, setIntSel] = useState(TodayKey);
  const sel = extSel ?? intSel;
  const setSel = extOnSelect ?? setIntSel;
  const { spaces: spaceList, topicos: topicoList } = useFilterLists();
  const [keys, setKeys] = useState({ scope: 0, space: 0, topico: 0 });
  const bump = (field) => setKeys(k => ({ ...k, [field]: k[field] + 1 }));

  const handleSelectItem = (item) => {
    if (item.type === 'tag') {
      const name = item.content.name;
      const next = topicos.includes(name) ? topicos : [...topicos, name];
      setTopicos(next);
      bump('topico');
    } else if (item.type === 'space') {
      setSpace(item.content.name || item.content.label);
      bump('space');
    } else if (item.type === 'person') {
      setPersonFilter({ id: item.id, name: item.content.name });
    } else if (item.type === 'node') {
      setTextFilter(item.content.title || item.content.name || '');
      setSearchText('');
    }
  };

  const handleTextSearch = (text) => {
    setTextFilter(text);
    setSearchText('');
  };

  const clearSearch = () => {
    setTextFilter('');
    setSearchText('');
  };

  const editSearch = () => {
    setSearchText(textFilter);
    setTextFilter('');
  };

  const isSearching = !!textFilter;

  const frase = <Frase scope={scope} setScope={setScope} space={space} setSpace={setSpace}
    topicos={topicos} setTopicos={setTopicos} searchText={textFilter} personFilter={personFilter} setPersonFilter={setPersonFilter}
    bump={bump} style={fraseStyle}
    spaceList={spaceList} topicoList={topicoList} />;
  const barra = <BarraWobble scope={scope} setScope={setScope} space={space} setSpace={setSpace}
    topicos={topicos} setTopicos={setTopicos} keys={keys} bump={bump}
    searchText={searchText} setSearchText={setSearchText}
    onSelectItem={handleSelectItem} onTextSearch={handleTextSearch}
    selectedDay={sel} onSelectDay={setSel}
    spaceList={spaceList} topicoList={topicoList} />;

  if (isSearching) {
    return (
      <div>
        <div>{barra}</div>
        <SearchActiveBanner textFilter={textFilter} onClear={clearSearch} onEdit={editSearch} />
        <div>{frase}</div>
      </div>
    );
  }

  return (
    <div>
      <div>{barra}</div>
      <div>{frase}</div>
    </div>
  );
}

/* Showcase */
export default function FilterShowcase() {
  const { t } = useTranslation('showcase');
  const section = { marginBottom: 40 };
  const lbl = {
    fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5,
    textTransform: 'uppercase', color: 'var(--ink-muted)',
    padding: '0 24px 10px', display: 'block',
  };
  const divider = { height: 1, background: 'var(--sand)', margin: '0 20px 40px' };
  const eStyle = {
    font: 'var(--font-mono)', size: 11, baseColor: 'var(--ink-muted)',
    wordColor: 'var(--ink-soft)', weight: 700, italic: false, underline: 'dotted', lineHeight: 2.4,
  };

  return (
    <div style={{ padding: '24px 0 40px', flex: 1, overflowY: 'auto' }}>
      <h1 style={{
        fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 700,
        color: 'var(--soil)', padding: '0 24px 24px',
      }}>{t('filter.title')}</h1>

      <div style={section}>
        <span style={lbl}>{t('filter.subtitle')}</span>
        <Combo fraseStyle={eStyle} />
      </div>
    </div>
  );
}
