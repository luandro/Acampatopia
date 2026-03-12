import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import { getReferenceTone } from './referenceTone.js';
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
  space: (id) => `/espaco/${id}`,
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

  const tone = getReferenceTone(item.type);
  const icon = TYPE_ICON[item.type] || 'link';
  const label = getLabel(item) || t('postCard.missingRef');
  const routeFn = TYPE_ROUTE[item.type];
  const clickable = !!routeFn;
  const toneClassName = tone === 'space'
    ? s.toneSpace
    : tone === 'node'
      ? s.toneNode
      : tone === 'tag'
        ? s.toneTag
        : s.toneDefault;

  const handleClick = (e) => {
    e.stopPropagation();
    if (clickable) navigate(routeFn(item.id));
  };

  return (
    <span
      className={`${s.chip} ${toneClassName} ${clickable ? s.clickable : ''}`}
      onClick={clickable ? handleClick : undefined}
    >
      <Icon name={icon} size={10} color="currentColor" />
      <span className={s.label}>{label}</span>
      {removable && onRemove && (
        <button
          type="button"
          className={s.remove}
          onClick={(e) => { e.stopPropagation(); onRemove(item.id); }}
          aria-label={t('common.remove')}
        >
          <Icon name="x" size={10} color="currentColor" />
        </button>
      )}
    </span>
  );
}
