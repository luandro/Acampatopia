import { useParams } from 'react-router-dom';
import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import BackButton from '../components/layout/BackButton.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import Composer from '../components/registros/Composer.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useThread } from '../hooks/useThread.js';
import { useNavAlwaysHidden } from '../hooks/useShellNav.js';
import s from './Thread.module.css';

export default function Thread() {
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
        <BackButton label="Voltar" />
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
      <BackButton label="Voltar" />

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
              {totalReplies} comentário{totalReplies > 1 ? 's' : ''}
            </span>
            <span className={s.repliesLine} />
          </div>
        )}

        {hasOlderReplies && (
          <div className={s.loadOlderWrap}>
            <button type="button" className={s.loadOlderBtn} onClick={handleLoadOlderReplies}>
              Carregar comentários anteriores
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
