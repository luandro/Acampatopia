import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import s from './NowBanner.module.css';

export default function NowBanner({ activities, onScrollToNow }) {
  const { t } = useTranslation('agenda');
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);

  if (!activities?.length) return null;

  const handleHeaderClick = () => {
    const opening = !expanded;
    setExpanded(opening);
    if (opening && onScrollToNow) {
      // Wait for React re-render + banner expansion to settle
      requestAnimationFrame(() => requestAnimationFrame(onScrollToNow));
    }
  };

  return (
    <div className={s.wrap}>
      <button className={s.header} onClick={handleHeaderClick}>
        <span className={s.dot} />
        <span className={s.label}>{t('nowBanner.label')}</span>
        <span className={s.title}>{activities[0].title}</span>
        {activities.length > 1 && (
          <span className={s.count}>+{activities.length - 1}</span>
        )}
        <Icon name="chevron" size={14} color="var(--red)" className={`${s.chevron} ${expanded ? s.chevronOpen : ''}`} />
      </button>

      <div className={`${s.list} ${expanded ? s.listOpen : ''}`}>
        <div className={s.listInner}>
          {activities.slice(0, 4).map(a => (
            <button key={a.id} className={s.item} onClick={() => navigate(`/atividade/${a.id}`)}>
              <div className={s.itemInfo}>
                <div className={s.itemTitle}>{a.title}</div>
                {a.loc && <div className={s.itemLoc}>{a.loc}</div>}
              </div>
              <span className={s.itemChevron}>›</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
