import { useLocation, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import BackButton from '../components/layout/BackButton.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import Composer from '../components/registros/Composer.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useThread } from '../hooks/useThread.js';
import s from './Thread.module.css';

export default function Thread() {
  const { postId } = useParams();
  const location = useLocation();
  const { person } = useAuth();
  const [replyError, setReplyError] = useState('');
  useEffect(() => { setReplyError(''); }, [postId]);
  const {
    rootPost,
    replies,
    authorsById,
    refsByPostId,
    refItemsById,
    canReply,
    replyRestrictionReason,
    sendReply,
    updatePost,
  } = useThread(postId);
  const backTo = location.state?.backTo || '/caderno';
  const backLabel = location.state?.backLabel || 'Caderno';

  if (!rootPost) {
    return (
      <>
        <BackButton to={backTo} label={backLabel} />
        <div className={s.empty}>
          <p>Post não encontrado</p>
        </div>
      </>
    );
  }

  const handleReply = ({ text, referenceIds }) => {
    const result = sendReply({ text, referenceIds });
    if (!result?.ok) {
      if (result?.reason === 'admins-only') setReplyError('Só admins podem comentar nesta thread.');
      else if (result?.reason === 'restricted-node') setReplyError('Você precisa entrar na roda para comentar.');
      else if (result?.reason === 'private-post') setReplyError('Este post é privado e não permite comentários para você.');
      else setReplyError('Não foi possível enviar seu comentário agora.');
      return;
    }
    setReplyError('');
  };

  return (
    <div className={s.page}>
      <BackButton to={backTo} label={backLabel} />

      <div className={s.content}>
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
              {replies.length} comentário{replies.length > 1 ? 's' : ''}
            </span>
            <span className={s.repliesLine} />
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
            Nenhum comentário ainda. Seja a primeira pessoa!
          </div>
        )}

        {replyError && <div className={s.replyError}>{replyError}</div>}
      </div>

      {/* Reply composer */}
      {canReply ? (
        <Composer mode="reply" onSubmit={handleReply} placeholder="Comentar..." />
      ) : (
        <div className={s.lockedHint}>
          {replyRestrictionReason === 'admins-only'
            ? 'Só admins podem comentar nesta thread.'
            : 'Comentários não estão disponíveis para você nesta thread.'}
        </div>
      )}
    </div>
  );
}
