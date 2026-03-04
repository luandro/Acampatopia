import Icon from '../ui/Icon.jsx';

export default function SectionBlock({
  className,
  headerClassName,
  titleClassName,
  countClassName,
  title,
  icon,
  iconSize = 16,
  iconColor = 'var(--soil)',
  count,
  headerRight,
  children,
}) {
  return (
    <div className={className}>
      {title && (
        <div className={headerClassName}>
          {icon && <Icon name={icon} size={iconSize} color={iconColor} />}
          <span className={titleClassName}>{title}</span>
          {count !== undefined && count !== null && (
            <span className={countClassName}>{count}</span>
          )}
          {headerRight}
        </div>
      )}
      {children}
    </div>
  );
}
