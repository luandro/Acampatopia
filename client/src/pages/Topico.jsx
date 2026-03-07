import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import Icon from '../components/ui/Icon.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import FeedSkeleton from '../components/ui/FeedSkeleton.jsx';
import LazyFeed from '../components/ui/LazyFeed.jsx';
import ListRow from '../components/lists/ListRow.jsx';
import SectionBlock from '../components/lists/SectionBlock.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import Composer from '../components/registros/Composer.jsx';
import { useTopico } from '../hooks/useTopico.js';
import { useTags } from '../hooks/useTags.js';
import { useTopicoPosts } from '../hooks/useRegistros.js';
import { useAuth } from '../hooks/useAuth.jsx';
import s from './Topico.module.css';

export default function Topico() {
  const { tagId } = useParams();
  const navigate = useNavigate();
  const { person } = useAuth();

  // Defer heavy queries — tag info (instant) loads immediately, sections deferred
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, [tagId]);

  const { tag, pessoas, rodas, atividades, isInterested } = useTopico(tagId, { skip: !ready });
  const { toggleInterest, updateDescription } = useTags();
  const {
    posts, authorsById, refsByPostId, refItemsById, replyCountByRootId, hasMore, loadMore, createPost, updatePost,
  } = useTopicoPosts(ready ? tagId : null);

  const [editing, setEditing] = useState(false);
  const [descDraft, setDescDraft] = useState('');

  if (!tag) {
    return (
      <div className={s.page}>
        <BackButton label="Voltar" />
        {ready
          ? <div className={s.empty}><p>Tópico não encontrado</p></div>
          : <FeedSkeleton count={3} />
        }
      </div>
    );
  }

  const totalConnections = pessoas.length + rodas.length + atividades.length + posts.length;

  const startEdit = () => {
    setDescDraft(tag.description);
    setEditing(true);
  };

  const saveDesc = () => {
    updateDescription(tag.id, descDraft);
    setEditing(false);
  };

  const handleToggle = () => {
    toggleInterest(tag.id, tag.name, !isInterested);
  };

  return (
    <div className={s.page}>
      <BackButton label="Voltar" />

      {/* Header */}
      <div className={s.header}>
        <div className={s.headerRow}>
          <div className={s.emojiBox}>
            <Icon name="hashtag" size={28} color="var(--soil-mid)" />
          </div>
          <div className={s.headerInfo}>
            <span className={s.badge}>tópico</span>
            <h2 className={s.title}>{tag.name}</h2>
            <span className={s.connections}>{totalConnections} conexões</span>
          </div>
        </div>

        {/* Description */}
        {!editing ? (
          <div className={s.descBlock}>
            <p className={tag.description ? s.desc : s.descEmpty}>
              {tag.description || 'Sem descrição ainda'}
            </p>
            <button className={s.editBtn} onClick={startEdit}>
              <Icon name="edit" size={14} color="var(--ink-muted)" />
              <span>Editar</span>
            </button>
          </div>
        ) : (
          <div className={s.editBlock}>
            <textarea
              className={s.textarea}
              rows={3}
              value={descDraft}
              onChange={(e) => setDescDraft(e.target.value)}
              placeholder="Descreva este tópico..."
              autoFocus
            />
            <p className={s.editHint}>
              A descrição é colaborativa — qualquer pessoa pode editar.
            </p>
            <div className={s.editActions}>
              <button className={s.cancelBtn} onClick={() => setEditing(false)}>Cancelar</button>
              <button className={s.saveBtn} onClick={saveDesc}>Salvar</button>
            </div>
          </div>
        )}

        {/* Toggle interesse */}
        <button
          className={isInterested ? s.interestActive : s.interestInactive}
          onClick={handleToggle}
        >
          <Icon
            name={isInterested ? 'check' : 'plus'}
            size={16}
            color={isInterested ? 'var(--leaf)' : 'var(--ink-muted)'}
          />
          <span>Tenho interesse</span>
        </button>
      </div>

      {/* Divider */}
      <div className={s.divider} />

      {/* Sections */}
      <div className={s.sections}>
        {!ready ? (
          <FeedSkeleton count={3} />
        ) : (
          <>
            {/* Rodas */}
            {rodas.length > 0 && (
              <SectionBlock
                className={s.section}
                headerClassName={s.sectionHeader}
                titleClassName={s.sectionTitle}
                countClassName={s.sectionCount}
                title="Rodas"
                icon="hash"
                count={rodas.length}
              >
                {rodas.slice(0, 5).map(r => (
                  <ListRow
                    key={r.id}
                    className={s.rodaRow}
                    onClick={() => navigate(`/rodas/${r.id}`)}
                    leading={<span className={s.rodaEmoji}>{r.emoji || '#'}</span>}
                    body={<span className={s.rodaTitle}>{r.title}</span>}
                    trailing={<span className={s.chevron}>›</span>}
                  />
                ))}
              </SectionBlock>
            )}

            {/* Atividades */}
            {atividades.length > 0 && (
              <SectionBlock
                className={s.section}
                headerClassName={s.sectionHeader}
                titleClassName={s.sectionTitle}
                countClassName={s.sectionCount}
                title="Atividades"
                icon="calendar"
                count={atividades.length}
              >
                {atividades.slice(0, 5).map(a => (
                  <ListRow
                    key={a.id}
                    className={s.rodaRow}
                    onClick={() => navigate(`/atividade/${a.id}`)}
                    leading={(
                      <span className={s.rodaEmoji}>
                        <Icon name="calendar" size={18} color="var(--leaf)" />
                      </span>
                    )}
                    body={(
                      <div className={s.personInfo}>
                        <span className={s.personName}>{a.title}</span>
                        {(a.day || a.timeStart) && (
                          <span className={s.personBio}>{[a.day, a.timeStart].filter(Boolean).join(' · ')}</span>
                        )}
                      </div>
                    )}
                    trailing={<span className={s.chevron}>›</span>}
                  />
                ))}
              </SectionBlock>
            )}

            {/* Pessoas */}
            {pessoas.length > 0 && (
              <SectionBlock
                className={s.section}
                headerClassName={s.sectionHeader}
                titleClassName={s.sectionTitle}
                countClassName={s.sectionCount}
                title="Pessoas"
                icon="people"
                count={pessoas.length}
              >
                {pessoas.slice(0, 5).map(p => (
                  <ListRow
                    key={p.id}
                    className={s.personRow}
                    onClick={() => navigate(`/gente/${p.id}`)}
                    leading={<Avatar size={36} emoji={p.avatar_emoji} />}
                    body={(
                      <div className={s.personInfo}>
                        <span className={s.personName}>{p.name}</span>
                        {p.bio && <span className={s.personBio}>{p.bio}</span>}
                        {p.interests && p.interests.length > 0 && (
                          <div className={s.personTags}>
                            {p.interests.slice(0, 3).map(t => (
                              <span key={t.id} className={s.personTag}>{t.name}</span>
                            ))}
                            {p.interests.length > 3 && (
                              <span className={s.personTagMore}>+{p.interests.length - 3}</span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                    trailing={<span className={s.chevron}>›</span>}
                  />
                ))}
                {pessoas.length > 5 && (
                  <span className={s.moreLink}>+{pessoas.length - 5} pessoas</span>
                )}
              </SectionBlock>
            )}

            {/* Registros */}
            <SectionBlock
              className={s.section}
              headerClassName={s.sectionHeader}
              titleClassName={s.sectionTitle}
              countClassName={s.sectionCount}
              title="Registros"
              icon="edit"
              count={posts.length}
            >
              <div className={s.composerWrap}>
                <Composer
                  mode="root"
                  placeholder="Registrar algo sobre este tópico..."
                  initialValues={{ refs: [{ id: tagId, type: 'tag', content: { name: tag.name } }] }}
                  noPadding
                  onSubmit={({ text, postType, isPrivate, referenceIds }) => {
                    const refs = referenceIds.includes(tagId) ? referenceIds : [tagId, ...referenceIds];
                    createPost({ text, postType, isPrivate, referenceIds: refs });
                  }}
                />
              </div>
              <LazyFeed
                items={posts}
                hasMore={hasMore}
                loadMore={loadMore}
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
                    onSave={updatePost}
                  />
                )}
                emptyMessage="Nenhum registro conectado a este tópico ainda."
              />
            </SectionBlock>

            {totalConnections === 0 && (
              <p className={s.emptySection}>Nenhuma conexão ainda.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
