import s from './Button.module.css';

export default function Button({ children, variant = 'primary', full, ...props }) {
  const cls = [s.button, s[variant], full && s.full].filter(Boolean).join(' ');
  return <button className={cls} {...props}>{children}</button>;
}
