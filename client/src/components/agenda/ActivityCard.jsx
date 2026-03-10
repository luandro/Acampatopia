import { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import s from './ActivityCard.module.css';

/*
  Deterministic space → watercolor mapping.
  Pre-mixed pigments chosen for earthy, muted feel on warm cream (#F8F5F0).
  Hash the space name to pick a pigment. Cached.
*/
const PIGMENTS = [
  [205, 145, 58],   // golden ochre
  [74, 155, 85],    // leaf green
  [210, 160, 45],   // gamboge
  [85, 135, 180],   // cobalt wash
  [195, 95, 68],    // terra rosa
  [155, 115, 175],  // lilac
  [48, 168, 140],   // viridian
  [180, 125, 55],   // raw sienna
  [108, 178, 68],   // fresh green
  [192, 98, 118],   // coral
  [72, 155, 162],   // turquoise
  [215, 175, 48],   // indian yellow
  [168, 108, 125],  // dusty rose
  [108, 88, 155],   // amethyst
  [185, 138, 92],   // copper
  [58, 148, 108],   // forest green
];

function hashStr(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const _cache = {};
function spaceColor(name) {
  if (!name) return { bg: 'var(--sand)', fg: 'var(--ink-muted)', nowBg: 'var(--sand)' };
  if (_cache[name]) return _cache[name];
  const [r, g, b] = PIGMENTS[hashStr(name) % PIGMENTS.length];
  const dr = Math.round(r * 0.62);
  const dg = Math.round(g * 0.62);
  const db = Math.round(b * 0.62);
  _cache[name] = {
    bg: `rgba(${r},${g},${b},0.22)`,
    fg: `rgb(${dr},${dg},${db})`,
    nowBg: `rgba(${r},${g},${b},0.38)`,
  };
  return _cache[name];
}

function ActivityCard({ activity, compact }) {
  const { t } = useTranslation('agenda');
  const navigate = useNavigate();
  const { id, title, spaceName, space_id, interestCount, status, isMine } = activity;
  const isNow = status === 'now';
  const isPast = status === 'past';

  const sp = spaceColor(spaceName);
  const bg = isNow ? sp.nowBg : sp.bg;

  const cls = [
    compact ? s.pill : s.card,
    isPast && s.past,
    isNow && s.now,
    isMine && !isPast && s.mine,
  ].filter(Boolean).join(' ');

  const card = (
    <button
      className={cls}
      style={{ background: bg }}
      data-activity-id={id}
      data-status={status}
      onClick={() => navigate(`/atividade/${id}`)}
    >
      <div className={compact ? s.pillTitle : s.title}>{title}</div>
      <div className={compact ? s.pillMeta : s.meta}>
        <span
          className={space_id ? s.spaceLink : s.space}
          style={{ color: sp.fg }}
          onClick={space_id ? (e) => { e.stopPropagation(); navigate(`/espaco/${space_id}`); } : undefined}
          role={space_id ? 'link' : undefined}
        >{spaceName}</span>
        {!compact && interestCount > 0 && (
          <span className={s.count}>{t('activityCard.interested', { count: interestCount })}</span>
        )}
        {isMine && !isPast && <Icon name="star" size={compact ? 10 : 12} color="var(--leaf)" fill="var(--leaf)" strokeWidth={0} className={s.mineStar} />}
      </div>
    </button>
  );

  return card;
}

function areEqual(prev, next) {
  if (prev.compact !== next.compact) return false;
  const a = prev.activity;
  const b = next.activity;
  if (a === b) return true;
  if (!a || !b) return false;
  return a.id === b.id && a.title === b.title && a.spaceName === b.spaceName && a.space_id === b.space_id
    && a.interestCount === b.interestCount && a.status === b.status && a.isMine === b.isMine;
}

export default memo(ActivityCard, areEqual);
