import { useTranslation } from 'react-i18next';
import s from './Tag.module.css';

export default function Tag({ children, variant = 'filled', onRemove }) {
  const { t } = useTranslation('common');
  return (
    <span className={`${s.tag} ${s[variant]}`}>
      {children}
      {onRemove && (
        <button type="button" className={s.remove} onClick={onRemove} aria-label={t('actions.remove')}>
          ✕
        </button>
      )}
    </span>
  );
}
