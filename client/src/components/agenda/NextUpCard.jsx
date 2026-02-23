import { useNavigate } from 'react-router-dom';
import s from './NextUpCard.module.css';

export default function NextUpCard({ nextUp }) {
  const navigate = useNavigate();
  if (!nextUp) return null;

  const { id, title, spaceName, minutesUntil } = nextUp;

  // Formatar tempo
  let timeDisplay, timeUnit;
  if (minutesUntil < 60) {
    timeDisplay = minutesUntil;
    timeUnit = 'min';
  } else {
    timeDisplay = Math.round(minutesUntil / 60);
    timeUnit = 'h';
  }

  return (
    <button className={s.card} onClick={() => navigate(`/atividade/${id}`)}>
      <div className={s.countdown}>
        <span className={s.number}>{timeDisplay}</span>
        <span className={s.unit}>{timeUnit}</span>
      </div>
      <div className={s.info}>
        <div className={s.label}>próxima na sua agenda</div>
        <div className={s.title}>{title}</div>
        {spaceName && <div className={s.location}>{spaceName}</div>}
      </div>
      <span className={s.chevron}>›</span>
    </button>
  );
}
