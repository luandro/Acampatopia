import { Days, DayLabels } from 'shared/types.js';
import s from './DayPills.module.css';

export default function DayPills({ selected, onSelect }) {
  return (
    <div className={s.row}>
      {Days.map(day => {
        const label = DayLabels[day];
        const isActive = day === selected;
        return (
          <button
            key={day}
            className={`${s.pill} ${isActive ? s.active : ''}`}
            onClick={() => onSelect(day)}
          >
            {label.short} {label.num}
          </button>
        );
      })}
    </div>
  );
}
