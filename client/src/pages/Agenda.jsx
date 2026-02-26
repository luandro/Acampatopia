import { useRef, useCallback, useEffect } from 'react';
import TopBar from '../components/layout/TopBar.jsx';
import NowBanner from '../components/agenda/NowBanner.jsx';
import ProximasBanner from '../components/agenda/ProximasBanner.jsx';
import FilterRow from '../components/agenda/FilterRow.jsx';
import DayPills from '../components/agenda/DayPills.jsx';
import ActivityCard from '../components/agenda/ActivityCard.jsx';
import { useAgenda } from '../hooks/useAgenda.js';
import s from './Agenda.module.css';

export default function Agenda() {
  const {
    selectedDay, setSelectedDay,
    onlyMine, setOnlyMine,
    spaceFilter, setSpaceFilter,
    activities, allDayCount,
    spaces, nowActivities, upcomingActivities,
    dayLabel,
  } = useAgenda();

  const timelineRef = useRef(null);

  const scrollToNow = useCallback(() => {
    const container = timelineRef.current;
    if (!container) return;
    const first = container.querySelector('[data-status="now"]');
    if (first) {
      first.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Auto-scroll to "now" on mount (instant, no animation)
  const didAutoScroll = useRef(false);
  useEffect(() => {
    if (didAutoScroll.current) return;
    const container = timelineRef.current;
    if (!container || !activities.length) return;
    const nowCards = container.querySelectorAll('[data-status="now"]');
    if (nowCards.length) {
      didAutoScroll.current = true;
      const mid = nowCards[Math.floor(nowCards.length / 2)];
      mid.scrollIntoView({ block: 'center' });
    }
  }, [activities]);

  return (
    <div className={s.page}>
      <TopBar title="Agenda" sub={dayLabel?.full} compact />

      <NowBanner activities={nowActivities} onScrollToNow={scrollToNow} />
      <ProximasBanner activities={upcomingActivities} />

      <FilterRow
        onlyMine={onlyMine}
        setOnlyMine={setOnlyMine}
        spaceFilter={spaceFilter}
        setSpaceFilter={setSpaceFilter}
        spaces={spaces}
        filteredCount={activities.length}
        totalCount={allDayCount}
      />

      <DayPills selected={selectedDay} onSelect={setSelectedDay} />

      <div className={s.timeline} ref={timelineRef}>
        {activities.map((act, i) => (
          <ActivityCard
            key={act.id}
            activity={act}
            isLast={i === activities.length - 1}
          />
        ))}

        {activities.length === 0 && (
          <div className={s.empty}>
            Nenhuma atividade encontrada com esses filtros.
          </div>
        )}
      </div>
    </div>
  );
}
