import { useRef, useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TopBar from '../components/layout/TopBar.jsx';
import NowBanner from '../components/agenda/NowBanner.jsx';
import ProximasBanner from '../components/agenda/ProximasBanner.jsx';
import ActivityCard from '../components/agenda/ActivityCard.jsx';
import Icon from '../components/ui/Icon.jsx';
import { FilterCombo } from './FilterShowcase.jsx';
import { useAgenda } from '../hooks/useAgenda.js';
import { useScrollBehavior } from '../hooks/useScrollBehavior.js';
import { useNavHiddenOnScroll } from '../hooks/useShellNav.js';
import { SCROLL_HIDE_PRESETS } from '../config/scroll.js';
import { Days, TodayKey } from 'shared/types.js';
import s from './Agenda.module.css';

const FRASE_STYLE = {
  font: 'var(--font-mono)', size: 11, baseColor: 'var(--ink-muted)',
  wordColor: 'var(--ink-soft)', weight: 700, italic: false, underline: 'dotted', lineHeight: 2.4,
};

export default function Agenda() {
  const { t } = useTranslation('agenda');
  const navigate = useNavigate();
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
  const tapRef = useRef({ count: 0, timer: null });
  const handleTitleTap = useCallback(() => {
    clearTimeout(tapRef.current.timer);
    tapRef.current.count += 1;
    if (tapRef.current.count >= 5) {
      tapRef.current.count = 0;
      navigate('/atividade/nova');
      return;
    }
    tapRef.current.timer = setTimeout(() => { tapRef.current.count = 0; }, 1500);
  }, [navigate]);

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
    const group = container.querySelector('[data-now-group]');
    if (group) {
      group.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Auto-scroll to "now" on mount (instant, no animation)
  const didAutoScroll = useRef(false);
  useEffect(() => {
    if (didAutoScroll.current) return;
    const container = timelineRef.current;
    if (!container || !activities.length) return;
    const group = container.querySelector('[data-now-group]');
    if (group) {
      didAutoScroll.current = true;
      group.scrollIntoView({ block: 'start' });
      requestAnimationFrame(() => {
        expand();
        sync(container.scrollTop);
        setNavHidden?.(false);
      });
    }
  }, [activities, expand, setNavHidden, sync]);

  // Scroll on day change: today → now cards, other days → top
  const prevDayRef = useRef(selectedDay);
  useEffect(() => {
    if (prevDayRef.current === selectedDay) return;
    prevDayRef.current = selectedDay;
    const container = timelineRef.current;
    if (!container) return;
    if (selectedDay === TodayKey) {
      const group = container.querySelector('[data-now-group]');
      if (group) {
        group.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    container.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedDay]);

  const timeGroups = useMemo(() => {
    const raw = [];
    let i = 0;
    while (i < activities.length) {
      const time = activities[i].time_start;
      const group = [activities[i]];
      while (i + 1 < activities.length && activities[i + 1].time_start === time) {
        i++;
        group.push(activities[i]);
      }
      raw.push({ time, acts: group });
      i++;
    }
    // Merge consecutive "now" groups into one, preserving sub-groups by time
    const merged = [];
    for (const g of raw) {
      const isNow = g.acts[0].status === 'now';
      const prev = merged[merged.length - 1];
      if (isNow && prev && prev.isNowMerged) {
        prev.subs.push(g);
        prev.acts.push(...g.acts);
      } else if (isNow) {
        merged.push({ time: g.time, acts: [...g.acts], isNowMerged: true, subs: [g] });
      } else {
        merged.push(g);
      }
    }
    return merged;
  }, [activities]);

  return (
    <div className={s.page}>
      <TopBar title={t('topBar.title')} sub={dayLabel?.full} collapsed={collapsed} onTitleClick={handleTitleTap} />

      {/* <NowBanner activities={nowActivities} onScrollToNow={scrollToNow} /> */}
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

      <div className={s.timelineWrap}>
      <div
        className={s.timeline}
        ref={timelineRef}
        onScroll={onScroll}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {timeGroups.map((group) => {
          const isNow = group.acts[0].status === 'now';
          const isPast = group.acts[0].status === 'past';
          return (
            <div key={group.time} className={isPast ? s.groupPast : isNow ? s.nowGroup : undefined} {...(isNow ? { 'data-now-group': '' } : {})}>
              <div className={s.timeHeader}>
                {isNow && <div className={s.nowLine} />}
                <div className={s.timeRow}>
                  <span className={s.timeText}>{group.time}</span>
                  {isNow && <span className={s.agoraLabel}>agora</span>}
                  {group.acts.length > 1 && (
                    <span className={s.slotCount}>{group.acts.length} opcoes</span>
                  )}
                  <span className={s.spacer} />
                  {isNow && <span className={s.redDot} />}
                </div>
              </div>
              {group.isNowMerged && group.subs.length > 1 ? (
                group.subs.map((sub, i) => (
                  <div key={sub.time} className={i > 0 ? s.subTime : undefined}>
                    {i > 0 && <span className={s.subTimeLabel}>{sub.time}</span>}
                    {sub.acts.length === 1 ? (
                      <ActivityCard activity={sub.acts[0]} />
                    ) : (
                      <div className={s.actGrid}>
                        {sub.acts.map(act => (
                          <ActivityCard key={act.id} activity={act} compact />
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : group.acts.length === 1 ? (
                <ActivityCard activity={group.acts[0]} />
              ) : (
                <div className={s.actGrid}>
                  {group.acts.map(act => (
                    <ActivityCard key={act.id} activity={act} compact />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {activities.length === 0 && (
          <div className={s.empty}>
            {t('page.emptyFiltered')}
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
