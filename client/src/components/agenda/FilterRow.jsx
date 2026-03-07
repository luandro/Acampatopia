import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import s from './FilterRow.module.css';

export default function FilterRow({
  onlyMine, setOnlyMine,
  spaceFilter, setSpaceFilter,
  spaces, filteredCount, totalCount,
  compact = false,
}) {
  const { t } = useTranslation('agenda');
  const [showSpaces, setShowSpaces] = useState(false);

  const hasFilters = onlyMine || spaceFilter;

  // Resolve space name for display
  const activeSpaceName = spaceFilter
    ? (() => {
        const space = spaces.find(sp => {
          const c = typeof sp.content === 'string' ? JSON.parse(sp.content) : sp.content;
          return sp.id === spaceFilter;
        });
        if (!space) return t('filterRow.space');
        const c = typeof space.content === 'string' ? JSON.parse(space.content) : space.content;
        return c.name;
      })()
    : null;

  return (
    <div className={`${s.row} ${compact ? s.rowCompact : ''}`}>
      <button
        className={`${s.pill} ${compact ? s.pillCompact : ''} ${onlyMine ? s.pillActive : ''}`}
        onClick={() => setOnlyMine(!onlyMine)}
      >
        {onlyMine && <Icon name="check" size={14} color="var(--leaf)" />}
        <span className={s.pillLabel}>{t('filterRow.myAgenda')}</span>
      </button>

      <div className={s.spaceWrap}>
        <button
          className={`${s.pill} ${compact ? s.pillCompact : ''} ${spaceFilter ? s.pillSpace : ''}`}
          onClick={() => setShowSpaces(!showSpaces)}
        >
          <Icon name="pin" size={14} color={spaceFilter ? 'var(--clay)' : 'var(--ink-light)'} />
          <span className={s.pillLabel}>{activeSpaceName || t('filterRow.space')}</span>
          {spaceFilter && (
            <span
              className={s.clear}
              onClick={(e) => { e.stopPropagation(); setSpaceFilter(null); setShowSpaces(false); }}
            >
              <Icon name="x" size={12} color="var(--clay)" />
            </span>
          )}
        </button>

        {showSpaces && (
          <>
            <div className={s.backdrop} onClick={() => setShowSpaces(false)} />
            <div className={s.dropdown}>
              {spaces.map(sp => {
                const c = typeof sp.content === 'string' ? JSON.parse(sp.content) : sp.content;
                const isSelected = spaceFilter === sp.id;
                return (
                  <button
                    key={sp.id}
                    className={`${s.option} ${isSelected ? s.optionActive : ''}`}
                    onClick={() => { setSpaceFilter(sp.id); setShowSpaces(false); }}
                  >
                    <Icon name="pin" size={14} color={isSelected ? 'var(--leaf)' : 'var(--ink-light)'} />
                    <span>{c.name}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {hasFilters && !compact && (
        <span className={s.count}>{filteredCount}</span>
      )}
    </div>
  );
}
