import { useRef, useCallback, useEffect } from 'react';
import TopBar from '../components/layout/TopBar.jsx';
import NowBanner from '../components/agenda/NowBanner.jsx';
import ProximasBanner from '../components/agenda/ProximasBanner.jsx';
import ActivityCard from '../components/agenda/ActivityCard.jsx';
import { FilterCombo } from './FilterShowcase.jsx';
import { useAgenda } from '../hooks/useAgenda.js';
import { useScrollBehavior } from '../hooks/useScrollBehavior.js';
import { useNavHiddenOnScroll } from '../hooks/useShellNav.js';
import { SCROLL_HIDE_PRESETS } from '../config/scroll.js';
import { Days } from 'shared/types.js';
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

  const timelineRef = useRef(null);
  const { collapsed, onScroll, reset, sync, expand } = useScrollBehavior(SCROLL_HIDE_PRESETS.agenda);
  const { setNavHidden } = useNavHiddenOnScroll(collapsed);

  useEffect(() => () => reset(), [reset]);
  const touchRef = useRef({ x: 0, y: 0 });

  const handleTouchStart = useCallback((e) => {
    touchRef.current.x = e.touches[0].clientX;
    touchRef.current.y = e.touches[0].clientY;
  }, []);

  const handleTouchEnd = useCallback((e) => {
    const dx = e.changedTouches[0].clientX - touchRef.current.x;
    const dy = e.changedTouches[0].clientY - touchRef.current.y;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    if (absDx < 50 || absDy > absDx * 0.6) return;
    const idx = Days.indexOf(selectedDay);
    if (idx === -1) return;
    if (dx < 0 && idx < Days.length - 1) setSelectedDay(Days[idx + 1]);
    else if (dx > 0 && idx > 0) setSelectedDay(Days[idx - 1]);
  }, [selectedDay, setSelectedDay]);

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
      requestAnimationFrame(() => {
        expand();
        sync(container.scrollTop);
        setNavHidden?.(false);
      });
    }
  }, [activities, expand, setNavHidden, sync]);

  return (
    <div className={s.page}>
      <TopBar title="Agenda" sub={dayLabel?.full} collapsed={collapsed} />

      <NowBanner activities={nowActivities} onScrollToNow={scrollToNow} />
      <div className={`${s.proximasWrap} ${collapsed ? s.chromeHidden : ''}`}>
        <ProximasBanner activities={upcomingActivities} />
      </div>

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

      <div
        className={s.timeline}
        ref={timelineRef}
        onScroll={onScroll}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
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
