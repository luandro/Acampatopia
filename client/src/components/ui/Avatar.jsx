import s from './Avatar.module.css';

export default function Avatar({ emoji = '🌱', size = 38, ring }) {
  const cls = [s.avatar, ring && s.ring].filter(Boolean).join(' ');
  return (
    <div
      className={cls}
      style={{ width: size, height: size, fontSize: size * 0.47 }}
    >
      {emoji}
    </div>
  );
}
