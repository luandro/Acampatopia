import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import s from './ProximasBanner.module.css';

export default function ProximasBanner({ activities }) {
  const { t } = useTranslation('agenda');
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  const [wobbling, setWobbling] = useState(false);
  const timerRef = useRef(null);

  const collapse = useCallback(() => {
    setExpanded(false);
    setWobbling(true);
    setTimeout(() => setWobbling(false), 450);
  }, []);

  // Auto-collapse after 2.5s
  useEffect(() => {
    if (!activities?.length || !expanded) return;
    timerRef.current = setTimeout(collapse, 2500);
    return () => clearTimeout(timerRef.current);
  }, [activities, expanded, collapse]);

  if (!activities?.length) return null;

  const firstMins = activities[0].mins;
  const firstDayLabel = activities[0].dayLabel;
  let timeLabel;
  if (firstDayLabel) {
    timeLabel = firstDayLabel;
  } else if (firstMins < 60) {
    timeLabel = t('upcomingBanner.inMinutes', { count: firstMins });
  } else {
    timeLabel = t('upcomingBanner.inHours', { count: Math.round(firstMins / 60) });
  }

  return (
    <div className={`${s.wrap} ${wobbling ? s.wobbling : ''}`}>
      <button className={s.header} onClick={() => expanded ? collapse() : setExpanded(true)}>
        <span className={s.label}>{t('upcomingBanner.label')}</span>
        <span className={s.sub}>{t('upcomingBanner.sub')}</span>
        <span className={s.time}>{timeLabel}</span>
        <span className={`${s.chevron} ${expanded ? s.chevronOpen : ''}`}>
          <Icon name="chevron" size={14} color="var(--ink-light)" />
        </span>
      </button>

      <div className={`${s.list} ${expanded ? s.listOpen : ''}`}>
        {activities.slice(0, 3).map(a => (
          <button key={a.id} className={s.item} onClick={() => navigate(`/atividade/${a.id}`)}>
            <span className={s.itemTime}>{a.dayLabel ? `${a.dayLabel} ${a.time}` : a.time}</span>
            <span className={s.itemTitle}>{a.title}</span>
            {a.loc && <span className={s.itemLoc}>{a.loc}</span>}
            <span className={s.itemChevron}>›</span>
          </button>
        ))}
      </div>
    </div>
  );
}
