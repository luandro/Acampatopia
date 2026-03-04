import { useParams, useNavigate } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Button from '../components/ui/Button.jsx';
import Icon from '../components/ui/Icon.jsx';
import { usePessoa } from '../hooks/usePessoa.js';
import s from './Pessoa.module.css';

export default function Pessoa() {
  const { personId } = useParams();
  const navigate = useNavigate();
  const { pessoa } = usePessoa(personId);

  if (!pessoa) {
    return (
      <>
        <BackButton label="Gente" />
        <div className={s.empty}>
          <p>Pessoa não encontrada</p>
        </div>
      </>
    );
  }

  const { contacts } = pessoa;
  const contactItems = [];
  if (contacts.email) contactItems.push({ icon: '✉️', label: 'Email', value: contacts.email, href: `mailto:${contacts.email}` });
  if (contacts.phone) contactItems.push({ icon: '📱', label: 'Telefone', value: contacts.phone, href: `tel:${contacts.phone}` });
  if (contacts.links) {
    for (const link of contacts.links) {
      contactItems.push({ icon: '🔗', label: link.label || 'Link', value: link.url, href: link.url, external: true });
    }
  }

  return (
    <div className={s.page}>
      <BackButton label="Gente" />

      <div className={s.header}>
        <Avatar size={88} ring />
        <h2 className={s.name}>{pessoa.name}</h2>
        {pessoa.bio && <p className={s.bio}>{pessoa.bio}</p>}
      </div>

      {pessoa.interests.length > 0 && (
        <div className={s.tags}>
          {pessoa.interests.map(tag => (
            <button key={tag.id} className={s.tag} onClick={() => navigate(`/topicos/${encodeURIComponent(tag.id)}`)}>
              {tag.name}
            </button>
          ))}
        </div>
      )}

      <div className={s.action}>
        <button className={s.msgBtn} onClick={() => navigate(`/chat/${pessoa.id}`)}>
          <Icon name="chat" size={18} color="var(--bg)" />
          Enviar mensagem
        </button>
      </div>

      {contactItems.length > 0 && (
        <div className={s.section}>
          <div className={s.label}>Contatos</div>
          {contactItems.map((ct, i) => (
            <div key={i} className={s.contactRow}>
              <span className={s.contactIcon}>{ct.icon}</span>
              <div>
                <div className={s.contactLabel}>{ct.label}</div>
                {ct.external ? (
                  <a href={ct.href} target="_blank" rel="noopener noreferrer" className={s.contactValue}>{ct.value}</a>
                ) : (
                  <a href={ct.href} className={s.contactValue}>{ct.value}</a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {pessoa.rodas.length > 0 && (
        <div className={s.section}>
          <div className={s.label}>Participa de</div>
          {pessoa.rodas.map(roda => (
            <button className={s.rodaCard} key={roda.id} onClick={() => navigate(`/rodas/${roda.id}`)}>
              <span className={s.rodaEmoji}>{roda.emoji || '#'}</span>
              <span className={s.rodaTitle}>{roda.title}</span>
              <span className={s.rodaChevron}>›</span>
            </button>
          ))}
        </div>
      )}

      {pessoa.atividades.length > 0 && (
        <div className={s.section}>
          <div className={s.label}>Tem interesse em</div>
          {pessoa.atividades.map(a => (
            <button key={a.id} className={s.actCard} onClick={() => navigate(`/atividade/${a.id}`)}>
              <span className={s.actTitle}>{a.title}</span>
              <span className={s.rodaChevron}>›</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
