import { useState, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import css from './DesignShowcase.module.css';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Tag from '../components/ui/Tag.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Icon from '../components/ui/Icon.jsx';
import Dropdown from '../components/ui/Dropdown.jsx';
import ReferenceChip from '../components/registros/ReferenceChip.jsx';
import { POST_TYPES } from 'shared/types.js';

/* ── Helpers ── */

function Section({ title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={css.section}>
      <div className={css.sectionHeader} onClick={() => setOpen(!open)}>
        <span className={css.sectionTitle}>{title}</span>
        <span className={`${css.sectionChevron} ${open ? css.sectionChevronOpen : ''}`}>
          {'\u25BC'}
        </span>
      </div>
      {open && <div className={css.sectionBody}>{children}</div>}
    </div>
  );
}

function Toggle({ value, onChange, label }) {
  return (
    <div className={css.monoToggle}>
      <button
        className={`${css.toggleBtn} ${value ? css.toggleBtnOn : ''}`}
        onClick={() => onChange(!value)}
      >
        <span className={`${css.toggleDot} ${value ? css.toggleDotOn : ''}`} />
      </button>
      <span className={css.toggleLabel}>{label || (value ? 'On' : 'Off')}</span>
    </div>
  );
}

const MOTION_BAR_MAX = 700; // max across all modes (more wobble = 700ms)

function MotionTokenPanel({ mode }) {
  const [values, setValues] = useState({});
  useEffect(() => {
    // read after browser applies the new data-motion attribute
    const id = requestAnimationFrame(() => {
      const next = {};
      for (const t of MOTION_TOKENS) next[t.name] = readMotionMs(t.var);
      setValues(next);
    });
    return () => cancelAnimationFrame(id);
  }, [mode]);
  return (
    <div className={css.motionTokenList}>
      {MOTION_TOKENS.map(t => {
        const ms = values[t.name] || 0;
        return (
          <div key={t.name} className={css.motionTokenRow}>
            <span className={css.motionTokenName}>{t.name}</span>
            <div className={css.motionTokenBarWrap}>
              <div className={css.motionTokenBar} style={{ width: `${(ms / MOTION_BAR_MAX) * 100}%` }} />
            </div>
            <span className={css.motionTokenValue}>{ms}ms</span>
            <span className={css.motionTokenDesc}>{t.desc}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ── Data ── */

const COLOR_GROUPS = [
  {
    title: 'Terra & neutros',
    desc: 'A base terrosa. Soil (marrons) para presenca e peso visual, sand (beiges) para superficies, bordas e estados inativos, bg para o fundo da pagina.',
    colors: [
      { name: 'bg', var: '--bg' }, { name: 'white', var: '--white' },
      { name: 'sand', var: '--sand' }, { name: 'sand-mid', var: '--sand-mid' },
      { name: 'soil', var: '--soil' }, { name: 'soil-mid', var: '--soil-mid' },
    ],
  },
  {
    title: 'Tinta — hierarquia de texto',
    desc: 'Quatro niveis de presenca: ink (leitura primaria), ink-soft (secundario), ink-muted (subtitulos, apoio), ink-light (timestamps, placeholders, desabilitado).',
    colors: [
      { name: 'ink', var: '--ink' }, { name: 'ink-soft', var: '--ink-soft' },
      { name: 'ink-muted', var: '--ink-muted' }, { name: 'ink-light', var: '--ink-light' },
    ],
  },
  {
    title: 'Natureza — verde (leaf)',
    desc: 'Estados positivos e ativos: interesse marcado, sync online, badges de sucesso, toggle ativo.',
    colors: [
      { name: 'leaf', var: '--leaf' }, { name: 'leaf-soft', var: '--leaf-soft' },
      { name: 'leaf-bg', var: '--leaf-bg' },
    ],
  },
  {
    title: 'Calor — argila (clay)',
    desc: 'Laranja terroso para acolhimento. Dia ativo nos DayPills, tipo "momento", badge do NowBanner.',
    colors: [
      { name: 'clay', var: '--clay' }, { name: 'clay-light', var: '--clay-light' },
    ],
  },
  {
    title: 'Semanticas',
    desc: 'Papel funcional fixo: gold (ideias), red (urgencia, "acontecendo agora"), blue (duvidas), purple (espacos e rodas).',
    colors: [
      { name: 'gold', var: '--gold' }, { name: 'gold-bg', var: '--gold-bg' },
      { name: 'red', var: '--red' }, { name: 'red-bg', var: '--red-bg' },
      { name: 'blue', var: '--blue' }, { name: 'blue-bg', var: '--blue-bg' },
      { name: 'purple', var: '--purple' },
    ],
  },
  {
    title: 'Referencias & topicos',
    desc: 'Chips de referencia (links a atividades, pessoas, espacos) em verde suave. Topicos em sand/soil-mid.',
    colors: [
      { name: 'ref-bg', var: '--ref-bg' }, { name: 'ref-fg', var: '--ref-fg' },
    ],
  },
];

const FONT_FAMILIES = [
  { var: '--font-body', label: 'Sans (system)', desc: 'Corpo de texto, interface, botoes — a fonte padrao de toda a UI.' },
  { var: '--font-serif', label: 'Serif (Georgia)', desc: 'Titulos de pagina e secao — personalidade e peso editorial.' },
  { var: '--font-mono', label: 'Mono (SF Mono)', desc: 'Labels, badges, timestamps, filtros, overlines — contraste funcional, voz tecnica.' },
];

const FONT_SIZES = [
  { name: '2xs', value: '10px' }, { name: 'xs', value: '11px' },
  { name: 'sm', value: '12px' }, { name: 'base', value: '14px' },
  { name: 'md', value: '15px' }, { name: 'lg', value: '17px' },
  { name: 'xl', value: '20px' }, { name: '2xl', value: '24px' },
  { name: '3xl', value: '30px' },
];

const SPACING = [
  { name: '2xs', var: '--space-2xs', value: '2px' }, { name: 'xs', var: '--space-xs', value: '4px' },
  { name: 'sm', var: '--space-sm', value: '8px' }, { name: 'md', var: '--space-md', value: '12px' },
  { name: 'base', var: '--space-base', value: '16px' }, { name: 'lg', var: '--space-lg', value: '20px' },
  { name: 'xl', var: '--space-xl', value: '24px' }, { name: '2xl', var: '--space-2xl', value: '32px' },
  { name: '3xl', var: '--space-3xl', value: '40px' },
];

const RADII = [
  { name: 'xs', var: '--radius-xs', value: '6px', desc: 'badges, chips internos' },
  { name: 'sm', var: '--radius-sm', value: '8px', desc: 'tag pills, inputs' },
  { name: 'pill', var: '--radius-pill', value: '10px', desc: 'filter rails, segmented controls' },
  { name: 'md', var: '--radius-md', value: '12px', desc: 'cards, dropdowns, post cards' },
  { name: 'lg', var: '--radius-lg', value: '16px', desc: 'section panels, botoes grandes' },
  { name: 'full', var: '--radius-full', value: '9999px', desc: 'avatars, dots, pills circulares' },
];

const SHADOWS = [
  { name: 'sm', var: '--shadow-sm', desc: 'Slider plates, pills ativas' },
  { name: 'md', var: '--shadow-md', desc: 'Dropdowns, modais pequenos' },
  { name: 'lg', var: '--shadow-lg', desc: 'Overlays, paineis flutuantes' },
  { name: 'inset', var: '--shadow-inset', desc: 'Press feedback, inputs focados' },
];

const LINE_HEIGHTS = [
  { name: 'tight', var: '--leading-tight', value: '1.15', desc: 'badges, labels mono' },
  { name: 'heading', var: '--leading-heading', value: '1.25', desc: 'titulos, nomes' },
  { name: 'snug', var: '--leading-snug', value: '1.35', desc: 'subtitulos, bios' },
  { name: 'normal', var: '--leading-normal', value: '1.5', desc: 'corpo de texto' },
  { name: 'relaxed', var: '--leading-relaxed', value: '1.6', desc: 'corpo longo, posts' },
];

const ALL_POST_TYPES = [
  ...POST_TYPES,
  { key: 'announce', label: 'Anuncio', icon: 'megaphone', color: 'var(--red)', bg: 'var(--red-bg)' },
];

const ICON_NAMES = [
  'calendar', 'board', 'people', 'map', 'back', 'check', 'plus', 'send',
  'camera', 'link', 'book', 'search', 'pin', 'sync', 'eye', 'chat',
  'star', 'clock', 'filter', 'x', 'edit', 'bulb', 'image', 'tag',
  'megaphone', 'hash', 'hashtag', 'question', 'cloud-ok', 'cloud-off', 'chevron',
];

const NAV_TABS = [
  { icon: 'board', label: 'Rodas' },
  { icon: 'book', label: 'Caderno' },
  { icon: 'calendar', label: 'Agenda' },
  { icon: 'people', label: 'Gente' },
  { icon: 'map', label: 'Mapa' },
];

const MOTION_TOKENS = [
  { name: 'press-in', var: '--motion-duration-press-in', desc: 'Compressao ao tocar' },
  { name: 'press-out', var: '--motion-duration-press-out', desc: 'Retorno do toque' },
  { name: 'fast', var: '--motion-duration-fast', desc: 'Dropdown, fade' },
  { name: 'base', var: '--motion-duration-base', desc: 'Transicoes padrao' },
  { name: 'slow', var: '--motion-duration-slow', desc: 'Transicoes longas' },
  { name: 'lens-slide', var: '--motion-duration-lens-slide', desc: 'Slide do highlight' },
  { name: 'wobble', var: '--motion-duration-wobble', desc: 'Settle pos-slide' },
  { name: 'pulse', var: '--motion-duration-pulse', desc: 'Star pulse' },
];

function readMotionMs(varName) {
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return parseFloat(val) || 0;
}

const SLIDE_PILLS = ['Tudo', 'Notas', 'Ideias'];
const SAMPLE_TEXT = 'Um acampamento educativo onde criancas e adultos aprendem juntos.';

const MONO_CONTEXTS = [
  { key: 'filter', label: 'Frase de filtro', sample: 'Tudo / notas / sobre "horta"' },
  { key: 'timestamp', label: 'Timestamps / datas', sample: 'Hoje, 14:30 — ha 2h' },
  { key: 'badge', label: 'Badges de tipo', sample: 'NOTA  MOMENTO  IDEIA' },
  { key: 'bio', label: 'Bio de pessoa', sample: 'Educadora, apaixonada por permacultura e jogos cooperativos' },
  { key: 'actTitle', label: 'Titulo de atividade', sample: 'Roda de Historias — Ciranda da Floresta' },
  { key: 'overline', label: 'Overline / section label', sample: 'PROXIMAS ATIVIDADES' },
];

const DD_ITEMS = [
  { id: '1', name: 'Sala Verde' }, { id: '2', name: 'Oficina' },
  { id: '3', name: 'Campo' }, { id: '4', name: 'Lago' },
];

/* ── Agenda Variations ── */

const AGENDA_ACTS = [
  { id: 1, time: '07:30', title: 'Cafe Coletivo', space: 'Cozinha', status: 'past', interest: 0, isMine: false },
  { id: 2, time: '09:00', title: 'Circulo de Abertura', space: 'Varanda', status: 'past', interest: 8, isMine: true },
  { id: 3, time: '10:30', title: 'Oficina de Barro', space: 'Atelie', status: 'now', interest: 12, isMine: true },
  { id: 4, time: '10:30', title: 'Roda de Leitura', space: 'Biblioteca', status: 'now', interest: 5, isMine: false },
  { id: 10, time: '10:30', title: 'Meditacao Guiada', space: 'Jardim', status: 'now', interest: 9, isMine: false },
  { id: 11, time: '10:30', title: 'Marcenaria', space: 'Galpao', status: 'now', interest: 6, isMine: true },
  { id: 12, time: '10:30', title: 'Conversa Aberta', space: 'Varanda', status: 'now', interest: 3, isMine: false },
  { id: 5, time: '12:00', title: 'Almoco', space: 'Refeitorio', status: 'upcoming', interest: 0, isMine: false },
  { id: 6, time: '14:00', title: 'Roda de Escuta', space: 'Sala Ipe', status: 'upcoming', interest: 7, isMine: true },
  { id: 7, time: '15:30', title: 'Yoga no Jardim', space: 'Jardim', status: 'upcoming', interest: 15, isMine: false },
  { id: 8, time: '17:00', title: 'Oficina de Argila', space: 'Atelie', status: 'upcoming', interest: 4, isMine: true },
  { id: 9, time: '19:00', title: 'Fogueira & Violao', space: 'Terreiro', status: 'upcoming', interest: 22, isMine: true },
];

const AGENDA_DAYS_MOCK = [
  { num: '03', short: 'seg', key: 'seg' },
  { num: '04', short: 'ter', key: 'ter' },
  { num: '05', short: 'qua', key: 'qua' },
  { num: '06', short: 'qui', key: 'qui', isToday: true },
  { num: '07', short: 'sex', key: 'sex' },
  { num: '08', short: 'sab', key: 'sab' },
  { num: '09', short: 'dom', key: 'dom' },
];

/* Phone frame */
const AgPhoneFrame = ({ children, label }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, color: 'var(--ink-muted)', letterSpacing: 1.5, textTransform: 'uppercase' }}>{label}</span>
    <div style={{
      width: 340, height: 700, borderRadius: 36, background: '#1a1714',
      padding: 6, boxShadow: '0 16px 48px rgba(0,0,0,0.2)',
    }}>
      <div style={{
        width: '100%', height: '100%', borderRadius: 30, background: 'var(--bg)',
        overflow: 'hidden', display: 'flex', flexDirection: 'column',
      }}>
        <div style={{ height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <div style={{ width: 110, height: 26, background: '#1a1714', borderRadius: 13 }} />
        </div>
        {children}
        <div style={{
          height: 48, borderTop: '1px solid var(--sand)', display: 'flex',
          alignItems: 'center', justifyContent: 'space-around', flexShrink: 0, background: 'var(--bg)',
        }}>
          {['Agenda', 'Caderno', 'Gente', 'Rodas'].map((t, i) => (
            <span key={t} style={{
              fontFamily: 'var(--font-mono)', fontSize: 9, fontWeight: i === 0 ? 700 : 500,
              color: i === 0 ? 'var(--soil)' : 'var(--ink-light)', letterSpacing: 0.5, textTransform: 'uppercase',
            }}>{t}</span>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const AgTopBar = () => (
  <div style={{ padding: '1px 20px 10px', flexShrink: 0 }}>
    <div style={{ fontFamily: 'var(--font-body)', fontSize: 22, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.15 }}>Agenda</div>
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>Quinta-feira, 6 de marco</div>
  </div>
);

/* Mockup da BarraWobble colapsada real: sand rail com dias + strip de filtro+busca */
const AgBarraCollapsed = ({ selected, onSelect }) => (
  <div style={{ margin: '0 16px', flexShrink: 0 }}>
    {/* Weekday labels */}
    <div style={{ display: 'flex', padding: '6px 6px 3px' }}>
      {AGENDA_DAYS_MOCK.map(d => (
        <span key={d.key} style={{
          flex: 1, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 0.5,
          textTransform: 'uppercase',
          color: d.key === selected || d.isToday ? 'var(--soil)' : 'var(--ink-soft)',
          fontWeight: d.key === selected || d.isToday ? 700 : 500,
        }}>{d.short}</span>
      ))}
    </div>
    {/* Sand rail */}
    <div style={{ background: 'var(--sand)', borderRadius: 10, padding: '3px 0 0', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)' }}>
      {/* Day numbers row */}
      <div style={{ display: 'flex', position: 'relative', padding: '4px 3px', borderRadius: '10px 10px 0 0', borderBottom: '1px solid rgba(0,0,0,0.04)' }}>
        {AGENDA_DAYS_MOCK.map(d => {
          const isActive = d.key === selected;
          return (
            <button key={d.key} onClick={() => onSelect(d.key)} style={{
              flex: 1, padding: '7px 0', border: 'none', background: 'transparent',
              borderRadius: 8, cursor: 'pointer', position: 'relative', zIndex: 1,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {isActive && <span style={{
                position: 'absolute', inset: 2, borderRadius: 8,
                background: 'var(--clay-light)', border: '1.5px solid rgba(198,125,74,0.25)',
              }} />}
              <span style={{
                fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1, position: 'relative',
                fontWeight: isActive || d.isToday ? 700 : 500,
                color: isActive ? 'var(--clay)' : d.isToday ? 'var(--soil)' : 'var(--ink-muted)',
              }}>{d.num}</span>
              {d.isToday && <span style={{
                width: 12, height: 2, borderRadius: 1, position: 'absolute', bottom: 3,
                background: isActive ? 'var(--clay)' : 'var(--leaf-soft)',
              }} />}
            </button>
          );
        })}
      </div>
      {/* Filter strip — collapsed */}
      <div style={{ display: 'flex', alignItems: 'center', height: 28 }}>
        <span style={{ flex: 1 }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: 'var(--ink-muted)', letterSpacing: 0.5, padding: '0 4px' }}>filtrar</span>
        <Icon name="filter" size={12} color="var(--ink-muted)" />
        <span style={{ width: 1, height: 12, background: 'rgba(0,0,0,0.1)', margin: '0 6px' }} />
        <span style={{ padding: '0 14px 0 6px', display: 'flex', alignItems: 'center' }}>
          <Icon name="search" size={14} color="var(--ink-muted)" />
        </span>
      </div>
    </div>
  </div>
);

/* Helper: agrupa atividades por horario */
function groupByTime(acts) {
  const groups = [];
  let i = 0;
  while (i < acts.length) {
    const cur = acts[i];
    const group = [cur];
    while (i + 1 < acts.length && acts[i + 1].time === cur.time) {
      i++;
      group.push(acts[i]);
    }
    groups.push({ time: cur.time, acts: group });
    i++;
  }
  return groups;
}

const SPACE_PALETTE = {
  Cozinha: { bg: 'rgba(198,125,74,0.12)', fg: 'var(--clay)', dot: '#C67D4A' },
  Varanda: { bg: 'rgba(74,124,89,0.12)', fg: 'var(--leaf)', dot: '#4A7C59' },
  Atelie: { bg: 'rgba(200,155,42,0.1)', fg: 'var(--gold)', dot: '#C89B2A' },
  Biblioteca: { bg: 'rgba(91,127,166,0.12)', fg: 'var(--blue)', dot: '#5B7FA6' },
  Refeitorio: { bg: 'rgba(198,125,74,0.08)', fg: 'var(--clay)', dot: '#C67D4A' },
  'Sala Ipe': { bg: 'rgba(139,110,153,0.12)', fg: 'var(--purple)', dot: '#8B6E99' },
  Jardim: { bg: 'rgba(74,124,89,0.1)', fg: 'var(--leaf)', dot: '#6B9E78' },
  Terreiro: { bg: 'rgba(61,46,31,0.08)', fg: 'var(--soil-mid)', dot: '#5C4A37' },
  Galpao: { bg: 'rgba(61,46,31,0.06)', fg: 'var(--soil-mid)', dot: '#5C4A37' },
};

/*
  Base design: variant B — Cor do Espaco
  Todas as 5 variacoes usam cor do espaco intensificada para "agora".
  Cada uma explora um detalhe vermelho diferente como sinal de "ao vivo".
*/

/* Intensified space bgs for "agora" cards */
const SPACE_NOW_BG = {
  Cozinha: 'rgba(198,125,74,0.24)', Varanda: 'rgba(74,124,89,0.24)',
  Atelie: 'rgba(200,155,42,0.22)', Biblioteca: 'rgba(91,127,166,0.24)',
  Refeitorio: 'rgba(198,125,74,0.18)', 'Sala Ipe': 'rgba(139,110,153,0.24)',
  Jardim: 'rgba(74,124,89,0.22)', Terreiro: 'rgba(61,46,31,0.16)',
  Galpao: 'rgba(61,46,31,0.14)',
};

/* ── Now banner — soil + red dot ── */
const AgNowBannerStyled = () => (
  <div style={{
    margin: '0 16px 7px', background: 'rgba(61,46,31,0.05)', borderRadius: 10,
    border: '1px solid rgba(61,46,31,0.08)', padding: '7px 12px',
    display: 'flex', alignItems: 'center', gap: 7,
  }}>
    <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--red)', boxShadow: '0 0 6px rgba(191,78,58,0.4)', flexShrink: 0 }} />
    <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700, color: 'var(--soil)', flexShrink: 0 }}>Agora:</span>
    <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: 'var(--ink)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Oficina de Barro</span>
    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--soil)', fontWeight: 600, background: 'rgba(61,46,31,0.06)', padding: '2px 6px', borderRadius: 5 }}>+4</span>
    <Icon name="chevron" size={12} color="var(--soil)" />
  </div>
);

/* ── Single card — full width ── */
const NowSingle = ({ act, variant }) => {
  const isNow = act.status === 'now';
  const isPast = act.status === 'past';
  const p = SPACE_PALETTE[act.space] || { bg: 'var(--sand)', fg: 'var(--ink-muted)', dot: '#D8D0C4' };
  const bg = isNow ? (SPACE_NOW_BG[act.space] || p.bg) : p.bg;
  return (
    <div style={{
      padding: '14px 16px', borderRadius: 14, background: bg,
      opacity: isPast ? 0.35 : 1, position: 'relative',
      ...(variant === 'C' && isNow ? { borderTop: '2px solid rgba(191,78,58,0.45)' } : {}),
      ...(variant === 'B' && isNow ? { boxShadow: '0 0 0 1.5px rgba(191,78,58,0.18), 0 0 8px rgba(191,78,58,0.08)' } : {}),
    }}>
      {variant === 'E' && isNow && <span style={{ position: 'absolute', top: 8, right: 8, width: 5, height: 5, borderRadius: '50%', background: 'var(--red)', boxShadow: '0 0 5px rgba(191,78,58,0.45)' }} />}
      <div style={{ fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600, color: 'var(--ink)', lineHeight: 1.35, marginBottom: 4 }}>{act.title}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: p.fg, textTransform: 'uppercase', letterSpacing: 0.5 }}>{act.space}</span>
        {act.interest > 0 && <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-light)' }}>{act.interest}</span>}
        {act.isMine && !isPast && <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--leaf)', marginLeft: 'auto' }} />}
      </div>
    </div>
  );
};

/* ── Multi-activity compact card ── */
const NowPill = ({ act, isNow, variant }) => {
  const isPast = act.status === 'past';
  const p = SPACE_PALETTE[act.space] || { bg: 'var(--sand)', fg: 'var(--ink-muted)', dot: '#D8D0C4' };
  const bg = isNow ? (SPACE_NOW_BG[act.space] || p.bg) : p.bg;
  return (
    <div style={{
      padding: '8px 10px', borderRadius: 10, background: bg,
      flex: '1 1 calc(50% - 3px)', minWidth: 'calc(50% - 3px)',
      opacity: isPast ? 0.35 : 1, position: 'relative',
      ...(variant === 'C' && isNow ? { borderTop: '2px solid rgba(191,78,58,0.45)' } : {}),
      ...(variant === 'B' && isNow ? { boxShadow: '0 0 0 1.5px rgba(191,78,58,0.18), 0 0 8px rgba(191,78,58,0.08)' } : {}),
    }}>
      {variant === 'E' && isNow && <span style={{ position: 'absolute', top: 5, right: 5, width: 4, height: 4, borderRadius: '50%', background: 'var(--red)', boxShadow: '0 0 4px rgba(191,78,58,0.45)' }} />}
      <div style={{
        fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: 'var(--ink)',
        lineHeight: 1.25, marginBottom: 3,
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }}>{act.title}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: p.fg, letterSpacing: 0.3 }}>{act.space}</span>
        {act.isMine && !isPast && <span style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--leaf)', marginLeft: 'auto', flexShrink: 0 }} />}
      </div>
    </div>
  );
};

/* ── Time header ── */
const NowTimeHeader = ({ time, count, isNow, variant }) => {
  const showRedDot = variant === 'A' && isNow;
  const redPill = variant === 'D' && isNow;
  const redLine = variant === 'C' && isNow;
  const showAgoraText = !redPill && isNow;
  return (
    <>
      {redLine && <div style={{ height: 1, background: 'rgba(191,78,58,0.3)', marginBottom: 6, borderRadius: 1 }} />}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: 'var(--soil)', letterSpacing: -0.5 }}>{time}</span>
        {showRedDot && <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--red)', boxShadow: '0 0 6px rgba(191,78,58,0.45)', alignSelf: 'center', flexShrink: 0 }} />}
        {redPill && <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 8, fontWeight: 700, letterSpacing: 1.5,
          textTransform: 'uppercase', color: 'var(--red)', padding: '2px 6px',
          background: 'rgba(191,78,58,0.08)', borderRadius: 4,
        }}>agora</span>}
        {showAgoraText && <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 8, fontWeight: 700, letterSpacing: 1.5,
          textTransform: 'uppercase', color: 'var(--soil)',
        }}>agora</span>}
        {count > 1 && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)' }}>{count} opcoes</span>}
      </div>
    </>
  );
};

/* ── Group orchestrator ── */
const NowGroup = ({ group, variant, isLast }) => {
  const isNow = group.acts[0].status === 'now';
  const isPast = group.acts[0].status === 'past';
  const n = group.acts.length;
  return (
    <div style={{ opacity: isPast ? 0.35 : 1, marginBottom: isLast ? 0 : 8 }}>
      <NowTimeHeader time={group.time} count={n} isNow={isNow} variant={variant} />
      {n === 1 ? (
        <NowSingle act={group.acts[0]} variant={variant} />
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {group.acts.map(a => <NowPill key={a.id} act={a} isNow={isNow} variant={variant} />)}
        </div>
      )}
    </div>
  );
};

function AgendaVariations() {
  const [day1, setDay1] = useState('qui');
  const [day2, setDay2] = useState('qui');
  const [day3, setDay3] = useState('qui');
  const [day4, setDay4] = useState('qui');
  const [day5, setDay5] = useState('qui');
  const groups = groupByTime(AGENDA_ACTS);
  const variants = [
    { v: 'A', label: 'A — Ponto Vivo', day: day1, setDay: setDay1 },
    { v: 'B', label: 'B — Brilho Sutil', day: day2, setDay: setDay2 },
    { v: 'C', label: 'C — Fio Vermelho', day: day3, setDay: setDay3 },
    { v: 'D', label: 'D — Selo', day: day4, setDay: setDay4 },
    { v: 'E', label: 'E — Pingo', day: day5, setDay: setDay5 },
  ];
  return (
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
      {variants.map(vr => (
        <AgPhoneFrame key={vr.v} label={vr.label}>
          <AgTopBar />
          <AgNowBannerStyled />
          <AgBarraCollapsed selected={vr.day} onSelect={vr.setDay} />
          <div style={{ flex: 1, overflow: 'auto', padding: '8px 16px 14px' }}>
            {groups.map((g, i) => <NowGroup key={g.time} group={g} variant={vr.v} isLast={i === groups.length - 1} />)}
          </div>
        </AgPhoneFrame>
      ))}
    </div>
  );
}

const AGENDA_VARIATION_NOTES = [
  ['A — Ponto Vivo', 'Cor do espaco intensificada. Ponto vermelho brilhante (glow) no header do horario. Cards puros — acento concentrado no tempo.'],
  ['B — Brilho Sutil', 'Cor do espaco intensificada. Box-shadow vermelho sutil ao redor dos cards "agora" — contorno etereo, quase imperceptivel.'],
  ['C — Fio Vermelho', 'Cor do espaco intensificada. Borda vermelha fina no topo dos cards + linha divisoria vermelha antes do bloco "agora".'],
  ['D — Selo', 'Cor do espaco intensificada. Badge "agora" em pill vermelho no header. Cards sem vermelho — toda a urgencia no selo.'],
  ['E — Pingo', 'Cor do espaco intensificada. Pinguinho vermelho brilhante no canto superior direito de cada card "agora".'],
];

/* ── Main ── */

export default function DesignShowcase() {
  const [monoToggles, setMonoToggles] = useState({});
  const toggleMono = useCallback((k) => setMonoToggles(p => ({ ...p, [k]: !p[k] })), []);
  const [ddOpen, setDdOpen] = useState(false);
  const [ddSelected, setDdSelected] = useState(null);
  const [wobbleKey, setWobbleKey] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [slideWobbleKey, setSlideWobbleKey] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownKey, setDropdownKey] = useState(0);
  const [motionMode, setMotionMode] = useState(() =>
    document.documentElement.getAttribute('data-motion') || 'normal'
  );

  const handleSlideClick = useCallback((i) => { if (i !== slideIdx) setSlideIdx(i); }, [slideIdx]);
  const handleSlideTransitionEnd = useCallback(() => setSlideWobbleKey(k => k + 1), []);
  const handleMotionMode = useCallback((m) => { document.documentElement.setAttribute('data-motion', m); setMotionMode(m); }, []);

  useEffect(() => {
    const orig = document.documentElement.getAttribute('data-motion') || '';
    return () => orig ? document.documentElement.setAttribute('data-motion', orig) : document.documentElement.removeAttribute('data-motion');
  }, []);

  return (
    <div className={css.page}>
      <Link to="/agenda" className={css.backLink}><Icon name="back" size={16} /> Voltar</Link>
      <h1 className={css.pageTitle}>Design System</h1>

      {/* ── Proposta ── */}
      <div className={css.intro}>
        <p className={css.introText}>
          O LabLab eh a plataforma digital de um acampamento educativo onde criancas e adultos
          aprendem juntos, misturando agroecologia, arte e tecnologia. A interface precisa
          funcionar ao ar livre, no celular, com maos sujas de terra — e ao mesmo tempo
          transmitir o calor e a intencionalidade de um espaco educativo.
        </p>
        <div className={css.principles}>
          <div className={css.principle}>
            <span className={css.principleIcon}>🌿</span>
            <div>
              <strong>Organico, nao digital</strong>
              <span> — cores da terra, nao azuis corporativos. Areia, argila, folha, solo.</span>
            </div>
          </div>
          <div className={css.principle}>
            <span className={css.principleIcon}>🤲</span>
            <div>
              <strong>Tatil</strong>
              <span> — cada toque tem feedback fisico. Wobble, press, pulse. Como se a interface tivesse peso e elasticidade.</span>
            </div>
          </div>
          <div className={css.principle}>
            <span className={css.principleIcon}>📝</span>
            <div>
              <strong>Conteudo sobre decoracao</strong>
              <span> — a interface some; o que as pessoas escrevem, fazem e compartilham fica.</span>
            </div>
          </div>
          <div className={css.principle}>
            <span className={css.principleIcon}>🔤</span>
            <div>
              <strong>Tipografia funcional</strong>
              <span> — mono para dados e labels, serif para identidade, sans para fluxo de leitura.</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 1. Paleta de Cores ── */}
      <Section title="Paleta de Cores" defaultOpen>
        <p className={css.desc}>
          A paleta reflete o mundo natural do acampamento: terra, folha, argila, areia.
          Cada grupo de cor tem um papel semantico claro.
        </p>
        {COLOR_GROUPS.map(g => (
          <div key={g.title}>
            <div className={css.subTitle}>{g.title}</div>
            <p className={css.desc}>{g.desc}</p>
            <div className={css.colorGrid}>
              {g.colors.map(c => (
                <div key={c.name} className={css.colorSwatch}>
                  <div className={css.colorCircle} style={{ background: `var(${c.var})` }} />
                  <span className={css.colorName}>{c.name}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </Section>

      {/* ── 2. Tipografia ── */}
      <Section title="Tipografia">
        <p className={css.desc}>
          Tres familias com papeis distintos. A serif traz identidade editorial nos titulos,
          a sans eh a voz padrao da interface, e a mono cria contraste funcional — uma voz
          tecnica que ancora labels, filtros e badges.
        </p>
        <div className={css.subTitle}>Familias</div>
        {FONT_FAMILIES.map(f => (
          <div key={f.var} className={css.fontSample}>
            <div className={css.fontLabel}>{f.label}</div>
            <div className={css.fontSampleText} style={{ fontFamily: `var(${f.var})` }}>{SAMPLE_TEXT}</div>
            <div className={css.fontDesc}>{f.desc}</div>
          </div>
        ))}
        <div className={css.subTitle}>Escala de tamanhos</div>
        <p className={css.desc}>9 degraus de 10px a 30px. Baseline: 14px (--text-base) para corpo e inputs.</p>
        {FONT_SIZES.map(s => (
          <div key={s.name} className={css.sizeRow}>
            <span className={css.sizeLabel}>{s.name}</span>
            <span className={css.sizeValue}>{s.value}</span>
            <span style={{ fontSize: `var(--text-${s.name})` }} className={css.sizeSample}>{SAMPLE_TEXT.slice(0, 40)}</span>
          </div>
        ))}
        <div className={css.subTitle}>Entrelinhas</div>
        {LINE_HEIGHTS.map(l => (
          <div key={l.name} className={css.leadingSample}>
            <div className={css.leadingHeader}>
              <span className={css.leadingLabel}>{l.name} ({l.value})</span>
              <span className={css.leadingDesc}>{l.desc}</span>
            </div>
            <div className={css.leadingText} style={{ lineHeight: `var(${l.var})` }}>
              {SAMPLE_TEXT} Brincadeiras, oficinas de marcenaria, rodas de conversa.
            </div>
          </div>
        ))}
      </Section>

      {/* ── 3. Espacamento ── */}
      <Section title="Espacamento">
        <p className={css.desc}>
          Escala em multiplos de 4px. Ritmo base: 16px (padding de cards e paginas). Page padding: 20px.
        </p>
        {SPACING.map(s => (
          <div key={s.name} className={css.spaceRow}>
            <span className={css.spaceLabel}>{s.name}</span>
            <div className={css.spaceBar} style={{ width: `var(${s.var})` }} />
            <span className={css.spaceValue}>{s.value}</span>
          </div>
        ))}
      </Section>

      {/* ── 4. Forma & Profundidade ── */}
      <Section title="Forma & Profundidade">
        <div className={css.subTitle}>Border-radius</div>
        <p className={css.desc}>De xs (6px) para badges ao full (9999px) para avatares. Padrao de cards: md (12px).</p>
        <div className={css.radiusGrid}>
          {RADII.map(r => (
            <div key={r.name} className={css.radiusSample}>
              <div className={css.radiusBox} style={{ borderRadius: `var(${r.var})` }} />
              <span className={css.radiusLabel}>{r.name} ({r.value})</span>
              <span className={css.radiusDesc}>{r.desc}</span>
            </div>
          ))}
        </div>
        <div className={css.subTitle}>Sombras</div>
        <p className={css.desc}>
          A maioria dos cards usa borda (1px sand) sem sombra. Sombras so em
          elementos flutuantes (dropdowns, slider plates ativos).
        </p>
        <div className={css.shadowGrid}>
          {SHADOWS.map(s => (
            <div key={s.name} className={css.shadowSample}>
              <div className={css.shadowBox} style={{ boxShadow: `var(${s.var})` }} />
              <span className={css.shadowLabel}>{s.name}</span>
              <span className={css.shadowDesc}>{s.desc}</span>
            </div>
          ))}
        </div>
      </Section>

      {/* ── 5. Componentes Primitivos ── */}
      <Section title="Componentes Primitivos">
        <p className={css.desc}>
          Blocos atomicos reutilizaveis em toda a interface. Sem logica de dominio,
          controlados por props.
        </p>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Button</div>
          <p className={css.desc}>Primary (soil bg) e secondary (sand bg). Scale 0.98 no :active. Disabled: opacity 0.4.</p>
          <div className={css.componentDemo}>
            <div className={css.btnRow}>
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button disabled>Disabled</Button>
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Input</div>
          <p className={css.desc}>Label em mono uppercase (section-label). Borda 1.5px sand, foco em soil.</p>
          <div className={css.componentDemo}>
            <div className={css.inputGrid}>
              <Input label="Nome" placeholder="Marina Silva" />
              <Input label="Espaco" placeholder="Sala Verde" />
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Avatar</div>
          <p className={css.desc}>
            Emoji circular sobre leaf-bg. Tamanhos 20-48px. Prop ring = borda verde (perfil proprio).
            Default: 🌱. Cada pessoa escolhe entre 32 emojis.
          </p>
          <div className={css.componentDemo}>
            <div className={css.btnRow}>
              <Avatar emoji="🌻" size={24} />
              <Avatar emoji="🦋" size={32} />
              <Avatar emoji="🌿" size={38} />
              <Avatar emoji="🌸" size={44} ring />
              <Avatar size={38} />
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Tag</div>
          <p className={css.desc}>
            Duas variantes: filled (soil escuro, texto claro) e outline (sand bg, ink text). Removivel com X.
            Nos cards de dominio, topicos usam um estilo in-context: mono 10px, sand bg, soil-mid text.
          </p>
          <div className={css.componentDemo}>
            <div className={css.chipRow}>
              <Tag>filled (default)</Tag>
              <Tag variant="outline">outline</Tag>
              <Tag onRemove={() => {}}>removivel</Tag>
            </div>
            <div className={css.subTitle}>Estilo in-context (PersonCard, PostCard)</div>
            <div className={css.chipRow}>
              <span className={css.inContextTag}>permacultura</span>
              <span className={css.inContextTag}>historias</span>
              <span className={css.inContextTag}>horta</span>
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Icon</div>
          <p className={css.desc}>{ICON_NAMES.length} icones SVG stroke-based, 24x24 viewBox. Usados em nav, badges, botoes, indicadores.</p>
          <div className={css.componentDemo}>
            <div className={css.iconGrid}>
              {ICON_NAMES.map(n => (
                <div key={n} className={css.iconCell}>
                  <Icon name={n} size={20} color="var(--ink-soft)" />
                  <span className={css.iconName}>{n}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Dropdown</div>
          <p className={css.desc}>
            Animacao dropdownReveal (opacity + translateY, 140ms). Color map semantico
            (leaf, clay, blue, red, gold, purple, sand). Suporta multi-select.
          </p>
          <div className={css.componentDemo}>
            <div className={css.ddWrap}>
              <button className={css.ddTriggerBtn} onClick={() => setDdOpen(o => !o)}>
                {ddSelected ? DD_ITEMS.find(i => i.id === ddSelected)?.name : 'Escolher espaco'}{' '}
                <Icon name="chevron" size={14} />
              </button>
              <Dropdown open={ddOpen} setOpen={setDdOpen} items={DD_ITEMS} selected={ddSelected} onSelect={setDdSelected} color="purple" />
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>ReferenceChip</div>
          <p className={css.desc}>
            Pill de referencia a outro item. Verde suave (ref-bg/ref-fg) para atividades, pessoas,
            espacos. Marrom (sand/soil-mid) para topicos. Clicavel (navega).
          </p>
          <div className={css.componentDemo}>
            <div className={css.chipRow}>
              <ReferenceChip item={{ id: '1', type: 'activity', content: { title: 'Roda de Historias' } }} />
              <ReferenceChip item={{ id: '2', type: 'person', content: { name: 'Marina', avatar_emoji: '🌻' } }} />
              <ReferenceChip item={{ id: '3', type: 'tag', content: { name: 'permacultura' } }} />
              <ReferenceChip item={{ id: '4', type: 'space', content: { name: 'Sala Verde', emoji: '🏕' } }} />
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>SyncIndicator</div>
          <p className={css.desc}>
            Dot verde (9px) com ripple organico (2 pseudo-elements, 9s/14s co-primos) no canto
            superior direito. Spinner de sync rotaciona a esquerda do dot. Tres estados de erro:
            "Desconectado" (badge clay), "Acesso perdido" (badge red), "Erro" (badge red).
            Painel expandivel mostra log de sync (max 30 entries).
          </p>
        </div>
      </Section>

      {/* ── 6. Estrutura & Layout ── */}
      <Section title="Estrutura & Layout">
        <p className={css.desc}>
          A aplicacao eh mobile-first, uma single-page com navegacao por tabs na base.
          Toda tela vive dentro do AppShell: barra de sync no topo, conteudo scrollavel no meio,
          e Nav fixa no fundo. Altura 100dvh, safe-area-inset para notches.
        </p>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>TopBar</div>
          <p className={css.desc}>
            Titulo em serif 26px/700 soil, letter-spacing -0.3px (22px no modo compact).
            Subtitulo opcional em 12px ink-muted. Slot direito para acoes. Padding 2px 24px 16px.
            Row flex com space-between, align flex-end.
          </p>
          <div className={css.componentDemo}>
            <div className={css.mockTopBar}>
              <div className={css.mockTopBarRow}>
                <div>
                  <h1 className={css.mockTopBarTitle}>Agenda</h1>
                  <p className={css.mockTopBarSub}>Semana de 3 a 9 de marco</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Nav (barra de navegacao)</div>
          <p className={css.desc}>
            5 tabs fixas na base: Rodas, Caderno, Agenda, Gente, Mapa. Icone 22px + label 11px.
            Icones inativos: opacity 0.32. Tab ativa: opacity 1, scale 1.06, soil color, 700 weight.
            Dot verde (leaf, 7px) em Gente quando ha mensagens nao-lidas. Min-height 72px, safe-area bottom.
          </p>
          <div className={css.componentDemo}>
            <div className={css.mockNav}>
              {NAV_TABS.map((t, i) => (
                <button key={t.label} className={`${css.mockNavTab} ${i === 2 ? css.mockNavTabActive : ''}`}>
                  <span className={css.mockNavIcon}>
                    <Icon name={t.icon} size={22} />
                    {t.label === 'Gente' && <span className={css.mockNavDot} />}
                  </span>
                  <span className={css.mockNavLabel}>{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>BackButton</div>
          <p className={css.desc}>
            Icone back (20px) + label em 13px ink-muted. Gap 6px. Padding 8px 20px 2px.
            Press: translateX(-1px) scale(0.99).
          </p>
          <div className={css.componentDemo}>
            <div className={css.mockBackBtn}>
              <Icon name="back" size={20} color="var(--ink-muted)" />
              <span>Voltar</span>
            </div>
          </div>
        </div>
      </Section>

      {/* ── 7. Padroes de composicao ── */}
      <Section title="Padroes de Composicao">
        <p className={css.desc}>
          Padroes visuais recorrentes que conectam tokens a componentes de dominio.
        </p>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Padrao: Card</div>
          <p className={css.desc}>
            Background white, borda 1px sand, radius 12-14px, padding 12-16px.
            Sem sombra (a sombra eh reservada para elementos flutuantes).
            Press feedback: scale(0.995) + shadow-inset no :active.
          </p>
          <div className={css.componentDemo}>
            <div className={css.patternCard}>
              Conteudo do card aqui. White bg, sand border, radius-md.
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Padrao: List row</div>
          <p className={css.desc}>
            Items em lista usam border-bottom 1px sand como separador (nao gap).
            Padding 14-16px, gap 14px entre avatar e info.
            Press: scale(0.996) + bg fade pra --bg.
          </p>
          <div className={css.componentDemo}>
            <div className={css.patternListRow}>Item 1 — com separador sand</div>
            <div className={css.patternListRow}>Item 2 — consistente</div>
            <div className={css.patternListRowLast}>Item 3 — ultimo sem borda</div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Padrao: Badge / overline</div>
          <p className={css.desc}>
            Overlines em mono 10px uppercase, ink-muted, letter-spacing 1.5px. Badges inline
            em mono 10px/700, coloridos por contexto (leaf para sucesso, red para urgencia,
            clay para privado).
          </p>
          <div className={css.componentDemo}>
            <div className={css.chipRow}>
              <span className={css.patternOverline}>PROXIMAS ATIVIDADES</span>
            </div>
            <div className={css.chipRow}>
              <span className={css.patternBadge} style={{ background: 'var(--leaf-bg)', color: 'var(--leaf)' }}>Participando</span>
              <span className={css.patternBadge} style={{ background: 'var(--red-bg)', color: 'var(--red)' }}>Acontecendo agora</span>
              <span className={css.patternBadge} style={{ background: 'var(--clay-light)', color: 'var(--clay)' }}>Caderno pessoal</span>
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Padrao: Rail segmentado</div>
          <p className={css.desc}>
            Background sand, radius-pill, padding 3px. Slider plate absoluto com shadow-sm,
            posicionado via JS (offsetLeft/offsetWidth). Transicao CSS no left (lens-slide 128ms),
            wobble no settle via key remount. Usado em DayPills, CadernoFilterBar scope, tabs de Gente/Mapa.
          </p>
        </div>
      </Section>

      {/* ── 8. Tipos de Post ── */}
      <Section title="Tipos de Post">
        <p className={css.desc}>
          6 tipos de registro, cada um com cor, icone e semantica proprios. A cor aparece
          na borda left do card (3.5px) e no badge de tipo (icone 22x22). Os 5 primeiros
          aparecem como pills no Composer; "anuncio" eh exclusivo de admins de roda.
        </p>
        <div className={css.typeGrid}>
          {ALL_POST_TYPES.map(t => (
            <div key={t.key} className={css.typeCard} style={{ borderLeftColor: t.color }}>
              <div className={css.typeBadge} style={{ color: t.color, background: t.bg }}>
                <Icon name={t.icon} size={14} color={t.color} />
                <span>{t.label.toUpperCase()}</span>
              </div>
              <span className={css.typeKey}>{t.key}</span>
            </div>
          ))}
        </div>
      </Section>

      {/* ── 9. Componentes de Dominio ── */}
      <Section title="Componentes de Dominio">
        <p className={css.desc}>
          Composicoes que combinam primitivos + padroes com dados reais do sistema.
          Cada um representa uma entidade: registros, atividades, pessoas, conversas.
        </p>

        {/* PostCard feed */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>PostCard — variant "feed"</div>
          <p className={css.desc}>
            Content-first. Topo: badge de tipo (icone 22x22 colorido, sem texto) + optional "editado" + badge "caderno pessoal".
            Corpo: texto 14px/relaxed, pre-wrap, break-word. Refs em feedRefPill (3px 9px, 10px, max 150px ellipsis).
            Tags separadas (sand/soil-mid). Footer: replyLink (chat 14px + count 12px) | feedAuthor (avatar 20px + name 12px/500 + time 11px).
            Borda left 3.5px colorida pelo tipo. Card: 14px radius, 14px 16px padding, 1px sand border, 8px margin-bottom.
            Press: scale(0.995) + bg fade.
          </p>
          <div className={css.componentDemo}>
            <div className={css.mockPost}>
              <div className={css.mockPostTop}>
                <div className={css.mockPostTopLeft}>
                  <div className={css.mockPostTypeBadge} style={{ background: 'var(--clay-light)' }}>
                    <Icon name="image" size={13} color="var(--clay)" />
                  </div>
                </div>
              </div>
              <p className={css.mockPostBody}>
                As criancas montaram uma torre incrivel com os blocos de madeira hoje!
              </p>
              <div className={css.mockPostFeedRefs}>
                <button className={css.mockFeedRefPill}><Icon name="pin" size={10} color="var(--ref-fg)" /> Sala Verde</button>
                <button className={css.mockFeedRefTag}>marcenaria</button>
              </div>
              <div className={css.mockPostFooter}>
                <div className={css.mockReplyLink}>
                  <Icon name="chat" size={14} color="var(--ink-light)" />
                  <span className={css.mockReplyCount}>3 respostas</span>
                </div>
                <div className={css.mockFeedAuthor}>
                  <Avatar emoji="🌻" size={20} />
                  <span className={css.mockFeedAuthorName}>Marina</span>
                  <span className={css.mockFeedAuthorTime}>14:30</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PostCard social */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>PostCard — variant "social"</div>
          <p className={css.desc}>
            Avatar-first, usado em rodas. Header: avatar 26px + nome 13px/600 + time 11px + icone de tipo
            (margin-left auto, opacity 0.5). Refs ANTES do texto (flex wrap, gap 6px, margin-top 10px, margin-bottom 4px).
            Footer: replyLink | miniAvatars (18px, leaf-bg, 1.5px white border, sobrepostos -5px).
          </p>
          <div className={css.componentDemo}>
            <div className={css.mockPostSocial}>
              <div className={css.mockPostSocialHeader}>
                <Avatar emoji="🦋" size={26} />
                <span className={css.mockSocialName}>Joao Ribeiro</span>
                <span className={css.mockSocialTime}>11px ink-light</span>
                <span className={css.mockPostTypeIcon}>
                  <Icon name="question" size={14} color="var(--blue)" />
                </span>
              </div>
              <div className={css.mockSocialRefs}>
                <button className={css.mockFeedRefTag}>leitura</button>
              </div>
              <p className={css.mockPostBody}>
                Que tal a gente organizar uma roda de leitura na quinta?
              </p>
              <div className={css.mockPostFooter}>
                <div className={css.mockReplyLink}>
                  <Icon name="chat" size={14} color="var(--ink-light)" />
                  <span className={css.mockReplyCount}>Comentar</span>
                </div>
                <div className={css.mockMiniAvatars}>
                  <span className={css.mockMiniAvatar}>🌻</span>
                  <span className={css.mockMiniAvatar}>🌿</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PostCard reply */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>PostCard — reply</div>
          <p className={css.desc}>
            Versao minima para respostas em thread. Header: avatar 20px + nome 12px/600 ink + time 10px ink-light,
            gap 7px, margin-bottom 5px. Texto 13px/normal, pre-wrap. Radius 12px, padding 11px 14px, 1px sand border,
            6px margin-bottom. Sem footer.
          </p>
          <div className={css.componentDemo}>
            <div className={css.mockReply}>
              <div className={css.mockReplyHeader}>
                <Avatar emoji="🌿" size={20} />
                <span className={css.mockReplyName}>Ana Costa</span>
                <span className={css.mockReplyTime}>10:42</span>
              </div>
              <p className={css.mockReplyBody}>Boa ideia! Posso trazer uns livros da biblioteca.</p>
            </div>
          </div>
        </div>

        {/* ActivityCard */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>ActivityCard</div>
          <p className={css.desc}>
            Layout button: hora (mono 13px/700, 48px width, padding-top 14px) | timeline (.line 12px width,
            dot 7px sand-mid default / 10px red+shadow "now" / leaf "mine", connector 1.5px sand, margin-top 3px)
            | card (radius-md, 12px 16px padding, 1px sand, 6px margin-bottom).
            Titulo text-md/600/snug. Meta 12px ink-muted. Badge "Tenho interesse" leaf-bg 10px/600.
            Now: card red-bg + 1.5px red border. Past: opacity 0.35. Press: scale(0.992).
          </p>
          <div className={css.componentDemo}>
            <div className={css.mockActivity}>
              <div className={css.mockActivityTime}>09:30</div>
              <div className={css.mockActivityTimeline}>
                <div className={css.mockActivityDotMine} />
                <div className={css.mockActivityConnector} />
              </div>
              <div className={css.mockActivityCard}>
                <div className={css.mockActivityTitle}>Roda de Historias</div>
                <div className={css.mockActivityMeta}>
                  Sala Verde · <span className={css.mockActivityMetaLight}>5 interessados</span>
                </div>
                <div className={css.mockActivityBadge}>
                  <Icon name="check" size={12} color="var(--leaf)" /> Tenho interesse
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PersonCard */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>PersonCard</div>
          <p className={css.desc}>
            Button full-width. Avatar 44px | info (flex column gap 2px: nome 15px/600 ellipsis,
            bio 13px ink-muted ellipsis, tags flex-wrap gap 4px max-height 20px margin-top 2px)
            | chevron 20px/300 ink-light. Padding 14px 0 14px 14px. Border-bottom 1px sand.
            Tags: mono 10px, sand bg, soil-mid, 2px 7px padding, radius-sm. Press: scale(0.996) + bg fade.
          </p>
          <div className={css.componentDemo}>
            <div className={css.mockPerson}>
              <Avatar emoji="🌻" size={44} />
              <div className={css.mockPersonInfo}>
                <span className={css.mockPersonName}>Marina Silva</span>
                <span className={css.mockPersonBio}>Educadora e contadora de historias</span>
                <div className={css.mockPersonTags}>
                  <span className={css.mockPersonTag}>permacultura</span>
                  <span className={css.mockPersonTag}>historias</span>
                </div>
              </div>
              <span className={css.mockChevron}>{'›'}</span>
            </div>
          </div>
        </div>

        {/* ConversationRow */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>ConversationRow</div>
          <p className={css.desc}>
            Button full-width. Avatar 46px | info (flex column gap 4px: topLine flex space-between
            nome 15px/600 ellipsis + time 12px ink-light flex-shrink-0, lastMsg 14px ink-muted ellipsis
            com variante unread ink/600) | badge (min-width 22px, height 22px, radius 11px, leaf bg,
            white text, font-body 11px/700, padding 0 6px). Padding 16px 0 16px 14px. Border-bottom sand.
            Press: scale(0.996) + bg fade.
          </p>
          <div className={css.componentDemo}>
            <div className={css.mockConversation}>
              <Avatar emoji="🦋" size={46} />
              <div className={css.mockConversationInfo}>
                <div className={css.mockConversationTop}>
                  <span className={css.mockConversationName}>Joao Ribeiro</span>
                  <span className={css.mockConversationTime}>14:30</span>
                </div>
                <span className={css.mockConversationMsgUnread}>Vamos organizar a oficina de argila amanha?</span>
              </div>
              <span className={css.mockConversationBadge}>2</span>
            </div>
          </div>
        </div>

        {/* Composer */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>Composer</div>
          <p className={css.desc}>
            Colapsado: button full-width, flex gap 10px, 12px 16px padding, white bg, 1.5px sand border,
            14px radius. Placeholder 14px ink-light. Press: scale(0.995) + bg fade.
            Expandido (root): white bg, 14px radius, 1.5px soil border, 14px 16px padding.
            Topo-direita: toggle visibilidade (ref-bg ou clay-light, 3px 10px padding, 8px radius, 11px/500).
            Textarea sem borda, margin-bottom 36px. Actions: linkBtn (dashed sand-mid border, 11px ink-light)
            ou refSearch inline (ref-bg, ref-fg border). Bottom: type pills (4px 10px, 18px radius, 1.5px sand-mid border,
            11px, ativo com cor do tipo e 600 weight) | cancelBtn 12px | submitBtn circular 34px soil.
            Reply: flex horizontal, link icon | textarea 24px radius | send 42px circular.
          </p>
          <div className={css.componentDemo}>
            <div className={css.mockComposer}>
              <span className={css.mockComposerPlaceholder}>Compartilhar algo...</span>
            </div>
          </div>
        </div>

        {/* NowBanner */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>NowBanner</div>
          <p className={css.desc}>
            Wrap: red-bg, 10px radius, 1px rgba(191,78,58,0.13) border. Header button: flex gap 8px,
            8px 14px padding. Dot 7px red com box-shadow 0 0 6px rgba. Label font-body 13px/700 red
            (nao mono, nao uppercase). Title 13px/600 ink, flex 1, ellipsis. Count badge: mono 10px/600,
            red texto, rgba red bg, 2px 7px padding. Chevron com rotate transition. Lista colapsavel com
            grid-template-rows 0fr→1fr. Items: white bg, pill radius, 9px 10px padding, width calc(100%-28px).
          </p>
          <div className={css.componentDemo}>
            <div className={css.mockNowBanner}>
              <span className={css.mockNowDot} />
              <span className={css.mockNowLabel}>Acontecendo agora</span>
              <span className={css.mockNowTitle}>Roda de Historias</span>
              <span className={css.mockNowCount}>+2</span>
              <Icon name="chevron" size={14} color="var(--ink-light)" />
            </div>
          </div>
        </div>

        {/* Text-only descriptions */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>DayPills</div>
          <p className={css.desc}>
            Rail segmentado de 7 dias (3 antes + hoje + 3 depois). Slider highlight
            em clay-light com wobble no settle. Dia ativo: clay 700 weight. Hoje:
            barra verde (leaf-soft) na base. Weekdays em mono 10px uppercase acima ou abaixo.
          </p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>ProximasBanner</div>
          <p className={css.desc}>
            Banner sand-bg colapsavel que mostra ate 3 atividades proximas com time label
            (em 30 min, amanha). Auto-colapsa apos 2.5s com wobble. Day labels para atividades
            de outros dias.
          </p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>InterestToggle</div>
          <p className={css.desc}>
            Toggle estrela para marcar interesse. Star pulse animation ao ativar.
            Layout switch: circulo + knob que desliza. Leaf-bg quando ativo.
          </p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>FilterRow (Agenda)</div>
          <p className={css.desc}>
            Pills "Minha agenda" (leaf-bg quando ativo, check icon) + dropdown de espaco
            com icones. Count display quando filtros ativos.
          </p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>CadernoFilterBar</div>
          <p className={css.desc}>
            Filtro multi-eixo colapsavel: scope rail (Tudo / Minhas atividades / Minhas rodas)
            com slide + wobble, type pills coloridas, busca overlay com picker de referencias.
            Frase natural clicavel resume filtros ativos. O scope slider eh a referencia
            de qualidade das animacoes (gold standard do wobble).
          </p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>ReferencePicker</div>
          <p className={css.desc}>
            Resultados de busca agrupados por tipo (atividade, pessoa, roda, topico, espaco).
            Ate 5 items por grupo. Plus icon para adicionar, desabilitado se ja selecionado.
            Integrado inline no Composer.
          </p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>BootstrapLoader</div>
          <p className={css.desc}>
            Tela de carregamento inicial com planta SVG que cresce (stem + 2 folhas + bud,
            animacao sequencial). Cards de boas-vindas rotativos (6 cards, 4.5s intervalo).
            Barra de progresso com gradiente (sand - clay - gold - leaf).
            Tagline: "tecnologia · agroecologia · comunidade".
          </p>
        </div>
      </Section>

      {/* ── 10. Motion & Animacoes ── */}
      <Section title="Motion & Animacoes">
        <p className={css.desc}>
          3 modos (normal, more, off), 8 variaveis de duracao, 3 curvas de easing,
          e keyframes customizados. Filosofia: sutil mas tatil — cada interacao tem
          feedback fisico, como se a interface tivesse peso e elasticidade.
          Respeita prefers-reduced-motion automaticamente.
        </p>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Modo de motion</div>
          <p className={css.desc}>
            Normal: wobble 400ms, escalas ~5%. More: wobble 700ms, escalas ~13%. Off: tudo 1ms.
          </p>
          <div className={css.motionModeRow}>
            {['normal', 'more', 'off'].map(m => (
              <button key={m} className={`${css.motionModeBtn} ${motionMode === m ? css.motionModeBtnActive : ''}`} onClick={() => handleMotionMode(m)}>{m}</button>
            ))}
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Duracoes</div>
          <MotionTokenPanel mode={motionMode} />
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Wobble settle</div>
          <p className={css.desc}>
            5 etapas de deformacao scaleX/Y. Simula inercia elastica pos-movimento.
            Ativado via React key remount.
          </p>
          <div className={css.componentDemo}>
            <button className={css.wobbleTapBtn} onClick={() => setWobbleKey(k => k + 1)}>Tap para wobble</button>
            <div key={`wobble-${wobbleKey}`} className={css.wobbleCard}>
              <span className={css.wobbleCardEmoji}>🌿</span>
              <span className={css.wobbleCardText}>motion-wobble-settle</span>
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Slide + Wobble (scope rail)</div>
          <p className={css.desc}>
            Gold-standard do CadernoFilterBar: highlight desliza (CSS transition lens-slide),
            wobble no settle via onTransitionEnd + key remount. ScopeSettle adiciona micro translateY.
          </p>
          <div className={css.componentDemo}>
            <div className={css.slideRail}>
              {SLIDE_PILLS.map((label, i) => (
                <button key={label} className={`${css.slidePill} ${i === slideIdx ? css.slidePillActive : ''}`} onClick={() => handleSlideClick(i)}>{label}</button>
              ))}
              <span className={css.slideHighlight} style={{ left: `calc(${slideIdx} * (100% / ${SLIDE_PILLS.length}))`, width: `calc(100% / ${SLIDE_PILLS.length})` }} onTransitionEnd={handleSlideTransitionEnd}>
                <span key={`sw-${slideWobbleKey}`} className={css.slideWobblePlate} />
              </span>
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Star pulse</div>
          <p className={css.desc}>Scale ate --motion-pulse-scale (1.08 normal, 1.16 more). Ativado ao marcar interesse.</p>
          <div className={css.componentDemo}>
            <button className={css.pulseTapBtn} onClick={() => setPulseKey(k => k + 1)}>
              <span key={`pulse-${pulseKey}`} className={css.pulseStar}>{'★'}</span>
              <span>Tap para pulse</span>
            </button>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Press feedback</div>
          <p className={css.desc}>Scale(0.995) + shadow-inset. Press-in 90ms, press-out 140ms. Em cards, botoes, list items.</p>
          <div className={css.componentDemo}>
            <div className={css.pressCard}>Segure para sentir a micro-compressao</div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>Dropdown reveal</div>
          <p className={css.desc}>Opacity 0-1 + translateY(-4px-0) em 140ms ease-out. Dropdowns, menus, paineis.</p>
          <div className={css.componentDemo}>
            <div className={css.dropdownWrap}>
              <button className={css.dropdownTrigger} onClick={() => { const w = !dropdownOpen; setDropdownOpen(w); if (w) setDropdownKey(k => k + 1); }}>
                {dropdownOpen ? 'Fechar' : 'Abrir dropdown'}
              </button>
              {dropdownOpen && (
                <div key={`dd-${dropdownKey}`} className={css.dropdownPanel}>
                  <div className={css.dropdownItem}>Opcao A</div>
                  <div className={css.dropdownItem}>Opcao B</div>
                  <div className={css.dropdownItem}>Opcao C</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </Section>

      {/* ── 11. Fonte mono — explorador ── */}
      <Section title="Fonte Mono — Explorador">
        <p className={css.desc}>
          A mono eh usada em contextos funcionais: labels, badges, timestamps, filtros.
          Compare o efeito visual em cada contexto.
        </p>
        {MONO_CONTEXTS.map(ctx => (
          <div key={ctx.key} className={css.monoRow}>
            <div>
              <div className={css.componentLabel}>{ctx.label}</div>
              <div className={css.monoSample} style={{ fontFamily: monoToggles[ctx.key] ? 'var(--font-mono)' : 'var(--font-body)' }}>
                {ctx.sample}
              </div>
            </div>
            <Toggle value={!!monoToggles[ctx.key]} onChange={() => toggleMono(ctx.key)} />
          </div>
        ))}
      </Section>

      {/* ── 12. Agenda — Variacoes de Lista ── */}
      <Section title="Agenda — Variacoes de Lista" defaultOpen>
        <p className={css.desc}>
          5 exploracoes editoriais para a lista de atividades (na linha do V5 — Tiras Laterais).
          Todas usam a BarraWobble colapsada real (sand rail com dias + strip de filtro/busca).
        </p>
        <AgendaVariations />
        <div style={{ marginTop: 20 }}>
          <div className={css.subTitle}>Notas sobre cada versao</div>
          {AGENDA_VARIATION_NOTES.map(([title, desc]) => (
            <div key={title} style={{ marginBottom: 8 }}>
              <span className={css.componentLabel} style={{ fontSize: 12 }}>{title}</span>
              <p className={css.desc} style={{ marginTop: 2 }}>{desc}</p>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
