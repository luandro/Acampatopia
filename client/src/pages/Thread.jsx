import { useParams } from 'react-router-dom';
import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import BackButton from '../components/layout/BackButton.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import Composer from '../components/registros/Composer.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useThread } from '../hooks/useThread.js';
import { useNavAlwaysHidden } from '../hooks/useShellNav.js';
import s from './Thread.module.css';

export default function Thread() {
  const { t } = useTranslation('registros');
  useNavAlwaysHidden();
  const { postId } = useParams();
  const { person } = useAuth();
  const [replyError, setReplyError] = useState('');
  useEffect(() => { setReplyError(''); }, [postId]);
  const {
    rootPost,
    replies,
    totalReplies,
    hasOlderReplies,
    loadOlderReplies,
    authorsById,
    refsByPostId,
    refItemsById,
    canReply,
    replyRestrictionReason,
    sendReply,
    updatePost,
  } = useThread(postId);
  const contentRef = useRef(null);
  const preserveScrollRef = useRef(null);

  useLayoutEffect(() => {
    const node = contentRef.current;
    const preserve = preserveScrollRef.current;
    if (!node || !preserve) return;
    node.scrollTop = node.scrollHeight - preserve.height + preserve.top;
    preserveScrollRef.current = null;
  }, [replies.length]);

  const handleLoadOlderReplies = () => {
    const node = contentRef.current;
    if (node) {
      preserveScrollRef.current = { height: node.scrollHeight, top: node.scrollTop };
    }
    loadOlderReplies();
  };

  if (!rootPost) {
    return (
      <>
        <BackButton label={t('thread.back')} />
        <div className={s.empty}>
          <p>{t('thread.notFound')}</p>
        </div>
      </>
    );
  }

  const handleReply = ({ text, referenceIds }) => {
    const result = sendReply({ text, referenceIds });
    if (!result?.ok) {
      if (result?.reason === 'admins-only') setReplyError(t('thread.errors.adminOnly'));
      else if (result?.reason === 'restricted-node') setReplyError(t('thread.errors.restrictedNode'));
      else if (result?.reason === 'private-post') setReplyError(t('thread.errors.privatePost'));
      else setReplyError(t('thread.errors.sendFailed'));
      return;
    }
    setReplyError('');
  };

  return (
    <div className={s.page}>
      <BackButton label={t('thread.back')} />

      <div className={s.content} ref={contentRef}>
        {/* Root post */}
        <PostCard
          post={rootPost}
          author={authorsById[rootPost.creatorId]}
          refs={refsByPostId[rootPost.id] || []}
          refItems={refItemsById}
          hideComments
          currentUserId={person?.id}
          onSave={updatePost}
        />

        {/* Replies header */}
        {replies.length > 0 && (
          <div className={s.repliesHeader}>
            <span className={s.repliesLabel}>
              {t('thread.repliesCount', { count: totalReplies })}
            </span>
            <span className={s.repliesLine} />
          </div>
        )}

        {hasOlderReplies && (
          <div className={s.loadOlderWrap}>
            <button type="button" className={s.loadOlderBtn} onClick={handleLoadOlderReplies}>
              {t('thread.loadOlderReplies')}
            </button>
          </div>
        )}

        {/* Replies */}
        {replies.map(reply => (
          <PostCard
            key={reply.id}
            post={reply}
            author={authorsById[reply.creatorId]}
            refs={refsByPostId[reply.id] || []}
            refItems={refItemsById}
            isReply
            currentUserId={person?.id}
            onSave={updatePost}
          />
        ))}

        {replies.length === 0 && (
          <div className={s.noReplies}>
            {t('thread.noReplies')}
          </div>
        )}

        {replyError && <div className={s.replyError}>{replyError}</div>}
      </div>

      {/* Reply composer */}
      {canReply ? (
        <Composer mode="reply" onSubmit={handleReply} placeholder={t('thread.composerPlaceholder')} />
      ) : (
        <div className={s.lockedHint}>
          {replyRestrictionReason === 'admins-only'
            ? t('thread.locked.adminOnly')
            : t('thread.locked.unavailable')}
        </div>
      )}
    </div>
  );
}
