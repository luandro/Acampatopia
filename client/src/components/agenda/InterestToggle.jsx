import Icon from '../ui/Icon.jsx';
import s from './InterestToggle.module.css';

export default function InterestToggle({ active, onToggle }) {
  return (
    <button
      role="switch"
      aria-checked={active}
      aria-label="Tenho interesse"
      className={`${s.toggle} ${active ? s.active : ''}`}
      onClick={onToggle}
    >
      <div className={s.left}>
        <div className={`${s.circle} ${active ? s.circleActive : ''}`}>
          <Icon
            name="star"
            size={18}
            color={active ? 'var(--white)' : 'var(--ink-light)'}
            fill={active ? 'var(--white)' : 'none'}
          />
        </div>
        <div>
          <div className={s.label}>Tenho interesse</div>
          <div className={s.sub}>{active ? 'Aparece na sua agenda' : 'Toque para marcar'}</div>
        </div>
      </div>
      <div className={`${s.switch} ${active ? s.switchActive : ''}`}>
        <div className={s.knob} />
      </div>
    </button>
  );
}
