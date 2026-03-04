import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Avatar from '../ui/Avatar.jsx';
import Icon from '../ui/Icon.jsx';
import ReferenceChip from './ReferenceChip.jsx';
import Composer from './Composer.jsx';
import { formatTimeAgo } from '../../hooks/useRegistros.js';
import s from './PostCard.module.css';

const TYPE_CONFIG = {
  note: { icon: 'edit', color: 'var(--ink-muted)', bg: 'var(--sand)', border: 'borderNote' },
  moment: { icon: 'image', color: 'var(--clay)', bg: 'var(--clay-light)', border: 'borderMoment' },
  idea: { icon: 'bulb', color: 'var(--gold)', bg: 'var(--gold-bg)', border: 'borderIdea' },
  question: { icon: 'question', color: 'var(--blue)', bg: 'var(--blue-bg)', border: 'borderQuestion' },
  tip: { icon: 'book', color: 'var(--leaf)', bg: 'var(--leaf-bg)', border: 'borderTip' },
  announce: { icon: 'megaphone', color: 'var(--red)', bg: 'var(--red-bg)', border: 'borderAnnounce' },
};

const REF_ROUTES = { activity: (id) => `/atividade/${id}`, person: (id) => `/gente/${id}`, node: (id) => `/rodas/${id}` };
const REF_ICONS = { activity: 'calendar', person: 'people', node: 'hash', tag: 'hashtag', space: 'pin' };

export default function PostCard({
  post,
  author,
  refs = [],
  refItems = {},
  replyCount = 0,
  isReply = false,
  variant = 'feed',
  hideComments = false,
  hideAuthor = false,
  currentUserId,
  onSave,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const tc = TYPE_CONFIG[post.postType] || TYPE_CONFIG.note;
  const isAnnounce = post.postType === 'announce';
  const clickable = !isReply && !hideComments;
  const canEdit = currentUserId && post.creatorId === currentUserId && onSave;

  const [editing, setEditing] = useState(false);
  const [refsExpanded, setRefsExpanded] = useState(false);
  const [tagsExpanded, setTagsExpanded] = useState(false);

  const startEdit = (e) => {
    e.stopPropagation();
    setEditing(true);
  };

  const renderEditBlock = () => (
    <Composer
      mode="edit"
      initialValues={{
        text: post.text,
        postType: post.postType || 'note',
        refs: refs.map(r => refItems[r.targetId]).filter(Boolean),
      }}
      onSubmit={({ text, postType, referenceIds }) => {
        onSave(post.id, text.trim(), { postType, referenceIds });
        setEditing(false);
      }}
      onCancel={() => setEditing(false)}
      hideTypePills={isReply}
    />
  );

  const editBtn = canEdit && !editing ? (
    <button type="button" className={s.editBtn} onClick={startEdit}>
      editar
    </button>
  ) : null;

  const wasEdited = post.updatedAt && post.createdAt && post.updatedAt > post.createdAt;

  const handleClick = () => {
    if (!clickable || editing) return;
    let backLabel = 'Voltar';
    if (location.pathname.startsWith('/rodas')) backLabel = 'Roda';
    else if (location.pathname.startsWith('/atividade')) backLabel = 'Atividade';
    else if (location.pathname.startsWith('/caderno')) backLabel = 'Caderno';
    else if (location.pathname.startsWith('/gente')) backLabel = 'Gente';
    navigate(`/thread/${post.id}`, {
      state: {
        backTo: `${location.pathname}${location.search || ''}${location.hash || ''}`,
        backLabel,
      },
    });
  };

  // ── Reply mode ──
  if (isReply) {
    return (
      <div className={s.reply}>
        <div className={s.headerReply}>
          <Avatar size={20} />
          <span className={s.authorNameReply}>{author?.name || 'Sem nome'}</span>
          <span className={s.timeReply}>· {formatTimeAgo(post.createdAt)}</span>
          {wasEdited && <span className={s.edited}>editado</span>}
          {editBtn}
        </div>

        {editing ? renderEditBlock() : <p className={s.textReply}>{post.text}</p>}

        {!editing && refs.length > 0 && (
          <div className={s.refs}>
            {refs.map(r => <ReferenceChip key={r.targetId} item={refItems[r.targetId]} />)}
          </div>
        )}
      </div>
    );
  }

  // ── Feed card mode (content-first, author in footer) ──
  if (variant === 'feed') {
    const getRefLabel = (item) => {
      if (!item) return '...';
      const c = item.content;
      return c.title || c.name || c.label || c.emoji || '...';
    };

    return (
      <div className={`${s.card} ${s[tc.border]} ${isAnnounce ? s.announce : ''}`}>
        {/* Top row: type badge + (editado) + edit btn */}
        <div className={s.feedTop}>
          <div className={s.feedTopLeft}>
            <div className={s.typeBadge} style={{ background: tc.bg }}>
              <Icon name={tc.icon} size={13} color={tc.color} />
            </div>
            {wasEdited && <span className={s.feedEdited}>(editado)</span>}
            {post.isPrivate && (
              <span className={s.privateBadge}>
                <Icon name="eye" size={10} color="var(--clay)" />
                <span>caderno pessoal</span>
              </span>
            )}
          </div>
          {editBtn}
        </div>

        {isAnnounce && (
          <div className={s.announceBadge}>
            <Icon name="megaphone" size={11} color="var(--red)" />
            <span className={s.announceBadgeText}>anúncio</span>
          </div>
        )}

        {editing ? renderEditBlock() : <p className={s.text}>{post.text}</p>}

        {!editing && refs.length > 0 && (() => {
          const otherRefs = refs.filter(r => refItems[r.targetId]?.type !== 'tag');
          const tagRefs = refs.filter(r => refItems[r.targetId]?.type === 'tag');
          const MAX = 3;

          const renderPill = (r) => {
            const item = refItems[r.targetId];
            const label = getRefLabel(item);
            const route = item && REF_ROUTES[item.type]?.(item.id);
            const icon = item && (REF_ICONS[item.type] || 'link');
            const isTag = item?.type === 'tag';
            const pillCls = `${s.feedRefPill} ${isTag ? s.feedRefTag : ''}`;
            const iconColor = isTag ? 'var(--soil-mid)' : '#5E7A5E';
            return route ? (
              <button key={r.targetId} type="button" className={pillCls} onClick={(e) => { e.stopPropagation(); navigate(route); }}>
                <Icon name={icon} size={10} color={iconColor} />
                {label}
              </button>
            ) : (
              <span key={r.targetId} className={pillCls}>
                <Icon name={icon} size={10} color={iconColor} />
                {label}
              </span>
            );
          };

          const visibleOther = refsExpanded ? otherRefs : otherRefs.slice(0, MAX);
          const hiddenOther = otherRefs.length - MAX;
          const visibleTags = tagsExpanded ? tagRefs : tagRefs.slice(0, MAX);
          const hiddenTags = tagRefs.length - MAX;

          return (
            <>
              {otherRefs.length > 0 && (
                <div className={s.feedRefs}>
                  {visibleOther.map(renderPill)}
                  {!refsExpanded && hiddenOther > 0 && (
                    <button type="button" className={s.feedRefMore} onClick={() => setRefsExpanded(true)}>
                      +{hiddenOther}
                    </button>
                  )}
                </div>
              )}
              {tagRefs.length > 0 && (
                <div className={s.feedRefs}>
                  {visibleTags.map(renderPill)}
                  {!tagsExpanded && hiddenTags > 0 && (
                    <button type="button" className={s.feedRefMore} onClick={() => setTagsExpanded(true)}>
                      +{hiddenTags}
                    </button>
                  )}
                </div>
              )}
            </>
          );
        })()}

        {!hideComments && !editing && (
          <div className={`${s.footer} ${isAnnounce ? s.footerAnnounce : ''} ${clickable ? s.clickable : ''}`} onClick={clickable ? handleClick : undefined}>
            <div className={s.replyLink}>
              <Icon name="chat" size={14} color="var(--ink-light)" />
              <span className={`${s.replyCount} ${replyCount > 0 ? s.replyCountActive : ''}`}>
                {replyCount > 0
                  ? `${replyCount} resposta${replyCount > 1 ? 's' : ''}`
                  : 'Responder'}
              </span>
            </div>
            {!hideAuthor && (
              <div className={s.feedAuthor}>
                <Avatar size={20} />
                <span className={s.feedAuthorName}>{author?.name || 'Sem nome'}</span>
                <span className={s.feedAuthorTime}>{formatTimeAgo(post.createdAt)}</span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ── Social card mode (avatar on top, for conversations) ──
  return (
    <div className={`${s.card} ${s[tc.border]} ${isAnnounce ? s.announce : ''}`}>
      <div className={s.header}>
        {!hideAuthor && <Avatar size={26} />}
        {!hideAuthor && <span className={s.authorName}>{author?.name || 'Sem nome'}</span>}
        <span className={s.time}>{hideAuthor ? formatTimeAgo(post.createdAt) : `· ${formatTimeAgo(post.createdAt)}`}{wasEdited && <span className={s.edited}> · editado</span>}</span>
        {editBtn}
        <span className={s.typeIcon}>
          <Icon name={tc.icon} size={14} color={tc.color} />
        </span>
      </div>

      {isAnnounce && (
        <div className={s.announceBadge}>
          <Icon name="megaphone" size={11} color="var(--red)" />
          <span className={s.announceBadgeText}>anúncio</span>
        </div>
      )}

      {!editing && refs.length > 0 && (
        <div className={s.refs}>
          {refs.map(r => <ReferenceChip key={r.targetId} item={refItems[r.targetId]} />)}
        </div>
      )}

      {editing ? renderEditBlock() : <p className={s.text}>{post.text}</p>}

      {!hideComments && !editing && (
        <div className={`${s.footer} ${isAnnounce ? s.footerAnnounce : ''} ${clickable ? s.clickable : ''}`} onClick={clickable ? handleClick : undefined}>
          <div className={s.replyLink}>
            <Icon name="chat" size={14} color="var(--ink-light)" />
            <span className={`${s.replyCount} ${replyCount > 0 ? s.replyCountActive : ''}`}>
              {replyCount > 0
                ? `${replyCount} comentário${replyCount > 1 ? 's' : ''}`
                : 'Comentar'}
            </span>
          </div>
          {replyCount > 0 && (
            <div className={s.miniAvatars}>
              {Array.from({ length: Math.min(replyCount, 3) }).map((_, j) => (
                <div key={j} className={`${s.miniAvatar} ${isAnnounce ? s.miniAvatarAnnounce : ''}`}>🌱</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
