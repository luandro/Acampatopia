import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BackButton from '../components/layout/BackButton.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Icon from '../components/ui/Icon.jsx';
import ListRow from '../components/lists/ListRow.jsx';
import PostCard from '../components/registros/PostCard.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { usePessoa } from '../hooks/usePessoa.js';
import { useNavAlwaysHidden } from '../hooks/useShellNav.js';
import s from './Pessoa.module.css';

export default function Pessoa() {
  const { t } = useTranslation('people');
  useNavAlwaysHidden();
  const { personId } = useParams();
  const navigate = useNavigate();
  const { person: me } = useAuth();
  const { pessoa } = usePessoa(personId);

  if (!pessoa) {
    return (
      <>
        <BackButton label={t('profile.backList')} />
        <div className={s.empty}>
          <p>{t('profile.notFound')}</p>
        </div>
      </>
    );
  }

  const isMe = me?.id === personId;
  const myRecords = isMe ? (pessoa.registros || []) : [];
  const showActivities = isMe || pessoa.privacy_show_activities;
  const showPrivacyHint = isMe && !pessoa.privacy_show_activities && (pessoa.rodas.length > 0 || pessoa.atividades.length > 0);
  const { contacts } = pessoa;
  const contactItems = [];
  if (contacts.email) contactItems.push({ icon: '✉️', label: t('profile.contacts.email'), value: contacts.email, href: `mailto:${contacts.email}` });
  if (contacts.phone) contactItems.push({ icon: '📱', label: t('profile.contacts.phone'), value: contacts.phone, href: `tel:${contacts.phone}` });
  if (contacts.links) {
    for (const link of contacts.links) {
      contactItems.push({ icon: '🔗', label: link.label || t('profile.contacts.link'), value: link.url, href: link.url, external: true });
    }
  }

  return (
    <div className={s.page}>
      <BackButton label={t('profile.backList')} />

      <div className={s.header}>
        <div className={s.avatarWrap}>
          <Avatar size={88} emoji={pessoa.avatar_emoji} ring />
        </div>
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
        {isMe ? (
          <button className={s.msgBtn} onClick={() => navigate('/perfil')}>
            <Icon name="edit" size={18} color="var(--bg)" />
            {t('profile.actions.editProfile')}
          </button>
        ) : (
          <button className={s.msgBtn} onClick={() => navigate(`/chat/${pessoa.id}`)}>
            <Icon name="chat" size={18} color="var(--bg)" />
            {t('profile.actions.sendMessage')}
          </button>
        )}
      </div>

      {contactItems.length > 0 && (
        <div className={s.section}>
          <div className={s.label}>{t('profile.sections.contacts')}</div>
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

      {showPrivacyHint && (
        <div className={s.section}>
          <div className={s.privacyHintBox}>
            <span className={s.privacyHintIcon}>🔒</span>
            <p className={s.privacyHintText}>{t('profile.privacyHint')}</p>
          </div>
        </div>
      )}

      {showActivities && pessoa.rodas.length > 0 && (
        <div className={s.section}>
          <div className={s.label}>{t('profile.sections.participatesIn')}</div>
          {pessoa.rodas.map(roda => (
            <ListRow
              key={roda.id}
              className={s.rodaCard}
              onClick={() => navigate(`/rodas/${roda.id}`)}
              leading={<span className={s.rodaEmoji}>{roda.emoji || '#'}</span>}
              body={<span className={s.rodaTitle}>{roda.title}</span>}
              trailing={<span className={s.rodaChevron}>›</span>}
            />
          ))}
        </div>
      )}

      {showActivities && pessoa.atividades.length > 0 && (
        <div className={s.section}>
          <div className={s.label}>{t('profile.sections.interestedIn')}</div>
          {pessoa.atividades.map(a => (
            <ListRow
              key={a.id}
              className={s.actCard}
              onClick={() => navigate(`/atividade/${a.id}`)}
              body={<span className={s.actTitle}>{a.title}</span>}
              trailing={<span className={s.rodaChevron}>›</span>}
            />
          ))}
        </div>
      )}

      {isMe && (
        <div className={s.section}>
          <div className={s.label}>{t('profile.sections.yourRecords')}</div>
          <p className={s.recordsHint}>{t('profile.recordsHint')}</p>
          {myRecords.length === 0 ? (
            <div className={s.recordsEmpty}>{t('profile.recordsEmpty')}</div>
          ) : (
            <div className={s.recordsList}>
              {myRecords.map((record) => {
                const contextRoute = record.context_target_type === 'node'
                  ? `/rodas/${record.context_target_id}`
                  : record.context_target_type === 'activity'
                    ? `/atividade/${record.context_target_id}`
                    : '';

                return (
                  <div key={record.id} className={s.recordItem}>
                    {record.context_label && (
                      <div className={s.recordContext}>
                        {contextRoute ? (
                          <>
                            <span>{record.context_prefix} </span>
                            <button
                              type="button"
                              className={s.recordContextLink}
                              onClick={() => navigate(contextRoute)}
                            >
                              {record.context_target_label}
                            </button>
                          </>
                        ) : (
                          record.context_label
                        )}
                      </div>
                    )}
                    <PostCard
                      post={{
                        id: record.id,
                        creatorId: pessoa.id,
                        text: record.text,
                        postType: record.post_type,
                        isPrivate: record.is_private,
                        createdAt: record.created_at,
                        updatedAt: record.updated_at,
                      }}
                      author={undefined}
                      refs={pessoa.refsByRecordId?.[record.id] || []}
                      refItems={pessoa.refItemsById || {}}
                      replyCount={record.reply_count || 0}
                      hideAuthor
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
