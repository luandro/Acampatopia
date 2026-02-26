import { useParams } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import Composer from '../components/registros/Composer.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useThread } from '../hooks/useThread.js';
import s from './Thread.module.css';

export default function Thread() {
  const { postId } = useParams();
  const { person } = useAuth();
  const { rootPost, replies, authorsById, refsByPostId, refItemsById, sendReply, updatePost } = useThread(postId);

  if (!rootPost) {
    return (
      <>
        <BackButton to="/caderno" label="Caderno" />
        <div className={s.empty}>
          <p>Post não encontrado</p>
        </div>
      </>
    );
  }

  const handleReply = ({ text, referenceIds }) => {
    sendReply({ text, referenceIds });
  };

  return (
    <div className={s.page}>
      <BackButton to="/caderno" label="Caderno" />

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
      </div>

      {/* Reply composer */}
      <Composer mode="reply" onSubmit={handleReply} placeholder="Comentar..." />
    </div>
  );
}
