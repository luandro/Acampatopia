import s from './TopBar.module.css';

export default function TopBar({ title, sub, right, compact }) {
  const cls = [s.topbar, compact && s.compact].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      <div className={s.row}>
        <div>
          <h1 className={s.title}>{title}</h1>
          {sub && <p className={s.sub}>{sub}</p>}
        </div>
        {right}
      </div>
    </div>
  );
}
