import { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Avatar from '../ui/Avatar.jsx';
import s from './PersonCard.module.css';

function PersonCard({ person }) {
  const { t } = useTranslation('common');
  const navigate = useNavigate();

  return (
    <button className={s.card} onClick={() => navigate(`/gente/${person.id}`)}>
      <Avatar size={44} emoji={person.avatar_emoji} />
      <div className={s.info}>
        <span className={s.name}>{person.name || t('fallback.unnamed')}</span>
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

function arePersonInterestsEqual(prevInterests = [], nextInterests = []) {
  if (prevInterests === nextInterests) return true;
  if (prevInterests.length !== nextInterests.length) return false;
  for (let i = 0; i < prevInterests.length; i += 1) {
    if (prevInterests[i]?.id !== nextInterests[i]?.id) return false;
    if (prevInterests[i]?.name !== nextInterests[i]?.name) return false;
  }
  return true;
}

function areEqualPersonCardProps(prevProps, nextProps) {
  const prev = prevProps.person;
  const next = nextProps.person;

  if (prev === next) return true;
  if (!prev || !next) return false;
  if (prev.id !== next.id) return false;
  if (prev.name !== next.name) return false;
  if (prev.bio !== next.bio) return false;
  if (prev.avatar_emoji !== next.avatar_emoji) return false;
  if (!arePersonInterestsEqual(prev.interests || [], next.interests || [])) return false;
  return true;
}

export default memo(PersonCard, areEqualPersonCardProps);
