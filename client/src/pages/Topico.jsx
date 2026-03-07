import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation('registros');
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
        <BackButton label={t('topic.back')} />
        {ready
          ? <div className={s.empty}><p>{t('topic.notFound')}</p></div>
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
      <BackButton label={t('topic.back')} />

      {/* Header */}
      <div className={s.header}>
        <div className={s.headerRow}>
          <div className={s.emojiBox}>
            <Icon name="hashtag" size={28} color="var(--soil-mid)" />
          </div>
          <div className={s.headerInfo}>
            <span className={s.badge}>{t('topic.badge')}</span>
            <h2 className={s.title}>{tag.name}</h2>
            <span className={s.connections}>{t('topic.connections', { count: totalConnections })}</span>
          </div>
        </div>

        {/* Description */}
        {!editing ? (
          <div className={s.descBlock}>
            <p className={tag.description ? s.desc : s.descEmpty}>
              {tag.description || t('topic.noDescription')}
            </p>
            <button className={s.editBtn} onClick={startEdit}>
              <Icon name="edit" size={14} color="var(--ink-muted)" />
              <span>{t('topic.edit')}</span>
            </button>
          </div>
        ) : (
          <div className={s.editBlock}>
            <textarea
              className={s.textarea}
              rows={3}
              value={descDraft}
              onChange={(e) => setDescDraft(e.target.value)}
              placeholder={t('topic.descriptionPlaceholder')}
              autoFocus
            />
            <p className={s.editHint}>
              {t('topic.descriptionHint')}
            </p>
            <div className={s.editActions}>
              <button className={s.cancelBtn} onClick={() => setEditing(false)}>{t('topic.cancel')}</button>
              <button className={s.saveBtn} onClick={saveDesc}>{t('topic.save')}</button>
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
          <span>{t('topic.interested')}</span>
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
                title={t('topic.sections.nodes')}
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
                title={t('topic.sections.activities')}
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
                title={t('topic.sections.people')}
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
                            {p.interests.slice(0, 3).map(tg => (
                              <span key={tg.id} className={s.personTag}>{tg.name}</span>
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
                  <span className={s.moreLink}>{t('topic.morePeople', { count: pessoas.length - 5 })}</span>
                )}
              </SectionBlock>
            )}

            {/* Registros */}
            <SectionBlock
              className={s.section}
              headerClassName={s.sectionHeader}
              titleClassName={s.sectionTitle}
              countClassName={s.sectionCount}
              title={t('topic.sections.records')}
              icon="edit"
              count={posts.length}
            >
              <div className={s.composerWrap}>
                <Composer
                  mode="root"
                  placeholder={t('topic.composerPlaceholder')}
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
                emptyMessage={t('topic.emptyPosts')}
              />
            </SectionBlock>

            {totalConnections === 0 && (
              <p className={s.emptySection}>{t('topic.emptyConnections')}</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
