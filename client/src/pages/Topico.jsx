import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import Icon from '../components/ui/Icon.jsx';
import Avatar from '../components/ui/Avatar.jsx';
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
  const { tag, pessoas, rodas, atividades, isInterested } = useTopico(tagId);
  const { toggleInterest, updateDescription } = useTags();
  const { person } = useAuth();
  const {
    posts, authorsById, refsByPostId, refItemsById, replyCountByRootId, createPost,
  } = useTopicoPosts(tagId);

  const [editing, setEditing] = useState(false);
  const [descDraft, setDescDraft] = useState('');

  if (!tag) {
    return (
      <>
        <BackButton label="Voltar" />
        <div className={s.empty}><p>Tópico não encontrado</p></div>
      </>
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
        {/* Rodas */}
        {rodas.length > 0 && (
          <Section title="Rodas" icon="hash" count={rodas.length}>
            {rodas.slice(0, 5).map(r => (
              <button key={r.id} className={s.rodaRow} onClick={() => navigate(`/rodas/${r.id}`)}>
                <span className={s.rodaEmoji}>{r.emoji || '#'}</span>
                <span className={s.rodaTitle}>{r.title}</span>
                <span className={s.chevron}>›</span>
              </button>
            ))}
          </Section>
        )}

        {/* Atividades */}
        {atividades.length > 0 && (
          <Section title="Atividades" icon="calendar" count={atividades.length}>
            {atividades.slice(0, 5).map(a => (
              <button key={a.id} className={s.rodaRow} onClick={() => navigate(`/atividade/${a.id}`)}>
                <span className={s.rodaEmoji}>
                  <Icon name="calendar" size={18} color="var(--leaf)" />
                </span>
                <div className={s.personInfo}>
                  <span className={s.personName}>{a.title}</span>
                  {(a.day || a.timeStart) && (
                    <span className={s.personBio}>{[a.day, a.timeStart].filter(Boolean).join(' · ')}</span>
                  )}
                </div>
                <span className={s.chevron}>›</span>
              </button>
            ))}
          </Section>
        )}

        {/* Pessoas */}
        {pessoas.length > 0 && (
          <Section title="Pessoas" icon="people" count={pessoas.length}>
            {pessoas.slice(0, 5).map(p => (
              <button key={p.id} className={s.personRow} onClick={() => navigate(`/gente/${p.id}`)}>
                <Avatar size={36} />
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
                <span className={s.chevron}>›</span>
              </button>
            ))}
            {pessoas.length > 5 && (
              <span className={s.moreLink}>+{pessoas.length - 5} pessoas</span>
            )}
          </Section>
        )}

        {/* Registros */}
        <Section title="Registros" icon="edit" count={posts.length}>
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
          {posts.length > 0 ? (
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
                />
              ))}
            </div>
          ) : (
            <p className={s.emptyPosts}>Nenhum registro conectado a este tópico ainda.</p>
          )}
        </Section>

        {totalConnections === 0 && (
          <p className={s.emptySection}>Nenhuma conexão ainda.</p>
        )}
      </div>
    </div>
  );
}

function Section({ title, icon, count, children }) {
  return (
    <div className={s.section}>
      <div className={s.sectionHeader}>
        <Icon name={icon} size={16} color="var(--soil)" />
        <span className={s.sectionTitle}>{title}</span>
        <span className={s.sectionCount}>{count}</span>
      </div>
      {children}
    </div>
  );
}
