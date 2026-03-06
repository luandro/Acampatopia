import { useEffect, useRef, useState } from 'react';
import Icon from '../ui/Icon.jsx';
import s from './InterestToggle.module.css';

export default function InterestToggle({ active, onToggle }) {
  const [pulseKey, setPulseKey] = useState(0);
  const prevActiveRef = useRef(active);

  useEffect(() => {
    if (active && !prevActiveRef.current) {
      setPulseKey(k => k + 1);
    }
    prevActiveRef.current = active;
  }, [active]);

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
          <span key={active ? `pulse-${pulseKey}` : 'idle'} className={`${s.iconWrap} ${active && pulseKey > 0 ? s.iconPulse : ''}`}>
            <Icon
              name="star"
              size={18}
              color={active ? 'var(--white)' : 'var(--ink-light)'}
              fill={active ? 'var(--white)' : 'none'}
            />
          </span>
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
