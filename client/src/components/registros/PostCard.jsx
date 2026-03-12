import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import Avatar from '../ui/Avatar.jsx';
import Icon from '../ui/Icon.jsx';
import ReferenceChip from './ReferenceChip.jsx';
import Composer from './Composer.jsx';
import { formatTimeAgo } from '../../hooks/useRegistros.js';
import { POST_TYPES } from 'shared/types.js';
import { getReferenceTone } from './referenceTone.js';
import s from './PostCard.module.css';

const TYPE_CONFIG = Object.fromEntries(
  POST_TYPES.map(t => [t.key, { icon: t.icon, color: t.color, bg: t.bg, border: `border${t.key[0].toUpperCase()}${t.key.slice(1)}` }])
);
TYPE_CONFIG.announce = { icon: 'megaphone', color: 'var(--red)', bg: 'var(--red-bg)', border: 'borderAnnounce' };

const REF_ROUTES = { activity: (id) => `/atividade/${id}`, person: (id) => `/gente/${id}`, node: (id) => `/rodas/${id}`, tag: (id) => `/topicos/${encodeURIComponent(id)}`, space: (id) => `/espaco/${id}` };
const REF_ICONS = { activity: 'calendar', person: 'people', node: 'hash', tag: 'hashtag', space: 'pin' };

function PostCard({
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
  const { t } = useTranslation('registros');
  const navigate = useNavigate();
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
      {t('postCard.edit')}
    </button>
  ) : null;

  const wasEdited = post.updatedAt && post.createdAt && post.updatedAt > post.createdAt;

  const handleClick = () => {
    if (!clickable || editing) return;
    navigate(`/thread/${post.id}`);
  };

  // ── Reply mode ──
  if (isReply) {
    return (
      <div className={s.reply}>
        <div className={s.headerReply}>
          <Avatar size={20} emoji={author?.avatar_emoji} />
          <span className={s.authorNameReply}>{author?.name || t('common.unnamed')}</span>
          <span className={s.timeReply}>· {formatTimeAgo(post.createdAt)}</span>
          {wasEdited && <span className={s.edited}>{t('postCard.edited')}</span>}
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
      if (!item) return t('postCard.missingRef');
      const c = item.content;
      return c.title || c.name || c.label || c.emoji || t('postCard.missingRef');
    };

    return (
      <div className={`${s.card} ${s[tc.border]} ${isAnnounce ? s.announce : ''}`}>
        {/* Top row: type badge + (editado) + edit btn */}
        <div className={s.feedTop}>
          <div className={s.feedTopLeft}>
            <div className={s.typeBadge} style={{ background: tc.bg }}>
              <Icon name={tc.icon} size={13} color={tc.color} />
            </div>
            {isAnnounce && (
              <div className={s.announceBadge}>
                <span className={s.announceBadgeText}>{t('postCard.announce')}</span>
              </div>
            )}
            {wasEdited && <span className={s.feedEdited}>{t('postCard.feedEdited')}</span>}
            {post.isPrivate && (
              <span className={s.privateBadge}>
                <Icon name="eye" size={10} color="var(--clay)" />
                <span>{t('postCard.personalNotebook')}</span>
              </span>
            )}
          </div>
          {editBtn}
        </div>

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
            const tone = getReferenceTone(item?.type);
            const pillToneClass = tone === 'space'
              ? s.feedRefToneSpace
              : tone === 'node'
                ? s.feedRefToneNode
                : tone === 'tag'
                  ? s.feedRefToneTag
                  : s.feedRefToneDefault;
            const pillCls = `${s.feedRefPill} ${pillToneClass}`;
            return route ? (
              <button key={r.targetId} type="button" className={pillCls} onClick={(e) => { e.stopPropagation(); navigate(route); }}>
                <Icon name={icon} size={10} color="currentColor" />
                {label}
              </button>
            ) : (
              <span key={r.targetId} className={pillCls}>
                <Icon name={icon} size={10} color="currentColor" />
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
                  ? t('postCard.commentsCount', { count: replyCount })
                  : t('postCard.comment')}
              </span>
            </div>
            {!hideAuthor && (
              <div className={s.feedAuthor}>
                <Avatar size={20} emoji={author?.avatar_emoji} />
                <span className={s.feedAuthorName}>{author?.name || t('common.unnamed')}</span>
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
        {!hideAuthor && <Avatar size={26} emoji={author?.avatar_emoji} />}
        {!hideAuthor && <span className={s.authorName}>{author?.name || t('common.unnamed')}</span>}
        <span className={s.time}>{hideAuthor ? formatTimeAgo(post.createdAt) : `· ${formatTimeAgo(post.createdAt)}`}{wasEdited && <span className={s.edited}> {t('postCard.dotEdited')}</span>}</span>
        {editBtn}
        <span className={s.typeMeta}>
          <span className={s.typeIcon}>
            <Icon name={tc.icon} size={14} color={tc.color} />
          </span>
          {isAnnounce && (
            <span className={s.announceBadge}>
              <span className={s.announceBadgeText}>{t('postCard.announce')}</span>
            </span>
          )}
        </span>
      </div>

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
                ? t('postCard.commentsCount', { count: replyCount })
                : t('postCard.comment')}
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

function getRefRenderSignature(ref, refItems) {
  const targetId = ref?.targetId || '';
  const item = refItems?.[targetId];
  if (!item) return `missing:${targetId}`;
  const c = item.content || {};
  const label = c.title || c.name || c.label || c.emoji || '';
  return `${item.id || targetId}|${item.type || ''}|${label}`;
}

function areRefsEquivalent(prevRefs = [], prevRefItems = {}, nextRefs = [], nextRefItems = {}) {
  if (prevRefs === nextRefs && prevRefItems === nextRefItems) return true;
  if (prevRefs.length !== nextRefs.length) return false;
  for (let i = 0; i < prevRefs.length; i += 1) {
    if ((prevRefs[i]?.targetId || '') !== (nextRefs[i]?.targetId || '')) return false;
    const prevSig = getRefRenderSignature(prevRefs[i], prevRefItems);
    const nextSig = getRefRenderSignature(nextRefs[i], nextRefItems);
    if (prevSig !== nextSig) return false;
  }
  return true;
}

function arePostEquivalent(prevPost, nextPost) {
  if (prevPost === nextPost) return true;
  if (!prevPost || !nextPost) return false;
  if (prevPost.id !== nextPost.id) return false;
  if (prevPost.creatorId !== nextPost.creatorId) return false;
  if (prevPost.text !== nextPost.text) return false;
  if (prevPost.postType !== nextPost.postType) return false;
  if (prevPost.isPrivate !== nextPost.isPrivate) return false;
  if (prevPost.scope !== nextPost.scope) return false;
  if (prevPost.createdAt !== nextPost.createdAt) return false;
  if (prevPost.updatedAt !== nextPost.updatedAt) return false;
  return true;
}

function areAuthorEquivalent(prevAuthor, nextAuthor) {
  if (prevAuthor === nextAuthor) return true;
  if (!prevAuthor && !nextAuthor) return true;
  if (!prevAuthor || !nextAuthor) return false;
  if (prevAuthor.id !== nextAuthor.id) return false;
  if (prevAuthor.name !== nextAuthor.name) return false;
  if (prevAuthor.avatar_emoji !== nextAuthor.avatar_emoji) return false;
  return true;
}

function areEqualPostCardProps(prevProps, nextProps) {
  // Disclaimer importante:
  // 1) Este comparator assume props imutaveis (hooks devem recriar objetos ao editar/sincronizar).
  // 2) Para evitar custo alto, nao comparamos identidade de funcoes (onSave) nem deep-equality ampla.
  // 3) O bloco de refs compara apenas o que afeta render (target + tipo + label exibida).
  // Se algum fluxo passar mutacao in-place, o memo pode mascarar update e deve ser revisitado.
  if (!arePostEquivalent(prevProps.post, nextProps.post)) return false;
  if (!areAuthorEquivalent(prevProps.author, nextProps.author)) return false;
  if (!areRefsEquivalent(prevProps.refs, prevProps.refItems, nextProps.refs, nextProps.refItems)) return false;

  if ((prevProps.replyCount || 0) !== (nextProps.replyCount || 0)) return false;
  if (!!prevProps.isReply !== !!nextProps.isReply) return false;
  if ((prevProps.variant || 'feed') !== (nextProps.variant || 'feed')) return false;
  if (!!prevProps.hideComments !== !!nextProps.hideComments) return false;
  if (!!prevProps.hideAuthor !== !!nextProps.hideAuthor) return false;
  if ((prevProps.currentUserId || null) !== (nextProps.currentUserId || null)) return false;
  if (!!prevProps.onSave !== !!nextProps.onSave) return false;

  return true;
}

export default memo(PostCard, areEqualPostCardProps);
