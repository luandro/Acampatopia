import { useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BackButton from '../components/layout/BackButton.jsx';
import Icon from '../components/ui/Icon.jsx';
import LazyFeed from '../components/ui/LazyFeed.jsx';
import SectionBlock from '../components/lists/SectionBlock.jsx';
import ActivityCard from '../components/agenda/ActivityCard.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import { useEspaco } from '../hooks/useEspaco.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { useNavAlwaysHidden } from '../hooks/useShellNav.js';
import { DayLabels } from 'shared/types.js';
import s from './Espaco.module.css';

export default function Espaco() {
  const { t } = useTranslation('spaces');
  useNavAlwaysHidden();
  const { spaceId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { person } = useAuth();
  const { space, activities, posts, authorsById, refsByPostId, refItemsById, replyCountByRootId } = useEspaco(spaceId);
  const mapHref = space ? `/mapa?spaceId=${space.id}` : '/mapa';
  const handleBack = () => {
    if (typeof location.state?.backTo !== 'string' || !location.state.backTo) return false;
    navigate(location.state.backTo, { replace: true });
    return true;
  };

  // Group activities by time slot, with day short label
  const timeSlots = useMemo(() => {
    const slots = [];
    let currentDay = null;
    for (const a of activities) {
      const act = { ...a, spaceName: space?.name };
      const dayChanged = a.day !== currentDay;
      if (dayChanged) currentDay = a.day;
      const lastSlot = slots[slots.length - 1];
      if (!dayChanged && lastSlot && lastSlot.time === a.time_start) {
        lastSlot.items.push(act);
      } else {
        const info = DayLabels[a.day];
        slots.push({ time: a.time_start, dayShort: dayChanged && info ? info.short : null, items: [act] });
      }
    }
    return slots;
  }, [activities, space]);

  if (!space) {
    return (
      <div className={s.page}>
        <BackButton to="/mapa" label={t('detail.back')} preferFallback />
        <div className={s.empty}>{t('detail.notFound')}</div>
      </div>
    );
  }

  return (
    <div className={s.page}>
      <BackButton to={mapHref} label={t('detail.back')} onBack={handleBack} preferFallback />

      {/* Header */}
      <div className={s.header}>
        <div className={s.headerRow}>
          <div className={s.iconBox}>
            <Icon name="pin" size={28} color="var(--soil-mid)" />
          </div>
          <div className={s.headerInfo}>
            <span className={s.badge}>{t('detail.badge')}</span>
            <h2 className={s.title}>{space.name}</h2>
          </div>
        </div>

        {space.description && (
          <p className={s.description}>{space.description}</p>
        )}

        <button className={s.mapLink} onClick={() => navigate(mapHref)}>
          <Icon name="map" size={16} color="var(--leaf)" />
          <span>{t('detail.viewOnMap')}</span>
        </button>
      </div>

      <div className={s.divider} />

      {/* Sections */}
      <div className={s.sections}>
        {/* Atividades */}
        <SectionBlock
          className={s.section}
          headerClassName={s.sectionHeader}
          titleClassName={s.sectionTitle}
          countClassName={s.sectionCount}
          title={t('detail.activities')}
          icon="calendar"
          count={activities.length}
        >
          {activities.length === 0 ? (
            <p className={s.emptySection}>{t('detail.emptyActivities')}</p>
          ) : (
            timeSlots.map((slot, i) => (
              <div key={`${slot.time}-${i}`} className={s.timeSlot}>
                <div className={s.timeHeader}>
                  <span className={s.timeText}>{slot.time}</span>
                  {slot.items.length > 1 && (
                    <span className={s.slotCount}>{slot.items.length}</span>
                  )}
                  {slot.dayShort && <span className={s.dayLabel}>{slot.dayShort}</span>}
                </div>
                <div className={s.timeCards}>
                  {slot.items.map(a => (
                    <ActivityCard key={a.id} activity={a} compact={slot.items.length > 1} />
                  ))}
                </div>
              </div>
            ))
          )}
        </SectionBlock>

        {/* Registros */}
        <SectionBlock
          className={s.section}
          headerClassName={s.sectionHeader}
          titleClassName={s.sectionTitle}
          countClassName={s.sectionCount}
          title={t('detail.records')}
          icon="edit"
          count={posts.length}
        >
          <LazyFeed
            items={posts}
            className={s.postList}
            renderItem={(post) => (
              <PostCard
                key={post.id}
                post={post}
                author={authorsById[post.creatorId]}
                refs={refsByPostId[post.id] || []}
                refItems={refItemsById}
                replyCount={replyCountByRootId[post.id] || 0}
                currentUserId={person?.id}
              />
            )}
            emptyMessage={t('detail.emptyRecords')}
          />
        </SectionBlock>
      </div>
    </div>
  );
}
