import { useParams, useNavigate } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import Icon from '../components/ui/Icon.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import InterestToggle from '../components/agenda/InterestToggle.jsx';
import { useAtividade } from '../hooks/useAgenda.js';
import s from './Atividade.module.css';

export default function Atividade() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activity, toggleInterest } = useAtividade(id);

  if (!activity) {
    return (
      <div className={s.page}>
        <BackButton to="/agenda" label="Agenda" />
        <div className={s.empty}>Atividade não encontrada.</div>
      </div>
    );
  }

  const {
    title, description, dayLabel,
    time_start, time_end, spaceName,
    isMine, participants, interestCount,
    relatedNodes,
  } = activity;

  const visibleParticipants = participants.slice(0, 6);
  const overflow = interestCount > 6 ? interestCount - 6 : 0;

  return (
    <div className={s.page}>
      <BackButton to="/agenda" label="Agenda" />
      <div className={s.content}>
        <h1 className={s.title}>{title}</h1>

        {/* Info card: quando + onde */}
        <div className={s.infoCard}>
          <div className={s.infoRow}>
            <div className={s.infoIcon}>
              <Icon name="calendar" size={18} color="var(--ink-muted)" />
            </div>
            <div>
              <div className={s.infoMain}>{dayLabel}</div>
              <div className={s.infoSub}>{time_start} — {time_end}</div>
            </div>
          </div>
          <div className={s.divider} />
          <div className={s.infoRow}>
            <div className={s.infoIcon}>
              <Icon name="pin" size={18} color="var(--ink-muted)" />
            </div>
            <div>
              <div className={s.infoMain}>{spaceName || 'Local não definido'}</div>
              <button className={s.infoLink} onClick={() => navigate('/mapa')}>
                Ver no mapa →
              </button>
            </div>
          </div>
        </div>

        {description && (
          <p className={s.description}>{description}</p>
        )}

        <InterestToggle active={isMine} onToggle={toggleInterest} />

        {/* Interessados */}
        <div className={s.label}>{interestCount} interessados</div>
        <div className={s.participants}>
          {visibleParticipants.map(p => (
            <button key={p.id} className={s.participant} onClick={() => navigate(`/gente/${p.id}`)}>
              <Avatar size={24} />
              <span className={s.participantName}>{p.name}</span>
            </button>
          ))}
          {overflow > 0 && (
            <div className={s.overflow}>+{overflow}</div>
          )}
        </div>

        {/* Placeholder: anotações (Etapa 5) */}
        <div className={s.label}>Anotações desta atividade</div>
        <div className={s.placeholder}>
          <Icon name="plus" size={16} color="var(--leaf)" />
          <span>Adicionar anotação</span>
        </div>

        {/* Rodas relacionadas */}
        {relatedNodes.length > 0 && (
          <>
            <div className={s.label}>Rodas relacionadas</div>
            {relatedNodes.map(node => (
              <div key={node.id} className={s.relatedCard}>
                <div className={s.relatedEmoji}>{node.emoji}</div>
                <div className={s.relatedInfo}>
                  <div className={s.relatedTitle}>{node.title}</div>
                  {node.description && (
                    <div className={s.relatedDesc}>{node.description}</div>
                  )}
                </div>
                <span className={s.chevron}>›</span>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
