import { useNavigate } from 'react-router-dom';
import Avatar from '../ui/Avatar.jsx';
import s from './PersonCard.module.css';

export default function PersonCard({ person }) {
  const navigate = useNavigate();

  return (
    <button className={s.card} onClick={() => navigate(`/gente/${person.id}`)}>
      <Avatar size={44} emoji={person.avatar_emoji} />
      <div className={s.info}>
        <span className={s.name}>{person.name || 'Sem nome'}</span>
        {person.bio && <span className={s.bio}>{person.bio}</span>}
        {person.interests.length > 0 && (
          <div className={s.tags}>
            {person.interests.map(tag => (
              <span
                key={tag.id}
                className={s.tag}
                onClick={(e) => { e.stopPropagation(); navigate(`/topicos/${encodeURIComponent(tag.id)}`); }}
              >
                {tag.name}
              </span>
            ))}
          </div>
        )}
      </div>
      <span className={s.chevron}>›</span>
    </button>
  );
}
