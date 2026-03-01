import { useState } from 'react';
import { useParams } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Icon from '../components/ui/Icon.jsx';
import s from './RodaDetalhe.module.css';

/* ── Demo data (static, keyed by slug) ── */

const rodas = {
  agroecologia: {
    emoji: '🌱', title: 'Agroecologia',
    desc: 'Tudo sobre cultivo, solo, sementes e técnicas',
    creator: 'Dani Reis', memberCount: 45,
  },
  'mulheres-programadoras': {
    emoji: '👩‍💻', title: 'Mulheres programadoras',
    desc: 'Espaço de troca entre mulheres na tecnologia',
    creator: 'Ana Clara', memberCount: 18,
  },
  'musica-no-acampamento': {
    emoji: '🎵', title: 'Música no acampamento',
    desc: 'Jams, rodas de violão e descobertas sonoras',
    creator: 'Carlos Eduardo', memberCount: 32,
  },
  facilitacao: {
    emoji: '🌀', title: 'Facilitação',
    desc: 'Técnicas de facilitação, escuta e dinâmicas de grupo',
    creator: 'Gabi Santos', memberCount: 22,
  },
};

const forumPosts = [
  { who: 'Dani', emoji: '🌻', t: '1h', txt: 'Alguém sabe a diferença entre compostagem termofílica e vermicompostagem? Na oficina de hoje falaram rápido e não consegui anotar.', replies: 3 },
  { who: 'Ana', emoji: '🦋', t: '3h', txt: 'Trouxe sementes de PANC que peguei na última troca. Tem ora-pro-nóbis, beldroega e taioba. Quem quiser é só me procurar 🌿', replies: 7 },
  { who: 'Carlos', emoji: '🎸', t: '5h', txt: 'O pessoal da horta tava comentando sobre consórcio de plantas. Feijão com milho e abóbora — a milpa mesoamericana. Funciona muito bem!', replies: 2 },
  { who: 'Felipe', emoji: '🔧', t: 'ontem', txt: 'Preparei um compilado de técnicas de compostagem que discutimos. Vou postar nos links também.', replies: 1 },
];

const notes = [
  { title: 'Técnicas de compostagem', author: 'Dani', emoji: '🌻', t: '2h', preview: 'Resumo das três técnicas discutidas na oficina: termofílica, vermicompostagem e bokashi.' },
  { title: 'Consórcio de plantas — milpa', author: 'Carlos', emoji: '🎸', t: '5h', preview: 'Feijão + milho + abóbora: o sistema milenar mesoamericano que funciona por simbiose.' },
  { title: 'Calendário de plantio — Sul', author: 'Gabi', emoji: '🎨', t: 'ontem', preview: 'Tabela com melhores épocas pra plantio das principais hortaliças na região Sul.' },
];

const pinnedSubNotes = ['Regras do acampamento', 'Contatos de emergência', 'Horários de refeição', 'Wi-Fi e comunicação'];

const linkedActs = [
  { title: 'Oficina de compostagem', time: 'Sáb 14h', space: 'Galpão', interested: 28 },
  { title: 'Trilha na cachoeira', time: 'Dom 9h', space: 'Entrada', interested: 35 },
];

const registroPosts = [
  { who: 'Ana', emoji: '🦋', t: '2h', txt: 'A oficina de compostagem tá demais 🌱', type: 'photo', replies: 5, activity: 'Oficina de compostagem' },
  { who: 'Gabi', emoji: '🎨', t: '3h', txt: 'E se montássemos sensores de umidade na horta com Arduino? Daria pra integrar com o sistema de irrigação', type: 'idea', replies: 8, activity: 'Hack session: sensores' },
  { who: 'Dani', emoji: '🌻', t: 'ontem', txt: 'Receita do fermentado de gengibre que compartilhei na oficina: 1L de água, 2 colheres de açúcar mascavo, gengibre ralado...', type: 'note', replies: 4, activity: 'Oficina fermentação' },
];

const links = [
  { title: 'Agrofloresta Ernst Götsch', url: 'ernstgotsch.com', desc: 'Site oficial com artigos e vídeos sobre sistemas sintrópicos' },
  { title: 'Sintropia — documentário', url: 'youtube.com/sintropia-film', desc: 'Documentário completo sobre agricultura sintrópica' },
  { title: 'Embrapa — Compostagem', url: 'embrapa.br/compostagem', desc: 'Manual técnico de compostagem da Embrapa' },
  { title: 'Repo: sensores de solo', url: 'github.com/horta-sensores', desc: 'Código Arduino para monitorar umidade e pH' },
];

const linkedNodes = ['Receitas coletivas'];
const members = ['Dani', 'Ana', 'Carlos', 'Maria', 'João', 'Gabi'];
const memberEmojis = ['🌻', '🦋', '🎸', '🌸', '🌊', '🎨'];

/* ── Tabs ── */

const allTabs = [
  { id: 'forum', label: 'Conversas' },
  { id: 'notas', label: 'Notas' },
  { id: 'atividades', label: 'Atividades' },
  { id: 'registro', label: 'Registros' },
  { id: 'links', label: 'Links' },
  { id: 'info', label: 'Info' },
];

const typeStyles = {
  note: { cssClass: s => s.registroCardNote, iconName: 'edit', iconColor: 'var(--ink-muted)' },
  photo: { cssClass: s => s.registroCardPhoto, iconName: 'image', iconColor: 'var(--clay)' },
  idea: { cssClass: s => s.registroCardIdea, iconName: 'bulb', iconColor: 'var(--gold)' },
};

/* ── Component ── */

export default function RodaDetalhe() {
  const { rodaId } = useParams();
  const [tab, setTab] = useState('forum');
  const [following, setFollowing] = useState(true);

  const roda = rodas[rodaId] || rodas.agroecologia;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <BackButton to="/rodas" label="Rodas" />

      {/* Banner "em breve" */}
      <div className={s.banner}>
        <span className={s.bannerIcon}>🚧</span>
        <span className={s.bannerText}>Conteúdo ilustrativo — rodas ainda não estão implementadas</span>
      </div>

      <div className={s.scroll}>
        {/* ── Header ── */}
        <div className={s.header}>
          <div className={s.headerEmoji}>{roda.emoji}</div>
          <div className={s.headerBody}>
            <div className={s.headerTop}>
              <h1 className={s.headerTitle}>{roda.title}</h1>
              <button
                className={`${s.followBtn} ${following ? s.followBtnOn : s.followBtnOff}`}
                onClick={() => setFollowing(!following)}
              >
                <Icon name="star" size={14} color={following ? 'var(--gold)' : 'var(--ink-light)'} />
                <span className={`${s.followLabel} ${following ? s.followLabelOn : s.followLabelOff}`}>
                  {following ? 'Seguindo' : 'Seguir'}
                </span>
              </button>
            </div>
            <p className={s.headerDesc}>{roda.desc}</p>
            <div className={s.headerMeta}>
              <span>por <strong className={s.headerMetaAuthor}>{roda.creator}</strong></span>
              <span className={s.metaDot} />
              <span>{roda.memberCount} pessoas</span>
            </div>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className={s.tabs}>
          {allTabs.map(t => (
            <button
              key={t.id}
              className={`${s.tab} ${tab === t.id ? s.tabActive : ''}`}
              onClick={() => setTab(t.id)}
            >
              <span className={s.tabLabel}>{t.label}</span>
            </button>
          ))}
        </div>

        {/* ── Tab: Conversas ── */}
        {tab === 'forum' && (
          <>
            {forumPosts.map((p, i) => (
              <div key={i} className={s.forumCard}>
                <div className={s.forumAuthor}>
                  <Avatar emoji={p.emoji} size={24} />
                  <span className={s.forumName}>{p.who}</span>
                  <span className={s.forumTime}>· {p.t}</span>
                </div>
                <p className={s.forumText}>{p.txt}</p>
                <div className={s.forumFooter}>
                  <Icon name="chat" size={14} color="var(--ink-light)" />
                  <span className={`${s.forumReplies} ${p.replies > 0 ? s.forumRepliesActive : ''}`}>
                    {p.replies > 0 ? `${p.replies} respostas` : 'Responder'}
                  </span>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ── Tab: Notas ── */}
        {tab === 'notas' && (
          <>
            {/* Pinned note */}
            <div className={s.pinnedNote}>
              <div className={s.pinnedNoteHeader}>
                <div className={s.pinnedNoteTitle}>
                  <span style={{ fontSize: 12 }}>📌</span>
                  <span className={s.pinnedNoteTitleText}>Informações importantes</span>
                </div>
                <p className={s.pinnedNoteDesc}>Tudo que você precisa saber sobre o acampamento</p>
              </div>
              <div className={s.subNotesList}>
                {pinnedSubNotes.map((sub, i) => (
                  <div key={i} className={s.subNote}>
                    <Icon name="edit" size={14} color="var(--ink-light)" />
                    <span className={s.subNoteTitle}>{sub}</span>
                    <span className={s.subNoteChevron}>›</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Regular notes */}
            {notes.map((n, i) => (
              <div key={i} className={s.noteCard}>
                <span className={s.noteTitle}>{n.title}</span>
                <p className={s.notePreview}>{n.preview}</p>
                <div className={s.noteAuthor}>
                  <Avatar emoji={n.emoji} size={18} />
                  <span className={s.noteAuthorText}>{n.author} · {n.t}</span>
                </div>
              </div>
            ))}

            <div className={s.addCard}>
              <Icon name="plus" size={16} color="var(--ink-muted)" />
              <span className={s.addLabel}>Nova nota</span>
            </div>
          </>
        )}

        {/* ── Tab: Atividades ── */}
        {tab === 'atividades' && (
          <>
            {linkedActs.map((a, i) => (
              <div key={i} className={s.actCard}>
                <div className={s.actIcon}>
                  <Icon name="calendar" size={20} color="var(--leaf)" />
                </div>
                <div className={s.actBody}>
                  <div className={s.actTitle}>{a.title}</div>
                  <div className={s.actMeta}>
                    <span className={s.actMetaText}>{a.time}</span>
                    <span className={s.metaDot} />
                    <span className={s.actMetaText}>{a.space}</span>
                  </div>
                  <div className={s.actInterested}>
                    <div className={s.actAvatarStack}>
                      {[0, 1, 2].map(j => (
                        <div key={j} className={s.actAvatarDot} style={{ marginLeft: j > 0 ? -4 : 0 }}>🌱</div>
                      ))}
                    </div>
                    <span className={s.actInterestedText}>{a.interested} interessados</span>
                  </div>
                </div>
                <span className={s.actChevron}>›</span>
              </div>
            ))}

            <div className={s.addCard}>
              <Icon name="plus" size={16} color="var(--ink-muted)" />
              <span className={s.addLabel}>Conectar atividade</span>
            </div>
          </>
        )}

        {/* ── Tab: Registros ── */}
        {tab === 'registro' && (
          <>
            <div className={s.registroHint}>
              <span style={{ fontSize: 13 }}>✨</span>
              <span className={s.registroHintText}>Posts do mural coletivo relacionados a esta roda</span>
            </div>

            {registroPosts.map((p, i) => {
              const ts = typeStyles[p.type] || typeStyles.note;
              return (
                <div key={i} className={`${s.registroCard} ${ts.cssClass(s)}`}>
                  <div className={s.registroAuthor}>
                    <Avatar emoji={p.emoji} size={24} />
                    <span className={s.forumName}>{p.who}</span>
                    <span className={s.forumTime}>· {p.t}</span>
                    <span className={s.registroTypeIcon}>
                      <Icon name={ts.iconName} size={14} color={ts.iconColor} />
                    </span>
                  </div>
                  {p.activity && (
                    <div className={s.registroActivity}>
                      <Icon name="tag" size={10} color="var(--leaf)" />
                      <span className={s.registroActivityText}>{p.activity}</span>
                    </div>
                  )}
                  <p className={s.registroText}>{p.txt}</p>
                  <div className={s.registroFooter}>
                    <Icon name="chat" size={14} color="var(--ink-light)" />
                    <span className={`${s.forumReplies} ${p.replies > 0 ? s.forumRepliesActive : ''}`}>
                      {p.replies} respostas
                    </span>
                    <span className={s.registroFrom}>do mural</span>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* ── Tab: Links ── */}
        {tab === 'links' && (
          <>
            {links.map((l, i) => (
              <div key={i} className={s.linkCard}>
                <div className={s.linkIcon}>
                  <Icon name="link" size={16} color="var(--leaf)" />
                </div>
                <div className={s.linkBody}>
                  <div className={s.linkTitle}>{l.title}</div>
                  <div className={s.linkDesc}>{l.desc}</div>
                  <div className={s.linkUrl}>{l.url}</div>
                </div>
              </div>
            ))}

            <div className={s.addCard}>
              <Icon name="plus" size={16} color="var(--ink-muted)" />
              <span className={s.addLabel}>Adicionar link</span>
            </div>
          </>
        )}

        {/* ── Tab: Info ── */}
        {tab === 'info' && (
          <>
            {/* Related nodes */}
            <div className={s.infoCard}>
              <div className={s.infoLabel}>Rodas relacionadas</div>
              <div className={s.infoNodeChips}>
                {linkedNodes.map((n, i) => (
                  <div key={i} className={s.infoNodeChip}>
                    <span style={{ fontSize: 13 }}>🍳</span>
                    <span className={s.infoNodeChipText}>{n}</span>
                  </div>
                ))}
                <button className={s.infoConnectBtn}>
                  <Icon name="plus" size={14} color="var(--ink-light)" />
                  <span className={s.infoConnectText}>Conectar</span>
                </button>
              </div>
            </div>

            {/* Members */}
            <div className={s.infoCard}>
              <div className={s.infoLabel}>Pessoas · {roda.memberCount}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {members.map((m, i) => (
                  <div key={i} className={s.memberRow}>
                    <Avatar emoji={memberEmojis[i]} size={30} />
                    <span className={s.memberName}>{m}</span>
                    {i === 0 && <span className={s.memberBadge}>criador</span>}
                  </div>
                ))}
                <div className={s.memberMore}>+{roda.memberCount - members.length} pessoas participam</div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Input bar — only on forum tab */}
      {tab === 'forum' && (
        <div className={s.inputBar}>
          <div className={s.inputField}>Escrever na roda...</div>
          <button className={s.inputSend}>
            <Icon name="send" size={18} color="var(--bg)" />
          </button>
        </div>
      )}
    </div>
  );
}
