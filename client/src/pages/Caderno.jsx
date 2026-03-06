import BackButton from '../components/layout/BackButton.jsx';
import TopBar from '../components/layout/TopBar.jsx';
import Composer from '../components/registros/Composer.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useCaderno } from '../hooks/useCaderno.js';
import { formatDayHeader } from '../hooks/useRegistros.js';
import { useNavAlwaysHidden } from '../hooks/useShellNav.js';
import s from './Caderno.module.css';

export default function Caderno() {
  useNavAlwaysHidden();
  const { person } = useAuth();
  const { groupedByDay, refsByPostId, refItemsById, createPost, updatePost } = useCaderno();

  const handlePost = (payload) => {
    createPost(payload);
  };

  return (
    <>
      <BackButton label="Caderno" />
      <TopBar title="Caderno" sub="Só você vê" />

      <Composer
        mode="root"
        forcePrivate
        onSubmit={handlePost}
        placeholder="Anotar algo rápido..."
      />

      <div className={s.content}>
        {groupedByDay.length === 0 ? (
          <div className={s.empty}>
            Nenhuma anotação ainda.<br />
            Use o campo acima para anotar algo rápido.
          </div>
        ) : (
          groupedByDay.map(group => (
            <div key={group.dateKey}>
              <div className={s.dayHeader}>
                <span className={s.dayLabel}>{formatDayHeader(group.dateKey)}</span>
                <span className={s.dayLine} />
              </div>
              {group.posts.map(post => (
                <PostCard
                  key={post.id}
                  post={post}
                  refs={refsByPostId[post.id] || []}
                  refItems={refItemsById}
                  hideComments
                  hideAuthor
                  currentUserId={person?.id}
                  onSave={updatePost}
                />
              ))}
            </div>
          ))
        )}
      </div>
    </>
  );
}
