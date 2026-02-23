import s from './Tag.module.css';

export default function Tag({ children, variant = 'filled', onRemove }) {
  return (
    <span className={`${s.tag} ${s[variant]}`}>
      {children}
      {onRemove && (
        <button type="button" className={s.remove} onClick={onRemove} aria-label="Remover">
          ✕
        </button>
      )}
    </span>
  );
}
