import { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import s from './ActivityCard.module.css';

function ActivityCard({ activity, isLast }) {
  const navigate = useNavigate();
  const { id, time_start, title, spaceName, interestCount, status, isMine } = activity;

  const dotCls = [
    s.dot,
    status === 'now' && s.dotNow,
    status !== 'now' && isMine && s.dotMine,
  ].filter(Boolean).join(' ');

  const cardCls = [
    s.card,
    status === 'now' && s.cardNow,
  ].filter(Boolean).join(' ');

  const rowCls = [
    s.row,
    status === 'past' && s.rowPast,
  ].filter(Boolean).join(' ');

  return (
    <button
      className={rowCls}
      data-activity-id={id}
      data-status={status}
      onClick={() => navigate(`/atividade/${id}`)}
    >
      <div className={s.time}>
        <span className={status === 'now' ? s.timeNow : ''}>{time_start}</span>
      </div>

      <div className={s.line}>
        <div className={dotCls} />
        {!isLast && <div className={s.connector} />}
      </div>

      <div className={cardCls}>
        {status === 'now' && (
          <div className={s.nowBadge}>● acontecendo agora</div>
        )}
        <div className={s.title}>{title}</div>
        <div className={s.meta}>
          {spaceName}
          {interestCount > 0 && (
            <span className={s.count}> · {interestCount} interessados</span>
          )}
        </div>
        {isMine && status !== 'past' && (
          <div className={s.mineBadge}>
            <Icon name="check" size={12} color="var(--leaf)" /> Tenho interesse
          </div>
        )}
      </div>
    </button>
  );
}

function areEqualActivityCardProps(prevProps, nextProps) {
  if (prevProps.isLast !== nextProps.isLast) return false;

  const prev = prevProps.activity;
  const next = nextProps.activity;
  if (prev === next) return true;
  if (!prev || !next) return false;

  if (prev.id !== next.id) return false;
  if (prev.time_start !== next.time_start) return false;
  if (prev.title !== next.title) return false;
  if (prev.spaceName !== next.spaceName) return false;
  if (prev.interestCount !== next.interestCount) return false;
  if (prev.status !== next.status) return false;
  if (prev.isMine !== next.isMine) return false;
  return true;
}

export default memo(ActivityCard, areEqualActivityCardProps);
