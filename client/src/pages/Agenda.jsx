import { useRef, useCallback, useEffect } from 'react';
import TopBar from '../components/layout/TopBar.jsx';
import NowBanner from '../components/agenda/NowBanner.jsx';
import ProximasBanner from '../components/agenda/ProximasBanner.jsx';
import ActivityCard from '../components/agenda/ActivityCard.jsx';
import { FilterCombo } from './FilterShowcase.jsx';
import { useAgenda } from '../hooks/useAgenda.js';
import s from './Agenda.module.css';

const FRASE_STYLE = {
  font: 'var(--font-mono)', size: 11, baseColor: 'var(--ink-muted)',
  wordColor: 'var(--ink-soft)', weight: 700, italic: false, underline: 'dotted', lineHeight: 2.4,
};

export default function Agenda() {
  const {
    selectedDay, setSelectedDay,
    spaceFilter, setSpaceFilter,
    scope, setScope,
    topicFilter, setTopicFilter,
    textFilter, setTextFilter,
    personFilter, setPersonFilter,
    activities,
    nowActivities, upcomingActivities,
    dayLabel,
  } = useAgenda();

  // FilterCombo works with space names directly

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

      <FilterCombo
        fraseStyle={FRASE_STYLE}
        selectedDay={selectedDay}
        onSelectDay={setSelectedDay}
        scope={scope}
        onScopeChange={setScope}
        spaceName={spaceFilter}
        onSpaceChange={setSpaceFilter}
        topicFilter={topicFilter}
        onTopicChange={setTopicFilter}
        textFilter={textFilter}
        onTextFilterChange={setTextFilter}
        personFilter={personFilter}
        onPersonFilterChange={setPersonFilter}
      />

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
