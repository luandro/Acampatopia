import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import s from './BackButton.module.css';

const DEFAULT_FALLBACK = '/rodas';

export function canNavigateBack() {
  if (typeof window === 'undefined') return false;
  const idx = window.history?.state?.idx;
  if (typeof idx === 'number') return idx > 0;
  return window.history.length > 1;
}

function canNavigateWithinApp() {
  if (typeof window === 'undefined') return false;
  const idx = window.history?.state?.idx;
  return typeof idx === 'number' ? idx > 0 : false;
}

export default function BackButton({ to, label, onBack, preferFallback = false }) {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const displayLabel = label ?? t('actions.back');

  const handleClick = () => {
    if (typeof onBack === 'function' && onBack()) return;
    if (preferFallback && canNavigateWithinApp()) {
      navigate(-1);
      return;
    }
    if (!preferFallback && canNavigateBack()) {
      navigate(-1);
      return;
    }
    navigate(to || DEFAULT_FALLBACK);
  };
  return (
    <button className={s.back} onClick={handleClick}>
      <Icon name="back" size={20} color="var(--ink-muted)" />
      {displayLabel}
    </button>
  );
}
