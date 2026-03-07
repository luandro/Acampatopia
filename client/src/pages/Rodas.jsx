import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/layout/TopBar.jsx';
import Icon from '../components/ui/Icon.jsx';
import { useRodas } from '../hooks/useRodas.js';
import { useScrollBehavior } from '../hooks/useScrollBehavior.js';
import { useNavHiddenOnScroll } from '../hooks/useShellNav.js';
import { SCROLL_HIDE_PRESETS } from '../config/scroll.js';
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
        <div className={s.sectionLabel}>{t('list.participatingLabel')}</div>

        {pinned.length > 0 && (
          <div className={s.officials}>
            {pinned.map((n) => (
              <button
                key={n.id}
                className={s.officialCard}
                onClick={() => navigate(`/rodas/${n.id}`)}
              >
                <div className={s.officialEmoji}>{n.emoji}</div>
                <div className={s.officialMain}>
                  <span className={s.officialTitle}>{n.title}</span>
                  <div className={`${s.peopleMeta} ${s.peopleMetaInline} ${s.peopleMetaCompact}`}>
                    <Icon name="people" size={12} color="var(--ink-light)" />
                    <span>{n.memberCount}</span>
                  </div>
                </div>
                <span className={s.officialBadge}>{t('list.badges.general')}</span>
                <span className={s.chevron}>›</span>
              </button>
            ))}
          </div>
        )}

        {regular.map((n) => (
          <button
            key={n.id}
            className={s.personalItem}
            onClick={() => navigate(`/rodas/${n.id}`)}
          >
            <div className={s.personalEmoji}>{n.emoji}</div>
            <div className={s.personalInfo}>
              <div className={s.personalTitleRow}>
                <span className={s.personalTitle}>{n.title}</span>
                <div className={`${s.peopleMeta} ${s.peopleMetaInline}`}>
                  <Icon name="people" size={12} color="var(--ink-light)" />
                  <span>{n.memberCount}</span>
                </div>
              </div>
              <CollapsibleTags tags={n.tags} navigate={navigate} />
            </div>
            <span className={s.personalChevron}>›</span>
          </button>
        ))}

        {mine.length === 0 && (
          <div className={s.emptyBlock}>
            {t('list.emptyParticipating')}
          </div>
        )}

        <div className={s.exploreSection}>
          <div className={s.sectionLabel}>{t('list.exploreLabel')}</div>
          <div className={s.exploreGrid}>
            {explore.map((n) => (
              <button
                key={n.id}
                className={s.exploreCard}
                onClick={() => navigate(`/rodas/${n.id}`)}
              >
                <div className={s.exploreHeader}>
                  <div className={s.exploreEmoji}>{n.emoji}</div>
                  <div className={s.exploreTitle}>{n.title}</div>
                  <div className={`${s.peopleMeta} ${s.peopleMetaInline}`}>
                    <Icon name="people" size={12} color="var(--ink-light)" />
                    <span>{n.memberCount}</span>
                  </div>
                </div>
                <div className={s.exploreDesc}>{n.description}</div>
                <CollapsibleTags tags={n.tags} navigate={navigate} max={2} />
              </button>
            ))}

            <button className={s.newCard} onClick={() => navigate('/rodas/nova')}>
              <Icon name="plus" size={18} color="var(--ink-muted)" />
              <span className={s.newLabel}>{t('list.newNode')}</span>
            </button>
          </div>
          {explore.length === 0 && (
            <div className={s.emptyExplore}>{t('list.emptyExplore')}</div>
          )}
        </div>
      </div>
    </>
  );
}
