export default function ListRow({
  className,
  onClick,
  leading,
  body,
  trailing,
  children,
  type = 'button',
  ...rest
}) {
  const content = (
    <>
      {leading}
      {body}
      {children}
      {trailing}
    </>
  );

  if (onClick) {
    return (
      <button type={type} className={className} onClick={onClick} {...rest}>
        {content}
      </button>
    );
  }

  return (
    <div className={className} {...rest}>
      {content}
    </div>
  );
}
