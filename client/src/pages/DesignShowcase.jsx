import { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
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

function Toggle({ value, onChange, label, onLabel, offLabel }) {
  return (
    <div className={css.monoToggle}>
      <button
        className={`${css.toggleBtn} ${value ? css.toggleBtnOn : ''}`}
        onClick={() => onChange(!value)}
      >
        <span className={`${css.toggleDot} ${value ? css.toggleDotOn : ''}`} />
      </button>
      <span className={css.toggleLabel}>{label || (value ? onLabel : offLabel)}</span>
    </div>
  );
}

const MOTION_BAR_MAX = 700; // max across all modes (more wobble = 700ms)

function MotionTokenPanel({ mode, tokens }) {
  const [values, setValues] = useState({});
  useEffect(() => {
    // read after browser applies the new data-motion attribute
    const id = requestAnimationFrame(() => {
      const next = {};
      for (const t of tokens) next[t.name] = readMotionMs(t.var);
      setValues(next);
    });
    return () => cancelAnimationFrame(id);
  }, [mode, tokens]);
  return (
    <div className={css.motionTokenList}>
      {tokens.map(t => {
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

const ICON_NAMES = [
  'calendar', 'board', 'people', 'map', 'back', 'check', 'plus', 'send',
  'camera', 'link', 'book', 'search', 'pin', 'sync', 'eye', 'chat',
  'star', 'clock', 'filter', 'x', 'edit', 'bulb', 'image', 'tag',
  'megaphone', 'hash', 'hashtag', 'question', 'cloud-ok', 'cloud-off', 'chevron',
];

function readMotionMs(varName) {
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return parseFloat(val) || 0;
}

const DESIGN_TEXT = {
  'pt-BR': {
    back: 'Voltar',
    pageTitle: 'Design System',
    intro: {
      text: 'O LabLab eh a plataforma digital de um acampamento educativo onde criancas e adultos aprendem juntos, misturando agroecologia, arte e tecnologia. A interface precisa funcionar ao ar livre, no celular, com maos sujas de terra — e ao mesmo tempo transmitir o calor e a intencionalidade de um espaco educativo.',
      principles: [
        { icon: '🌿', title: 'Organico, nao digital', desc: 'cores da terra, nao azuis corporativos. Areia, argila, folha, solo.' },
        { icon: '🤲', title: 'Tatil', desc: 'cada toque tem feedback fisico. Wobble, press, pulse. Como se a interface tivesse peso e elasticidade.' },
        { icon: '📝', title: 'Conteudo sobre decoracao', desc: 'a interface some; o que as pessoas escrevem, fazem e compartilham fica.' },
        { icon: '🔤', title: 'Tipografia funcional', desc: 'mono para dados e labels, serif para identidade, sans para fluxo de leitura.' },
      ],
    },
    data: {
      colorGroups: [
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
      ],
      fontFamilies: [
        { var: '--font-body', label: 'Sans (system)', desc: 'Corpo de texto, interface, botoes — a fonte padrao de toda a UI.' },
        { var: '--font-serif', label: 'Serif (Georgia)', desc: 'Titulos de pagina e secao — personalidade e peso editorial.' },
        { var: '--font-mono', label: 'Mono (SF Mono)', desc: 'Labels, badges, timestamps, filtros, overlines — contraste funcional, voz tecnica.' },
      ],
      radii: [
        { name: 'xs', var: '--radius-xs', value: '6px', desc: 'badges, chips internos' },
        { name: 'sm', var: '--radius-sm', value: '8px', desc: 'tag pills, inputs' },
        { name: 'pill', var: '--radius-pill', value: '10px', desc: 'filter rails, segmented controls' },
        { name: 'md', var: '--radius-md', value: '12px', desc: 'cards, dropdowns, post cards' },
        { name: 'lg', var: '--radius-lg', value: '16px', desc: 'section panels, botoes grandes' },
        { name: 'full', var: '--radius-full', value: '9999px', desc: 'avatars, dots, pills circulares' },
      ],
      shadows: [
        { name: 'sm', var: '--shadow-sm', desc: 'Slider plates, pills ativas' },
        { name: 'md', var: '--shadow-md', desc: 'Dropdowns, modais pequenos' },
        { name: 'lg', var: '--shadow-lg', desc: 'Overlays, paineis flutuantes' },
        { name: 'inset', var: '--shadow-inset', desc: 'Press feedback, inputs focados' },
      ],
      lineHeights: [
        { name: 'tight', var: '--leading-tight', value: '1.15', desc: 'badges, labels mono' },
        { name: 'heading', var: '--leading-heading', value: '1.25', desc: 'titulos, nomes' },
        { name: 'snug', var: '--leading-snug', value: '1.35', desc: 'subtitulos, bios' },
        { name: 'normal', var: '--leading-normal', value: '1.5', desc: 'corpo de texto' },
        { name: 'relaxed', var: '--leading-relaxed', value: '1.6', desc: 'corpo longo, posts' },
      ],
      navTabs: [
        { icon: 'board', label: 'Rodas' },
        { icon: 'book', label: 'Caderno' },
        { icon: 'calendar', label: 'Agenda' },
        { icon: 'people', label: 'Gente' },
        { icon: 'map', label: 'Mapa' },
      ],
      motionTokens: [
        { name: 'press-in', var: '--motion-duration-press-in', desc: 'Compressao ao tocar' },
        { name: 'press-out', var: '--motion-duration-press-out', desc: 'Retorno do toque' },
        { name: 'fast', var: '--motion-duration-fast', desc: 'Dropdown, fade' },
        { name: 'base', var: '--motion-duration-base', desc: 'Transicoes padrao' },
        { name: 'slow', var: '--motion-duration-slow', desc: 'Transicoes longas' },
        { name: 'lens-slide', var: '--motion-duration-lens-slide', desc: 'Slide do highlight' },
        { name: 'wobble', var: '--motion-duration-wobble', desc: 'Settle pos-slide' },
        { name: 'pulse', var: '--motion-duration-pulse', desc: 'Star pulse' },
      ],
      slidePills: ['Tudo', 'Notas', 'Ideias'],
      sampleText: 'Um acampamento educativo onde criancas e adultos aprendem juntos.',
      monoContexts: [
        { key: 'filter', label: 'Frase de filtro', sample: 'Tudo / notas / sobre "horta"' },
        { key: 'timestamp', label: 'Timestamps / datas', sample: 'Hoje, 14:30 — ha 2h' },
        { key: 'badge', label: 'Badges de tipo', sample: 'NOTA  MOMENTO  IDEIA' },
        { key: 'bio', label: 'Bio de pessoa', sample: 'Educadora, apaixonada por permacultura e jogos cooperativos' },
        { key: 'actTitle', label: 'Titulo de atividade', sample: 'Roda de Historias — Ciranda da Floresta' },
        { key: 'overline', label: 'Overline / section label', sample: 'PROXIMAS ATIVIDADES' },
      ],
      dropdownItems: [
        { id: '1', name: 'Sala Verde' }, { id: '2', name: 'Oficina' },
        { id: '3', name: 'Campo' }, { id: '4', name: 'Lago' },
      ],
    },
    sections: {
      colorsTitle: 'Paleta de Cores',
      colorsDesc: 'A paleta reflete o mundo natural do acampamento: terra, folha, argila, areia. Cada grupo de cor tem um papel semantico claro.',
      typographyTitle: 'Tipografia',
      typographyDesc: 'Tres familias com papeis distintos. A serif traz identidade editorial nos titulos, a sans eh a voz padrao da interface, e a mono cria contraste funcional — uma voz tecnica que ancora labels, filtros e badges.',
      familiesTitle: 'Familias',
      scaleTitle: 'Escala de tamanhos',
      scaleDesc: '9 degraus de 10px a 30px. Baseline: 14px (--text-base) para corpo e inputs.',
      lineHeightsTitle: 'Entrelinhas',
      spacingTitle: 'Espacamento',
      spacingDesc: 'Escala em multiplos de 4px. Ritmo base: 16px (padding de cards e paginas). Page padding: 20px.',
      shapeTitle: 'Forma & Profundidade',
      radiusTitle: 'Border-radius',
      radiusDesc: 'De xs (6px) para badges ao full (9999px) para avatares. Padrao de cards: md (12px).',
      shadowsTitle: 'Sombras',
      shadowsDesc: 'A maioria dos cards usa borda (1px sand) sem sombra. Sombras so em elementos flutuantes (dropdowns, slider plates ativos).',
      primitivesTitle: 'Componentes Primitivos',
      primitivesDesc: 'Blocos atomicos reutilizaveis em toda a interface. Sem logica de dominio, controlados por props.',
      layoutTitle: 'Estrutura & Layout',
      layoutDesc: 'A aplicacao eh mobile-first, uma single-page com navegacao por tabs na base. Toda tela vive dentro do AppShell: barra de sync no topo, conteudo scrollavel no meio, e Nav fixa no fundo. Altura 100dvh, safe-area-inset para notches.',
      compositionTitle: 'Padroes de Composicao',
      compositionDesc: 'Padroes visuais recorrentes que conectam tokens a componentes de dominio.',
      postTypesTitle: 'Tipos de Post',
      postTypesDesc: '6 tipos de registro, cada um com cor, icone e semantica proprios. A cor aparece na borda left do card (3.5px) e no badge de tipo (icone 22x22). Os 5 primeiros aparecem como pills no Composer; "anuncio" eh exclusivo de admins de roda.',
      domainTitle: 'Componentes de Dominio',
      domainDesc: 'Composicoes que combinam primitivos + padroes com dados reais do sistema. Cada um representa uma entidade: registros, atividades, pessoas, conversas.',
      motionTitle: 'Motion & Animacoes',
      motionDesc: '3 modos (normal, more, off), 8 variaveis de duracao, 3 curvas de easing, e keyframes customizados. Filosofia: sutil mas tatil — cada interacao tem feedback fisico, como se a interface tivesse peso e elasticidade. Respeita prefers-reduced-motion automaticamente.',
      monoTitle: 'Fonte Mono — Explorador',
      monoDesc: 'A mono eh usada em contextos funcionais: labels, badges, timestamps, filtros. Compare o efeito visual em cada contexto.',
    },
    labels: {
      announce: 'Anuncio',
      buttonPrimary: 'Primary',
      buttonSecondary: 'Secondary',
      buttonDisabled: 'Disabled',
      inputName: 'Nome',
      inputNamePlaceholder: 'Marina Silva',
      inputSpace: 'Espaco',
      inputSpacePlaceholder: 'Sala Verde',
      ddPlaceholder: 'Escolher espaco',
      tagFilled: 'filled (default)',
      tagOutline: 'outline',
      tagRemovable: 'removivel',
      inContextTitle: 'Estilo in-context (PersonCard, PostCard)',
      mockBack: 'Voltar',
      cardContent: 'Conteudo do card aqui. White bg, sand border, radius-md.',
      listItem1: 'Item 1 — com separador sand',
      listItem2: 'Item 2 — consistente',
      listItem3: 'Item 3 — ultimo sem borda',
      overline: 'PROXIMAS ATIVIDADES',
      badgeParticipating: 'Participando',
      badgeNow: 'Acontecendo agora',
      badgePersonalNotebook: 'Caderno pessoal',
      feedBody: 'As criancas montaram uma torre incrivel com os blocos de madeira hoje!',
      feedRefPill: 'Sala Verde',
      feedRefTag: 'marcenaria',
      feedReplies: '3 respostas',
      feedAuthor: 'Marina',
      socialAuthor: 'Joao Ribeiro',
      socialTime: '11px ink-light',
      socialRefTag: 'leitura',
      socialBody: 'Que tal a gente organizar uma roda de leitura na quinta?',
      socialComment: 'Comentar',
      replyAuthor: 'Ana Costa',
      replyBody: 'Boa ideia! Posso trazer uns livros da biblioteca.',
      activityTitle: 'Roda de Historias',
      activityMetaPlace: 'Sala Verde',
      activityInterested: '5 interessados',
      activityInterestBadge: 'Tenho interesse',
      personName: 'Marina Silva',
      personBio: 'Educadora e contadora de historias',
      personTag1: 'permacultura',
      personTag2: 'historias',
      personTag3: 'horta',
      conversationName: 'Joao Ribeiro',
      conversationMessage: 'Vamos organizar a oficina de argila amanha?',
      composerPlaceholder: 'Compartilhar algo...',
      nowLabel: 'Acontecendo agora',
      nowTitle: 'Roda de Historias',
      topBarTitle: 'Agenda',
      topBarSub: 'Semana de 3 a 9 de marco',
      modeNormal: 'normal',
      modeMore: 'more',
      modeOff: 'off',
      toggleOn: 'On',
      toggleOff: 'Off',
      wobbleTap: 'Tap para wobble',
      wobbleText: 'motion-wobble-settle',
      pulseTap: 'Tap para pulse',
      pressHint: 'Segure para sentir a micro-compressao',
      dropdownOpen: 'Abrir dropdown',
      dropdownClose: 'Fechar',
      dropdownOptionA: 'Opcao A',
      dropdownOptionB: 'Opcao B',
      dropdownOptionC: 'Opcao C',
    },
    desc: {
      button: 'Primary (soil bg) e secondary (sand bg). Scale 0.98 no :active. Disabled: opacity 0.4.',
      input: 'Label em mono uppercase (section-label). Borda 1.5px sand, foco em soil.',
      avatar: 'Emoji circular sobre leaf-bg. Tamanhos 20-48px. Prop ring = borda verde (perfil proprio). Default: 🌱. Cada pessoa escolhe entre 32 emojis.',
      tag: 'Duas variantes: filled (soil escuro, texto claro) e outline (sand bg, ink text). Removivel com X. Nos cards de dominio, topicos usam um estilo in-context: mono 10px, sand bg, soil-mid text.',
      icon: 'icones SVG stroke-based, 24x24 viewBox. Usados em nav, badges, botoes, indicadores.',
      dropdown: 'Animacao dropdownReveal (opacity + translateY, 140ms). Color map semantico (leaf, clay, blue, red, gold, purple, sand). Suporta multi-select.',
      referenceChip: 'Pill de referencia a outro item. Verde suave (ref-bg/ref-fg) para atividades, pessoas, espacos. Marrom (sand/soil-mid) para topicos. Clicavel (navega).',
      syncIndicator: 'Dot verde (9px) com ripple organico (2 pseudo-elements, 9s/14s co-primos) no canto superior direito. Spinner de sync rotaciona a esquerda do dot. Tres estados de erro: "Desconectado" (badge clay), "Acesso perdido" (badge red), "Erro" (badge red). Painel expandivel mostra log de sync (max 30 entries).',
      topBar: 'Titulo em serif 26px/700 soil, letter-spacing -0.3px (22px no modo compact). Subtitulo opcional em 12px ink-muted. Slot direito para acoes. Padding 2px 24px 16px. Row flex com space-between, align flex-end.',
      nav: '5 tabs fixas na base: Rodas, Caderno, Agenda, Gente, Mapa. Icone 22px + label 11px. Icones inativos: opacity 0.32. Tab ativa: opacity 1, scale 1.06, soil color, 700 weight. Dot verde (leaf, 7px) em Gente quando ha mensagens nao-lidas. Min-height 72px, safe-area bottom.',
      backButton: 'Icone back (20px) + label em 13px ink-muted. Gap 6px. Padding 8px 20px 2px. Press: translateX(-1px) scale(0.99).',
      patternCard: 'Background white, borda 1px sand, radius 12-14px, padding 12-16px. Sem sombra (a sombra eh reservada para elementos flutuantes). Press feedback: scale(0.995) + shadow-inset no :active.',
      patternList: 'Items em lista usam border-bottom 1px sand como separador (nao gap). Padding 14-16px, gap 14px entre avatar e info. Press: scale(0.996) + bg fade pra --bg.',
      patternBadge: 'Overlines em mono 10px uppercase, ink-muted, letter-spacing 1.5px. Badges inline em mono 10px/700, coloridos por contexto (leaf para sucesso, red para urgencia, clay para privado).',
      patternRail: 'Background sand, radius-pill, padding 3px. Slider plate absoluto com shadow-sm, posicionado via JS (offsetLeft/offsetWidth). Transicao CSS no left (lens-slide 128ms), wobble no settle via key remount. Usado em DayPills, CadernoFilterBar scope, tabs de Gente/Mapa.',
      postFeed: 'Content-first. Topo: badge de tipo (icone 22x22 colorido, sem texto) + optional "editado" + badge "caderno pessoal". Corpo: texto 14px/relaxed, pre-wrap, break-word. Refs em feedRefPill (3px 9px, 10px, max 150px ellipsis). Tags separadas (sand/soil-mid). Footer: replyLink (chat 14px + count 12px) | feedAuthor (avatar 20px + name 12px/500 + time 11px). Borda left 3.5px colorida pelo tipo. Card: 14px radius, 14px 16px padding, 1px sand border, 8px margin-bottom. Press: scale(0.995) + bg fade.',
      postSocial: 'Avatar-first, usado em rodas. Header: avatar 26px + nome 13px/600 + time 11px + icone de tipo (margin-left auto, opacity 0.5). Refs ANTES do texto (flex wrap, gap 6px, margin-top 10px, margin-bottom 4px). Footer: replyLink | miniAvatars (18px, leaf-bg, 1.5px white border, sobrepostos -5px).',
      postReply: 'Versao minima para respostas em thread. Header: avatar 20px + nome 12px/600 ink + time 10px ink-light, gap 7px, margin-bottom 5px. Texto 13px/normal, pre-wrap. Radius 12px, padding 11px 14px, 1px sand border, 6px margin-bottom. Sem footer.',
      activityCard: 'Layout button: hora (mono 13px/700, 48px width, padding-top 14px) | timeline (.line 12px width, dot 7px sand-mid default / 10px red+shadow "now" / leaf "mine", connector 1.5px sand, margin-top 3px) | card (radius-md, 12px 16px padding, 1px sand, 6px margin-bottom). Titulo text-md/600/snug. Meta 12px ink-muted. Badge "Tenho interesse" leaf-bg 10px/600. Now: card red-bg + 1.5px red border. Past: opacity 0.35. Press: scale(0.992).',
      personCard: 'Button full-width. Avatar 44px | info (flex column gap 2px: nome 15px/600 ellipsis, bio 13px ink-muted ellipsis, tags flex-wrap gap 4px max-height 20px margin-top 2px) | chevron 20px/300 ink-light. Padding 14px 0 14px 14px. Border-bottom 1px sand. Tags: mono 10px, sand bg, soil-mid, 2px 7px padding, radius-sm. Press: scale(0.996) + bg fade.',
      conversationRow: 'Button full-width. Avatar 46px | info (flex column gap 4px: topLine flex space-between nome 15px/600 ellipsis + time 12px ink-light flex-shrink-0, lastMsg 14px ink-muted ellipsis com variante unread ink/600) | badge (min-width 22px, height 22px, radius 11px, leaf bg, white text, font-body 11px/700, padding 0 6px). Padding 16px 0 16px 14px. Border-bottom sand. Press: scale(0.996) + bg fade.',
      composer: 'Colapsado: button full-width, flex gap 10px, 12px 16px padding, white bg, 1.5px sand border, 14px radius. Placeholder 14px ink-light. Press: scale(0.995) + bg fade. Expandido (root): white bg, 14px radius, 1.5px soil border, 14px 16px padding. Topo-direita: toggle visibilidade (ref-bg ou clay-light, 3px 10px padding, 8px radius, 11px/500). Textarea sem borda, margin-bottom 36px. Actions: linkBtn (dashed sand-mid border, 11px ink-light) ou refSearch inline (ref-bg, ref-fg border). Bottom: type pills (4px 10px, 18px radius, 1.5px sand-mid border, 11px, ativo com cor do tipo e 600 weight) | cancelBtn 12px | submitBtn circular 34px soil. Reply: flex horizontal, link icon | textarea 24px radius | send 42px circular.',
      nowBanner: 'Wrap: red-bg, 10px radius, 1px rgba(191,78,58,0.13) border. Header button: flex gap 8px, 8px 14px padding. Dot 7px red com box-shadow 0 0 6px rgba. Label font-body 13px/700 red (nao mono, nao uppercase). Title 13px/600 ink, flex 1, ellipsis. Count badge: mono 10px/600, red texto, rgba red bg, 2px 7px padding. Chevron com rotate transition. Lista colapsavel com grid-template-rows 0fr→1fr. Items: white bg, pill radius, 9px 10px padding, width calc(100%-28px).',
      dayPills: 'Rail segmentado de 7 dias (3 antes + hoje + 3 depois). Slider highlight em clay-light com wobble no settle. Dia ativo: clay 700 weight. Hoje: barra verde (leaf-soft) na base. Weekdays em mono 10px uppercase acima ou abaixo.',
      upcoming: 'Banner sand-bg colapsavel que mostra ate 3 atividades proximas com time label (em 30 min, amanha). Auto-colapsa apos 2.5s com wobble. Day labels para atividades de outros dias.',
      interestToggle: 'Toggle estrela para marcar interesse. Star pulse animation ao ativar. Layout switch: circulo + knob que desliza. Leaf-bg quando ativo.',
      filterRow: 'Pills "Minha agenda" (leaf-bg quando ativo, check icon) + dropdown de espaco com icones. Count display quando filtros ativos.',
      cadernoFilterBar: 'Filtro multi-eixo colapsavel: scope rail (Tudo / Minhas atividades / Minhas rodas) com slide + wobble, type pills coloridas, busca overlay com picker de referencias. Frase natural clicavel resume filtros ativos. O scope slider eh a referencia de qualidade das animacoes (gold standard do wobble).',
      referencePicker: 'Resultados de busca agrupados por tipo (atividade, pessoa, roda, topico, espaco). Ate 5 items por grupo. Plus icon para adicionar, desabilitado se ja selecionado. Integrado inline no Composer.',
      bootstrapLoader: 'Tela de carregamento inicial com planta SVG que cresce (stem + 2 folhas + bud, animacao sequencial). Cards de boas-vindas rotativos (6 cards, 4.5s intervalo). Barra de progresso com gradiente (sand - clay - gold - leaf). Tagline: "tecnologia · agroecologia · comunidade".',
      motionMode: 'Normal: wobble 400ms, escalas ~5%. More: wobble 700ms, escalas ~13%. Off: tudo 1ms.',
      wobble: '5 etapas de deformacao scaleX/Y. Simula inercia elastica pos-movimento. Ativado via React key remount.',
      slideWobble: 'Gold-standard do CadernoFilterBar: highlight desliza (CSS transition lens-slide), wobble no settle via onTransitionEnd + key remount. ScopeSettle adiciona micro translateY.',
      starPulse: 'Scale ate --motion-pulse-scale (1.08 normal, 1.16 more). Ativado ao marcar interesse.',
      pressFeedback: 'Scale(0.995) + shadow-inset. Press-in 90ms, press-out 140ms. Em cards, botoes, list items.',
      dropdownReveal: 'Opacity 0-1 + translateY(-4px-0) em 140ms ease-out. Dropdowns, menus, paineis.',
    },
    labelsBySection: {
      button: 'Button',
      input: 'Input',
      avatar: 'Avatar',
      tag: 'Tag',
      icon: 'Icon',
      dropdown: 'Dropdown',
      referenceChip: 'ReferenceChip',
      syncIndicator: 'SyncIndicator',
      topBar: 'TopBar',
      nav: 'Nav (barra de navegacao)',
      backButton: 'BackButton',
      patternCard: 'Padrao: Card',
      patternList: 'Padrao: List row',
      patternBadge: 'Padrao: Badge / overline',
      patternRail: 'Padrao: Rail segmentado',
      postFeed: 'PostCard — variant "feed"',
      postSocial: 'PostCard — variant "social"',
      postReply: 'PostCard — reply',
      activityCard: 'ActivityCard',
      personCard: 'PersonCard',
      conversationRow: 'ConversationRow',
      composer: 'Composer',
      nowBanner: 'NowBanner',
      dayPills: 'DayPills',
      upcoming: 'ProximasBanner',
      interestToggle: 'InterestToggle',
      filterRow: 'FilterRow (Agenda)',
      cadernoFilterBar: 'CadernoFilterBar',
      referencePicker: 'ReferencePicker',
      bootstrapLoader: 'BootstrapLoader',
      motionMode: 'Modo de motion',
      durations: 'Duracoes',
      wobble: 'Wobble settle',
      slideWobble: 'Slide + Wobble (scope rail)',
      starPulse: 'Star pulse',
      pressFeedback: 'Press feedback',
      dropdownReveal: 'Dropdown reveal',
    },
  },
};
DESIGN_TEXT['en-US'] = DESIGN_TEXT['pt-BR'];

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

/* ══════════════════════════════════════════
   ═══  RODAS — 5 propostas de redesign  ═══
   ══════════════════════════════════════════ */

const RODAS_MOCK_MINE = [
  { id: 1, emoji: '🌿', title: 'Acampamento Geral', members: 42, pinned: true, tags: [], desc: 'Espaco aberto de todo o acampamento.' },
  { id: 2, emoji: '🎨', title: 'Atelie Criativo', members: 14, pinned: false, tags: ['arte', 'criatividade'], desc: 'Pinturas, esculturas e experimentos visuais.' },
  { id: 3, emoji: '🌱', title: 'Horta Comunitaria & Agroecologia Regenerativa', members: 9, pinned: false, tags: ['natureza', 'comida'], desc: 'Cultivo, compostagem e alimentacao consciente.' },
  { id: 4, emoji: '🎵', title: 'Ciranda Musical do Cerrado', members: 11, pinned: false, tags: ['musica'], desc: 'Instrumentos, ritmos e cantigas.' },
];

const RODAS_MOCK_EXPLORE = [
  { id: 5, emoji: '📖', title: 'Roda de Leitura', members: 7, tags: ['educacao'], desc: 'Historias compartilhadas e troca de livros.' },
  { id: 6, emoji: '🔭', title: 'Astronomia', members: 5, tags: ['ciencia', 'natureza'], desc: 'Observacao do ceu e conversas cosmicas.' },
  { id: 7, emoji: '🧶', title: 'Trabalhos Manuais', members: 8, tags: ['arte', 'artesanato'], desc: 'Trico, croche e tecidos naturais.' },
  { id: 8, emoji: '🏊', title: 'Aquaticos', members: 12, tags: ['corpo'], desc: 'Natacao, brincadeiras na agua.' },
];

/* Reusable phone frame with "Rodas" active tab */
const RodaPhoneFrame = ({ children, label }) => (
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
              fontFamily: 'var(--font-mono)', fontSize: 9, fontWeight: i === 3 ? 700 : 500,
              color: i === 3 ? 'var(--soil)' : 'var(--ink-light)', letterSpacing: 0.5, textTransform: 'uppercase',
            }}>{t}</span>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const RodaTopBar = () => (
  <div style={{ padding: '1px 20px 6px', flexShrink: 0 }}>
    <div style={{ fontFamily: 'var(--font-body)', fontSize: 22, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.15 }}>Rodas</div>
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>Conexoes do acampamento</div>
  </div>
);

const RodaSearch = () => (
  <div style={{ padding: '0 16px 8px', flexShrink: 0 }}>
    <div style={{
      padding: '8px 12px', background: 'var(--white)', borderRadius: 12,
      border: '1.5px solid var(--sand)', display: 'flex', alignItems: 'center', gap: 8,
    }}>
      <Icon name="search" size={14} color="var(--ink-light)" />
      <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-light)' }}>Buscar roda...</span>
    </div>
  </div>
);

const RodaSectionLabel = ({ children }) => (
  <div style={{
    fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5,
    textTransform: 'uppercase', color: 'var(--ink-light)', marginBottom: 6, paddingLeft: 2,
  }}>{children}</div>
);

const RodaTagChip = ({ name }) => (
  <span style={{
    fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--soil-mid)',
    background: 'var(--sand)', padding: '2px 6px', borderRadius: 6, whiteSpace: 'nowrap',
  }}>{name}</span>
);

const RodaMemberCount = ({ count, size = 10 }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
    <Icon name="people" size={size} color="var(--ink-light)" />
    <span style={{ fontFamily: 'var(--font-body)', fontSize: size, color: 'var(--ink-light)', fontWeight: 500 }}>{count}</span>
  </span>
);

/* ── Deterministic watercolor for roda emoji ── */
const RODA_PIGMENTS = [
  [74, 155, 85],    // leaf green
  [205, 145, 58],   // golden ochre
  [85, 135, 180],   // cobalt wash
  [195, 95, 68],    // terra rosa
  [155, 115, 175],  // lilac
  [48, 168, 140],   // viridian
  [180, 125, 55],   // raw sienna
  [192, 98, 118],   // coral
];

function rodaColor(emoji) {
  let h = 0;
  for (let i = 0; i < emoji.length; i++) h = ((h << 5) - h + emoji.charCodeAt(i)) | 0;
  const [r, g, b] = RODA_PIGMENTS[Math.abs(h) % RODA_PIGMENTS.length];
  return {
    bg: `rgba(${r},${g},${b},0.18)`,
    fg: `rgb(${Math.round(r * 0.62)},${Math.round(g * 0.62)},${Math.round(b * 0.62)})`,
    light: `rgba(${r},${g},${b},0.08)`,
  };
}

/* ════════════════════════════════════════════
   V-A  "Tiras Aquarela"
   Full-width watercolor strips matching agenda style.
   Each roda gets a tinted bg from its emoji.
   ════════════════════════════════════════════ */
const RodaVariantA = () => {
  const rc = (r) => rodaColor(r.emoji);
  return (
    <RodaPhoneFrame label="A — Tiras Aquarela">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        <RodaSectionLabel>Participando</RodaSectionLabel>
        {RODAS_MOCK_MINE.map(r => {
          const c = rc(r);
          return (
            <div key={r.id} style={{
              padding: '10px 14px', borderRadius: 12, background: c.bg,
              marginBottom: 6, ...(r.pinned ? { borderTop: '1.5px solid rgba(74,124,89,0.3)' } : {}),
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <span style={{ fontSize: 18 }}>{r.emoji}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--ink)', flex: 1 }}>{r.title}</span>
                <RodaMemberCount count={r.members} />
                {r.pinned && <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 9, color: c.fg, letterSpacing: 0.5,
                  background: `rgba(255,255,255,0.5)`, padding: '2px 5px', borderRadius: 3,
                }}>GERAL</span>}
              </div>
              {r.tags.length > 0 && (
                <div style={{ display: 'flex', gap: 4, marginLeft: 28 }}>
                  {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                </div>
              )}
            </div>
          );
        })}

        <div style={{ marginTop: 18 }}>
          <RodaSectionLabel>Explorar</RodaSectionLabel>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {RODAS_MOCK_EXPLORE.map(r => {
              const c = rc(r);
              return (
                <div key={r.id} style={{
                  flex: '1 1 calc(50% - 3px)', minWidth: 'calc(50% - 3px)',
                  padding: '10px 12px', borderRadius: 10, background: c.bg,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <span style={{ fontSize: 14 }}>{r.emoji}</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: 'var(--ink)', flex: 1, lineHeight: 1.25 }}>{r.title}</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-muted)', lineHeight: 1.3, marginBottom: 4, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{r.desc}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {r.tags.slice(0, 2).map(t => <RodaTagChip key={t} name={t} />)}
                    <span style={{ flex: 1 }} />
                    <RodaMemberCount count={r.members} size={9} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </RodaPhoneFrame>
  );
};

/* ════════════════════════════════════════════
   V-B  "Cards Editoriais"
   Large emoji centered, serif title, full-width cards.
   Magazine editorial feel, description always visible.
   ════════════════════════════════════════════ */
const RodaVariantB = () => (
  <RodaPhoneFrame label="B — Cards Editoriais">
    <RodaTopBar />
    <RodaSearch />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
      <RodaSectionLabel>Participando</RodaSectionLabel>
      {RODAS_MOCK_MINE.map(r => (
        <div key={r.id} style={{
          background: 'var(--white)', borderRadius: 14, padding: '16px 16px 12px',
          border: '1px solid var(--sand)', marginBottom: 8,
          borderLeft: r.pinned ? '3.5px solid var(--leaf)' : '1px solid var(--sand)',
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12, background: 'var(--sand)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0,
            }}>{r.emoji}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: 16, fontWeight: 700, color: 'var(--soil)', flex: 1 }}>{r.title}</span>
                {r.pinned && <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--leaf)', letterSpacing: 0.5,
                  background: 'var(--leaf-bg)', padding: '2px 6px', borderRadius: 4,
                }}>GERAL</span>}
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.4, marginBottom: 6 }}>{r.desc}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                <span style={{ flex: 1 }} />
                <RodaMemberCount count={r.members} />
              </div>
            </div>
          </div>
        </div>
      ))}

      <div style={{ marginTop: 18 }}>
        <RodaSectionLabel>Explorar</RodaSectionLabel>
        {RODAS_MOCK_EXPLORE.map(r => (
          <div key={r.id} style={{
            background: 'var(--white)', borderRadius: 14, padding: '14px 16px 12px',
            border: '1px solid var(--sand)', marginBottom: 8,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <span style={{ fontSize: 20 }}>{r.emoji}</span>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700, color: 'var(--soil)', flex: 1 }}>{r.title}</span>
              <RodaMemberCount count={r.members} />
            </div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.4, marginBottom: 6, marginLeft: 30 }}>{r.desc}</div>
            <div style={{ display: 'flex', gap: 4, marginLeft: 30 }}>
              {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  </RodaPhoneFrame>
);

/* ════════════════════════════════════════════
   V-C  "Grade Viva"
   All rodas (mine & explore) as 2-col grid of
   emoji-centered tiles with watercolor tint.
   ════════════════════════════════════════════ */
const RodaVariantC = () => {
  const rc = (r) => rodaColor(r.emoji);
  return (
    <RodaPhoneFrame label="C — Grade Viva">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        <RodaSectionLabel>Participando</RodaSectionLabel>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 18 }}>
          {RODAS_MOCK_MINE.map(r => {
            const c = rc(r);
            return (
              <div key={r.id} style={{
                background: c.bg, borderRadius: 14, padding: '14px 10px 10px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                position: 'relative',
                ...(r.pinned ? { border: '1.5px solid rgba(74,124,89,0.25)' } : {}),
              }}>
                {r.pinned && <span style={{
                  position: 'absolute', top: 6, right: 6,
                  fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--leaf)', letterSpacing: 0.5,
                  background: 'rgba(255,255,255,0.6)', padding: '1px 4px', borderRadius: 3,
                }}>GERAL</span>}
                <span style={{ fontSize: 28 }}>{r.emoji}</span>
                <span style={{
                  fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600,
                  color: 'var(--ink)', textAlign: 'center', lineHeight: 1.25,
                }}>{r.title}</span>
                <RodaMemberCount count={r.members} size={9} />
                {r.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', justifyContent: 'center' }}>
                    {r.tags.slice(0, 2).map(t => <RodaTagChip key={t} name={t} />)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <RodaSectionLabel>Explorar</RodaSectionLabel>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {RODAS_MOCK_EXPLORE.map(r => {
            const c = rc(r);
            return (
              <div key={r.id} style={{
                background: c.light, borderRadius: 14, padding: '14px 10px 10px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                border: '1px dashed var(--sand-mid)',
              }}>
                <span style={{ fontSize: 24 }}>{r.emoji}</span>
                <span style={{
                  fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 600,
                  color: 'var(--ink)', textAlign: 'center', lineHeight: 1.25,
                }}>{r.title}</span>
                <RodaMemberCount count={r.members} size={9} />
              </div>
            );
          })}
          <div style={{
            borderRadius: 14, padding: '14px 10px 10px',
            border: '2px dashed var(--sand-mid)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
          }}>
            <Icon name="plus" size={18} color="var(--ink-muted)" />
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)' }}>Nova roda</span>
          </div>
        </div>
      </div>
    </RodaPhoneFrame>
  );
};

/* ════════════════════════════════════════════
   V-D  "Constelacoes"
   Grouped by shared topic. Rodas clustered
   under topic headers, emphasizing discovery
   by interest rather than membership.
   ════════════════════════════════════════════ */
const RodaVariantD = () => {
  const all = [...RODAS_MOCK_MINE.map(r => ({ ...r, mine: true })), ...RODAS_MOCK_EXPLORE.map(r => ({ ...r, mine: false }))];
  const topicMap = {};
  all.forEach(r => {
    if (r.tags.length === 0) {
      (topicMap['geral'] = topicMap['geral'] || []).push(r);
    }
    r.tags.forEach(t => {
      (topicMap[t] = topicMap[t] || []).push(r);
    });
  });
  const topics = Object.entries(topicMap).sort((a, b) => b[1].length - a[1].length);

  return (
    <RodaPhoneFrame label="D — Constelacoes">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {topics.map(([topic, rodas]) => (
          <div key={topic} style={{ marginBottom: 16 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6,
            }}>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase',
                color: 'var(--soil-mid)', background: 'var(--sand)', padding: '3px 8px', borderRadius: 6,
              }}>{topic}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)' }}>{rodas.length}</span>
            </div>
            {rodas.map(r => (
              <div key={r.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 0', borderBottom: '1px solid var(--sand)',
              }}>
                <span style={{ fontSize: 16 }}>{r.emoji}</span>
                <span style={{
                  fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600,
                  color: 'var(--ink)', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>{r.title}</span>
                <RodaMemberCount count={r.members} size={9} />
                {r.mine && <span style={{
                  width: 5, height: 5, borderRadius: '50%', background: 'var(--leaf)', flexShrink: 0,
                }} />}
              </div>
            ))}
          </div>
        ))}
      </div>
    </RodaPhoneFrame>
  );
};

/* ════════════════════════════════════════════
   V-E  "Rio Continuo"
   No section headers. Single flowing stream.
   Mine rodas have green leaf border-left.
   Explore has dashed border. Minimal, content-first.
   ════════════════════════════════════════════ */
const RodaVariantE = () => {
  const all = [
    ...RODAS_MOCK_MINE.map(r => ({ ...r, mine: true })),
    ...RODAS_MOCK_EXPLORE.map(r => ({ ...r, mine: false })),
  ];
  return (
    <RodaPhoneFrame label="E — Rio Continuo">
      <RodaTopBar />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {/* Inline search as first item in the stream */}
        <div style={{
          padding: '8px 12px', background: 'var(--white)', borderRadius: 10,
          border: '1.5px solid var(--sand)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10,
        }}>
          <Icon name="search" size={14} color="var(--ink-light)" />
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-light)' }}>Buscar roda...</span>
        </div>

        {all.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              display: 'flex', gap: 12, padding: '12px 0',
              borderBottom: '1px solid var(--sand)',
            }}>
              {/* Left accent bar */}
              <div style={{
                width: 3, borderRadius: 2, flexShrink: 0, alignSelf: 'stretch',
                background: r.mine ? 'var(--leaf-soft)' : 'var(--sand-mid)',
                ...(r.mine ? {} : { backgroundImage: 'repeating-linear-gradient(0deg, var(--sand-mid), var(--sand-mid) 3px, transparent 3px, transparent 6px)' }),
              }} />
              <div style={{
                width: 38, height: 38, borderRadius: 10, background: c.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0,
              }}>{r.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--ink)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</span>
                  <RodaMemberCount count={r.members} />
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.3, marginBottom: 4, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical' }}>{r.desc}</div>
                {r.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 3 }}>
                    {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Nova roda at the end */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          padding: '16px 0', color: 'var(--ink-muted)',
        }}>
          <Icon name="plus" size={14} color="var(--ink-muted)" />
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500 }}>Nova roda</span>
        </div>
      </div>
    </RodaPhoneFrame>
  );
};

/* ════════════════════════════════════════════
   V-F  "Destaque + Fluxo"
   Pinned rodas as big watercolor hero cards.
   Regular mine + explore as a compact list below.
   Two visual weights: hero vs scannable.
   ════════════════════════════════════════════ */
const RodaVariantF = () => {
  const pinned = RODAS_MOCK_MINE.filter(r => r.pinned);
  const regular = RODAS_MOCK_MINE.filter(r => !r.pinned);
  return (
    <RodaPhoneFrame label="F — Destaque + Fluxo">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {/* Hero pinned cards — big watercolor */}
        {pinned.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              padding: '14px 16px', borderRadius: 14, background: c.bg,
              marginBottom: 8, borderTop: '1.5px solid rgba(74,124,89,0.3)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <span style={{ fontSize: 22 }}>{r.emoji}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 700, color: 'var(--ink)', flex: 1 }}>{r.title}</span>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 9, color: c.fg, letterSpacing: 0.5,
                  background: 'rgba(255,255,255,0.5)', padding: '2px 6px', borderRadius: 3,
                }}>GERAL</span>
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.4, marginLeft: 32, marginBottom: 4 }}>{r.desc}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 32 }}>
                <RodaMemberCount count={r.members} />
              </div>
            </div>
          );
        })}

        {/* Regular mine — compact list, no bg */}
        <RodaSectionLabel>Minhas rodas</RodaSectionLabel>
        {regular.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 0', borderBottom: '1px solid var(--sand)',
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 8, background: c.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0,
              }}>{r.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--ink)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</span>
                  <RodaMemberCount count={r.members} size={9} />
                </div>
                {r.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 3, marginTop: 3 }}>
                    {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                  </div>
                )}
              </div>
              <span style={{ fontSize: 12, color: 'var(--sand-mid)', flexShrink: 0 }}>›</span>
            </div>
          );
        })}

        {/* Explore — same compact list, lighter */}
        <div style={{ marginTop: 16 }}>
          <RodaSectionLabel>Explorar</RodaSectionLabel>
          {RODAS_MOCK_EXPLORE.map(r => {
            const c = rodaColor(r.emoji);
            return (
              <div key={r.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 0', borderBottom: '1px solid var(--sand)',
              }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 8, background: c.light,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0,
                  border: '1px dashed var(--sand-mid)',
                }}>{r.emoji}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{r.title}</span>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-light)', marginTop: 1 }}>{r.desc}</div>
                </div>
                <RodaMemberCount count={r.members} size={9} />
              </div>
            );
          })}
        </div>
      </div>
    </RodaPhoneFrame>
  );
};

/* ════════════════════════════════════════════
   V-G  "Tiras Minhas + Lista Explorar"
   Mine rodas as full watercolor strips with
   desc and tags. Explore as tight minimal list
   (just emoji + name + count). Clear hierarchy.
   ════════════════════════════════════════════ */
const RodaVariantG = () => (
  <RodaPhoneFrame label="G — Tiras + Lista">
    <RodaTopBar />
    <RodaSearch />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
      <RodaSectionLabel>Participando</RodaSectionLabel>
      {RODAS_MOCK_MINE.map(r => {
        const c = rodaColor(r.emoji);
        return (
          <div key={r.id} style={{
            padding: '10px 14px', borderRadius: 12, background: c.bg,
            marginBottom: 6, ...(r.pinned ? { borderTop: '1.5px solid rgba(74,124,89,0.3)' } : {}),
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 3 }}>
              <span style={{ fontSize: 18 }}>{r.emoji}</span>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--ink)', flex: 1 }}>{r.title}</span>
              <RodaMemberCount count={r.members} />
              {r.pinned && <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 9, color: c.fg, letterSpacing: 0.5,
                background: 'rgba(255,255,255,0.5)', padding: '2px 5px', borderRadius: 3,
              }}>GERAL</span>}
            </div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.3, marginLeft: 28, marginBottom: 3 }}>{r.desc}</div>
            {r.tags.length > 0 && (
              <div style={{ display: 'flex', gap: 3, marginLeft: 28 }}>
                {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
              </div>
            )}
          </div>
        );
      })}

      <div style={{ marginTop: 18 }}>
        <RodaSectionLabel>Explorar</RodaSectionLabel>
        {RODAS_MOCK_EXPLORE.map(r => (
          <div key={r.id} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '9px 0', borderBottom: '1px solid var(--sand)',
          }}>
            <span style={{ fontSize: 16 }}>{r.emoji}</span>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</span>
            {r.tags.length > 0 && (
              <div style={{ display: 'flex', gap: 3 }}>
                {r.tags.slice(0, 1).map(t => <RodaTagChip key={t} name={t} />)}
              </div>
            )}
            <RodaMemberCount count={r.members} size={9} />
            <span style={{ fontSize: 12, color: 'var(--sand-mid)' }}>›</span>
          </div>
        ))}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6, padding: '12px 0',
          borderBottom: '1px solid var(--sand)',
        }}>
          <Icon name="plus" size={14} color="var(--ink-muted)" />
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink-muted)', fontWeight: 500 }}>Nova roda</span>
        </div>
      </div>
    </div>
  </RodaPhoneFrame>
);

/* ════════════════════════════════════════════
   V-H  "Pílulas + Tiras"
   Pinned as a horizontal scroll row of compact
   watercolor pills (like ProximasBanner).
   Regular mine as watercolor strips.
   Explore as minimal list.
   ════════════════════════════════════════════ */
const RodaVariantH = () => (
  <RodaPhoneFrame label="H — Pilulas + Tiras">
    <RodaTopBar />
    <RodaSearch />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 0 14px' }}>
      {/* Horizontal scroll pills for pinned */}
      <div style={{
        display: 'flex', gap: 8, overflowX: 'auto', padding: '0 16px 10px',
        flexShrink: 0,
      }}>
        {RODAS_MOCK_MINE.filter(r => r.pinned).map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 14px 8px 10px', borderRadius: 10, background: c.bg,
              flexShrink: 0, borderTop: '1.5px solid rgba(74,124,89,0.25)',
            }}>
              <span style={{ fontSize: 16 }}>{r.emoji}</span>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)', whiteSpace: 'nowrap' }}>{r.title}</span>
              <RodaMemberCount count={r.members} size={9} />
            </div>
          );
        })}
      </div>

      {/* Regular mine — watercolor strips */}
      <div style={{ padding: '0 16px' }}>
        <RodaSectionLabel>Minhas rodas</RodaSectionLabel>
        {RODAS_MOCK_MINE.filter(r => !r.pinned).map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              padding: '10px 14px', borderRadius: 12, background: c.bg, marginBottom: 6,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 3 }}>
                <span style={{ fontSize: 18 }}>{r.emoji}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--ink)', flex: 1 }}>{r.title}</span>
                <RodaMemberCount count={r.members} />
              </div>
              {r.tags.length > 0 && (
                <div style={{ display: 'flex', gap: 3, marginLeft: 28 }}>
                  {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                </div>
              )}
            </div>
          );
        })}

        {/* Explore — minimal list */}
        <div style={{ marginTop: 16 }}>
          <RodaSectionLabel>Explorar</RodaSectionLabel>
          {RODAS_MOCK_EXPLORE.map(r => (
            <div key={r.id} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 0', borderBottom: '1px solid var(--sand)',
            }}>
              <span style={{ fontSize: 16 }}>{r.emoji}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{r.title}</span>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-light)', marginTop: 1 }}>{r.desc}</div>
              </div>
              <RodaMemberCount count={r.members} size={9} />
            </div>
          ))}
        </div>
      </div>
    </div>
  </RodaPhoneFrame>
);

/* ════════════════════════════════════════════
   V-I  "Aquarela Compacta"
   All items as single-line watercolor strips.
   No descriptions. Dense but warm. Emoji + title
   + tags inline + count. Like agenda compact pills
   applied vertically.
   ════════════════════════════════════════════ */
const RodaVariantI = () => {
  const all = [
    ...RODAS_MOCK_MINE.map(r => ({ ...r, mine: true })),
    ...RODAS_MOCK_EXPLORE.map(r => ({ ...r, mine: false })),
  ];
  return (
    <RodaPhoneFrame label="I — Aquarela Compacta">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {all.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 12px', borderRadius: 10, marginBottom: 4,
              background: r.mine ? c.bg : c.light,
              ...(r.mine ? {} : { border: '1px dashed var(--sand-mid)' }),
            }}>
              <span style={{ fontSize: 16 }}>{r.emoji}</span>
              <span style={{
                fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600,
                color: 'var(--ink)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>{r.title}</span>
              {r.tags.slice(0, 1).map(t => <RodaTagChip key={t} name={t} />)}
              <RodaMemberCount count={r.members} size={9} />
              {r.mine && <span style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--leaf)', flexShrink: 0 }} />}
            </div>
          );
        })}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          padding: '12px 0', color: 'var(--ink-muted)',
        }}>
          <Icon name="plus" size={14} color="var(--ink-muted)" />
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500 }}>Nova roda</span>
        </div>
      </div>
    </RodaPhoneFrame>
  );
};

/* ════════════════════════════════════════════
   V-J  "Tiras Empilhadas"
   Mine as stacked watercolor cards with left
   accent bar (subtle, integrated). Explore as
   a 2-col watercolor grid below. Combines the
   warmth of A with the accent-bar signal of E.
   ════════════════════════════════════════════ */
const RodaVariantJ = () => (
  <RodaPhoneFrame label="J — Tiras Empilhadas">
    <RodaTopBar />
    <RodaSearch />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
      <RodaSectionLabel>Participando</RodaSectionLabel>
      {RODAS_MOCK_MINE.map(r => {
        const c = rodaColor(r.emoji);
        return (
          <div key={r.id} style={{ display: 'flex', gap: 0, marginBottom: 6 }}>
            <div style={{
              width: 3, borderRadius: '3px 0 0 3px', flexShrink: 0,
              background: r.pinned ? 'var(--leaf)' : 'var(--leaf-soft)',
            }} />
            <div style={{
              flex: 1, padding: '10px 14px', borderRadius: '0 12px 12px 0', background: c.bg,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 3 }}>
                <span style={{ fontSize: 18 }}>{r.emoji}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--ink)', flex: 1 }}>{r.title}</span>
                <RodaMemberCount count={r.members} />
                {r.pinned && <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 9, color: c.fg, letterSpacing: 0.5,
                  background: 'rgba(255,255,255,0.5)', padding: '2px 5px', borderRadius: 3,
                }}>GERAL</span>}
              </div>
              {r.tags.length > 0 && (
                <div style={{ display: 'flex', gap: 3, marginLeft: 28 }}>
                  {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                </div>
              )}
            </div>
          </div>
        );
      })}

      <div style={{ marginTop: 18 }}>
        <RodaSectionLabel>Explorar</RodaSectionLabel>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {RODAS_MOCK_EXPLORE.map(r => {
            const c = rodaColor(r.emoji);
            return (
              <div key={r.id} style={{
                flex: '1 1 calc(50% - 3px)', minWidth: 'calc(50% - 3px)',
                padding: '10px 12px', borderRadius: 10, background: c.light,
                border: '1px dashed var(--sand-mid)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                  <span style={{ fontSize: 14 }}>{r.emoji}</span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: 'var(--ink)', flex: 1, lineHeight: 1.25 }}>{r.title}</span>
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-muted)', lineHeight: 1.3, marginBottom: 3, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{r.desc}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  {r.tags.slice(0, 1).map(t => <RodaTagChip key={t} name={t} />)}
                  <span style={{ flex: 1 }} />
                  <RodaMemberCount count={r.members} size={9} />
                </div>
              </div>
            );
          })}
          <div style={{
            flex: '1 1 calc(50% - 3px)', minWidth: 'calc(50% - 3px)',
            borderRadius: 10, padding: '10px 12px',
            border: '2px dashed var(--sand-mid)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 60,
          }}>
            <Icon name="plus" size={16} color="var(--ink-muted)" />
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)' }}>Nova roda</span>
          </div>
        </div>
      </div>
    </div>
  </RodaPhoneFrame>
);

/* ════════════════════════════════════════════════
   ROUND 3 — 5 variações da F (Destaque + Fluxo)
   Tom: revista amigável, não infantil. Serif para
   títulos, espaçamento editorial, hierarquia clara.
   ════════════════════════════════════════════════ */

/* Shared: hero card for pinned (used by all F variants) */
const FHeroCard = ({ r, variant }) => {
  const c = rodaColor(r.emoji);
  /* V1/V3: white card editorial. V2/V4/V5: watercolor */
  const isWhite = variant === '1' || variant === '3';
  return (
    <div style={{
      padding: '16px 18px 14px', borderRadius: 16, marginBottom: 10,
      background: isWhite ? 'var(--white)' : c.bg,
      ...(isWhite ? { border: '1px solid var(--sand)', borderLeft: `3px solid ${c.fg}` } : {}),
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: isWhite ? c.bg : 'rgba(255,255,255,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0,
        }}>{r.emoji}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 700, color: 'var(--soil)', lineHeight: 1.2 }}>{r.title}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: isWhite ? c.fg : 'var(--ink-muted)', letterSpacing: 0.5, marginTop: 2 }}>
            {r.members} participantes
          </div>
        </div>
      </div>
      <div style={{
        fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-muted)',
        lineHeight: 1.5, fontStyle: 'italic', marginLeft: 56,
      }}>{r.desc}</div>
    </div>
  );
};

/* ── F1: "Revista Clássica"
   White hero with color accent. Mine as list.
   Explore as 2-col white cards with serif titles.
   Clean, sophisticated editorial spacing. ── */
const RodaVariantF1 = () => {
  const pinned = RODAS_MOCK_MINE.filter(r => r.pinned);
  const regular = RODAS_MOCK_MINE.filter(r => !r.pinned);
  return (
    <RodaPhoneFrame label="F1 — Revista Classica">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {pinned.map(r => <FHeroCard key={r.id} r={r} variant="1" />)}

        <RodaSectionLabel>Minhas rodas</RodaSectionLabel>
        {regular.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 0', borderBottom: '1px solid var(--sand)',
            }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10, background: c.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, flexShrink: 0,
              }}>{r.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700, color: 'var(--soil)' }}>{r.title}</span>
                {r.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 3, marginTop: 3 }}>
                    {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                  </div>
                )}
              </div>
              <RodaMemberCount count={r.members} size={9} />
            </div>
          );
        })}

        <div style={{ marginTop: 20 }}>
          <RodaSectionLabel>Explorar</RodaSectionLabel>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {RODAS_MOCK_EXPLORE.map(r => {
              const c = rodaColor(r.emoji);
              return (
                <div key={r.id} style={{
                  background: 'var(--white)', borderRadius: 14, padding: '14px 12px 10px',
                  border: '1px solid var(--sand)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <span style={{ fontSize: 16 }}>{r.emoji}</span>
                    <span style={{ fontFamily: 'var(--font-serif)', fontSize: 13, fontWeight: 700, color: 'var(--soil)', flex: 1, lineHeight: 1.2 }}>{r.title}</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-muted)', lineHeight: 1.4, marginBottom: 6, fontStyle: 'italic', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{r.desc}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    {r.tags.slice(0, 1).map(t => <RodaTagChip key={t} name={t} />)}
                    <span style={{ flex: 1 }} />
                    <RodaMemberCount count={r.members} size={9} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </RodaPhoneFrame>
  );
};

/* ── F2: "Destaque + Grade Aquarela"
   Watercolor hero. Mine as list.
   Explore as 2-col watercolor grid (not white).
   Warmer explore, the whole page feels cohesive. ── */
const RodaVariantF2 = () => {
  const pinned = RODAS_MOCK_MINE.filter(r => r.pinned);
  const regular = RODAS_MOCK_MINE.filter(r => !r.pinned);
  return (
    <RodaPhoneFrame label="F2 — Destaque + Grade">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {pinned.map(r => <FHeroCard key={r.id} r={r} variant="2" />)}

        <RodaSectionLabel>Minhas rodas</RodaSectionLabel>
        {regular.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '11px 0', borderBottom: '1px solid var(--sand)',
            }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10, background: c.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, flexShrink: 0,
              }}>{r.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700, color: 'var(--soil)' }}>{r.title}</span>
                {r.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 3, marginTop: 3 }}>
                    {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                  </div>
                )}
              </div>
              <RodaMemberCount count={r.members} size={9} />
            </div>
          );
        })}

        <div style={{ marginTop: 20 }}>
          <RodaSectionLabel>Explorar</RodaSectionLabel>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {RODAS_MOCK_EXPLORE.map(r => {
              const c = rodaColor(r.emoji);
              return (
                <div key={r.id} style={{
                  background: c.bg, borderRadius: 14, padding: '14px 12px 10px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <span style={{ fontSize: 16 }}>{r.emoji}</span>
                    <span style={{ fontFamily: 'var(--font-serif)', fontSize: 13, fontWeight: 700, color: 'var(--soil)', flex: 1, lineHeight: 1.2 }}>{r.title}</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-muted)', lineHeight: 1.4, marginBottom: 6, fontStyle: 'italic', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{r.desc}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    {r.tags.slice(0, 1).map(t => (
                      <span key={t} style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: c.fg, letterSpacing: 0.3 }}>{t}</span>
                    ))}
                    <span style={{ flex: 1 }} />
                    <RodaMemberCount count={r.members} size={9} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </RodaPhoneFrame>
  );
};

/* ── F3: "Capa + Índice"
   White hero very large (cover). Mine as tight
   "table of contents" — no emoji container, raw
   emoji + serif name + right-aligned count.
   Explore as full-width cards with desc. Most editorial. ── */
const RodaVariantF3 = () => {
  const pinned = RODAS_MOCK_MINE.filter(r => r.pinned);
  const regular = RODAS_MOCK_MINE.filter(r => !r.pinned);
  return (
    <RodaPhoneFrame label="F3 — Capa + Indice">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {pinned.map(r => <FHeroCard key={r.id} r={r} variant="3" />)}

        {/* Table of contents style */}
        <div style={{ marginBottom: 20 }}>
          {regular.map(r => (
            <div key={r.id} style={{
              display: 'flex', alignItems: 'baseline', gap: 8,
              padding: '10px 0', borderBottom: '1px solid var(--sand)',
            }}>
              <span style={{ fontSize: 15 }}>{r.emoji}</span>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700, color: 'var(--soil)', flex: 1 }}>{r.title}</span>
              {r.tags.length > 0 && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', letterSpacing: 0.3 }}>
                  {r.tags.join(' · ')}
                </span>
              )}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)', flexShrink: 0 }}>{r.members}</span>
            </div>
          ))}
        </div>

        <RodaSectionLabel>Explorar</RodaSectionLabel>
        {RODAS_MOCK_EXPLORE.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              background: 'var(--white)', borderRadius: 14, padding: '14px 16px 12px',
              border: '1px solid var(--sand)', marginBottom: 8, borderLeft: `3px solid ${c.fg}`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <span style={{ fontSize: 18 }}>{r.emoji}</span>
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700, color: 'var(--soil)', flex: 1 }}>{r.title}</span>
                <RodaMemberCount count={r.members} />
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.5, fontStyle: 'italic', marginLeft: 28 }}>{r.desc}</div>
              {r.tags.length > 0 && (
                <div style={{ display: 'flex', gap: 3, marginTop: 6, marginLeft: 28 }}>
                  {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </RodaPhoneFrame>
  );
};

/* ── F4: "Destaque + Mosaico"
   Watercolor hero. Mine as 2-col compact watercolor
   tiles (emoji + serif title). Explore as list with
   desc. Grid for mine = visual, list for explore = readable. ── */
const RodaVariantF4 = () => {
  const pinned = RODAS_MOCK_MINE.filter(r => r.pinned);
  const regular = RODAS_MOCK_MINE.filter(r => !r.pinned);
  return (
    <RodaPhoneFrame label="F4 — Destaque + Mosaico">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {pinned.map(r => <FHeroCard key={r.id} r={r} variant="4" />)}

        <RodaSectionLabel>Minhas rodas</RodaSectionLabel>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 20 }}>
          {regular.map(r => {
            const c = rodaColor(r.emoji);
            return (
              <div key={r.id} style={{
                background: c.bg, borderRadius: 14, padding: '14px 12px 10px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 20 }}>{r.emoji}</span>
                  <RodaMemberCount count={r.members} size={9} />
                </div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 14, fontWeight: 700, color: 'var(--soil)', lineHeight: 1.25, marginBottom: 4 }}>{r.title}</div>
                {r.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                    {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <RodaSectionLabel>Explorar</RodaSectionLabel>
        {RODAS_MOCK_EXPLORE.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              display: 'flex', alignItems: 'flex-start', gap: 10,
              padding: '11px 0', borderBottom: '1px solid var(--sand)',
            }}>
              <div style={{
                width: 34, height: 34, borderRadius: 8, background: c.light,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0,
              }}>{r.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontFamily: 'var(--font-serif)', fontSize: 14, fontWeight: 700, color: 'var(--soil)', flex: 1 }}>{r.title}</span>
                  <RodaMemberCount count={r.members} size={9} />
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.4, fontStyle: 'italic', marginTop: 2 }}>{r.desc}</div>
              </div>
            </div>
          );
        })}
      </div>
    </RodaPhoneFrame>
  );
};

/* ── F5: "Editorial Aberto"
   Watercolor hero. Mine as medium white cards with
   desc + border-left accent. Explore as horizontal
   scroll pills. Most spacious, open magazine layout. ── */
const RodaVariantF5 = () => {
  const pinned = RODAS_MOCK_MINE.filter(r => r.pinned);
  const regular = RODAS_MOCK_MINE.filter(r => !r.pinned);
  return (
    <RodaPhoneFrame label="F5 — Editorial Aberto">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {pinned.map(r => <FHeroCard key={r.id} r={r} variant="5" />)}

        <RodaSectionLabel>Minhas rodas</RodaSectionLabel>
        {regular.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              background: 'var(--white)', borderRadius: 14, padding: '14px 16px 12px',
              border: '1px solid var(--sand)', borderLeft: `3px solid ${c.fg}`,
              marginBottom: 8,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <span style={{ fontSize: 18 }}>{r.emoji}</span>
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700, color: 'var(--soil)', flex: 1 }}>{r.title}</span>
                <RodaMemberCount count={r.members} />
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.5, fontStyle: 'italic', marginLeft: 28, marginBottom: 6 }}>{r.desc}</div>
              {r.tags.length > 0 && (
                <div style={{ display: 'flex', gap: 3, marginLeft: 28 }}>
                  {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                </div>
              )}
            </div>
          );
        })}

        <div style={{ marginTop: 20 }}>
          <RodaSectionLabel>Explorar</RodaSectionLabel>
          {/* Horizontal scroll pills */}
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
            {RODAS_MOCK_EXPLORE.map(r => {
              const c = rodaColor(r.emoji);
              return (
                <div key={r.id} style={{
                  flexShrink: 0, width: 150, padding: '12px 12px 10px',
                  background: 'var(--white)', borderRadius: 14, border: '1px solid var(--sand)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <span style={{ fontSize: 16 }}>{r.emoji}</span>
                    <RodaMemberCount count={r.members} size={9} />
                  </div>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: 13, fontWeight: 700, color: 'var(--soil)', lineHeight: 1.25, marginBottom: 4 }}>{r.title}</div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-muted)', lineHeight: 1.3, fontStyle: 'italic', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{r.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </RodaPhoneFrame>
  );
};

/* ════════════════════════════════════════════════
   ROUND 4 — 3 retoques finais da F4
   Mesma estrutura: hero pinned + grid mine + lista explore
   Foco: legibilidade dos labels, elegância editorial,
   tom amigável sem infantilizar.
   ════════════════════════════════════════════════ */

/* ── F4a: "Refinada"
   Section labels em body (não mono uppercase).
   Desc sem itálico — tom mais direto e confiante.
   Grid tiles com título antes do emoji. Espaçamento
   generoso. Count por extenso ("9 pessoas"). ── */
const RodaVariantF4a = () => {
  const pinned = RODAS_MOCK_MINE.filter(r => r.pinned);
  const regular = RODAS_MOCK_MINE.filter(r => !r.pinned);
  return (
    <RodaPhoneFrame label="F4a — Refinada">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {/* Hero */}
        {pinned.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              padding: '16px 18px 14px', borderRadius: 16, marginBottom: 12, background: c.bg,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <div style={{
                  width: 42, height: 42, borderRadius: 12, background: 'rgba(255,255,255,0.35)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0,
                }}>{r.emoji}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: 17, fontWeight: 700, color: 'var(--soil)', lineHeight: 1.2 }}>{r.title}</div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>
                    {r.members} pessoas
                  </div>
                </div>
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-soft)', lineHeight: 1.5, marginLeft: 54 }}>{r.desc}</div>
            </div>
          );
        })}

        {/* Section label — body, warm, readable */}
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink-soft)', marginBottom: 8 }}>
          Minhas rodas
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 22 }}>
          {regular.map(r => {
            const c = rodaColor(r.emoji);
            return (
              <div key={r.id} style={{ background: c.bg, borderRadius: 14, padding: '12px 12px 10px' }}>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 14, fontWeight: 700, color: 'var(--soil)', lineHeight: 1.3, marginBottom: 6 }}>{r.title}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <span style={{ fontSize: 18 }}>{r.emoji}</span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-muted)' }}>{r.members} pessoas</span>
                </div>
                {r.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                    {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink-soft)', marginBottom: 8 }}>
          Explorar
        </div>
        {RODAS_MOCK_EXPLORE.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              display: 'flex', alignItems: 'flex-start', gap: 12,
              padding: '12px 0', borderBottom: '1px solid var(--sand)',
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10, background: c.light,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0,
              }}>{r.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontFamily: 'var(--font-serif)', fontSize: 14, fontWeight: 700, color: 'var(--soil)', flex: 1 }}>{r.title}</span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-light)', flexShrink: 0 }}>{r.members}</span>
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.4, marginTop: 2 }}>{r.desc}</div>
                {r.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 3, marginTop: 4 }}>
                    {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </RodaPhoneFrame>
  );
};

/* ── F4b: "Tipográfica"
   Serif nos section labels (como cabeçalho de revista).
   Fio fino abaixo do label. Grid tiles com emoji à
   esquerda do título (inline). Explore com tags.
   Hierarquia toda feita por tipografia. ── */
const RodaVariantF4b = () => {
  const pinned = RODAS_MOCK_MINE.filter(r => r.pinned);
  const regular = RODAS_MOCK_MINE.filter(r => !r.pinned);
  return (
    <RodaPhoneFrame label="F4b — Tipografica">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {/* Hero */}
        {pinned.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              padding: '16px 18px 14px', borderRadius: 16, marginBottom: 12, background: c.bg,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12, background: 'rgba(255,255,255,0.35)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0,
                }}>{r.emoji}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 700, color: 'var(--soil)', lineHeight: 1.2 }}>{r.title}</div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>
                    {r.members} participantes
                  </div>
                </div>
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-soft)', lineHeight: 1.5, marginLeft: 56 }}>{r.desc}</div>
            </div>
          );
        })}

        {/* Section label — serif, editorial */}
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700, color: 'var(--soil)', marginBottom: 4 }}>
          Minhas rodas
        </div>
        <div style={{ height: 1, background: 'var(--sand)', marginBottom: 10 }} />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 22 }}>
          {regular.map(r => {
            const c = rodaColor(r.emoji);
            return (
              <div key={r.id} style={{ background: c.bg, borderRadius: 14, padding: '12px 12px 10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 18 }}>{r.emoji}</span>
                  <span style={{ fontFamily: 'var(--font-serif)', fontSize: 14, fontWeight: 700, color: 'var(--soil)', flex: 1, lineHeight: 1.25 }}>{r.title}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 26 }}>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-muted)' }}>{r.members}</span>
                  {r.tags.length > 0 && (
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-light)' }}>
                      · {r.tags.join(', ')}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700, color: 'var(--soil)', marginBottom: 4 }}>
          Explorar
        </div>
        <div style={{ height: 1, background: 'var(--sand)', marginBottom: 10 }} />

        {RODAS_MOCK_EXPLORE.map(r => {
          const c = rodaColor(r.emoji);
          return (
            <div key={r.id} style={{
              display: 'flex', alignItems: 'flex-start', gap: 12,
              padding: '12px 0', borderBottom: '1px solid var(--sand)',
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10, background: c.light,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0,
              }}>{r.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontFamily: 'var(--font-serif)', fontSize: 14, fontWeight: 700, color: 'var(--soil)', flex: 1 }}>{r.title}</span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-light)', flexShrink: 0 }}>{r.members}</span>
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.4, marginTop: 2 }}>{r.desc}</div>
                {r.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 3, marginTop: 4 }}>
                    {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </RodaPhoneFrame>
  );
};

/* ════════════════════════════════════════════════
   ROUND 5 — 3 retoques do grid card da F4c
   Mesmo hero, mesmos labels, mesmo explore.
   Só o card do grid "Minhas rodas" muda.
   ════════════════════════════════════════════════ */

/* Shared parts: hero, label, explore (identical in all 3) */
const F4FinalHero = ({ r }) => {
  const c = rodaColor(r.emoji);
  return (
    <div style={{
      padding: '14px 16px 12px', borderRadius: 14, marginBottom: 10, background: c.bg,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0,
        }}>{r.emoji}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 16, fontWeight: 700, color: 'var(--soil)', lineHeight: 1.2 }}>{r.title}</div>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>
            {r.members} participantes
          </div>
        </div>
      </div>
      <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-soft)', lineHeight: 1.35, marginLeft: 46 }}>{r.desc}</div>
    </div>
  );
};

const F4FinalLabel = ({ children }) => (
  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: 'var(--ink-soft)', marginBottom: 8, letterSpacing: 0.3 }}>
    {children}
  </div>
);

const F4FinalExplore = () => (
  <>
    <F4FinalLabel>Explorar</F4FinalLabel>
    {RODAS_MOCK_EXPLORE.map(r => {
      const c = rodaColor(r.emoji);
      return (
        <div key={r.id} style={{
          display: 'flex', alignItems: 'flex-start', gap: 12,
          padding: '12px 0', borderBottom: '1px solid var(--sand)',
        }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10, background: c.light,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, flexShrink: 0,
          }}>{r.emoji}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: 14, fontWeight: 700, color: 'var(--soil)', flex: 1 }}>{r.title}</span>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-light)', flexShrink: 0 }}>{r.members}</span>
            </div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.4, marginTop: 2 }}>{r.desc}</div>
            {r.tags.length > 0 && (
              <div style={{ display: 'flex', gap: 3, marginTop: 4 }}>
                {r.tags.map(t => <RodaTagChip key={t} name={t} />)}
              </div>
            )}
          </div>
        </div>
      );
    })}
  </>
);

/* ── V1: "Linha única"
   Emoji+título top. Count e tags juntos numa
   única linha de texto corrido embaixo.
   "9 · arte, criatividade" — sem pills, sem quebra. ── */
const RodaFinal1 = () => {
  const pinned = RODAS_MOCK_MINE.filter(r => r.pinned);
  const regular = RODAS_MOCK_MINE.filter(r => !r.pinned);
  return (
    <RodaPhoneFrame label="V1 — Linha unica">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {pinned.map(r => <F4FinalHero key={r.id} r={r} />)}
        <F4FinalLabel>Minhas rodas</F4FinalLabel>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 22 }}>
          {regular.map(r => {
            const c = rodaColor(r.emoji);
            return (
              <div key={r.id} style={{ background: c.bg, borderRadius: 8, padding: '14px 14px 12px', position: 'relative', overflow: 'visible', minHeight: 72, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                <span style={{ position: 'absolute', bottom: -9, left: '50%', transform: 'translateX(-50%)', fontSize: 13, opacity: 0.5 }}>{r.emoji}</span>
                <span style={{
                  fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700, fontStyle: 'italic',
                  color: 'var(--soil)', lineHeight: 1.35, position: 'relative',
                  display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                }}>{r.title}</span>
              </div>
            );
          })}
        </div>
        <F4FinalExplore />
      </div>
    </RodaPhoneFrame>
  );
};

/* ── V2: "Rodapé integrado"
   Emoji+título top. Rodapé com count à esquerda
   e tags à direita, tudo na mesma linha.
   Aproveitamento horizontal, sem empilhar. ── */
const RodaFinal2 = () => {
  const pinned = RODAS_MOCK_MINE.filter(r => r.pinned);
  const regular = RODAS_MOCK_MINE.filter(r => !r.pinned);
  return (
    <RodaPhoneFrame label="V2 — Rodape integrado">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {pinned.map(r => <F4FinalHero key={r.id} r={r} />)}
        <F4FinalLabel>Minhas rodas</F4FinalLabel>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 22 }}>
          {regular.map(r => {
            const c = rodaColor(r.emoji);
            return (
              <div key={r.id} style={{ background: c.bg, borderRadius: 8, padding: '16px 14px 14px', position: 'relative', overflow: 'visible', minHeight: 72, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                <span style={{ position: 'absolute', bottom: -9, left: '50%', transform: 'translateX(-50%)', fontSize: 13, opacity: 0.5 }}>{r.emoji}</span>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700,
                  color: 'var(--soil)', lineHeight: 1.4, position: 'relative',
                  display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                }}>{r.title}</span>
              </div>
            );
          })}
        </div>
        <F4FinalExplore />
      </div>
    </RodaPhoneFrame>
  );
};

/* ── V3: "Compacto denso"
   Title em cima (sem emoji ao lado). Embaixo: emoji
   pequeno + count + tags numa faixa horizontal.
   O título respira, os metadados ficam compactos. ── */
const RodaFinal3 = () => {
  const pinned = RODAS_MOCK_MINE.filter(r => r.pinned);
  const regular = RODAS_MOCK_MINE.filter(r => !r.pinned);
  return (
    <RodaPhoneFrame label="V3 — Compacto denso">
      <RodaTopBar />
      <RodaSearch />
      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
        {pinned.map(r => <F4FinalHero key={r.id} r={r} />)}
        <F4FinalLabel>Minhas rodas</F4FinalLabel>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 22 }}>
          {regular.map(r => {
            const c = rodaColor(r.emoji);
            return (
              <div key={r.id} style={{ background: c.bg, borderRadius: 8, padding: '16px 14px 14px', position: 'relative', overflow: 'visible', minHeight: 72, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                <span style={{ position: 'absolute', bottom: -9, left: '50%', transform: 'translateX(-50%)', fontSize: 13, opacity: 0.5 }}>{r.emoji}</span>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: 'var(--soil)',
                  lineHeight: 1.4, letterSpacing: 0.2, position: 'relative',
                  display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                }}>{r.title}</span>
              </div>
            );
          })}
        </div>
        <F4FinalExplore />
      </div>
    </RodaPhoneFrame>
  );
};

/* ── Type Selector Variations ── */

function TypeSelectorVariations() {
  const [type1, setType1] = useState('note');
  const [type2, setType2] = useState('note');
  const [type3, setType3] = useState('note');
  const [expanded3, setExpanded3] = useState(false);
  const [type4, setType4] = useState('note');
  const [expanded4, setExpanded4] = useState(false);
  const [type5, setType5] = useState('note');
  const [type6, setType6] = useState('note');
  const [expanded6, setExpanded6] = useState(false);

  const active3 = POST_TYPES.find(t => t.key === type3) || POST_TYPES[0];
  const active4 = POST_TYPES.find(t => t.key === type4) || POST_TYPES[0];
  const active6 = POST_TYPES.find(t => t.key === type6) || POST_TYPES[0];

  return (
    <div className={css.tsGrid}>
      {/* V1 — Segmented: todos com label, ativo colorido */}
      <div className={css.tsVariation}>
        <div className={css.tsVariationTitle}>V1 — Segmented com labels</div>
        <div className={css.tsVariationDesc}>
          Segmented control onde TODOS mostram icone + label sempre.
          Ativo ganha fundo colorido + borda. Inativos ficam neutros.
          Mais legivel pra quem nao conhece os icones.
        </div>
        <div className={css.tsDemo}>
          <div className={css.tsSegmented}>
            {POST_TYPES.map(t => {
              const active = t.key === type1;
              return (
                <button
                  key={t.key}
                  className={`${css.tsSegment} ${active ? css.tsSegmentActive : ''}`}
                  style={active ? { color: t.color, background: t.bg, borderColor: t.color } : undefined}
                  onClick={() => setType1(t.key)}
                >
                  <Icon name={t.icon} size={11} color={active ? t.color : 'var(--ink-light)'} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* V2 — Segmented: icone-only, label flutuante */}
      <div className={css.tsVariation}>
        <div className={css.tsVariationTitle}>V2 — Segmented icones + label externo</div>
        <div className={css.tsVariationDesc}>
          Segmented so com icones (ultra-compacto). Ativo ganha fundo colorido.
          Label do tipo ativo aparece a direita, fora do controle.
          Combina a compacidade do segmented com a clareza de um label explicito.
        </div>
        <div className={css.tsDemo}>
          <div className={css.tsV2Row}>
            <div className={css.tsSegmented}>
              {POST_TYPES.map(t => {
                const active = t.key === type2;
                return (
                  <button
                    key={t.key}
                    className={`${css.tsV2Seg} ${active ? css.tsV2SegActive : ''}`}
                    style={active ? { background: t.bg, borderColor: t.color } : undefined}
                    onClick={() => setType2(t.key)}
                  >
                    <Icon name={t.icon} size={13} color={active ? t.color : 'var(--ink-light)'} />
                  </button>
                );
              })}
            </div>
            <span className={css.tsV2Label} style={{ color: (POST_TYPES.find(t => t.key === type2) || POST_TYPES[0]).color }}>
              {(POST_TYPES.find(t => t.key === type2) || POST_TYPES[0]).label}
            </span>
          </div>
        </div>
      </div>

      {/* V3 — Collapsed: pill ativo + icones com labels ao expandir */}
      <div className={css.tsVariation}>
        <div className={css.tsVariationTitle}>V3 — Colapsavel com labels</div>
        <div className={css.tsVariationDesc}>
          Pill ativo (icone + label) + &quot;...&quot;. Ao expandir, os demais aparecem
          como mini pills com icone + label (nao so icones). Mais didatico que D original.
        </div>
        <div className={css.tsDemo}>
          <div className={css.tsCollapsedRow}>
            <button
              className={css.tsActivePill}
              style={{ background: active3.bg, borderColor: active3.color, color: active3.color }}
              onClick={() => setExpanded3(!expanded3)}
            >
              <Icon name={active3.icon} size={12} color={active3.color} />
              {active3.label}
            </button>
            {!expanded3 ? (
              <button className={css.tsExpandBtn} onClick={() => setExpanded3(true)}>
                ···
              </button>
            ) : (
              POST_TYPES.filter(t => t.key !== type3).map(t => (
                <button
                  key={t.key}
                  className={css.tsV3Option}
                  onClick={() => { setType3(t.key); setExpanded3(false); }}
                >
                  <Icon name={t.icon} size={11} color={t.color} />
                  <span style={{ color: t.color }}>{t.label}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* V4 — Híbrido: collapsed vira segmented */}
      <div className={css.tsVariation}>
        <div className={css.tsVariationTitle}>V4 — Hibrido colapsavel→segmented</div>
        <div className={css.tsVariationDesc}>
          Fechado: pill ativo + &quot;...&quot; (como D). Aberto: vira segmented completo
          com todos os tipos lado a lado (como B). O melhor dos dois mundos.
        </div>
        <div className={css.tsDemo}>
          {!expanded4 ? (
            <div className={css.tsCollapsedRow}>
              <button
                className={css.tsActivePill}
                style={{ background: active4.bg, borderColor: active4.color, color: active4.color }}
                onClick={() => setExpanded4(true)}
              >
                <Icon name={active4.icon} size={12} color={active4.color} />
                {active4.label}
              </button>
              <button className={css.tsExpandBtn} onClick={() => setExpanded4(true)}>
                ···
              </button>
            </div>
          ) : (
            <div className={css.tsSegmented}>
              {POST_TYPES.map(t => {
                const active = t.key === type4;
                return (
                  <button
                    key={t.key}
                    className={`${css.tsSegment} ${active ? css.tsSegmentActive : ''}`}
                    style={active ? { color: t.color, background: t.bg, borderColor: t.color } : undefined}
                    onClick={() => { setType4(t.key); setExpanded4(false); }}
                  >
                    <Icon name={t.icon} size={12} color={active ? t.color : 'var(--ink-muted)'} />
                    {active && <span>{t.label}</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* V5 — Segmented com dot colorido + label */}
      <div className={css.tsVariation}>
        <div className={css.tsVariationTitle}>V5 — Segmented com dot</div>
        <div className={css.tsVariationDesc}>
          Segmented onde cada segmento tem um dot colorido (circulo 6px) + label.
          Sem icones — a cor faz o trabalho de diferenciar. Leitura rapida e limpa.
        </div>
        <div className={css.tsDemo}>
          <div className={css.tsSegmented}>
            {POST_TYPES.map(t => {
              const active = t.key === type5;
              return (
                <button
                  key={t.key}
                  className={`${css.tsSegment} ${active ? css.tsSegmentActive : ''}`}
                  style={active ? { color: t.color, borderColor: t.color } : undefined}
                  onClick={() => setType5(t.key)}
                >
                  <span className={css.tsV5Dot} style={{ background: t.color }} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* V6 — Collapsed com segmented parcial */}
      <div className={css.tsVariation}>
        <div className={css.tsVariationTitle}>V6 — Colapsavel + faixa segmentada</div>
        <div className={css.tsVariationDesc}>
          Fechado: pill ativo grande com icone + label. Aberto: faixa segmentada aparece
          ABAIXO do pill (em vez de ao lado), usando toda a largura. Boa pra mobile.
        </div>
        <div className={css.tsDemo}>
          <div className={css.tsV6Wrap}>
            <div className={css.tsCollapsedRow}>
              <button
                className={css.tsActivePill}
                style={{ background: active6.bg, borderColor: active6.color, color: active6.color }}
                onClick={() => setExpanded6(!expanded6)}
              >
                <Icon name={active6.icon} size={12} color={active6.color} />
                {active6.label}
                <span className={css.tsPillChevron}>{expanded6 ? '▴' : '▾'}</span>
              </button>
            </div>
            {expanded6 && (
              <div className={css.tsV6Strip}>
                {POST_TYPES.filter(t => t.key !== type6).map(t => (
                  <button
                    key={t.key}
                    className={css.tsV6Option}
                    onClick={() => { setType6(t.key); setExpanded6(false); }}
                  >
                    <Icon name={t.icon} size={12} color={t.color} />
                    <span style={{ color: t.color }}>{t.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function RodasVariations() {
  return (
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
      <RodaFinal1 />
      <RodaFinal2 />
      <RodaFinal3 />
    </div>
  );
}

const RODAS_VARIATION_NOTES = [
  ['V1 — Linha única', 'Emoji+título em cima. Embaixo uma única linha de texto: "9 · arte, criatividade". Sem pills, sem quebra, sem empilhar. O mais limpo — count e tags integrados num fluxo de leitura natural, trunca se não couber.'],
  ['V2 — Rodapé integrado', 'Emoji+título em cima com mais espaço. Rodapé com ícone people + count à esquerda, tags em mono à direita (truncáveis). Tudo numa faixa horizontal no fundo do card. Metadados organizados sem fragmentar.'],
  ['V3 — Compacto denso', 'Título em cima sozinho (respira, serif legível). Embaixo: emoji pequeno (14px) + count + tags em mono separadas por · numa faixa compacta. O título domina, os metadados são secundários e não competem.'],
];


/* ═══════════════════════════════════════════════════
   Custom Sections — Phone-frame mockups
   ═══════════════════════════════════════════════════ */

const CSPhoneFrame = ({ children, label }) => (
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
        <div style={{ height: 20, flexShrink: 0 }} />
      </div>
    </div>
  </div>
);

const CSRodaHeader = ({ emoji, title, tabs, activeTab }) => (
  <div style={{ flexShrink: 0 }}>
    <div style={{ padding: '2px 16px 6px', display: 'flex', alignItems: 'center', gap: 8 }}>
      <Icon name="back" size={18} color="var(--ink-muted)" />
      <span style={{ fontSize: 22 }}>{emoji}</span>
      <span style={{ fontFamily: 'var(--font-body)', fontSize: 17, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.2, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
    </div>
    <div style={{ display: 'flex', gap: 0, padding: '0 16px', borderBottom: '1px solid var(--sand)' }}>
      {tabs.map(tab => (
        <span key={tab} style={{
          fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase',
          padding: '8px 12px 7px', color: tab === activeTab ? 'var(--soil)' : 'var(--ink-light)',
          borderBottom: tab === activeTab ? '2px solid var(--soil)' : '2px solid transparent',
          fontWeight: tab === activeTab ? 700 : 500,
        }}>{tab}</span>
      ))}
    </div>
  </div>
);

/* ── V1: Pagina (blocos editaveis) ── */
const CSPagina = () => (
  <CSPhoneFrame label="Pagina — Blocos">
    <CSRodaHeader emoji="📖" title="Guia do Acampamento" tabs={['Conversas', 'Guia']} activeTab="Guia" />
    <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px' }}>
      {/* bloco: heading */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 20, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.2 }}>Bem-vindos ao acampamento</div>
      </div>
      {/* bloco: paragraph */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.6 }}>
          Este guia contem tudo que voce precisa saber para aproveitar ao maximo
          sua experiencia. Leia com calma e volte sempre que precisar.
        </div>
      </div>
      {/* bloco: list */}
      <div style={{ marginBottom: 14 }}>
        {['Traga protetor solar', 'Respeite os horarios', 'Cuide da natureza'].map((item, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, alignItems: 'flex-start' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--leaf)', marginTop: 6, flexShrink: 0 }} />
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink)', lineHeight: 1.5 }}>{item}</span>
          </div>
        ))}
      </div>
      {/* bloco: reference */}
      <div style={{ marginBottom: 14, background: 'var(--white)', borderRadius: 10, border: '1px solid var(--sand)', padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--leaf-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon name="calendar" size={16} color="var(--leaf)" />
        </div>
        <div>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>Abertura oficial</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)' }}>atividade · sex 14h</div>
        </div>
      </div>
      {/* add block button */}
      <button style={{ width: '100%', padding: '10px', borderRadius: 10, border: '1.5px dashed var(--sand-mid)', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer' }}>
        <Icon name="plus" size={14} color="var(--ink-muted)" />
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-muted)' }}>Adicionar bloco</span>
      </button>
    </div>
  </CSPhoneFrame>
);

/* ── V2: Caixa em lista ── */
const CSCaixaLista = () => (
  <CSPhoneFrame label="Caixa — Lista">
    <CSRodaHeader emoji="🌱" title="Horta Comunitaria" tabs={['Conversas', 'Receitas']} activeTab="Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px' }}>
      {/* toggle lista/grid */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
        <div style={{ display: 'flex', background: 'var(--sand)', borderRadius: 8, padding: 2 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, padding: '4px 10px', borderRadius: 6, background: 'var(--white)', color: 'var(--ink)', fontWeight: 600 }}>Lista</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, padding: '4px 10px', borderRadius: 6, color: 'var(--ink-light)' }}>Grid</span>
        </div>
      </div>
      {/* entries */}
      {[
        { title: 'Bolo de cenoura', badge: 'facil', badgeColor: 'var(--leaf)', link: 'receitas.com/bolo' },
        { title: 'Pao de queijo', badge: 'medio', badgeColor: 'var(--gold)', link: null },
        { title: 'Feijoada vegana', badge: 'dificil', badgeColor: 'var(--red)', link: 'receitas.com/feij' },
      ].map((e, i) => (
        <div key={i} style={{ background: 'var(--white)', borderRadius: 10, border: '1px solid var(--sand)', padding: '10px 12px', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)', flex: 1 }}>{e.title}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, padding: '2px 7px', borderRadius: 6, background: `${e.badgeColor}15`, color: e.badgeColor }}>{e.badge}</span>
          </div>
          {e.link && (
            <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Icon name="link" size={10} color="var(--blue)" />
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--blue)', textDecoration: 'underline' }}>{e.link}</span>
            </div>
          )}
        </div>
      ))}
      {/* add button */}
      <button style={{ width: '100%', padding: '10px', borderRadius: 10, border: '1.5px dashed var(--leaf-soft)', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer' }}>
        <Icon name="plus" size={14} color="var(--leaf)" />
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--leaf)' }}>Nova receita</span>
      </button>
    </div>
  </CSPhoneFrame>
);

/* ── V3: Caixa em grid ── */
const CSCaixaGrid = () => (
  <CSPhoneFrame label="Caixa — Grid">
    <CSRodaHeader emoji="📷" title="Galeria de Fotos" tabs={['Conversas', 'Fotos']} activeTab="Fotos" />
    <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {['Nascer do sol', 'Trilha na mata', 'Fogueira', 'Rio cristalino', 'Flores do campo'].map((title, i) => (
          <div key={i} style={{ borderRadius: 10, overflow: 'hidden', background: 'var(--white)', border: '1px solid var(--sand)' }}>
            <div style={{ height: 80, background: `hsl(${100 + i * 30}, 30%, ${85 + (i % 3) * 3}%)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="image" size={20} color="var(--ink-light)" />
            </div>
            <div style={{ padding: '6px 8px' }}>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink)', fontWeight: 500 }}>{title}</span>
            </div>
          </div>
        ))}
      </div>
      {/* FAB */}
      <div style={{ position: 'sticky', bottom: 16, display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
        <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--leaf)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(74,155,85,0.3)' }}>
          <Icon name="plus" size={22} color="var(--white)" />
        </div>
      </div>
    </div>
  </CSPhoneFrame>
);

/* ── V4: Drawer — Cifra ── */
const CSDrawer = () => (
  <CSPhoneFrame label="Drawer — Cifra">
    <CSRodaHeader emoji="🎸" title="Cifras do Fogo" tabs={['Conversas', 'Cifras']} activeTab="Cifras" />
    <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
      {/* list behind */}
      <div style={{ padding: '14px 16px', opacity: 0.3 }}>
        {['Asa Branca', 'Aquarela', 'Trem Bala'].map((t, i) => (
          <div key={i} style={{ background: 'var(--white)', borderRadius: 10, border: '1px solid var(--sand)', padding: '10px 12px', marginBottom: 8 }}>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{t}</span>
          </div>
        ))}
      </div>
      {/* backdrop */}
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)' }} />
      {/* drawer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        background: 'var(--bg)', borderRadius: '16px 16px 0 0',
        boxShadow: '0 -8px 32px rgba(0,0,0,0.12)',
        display: 'flex', flexDirection: 'column', maxHeight: '82%',
      }}>
        {/* handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}>
          <div style={{ width: 32, height: 4, borderRadius: 2, background: 'var(--sand-mid)' }} />
        </div>
        {/* header */}
        <div style={{ padding: '4px 16px 12px', borderBottom: '1px solid var(--sand)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 18, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.2 }}>Asa Branca</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-soft)' }}>Luiz Gonzaga</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)', padding: '1px 6px', background: 'var(--sand)', borderRadius: 4 }}>Sol Maior</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
            <Icon name="edit" size={16} color="var(--ink-light)" />
          </div>
        </div>
        {/* cifra content */}
        <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px 20px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Cifra</div>
          <pre style={{
            fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--ink)',
            lineHeight: 1.7, whiteSpace: 'pre-wrap', margin: 0,
            background: 'var(--white)', padding: '14px 16px', borderRadius: 10,
            border: '1px solid var(--sand)',
          }}>
{`   D          A7
Quando olhei a terra ardendo
   Bm         G
Qual fogueira de Sao Joao
   D          A7
Eu perguntei a Deus do ceu
   D
Por que tamanha judiacão`}
          </pre>
        </div>
        {/* footer */}
        <div style={{ padding: '10px 16px', borderTop: '1px solid var(--sand)', display: 'flex', gap: 8 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)' }}>Adicionado por Joao · 12 mar</span>
        </div>
      </div>
    </div>
  </CSPhoneFrame>
);

/* ── Shared: field configs for FormBuilder variations ── */
const FB_CIFRA_FIELDS = [
  { label: 'Musica', type: 'text', primary: true, card: true },
  { label: 'Artista', type: 'text', primary: false, card: true },
  { label: 'Tom', type: 'text', primary: false, card: true },
  { label: 'Cifra', type: 'longtext', primary: false, card: false, format: 'pre' },
];
const FB_GALERIA_FIELDS = [
  { label: 'Imagem', type: 'image', primary: true, card: true },
  { label: 'Legenda', type: 'text', primary: false, card: true },
];
const FB_RECEITA_FIELDS = [
  { label: 'Titulo', type: 'text', primary: true, card: true },
  { label: 'Ingredientes', type: 'longtext', primary: false, card: false },
  { label: 'Link', type: 'url', primary: false, card: true },
  { label: 'Dificuldade', type: 'select', primary: false, card: true, options: ['facil', 'medio', 'dificil'] },
];
const FB_TYPES = ['text', 'longtext', 'url', 'select', 'number', 'image'];

/* Shared checkbox component */
const FBCheck = ({ on, label }) => (
  <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)' }}>
    <span style={{
      width: 14, height: 14, borderRadius: 3,
      border: `1.5px solid ${on ? 'var(--leaf)' : 'var(--sand-mid)'}`,
      background: on ? 'var(--leaf-bg)' : 'transparent',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {on && <Icon name="check" size={9} color="var(--leaf)" />}
    </span>
    {label}
  </label>
);

/* Shared "card preview" */
const FBCardPreview = ({ fields, display = 'list', sampleValues = {} }) => {
  const primary = fields.find(f => f.primary) || fields[0];
  const cardFields = fields.filter(f => f.card && !f.primary);
  const isGrid = display === 'grid';
  const hasImage = fields.some(f => f.type === 'image' && f.card);

  if (isGrid) {
    return (
      <div style={{ borderRadius: 10, overflow: 'hidden', background: 'var(--white)', border: '1px solid var(--sand)', width: '100%' }}>
        {hasImage && (
          <div style={{ height: 70, background: 'rgba(74,155,85,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="image" size={20} color="var(--ink-light)" />
          </div>
        )}
        <div style={{ padding: '8px 10px' }}>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: 'var(--ink)', lineHeight: 1.2 }}>
            {sampleValues[primary?.label] || primary?.label || '...'}
          </div>
          {cardFields.filter(f => f.type !== 'image').map(f => (
            <div key={f.label} style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-light)', marginTop: 2 }}>
              {sampleValues[f.label] || f.label}
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div style={{
      borderRadius: 10, background: 'var(--white)', border: '1px solid var(--sand)',
      padding: '10px 12px', width: '100%',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {sampleValues[primary?.label] || primary?.label || '...'}
        </span>
        {cardFields.filter(f => f.type === 'select').map(f => (
          <span key={f.label} style={{ fontFamily: 'var(--font-mono)', fontSize: 9, padding: '2px 7px', borderRadius: 6, background: 'var(--leaf-bg)', color: 'var(--leaf)', flexShrink: 0 }}>
            {sampleValues[f.label] || (f.options ? f.options[0] : f.label)}
          </span>
        ))}
      </div>
      {cardFields.filter(f => f.type !== 'select').map(f => (
        <div key={f.label} style={{ marginTop: 3, display: 'flex', alignItems: 'center', gap: 4 }}>
          {f.type === 'url' && <Icon name="link" size={10} color="var(--ink-light)" />}
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: f.type === 'url' ? 'var(--blue)' : 'var(--ink-muted)', textDecoration: f.type === 'url' ? 'underline' : 'none' }}>
            {sampleValues[f.label] || f.label}
          </span>
        </div>
      ))}
    </div>
  );
};

/* ════════════════════════════════════════════════
   SHARED: Slot system for all D variations
   ════════════════════════════════════════════════ */

const SLOT_COLORS = {
  titulo:   { color: 'var(--gold)',  bg: 'rgba(218,165,32,0.06)' },
  subtexto: { color: 'var(--leaf)',  bg: 'rgba(74,124,89,0.04)' },
  badge:    { color: 'var(--blue)',  bg: 'rgba(91,127,166,0.05)' },
  imagem:   { color: 'var(--clay)',  bg: 'rgba(198,132,88,0.06)' },
  detalhe:  { color: 'var(--ink-light)', bg: 'var(--sand)' },
};
const SLOT_OPTIONS = ['titulo', 'subtexto', 'badge', 'detalhe'];

/* Slot zone — dashed border, colored */
const FBSlotZone = ({ zone, fields, color, bg, compact }) => (
  <div style={{
    border: `1.5px dashed ${color}`, borderRadius: 6,
    padding: compact ? '3px 6px' : '4px 8px',
    background: bg, flex: zone === 'badge' ? '0 0 auto' : 1, minWidth: 0,
  }}>
    <span style={{ fontFamily: 'var(--font-mono)', fontSize: compact ? 6 : 7, color, letterSpacing: 0.8, textTransform: 'uppercase', display: 'block', marginBottom: 1 }}>{zone}</span>
    {fields.map(f => (
      <div key={f.label} style={{ fontFamily: 'var(--font-body)', fontSize: zone === 'titulo' ? (compact ? 10 : 13) : (compact ? 8 : 10), fontWeight: zone === 'titulo' ? 600 : 400, color: zone === 'titulo' ? 'var(--ink)' : 'var(--ink-muted)', lineHeight: 1.4 }}>
        {f.label}
      </div>
    ))}
    {fields.length === 0 && <span style={{ fontFamily: 'var(--font-body)', fontSize: compact ? 8 : 10, color: 'var(--ink-light)', fontStyle: 'italic' }}>vazio</span>}
  </div>
);

/* Shared slot diagram — list + grid side by side */
const FBSlotDiagram = ({ fields, compact }) => {
  const bySlot = (s) => fields.filter(f => f.slot === s);
  return (
    <div style={{ display: 'flex', gap: compact ? 6 : 10, marginBottom: compact ? 4 : 6 }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: compact ? 7 : 8, color: 'var(--ink-light)', marginBottom: compact ? 2 : 4, textAlign: 'center' }}>LISTA</div>
        <div style={{ background: 'var(--white)', borderRadius: compact ? 8 : 10, border: '1.5px solid var(--sand)', padding: compact ? 5 : 8 }}>
          <FBSlotZone zone="titulo" fields={bySlot('titulo')} {...SLOT_COLORS.titulo} compact={compact} />
          <div style={{ display: 'flex', gap: compact ? 3 : 4, marginTop: compact ? 3 : 4 }}>
            <FBSlotZone zone="subtexto" fields={bySlot('subtexto')} {...SLOT_COLORS.subtexto} compact={compact} />
            <FBSlotZone zone="badge" fields={bySlot('badge')} {...SLOT_COLORS.badge} compact={compact} />
          </div>
        </div>
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: compact ? 7 : 8, color: 'var(--ink-light)', marginBottom: compact ? 2 : 4, textAlign: 'center' }}>GRID</div>
        <div style={{ background: 'var(--white)', borderRadius: compact ? 8 : 10, border: '1.5px solid var(--sand)', padding: compact ? 5 : 8 }}>
          {bySlot('imagem').length > 0 ? (
            <FBSlotZone zone="imagem" fields={bySlot('imagem')} {...SLOT_COLORS.imagem} compact={compact} />
          ) : (
            <div style={{ height: compact ? 24 : 40, background: 'var(--sand)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: compact ? 7 : 8, color: 'var(--ink-light)' }}>sem imagem</span>
            </div>
          )}
          <div style={{ marginTop: compact ? 3 : 4 }}>
            <FBSlotZone zone="titulo" fields={bySlot('titulo')} {...SLOT_COLORS.titulo} compact={compact} />
          </div>
          <div style={{ marginTop: compact ? 3 : 4 }}>
            <FBSlotZone zone="subtexto" fields={[...bySlot('subtexto'), ...bySlot('badge')]} {...SLOT_COLORS.subtexto} compact={compact} />
          </div>
        </div>
      </div>
    </div>
  );
};

/* Shared "detalhe" bar */
const FBDetalheBar = ({ fields }) => {
  const detalhe = fields.filter(f => f.slot === 'detalhe');
  if (!detalhe.length) return null;
  return (
    <div style={{ background: 'var(--sand)', borderRadius: 8, padding: '6px 10px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <Icon name="eye" size={11} color="var(--ink-light)" />
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', letterSpacing: 0.5 }}>So no detalhe:</span>
      {detalhe.map(f => <span key={f.label} style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-muted)' }}>{f.label}</span>)}
    </div>
  );
};

/* Shared header */
const FBHeader = ({ title }) => (
  <div style={{ padding: '2px 16px 8px', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
    <Icon name="back" size={18} color="var(--ink-muted)" />
    <span style={{ fontFamily: 'var(--font-body)', fontSize: 17, fontWeight: 700, color: 'var(--ink)' }}>{title}</span>
  </div>
);

/* Shared add field button */
const FBAddFieldBtn = ({ label = 'Adicionar campo' }) => (
  <button style={{ width: '100%', padding: '10px', borderRadius: 10, border: '1.5px dashed var(--sand-mid)', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer' }}>
    <Icon name="plus" size={14} color="var(--ink-muted)" />
    <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-muted)' }}>{label}</span>
  </button>
);

/* Shared mono section label */
const FBLabel = ({ children }) => (
  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>{children}</div>
);

/* ── Receita fields for all variations ── */
const FB_FIELDS = [
  { label: 'Titulo', type: 'text', slot: 'titulo' },
  { label: 'Dificuldade', type: 'select', slot: 'badge', options: ['facil', 'medio', 'dificil'] },
  { label: 'Link', type: 'url', slot: 'subtexto' },
  { label: 'Ingredientes', type: 'longtext', slot: 'detalhe', format: 'plain' },
];

/* Shared Composer bottom row — used across all EFD variations */
const EFComposerBottomRow = ({ disabled = false, conectar = true }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      {conectar && (
        <button style={{ border: '1px dashed var(--sand-mid)', borderRadius: 8, background: 'transparent', padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
          <Icon name="link" size={11} color="var(--ink-light)" />
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-light)' }}>Conectar</span>
        </button>
      )}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-light)', cursor: 'pointer' }}>Cancelar</span>
      <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--soil)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1 }}>
        <Icon name="check" size={16} color="var(--white)" />
      </div>
    </div>
  </div>
);

/* Shared Composer visibility pill */
const EFVisibilityPill = ({ isPrivate = false }) => (
  <div style={{
    alignSelf: 'flex-end',
    display: 'inline-flex', alignItems: 'center', gap: 4,
    padding: '3px 10px', borderRadius: 12,
    background: isPrivate ? 'var(--clay-light)' : 'var(--leaf-bg)',
    fontSize: 10, fontFamily: 'var(--font-mono)',
    color: isPrivate ? 'var(--clay)' : 'var(--leaf)',
    fontWeight: 600, letterSpacing: 0.5,
  }}>
    <Icon name="eye" size={10} color={isPrivate ? 'var(--clay)' : 'var(--leaf)'} />
    {isPrivate ? 'Privado' : 'Publico'}
  </div>
);
/* ════════════════════════════════════════════════
   D1 — "Accordion classico"
   Diagram on top, fields as expandable accordion.
   The original D, polished. Familiar, safe.
   ════════════════════════════════════════════════ */
const FBD1 = () => (
  <CSPhoneFrame label="D1 — Accordion">
    <FBHeader title="Definir Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
      <FBLabel>Layout do card</FBLabel>
      <FBSlotDiagram fields={FB_FIELDS} />
      <FBDetalheBar fields={FB_FIELDS} />
      <FBLabel>Campos</FBLabel>
      {FB_FIELDS.map((c, i) => {
        const sc = SLOT_COLORS[c.slot] || SLOT_COLORS.detalhe;
        const expanded = i === 1;
        return (
          <div key={i} style={{ background: 'var(--white)', borderRadius: 10, border: '1px solid var(--sand)', marginBottom: 8, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 12px' }}>
              <span style={{ color: 'var(--ink-light)', fontSize: 12 }}>{'\u2807'}</span>
              <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{c.label}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, padding: '2px 8px', borderRadius: 6, background: sc.bg, color: sc.color, border: `1px solid ${sc.color}` }}>{c.slot}</span>
              <Icon name="chevron" size={12} color="var(--ink-light)" />
            </div>
            {expanded && (
              <div style={{ padding: '0 12px 12px', borderTop: '1px solid var(--sand)' }}>
                <div style={{ marginTop: 10, marginBottom: 10 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', marginBottom: 4 }}>TIPO</div>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {FB_TYPES.map(t => <span key={t} style={{ fontFamily: 'var(--font-mono)', fontSize: 9, padding: '3px 8px', borderRadius: 6, background: t === c.type ? 'var(--soil)' : 'var(--sand)', color: t === c.type ? 'var(--white)' : 'var(--ink-muted)', fontWeight: t === c.type ? 600 : 400 }}>{t}</span>)}
                  </div>
                </div>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', marginBottom: 4 }}>POSICAO</div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {SLOT_OPTIONS.map(s => { const scc = SLOT_COLORS[s]; const on = s === c.slot; return <span key={s} style={{ fontFamily: 'var(--font-mono)', fontSize: 9, padding: '3px 8px', borderRadius: 6, background: on ? scc.bg : 'var(--sand)', color: on ? scc.color : 'var(--ink-muted)', border: on ? `1.5px solid ${scc.color}` : '1.5px solid transparent', fontWeight: on ? 600 : 400 }}>{s}</span>; })}
                  </div>
                </div>
                {c.options && <div style={{ marginBottom: 8 }}><div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', marginBottom: 4 }}>OPCOES</div><div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink)', padding: '6px 10px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--sand)' }}>{c.options.join(', ')}</div></div>}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}><span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--red)', display: 'flex', alignItems: 'center', gap: 4 }}><Icon name="x" size={12} color="var(--red)" /> Remover</span></div>
              </div>
            )}
          </div>
        );
      })}
      <FBAddFieldBtn />
    </div>
  </CSPhoneFrame>
);

/* Entry form for D1 — standard stacked */
const EFD1 = () => (
  <CSPhoneFrame label="D1 — Form empilhado">
    <CSRodaHeader emoji="🌱" title="Horta Comunitaria" tabs={['Conversas', 'Receitas']} activeTab="Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px' }}>
      <div style={{ fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 700, color: 'var(--ink)', marginBottom: 14 }}>Nova receita</div>
      {/* titulo */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)', letterSpacing: 0.5, marginBottom: 4 }}>Titulo *</div>
        <div style={{ padding: '10px 12px', background: 'var(--white)', borderRadius: 8, border: '1.5px solid var(--sand)' }}>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink)' }}>Bolo de cenoura</span>
        </div>
      </div>
      {/* dificuldade — pills */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)', letterSpacing: 0.5, marginBottom: 4 }}>Dificuldade</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['facil', 'medio', 'dificil'].map((o, i) => <span key={o} style={{ fontFamily: 'var(--font-body)', fontSize: 12, padding: '6px 14px', borderRadius: 20, background: i === 0 ? 'var(--leaf-bg)' : 'var(--sand)', color: i === 0 ? 'var(--leaf)' : 'var(--ink-muted)', fontWeight: i === 0 ? 600 : 400, border: i === 0 ? '1.5px solid var(--leaf)' : '1.5px solid transparent' }}>{o}</span>)}
        </div>
      </div>
      {/* link */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)', letterSpacing: 0.5, marginBottom: 4 }}>Link</div>
        <div style={{ padding: '10px 12px', background: 'var(--white)', borderRadius: 8, border: '1.5px solid var(--sand)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="link" size={14} color="var(--ink-light)" />
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink-light)' }}>https://...</span>
        </div>
      </div>
      {/* ingredientes — textarea */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)', letterSpacing: 0.5, marginBottom: 4 }}>Ingredientes</div>
        <div style={{ padding: '10px 12px', background: 'var(--white)', borderRadius: 8, border: '1.5px solid var(--sand)', minHeight: 80 }}>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink)', lineHeight: 1.6 }}>3 cenouras{'\n'}2 ovos{'\n'}1 xicara de acucar...</span>
        </div>
      </div>
      {/* submit */}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink-muted)', padding: '8px 16px' }}>Cancelar</span>
        <div style={{ padding: '8px 20px', background: 'var(--leaf)', borderRadius: 20, fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--white)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="check" size={14} color="var(--white)" /> Salvar
        </div>
      </div>
    </div>
  </CSPhoneFrame>
);

/* ════════════════════════════════════════════════
   D2 — "Tudo inline"
   No accordion — all fields always visible, compact.
   ════════════════════════════════════════════════ */
const FBD2 = () => (
  <CSPhoneFrame label="D2 — Tudo inline">
    <FBHeader title="Definir Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
      <FBLabel>Layout do card</FBLabel>
      <FBSlotDiagram fields={FB_FIELDS} compact />
      <FBDetalheBar fields={FB_FIELDS} />
      <FBLabel>Campos</FBLabel>
      {FB_FIELDS.map((c, i) => {
        const sc = SLOT_COLORS[c.slot];
        return (
          <div key={i} style={{ background: 'var(--white)', borderRadius: 10, border: '1px solid var(--sand)', borderLeft: `3px solid ${sc.color}`, padding: '10px 12px', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <span style={{ color: 'var(--ink-light)', fontSize: 12 }}>{'\u2807'}</span>
              <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{c.label}</span>
              <Icon name="x" size={12} color="var(--ink-light)" />
            </div>
            <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', marginBottom: 6 }}>
              {FB_TYPES.map(t => <span key={t} style={{ fontFamily: 'var(--font-mono)', fontSize: 8, padding: '2px 6px', borderRadius: 4, background: t === c.type ? 'var(--soil)' : 'var(--sand)', color: t === c.type ? 'var(--white)' : 'var(--ink-muted)' }}>{t}</span>)}
            </div>
            <div style={{ display: 'flex', gap: 3, marginBottom: c.options ? 6 : 0 }}>
              {SLOT_OPTIONS.map(s => { const scc = SLOT_COLORS[s]; const on = s === c.slot; return <span key={s} style={{ fontFamily: 'var(--font-mono)', fontSize: 8, padding: '2px 6px', borderRadius: 4, background: on ? scc.bg : 'transparent', color: on ? scc.color : 'var(--ink-light)', fontWeight: on ? 600 : 400, border: on ? `1px solid ${scc.color}` : '1px solid transparent' }}>{s}</span>; })}
            </div>
            {c.options && <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', marginTop: 2 }}>opcoes: {c.options.join(' \u00b7 ')}</div>}
            {c.type === 'longtext' && <FBCheck on={c.format === 'pre'} label="Preservar formatacao" />}
          </div>
        );
      })}
      <FBAddFieldBtn />
    </div>
  </CSPhoneFrame>
);

/* Entry form D2 — card-style, each field is a colored card */
const EFD2 = () => (
  <CSPhoneFrame label="D2 — Form em cards">
    <CSRodaHeader emoji="🌱" title="Horta Comunitaria" tabs={['Conversas', 'Receitas']} activeTab="Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px' }}>
      <div style={{ fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 700, color: 'var(--ink)', marginBottom: 14 }}>Nova receita</div>
      {[
        { label: 'Titulo', slot: 'titulo', value: 'Bolo de cenoura' },
        { label: 'Dificuldade', slot: 'badge', value: null, options: ['facil', 'medio', 'dificil'] },
        { label: 'Link', slot: 'subtexto', value: '', placeholder: 'https://...' },
        { label: 'Ingredientes', slot: 'detalhe', value: '', placeholder: 'Lista de ingredientes...', long: true },
      ].map((f, i) => {
        const sc = SLOT_COLORS[f.slot];
        return (
          <div key={i} style={{ background: 'var(--white)', borderRadius: 10, border: '1px solid var(--sand)', borderLeft: `3px solid ${sc.color}`, padding: '10px 12px', marginBottom: 10 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: sc.color, letterSpacing: 0.5, marginBottom: 4 }}>{f.label.toUpperCase()}</div>
            {f.options ? (
              <div style={{ display: 'flex', gap: 6 }}>
                {f.options.map((o, j) => <span key={o} style={{ fontFamily: 'var(--font-body)', fontSize: 12, padding: '6px 14px', borderRadius: 20, background: j === 0 ? `${sc.color}15` : 'var(--sand)', color: j === 0 ? sc.color : 'var(--ink-muted)', fontWeight: j === 0 ? 600 : 400 }}>{o}</span>)}
              </div>
            ) : (
              <div style={{ padding: f.long ? '10px 0' : 0, minHeight: f.long ? 60 : 'auto' }}>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: f.value ? 'var(--ink)' : 'var(--ink-light)' }}>{f.value || f.placeholder}</span>
              </div>
            )}
          </div>
        );
      })}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink-muted)', padding: '8px 16px' }}>Cancelar</span>
        <div style={{ padding: '8px 20px', background: 'var(--leaf)', borderRadius: 20, fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--white)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="check" size={14} color="var(--white)" /> Salvar
        </div>
      </div>
    </div>
  </CSPhoneFrame>
);

/* ════════════════════════════════════════════════
   D3 — "Drawer de campo"
   Compact field list, tap opens drawer with config.
   ════════════════════════════════════════════════ */
const FBD3 = () => (
  <CSPhoneFrame label="D3 — Drawer de campo">
    <FBHeader title="Definir Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
      <FBLabel>Layout do card</FBLabel>
      <FBSlotDiagram fields={FB_FIELDS} compact />
      <FBDetalheBar fields={FB_FIELDS} />
      <FBLabel>Campos</FBLabel>
      {FB_FIELDS.map((c, i) => {
        const sc = SLOT_COLORS[c.slot];
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', background: 'var(--white)', borderRadius: 8, border: '1px solid var(--sand)', marginBottom: 6 }}>
            <span style={{ color: 'var(--ink-light)', fontSize: 12 }}>{'\u2807'}</span>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: sc.color, flexShrink: 0 }} />
            <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{c.label}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-muted)' }}>{c.type}</span>
            <Icon name="chevron" size={12} color="var(--ink-light)" />
          </div>
        );
      })}
      <FBAddFieldBtn />
    </div>
  </CSPhoneFrame>
);

const EFD3 = () => (
  <CSPhoneFrame label="D3 — Form drawer">
    <CSRodaHeader emoji="🌱" title="Horta Comunitaria" tabs={['Conversas', 'Receitas']} activeTab="Receitas" />
    <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
      {/* list behind */}
      <div style={{ padding: '14px 16px', opacity: 0.3 }}>
        {['Bolo de cenoura', 'Pao de queijo'].map((t, i) => (
          <div key={i} style={{ background: 'var(--white)', borderRadius: 10, border: '1px solid var(--sand)', padding: '10px 12px', marginBottom: 8 }}>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{t}</span>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)' }} />
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'var(--bg)', borderRadius: '16px 16px 0 0', boxShadow: '0 -8px 32px rgba(0,0,0,0.12)', display: 'flex', flexDirection: 'column', maxHeight: '82%' }}>
        <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}>
          <div style={{ width: 32, height: 4, borderRadius: 2, background: 'var(--sand-mid)' }} />
        </div>
        <div style={{ padding: '4px 16px 12px', borderBottom: '1px solid var(--sand)', display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 700, color: 'var(--ink)' }}>Nova receita</span>
          <div style={{ padding: '6px 16px', background: 'var(--leaf)', borderRadius: 16, fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: 'var(--white)' }}>Salvar</div>
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px' }}>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)', marginBottom: 4 }}>TITULO</div>
            <div style={{ padding: '10px 12px', background: 'var(--white)', borderRadius: 8, border: '1.5px solid var(--sand)' }}>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink)' }}>Bolo de cenoura</span>
            </div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)', marginBottom: 4 }}>DIFICULDADE</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {['facil', 'medio', 'dificil'].map((o, i) => <span key={o} style={{ fontFamily: 'var(--font-body)', fontSize: 12, padding: '6px 14px', borderRadius: 20, background: i === 0 ? 'var(--leaf-bg)' : 'var(--sand)', color: i === 0 ? 'var(--leaf)' : 'var(--ink-muted)' }}>{o}</span>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  </CSPhoneFrame>
);

/* ════════════════════════════════════════════════
   D4 — "Tabela compacta"
   Fields in a tabular grid — dense, efficient.
   ════════════════════════════════════════════════ */
const FBD4 = () => (
  <CSPhoneFrame label="D4 — Tabela compacta">
    <FBHeader title="Definir Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
      <FBLabel>Layout do card</FBLabel>
      <FBSlotDiagram fields={FB_FIELDS} compact />
      <FBDetalheBar fields={FB_FIELDS} />
      <FBLabel>Campos</FBLabel>
      {/* table header */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 60px 60px 24px', gap: 4, padding: '4px 8px', marginBottom: 4 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)', letterSpacing: 0.5 }}>NOME</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)', letterSpacing: 0.5 }}>TIPO</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)', letterSpacing: 0.5 }}>LOCAL</span>
        <span />
      </div>
      {FB_FIELDS.map((c, i) => {
        const sc = SLOT_COLORS[c.slot];
        return (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 60px 60px 24px', gap: 4, padding: '8px', background: 'var(--white)', borderRadius: 6, border: '1px solid var(--sand)', marginBottom: 4, alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, color: 'var(--ink)' }}>{c.label}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-muted)' }}>{c.type}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: sc.color, fontWeight: 600 }}>{c.slot}</span>
            <Icon name="edit" size={12} color="var(--ink-light)" />
          </div>
        );
      })}
      <FBAddFieldBtn />
    </div>
  </CSPhoneFrame>
);

const EFD4 = () => (
  <CSPhoneFrame label="D4 — Form grid">
    <CSRodaHeader emoji="🌱" title="Horta Comunitaria" tabs={['Conversas', 'Receitas']} activeTab="Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px' }}>
      <div style={{ fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 700, color: 'var(--ink)', marginBottom: 14 }}>Nova receita</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', marginBottom: 4 }}>TITULO</div>
          <div style={{ padding: '10px 12px', background: 'var(--white)', borderRadius: 8, border: '1.5px solid var(--sand)' }}>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink)' }}>Bolo de cenoura</span>
          </div>
        </div>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', marginBottom: 4 }}>DIFICULDADE</div>
          <div style={{ display: 'flex', gap: 4 }}>
            {['facil', 'medio'].map((o, i) => <span key={o} style={{ fontFamily: 'var(--font-body)', fontSize: 11, padding: '8px 10px', borderRadius: 8, background: i === 0 ? 'var(--leaf-bg)' : 'var(--sand)', color: i === 0 ? 'var(--leaf)' : 'var(--ink-muted)', flex: 1, textAlign: 'center' }}>{o}</span>)}
          </div>
        </div>
      </div>
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', marginBottom: 4 }}>LINK</div>
        <div style={{ padding: '10px 12px', background: 'var(--white)', borderRadius: 8, border: '1.5px solid var(--sand)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="link" size={12} color="var(--ink-light)" />
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink-light)' }}>https://...</span>
        </div>
      </div>
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', marginBottom: 4 }}>INGREDIENTES</div>
        <div style={{ padding: '10px 12px', background: 'var(--white)', borderRadius: 8, border: '1.5px solid var(--sand)', minHeight: 60 }}>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink-light)' }}>Lista de ingredientes...</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink-muted)', padding: '8px 16px' }}>Cancelar</span>
        <div style={{ padding: '8px 20px', background: 'var(--leaf)', borderRadius: 20, fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--white)' }}>Salvar</div>
      </div>
    </div>
  </CSPhoneFrame>
);

/* ════════════════════════════════════════════════
   D5 — "Conversa guiada"
   Each field as a chat-like prompt bubble.
   ════════════════════════════════════════════════ */
const FBD5 = () => (
  <CSPhoneFrame label="D5 — Conversa guiada">
    <FBHeader title="Definir Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
      <FBLabel>Campos da receita</FBLabel>
      {FB_FIELDS.map((c, i) => {
        const sc = SLOT_COLORS[c.slot];
        return (
          <div key={i} style={{ marginBottom: 14 }}>
            <div style={{ background: 'var(--white)', borderRadius: '14px 14px 14px 4px', border: '1px solid var(--sand)', padding: '12px 14px', maxWidth: '88%' }}>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--ink)', marginBottom: 4 }}>
                {i === 0 ? 'Qual o titulo da receita?' : i === 1 ? 'Tem nivel de dificuldade?' : i === 2 ? 'Link de referencia?' : 'Que ingredientes leva?'}
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ink-light)', marginBottom: 8 }}>
                {i === 0 ? 'Vai aparecer no topo do card' : i === 1 ? 'Opcoes: facil, medio, dificil' : i === 2 ? 'URL externa para a receita' : 'Lista livre, so aparece no detalhe'}
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, padding: '2px 6px', borderRadius: 4, background: 'var(--soil)', color: 'var(--white)' }}>{c.type}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, padding: '2px 6px', borderRadius: 4, background: sc.bg, color: sc.color, border: `1px solid ${sc.color}` }}>{c.slot}</span>
              </div>
            </div>
          </div>
        );
      })}
      <FBAddFieldBtn label="Fazer nova pergunta" />
    </div>
  </CSPhoneFrame>
);

const EFD5 = () => (
  <CSPhoneFrame label="D5 — Form conversa">
    <CSRodaHeader emoji="🌱" title="Horta Comunitaria" tabs={['Conversas', 'Receitas']} activeTab="Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px' }}>
      {[
        { q: 'Qual o titulo?', a: 'Bolo de cenoura', done: true },
        { q: 'Nivel de dificuldade?', a: null, options: ['facil', 'medio', 'dificil'], done: true },
        { q: 'Link de referencia?', a: '', placeholder: 'Cole a URL aqui...', done: false },
        { q: 'Ingredientes?', a: '', placeholder: 'Escreva os ingredientes...', done: false, long: true },
      ].map((f, i) => (
        <div key={i} style={{ marginBottom: 16 }}>
          <div style={{ background: 'var(--sand)', borderRadius: '14px 14px 14px 4px', padding: '8px 12px', maxWidth: '80%', marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink)' }}>{f.q}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ maxWidth: '85%' }}>
              {f.options ? (
                <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                  {f.options.map((o, j) => <span key={o} style={{ fontFamily: 'var(--font-body)', fontSize: 12, padding: '6px 14px', borderRadius: 20, background: j === 0 ? 'var(--leaf)' : 'var(--sand)', color: j === 0 ? 'var(--white)' : 'var(--ink-muted)' }}>{o}</span>)}
                </div>
              ) : (
                <div style={{ background: f.done ? 'var(--leaf-bg)' : 'var(--white)', borderRadius: '14px 14px 4px 14px', border: `1.5px solid ${f.done ? 'var(--leaf-soft)' : 'var(--sand)'}`, padding: '8px 12px', minHeight: f.long ? 50 : 'auto' }}>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: f.done ? 'var(--ink)' : 'var(--ink-light)' }}>{f.a || f.placeholder}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
        <div style={{ padding: '8px 20px', background: 'var(--leaf)', borderRadius: 20, fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--white)', opacity: 0.5 }}>Salvar</div>
      </div>
    </div>
  </CSPhoneFrame>
);
/* ════════════════════════════════════════════════
   CAMPOS COM HELPER: dados de campo + helpers/perguntas
   ════════════════════════════════════════════════ */
const RECIPE_FIELDS = [
  { label: 'Titulo', type: 'text', slot: 'titulo', helper: 'Como se chama a receita?', value: 'Bolo de cenoura' },
  { label: 'Dificuldade', type: 'select', slot: 'badge', helper: 'Qual o nivel?', options: ['facil', 'medio', 'dificil'], value: 'facil' },
  { label: 'Link', type: 'url', slot: 'subtexto', helper: 'Tem uma referencia online?', value: 'https://receita.com/bolo' },
  { label: 'Ingredientes', type: 'longtext', slot: 'detalhe', helper: 'O que vai precisar?', value: '3 cenouras, 2 ovos...' },
];

/* Slot color to rgba helper */
const slotRgba = (slot, alpha) => {
  const map = { titulo: '218,165,32', badge: '91,127,166', subtexto: '74,124,89', detalhe: '130,120,110', imagem: '160,140,120' };
  return `rgba(${map[slot] || '130,120,110'},${alpha})`;
};

/* ════════════════════════════════════════════════
   D6 — "Accordion orgânico + Sticker grid"
   Builder: Accordion com bordas orgânicas, fundo slot,
   dots coloridos, separadores suaves. Tap expande.
   Grid mode: stickers 2x2 com pins e rotação.
   Entry: Composer com labels discretos (mono)
   ════════════════════════════════════════════════ */

/* ─── D6 Builder: Accordion organico ─── */
const FBD6 = () => (
  <CSPhoneFrame label="D6 — Builder: Accordion">
    <FBHeader title="Definir Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
      <FBLabel>Campos da receita</FBLabel>
      {FB_FIELDS.map((c, i) => {
        const sc = SLOT_COLORS[c.slot]; const expanded = i === 0;
        return (
          <div key={i} style={{ marginBottom: 6 }}>
            <div style={{
              background: slotRgba(c.slot, 0.05), borderRadius: 14,
              border: expanded ? `1.5px solid ${slotRgba(c.slot, 0.18)}` : '1.5px solid transparent',
              overflow: 'hidden',
            }}>
              {/* header row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', cursor: 'pointer' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: sc.color, flexShrink: 0 }} />
                <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: expanded ? 700 : 500, color: 'var(--ink)' }}>{c.label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, padding: '2px 6px', borderRadius: 4, background: 'rgba(255,255,255,0.6)', color: 'var(--ink-muted)' }}>{c.type}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 7, padding: '1px 5px', borderRadius: 4, background: sc.bg, color: sc.color, textTransform: 'uppercase', letterSpacing: 0.5 }}>{c.slot}</span>
                <Icon name="chevron" size={11} color="var(--ink-light)" />
              </div>
              {/* expanded body */}
              {expanded && (
                <div style={{ padding: '0 14px 14px' }}>
                  <div style={{ height: 1, background: slotRgba(c.slot, 0.12), marginBottom: 10 }} />
                  {/* tipo pills */}
                  <div style={{ marginBottom: 10 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)', letterSpacing: 0.8 }}>TIPO</span>
                    <div style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
                      {FB_TYPES.map(t => (
                        <span key={t} style={{
                          fontFamily: 'var(--font-mono)', fontSize: 9, padding: '3px 8px', borderRadius: 10,
                          background: t === c.type ? 'var(--soil)' : 'var(--white)',
                          color: t === c.type ? 'var(--white)' : 'var(--ink-light)',
                        }}>{t}</span>
                      ))}
                    </div>
                  </div>
                  {/* posicao pills */}
                  <div style={{ marginBottom: 10 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)', letterSpacing: 0.8 }}>POSICAO</span>
                    <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                      {SLOT_OPTIONS.map(s => {
                        const scc = SLOT_COLORS[s]; const on = s === c.slot;
                        return <span key={s} style={{ fontFamily: 'var(--font-mono)', fontSize: 9, padding: '3px 8px', borderRadius: 10, background: on ? scc.color : 'var(--white)', color: on ? 'var(--white)' : 'var(--ink-light)', fontWeight: on ? 600 : 400 }}>{s}</span>;
                      })}
                    </div>
                  </div>
                  {/* helper text */}
                  <div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)', letterSpacing: 0.8 }}>HELPER (OPCIONAL)</span>
                    <div style={{ marginTop: 4, fontFamily: 'var(--font-body)', fontSize: 12, fontStyle: 'italic', color: 'var(--ink-muted)', padding: '6px 10px', background: 'var(--white)', borderRadius: 8, border: '1px solid var(--sand)' }}>
                      Como se chama a receita?
                    </div>
                  </div>
                  {c.options && (
                    <div style={{ marginTop: 10 }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)', letterSpacing: 0.8 }}>OPCOES</span>
                      <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                        {c.options.map(o => <span key={o} style={{ fontFamily: 'var(--font-body)', fontSize: 11, padding: '3px 8px', borderRadius: 10, background: 'var(--white)', color: 'var(--ink-muted)' }}>{o}</span>)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
      <FBAddFieldBtn />
      <div style={{ marginTop: 14 }}>
        <FBLabel>Preview do card</FBLabel>
        <FBCardPreview fields={FB_FIELDS.map((f, i) => ({ ...f, primary: i === 0, card: i < 3 }))} sampleValues={{ Titulo: 'Bolo de cenoura', Dificuldade: 'facil', Link: 'receita.com/bolo' }} />
      </div>
    </div>
  </CSPhoneFrame>
);

/* ─── D6 Grid: Stickers organicos em grid 2x2 ─── */
const FBD6_ROTS = [-1.8, 1.4, -0.8, 1.6];
const FBD6Grid = () => (
  <CSPhoneFrame label="D6 — Grid: Stickers">
    <FBHeader title="Definir Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 14px 14px' }}>
      <FBLabel>Quadro de campos</FBLabel>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
        {FB_FIELDS.map((f, i) => {
          const sc = SLOT_COLORS[f.slot];
          return (
            <div key={i} style={{ transform: `rotate(${FBD6_ROTS[i]}deg)` }}>
              {/* pin */}
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: -6, position: 'relative', zIndex: 2 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: sc.color, boxShadow: '0 2px 4px rgba(0,0,0,0.15)', border: '2px solid var(--white)' }} />
              </div>
              <div style={{
                background: sc.bg, borderRadius: 6, padding: '14px 10px 10px',
                boxShadow: '2px 3px 8px rgba(0,0,0,0.06)', minHeight: 76,
              }}>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 700, color: 'var(--ink)', marginBottom: 4, lineHeight: 1.2 }}>{f.label}</div>
                <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, padding: '1px 5px', borderRadius: 3, background: 'rgba(255,255,255,0.7)', color: 'var(--ink-muted)' }}>{f.type}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 7, padding: '1px 5px', borderRadius: 3, background: sc.color, color: 'var(--white)', letterSpacing: 0.5, textTransform: 'uppercase' }}>{f.slot}</span>
                </div>
                {f.options && (
                  <div style={{ marginTop: 5, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                    {f.options.map(o => <span key={o} style={{ fontFamily: 'var(--font-body)', fontSize: 8, padding: '1px 4px', borderRadius: 3, background: 'rgba(255,255,255,0.6)', color: 'var(--ink-light)' }}>{o}</span>)}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {/* add sticker */}
        <div style={{ border: '2px dashed var(--sand-mid)', borderRadius: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 76, gap: 4, opacity: 0.5 }}>
          <Icon name="plus" size={16} color="var(--ink-light)" />
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--ink-light)' }}>Novo campo</span>
        </div>
      </div>
      <FBLabel>Preview do card</FBLabel>
      <FBCardPreview fields={FB_FIELDS.map((f, i) => ({ ...f, primary: i === 0, card: i < 3 }))} sampleValues={{ Titulo: 'Bolo de cenoura', Dificuldade: 'facil', Link: 'receita.com/bolo' }} />
    </div>
  </CSPhoneFrame>
);

/* ─── D6 Entry: Composer com label discreto (mono) ─── */
const EFD6 = () => (
  <CSPhoneFrame label="D6 — Entry: Labels discretos">
    <CSRodaHeader emoji="🌱" title="Horta Comunitaria" tabs={['Conversas', 'Receitas']} activeTab="Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px' }}>
      <div style={{ background: 'var(--white)', border: '1.5px solid var(--soil)', borderRadius: 14, padding: '14px 16px' }}>
        {/* Titulo */}
        <div style={{ marginBottom: 14 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', letterSpacing: 0.8 }}>TITULO</span>
          <div style={{ marginTop: 4, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink)', fontWeight: 600, paddingBottom: 6, borderBottom: `2px solid var(--gold)` }}>Bolo de cenoura</div>
        </div>
        {/* Dificuldade */}
        <div style={{ marginBottom: 14 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', letterSpacing: 0.8 }}>DIFICULDADE</span>
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            {['facil', 'medio', 'dificil'].map((o, j) => (
              <span key={o} style={{ fontFamily: 'var(--font-body)', fontSize: 12, padding: '5px 12px', borderRadius: 16, background: j === 0 ? 'var(--leaf-bg)' : 'var(--sand)', color: j === 0 ? 'var(--leaf)' : 'var(--ink-muted)', fontWeight: j === 0 ? 600 : 400 }}>{o}</span>
            ))}
          </div>
        </div>
        {/* Link */}
        <div style={{ marginBottom: 14 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', letterSpacing: 0.8 }}>LINK</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, paddingBottom: 6, borderBottom: '1px solid var(--sand)' }}>
            <Icon name="link" size={13} color="var(--ink-light)" />
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink-light)' }}>https://receita.com/bolo</span>
          </div>
        </div>
        {/* Ingredientes */}
        <div style={{ marginBottom: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', letterSpacing: 0.8 }}>INGREDIENTES</span>
          <div style={{ marginTop: 4, minHeight: 50, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink-light)', lineHeight: 1.6 }}>3 cenouras, 2 ovos...</div>
        </div>
        {/* Reference pills */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, padding: '3px 10px', borderRadius: 8, background: 'var(--ref-bg)', color: 'var(--ref-fg)', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="calendar" size={10} color="var(--ref-fg)" /> Horta Comunitaria</span>
        </div>
        <EFComposerBottomRow />
      </div>
    </div>
  </CSPhoneFrame>
);


/* ════════════════════════════════════════════════
   D7 — "Accordion earth + Sticker corkboard"
   Builder: Accordion com fundos terrosos por slot,
   formas suaves, sem bordas duras.
   Grid: Stickers sobre fundo de cortica.
   Entry: Composer com perguntas helper (serif italic)
   ════════════════════════════════════════════════ */

/* ─── D7 Builder: Accordion terroso ─── */
const FBD7 = () => (
  <CSPhoneFrame label="D7 — Builder: Accordion terra">
    <FBHeader title="Definir Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 16px 14px' }}>
      <FBLabel>Campos da receita</FBLabel>
      {FB_FIELDS.map((c, i) => {
        const sc = SLOT_COLORS[c.slot]; const expanded = i === 0;
        return (
          <div key={i} style={{
            marginBottom: 4,
            background: slotRgba(c.slot, expanded ? 0.07 : 0.03),
            borderRadius: 12, padding: expanded ? '12px 14px' : '10px 14px',
            transition: 'background 0.2s',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: sc.color, flexShrink: 0 }} />
              <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: expanded ? 700 : 500, color: 'var(--ink)' }}>{c.label}</span>
              {!expanded && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-muted)' }}>{c.type} · {c.slot}</span>}
              <Icon name="chevron" size={11} color="var(--ink-light)" />
            </div>
            {expanded && (
              <div style={{ marginTop: 10, paddingLeft: 14 }}>
                <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                  <div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)' }}>TIPO</span>
                    <div style={{ display: 'flex', gap: 3, marginTop: 3, flexWrap: 'wrap' }}>
                      {FB_TYPES.map(t => <span key={t} style={{ fontFamily: 'var(--font-mono)', fontSize: 9, padding: '2px 7px', borderRadius: 8, background: t === c.type ? 'var(--soil)' : 'var(--white)', color: t === c.type ? 'var(--white)' : 'var(--ink-light)' }}>{t}</span>)}
                    </div>
                  </div>
                </div>
                <div style={{ marginBottom: 10 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)' }}>POSICAO</span>
                  <div style={{ display: 'flex', gap: 3, marginTop: 3 }}>
                    {SLOT_OPTIONS.map(s => {
                      const scc = SLOT_COLORS[s]; const on = s === c.slot;
                      return <span key={s} style={{ fontFamily: 'var(--font-mono)', fontSize: 9, padding: '2px 7px', borderRadius: 8, background: on ? scc.color : 'var(--white)', color: on ? 'var(--white)' : 'var(--ink-light)' }}>{s}</span>;
                    })}
                  </div>
                </div>
                <div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)' }}>PERGUNTA / HELPER</span>
                  <div style={{ marginTop: 3, fontFamily: 'var(--font-serif)', fontSize: 12, fontStyle: 'italic', color: 'var(--ink-muted)', padding: '5px 10px', background: 'var(--white)', borderRadius: 8, border: '1px dashed var(--sand)' }}>
                    Como se chama a receita?
                  </div>
                </div>
                {c.options && (
                  <div style={{ marginTop: 8 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)' }}>OPCOES</span>
                    <div style={{ display: 'flex', gap: 3, marginTop: 3 }}>{c.options.map(o => <span key={o} style={{ fontFamily: 'var(--font-body)', fontSize: 11, padding: '2px 7px', borderRadius: 8, background: 'var(--white)', color: 'var(--ink-muted)' }}>{o}</span>)}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
      <FBAddFieldBtn />
      <div style={{ marginTop: 14 }}>
        <FBLabel>Preview</FBLabel>
        <FBCardPreview fields={FB_FIELDS.map((f, i) => ({ ...f, primary: i === 0, card: i < 3 }))} sampleValues={{ Titulo: 'Bolo de cenoura', Dificuldade: 'facil', Link: 'receita.com/bolo' }} />
      </div>
    </div>
  </CSPhoneFrame>
);

/* ─── D7 Grid: Stickers cortica ─── */
const FBD7_ROTS = [-2.5, 1.8, -1.2, 2.2];
const FBD7_TINTS = ['rgba(218,165,32,0.10)', 'rgba(91,127,166,0.08)', 'rgba(74,124,89,0.08)', 'rgba(198,132,88,0.08)'];
const FBD7Grid = () => (
  <CSPhoneFrame label="D7 — Grid: Stickers cortica">
    <FBHeader title="Definir Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 12px 14px' }}>
      <FBLabel>Quadro de cortica</FBLabel>
      <div style={{ background: 'rgba(160,150,135,0.07)', borderRadius: 12, padding: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {FB_FIELDS.map((f, i) => {
          const sc = SLOT_COLORS[f.slot];
          return (
            <div key={i} style={{ transform: `rotate(${FBD7_ROTS[i]}deg)` }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: -5, position: 'relative', zIndex: 2 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: sc.color, boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
              </div>
              <div style={{ background: FBD7_TINTS[i], borderRadius: 4, padding: '12px 10px 10px', boxShadow: '1px 2px 6px rgba(0,0,0,0.06)', minHeight: 68 }}>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700, color: 'var(--ink)', marginBottom: 3 }}>{f.label}</div>
                <div style={{ display: 'flex', gap: 3 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 7, padding: '1px 4px', borderRadius: 3, background: 'rgba(255,255,255,0.6)', color: 'var(--ink-muted)' }}>{f.type}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 7, padding: '1px 4px', borderRadius: 3, background: sc.bg, color: sc.color }}>{f.slot}</span>
                </div>
              </div>
            </div>
          );
        })}
        <div style={{ border: '1.5px dashed var(--sand-mid)', borderRadius: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 68, gap: 3, opacity: 0.5 }}>
          <Icon name="plus" size={14} color="var(--ink-light)" />
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 9, color: 'var(--ink-light)' }}>Novo</span>
        </div>
      </div>
      <div style={{ marginTop: 14 }}>
        <FBLabel>Preview</FBLabel>
        <FBCardPreview fields={FB_FIELDS.map((f, i) => ({ ...f, primary: i === 0, card: i < 3 }))} sampleValues={{ Titulo: 'Bolo de cenoura', Dificuldade: 'facil', Link: 'receita.com/bolo' }} />
      </div>
    </div>
  </CSPhoneFrame>
);

/* ─── D7 Entry: Composer com perguntas helper ─── */
const EFD7 = () => (
  <CSPhoneFrame label="D7 — Entry: Perguntas helper">
    <CSRodaHeader emoji="🌱" title="Horta Comunitaria" tabs={['Conversas', 'Receitas']} activeTab="Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px' }}>
      <div style={{ background: 'var(--white)', border: '1.5px solid var(--soil)', borderRadius: 14, padding: '14px 16px' }}>
        {RECIPE_FIELDS.map((f, i) => (
          <div key={i} style={{ marginBottom: i < RECIPE_FIELDS.length - 1 ? 14 : 10 }}>
            {/* helper question */}
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 13, fontStyle: 'italic', color: 'var(--ink-muted)', marginBottom: 5, lineHeight: 1.3 }}>{f.helper}</div>
            {/* input by type */}
            {f.type === 'select' ? (
              <div style={{ display: 'flex', gap: 6 }}>
                {f.options.map((o, j) => (
                  <span key={o} style={{ fontFamily: 'var(--font-body)', fontSize: 12, padding: '5px 12px', borderRadius: 16, background: j === 0 ? 'var(--leaf-bg)' : 'var(--sand)', color: j === 0 ? 'var(--leaf)' : 'var(--ink-muted)', fontWeight: j === 0 ? 600 : 400 }}>{o}</span>
                ))}
              </div>
            ) : f.type === 'url' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingBottom: 6, borderBottom: '1px solid var(--sand)' }}>
                <Icon name="link" size={13} color="var(--ink-light)" />
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink-light)' }}>{f.value}</span>
              </div>
            ) : f.type === 'longtext' ? (
              <div style={{ minHeight: 50, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink-light)', lineHeight: 1.6, paddingBottom: 4, borderBottom: '1px solid var(--sand)' }}>{f.value}</div>
            ) : (
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink)', fontWeight: 600, paddingBottom: 6, borderBottom: `2px solid var(--gold)` }}>{f.value}</div>
            )}
          </div>
        ))}
        {/* Reference pills */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, padding: '3px 10px', borderRadius: 8, background: 'var(--ref-bg)', color: 'var(--ref-fg)', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="calendar" size={10} color="var(--ref-fg)" /> Horta Comunitaria</span>
        </div>
        <EFComposerBottomRow />
      </div>
    </div>
  </CSPhoneFrame>
);


/* ════════════════════════════════════════════════
   D8 — "Accordion minimal + Sticker wall"
   Builder: Accordion ultra-limpo, dots coloridos,
   whitespace generoso, serif headers.
   Grid: Stickers freeform, tamanhos variados.
   Entry: Composer misto — label discreto mono +
   pergunta helper (ambos opcionais, mostra os dois)
   ════════════════════════════════════════════════ */

/* ─── D8 Builder: Accordion minimal ─── */
const FBD8 = () => (
  <CSPhoneFrame label="D8 — Builder: Accordion minimal">
    <FBHeader title="Definir Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '4px 20px 14px' }}>
      {/* dot legend */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, padding: '4px 0' }}>
        {SLOT_OPTIONS.map(s => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: SLOT_COLORS[s].color }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)' }}>{s}</span>
          </div>
        ))}
      </div>
      {FB_FIELDS.map((c, i) => {
        const sc = SLOT_COLORS[c.slot]; const expanded = i === 0;
        return (
          <div key={i} style={{ padding: expanded ? '12px 0' : '10px 0', borderBottom: i < FB_FIELDS.length - 1 ? '1px solid var(--sand)' : 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: sc.color, flexShrink: 0 }} />
              <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: expanded ? 700 : 400, color: 'var(--ink)', letterSpacing: -0.2 }}>{c.label}</span>
              {!expanded && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)' }}>{c.type}</span>}
              <Icon name="chevron" size={11} color="var(--ink-light)" />
            </div>
            {expanded && (
              <div style={{ paddingLeft: 14, marginTop: 12 }}>
                <div style={{ marginBottom: 12 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)' }}>Tipo: </span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink)', textDecoration: 'underline', textDecorationColor: 'var(--sand-mid)' }}>{c.type}</span>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)' }}>Posicao: </span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: sc.color, fontWeight: 600 }}>{c.slot}</span>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)' }}>Helper: </span>
                  <span style={{ fontFamily: 'var(--font-serif)', fontSize: 12, fontStyle: 'italic', color: 'var(--ink-muted)' }}>Como se chama a receita?</span>
                </div>
                {c.options && (
                  <div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-light)' }}>Opcoes: </span>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink)' }}>{c.options.join(' · ')}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
      <div style={{ marginTop: 12, textAlign: 'center' }}>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ink-light)', borderBottom: '1px dashed var(--ink-light)', paddingBottom: 2, cursor: 'pointer' }}>+ novo campo</span>
      </div>
      <div style={{ marginTop: 16 }}>
        <FBLabel>Preview</FBLabel>
        <FBCardPreview fields={FB_FIELDS.map((f, i) => ({ ...f, primary: i === 0, card: i < 3 }))} sampleValues={{ Titulo: 'Bolo de cenoura', Dificuldade: 'facil', Link: 'receita.com/bolo' }} />
      </div>
    </div>
  </CSPhoneFrame>
);

/* ─── D8 Grid: Stickers freeform ─── */
const FBD8Grid = () => (
  <CSPhoneFrame label="D8 — Grid: Stickers freeform">
    <FBHeader title="Definir Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '0 12px 14px' }}>
      <FBLabel>Mural de campos</FBLabel>
      <div style={{ position: 'relative', minHeight: 280 }}>
        {[
          { f: FB_FIELDS[0], x: 4, y: 0, w: '55%', h: 72, rot: -1.5 },
          { f: FB_FIELDS[1], x: '56%', y: 8, w: '40%', h: 62, rot: 2 },
          { f: FB_FIELDS[2], x: 10, y: 82, w: '44%', h: 62, rot: 0.8 },
          { f: FB_FIELDS[3], x: '48%', y: 76, w: '48%', h: 90, rot: -1 },
        ].map((item, i) => {
          const sc = SLOT_COLORS[item.f.slot];
          return (
            <div key={i} style={{
              position: 'absolute', left: item.x, top: item.y, width: item.w,
              transform: `rotate(${item.rot}deg)`,
            }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: -5, position: 'relative', zIndex: 2 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: sc.color, boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
              </div>
              <div style={{ background: sc.bg, borderRadius: 4, padding: '12px 10px 8px', boxShadow: '2px 2px 6px rgba(0,0,0,0.05)', minHeight: item.h }}>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700, color: 'var(--ink)', marginBottom: 3 }}>{item.f.label}</div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 7, padding: '1px 4px', borderRadius: 3, background: 'rgba(255,255,255,0.6)', color: 'var(--ink-muted)' }}>{item.f.type}</span>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 8 }}>
        <FBAddFieldBtn label="Novo adesivo" />
      </div>
    </div>
  </CSPhoneFrame>
);

/* ─── D8 Entry: Composer misto (label + helper) ─── */
const EFD8 = () => (
  <CSPhoneFrame label="D8 — Entry: Label + helper">
    <CSRodaHeader emoji="🌱" title="Horta Comunitaria" tabs={['Conversas', 'Receitas']} activeTab="Receitas" />
    <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px' }}>
      <div style={{ background: 'var(--white)', border: '1.5px solid var(--soil)', borderRadius: 14, padding: '14px 16px' }}>
        {RECIPE_FIELDS.map((f, i) => (
          <div key={i} style={{ marginBottom: i < RECIPE_FIELDS.length - 1 ? 16 : 10 }}>
            {/* label mono + helper serif on same line */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 5 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-light)', letterSpacing: 0.8, flexShrink: 0 }}>{f.label.toUpperCase()}</span>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: 11, fontStyle: 'italic', color: 'var(--ink-muted)' }}>{f.helper}</span>
            </div>
            {/* input */}
            {f.type === 'select' ? (
              <div style={{ display: 'flex', gap: 6 }}>
                {f.options.map((o, j) => (
                  <span key={o} style={{ fontFamily: 'var(--font-body)', fontSize: 12, padding: '5px 12px', borderRadius: 16, background: j === 0 ? 'var(--leaf-bg)' : 'var(--sand)', color: j === 0 ? 'var(--leaf)' : 'var(--ink-muted)', fontWeight: j === 0 ? 600 : 400 }}>{o}</span>
                ))}
              </div>
            ) : f.type === 'url' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingBottom: 6, borderBottom: '1px solid var(--sand)' }}>
                <Icon name="link" size={13} color="var(--ink-light)" />
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink-light)' }}>{f.value}</span>
              </div>
            ) : f.type === 'longtext' ? (
              <div style={{ minHeight: 50, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink-light)', lineHeight: 1.6, paddingBottom: 4, borderBottom: '1px solid var(--sand)' }}>{f.value}</div>
            ) : (
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink)', fontWeight: 600, paddingBottom: 6, borderBottom: `2px solid var(--gold)` }}>{f.value}</div>
            )}
          </div>
        ))}
        {/* Reference pills */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, padding: '3px 10px', borderRadius: 8, background: 'var(--ref-bg)', color: 'var(--ref-fg)', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="calendar" size={10} color="var(--ref-fg)" /> Horta Comunitaria</span>
        </div>
        <EFComposerBottomRow />
      </div>
    </div>
  </CSPhoneFrame>
);


/* ── Variation containers ── */
function FormBuilderVariations() {
  return (
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
      <FBD1 />
      <EFD1 />
      <FBD2 />
      <EFD2 />
      <FBD3 />
      <EFD3 />
      <FBD4 />
      <EFD4 />
      <FBD5 />
      <EFD5 />
      <FBD6 />
      <FBD6Grid />
      <EFD6 />
      <FBD7 />
      <FBD7Grid />
      <EFD7 />
      <FBD8 />
      <FBD8Grid />
      <EFD8 />
    </div>
  );
}

const FB_VARIATION_NOTES = [
  ['D1 — Accordion + Form empilhado', 'BUILDER: Diagrama slot no topo, campos em accordion expansivel. O classico — familiar, seguro, completo. FORM: Inputs empilhados verticalmente, labels mono em cima, pills pra select, textarea pra longtext. Padrao testado.'],
  ['D2 — Tudo inline + Form em cards', 'BUILDER: Todos os campos sempre visiveis, sem accordion. Borda esquerda colorida pelo slot. Scanning rapido sem clicar. FORM: Cada campo e um card com borda colorida pelo slot.'],
  ['D3 — Drawer de campo + Form drawer', 'BUILDER: Lista compacta de campos, tap abre drawer. Tela limpa, detalhe sob demanda. FORM: Formulario inteiro sobe como drawer por cima da lista de entries.'],
  ['D4 — Tabela compacta + Form grid', 'BUILDER: Campos em grid tabular — denso, eficiente. FORM: Campos curtos em grid 2 colunas, campos longos full-width.'],
  ['D5 — Conversa guiada + Form conversa', 'BUILDER: Cada campo como "pergunta" em bubble de chat. Amigavel, zero jargao. FORM: Prompts conversacionais, inputs como respostas.'],
  ['D6 — Accordion organico + Sticker grid', 'BUILDER (accordion): Fundo suave por slot (rgba 0.05), bordas organicas (14px radius), dot colorido, tipo+slot como pills. Campo helper editavel (italic). BUILDER (grid): Stickers em 2x2 com pins, rotacao organica, sombra suave, cor por slot. ENTRY: Composer com labels discretos em mono uppercase — clean, tecnico, familiar. Sem "Todos veem".'],
  ['D7 — Accordion terra + Sticker cortica', 'BUILDER (accordion): Fundos terrosos por slot, sem bordas duras, formas suaves. Tipo e posicao collapsed numa linha so. Helper como pergunta em serif italic. BUILDER (grid): Stickers sobre fundo de cortica quente (sandy). Alfinetes com sombra. ENTRY: Composer com perguntas helper em serif italic acima de cada campo — gentil, guiado. Sem "Todos veem".'],
  ['D8 — Accordion minimal + Sticker freeform', 'BUILDER (accordion): Ultra-limpo. Legenda de dots no topo. Collapsed = dot + nome + tipo. Expandido = tipo/posicao como texto underlined, helper inline. Whitespace generoso. BUILDER (grid): Stickers de tamanhos variados espalhados livremente, sensacao de mural/collage. ENTRY: Composer misto — label mono uppercase E pergunta serif italic na mesma linha. Ambos opcionais por campo, mostra os dois pra comparar. Sem "Todos veem".'],
];
/* ── Original section refs (Pagina, Caixa, Drawer) ── */
function CustomSectionVariations() {
  return (
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
      <CSPagina />
      <CSCaixaLista />
      <CSCaixaGrid />
      <CSDrawer />
    </div>
  );
}

const CS_VARIATION_NOTES = [
  ['Pagina — Blocos', 'Pagina editavel com blocos individuais: cabecalho (serif bold), paragrafo (body, leitura relaxada), lista (bullets organicos) e referencia inline (card com icone tipado + metadata em mono). Botao "Adicionar bloco" em dashed sutil no rodape. Cada bloco editavel no clique, auto-save no blur. Sensacao de wiki viva, nao de editor de texto.'],
  ['Caixa — Lista', 'Secao "Receitas" com entries em cards verticais. Campo primary como titulo, select como badge colorido (leaf/gold/red por dificuldade), URL como link clicavel. Toggle lista/grid no topo com pill segmentada. Botao de adicionar em dashed-border verde. Click no card abre drawer com conteudo completo.'],
  ['Caixa — Grid', 'Galeria de fotos em grid 2 colunas. Cada card com area de imagem (placeholder com tom aquarela) + legenda curta. FAB flutuante verde pra adicionar. O grid respira — border radius generoso, sombra sutil, cores da natureza. Ideal pra conteudo visual.'],
  ['Drawer — Cifra', 'Slide-up com 82% da tela. Handle sutil no topo, titulo + artista + tom no header. Corpo em longtext pre: fonte mono, pre-wrap, fundo branco com borda sand — leitura imersiva de cifras, offline-first. Footer discreto com autor e data. Backdrop escurece a lista atras. O drawer e a experiencia central de leitura.'],
];

/* ── Main ── */

export default function DesignShowcase() {
  const { i18n } = useTranslation('showcase');
  const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en-US' : 'pt-BR';
  const text = DESIGN_TEXT[locale] || DESIGN_TEXT['pt-BR'];
  const COLOR_GROUPS = text.data.colorGroups;
  const FONT_FAMILIES = text.data.fontFamilies;
  const RADII = text.data.radii;
  const SHADOWS = text.data.shadows;
  const LINE_HEIGHTS = text.data.lineHeights;
  const NAV_TABS = text.data.navTabs;
  const MOTION_TOKENS = text.data.motionTokens;
  const SLIDE_PILLS = text.data.slidePills;
  const SAMPLE_TEXT = text.data.sampleText;
  const MONO_CONTEXTS = text.data.monoContexts;
  const DD_ITEMS = text.data.dropdownItems;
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

  const allPostTypes = [
    ...POST_TYPES,
    { key: 'announce', label: text.labels.announce, icon: 'megaphone', color: 'var(--red)', bg: 'var(--red-bg)' },
  ];

  const handleSlideClick = useCallback((i) => { if (i !== slideIdx) setSlideIdx(i); }, [slideIdx]);
  const handleSlideTransitionEnd = useCallback(() => setSlideWobbleKey(k => k + 1), []);
  const handleMotionMode = useCallback((m) => { document.documentElement.setAttribute('data-motion', m); setMotionMode(m); }, []);

  useEffect(() => {
    const orig = document.documentElement.getAttribute('data-motion') || '';
    return () => orig ? document.documentElement.setAttribute('data-motion', orig) : document.documentElement.removeAttribute('data-motion');
  }, []);

  return (
    <div className={css.page}>
      <Link to="/agenda" className={css.backLink}><Icon name="back" size={16} /> {text.back}</Link>
      <h1 className={css.pageTitle}>{text.pageTitle}</h1>

      {/* ── Proposta ── */}
      <div className={css.intro}>
        <p className={css.introText}>{text.intro.text}</p>
        <div className={css.principles}>
          {text.intro.principles.map((p) => (
            <div key={p.title} className={css.principle}>
              <span className={css.principleIcon}>{p.icon}</span>
              <div>
                <strong>{p.title}</strong>
                <span>{` — ${p.desc}`}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── 1. Paleta de Cores ── */}
      <Section title={text.sections.colorsTitle} defaultOpen>
        <p className={css.desc}>{text.sections.colorsDesc}</p>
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
      <Section title={text.sections.typographyTitle}>
        <p className={css.desc}>{text.sections.typographyDesc}</p>
        <div className={css.subTitle}>{text.sections.familiesTitle}</div>
        {FONT_FAMILIES.map(f => (
          <div key={f.var} className={css.fontSample}>
            <div className={css.fontLabel}>{f.label}</div>
            <div className={css.fontSampleText} style={{ fontFamily: `var(${f.var})` }}>{SAMPLE_TEXT}</div>
            <div className={css.fontDesc}>{f.desc}</div>
          </div>
        ))}
        <div className={css.subTitle}>{text.sections.scaleTitle}</div>
        <p className={css.desc}>{text.sections.scaleDesc}</p>
        {FONT_SIZES.map(s => (
          <div key={s.name} className={css.sizeRow}>
            <span className={css.sizeLabel}>{s.name}</span>
            <span className={css.sizeValue}>{s.value}</span>
            <span style={{ fontSize: `var(--text-${s.name})` }} className={css.sizeSample}>{SAMPLE_TEXT.slice(0, 40)}</span>
          </div>
        ))}
        <div className={css.subTitle}>{text.sections.lineHeightsTitle}</div>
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
      <Section title={text.sections.spacingTitle}>
        <p className={css.desc}>{text.sections.spacingDesc}</p>
        {SPACING.map(s => (
          <div key={s.name} className={css.spaceRow}>
            <span className={css.spaceLabel}>{s.name}</span>
            <div className={css.spaceBar} style={{ width: `var(${s.var})` }} />
            <span className={css.spaceValue}>{s.value}</span>
          </div>
        ))}
      </Section>

      {/* ── 4. Forma & Profundidade ── */}
      <Section title={text.sections.shapeTitle}>
        <div className={css.subTitle}>{text.sections.radiusTitle}</div>
        <p className={css.desc}>{text.sections.radiusDesc}</p>
        <div className={css.radiusGrid}>
          {RADII.map(r => (
            <div key={r.name} className={css.radiusSample}>
              <div className={css.radiusBox} style={{ borderRadius: `var(${r.var})` }} />
              <span className={css.radiusLabel}>{r.name} ({r.value})</span>
              <span className={css.radiusDesc}>{r.desc}</span>
            </div>
          ))}
        </div>
        <div className={css.subTitle}>{text.sections.shadowsTitle}</div>
        <p className={css.desc}>{text.sections.shadowsDesc}</p>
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
      <Section title={text.sections.primitivesTitle}>
        <p className={css.desc}>{text.sections.primitivesDesc}</p>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.button}</div>
          <p className={css.desc}>{text.desc.button}</p>
          <div className={css.componentDemo}>
            <div className={css.btnRow}>
              <Button>{text.labels.buttonPrimary}</Button>
              <Button variant="secondary">{text.labels.buttonSecondary}</Button>
              <Button disabled>{text.labels.buttonDisabled}</Button>
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.input}</div>
          <p className={css.desc}>{text.desc.input}</p>
          <div className={css.componentDemo}>
            <div className={css.inputGrid}>
              <Input label={text.labels.inputName} placeholder={text.labels.inputNamePlaceholder} />
              <Input label={text.labels.inputSpace} placeholder={text.labels.inputSpacePlaceholder} />
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.avatar}</div>
          <p className={css.desc}>{text.desc.avatar}</p>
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
          <div className={css.componentLabel}>{text.labelsBySection.tag}</div>
          <p className={css.desc}>{text.desc.tag}</p>
          <div className={css.componentDemo}>
            <div className={css.chipRow}>
              <Tag>{text.labels.tagFilled}</Tag>
              <Tag variant="outline">{text.labels.tagOutline}</Tag>
              <Tag onRemove={() => {}}>{text.labels.tagRemovable}</Tag>
            </div>
            <div className={css.subTitle}>{text.labels.inContextTitle}</div>
            <div className={css.chipRow}>
              <span className={css.inContextTag}>{text.labels.personTag1}</span>
              <span className={css.inContextTag}>{text.labels.personTag2}</span>
              <span className={css.inContextTag}>{text.labels.personTag3}</span>
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.icon}</div>
          <p className={css.desc}>{`${ICON_NAMES.length} ${text.desc.icon}`}</p>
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
          <div className={css.componentLabel}>{text.labelsBySection.dropdown}</div>
          <p className={css.desc}>{text.desc.dropdown}</p>
          <div className={css.componentDemo}>
            <div className={css.ddWrap}>
              <button className={css.ddTriggerBtn} onClick={() => setDdOpen(o => !o)}>
                {ddSelected ? DD_ITEMS.find(i => i.id === ddSelected)?.name : text.labels.ddPlaceholder}{' '}
                <Icon name="chevron" size={14} />
              </button>
              <Dropdown open={ddOpen} setOpen={setDdOpen} items={DD_ITEMS} selected={ddSelected} onSelect={setDdSelected} color="purple" />
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.referenceChip}</div>
          <p className={css.desc}>{text.desc.referenceChip}</p>
          <div className={css.componentDemo}>
            <div className={css.chipRow}>
              <ReferenceChip item={{ id: '1', type: 'activity', content: { title: text.labels.activityTitle } }} />
              <ReferenceChip item={{ id: '2', type: 'person', content: { name: text.labels.feedAuthor, avatar_emoji: '🌻' } }} />
              <ReferenceChip item={{ id: '3', type: 'tag', content: { name: text.labels.personTag1 } }} />
              <ReferenceChip item={{ id: '4', type: 'space', content: { name: text.labels.feedRefPill, emoji: '🏕' } }} />
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.syncIndicator}</div>
          <p className={css.desc}>{text.desc.syncIndicator}</p>
        </div>
      </Section>

      {/* ── 6. Estrutura & Layout ── */}
      <Section title={text.sections.layoutTitle}>
        <p className={css.desc}>{text.sections.layoutDesc}</p>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.topBar}</div>
          <p className={css.desc}>{text.desc.topBar}</p>
          <div className={css.componentDemo}>
            <div className={css.mockTopBar}>
              <div className={css.mockTopBarRow}>
                <div>
                  <h1 className={css.mockTopBarTitle}>{text.labels.topBarTitle}</h1>
                  <p className={css.mockTopBarSub}>{text.labels.topBarSub}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.nav}</div>
          <p className={css.desc}>{text.desc.nav}</p>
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
          <div className={css.componentLabel}>{text.labelsBySection.backButton}</div>
          <p className={css.desc}>{text.desc.backButton}</p>
          <div className={css.componentDemo}>
            <div className={css.mockBackBtn}>
              <Icon name="back" size={20} color="var(--ink-muted)" />
              <span>{text.labels.mockBack}</span>
            </div>
          </div>
        </div>
      </Section>

      {/* ── 7. Padroes de composicao ── */}
      <Section title={text.sections.compositionTitle}>
        <p className={css.desc}>{text.sections.compositionDesc}</p>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.patternCard}</div>
          <p className={css.desc}>{text.desc.patternCard}</p>
          <div className={css.componentDemo}>
            <div className={css.patternCard}>
              {text.labels.cardContent}
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.patternList}</div>
          <p className={css.desc}>{text.desc.patternList}</p>
          <div className={css.componentDemo}>
            <div className={css.patternListRow}>{text.labels.listItem1}</div>
            <div className={css.patternListRow}>{text.labels.listItem2}</div>
            <div className={css.patternListRowLast}>{text.labels.listItem3}</div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.patternBadge}</div>
          <p className={css.desc}>{text.desc.patternBadge}</p>
          <div className={css.componentDemo}>
            <div className={css.chipRow}>
              <span className={css.patternOverline}>{text.labels.overline}</span>
            </div>
            <div className={css.chipRow}>
              <span className={css.patternBadge} style={{ background: 'var(--leaf-bg)', color: 'var(--leaf)' }}>{text.labels.badgeParticipating}</span>
              <span className={css.patternBadge} style={{ background: 'var(--red-bg)', color: 'var(--red)' }}>{text.labels.badgeNow}</span>
              <span className={css.patternBadge} style={{ background: 'var(--clay-light)', color: 'var(--clay)' }}>{text.labels.badgePersonalNotebook}</span>
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.patternRail}</div>
          <p className={css.desc}>{text.desc.patternRail}</p>
        </div>
      </Section>

      {/* ── 8. Tipos de Post ── */}
      <Section title={text.sections.postTypesTitle}>
        <p className={css.desc}>{text.sections.postTypesDesc}</p>
        <div className={css.typeGrid}>
          {allPostTypes.map(t => (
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
      <Section title={text.sections.domainTitle}>
        <p className={css.desc}>{text.sections.domainDesc}</p>

        {/* PostCard feed */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.postFeed}</div>
          <p className={css.desc}>{text.desc.postFeed}</p>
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
                {text.labels.feedBody}
              </p>
              <div className={css.mockPostFeedRefs}>
                <button className={css.mockFeedRefPill}><Icon name="pin" size={10} color="var(--ref-fg)" /> {text.labels.feedRefPill}</button>
                <button className={css.mockFeedRefTag}>{text.labels.feedRefTag}</button>
              </div>
              <div className={css.mockPostFooter}>
                <div className={css.mockReplyLink}>
                  <Icon name="chat" size={14} color="var(--ink-light)" />
                  <span className={css.mockReplyCount}>{text.labels.feedReplies}</span>
                </div>
                <div className={css.mockFeedAuthor}>
                  <Avatar emoji="🌻" size={20} />
                  <span className={css.mockFeedAuthorName}>{text.labels.feedAuthor}</span>
                  <span className={css.mockFeedAuthorTime}>14:30</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PostCard social */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.postSocial}</div>
          <p className={css.desc}>{text.desc.postSocial}</p>
          <div className={css.componentDemo}>
            <div className={css.mockPostSocial}>
              <div className={css.mockPostSocialHeader}>
                <Avatar emoji="🦋" size={26} />
                <span className={css.mockSocialName}>{text.labels.socialAuthor}</span>
                <span className={css.mockSocialTime}>{text.labels.socialTime}</span>
                <span className={css.mockPostTypeIcon}>
                  <Icon name="question" size={14} color="var(--blue)" />
                </span>
              </div>
              <div className={css.mockSocialRefs}>
                <button className={css.mockFeedRefTag}>{text.labels.socialRefTag}</button>
              </div>
              <p className={css.mockPostBody}>
                {text.labels.socialBody}
              </p>
              <div className={css.mockPostFooter}>
                <div className={css.mockReplyLink}>
                  <Icon name="chat" size={14} color="var(--ink-light)" />
                  <span className={css.mockReplyCount}>{text.labels.socialComment}</span>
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
          <div className={css.componentLabel}>{text.labelsBySection.postReply}</div>
          <p className={css.desc}>{text.desc.postReply}</p>
          <div className={css.componentDemo}>
            <div className={css.mockReply}>
              <div className={css.mockReplyHeader}>
                <Avatar emoji="🌿" size={20} />
                <span className={css.mockReplyName}>{text.labels.replyAuthor}</span>
                <span className={css.mockReplyTime}>10:42</span>
              </div>
              <p className={css.mockReplyBody}>{text.labels.replyBody}</p>
            </div>
          </div>
        </div>

        {/* ActivityCard */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.activityCard}</div>
          <p className={css.desc}>{text.desc.activityCard}</p>
          <div className={css.componentDemo}>
            <div className={css.mockActivity}>
              <div className={css.mockActivityTime}>09:30</div>
              <div className={css.mockActivityTimeline}>
                <div className={css.mockActivityDotMine} />
                <div className={css.mockActivityConnector} />
              </div>
              <div className={css.mockActivityCard}>
                <div className={css.mockActivityTitle}>{text.labels.activityTitle}</div>
                <div className={css.mockActivityMeta}>
                  {text.labels.activityMetaPlace} · <span className={css.mockActivityMetaLight}>{text.labels.activityInterested}</span>
                </div>
                <div className={css.mockActivityBadge}>
                  <Icon name="check" size={12} color="var(--leaf)" /> {text.labels.activityInterestBadge}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PersonCard */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.personCard}</div>
          <p className={css.desc}>{text.desc.personCard}</p>
          <div className={css.componentDemo}>
            <div className={css.mockPerson}>
              <Avatar emoji="🌻" size={44} />
              <div className={css.mockPersonInfo}>
                <span className={css.mockPersonName}>{text.labels.personName}</span>
                <span className={css.mockPersonBio}>{text.labels.personBio}</span>
                <div className={css.mockPersonTags}>
                  <span className={css.mockPersonTag}>{text.labels.personTag1}</span>
                  <span className={css.mockPersonTag}>{text.labels.personTag2}</span>
                </div>
              </div>
              <span className={css.mockChevron}>{'›'}</span>
            </div>
          </div>
        </div>

        {/* ConversationRow */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.conversationRow}</div>
          <p className={css.desc}>{text.desc.conversationRow}</p>
          <div className={css.componentDemo}>
            <div className={css.mockConversation}>
              <Avatar emoji="🦋" size={46} />
              <div className={css.mockConversationInfo}>
                <div className={css.mockConversationTop}>
                  <span className={css.mockConversationName}>{text.labels.conversationName}</span>
                  <span className={css.mockConversationTime}>14:30</span>
                </div>
                <span className={css.mockConversationMsgUnread}>{text.labels.conversationMessage}</span>
              </div>
              <span className={css.mockConversationBadge}>2</span>
            </div>
          </div>
        </div>

        {/* Composer */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.composer}</div>
          <p className={css.desc}>{text.desc.composer}</p>
          <div className={css.componentDemo}>
            <div className={css.mockComposer}>
              <span className={css.mockComposerPlaceholder}>{text.labels.composerPlaceholder}</span>
            </div>
          </div>
        </div>

        {/* NowBanner */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.nowBanner}</div>
          <p className={css.desc}>{text.desc.nowBanner}</p>
          <div className={css.componentDemo}>
            <div className={css.mockNowBanner}>
              <span className={css.mockNowDot} />
              <span className={css.mockNowLabel}>{text.labels.nowLabel}</span>
              <span className={css.mockNowTitle}>{text.labels.nowTitle}</span>
              <span className={css.mockNowCount}>+2</span>
              <Icon name="chevron" size={14} color="var(--ink-light)" />
            </div>
          </div>
        </div>

        {/* Text-only descriptions */}
        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.dayPills}</div>
          <p className={css.desc}>{text.desc.dayPills}</p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.upcoming}</div>
          <p className={css.desc}>{text.desc.upcoming}</p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.interestToggle}</div>
          <p className={css.desc}>{text.desc.interestToggle}</p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.filterRow}</div>
          <p className={css.desc}>{text.desc.filterRow}</p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.cadernoFilterBar}</div>
          <p className={css.desc}>{text.desc.cadernoFilterBar}</p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.referencePicker}</div>
          <p className={css.desc}>{text.desc.referencePicker}</p>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.bootstrapLoader}</div>
          <p className={css.desc}>{text.desc.bootstrapLoader}</p>
        </div>
      </Section>

      {/* ── 10. Motion & Animacoes ── */}
      <Section title={text.sections.motionTitle}>
        <p className={css.desc}>{text.sections.motionDesc}</p>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.motionMode}</div>
          <p className={css.desc}>{text.desc.motionMode}</p>
          <div className={css.motionModeRow}>
            {[
              { value: 'normal', label: text.labels.modeNormal },
              { value: 'more', label: text.labels.modeMore },
              { value: 'off', label: text.labels.modeOff },
            ].map((m) => (
              <button key={m.value} className={`${css.motionModeBtn} ${motionMode === m.value ? css.motionModeBtnActive : ''}`} onClick={() => handleMotionMode(m.value)}>{m.label}</button>
            ))}
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.durations}</div>
          <MotionTokenPanel mode={motionMode} tokens={MOTION_TOKENS} />
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.wobble}</div>
          <p className={css.desc}>{text.desc.wobble}</p>
          <div className={css.componentDemo}>
            <button className={css.wobbleTapBtn} onClick={() => setWobbleKey(k => k + 1)}>{text.labels.wobbleTap}</button>
            <div key={`wobble-${wobbleKey}`} className={css.wobbleCard}>
              <span className={css.wobbleCardEmoji}>🌿</span>
              <span className={css.wobbleCardText}>{text.labels.wobbleText}</span>
            </div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.slideWobble}</div>
          <p className={css.desc}>{text.desc.slideWobble}</p>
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
          <div className={css.componentLabel}>{text.labelsBySection.starPulse}</div>
          <p className={css.desc}>{text.desc.starPulse}</p>
          <div className={css.componentDemo}>
            <button className={css.pulseTapBtn} onClick={() => setPulseKey(k => k + 1)}>
              <span key={`pulse-${pulseKey}`} className={css.pulseStar}>{'★'}</span>
              <span>{text.labels.pulseTap}</span>
            </button>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.pressFeedback}</div>
          <p className={css.desc}>{text.desc.pressFeedback}</p>
          <div className={css.componentDemo}>
            <div className={css.pressCard}>{text.labels.pressHint}</div>
          </div>
        </div>

        <div className={css.componentRow}>
          <div className={css.componentLabel}>{text.labelsBySection.dropdownReveal}</div>
          <p className={css.desc}>{text.desc.dropdownReveal}</p>
          <div className={css.componentDemo}>
            <div className={css.dropdownWrap}>
              <button className={css.dropdownTrigger} onClick={() => { const w = !dropdownOpen; setDropdownOpen(w); if (w) setDropdownKey(k => k + 1); }}>
                {dropdownOpen ? text.labels.dropdownClose : text.labels.dropdownOpen}
              </button>
              {dropdownOpen && (
                <div key={`dd-${dropdownKey}`} className={css.dropdownPanel}>
                  <div className={css.dropdownItem}>{text.labels.dropdownOptionA}</div>
                  <div className={css.dropdownItem}>{text.labels.dropdownOptionB}</div>
                  <div className={css.dropdownItem}>{text.labels.dropdownOptionC}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </Section>

      {/* ── 11. Fonte mono — explorador ── */}
      <Section title={text.sections.monoTitle}>
        <p className={css.desc}>{text.sections.monoDesc}</p>
        {MONO_CONTEXTS.map(ctx => (
          <div key={ctx.key} className={css.monoRow}>
            <div>
              <div className={css.componentLabel}>{ctx.label}</div>
              <div className={css.monoSample} style={{ fontFamily: monoToggles[ctx.key] ? 'var(--font-mono)' : 'var(--font-body)' }}>
                {ctx.sample}
              </div>
            </div>
            <Toggle value={!!monoToggles[ctx.key]} onChange={() => toggleMono(ctx.key)} onLabel={text.labels.toggleOn} offLabel={text.labels.toggleOff} />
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

      {/* ── 14. Seletor de Tipo — Variações ── */}
      <Section title="Seletor de Tipo — Variações" defaultOpen>
        <p className={css.desc}>
          6 variações de design para o seletor de tipo de post no Composer,
          explorando abordagens segmented (B) e colapsavel (D) — e misturas dos dois.
          Cada demo é interativa.
        </p>
        <TypeSelectorVariations />
      </Section>

      {/* ── 13. Rodas — Propostas de Redesign ── */}
      <Section title="Rodas — Propostas de Redesign" defaultOpen>
        <p className={css.desc}>
          5 exploracoes de redesign para a tela de Rodas, harmonizadas com o design system
          e o ultimo redesign da Agenda (tiras aquarela, tipografia funcional, paleta terrosa).
        </p>
        <RodasVariations />
        <div style={{ marginTop: 20 }}>
          <div className={css.subTitle}>Notas sobre cada versao</div>
          {RODAS_VARIATION_NOTES.map(([title, desc]) => (
            <div key={title} style={{ marginBottom: 8 }}>
              <span className={css.componentLabel} style={{ fontSize: 12 }}>{title}</span>
              <p className={css.desc} style={{ marginTop: 2 }}>{desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* ── 15. Custom Sections — Tipos de secao ── */}
      <Section title="Custom Sections — Tipos de secao" defaultOpen>
        <p className={css.desc}>
          4 tipos de secao custom: Pagina (blocos editaveis), Caixa em lista,
          Caixa em grid (galeria), e Drawer (conteudo longo como cifras).
        </p>
        <CustomSectionVariations />
        <div style={{ marginTop: 20 }}>
          <div className={css.subTitle}>Notas sobre cada tipo</div>
          {CS_VARIATION_NOTES.map(([title, desc]) => (
            <div key={title} style={{ marginBottom: 8 }}>
              <span className={css.componentLabel} style={{ fontSize: 12 }}>{title}</span>
              <p className={css.desc} style={{ marginTop: 2 }}>{desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* ── 16. FormBuilder — Variacoes de design ── */}
      <Section title="FormBuilder — Variacoes de design" defaultOpen>
        <p className={css.desc}>
          15 variacoes de design para o FormBuilder (definicao de campos) e Entry Form
          (formulario de preenchimento). D1-D5 exploram paradigmas classicos. D6-D15
          focam em <strong>Stickers/Sticky Notes</strong> e <strong>Accordion Organico</strong>,
          todos com entry forms no estilo Composer (card branco, borda soil, botao circular).
        </p>
        <FormBuilderVariations />
        <div style={{ marginTop: 20 }}>
          <div className={css.subTitle}>Notas sobre cada variacao</div>
          {FB_VARIATION_NOTES.map(([title, desc]) => (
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
