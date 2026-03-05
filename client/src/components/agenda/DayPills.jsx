import { useRef, useEffect, useState } from 'react';
import { Days, DayLabels, TodayKey } from 'shared/types.js';
import s from './DayPills.module.css';

export default function DayPills({ selected, onSelect, weekdaysOnTop = false }) {
  const railRef = useRef(null);
  const [slider, setSlider] = useState({ left: 0, width: 0, ready: false });

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const idx = Days.indexOf(selected);
    const cells = rail.querySelectorAll(`.${s.cell}`);
    const cell = cells[idx];
    if (!cell) return;
    setSlider({
      left: cell.offsetLeft,
      width: cell.offsetWidth,
      ready: true,
    });
  }, [selected]);

  const weekdayRow = (
    <div className={s.weekdays}>
      {Days.map(day => {
        const label = DayLabels[day];
        const isActive = day === selected;
        const isToday = day === TodayKey;
        return (
          <span
            key={day}
            className={`${s.weekday} ${isActive || isToday ? s.weekdayHighlight : ''}`}
          >
            {label.short}
          </span>
        );
      })}
    </div>
  );

  return (
    <div className={s.wrap}>
      {weekdaysOnTop && weekdayRow}
      <div className={s.rail} ref={railRef}>
        <div
          className={`${s.slider} ${slider.ready ? s.sliderReady : ''}`}
          style={{ left: slider.left, width: slider.width }}
        >
          {slider.ready && <span key={`wobble-${selected}`} className={`${s.sliderPlate} ${s.sliderWobble}`} />}
        </div>
        {Days.map(day => {
          const label = DayLabels[day];
          const isActive = day === selected;
          const isToday = day === TodayKey;
          return (
            <button
              key={day}
              className={`${s.cell} ${isActive ? s.active : ''} ${isToday ? s.today : ''}`}
              onClick={() => onSelect(day)}
            >
              <span className={s.num}>{label.num}</span>
              {isToday && <span className={s.todayBar} />}
            </button>
          );
        })}
      </div>
      {!weekdaysOnTop && weekdayRow}
    </div>
  );
}
