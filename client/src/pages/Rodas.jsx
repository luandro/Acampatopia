import { useNavigate } from 'react-router-dom';
import TopBar from '../components/layout/TopBar.jsx';
import Icon from '../components/ui/Icon.jsx';
import s from './Rodas.module.css';

/* ── Demo data (static) ── */

const mine = [
  { id: 1, slug: 'informacoes-importantes', emoji: '📌', title: 'Informações importantes', official: true },
  { id: 2, slug: 'achados-e-perdidos', emoji: '🔍', title: 'Achados e perdidos', official: true },
  { id: 3, slug: 'mulheres-programadoras', emoji: '👩‍💻', title: 'Mulheres programadoras', activity: 'Hack session' },
  { id: 4, slug: 'agroecologia', emoji: '🌱', title: 'Agroecologia', activity: 'Oficina compostagem' },
  { id: 7, slug: 'musica-no-acampamento', emoji: '🎵', title: 'Música no acampamento', activity: 'Roda de violão' },
  { id: 12, slug: 'facilitacao', emoji: '🌀', title: 'Facilitação', activity: 'Círculo de partilha' },
];

const exploreNodes = [
  { id: 5, slug: 'receitas-coletivas', emoji: '🍳', title: 'Receitas coletivas', desc: 'Receitas compartilhadas durante o acampamento' },
  { id: 6, slug: 'referencias-tech', emoji: '💻', title: 'Referências tech', desc: 'Links, repos, artigos e recursos técnicos' },
  { id: 8, slug: 'melhores-fotos', emoji: '📸', title: 'Melhores fotos', desc: 'Momentos capturados por todo mundo' },
  { id: 9, slug: 'meditacao-e-corpo', emoji: '🧘', title: 'Meditação e corpo', desc: 'Práticas contemplativas e movimento' },
  { id: 10, slug: 'gambiarra-coletiva', emoji: '🔧', title: 'Gambiarra coletiva', desc: 'Consertos, adaptações e soluções criativas' },
  { id: 11, slug: 'troca-de-livros', emoji: '📚', title: 'Troca de livros', desc: 'Biblioteca comunitária do acampamento' },
];

/* ── Component ── */

export default function Rodas() {
  const navigate = useNavigate();
  const officials = mine.filter(n => n.official);
  const personal = mine.filter(n => !n.official);

  const go = (slug) => navigate(`/rodas/${slug}`);

  return (
    <>
      <TopBar title="Rodas" />

      {/* Banner "em breve" */}
      <div className={s.banner}>
        <span className={s.bannerIcon}>🚧</span>
        <span className={s.bannerText}>Rodas ainda não estão implementadas — em breve!</span>
      </div>

      {/* Search */}
      <div className={s.search}>
        <div className={s.searchBox}>
          <Icon name="search" size={16} color="var(--ink-light)" />
          Buscar roda...
        </div>
      </div>

      {/* Scrollable content */}
      <div className={s.content}>

        {/* ── Participando ── */}
        <div className={s.sectionLabel}>Participando</div>

        {/* Oficiais */}
        <div className={s.officials}>
          {officials.map(n => (
            <div key={n.id} className={s.officialCard} onClick={() => go(n.slug)}>
              <div className={s.officialEmoji}>{n.emoji}</div>
              <span className={s.officialTitle}>{n.title}</span>
              <span className={s.officialBadge}>GERAL</span>
              <span className={s.chevron}>›</span>
            </div>
          ))}
        </div>

        {/* Pessoais */}
        {personal.map(n => (
          <div key={n.id} className={s.personalItem} onClick={() => go(n.slug)}>
            <div className={s.personalEmoji}>{n.emoji}</div>
            <div className={s.personalInfo}>
              <span className={s.personalTitle}>{n.title}</span>
              {n.activity && (
                <div>
                  <span className={s.activityPill}>{n.activity}</span>
                </div>
              )}
            </div>
            <span className={s.personalChevron}>›</span>
          </div>
        ))}

        {/* ── Explorar ── */}
        <div className={s.exploreSection}>
          <div className={s.sectionLabel}>Explorar</div>
          <div className={s.exploreGrid}>
            {exploreNodes.map(n => (
              <div key={n.id} className={s.exploreCard} onClick={() => go(n.slug)}>
                <div className={s.exploreHeader}>
                  <div className={s.exploreEmoji}>{n.emoji}</div>
                  <div className={s.exploreTitle}>{n.title}</div>
                </div>
                <div className={s.exploreDesc}>{n.desc}</div>
              </div>
            ))}

            {/* Nova roda */}
            <div className={s.newCard}>
              <Icon name="plus" size={18} color="var(--ink-muted)" />
              <span className={s.newLabel}>Nova roda</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
