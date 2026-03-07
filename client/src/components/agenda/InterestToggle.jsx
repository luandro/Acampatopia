import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import s from './InterestToggle.module.css';

export default function InterestToggle({ active, onToggle }) {
  const { t } = useTranslation('agenda');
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
      aria-label={t('interestToggle.aria')}
      className={`${s.toggle} ${active ? s.active : ''}`}
      onClick={onToggle}
    >
      <div className={s.left}>
        <div className={`${s.circle} ${active ? s.circleActive : ''}`}>
          <span key={active ? `pulse-${pulseKey}` : 'idle'} className={`${s.iconWrap} ${active && pulseKey > 0 ? s.iconPulse : ''}`}>
            <Icon
              name="star"
              size={14}
              color={active ? 'var(--white)' : 'var(--ink-light)'}
              fill={active ? 'var(--white)' : 'none'}
            />
          </span>
        </div>
        <div>
          <div className={s.label}>{t('interestToggle.label')}</div>
          <div className={s.sub}>{active ? t('interestToggle.activeSub') : t('interestToggle.inactiveSub')}</div>
        </div>
      </div>
      <div className={`${s.switch} ${active ? s.switchActive : ''}`}>
        <div className={s.knob} />
      </div>
    </button>
  );
}
