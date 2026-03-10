import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import TopBar from '../components/layout/TopBar.jsx';
import Icon from '../components/ui/Icon.jsx';
import s from './Mapa.module.css';

/* ── Component ── */

export default function Mapa() {
  const { t, i18n } = useTranslation('mapa');
  const collections = useMemo(
    () => t('demo.collections', { returnObjects: true }),
    [t, i18n.resolvedLanguage]
  );
  const points = useMemo(
    () => t('demo.points', { returnObjects: true }),
    [t, i18n.resolvedLanguage]
  );
  const addPointEmojis = useMemo(
    () => t('demo.addPointEmojis', { returnObjects: true }),
    [t, i18n.resolvedLanguage]
  );
  const [tab, setTab] = useState('camp');
  const [tabWobbleKey, setTabWobbleKey] = useState(0);
  const [tabSlider, setTabSlider] = useState({ left: 0, width: 0, ready: false });
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [showAddPoint, setShowAddPoint] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [focused, setFocused] = useState(null);
  const [hidden, setHidden] = useState(() => {
    const cols = t('demo.collections', { returnObjects: true });
    return new Set(Array.isArray(cols) ? cols.map(c => c.id) : []);
  });
  const [sheetPhase, setSheetPhase] = useState(1);
  const tabsRef = useRef(null);
  const wobbleTimerRef = useRef(null);

  const toggleHidden = (id) => setHidden(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    if (focused === id) setFocused(null);
    return next;
  });

  const isVisible = (colId) => {
    if (focused) return colId === focused;
    return !hidden.has(colId);
  };

  const visiblePoints = points.filter(p => isVisible(p.colId));
  const sel = selectedPoint ? points.find(p => p.id === selectedPoint) : null;
  const focusedCol = focused ? collections.find(c => c.id === focused) : null;
  const pinnedCols = collections.filter(c => c.pinned);
  const otherCols = collections.filter(c => !c.pinned);

  useEffect(() => {
    const rail = tabsRef.current;
    if (!rail) return;
    const active = rail.querySelector(`[data-maptab="${tab}"]`);
    if (!active) return;
    setTabSlider({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
  }, [tab]);

  useEffect(() => {
    const handleResize = () => {
      const rail = tabsRef.current;
      if (!rail) return;
      const active = rail.querySelector(`[data-maptab="${tab}"]`);
      if (!active) return;
      setTabSlider({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [tab]);

  useEffect(() => () => {
    if (wobbleTimerRef.current) window.clearTimeout(wobbleTimerRef.current);
  }, []);

  const triggerPostSlideWobble = () => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--motion-duration-lens-slide').trim();
    let delayMs = 140;
    if (raw.endsWith('ms')) delayMs = Number.parseFloat(raw);
    else if (raw.endsWith('s')) delayMs = Number.parseFloat(raw) * 1000;
    if (wobbleTimerRef.current) window.clearTimeout(wobbleTimerRef.current);
    wobbleTimerRef.current = window.setTimeout(() => {
      setTabWobbleKey(k => k + 1);
    }, Math.max(30, Number.isFinite(delayMs) ? delayMs + 12 : 152));
  };

  const handleTabChange = (nextTab) => {
    if (nextTab === tab) return;
    setTab(nextTab);
    triggerPostSlideWobble();
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <TopBar title={t('page.title')} />

      {/* SubTabs */}
      <div className={s.tabs} ref={tabsRef}>
        {tabSlider.ready && (
          <div
            className={s.tabSlider}
            style={{ left: tabSlider.left, width: tabSlider.width }}
          >
            <span
              key={`mapa-tab-wobble-${tabWobbleKey}`}
              className={`${s.tabSliderPlate} ${tabWobbleKey > 0 ? s.tabSliderWobble : ''}`}
            />
          </div>
        )}
        <button data-maptab="camp" className={`${s.tab} ${tab === 'camp' ? s.tabActive : ''}`} onClick={() => handleTabChange('camp')}>
          {t('tabs.camp')}
        </button>
        <button data-maptab="world" className={`${s.tab} ${tab === 'world' ? s.tabActive : ''}`} onClick={() => handleTabChange('world')}>
          {t('tabs.world')}
        </button>
      </div>

      {/* Map area */}
      <div className={s.mapArea}>
        <div className={`${s.mapBg} ${tab === 'camp' ? s.mapCamp : s.mapWorld}`}>

          {/* Banner "em breve" — below collection bar */}
          {!showAddPoint && !showFilters && (
            <div className={s.banner}>
              <span className={s.bannerIcon}>🚧</span>
              <span className={s.bannerText}>{t('page.banner')}</span>
            </div>
          )}

          {/* Points */}
          {tab === 'camp' && visiblePoints.map(p => {
            const isSel = selectedPoint === p.id;
            const isOrg = p.colId === 'espaços';
            return (
              <div
                key={p.id}
                className={`${s.point} ${isSel ? s.pointSelected : ''}`}
                style={{ top: p.top, left: p.left }}
                onClick={() => { setSelectedPoint(p.id); setShowFilters(false); setShowAddPoint(false); }}
              >
                <div className={[
                  s.pointCircle,
                  isOrg ? s.pointCircleOrg : s.pointCircleUser,
                  isSel ? s.pointCircleSelected : '',
                ].filter(Boolean).join(' ')}>
                  {p.emoji}
                </div>
                <span className={s.pointLabel}>{p.label}</span>
              </div>
            );
          })}

          {/* World tab */}
          {tab === 'world' && (
            <div className={s.worldPlaceholder}>
              <div className={s.worldCard}>
                {t('page.worldEngine')}<br/>
                <span className={s.worldSub}>{t('page.worldSub')}</span>
              </div>
            </div>
          )}

          {/* GPS dot */}
          {tab === 'camp' && <div className={s.gpsDot} />}
        </div>

        {/* ── Collection sheet ── */}
        {showFilters && (
          <div className={`${s.sheet} ${sheetPhase === 2 ? s.sheetFull : s.sheetPeek}`}>
            <div className={s.sheetHeader}>
              <div className={s.sheetHeaderRow}>
                <span className={s.sheetTitle}>{t('sheet.title')}</span>
                <div className={s.sheetActions}>
                  {focused && (
                    <span
                      style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--clay)', fontWeight: 600, cursor: 'pointer' }}
                      onClick={() => setFocused(null)}
                    >{t('sheet.clear')}</span>
                  )}
                  <button className={s.sheetNewBtn}>
                    <Icon name="plus" size={14} color="var(--leaf)" />
                    <span className={s.sheetNewLabel}>{t('sheet.new')}</span>
                  </button>
                  <button className={s.sheetClose} onClick={() => { setShowFilters(false); setSheetPhase(1); }}>
                    <Icon name="x" size={14} color="var(--ink-muted)" />
                  </button>
                </div>
              </div>
            </div>

            <div className={s.sheetList}>
              {pinnedCols.map(col => (
                <CollectionCard
                  key={col.id} col={col}
                  hidden={hidden} focused={focused}
                  onToggle={toggleHidden}
                  onFocus={(id) => { setFocused(focused === id ? null : id); if (focused !== id) setShowFilters(false); }}
                />
              ))}
              {pinnedCols.length > 0 && <div style={{ height: 6 }} />}
              {otherCols.map(col => (
                <CollectionCard
                  key={col.id} col={col}
                  hidden={hidden} focused={focused}
                  onToggle={toggleHidden}
                  onFocus={(id) => { setFocused(focused === id ? null : id); if (focused !== id) setShowFilters(false); }}
                />
              ))}
            </div>

            <button className={s.sheetHandle} onClick={() => setSheetPhase(sheetPhase === 2 ? 1 : 2)}>
              <div className={s.sheetHandleBar} />
              <span className={s.sheetHandleLabel}>{sheetPhase === 2 ? t('sheet.collapse') : t('sheet.viewAll')}</span>
            </button>
          </div>
        )}

        {/* ── Selected point detail ── */}
        {sel && !showAddPoint && !showFilters && (
          <div className={s.pointDetail}>
            <div className={s.pointDetailInner}>
              <div className={`${s.pointDetailEmoji} ${sel.colId === 'espaços' ? s.pointDetailEmojiOrg : s.pointDetailEmojiUser}`}>
                {sel.emoji}
              </div>
              <div className={s.pointDetailBody}>
                <div className={s.pointDetailTitleRow}>
                  <span className={s.pointDetailTitle}>{sel.label}</span>
                  {sel.colId === 'espaços' && <span className={s.pointDetailOfficial}>{t('detail.official')}</span>}
                </div>
                <p className={s.pointDetailDesc}>{sel.desc}</p>
                <div className={s.pointDetailCreator}>{t('detail.by')} {sel.creator}</div>
                <div className={s.pointDetailLinks}>
                  {(() => {
                    const col = collections.find(x => x.id === sel.colId);
                    return col ? (
                      <span className={`${s.pointDetailChip} ${s.pointDetailChipSand}`}
                        onClick={(e) => { e.stopPropagation(); setFocused(col.id); setSelectedPoint(null); }}>
                        <span style={{ fontSize: 11 }}>{col.emoji}</span>
                        <span className={s.pointDetailChipSandText}>{col.name}</span>
                      </span>
                    ) : null;
                  })()}
                  {sel.activity && (
                    <span className={`${s.pointDetailChip} ${s.pointDetailChipLeaf}`}>
                      <Icon name="calendar" size={12} color="var(--leaf)" />
                      <span className={s.pointDetailChipLeafText}>{sel.activity}</span>
                    </span>
                  )}
                  {sel.roda && (
                    <span className={`${s.pointDetailChip} ${s.pointDetailChipLeaf}`}>
                      <span style={{ fontSize: 11 }}>🌱</span>
                      <span className={s.pointDetailChipLeafText}>{sel.roda}</span>
                    </span>
                  )}
                </div>
              </div>
              <button className={s.pointDetailClose} onClick={() => setSelectedPoint(null)}>
                <Icon name="x" size={14} color="var(--ink-muted)" />
              </button>
            </div>
          </div>
        )}

        {/* ── Add point overlay ── */}
        {showAddPoint && (
          <div className={s.addPoint}>
            <div className={s.addPointHeader}>
              <span className={s.addPointTitle}>{t('addPoint.title')}</span>
              <button className={s.addPointClose} onClick={() => setShowAddPoint(false)}>
                <Icon name="x" size={14} color="var(--ink-muted)" />
              </button>
            </div>
            <div className={s.addPointEmojis}>
              {addPointEmojis.map((e, i) => (
                <div key={i} className={`${s.addPointEmojiBtn} ${i === 0 ? s.addPointEmojiBtnActive : ''}`}>{e}</div>
              ))}
            </div>
            <div className={s.addPointInput}>{t('addPoint.name')}</div>
            <div className={s.addPointTextarea}>{t('addPoint.description')}</div>
            <div className={s.addPointActions}>
              <button className={s.addPointAction}>
                <Icon name="calendar" size={14} color="var(--ink-light)" />
                <span>{t('addPoint.linkActivity')}</span>
              </button>
              <button className={s.addPointAction}>
                <span style={{ fontSize: 12 }}>📂</span>
                <span>{t('addPoint.collection')}</span>
              </button>
            </div>
            <button className={s.addPointSave}>{t('addPoint.save')}</button>
          </div>
        )}

        {/* FAB */}
        {!showAddPoint && !sel && !showFilters && (
          <button className={s.fab} onClick={() => setShowAddPoint(true)}>
            <Icon name="plus" size={18} color="var(--white)" />
          </button>
        )}

        {/* ── Collection bar (top of map) ── */}
        {!showAddPoint && !sel && !showFilters && (
          <div className={s.collectionBar} onClick={() => { setShowFilters(true); setSheetPhase(1); setSelectedPoint(null); }}>
            {focusedCol ? (
              <>
                <span style={{ fontSize: 15 }}>{focusedCol.emoji}</span>
                <span className={s.collectionBarFocusedName}>
                  {focusedCol.name}
                  <span className={s.collectionBarFocusedCount}>{t('collectionBar.pointsCount', { count: focusedCol.count })}</span>
                </span>
                <button className={s.collectionBarClear} onClick={(e) => { e.stopPropagation(); setFocused(null); }}>
                  {t('sheet.clear')}
                </button>
                <Icon name="chevron" size={14} color="var(--ink-light)" />
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                  stroke="var(--ink-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  style={{ flexShrink: 0 }}>
                  <rect x="3" y="3" width="7" height="7" rx="1.5"/>
                  <rect x="14" y="3" width="7" height="7" rx="1.5"/>
                  <rect x="3" y="14" width="7" height="7" rx="1.5"/>
                  <rect x="14" y="14" width="7" height="7" rx="1.5"/>
                </svg>
                <span className={s.collectionBarLabel}>
                  {t('sheet.title')}
                  <span className={s.collectionBarCount}> · {t('collectionBar.activeCount', { count: collections.length - hidden.size })}</span>
                </span>
                <Icon name="chevron" size={14} color="var(--ink-light)" />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── CollectionCard (internal) ── */

function CollectionCard({ col, hidden, focused, onToggle, onFocus }) {
  const { t } = useTranslation('mapa');
  const isOff = hidden.has(col.id);
  const isFoc = focused === col.id;

  return (
    <div
      className={`${s.colCard} ${isOff ? s.colCardOff : ''}`}
      onClick={() => onFocus(col.id)}
    >
      <div className={`${s.colEmoji} ${isFoc ? s.colEmojiFocused : ''}`}>{col.emoji}</div>
      <div className={s.colInfo}>
        <div className={s.colNameRow}>
          <span className={`${s.colName} ${isFoc ? s.colNameFocused : ''}`}>{col.name}</span>
          {col.pinned && <span className={s.colPinned}>{t('collectionCard.pinned')}</span>}
          <span className={s.colCount}>{col.count}</span>
        </div>
        <div className={s.colOrigins}>
          {col.origins.map((o, i) => (
            <span key={i}>
              {i > 0 && ' · '}
              {o.emoji && <span className={s.colOriginEmoji}>{o.emoji} </span>}
              {o.label}
            </span>
          ))}
        </div>
      </div>
      <button
        className={`${s.toggle} ${isOff ? s.toggleOff : s.toggleOn}`}
        onClick={(e) => { e.stopPropagation(); onToggle(col.id); }}
      >
        <div className={`${s.toggleKnob} ${isOff ? s.toggleKnobOff : s.toggleKnobOn}`} />
      </button>
    </div>
  );
}
