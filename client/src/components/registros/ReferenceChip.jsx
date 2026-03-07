import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import s from './ReferenceChip.module.css';

const TYPE_ICON = {
  activity: 'calendar',
  person: 'people',
  node: 'hash',
  tag: 'hashtag',
  space: 'pin',
};

const TYPE_ROUTE = {
  activity: (id) => `/atividade/${id}`,
  person: (id) => `/gente/${id}`,
  node: (id) => `/rodas/${id}`,
  tag: (id) => `/topicos/${encodeURIComponent(id)}`,
};

function getLabel(item) {
  if (!item) return null;
  const c = item.content;
  return c.title || c.name || c.label || c.emoji || null;
}

export default function ReferenceChip({ item, removable, onRemove }) {
  const { t } = useTranslation('registros');
  const navigate = useNavigate();
  if (!item) return null;

  const isTag = item.type === 'tag';
  const icon = TYPE_ICON[item.type] || 'link';
  const label = getLabel(item) || t('postCard.missingRef');
  const routeFn = TYPE_ROUTE[item.type];
  const clickable = !!routeFn;
  const iconColor = isTag ? 'var(--soil-mid)' : 'var(--ref-fg)';

  const handleClick = (e) => {
    e.stopPropagation();
    if (clickable) navigate(routeFn(item.id));
  };

  return (
    <span
      className={`${s.chip} ${isTag ? s.tag : ''} ${clickable ? s.clickable : ''}`}
      onClick={clickable ? handleClick : undefined}
    >
      <Icon name={icon} size={10} color={iconColor} />
      <span className={s.label}>{label}</span>
      {removable && onRemove && (
        <button
          type="button"
          className={s.remove}
          onClick={(e) => { e.stopPropagation(); onRemove(item.id); }}
          aria-label={t('common.remove')}
        >
          <Icon name="x" size={10} color={iconColor} />
        </button>
      )}
    </span>
  );
}
