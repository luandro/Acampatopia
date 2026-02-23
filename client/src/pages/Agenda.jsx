import TopBar from '../components/layout/TopBar.jsx';
import NextUpCard from '../components/agenda/NextUpCard.jsx';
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
    spaces, nextUp,
    dayLabel,
  } = useAgenda();

  return (
    <div className={s.page}>
      <TopBar title="Agenda" sub={dayLabel?.full} compact />

      <NextUpCard nextUp={nextUp} />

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

      <div className={s.timeline}>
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
