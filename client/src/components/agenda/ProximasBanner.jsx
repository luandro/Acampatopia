import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import s from './ProximasBanner.module.css';

export default function ProximasBanner({ activities }) {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(true);

  if (!activities?.length) return null;

  const firstMins = activities[0].mins;
  const timeLabel = firstMins < 60
    ? `em ${firstMins} min`
    : `em ${Math.round(firstMins / 60)}h`;

  return (
    <div className={s.wrap}>
      <button className={s.header} onClick={() => setExpanded(v => !v)}>
        <span className={s.label}>pr&oacute;ximas</span>
        <span className={s.sub}>de interesse</span>
        <span className={s.time}>{timeLabel}</span>
        <span className={`${s.chevron} ${expanded ? s.chevronOpen : ''}`}>
          <Icon name="chevron" size={14} color="var(--ink-light)" />
        </span>
      </button>

      <div className={`${s.list} ${expanded ? s.listOpen : ''}`}>
        {activities.slice(0, 4).map(a => (
          <button key={a.id} className={s.item} onClick={() => navigate(`/atividade/${a.id}`)}>
            <span className={s.itemTime}>{a.time}</span>
            <span className={s.itemTitle}>{a.title}</span>
            {a.loc && <span className={s.itemLoc}>{a.loc}</span>}
            <span className={s.itemChevron}>›</span>
          </button>
        ))}
      </div>
    </div>
  );
}
