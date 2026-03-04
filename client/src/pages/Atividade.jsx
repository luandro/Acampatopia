import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import Icon from '../components/ui/Icon.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import ListRow from '../components/lists/ListRow.jsx';
import InterestToggle from '../components/agenda/InterestToggle.jsx';
import Composer from '../components/registros/Composer.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import { useAtividade } from '../hooks/useAgenda.js';
import { useActivityPosts } from '../hooks/useRegistros.js';
import { useAuth } from '../hooks/useAuth.jsx';
import s from './Atividade.module.css';

export default function Atividade() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { person } = useAuth();
  const [onlyMine, setOnlyMine] = useState(false);
  const { activity, toggleInterest } = useAtividade(id);
  const { posts, authorsById, refsByPostId, refItemsById, replyCountByRootId, createPost, updatePost } = useActivityPosts(id, { onlyMine });

  if (!activity) {
    return (
      <div className={s.page}>
        <BackButton label="Agenda" />
        <div className={s.empty}>Atividade não encontrada.</div>
      </div>
    );
  }

  const {
    title, description, dayLabel,
    time_start, time_end, spaceName,
    isMine, participants, interestCount,
    relatedNodes,
  } = activity;

  const visibleParticipants = participants.slice(0, 6);
  const overflow = interestCount > 6 ? interestCount - 6 : 0;

  return (
    <div className={s.page}>
      <BackButton label="Agenda" />
      <div className={s.content}>
        <h1 className={s.title}>{title}</h1>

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
            <div>
              <div className={s.infoMain}>{spaceName || 'Local não definido'}</div>
              <button className={s.infoLink} onClick={() => navigate('/mapa')}>
                Ver no mapa →
              </button>
            </div>
          </div>
        </div>

        {description && (
          <p className={s.description}>{description}</p>
        )}

        <InterestToggle active={isMine} onToggle={toggleInterest} />

        {/* Interessados */}
        <div className={s.label}>{interestCount} interessados</div>
        <div className={s.participants}>
          {visibleParticipants.map(p => (
            <button key={p.id} className={s.participant} onClick={() => navigate(`/gente/${p.id}`)}>
              <Avatar size={24} emoji={p.avatar_emoji} />
              <span className={s.participantName}>{p.name}</span>
            </button>
          ))}
          {overflow > 0 && (
            <div className={s.overflow}>+{overflow}</div>
          )}
        </div>

        {/* Rodas conectadas */}
        {relatedNodes.length > 0 && (
          <>
            <div className={s.label}>Rodas conectadas</div>
            <div className={s.relatedRail}>
              {relatedNodes.map(node => (
                <ListRow
                  key={node.id}
                  className={s.relatedCard}
                  onClick={() => navigate(`/rodas/${node.id}`)}
                  leading={<div className={s.relatedEmoji}>{node.emoji}</div>}
                  body={(
                    <div className={s.relatedInfo}>
                      <div className={s.relatedTitle}>{node.title}</div>
                      {node.description && (
                        <div className={s.relatedDesc}>{node.description}</div>
                      )}
                    </div>
                  )}
                  trailing={<span className={s.chevron}>›</span>}
                />
              ))}
            </div>
          </>
        )}

        {/* Registros desta atividade */}
        <div className={s.registrosHeader}>
          <div className={s.label}>Registros desta atividade</div>
          <div className={s.filterToggle}>
            <button
              type="button"
              className={`${s.filterOption} ${!onlyMine ? s.filterOptionAll : ''}`}
              onClick={() => setOnlyMine(false)}
            >
              Geral
            </button>
            <button
              type="button"
              className={`${s.filterOption} ${onlyMine ? s.filterOptionMine : ''}`}
              onClick={() => setOnlyMine(true)}
            >
              Pessoal
            </button>
          </div>
        </div>
        <Composer
          mode="root"
          placeholder="Registrar algo sobre esta atividade..."
          defaultPrivate={onlyMine}
          initialValues={{ refs: [{ id, type: 'activity', content: { title } }] }}
          noPadding
          onSubmit={({ text, postType, isPrivate, referenceIds }) => {
            const refs = referenceIds.includes(id) ? referenceIds : [id, ...referenceIds];
            createPost({ text, postType, isPrivate, referenceIds: refs });
          }}
        />
        {posts.length > 0 && (
          <div className={s.postList}>
            {posts.map(post => (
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
