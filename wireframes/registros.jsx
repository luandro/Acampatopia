import { useState, useRef, useCallback } from "react";

/* ── Scroll-to-hide header hook ── */
const useScrollHeader = (threshold = 8) => {
  const [visible, setVisible] = useState(true);
  const lastY = useRef(0);
  const onScroll = useCallback((e) => {
    const y = e.target.scrollTop;
    if (Math.abs(y - lastY.current) < threshold) return;
    setVisible(y < lastY.current || y < 10);
    lastY.current = y;
  }, [threshold]);
  return { headerVisible: visible, onScroll };
};

/* ── Design tokens ── */
const c = {
  bg: "#F8F5F0", surface: "#FFFFFF", soil: "#3D2E1F", soilMid: "#5C4A37",
  leaf: "#4A7C59", leafSoft: "#6B9E78", leafBg: "#ECF3E8",
  clay: "#C67D4A", clayLight: "#F5E6D8",
  sand: "#EAE4DA", sandMid: "#D8D0C4",
  ink: "#2A2520", inkSoft: "#5A5248", inkMuted: "#8A8278", inkLight: "#BAB4AA",
  white: "#FFFFFF", red: "#BF4E3A", redBg: "#FEF0EC",
  gold: "#C89B2A", goldBg: "#FDF8EA",
};

const mono = `'SF Mono', 'Cascadia Code', 'Courier New', monospace`;
const serif = `'Georgia', 'Palatino', serif`;
const body = `-apple-system, 'Segoe UI', system-ui, sans-serif`;

/* ── Icons ── */
const Icon = ({ d, size = 22, color = c.ink, stroke = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const Icons = {
  chat: (co) => <Icon color={co} d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" size={18} />,
  tag: (co) => <Icon color={co} d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82zM7 7h.01" size={14} />,
  image: (co) => <Icon color={co} d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 21" size={16} />,
  edit: (co) => <Icon color={co} d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" size={16} />,
  bulb: (co) => <Icon color={co} d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z" size={16} />,
  link: (co) => <Icon color={co} d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" size={18} />,
  book: (co) => <Icon color={co} d="M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" size={18} />,
  search: (co) => <Icon color={co} d="M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35" size={16} />,
  pin: (co) => <Icon color={co} d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0zM12 13a3 3 0 100-6 3 3 0 000 6z" size={16} />,
  eye: (co) => <Icon color={co} d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" size={14} />,
  x: (co) => <Icon color={co} d="M18 6L6 18M6 6l12 12" size={14} />,
  megaphone: (co) => <Icon color={co} d="M3 11l18-5v12L3 13v-2zM11 17.5V22h2v-4.5M21 11.5a4 4 0 010 1" size={16} />,
  bookmark: (co) => <Icon color={co} d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" size={16} />,
  openBook: (co) => <Icon color={co} d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" size={16} />,
  question: (co) => <Icon color={co} d="M12 22a10 10 0 100-20 10 10 0 000 20zM9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01" size={16} />,
  send: (co) => <Icon color={co} d="M22 2L11 13M22 2l-7 20-4-9-9-4z" size={18} />,
};

/* ── Shared components ── */
const Avatar = ({ size }) => (
  <div style={{
    width: size || 38, height: size || 38, borderRadius: "50%",
    background: c.leafBg, display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: Math.round((size || 38) * 0.45), flexShrink: 0,
  }}>🌱</div>
);

const Phone = ({ children }) => (
  <div style={{
    width: 375, height: 812, borderRadius: 40, background: c.bg,
    border: "6px solid #1a1a1a", overflow: "hidden",
    display: "flex", flexDirection: "column",
    boxShadow: "0 12px 48px rgba(0,0,0,0.4)",
    position: "relative",
  }}>
    {children}
  </div>
);

/* ── Nav ── */
const Nav = () => (
  <div style={{
    display: "flex", justifyContent: "space-around", padding: "10px 0 28px",
    background: c.bg, borderTop: `1px solid ${c.sand}`, flexShrink: 0,
  }}>
    {["Agenda", "Registros", "Rodas", "Gente", "Mapa"].map((label, i) => (
      <div key={label} style={{
        display: "flex", flexDirection: "column", alignItems: "center", gap: 3, cursor: "pointer",
      }}>
        <div style={{
          width: 22, height: 22, borderRadius: "50%",
          background: i === 1 ? c.soil : c.sand,
        }} />
        <span style={{
          fontFamily: body, fontSize: 10, fontWeight: i === 1 ? 700 : 400,
          color: i === 1 ? c.soil : c.inkLight,
        }}>{label}</span>
      </div>
    ))}
  </div>
);

/* ═══════════════════════════════════════════════════
   REGISTROS (Mural) — Tela principal
   ═══════════════════════════════════════════════════ */

const RegistrosScreen = () => {
  const [composerOpen, setComposerOpen] = useState(false);
  const [postType, setPostType] = useState(null);
  const [actFilter, setActFilter] = useState(null);
  const [actSearch, setActSearch] = useState("");
  const [showActFilter, setShowActFilter] = useState(false);
  const [typeFilter, setTypeFilter] = useState(null);
  const [showTypeFilter, setShowTypeFilter] = useState(false);
  const [spaceFilter, setSpaceFilter] = useState(null);
  const [showSpaceFilter, setShowSpaceFilter] = useState(false);
  const { headerVisible, onScroll } = useScrollHeader();

  /* ── Data ── */

  const activities = ["Oficina de compostagem", "Hack session: sensores", "Oficina fermentação", "Trilha na cachoeira", "Roda de violão", "Yoga ao nascer do sol", "Café coletivo"];
  const spaces = ["Gramado", "Cozinha", "Galpão", "Entrada", "Área do fogo"];

  const days = [
    {
      label: "Hoje — Sábado, 15",
      posts: [
        { id: 0, who: "Org.", t: "30 min", txt: "Atenção: o jantar de hoje vai ser às 19h30 em vez de 19h. A cozinha pediu mais tempo pra preparar o prato especial 🍲", type: "note", replies: 1, space: "Cozinha" },
        { id: 1, who: "João", t: "1h", txt: "Alguém viu minha garrafa azul? Deixei perto do galpão 😅", type: "question", replies: 2, space: "Galpão" },
        { id: 2, who: "Ana", t: "2h", txt: "A oficina de compostagem tá demais 🌱", type: "photo", photo: true, replies: 5, activity: "Oficina de compostagem", space: "Galpão" },
        { id: 3, who: "Pedro", t: "2h", txt: "Dica: o café do lado esquerdo da cozinha é o bom ☕", type: "tip", replies: 0, space: "Cozinha" },
        { id: 4, who: "Gabi", t: "3h", txt: "E se montássemos sensores de umidade na horta com Arduino? Daria pra integrar com o sistema de irrigação", type: "idea", replies: 8, activity: "Hack session: sensores", space: "Galpão" },
        { id: 7, who: "Dani", t: "3h", txt: "Alguém sabe a diferença entre compostagem termofílica e vermicompostagem? Na oficina falaram rápido e não consegui anotar", type: "question", replies: 3, activity: "Oficina de compostagem", space: "Galpão" },
      ]
    },
    {
      label: "Sexta, 14",
      posts: [
        { id: 5, who: "Felipe", t: "ontem", txt: "Primeira noite no acampamento. O céu aqui é outro nível 🌌", type: "photo", photo: true, replies: 12, space: "Gramado" },
        { id: 6, who: "Dani", t: "ontem", txt: "Receita do fermentado de gengibre que compartilhei na oficina: 1L de água, 2 colheres de açúcar mascavo, gengibre ralado...", type: "tip", replies: 4, activity: "Oficina fermentação", space: "Cozinha" },
      ]
    },
  ];

  /* ── Type system ── */

  const typeConfig = {
    note:     { icon: Icons.edit,     color: c.inkMuted, bg: c.sand,    label: "Nota" },
    photo:    { icon: Icons.image,    color: c.clay,     bg: c.clayLight, label: "Momento" },
    idea:     { icon: Icons.bulb,     color: c.gold,     bg: c.goldBg,  label: "Ideia" },
    question: { icon: Icons.question, color: "#6B7BA5",  bg: "#EEF0F6", label: "Dúvida" },
    tip:      { icon: Icons.openBook,     color: "#7B6BA5",  bg: "#F0EEF6", label: "Dica" },
  };

  const types = [
    { id: "note",     icon: Icons.edit,     label: "Nota",    color: c.inkMuted, bg: c.sand },
    { id: "photo",    icon: Icons.image,    label: "Momento", color: c.clay,     bg: c.clayLight },
    { id: "idea",     icon: Icons.bulb,     label: "Ideia",   color: c.gold,     bg: c.goldBg },
    { id: "question", icon: Icons.question, label: "Dúvida",  color: "#6B7BA5",  bg: "#EEF0F6" },
    { id: "tip",      icon: Icons.openBook,     label: "Dica",    color: "#7B6BA5",  bg: "#F0EEF6" },
  ];

  /* ── Filtering ── */

  const filteredActivities = actSearch
    ? activities.filter(a => a.toLowerCase().includes(actSearch.toLowerCase()))
    : activities;

  let filteredDays = days.map(d => ({
    ...d,
    posts: d.posts.filter(p => {
      if (actFilter && p.activity !== actFilter) return false;
      if (typeFilter && p.type !== typeFilter) return false;
      if (spaceFilter && p.space !== spaceFilter) return false;
      return true;
    })
  })).filter(d => d.posts.length > 0);

  const hasFilters = actFilter || typeFilter || spaceFilter;
  const totalFiltered = filteredDays.reduce((s, d) => s + d.posts.length, 0);

  const go = (screen) => console.log("navigate →", screen);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

      {/* ── Header (scroll-to-hide) ── */}
      <div style={{
        padding: "0 24px 6px", flexShrink: 0,
        transition: "transform 280ms ease, opacity 280ms ease, max-height 280ms ease",
        transform: headerVisible ? "translateY(0)" : "translateY(-100%)",
        opacity: headerVisible ? 1 : 0,
        maxHeight: headerVisible ? 60 : 0, overflow: "hidden",
      }}>
        <h1 style={{ margin: 0, fontFamily: serif, fontSize: 22, fontWeight: 700, color: c.soil }}>Registros</h1>
        <p style={{ margin: "2px 0 0", fontFamily: body, fontSize: 12, color: c.inkMuted }}>Diário coletivo do acampamento</p>
      </div>

      {/* ── Caderno pessoal link ── */}
      <div style={{ padding: "0 20px 10px", flexShrink: 0 }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
          padding: "10px 16px", background: c.clayLight, borderRadius: 12,
          border: `1.5px solid ${c.clay}22`,
        }}>
          {Icons.book(c.clay)}
          <div style={{ flex: 1 }}>
            <span style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.clay }}>Caderno pessoal</span>
            <span style={{ fontFamily: body, fontSize: 12, color: c.inkMuted, marginLeft: 8 }}>Só você vê</span>
          </div>
          <span style={{
            fontFamily: body, fontSize: 12, color: c.clay, fontWeight: 500,
            padding: "3px 10px", background: "rgba(198,125,74,0.15)", borderRadius: 8,
          }}>Abrir →</span>
        </div>
      </div>

      {/* ── Composer ── */}
      <div style={{ padding: "0 20px 10px", flexShrink: 0 }}>
        <div style={{
          background: c.white, borderRadius: 14,
          border: `1.5px solid ${composerOpen ? c.soil : c.sand}`,
          padding: composerOpen ? "14px 16px" : "12px 16px",
          transition: "all 0.15s",
        }}>
          <div onClick={() => !composerOpen && setComposerOpen(true)} style={{
            fontFamily: body, fontSize: 14, color: c.inkLight,
            cursor: composerOpen ? "text" : "pointer",
            marginBottom: composerOpen ? 10 : 0,
            minHeight: composerOpen ? 36 : "auto",
          }}>
            {composerOpen ? "O que está acontecendo?" : "Registrar algo no mural coletivo..."}
          </div>

          {composerOpen && (<>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 4,
              padding: "4px 10px", background: c.leafBg, borderRadius: 8, marginBottom: 10,
            }}>
              {Icons.eye(c.leaf)}
              <span style={{ fontFamily: body, fontSize: 11, color: c.leaf, fontWeight: 500 }}>Visível para todos no acampamento</span>
            </div>

            <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
              {types.map(tp => (
                <div key={tp.id} onClick={() => setPostType(postType === tp.id ? null : tp.id)} style={{
                  display: "flex", alignItems: "center", gap: 4,
                  padding: "4px 10px", borderRadius: 18, cursor: "pointer",
                  background: postType === tp.id ? tp.bg : "transparent",
                  border: `1.5px solid ${postType === tp.id ? tp.color : c.sandMid}`,
                  transition: "all 0.15s",
                }}>
                  {tp.icon(postType === tp.id ? tp.color : c.inkLight)}
                  <span style={{
                    fontFamily: body, fontSize: 11,
                    color: postType === tp.id ? tp.color : c.inkMuted,
                    fontWeight: postType === tp.id ? 600 : 400,
                  }}>{tp.label}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 4,
                padding: "4px 10px", borderRadius: 8, cursor: "pointer",
                border: `1px dashed ${c.sandMid}`,
              }}>
                {Icons.tag(c.inkLight)}
                <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>Vincular atividade</span>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <div onClick={() => { setComposerOpen(false); setPostType(null); }} style={{
                  fontFamily: body, fontSize: 12, color: c.inkLight, cursor: "pointer",
                }}>Cancelar</div>
                <div style={{
                  padding: "7px 16px", background: c.soil, color: c.bg,
                  borderRadius: 10, fontFamily: body, fontSize: 12, fontWeight: 600, cursor: "pointer",
                }}>Registrar</div>
              </div>
            </div>
          </>)}
        </div>
      </div>

      {/* ── Filters ── */}
      <div style={{ padding: "0 20px 8px", flexShrink: 0, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>

        {/* Activity filter */}
        <div style={{ position: "relative" }}>
          <div onClick={() => { setShowActFilter(!showActFilter); setShowSpaceFilter(false); setShowTypeFilter(false); }} style={{
            padding: "5px 11px", borderRadius: 20, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 4,
            background: actFilter ? c.leafBg : "transparent",
            border: `1.5px solid ${actFilter ? c.leaf : c.sandMid}`,
          }}>
            {Icons.tag(actFilter ? c.leaf : c.inkLight)}
            <span style={{
              fontFamily: body, fontSize: 11,
              color: actFilter ? c.leaf : c.inkMuted,
              fontWeight: actFilter ? 600 : 400,
              maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>{actFilter || "Atividade"}</span>
            {actFilter && (
              <div onClick={(e) => { e.stopPropagation(); setActFilter(null); setActSearch(""); setShowActFilter(false); }} style={{
                marginLeft: 1, cursor: "pointer", display: "flex",
              }}>{Icons.x(c.leaf)}</div>
            )}
          </div>
          {showActFilter && (
            <div style={{
              position: "absolute", top: "calc(100% + 6px)", left: 0,
              background: c.white, borderRadius: 14, padding: 6,
              border: `1.5px solid ${c.sand}`,
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
              zIndex: 10, minWidth: 240,
            }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "8px 12px", margin: "2px 2px 6px",
                background: c.bg, borderRadius: 10,
                border: `1.5px solid ${c.sand}`,
              }}>
                {Icons.search(c.inkLight)}
                <div style={{
                  fontFamily: body, fontSize: 13, color: actSearch ? c.ink : c.inkLight, flex: 1,
                }}>{actSearch || "Buscar atividade..."}</div>
              </div>
              <div style={{ maxHeight: 160, overflowY: "auto" }}>
                {filteredActivities.map((a, i) => (
                  <div key={i} onClick={() => { setActFilter(a); setShowActFilter(false); setActSearch(""); }} style={{
                    padding: "9px 12px", borderRadius: 10, cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 8,
                    background: actFilter === a ? c.leafBg : "transparent",
                  }}>
                    <span style={{
                      fontFamily: body, fontSize: 13,
                      color: actFilter === a ? c.leaf : c.ink,
                      fontWeight: actFilter === a ? 600 : 400,
                    }}>{a}</span>
                  </div>
                ))}
                {filteredActivities.length === 0 && (
                  <div style={{ padding: "12px", fontFamily: body, fontSize: 12, color: c.inkLight, textAlign: "center" }}>
                    Nenhuma encontrada
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Type filter */}
        <div style={{ position: "relative" }}>
          <div onClick={() => { setShowTypeFilter(!showTypeFilter); setShowActFilter(false); setShowSpaceFilter(false); }} style={{
            padding: "5px 11px", borderRadius: 20, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 4,
            background: typeFilter ? typeConfig[typeFilter].bg : "transparent",
            border: `1.5px solid ${typeFilter ? typeConfig[typeFilter].color : c.sandMid}`,
          }}>
            {typeFilter ? typeConfig[typeFilter].icon(typeConfig[typeFilter].color) : Icons.edit(c.inkLight)}
            <span style={{
              fontFamily: body, fontSize: 11,
              color: typeFilter ? typeConfig[typeFilter].color : c.inkMuted,
              fontWeight: typeFilter ? 600 : 400,
            }}>{typeFilter ? typeConfig[typeFilter].label : "Tipo"}</span>
            {typeFilter && (
              <div onClick={(e) => { e.stopPropagation(); setTypeFilter(null); setShowTypeFilter(false); }} style={{
                marginLeft: 1, cursor: "pointer", display: "flex",
              }}>{Icons.x(typeConfig[typeFilter].color)}</div>
            )}
          </div>
          {showTypeFilter && (
            <div style={{
              position: "absolute", top: "calc(100% + 6px)", left: 0,
              background: c.white, borderRadius: 14, padding: 6,
              border: `1.5px solid ${c.sand}`,
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
              zIndex: 10, minWidth: 160,
            }}>
              {types.map((tp) => (
                <div key={tp.id} onClick={() => { setTypeFilter(tp.id); setShowTypeFilter(false); }} style={{
                  padding: "9px 12px", borderRadius: 10, cursor: "pointer",
                  display: "flex", alignItems: "center", gap: 8,
                  background: typeFilter === tp.id ? tp.bg : "transparent",
                }}>
                  {tp.icon(typeFilter === tp.id ? tp.color : c.inkMuted)}
                  <span style={{
                    fontFamily: body, fontSize: 13,
                    color: typeFilter === tp.id ? tp.color : c.ink,
                    fontWeight: typeFilter === tp.id ? 600 : 400,
                  }}>{tp.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Space filter */}
        <div style={{ position: "relative" }}>
          <div onClick={() => { setShowSpaceFilter(!showSpaceFilter); setShowActFilter(false); setShowTypeFilter(false); }} style={{
            padding: "5px 11px", borderRadius: 20, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 4,
            background: spaceFilter ? c.clayLight : "transparent",
            border: `1.5px solid ${spaceFilter ? c.clay : c.sandMid}`,
          }}>
            {Icons.pin(spaceFilter ? c.clay : c.inkLight)}
            <span style={{
              fontFamily: body, fontSize: 11,
              color: spaceFilter ? c.clay : c.inkMuted,
              fontWeight: spaceFilter ? 600 : 400,
            }}>{spaceFilter || "Espaço"}</span>
            {spaceFilter && (
              <div onClick={(e) => { e.stopPropagation(); setSpaceFilter(null); setShowSpaceFilter(false); }} style={{
                marginLeft: 1, cursor: "pointer", display: "flex",
              }}>{Icons.x(c.clay)}</div>
            )}
          </div>
          {showSpaceFilter && (
            <div style={{
              position: "absolute", top: "calc(100% + 6px)", left: 0,
              background: c.white, borderRadius: 14, padding: 6,
              border: `1.5px solid ${c.sand}`,
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
              zIndex: 10, minWidth: 180,
            }}>
              {spaces.map((s, i) => (
                <div key={i} onClick={() => { setSpaceFilter(s); setShowSpaceFilter(false); }} style={{
                  padding: "9px 12px", borderRadius: 10, cursor: "pointer",
                  display: "flex", alignItems: "center", gap: 8,
                  background: spaceFilter === s ? c.leafBg : "transparent",
                }}>
                  {Icons.pin(spaceFilter === s ? c.leaf : c.inkLight)}
                  <span style={{
                    fontFamily: body, fontSize: 13,
                    color: spaceFilter === s ? c.leaf : c.ink,
                    fontWeight: spaceFilter === s ? 600 : 400,
                  }}>{s}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {hasFilters && (
          <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight, marginLeft: "auto" }}>
            {totalFiltered} registro{totalFiltered !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* ── Feed ── */}
      <div onScroll={onScroll} style={{ flex: 1, overflowY: "auto", padding: "0 20px 16px" }}>
        {filteredDays.length === 0 && (
          <div style={{ textAlign: "center", padding: "40px 20px", fontFamily: body, fontSize: 14, color: c.inkLight, lineHeight: 1.6 }}>
            Nenhum registro encontrado<br/>com esses filtros.
          </div>
        )}
        {filteredDays.map((day, di) => (
          <div key={di}>
            <div style={{
              display: "flex", alignItems: "center", gap: 12, padding: "10px 0 8px",
            }}>
              <div style={{ fontFamily: serif, fontSize: 14, fontWeight: 700, color: c.soil }}>{day.label}</div>
              <div style={{ flex: 1, height: 1, background: c.sand }} />
              <span style={{ fontFamily: mono, fontSize: 10, color: c.inkLight }}>{day.posts.length}</span>
            </div>

            {day.posts.map((p) => {
              const tc = typeConfig[p.type] || typeConfig.note;
              return (
                <div key={p.id} style={{
                  background: c.white,
                  borderRadius: 14, padding: "14px 16px",
                  border: `1px solid ${c.sand}`,
                  marginBottom: 8, borderLeft: `3.5px solid ${tc.color}`,
                }}>
                  {/* Type icon left + bookmark right */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                    <div style={{
                      width: 24, height: 24, borderRadius: 7, background: tc.bg,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>{tc.icon(tc.color)}</div>
                    <div style={{ cursor: "pointer", display: "flex", opacity: 0.45 }}>
                      {Icons.bookmark(c.inkLight)}
                    </div>
                  </div>

                  <p style={{ margin: 0, fontFamily: body, fontSize: 14, color: c.ink, lineHeight: 1.6 }}>{p.txt}</p>

                  {p.photo && (
                    <div style={{
                      marginTop: 10, height: 80, borderRadius: 10, background: c.leafBg,
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                    }}>
                      {Icons.image(c.leafSoft)}
                      <span style={{ fontFamily: body, fontSize: 12, color: c.leafSoft }}>foto</span>
                    </div>
                  )}

                  {p.activity && (
                    <div style={{
                      display: "inline-flex", alignItems: "center", gap: 4,
                      padding: "3px 10px", background: c.leafBg, borderRadius: 6,
                      marginTop: 10, cursor: "pointer",
                    }}>
                      {Icons.tag(c.leaf)}
                      <span style={{ fontFamily: body, fontSize: 11, color: c.leaf, fontWeight: 500 }}>{p.activity}</span>
                    </div>
                  )}

                  <div style={{
                    marginTop: 10, paddingTop: 8, borderTop: `1px solid ${c.sand}`,
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, cursor: "pointer" }}>
                      {Icons.chat(c.inkLight)}
                      <span style={{
                        fontFamily: body, fontSize: 12,
                        color: p.replies > 0 ? c.inkSoft : c.inkLight,
                        fontWeight: p.replies > 0 ? 500 : 400,
                      }}>
                        {p.replies > 0 ? `${p.replies} resposta${p.replies > 1 ? "s" : ""}` : "Responder"}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                      <Avatar size={20} />
                      <span style={{ fontFamily: body, fontSize: 12, color: c.inkMuted, fontWeight: 500 }}>{p.who}</span>
                      <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>{p.t}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── App wrapper ── */

export default function App() {
  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "#2A2520", padding: 24,
    }}>
      <Phone>
        <RegistrosScreen />
        <Nav />
      </Phone>
    </div>
  );
}
