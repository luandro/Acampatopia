import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BackButton from '../components/layout/BackButton.jsx';
import Icon from '../components/ui/Icon.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import InterestToggle from '../components/agenda/InterestToggle.jsx';
import Composer from '../components/registros/Composer.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import LazyFeed from '../components/ui/LazyFeed.jsx';
import { useAtividade } from '../hooks/useAgenda.js';
import { useActivityPosts } from '../hooks/useRegistros.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { useNavAlwaysHidden } from '../hooks/useShellNav.js';
import { normalizeTag } from 'shared/normalize.js';
import s from './Atividade.module.css';

const MAX_TAGS = 3;

function RelatedNodeCard({ node, onNavigate, onTagClick, showTags = false }) {
  const [tagsExpanded, setTagsExpanded] = useState(false);
  const tags = node.tags || [];
  const visibleTags = tagsExpanded ? tags : tags.slice(0, MAX_TAGS);
  const hiddenCount = tags.length - MAX_TAGS;

  return (
    <div className={s.relatedCard} onClick={onNavigate}>
      <div className={s.relatedEmoji}>{node.emoji}</div>
      <div className={s.relatedInfo}>
        <div className={s.relatedTitle}>{node.title}</div>
        {node.description && <div className={s.relatedDesc}>{node.description}</div>}
        {showTags && tags.length > 0 && (
          <div className={s.relatedTags}>
            {visibleTags.map(tag => (
              <button key={tag} type="button" className={s.relatedTag} onClick={(e) => { e.stopPropagation(); onTagClick(tag); }}>
                #{tag}
              </button>
            ))}
            {!tagsExpanded && hiddenCount > 0 && (
              <button type="button" className={s.relatedTagMore} onClick={(e) => { e.stopPropagation(); setTagsExpanded(true); }}>
                +{hiddenCount}
              </button>
            )}
          </div>
        )}
      </div>
      <span className={s.chevron}>›</span>
    </div>
  );
}

export default function Atividade() {
  const { t } = useTranslation('agenda');
  useNavAlwaysHidden();
  const { id } = useParams();
  const navigate = useNavigate();
  const { person } = useAuth();
  const [onlyMine, setOnlyMine] = useState(false);
  const { activity, toggleInterest } = useAtividade(id);
  const {
    posts,
    authorsById,
    refsByPostId,
    refItemsById,
    replyCountByRootId,
    createPost,
    updatePost,
    isPending,
    hasCachedFeed,
  } = useActivityPosts(id, { onlyMine });

  if (!activity) {
    return (
      <div className={s.page}>
        <BackButton label={t('detail.backAgenda')} />
        <div className={s.empty}>{t('detail.notFound')}</div>
      </div>
    );
  }

  const {
    title, description, dayLabel,
    time_start, time_end, spaceName, space_id,
    isMine, participants, interestCount,
    relatedNodes, tags, canEdit, presenters,
  } = activity;
  const presenterAnd = t('detail.presenterAnd');
  const presenterComma = t('detail.presenterComma');

  const MAX_VISIBLE = 8;
  const [showAllParticipants, setShowAllParticipants] = useState(false);
  const visibleParticipants = showAllParticipants ? participants : participants.slice(0, MAX_VISIBLE);
  const hiddenCount = participants.length - MAX_VISIBLE;

  return (
    <div className={s.page}>
      <BackButton label={t('detail.backAgenda')} />
      <div className={s.content}>
        {canEdit ? (
          <div className={s.titleRow}>
            <h1 className={s.title}>{title}</h1>
            <button className={s.editBtn} onClick={() => navigate(`/atividade/${id}/editar`)}>
              <Icon name="edit" size={14} color="var(--ink-muted)" />
            </button>
          </div>
        ) : (
          <h1 className={s.title}>{title}</h1>
        )}

        {/* Facilitado por */}
        {presenters.length > 0 && (
          <div className={s.facilitadoLine}>
            {t('detail.facilitatedBy')}{' '}
            {presenters.map((p, i) => (
                <span key={p.id}>
                  <span className={s.facilitadoName} onClick={() => navigate(`/gente/${p.id}`)}>{p.name}</span>
                  {i < presenters.length - 1 && (i === presenters.length - 2 ? presenterAnd : presenterComma)}
                </span>
              ))}
            </div>
        )}

        {/* Info card: quando + onde */}
        <div className={s.infoCard}>
          <div className={s.infoRow}>
            <div className={s.infoIcon}>
              <Icon name="calendar" size={18} color="var(--ink-muted)" />
            </div>
            <div>
              <div className={s.infoMain}>{dayLabel}</div>
              <div className={s.infoSub}>{time_start} — {time_end}</div>
            </div>
          </div>
          <div className={s.divider} />
          <div className={s.infoRow}>
            <div className={s.infoIcon}>
              <Icon name="pin" size={18} color="var(--ink-muted)" />
            </div>
            <div className={s.infoFlex}>
              {space_id ? (
                <button className={s.infoMainLink} onClick={() => navigate(`/espaco/${space_id}`)}>
                  {spaceName || t('detail.locationUndefined')}
                </button>
              ) : (
                <div className={s.infoMain}>{t('detail.locationUndefined')}</div>
              )}
            </div>
            <button className={s.infoLink} onClick={() => navigate(space_id ? `/mapa?spaceId=${space_id}` : '/mapa')}>
              {t('detail.viewOnMap')}
            </button>
          </div>
        </div>

        {description && (
          <p className={s.description}>{description}</p>
        )}

        {tags && tags.length > 0 && (
          <div className={s.topicPills}>
            {tags.map(tag => (
              <button
                key={tag.id}
                type="button"
                className={s.topicPill}
                onClick={() => navigate(`/topicos/${tag.id}`)}
              >
                #{tag.name}
              </button>
            ))}
          </div>
        )}

        <InterestToggle active={isMine} onToggle={toggleInterest} />

        {/* Interessados */}
        <div className={s.label}>{t('detail.interestCount', { count: interestCount })}</div>
        <div className={s.participants}>
          {visibleParticipants.map(p => (
            <button key={p.id} className={s.participant} onClick={() => navigate(`/gente/${p.id}`)}>
              <Avatar size={20} emoji={p.avatar_emoji} />
              <span className={s.participantName}>{p.name}</span>
            </button>
          ))}
          {!showAllParticipants && hiddenCount > 0 && (
            <button className={s.overflow} onClick={() => setShowAllParticipants(true)}>+{hiddenCount}</button>
          )}
        </div>

        {/* Rodas relacionadas */}
        {relatedNodes.length > 0 && (
          <>
            <div className={s.label}>{t('detail.relatedNodes')}</div>
            <div className={s.relatedRail}>
              {relatedNodes.map(node => (
                <RelatedNodeCard key={node.id} node={node} showTags onNavigate={() => navigate(`/rodas/${node.id}`)} onTagClick={(tag) => navigate(`/topicos/tag-${normalizeTag(tag)}`)} />
              ))}
            </div>
          </>
        )}

        {/* Registros desta atividade */}
        <div className={s.registrosHeader}>
          <div className={s.label}>{t('detail.activityRecords')}</div>
          <div className={s.filterToggle}>
            <button
              type="button"
              className={`${s.filterOption} ${!onlyMine ? s.filterOptionAll : ''}`}
              onClick={() => setOnlyMine(false)}
            >
              {t('detail.scopeAll')}
            </button>
            <button
              type="button"
              className={`${s.filterOption} ${onlyMine ? s.filterOptionMine : ''}`}
              onClick={() => setOnlyMine(true)}
            >
              {t('detail.scopePersonal')}
            </button>
          </div>
        </div>
        <Composer
          mode="root"
          placeholder={t('detail.composerPlaceholder')}
          defaultPrivate={onlyMine}
          initialValues={{ refs: [{ id, type: 'activity', content: { title } }] }}
          noPadding
          onSubmit={({ text, postType, isPrivate, referenceIds }) => {
            const refs = referenceIds.includes(id) ? referenceIds : [id, ...referenceIds];
            createPost({ text, postType, isPrivate, referenceIds: refs });
          }}
        />
        <div className={s.postList}>
          <LazyFeed
            items={posts}
            loading={(!hasCachedFeed || isPending) && posts.length === 0}
            emptyMessage={t('detail.emptyRecords')}
            renderItem={(post) => (
              <PostCard
                key={post.id}
                post={post}
                author={authorsById[post.creatorId]}
                refs={refsByPostId[post.id] || []}
                refItems={refItemsById}
                replyCount={replyCountByRootId[post.id] || 0}
                currentUserId={person?.id}
                onSave={(postId, text, opts) => {
                  const refs = opts?.referenceIds || [];
                  const ensured = refs.includes(id) ? refs : [id, ...refs];
                  updatePost(postId, text, { ...opts, referenceIds: ensured });
                }}
              />
            )}
          />
        </div>
      </div>
    </div>
  );
}
