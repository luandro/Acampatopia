import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/layout/TopBar.jsx';
import Icon from '../components/ui/Icon.jsx';
import { useRodas } from '../hooks/useRodas.js';
import { useScrollBehavior } from '../hooks/useScrollBehavior.js';
import { useNavHiddenOnScroll } from '../hooks/useShellNav.js';
import { SCROLL_HIDE_PRESETS } from '../config/scroll.js';
import { rodaColor } from '../config/rodaColors.js';
import s from './Rodas.module.css';

const MAX_TAGS = 3;

function CollapsibleTags({ tags, navigate, max = MAX_TAGS }) {
  const [expanded, setExpanded] = useState(false);
  if (!Array.isArray(tags) || tags.length === 0) return null;
  const visible = expanded ? tags : tags.slice(0, max);
  const hiddenCount = tags.length - max;
  return (
    <div className={s.tagRow}>
      {visible.map((tag) => (
        <span
          key={tag.id}
          className={s.tagChip}
          onClick={(e) => { e.stopPropagation(); navigate(`/topicos/${encodeURIComponent(tag.id)}`); }}
        >
          {tag.name}
        </span>
      ))}
      {!expanded && hiddenCount > 0 && (
        <button type="button" className={s.tagMore} onClick={(e) => { e.stopPropagation(); setExpanded(true); }}>
          +{hiddenCount}
        </button>
      )}
    </div>
  );
}

export default function Rodas() {
  const { t } = useTranslation('rodas');
  const navigate = useNavigate();
  const { mine, explore, searchText, setSearchText } = useRodas();
  const { collapsed, onScroll } = useScrollBehavior(SCROLL_HIDE_PRESETS.rodas);
  useNavHiddenOnScroll(collapsed);

  const pinned = mine.filter(n => n.pinned);
  const regular = mine.filter(n => !n.pinned);

  return (
    <>
      <TopBar title={t('list.topBar.title')} sub={t('list.topBar.sub')} collapsed={collapsed} />

      <div className={s.search}>
        <label className={s.searchBox}>
          <Icon name="search" size={16} color="var(--ink-light)" />
          <input
            className={s.searchInput}
            type="text"
            placeholder={t('list.searchPlaceholder')}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </label>
      </div>

      <div className={s.content} onScroll={onScroll}>
        {pinned.map((n) => {
          const c = rodaColor(n.emoji, n.color);
          return (
            <button
              key={n.id}
              className={s.heroCard}
              style={{ background: c.bg }}
              onClick={() => navigate(`/rodas/${n.id}`)}
            >
              <div className={s.heroTop}>
                <div className={s.heroEmoji}>{n.emoji}</div>
                <div className={s.heroInfo}>
                  <div className={s.heroTitle}>{n.title}</div>
                  <div className={s.heroMeta}>
                    {t('list.memberCount', { count: n.memberCount })}
                  </div>
                </div>
              </div>
              {n.description && (
                <div className={s.heroDesc}>{n.description}</div>
              )}
            </button>
          );
        })}

        {regular.length > 0 && (<>
          <div className={s.sectionLabel}>{t('list.participatingLabel')}</div>
          <div className={s.mineGrid}>
            {regular.map((n) => {
              const c = rodaColor(n.emoji, n.color);
              return (
                <button
                  key={n.id}
                  className={s.gridCard}
                  style={{ background: c.bg }}
                  onClick={() => navigate(`/rodas/${n.id}`)}
                >
                  <span className={s.gridEmoji}>{n.emoji}</span>
                  <span className={s.gridTitle}>{n.title}</span>
                </button>
              );
            })}
          </div>
        </>)}

        {mine.length === 0 && (
          <div className={s.emptyBlock}>
            {t('list.emptyParticipating')}
          </div>
        )}

        <div className={s.exploreSection}>
          <div className={s.sectionLabel}>{t('list.exploreLabel')}</div>

          {explore.map((n) => {
            const c = rodaColor(n.emoji, n.color);
            return (
              <button
                key={n.id}
                className={s.exploreItem}
                onClick={() => navigate(`/rodas/${n.id}`)}
              >
                <div className={s.exploreEmoji} style={{ background: c.light }}>{n.emoji}</div>
                <div className={s.exploreInfo}>
                  <div className={s.exploreTitleRow}>
                    <span className={s.exploreTitle}>{n.title}</span>
                    <span className={s.exploreCount}>{n.memberCount}</span>
                  </div>
                  {n.description && (
                    <div className={s.exploreDesc}>{n.description}</div>
                  )}
                  <CollapsibleTags tags={n.tags} navigate={navigate} />
                </div>
              </button>
            );
          })}

          <button className={s.newCard} onClick={() => navigate('/rodas/nova')}>
            <Icon name="plus" size={18} color="var(--ink-muted)" />
            <span className={s.newLabel}>{t('list.newNode')}</span>
          </button>

          {explore.length === 0 && (
            <div className={s.emptyExplore}>{t('list.emptyExplore')}</div>
          )}
        </div>
      </div>
    </>
  );
}
