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

const S = {
  ONBOARD: "onboard",
  PROFILE: "profile",
  HOME: "home",
  ACTIVITY: "activity",
  MURAL: "mural",
  NOTEBOOK: "notebook",
  GENTE: "gente",
  GENTE_MSGS: "gente_msgs",
  PERSON: "person",
  CHAT: "chat",
  THREAD: "thread",
  REDE: "rede",
  NODE: "node",
  CREATE_NODE: "create_node",
  NOTE_DETAIL: "note_detail",
  MAP: "map",
  TAG: "tag",
};

const c = {
  bg: "#F8F5F0",
  surface: "#FFFFFF",
  soil: "#3D2E1F",
  soilMid: "#5C4A37",
  leaf: "#4A7C59",
  leafSoft: "#6B9E78",
  leafBg: "#ECF3E8",
  clay: "#C67D4A",
  clayLight: "#F5E6D8",
  sand: "#EAE4DA",
  sandMid: "#D8D0C4",
  ink: "#2A2520",
  inkSoft: "#5A5248",
  inkMuted: "#8A8278",
  inkLight: "#BAB4AA",
  white: "#FFFFFF",
  red: "#BF4E3A",
  redBg: "#FEF0EC",
  gold: "#C89B2A",
  goldBg: "#FDF8EA",
};

const mono = `'SF Mono', 'Cascadia Code', 'Courier New', monospace`;
const serif = `'Georgia', 'Palatino', serif`;
const body = `-apple-system, 'Segoe UI', system-ui, sans-serif`;

const Icon = ({ d, size = 22, color = c.ink, stroke = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const Icons = {
  calendar: (co) => <Icon color={co} d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />,
  board: (co) => <Icon color={co} d="M4 4h16v16H4zM4 9h16M9 4v16" />,
  people: (co) => <Icon color={co} d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />,
  map: (co) => <Icon color={co} d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4zM8 2v16M16 6v16" />,
  back: (co) => <Icon color={co} d="M19 12H5M12 19l-7-7 7-7" size={20} />,
  check: (co) => <Icon color={co} d="M20 6L9 17l-5-5" size={18} />,
  plus: (co) => <Icon color={co} d="M12 5v14M5 12h14" size={18} />,
  send: (co) => <Icon color={co} d="M22 2L11 13M22 2l-7 20-4-9-9-4z" size={18} />,
  camera: (co) => <Icon color={co} d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2zM12 17a4 4 0 100-8 4 4 0 000 8z" size={18} />,
  link: (co) => <Icon color={co} d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" size={18} />,
  book: (co) => <Icon color={co} d="M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" size={18} />,
  search: (co) => <Icon color={co} d="M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35" size={16} />,
  pin: (co) => <Icon color={co} d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0zM12 13a3 3 0 100-6 3 3 0 000 6z" size={16} />,
  sync: (co) => <Icon color={co} d="M1 4v6h6M23 20v-6h-6M20.49 9A9 9 0 005.64 5.64L1 10M23 14l-4.64 4.36A9 9 0 013.51 15" size={14} />,
  eye: (co) => <Icon color={co} d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" size={14} />,
  chat: (co) => <Icon color={co} d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" size={18} />,
  star: (co) => <Icon color={co} d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" size={16} />,
  clock: (co) => <Icon color={co} d="M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2" size={16} />,
  filter: (co) => <Icon color={co} d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" size={16} />,
  x: (co) => <Icon color={co} d="M18 6L6 18M6 6l12 12" size={14} />,
  edit: (co) => <Icon color={co} d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" size={16} />,
  bulb: (co) => <Icon color={co} d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z" size={16} />,
  image: (co) => <Icon color={co} d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 21" size={16} />,
  tag: (co) => <Icon color={co} d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82zM7 7h.01" size={14} />,
  megaphone: (co) => <Icon color={co} d="M3 11l18-5v12L3 13v-2zM11 17.5V22h2v-4.5M21 11.5a4 4 0 010 1" size={16} />,
  network: (co) => <Icon color={co} d="M12 2a3 3 0 00-3 3c0 .9.4 1.7 1 2.2L7.5 10.5A3 3 0 005 9a3 3 0 00-3 3 3 3 0 003 3c.9 0 1.7-.4 2.2-1l2.5 2.5A3 3 0 009 19a3 3 0 003 3 3 3 0 003-3c0-.9-.4-1.7-1-2.2l2.5-2.5c.5.6 1.3 1 2.2 1a3 3 0 003-3 3 3 0 00-3-3c-.9 0-1.7.4-2.2 1l-2.5-3.3c.6-.5 1-1.3 1-2.2a3 3 0 00-3-2.8z" size={22} />,
  hash: (co) => <Icon color={co} d="M12 22a10 10 0 100-20 10 10 0 000 20zM12 16a4 4 0 100-8 4 4 0 000 8z" size={20} />,
  bookmark: (co) => <Icon color={co} d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" size={16} />,
  question: (co) => <Icon color={co} d="M12 22a10 10 0 100-20 10 10 0 000 20zM9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01" size={16} />,
  openBook: (co) => <Icon color={co} d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" size={16} />,
};

/* ── Shared ── */

const Phone = ({ children }) => (
  <div style={{
    width: 375, height: 780, borderRadius: 44, background: "#1a1714",
    padding: 8, boxShadow: "0 30px 80px rgba(0,0,0,0.35)",
  }}>
    <div style={{
      width: "100%", height: "100%", borderRadius: 36, background: c.bg,
      overflow: "hidden", display: "flex", flexDirection: "column",
    }}>
      <div style={{ height: 50, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <div style={{ width: 126, height: 30, background: "#1a1714", borderRadius: 15 }} />
      </div>
      {children}
    </div>
  </div>
);

const Nav = ({ active, go }) => {
  const tabs = [
    { id: S.REDE, icon: Icons.hash, label: "Rodas" },
    { id: S.MURAL, icon: Icons.board, label: "Registros" },
    { id: S.HOME, icon: Icons.calendar, label: "Agenda" },
    { id: S.GENTE, icon: Icons.people, label: "Gente" },
    { id: S.MAP, icon: Icons.map, label: "Mapa" },
  ];
  return (
    <div style={{
      height: 72, background: c.white, borderTop: `1px solid ${c.sand}`,
      display: "flex", alignItems: "flex-start", justifyContent: "space-around",
      paddingTop: 10, flexShrink: 0,
    }}>
      {tabs.map(t => {
        const on = active === t.id;
        return (
          <div key={t.id} onClick={() => go(t.id)} style={{
            display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
            cursor: "pointer", minWidth: 56, padding: "4px 0",
          }}>
            <div style={{ opacity: on ? 1 : 0.32, transition: "opacity 0.2s", position: "relative" }}>
              {t.icon(on ? c.soil : c.ink)}
              {t.id === S.GENTE && (
                <div style={{
                  position: "absolute", top: -2, right: -6,
                  width: 8, height: 8, borderRadius: 4, background: c.leaf,
                  border: `2px solid ${c.white}`,
                }} />
              )}
            </div>
            <span style={{
              fontFamily: body, fontSize: 11, letterSpacing: 0.2,
              color: on ? c.soil : c.inkLight, fontWeight: on ? 700 : 500,
            }}>{t.label}</span>
          </div>
        );
      })}
    </div>
  );
};

const TopBar = ({ title, sub, right, compact, visible = true }) => (
  <div style={{
    padding: compact ? "0px 24px 8px" : "2px 24px 16px", flexShrink: 0,
    transition: "transform 280ms ease, opacity 280ms ease",
    transform: visible ? "translateY(0)" : "translateY(-100%)",
    opacity: visible ? 1 : 0,
    overflow: "hidden",
    maxHeight: visible ? 80 : 0,
    transitionProperty: "transform, opacity, max-height",
    transitionDuration: "280ms, 280ms, 280ms",
  }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
      <div>
        <h1 style={{
          margin: 0, fontFamily: serif, fontSize: compact ? 22 : 26, fontWeight: 700,
          color: c.soil, letterSpacing: -0.3,
        }}>{title}</h1>
        {sub && <p style={{ margin: "2px 0 0", fontFamily: body, fontSize: 12, color: c.inkMuted }}>{sub}</p>}
      </div>
      {right}
    </div>
  </div>
);

const Back = ({ go, to, label }) => (
  <div onClick={() => go(to)} style={{
    padding: "8px 20px 2px", display: "flex", alignItems: "center", gap: 6, cursor: "pointer",
  }}>
    {Icons.back(c.inkMuted)}
    <span style={{ fontFamily: body, fontSize: 13, color: c.inkMuted }}>{label || "Voltar"}</span>
  </div>
);

const Avatar = ({ emoji, size, ring }) => (
  <div style={{
    width: size || 38, height: size || 38, borderRadius: "50%",
    background: c.leafBg, display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: (size || 38) * 0.47, flexShrink: 0,
    border: ring ? `2.5px solid ${c.leaf}` : `1.5px solid ${c.sand}`,
  }}>{emoji || "🌱"}</div>
);

const Label = ({ children }) => (
  <div style={{
    fontFamily: mono, fontSize: 10, letterSpacing: 1.5,
    textTransform: "uppercase", color: c.inkMuted, marginBottom: 10,
  }}>{children}</div>
);

const SyncBadge = () => (
  <div style={{
    display: "flex", alignItems: "center", gap: 5,
    padding: "5px 10px", background: c.leafBg, borderRadius: 8,
  }}>
    {Icons.sync(c.leaf)}
    <span style={{ fontFamily: mono, fontSize: 10, color: c.leaf }}>2</span>
  </div>
);

const SubTabs = ({ active, onSwitch, tabs }) => (
  <div style={{
    display: "flex", margin: "0 24px 14px", background: c.sand, borderRadius: 12, padding: 3,
  }}>
    {tabs.map((t, i) => (
      <div key={i} onClick={() => onSwitch(t.id)} style={{
        flex: 1, padding: "9px 0", textAlign: "center", borderRadius: 10,
        fontFamily: body, fontSize: 14, fontWeight: active === t.id ? 600 : 400,
        color: active === t.id ? c.soil : c.inkMuted,
        background: active === t.id ? c.white : "transparent",
        cursor: "pointer", transition: "all 0.15s",
        boxShadow: active === t.id ? "0 1px 3px rgba(0,0,0,0.06)" : "none",
        display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
      }}>
        {t.label}
        {t.badge > 0 && (
          <span style={{
            minWidth: 18, height: 18, borderRadius: 9,
            background: active === t.id ? c.leaf : c.inkLight,
            color: c.white, fontFamily: body, fontSize: 10, fontWeight: 700,
            display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "0 5px",
          }}>{t.badge}</span>
        )}
      </div>
    ))}
  </div>
);

/* ── Screens ── */

const Onboard = ({ go }) => {
  const filled = ["aroeira", "sabiá"];
  const typing = "pit";

  return (
    <div style={{
      flex: 1, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", padding: "40px 28px", gap: 0,
    }}>
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{
          fontFamily: mono, fontSize: 10, letterSpacing: 3, color: c.inkMuted,
          textTransform: "uppercase", marginBottom: 14,
        }}>bem-vindo ao</div>
        <h1 style={{
          margin: 0, fontFamily: serif, fontSize: 42, fontWeight: 700,
          color: c.soil, lineHeight: 1.1, letterSpacing: -1,
        }}>
          <span style={{ color: c.leaf }}>Lab</span>
          <span style={{ color: c.clay }}>Lab</span>
        </h1>
        <p style={{ margin: "8px 0 0", fontFamily: body, fontSize: 13, color: c.inkMuted }}>acampamento</p>
      </div>

      <p style={{
        fontFamily: body, fontSize: 14, color: c.inkSoft, textAlign: "center",
        lineHeight: 1.5, margin: "0 0 20px",
      }}>Digite as 3 palavras que você recebeu</p>

      <div style={{ width: "100%", maxWidth: 280, display: "flex", flexDirection: "column", gap: 12, marginBottom: 28 }}>
        {[0,1,2].map(i => {
          const val = i < 2 ? filled[i] : typing;
          const isFilled = i < 2;
          const isTyping = i === 2;
          return (
            <div key={i} style={{
              display: "flex", alignItems: "center", gap: 12,
            }}>
              <div style={{
                width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                background: isFilled ? c.leaf : isTyping ? c.white : c.sand,
                border: isFilled ? "none" : `1.5px solid ${isTyping ? c.leaf : c.sandMid}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: mono, fontSize: 12, fontWeight: 700,
                color: isFilled ? c.white : c.inkMuted,
              }}>{isFilled ? Icons.check(c.white) : i + 1}</div>
              <div style={{
                flex: 1, padding: "12px 16px", borderRadius: 12,
                background: c.white,
                border: `2px solid ${isFilled ? c.leaf : isTyping ? c.soil : c.sand}`,
                fontFamily: body, fontSize: 16, fontWeight: isFilled ? 600 : 400,
                color: val ? c.soil : c.inkLight,
                display: "flex", alignItems: "center",
              }}>
                {val || `${i + 1}ª palavra`}
                {isTyping && <span style={{
                  width: 2, height: 20, background: c.soil, marginLeft: 1,
                  animation: "blink 1s infinite",
                }} />}
              </div>
            </div>
          );
        })}
      </div>

      <div onClick={() => go(S.PROFILE)} style={{
        padding: "15px 56px", background: c.soil, color: c.bg,
        borderRadius: 14, fontFamily: body, fontSize: 15, fontWeight: 600, cursor: "pointer",
        opacity: 0.4,
      }}>Entrar</div>

      <div style={{ fontFamily: mono, fontSize: 10, color: c.inkLight, letterSpacing: 1, marginTop: 24 }}>
        tecnologia · agroecologia · cultura hacker
      </div>
    </div>
  );
};

const ProfileScreen = ({ go }) => {
  const myTags = ["agroecologia", "código", "música"];
  const suggestedTags = ["trilha", "fermentação", "permacultura", "hardware", "culinária", "fotografia", "yoga"];
  const myLinks = [
    { label: "github.com/mariasilva", icon: "💻" },
  ];

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "0 24px 32px" }}>
      <div style={{ padding: "8px 0 6px" }}>
        <h1 style={{ margin: 0, fontFamily: serif, fontSize: 24, color: c.soil }}>Seu perfil</h1>
        <p style={{ margin: "4px 0 0", fontFamily: body, fontSize: 14, color: c.inkMuted }}>
          Olá, Maria! Preencha o que quiser.
        </p>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, margin: "24px 0" }}>
        <div style={{
          width: 80, height: 80, borderRadius: "50%", background: c.leafBg,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexDirection: "column", gap: 2,
          border: `2px dashed ${c.leafSoft}`, cursor: "pointer",
        }}>
          {Icons.camera(c.leaf)}
          <span style={{ fontFamily: body, fontSize: 10, color: c.leaf }}>Foto</span>
        </div>
        <div style={{ fontFamily: body, fontSize: 13, color: c.inkMuted }}>Opcional</div>
      </div>
      {[
        { label: "Nome", value: "Maria Silva" },
        { label: "Bio curta", value: "", ph: "Ex: planto código e colho feijão" },
        { label: "Email", value: "", ph: "Opcional" },
        { label: "Telefone / Signal / WhatsApp", value: "", ph: "Opcional" },
      ].map((f, i) => (
        <div key={i} style={{ marginBottom: 18 }}>
          <label style={{
            fontFamily: mono, fontSize: 10, letterSpacing: 1.5,
            textTransform: "uppercase", color: c.inkMuted, display: "block", marginBottom: 6,
          }}>{f.label}</label>
          <div style={{
            padding: "13px 16px", background: c.white, borderRadius: 12,
            border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 15,
            color: f.value ? c.ink : c.inkLight,
          }}>{f.value || f.ph}</div>
        </div>
      ))}

      {/* Outros links */}
      <div style={{ marginBottom: 24 }}>
        <label style={{
          fontFamily: mono, fontSize: 10, letterSpacing: 1.5,
          textTransform: "uppercase", color: c.inkMuted, display: "block", marginBottom: 6,
        }}>Outros links</label>
        <div style={{
          background: c.white, borderRadius: 12, border: `1.5px solid ${c.sand}`,
          overflow: "hidden",
        }}>
          {myLinks.map((lk, i) => (
            <div key={i} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "11px 16px",
              borderBottom: `1px solid ${c.sand}`,
            }}>
              <span style={{ fontSize: 14 }}>{lk.icon}</span>
              <span style={{ fontFamily: body, fontSize: 14, color: c.leaf, flex: 1 }}>{lk.label}</span>
              <div style={{ cursor: "pointer", opacity: 0.4 }}>{Icons.x(c.ink)}</div>
            </div>
          ))}
          <div style={{
            display: "flex", alignItems: "center", gap: 10, padding: "12px 16px",
          }}>
            {Icons.plus(c.inkLight)}
            <span style={{ fontFamily: body, fontSize: 14, color: c.inkLight }}>Adicionar link (site, portfólio, etc.)</span>
          </div>
        </div>
      </div>

      {/* Interesses - tag autocomplete */}
      <Label>Interesses</Label>
      <div style={{ position: "relative", marginBottom: 28 }}>
        <div style={{
          padding: "10px 14px", background: c.white,
          borderRadius: "12px 12px 0 0",
          border: `1.5px solid ${c.sand}`, borderBottom: `1px solid ${c.sand}`,
          display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center",
        }}>
          {myTags.map((t, i) => (
            <span key={i} style={{
              padding: "5px 10px 5px 12px", borderRadius: 16, fontFamily: body, fontSize: 13,
              background: c.soil, color: c.bg, display: "flex", alignItems: "center", gap: 5,
            }}>
              {t}
              <span style={{ cursor: "pointer", opacity: 0.6, fontSize: 11 }}>✕</span>
            </span>
          ))}
          <span style={{
            fontFamily: body, fontSize: 14, color: c.inkLight, padding: "4px 0",
          }}>adicionar...</span>
        </div>
        {/* Suggestions — visually connected */}
        <div style={{
          background: c.white,
          borderRadius: "0 0 12px 12px",
          border: `1.5px solid ${c.sand}`, borderTop: "none",
          padding: "4px 6px 6px",
        }}>
          {suggestedTags.slice(0, 4).map((t, i) => (
            <div key={i} style={{
              padding: "8px 10px", fontFamily: body, fontSize: 13, color: c.ink,
              cursor: "pointer", borderRadius: 8, display: "flex", alignItems: "center", gap: 8,
            }}>
              {Icons.plus(c.inkLight)}
              {t}
            </div>
          ))}
          <div style={{
            padding: "8px 10px", fontFamily: body, fontSize: 12, color: c.leaf,
            fontWeight: 500, borderTop: `1px solid ${c.sand}`, marginTop: 2,
          }}>+ Criar "nova tag"</div>
        </div>
      </div>

      <div onClick={() => go(S.HOME)} style={{
        padding: "15px 0", background: c.soil, color: c.bg, textAlign: "center",
        borderRadius: 14, fontFamily: body, fontSize: 15, fontWeight: 600, cursor: "pointer",
        marginTop: 12,
      }}>Salvar e entrar →</div>
    </div>
  );
};

/* ── AGENDA ── */

const Home = ({ go }) => {
  const [onlyMine, setOnlyMine] = useState(false);
  const [spaceFilter, setSpaceFilter] = useState(null);
  const [showSpaces, setShowSpaces] = useState(false);
  const { headerVisible, onScroll } = useScrollHeader();

  const spaces = ["Gramado", "Cozinha", "Galpão", "Entrada", "Área do fogo"];

  const acts = [
    { time: "07:00", title: "Yoga ao nascer do sol", loc: "Gramado", n: 12, mine: true, st: "past" },
    { time: "09:30", title: "Café coletivo", loc: "Cozinha", n: 45, mine: true, st: "past" },
    { time: "10:30", title: "Oficina de compostagem", loc: "Galpão", n: 8, mine: false, st: "now" },
    { time: "14:00", title: "Trilha na cachoeira", loc: "Entrada", n: 23, mine: true, st: "next" },
    { time: "16:00", title: "Hack session: sensores", loc: "Galpão", n: 5, mine: false, st: "next" },
    { time: "19:00", title: "Jantar + roda de histórias", loc: "Cozinha", n: 0, mine: false, st: "next" },
  ];

  let filtered = acts;
  if (onlyMine) filtered = filtered.filter(a => a.mine);
  if (spaceFilter) filtered = filtered.filter(a => a.loc === spaceFilter);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title="Agenda" sub="Sábado, 15 de março" right={<SyncBadge />} compact visible={headerVisible} />

      {/* ── Next up ── */}
      <div onClick={() => go(S.ACTIVITY)} style={{
        margin: "0 20px 10px", cursor: "pointer",
        background: c.white, borderRadius: 14, padding: "11px 16px",
        border: `1.5px solid ${c.sand}`,
        display: "flex", alignItems: "center", gap: 14,
      }}>
        <div style={{
          width: 42, height: 42, borderRadius: 12,
          background: c.goldBg,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexDirection: "column", flexShrink: 0,
        }}>
          <span style={{ fontFamily: mono, fontSize: 16, fontWeight: 800, color: c.gold, lineHeight: 1 }}>12</span>
          <span style={{ fontFamily: mono, fontSize: 8, color: c.clay, letterSpacing: 0.5 }}>min</span>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontFamily: mono, fontSize: 9, letterSpacing: 1, textTransform: "uppercase",
            color: c.inkLight, marginBottom: 2,
          }}>próxima na sua agenda</div>
          <div style={{ fontFamily: body, fontSize: 15, fontWeight: 600, color: c.soil, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            Roda de violão
          </div>
          <div style={{ fontFamily: body, fontSize: 12, color: c.inkMuted }}>
            Área do fogo
          </div>
        </div>
        <span style={{ fontSize: 18, color: c.sandMid }}>›</span>
      </div>

      {/* ── Filters row ── */}
      <div style={{
        display: "flex", alignItems: "center", gap: 8,
        padding: "0 20px 8px", flexShrink: 0,
      }}>
        <div onClick={() => setOnlyMine(!onlyMine)} style={{
          padding: "5px 12px", borderRadius: 20, cursor: "pointer",
          display: "flex", alignItems: "center", gap: 5,
          background: onlyMine ? c.leafBg : "transparent",
          border: `1.5px solid ${onlyMine ? c.leaf : c.sandMid}`,
          transition: "all 0.15s",
        }}>
          {onlyMine && Icons.check(c.leaf)}
          <span style={{
            fontFamily: body, fontSize: 12,
            color: onlyMine ? c.leaf : c.inkMuted,
            fontWeight: onlyMine ? 600 : 400,
          }}>Minha agenda</span>
        </div>

        <div style={{ position: "relative" }}>
          <div onClick={() => setShowSpaces(!showSpaces)} style={{
            padding: "5px 12px", borderRadius: 20, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 5,
            background: spaceFilter ? c.clayLight : "transparent",
            border: `1.5px solid ${spaceFilter ? c.clay : c.sandMid}`,
            transition: "all 0.15s",
          }}>
            {Icons.pin(spaceFilter ? c.clay : c.inkLight)}
            <span style={{
              fontFamily: body, fontSize: 12,
              color: spaceFilter ? c.clay : c.inkMuted,
              fontWeight: spaceFilter ? 600 : 400,
            }}>{spaceFilter || "Espaço"}</span>
            {spaceFilter && (
              <div onClick={(e) => { e.stopPropagation(); setSpaceFilter(null); setShowSpaces(false); }} style={{
                marginLeft: 2, cursor: "pointer", display: "flex",
              }}>
                {Icons.x(c.clay)}
              </div>
            )}
          </div>
          {showSpaces && (
            <div style={{
              position: "absolute", top: "calc(100% + 6px)", left: 0,
              background: c.white, borderRadius: 14, padding: "6px",
              border: `1.5px solid ${c.sand}`,
              boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
              zIndex: 10, minWidth: 180,
            }}>
              {spaces.map((s, i) => (
                <div key={i} onClick={() => { setSpaceFilter(s); setShowSpaces(false); }} style={{
                  padding: "10px 14px", borderRadius: 10, cursor: "pointer",
                  display: "flex", alignItems: "center", gap: 10,
                  background: spaceFilter === s ? c.leafBg : "transparent",
                }}>
                  {Icons.pin(spaceFilter === s ? c.leaf : c.inkLight)}
                  <span style={{
                    fontFamily: body, fontSize: 14,
                    color: spaceFilter === s ? c.leaf : c.ink,
                    fontWeight: spaceFilter === s ? 600 : 400,
                  }}>{s}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {(onlyMine || spaceFilter) && (
          <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight, marginLeft: "auto" }}>
            {filtered.length}
          </span>
        )}
      </div>

      {/* ── Day pills ── */}
      <div style={{ display: "flex", gap: 6, padding: "0 20px 10px", flexShrink: 0 }}>
        {["Sex 14", "Sáb 15", "Dom 16", "Seg 17"].map((d, i) => (
          <span key={i} style={{
            padding: "6px 14px", borderRadius: 20, fontFamily: body, fontSize: 13,
            fontWeight: i === 1 ? 600 : 400, cursor: "pointer",
            background: i === 1 ? c.soil : "transparent",
            color: i === 1 ? c.white : c.inkMuted,
            border: i === 1 ? "none" : `1.5px solid ${c.sandMid}`,
          }}>{d}</span>
        ))}
      </div>

      {/* ── Timeline ── */}
      <div onScroll={onScroll} style={{ flex: 1, overflowY: "auto", padding: "2px 20px 16px" }}>
        {filtered.map((a, i) => (
          <div key={i} onClick={() => go(S.ACTIVITY)} style={{
            display: "flex", gap: 12, marginBottom: 2, cursor: "pointer",
            opacity: a.st === "past" ? 0.35 : 1,
          }}>
            <div style={{ width: 48, paddingTop: 14, textAlign: "right", flexShrink: 0 }}>
              <div style={{
                fontFamily: mono, fontSize: 13, fontWeight: 700,
                color: a.st === "now" ? c.red : c.soil,
              }}>{a.time}</div>
            </div>

            <div style={{
              width: 12, display: "flex", flexDirection: "column", alignItems: "center",
              flexShrink: 0, paddingTop: 16,
            }}>
              <div style={{
                width: a.st === "now" ? 10 : 7,
                height: a.st === "now" ? 10 : 7,
                borderRadius: "50%",
                background: a.st === "now" ? c.red : a.mine ? c.leaf : c.sandMid,
                border: a.st === "now" ? `2px solid ${c.redBg}` : "none",
                flexShrink: 0,
              }} />
              {i < filtered.length - 1 && (
                <div style={{ width: 1.5, flex: 1, background: c.sand, marginTop: 3 }} />
              )}
            </div>

            <div style={{
              flex: 1, padding: "12px 14px", marginBottom: 6,
              background: a.st === "now" ? c.redBg : c.white,
              borderRadius: 12,
              border: a.st === "now" ? `1.5px solid ${c.red}` : `1px solid ${c.sand}`,
            }}>
              {a.st === "now" && (
                <div style={{
                  fontFamily: mono, fontSize: 9, fontWeight: 700, color: c.red,
                  letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 4,
                }}>● acontecendo agora</div>
              )}
              <div style={{
                fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink,
                lineHeight: 1.3, marginBottom: 3,
              }}>{a.title}</div>
              <div style={{
                fontFamily: body, fontSize: 12, color: c.inkMuted,
              }}>
                {a.loc}
                {a.n > 0 && <span style={{ color: c.inkLight }}> · {a.n} interessados</span>}
              </div>
              {a.mine && a.st !== "past" && (
                <div style={{
                  display: "inline-flex", alignItems: "center", gap: 4,
                  marginTop: 6, padding: "2px 8px", background: c.leafBg,
                  borderRadius: 6, fontFamily: body, fontSize: 10,
                  color: c.leaf, fontWeight: 600,
                }}>
                  {Icons.check(c.leaf)} Tenho interesse
                </div>
              )}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div style={{
            textAlign: "center", padding: "40px 20px",
            fontFamily: body, fontSize: 14, color: c.inkLight, lineHeight: 1.6,
          }}>
            Nenhuma atividade encontrada com esses filtros.
          </div>
        )}
      </div>
    </div>
  );
};

/* ── ACTIVITY DETAIL ── */

const ActivityScreen = ({ go }) => {
  const [interested, setInterested] = useState(true);

  return (
    <div style={{ flex: 1, overflowY: "auto" }}>
      <Back go={go} to={S.HOME} label="Agenda" />
      <div style={{ padding: "10px 24px 28px" }}>

        <h1 style={{
          margin: "0 0 16px", fontFamily: serif, fontSize: 24, fontWeight: 700,
          color: c.soil, lineHeight: 1.25,
        }}>Trilha na cachoeira</h1>

        {/* ── When + Where ── */}
        <div style={{
          background: c.white, borderRadius: 14, padding: "18px 20px",
          border: `1.5px solid ${c.sand}`, marginBottom: 20,
        }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 16 }}>
            <div style={{ flexShrink: 0, paddingTop: 2 }}>{Icons.calendar(c.inkMuted)}</div>
            <div>
              <div style={{ fontFamily: body, fontSize: 15, fontWeight: 600, color: c.ink }}>
                Sábado, 15 de março
              </div>
              <div style={{ fontFamily: body, fontSize: 15, color: c.inkSoft, marginTop: 2 }}>
                14:00 — 17:00
              </div>
            </div>
          </div>
          <div style={{ height: 1, background: c.sand, margin: "0 0 16px" }} />
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
            <div style={{ flexShrink: 0, paddingTop: 2 }}>{Icons.pin(c.inkMuted)}</div>
            <div>
              <div style={{ fontFamily: body, fontSize: 15, fontWeight: 600, color: c.ink }}>
                Entrada
              </div>
              <div onClick={() => go(S.MAP)} style={{
                fontFamily: body, fontSize: 13, color: c.leaf, cursor: "pointer", marginTop: 2,
              }}>
                Ver no mapa →
              </div>
            </div>
          </div>
        </div>

        <p style={{
          margin: "0 0 24px", fontFamily: body, fontSize: 15, color: c.inkSoft, lineHeight: 1.65,
        }}>
          Encontro na entrada principal. Trazer água e protetor solar. Caminhada de ~40 min até a cachoeira.
        </p>

        {/* ── Interest toggle ── */}
        <div
          onClick={() => setInterested(!interested)}
          style={{
            padding: "16px 20px", borderRadius: 14, cursor: "pointer",
            background: interested ? c.leafBg : c.white,
            border: `2px solid ${interested ? c.leaf : c.sandMid}`,
            display: "flex", alignItems: "center", justifyContent: "space-between",
            marginBottom: 28, transition: "all 0.2s",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: "50%",
              background: interested ? c.leaf : c.sand,
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.2s",
            }}>
              {Icons.star(interested ? c.white : c.inkLight)}
            </div>
            <div>
              <div style={{
                fontFamily: body, fontSize: 15, fontWeight: 600,
                color: interested ? c.leaf : c.inkSoft,
              }}>Tenho interesse</div>
              <div style={{
                fontFamily: body, fontSize: 12, color: interested ? c.leafSoft : c.inkLight, marginTop: 1,
              }}>{interested ? "Aparece na sua agenda" : "Toque para marcar"}</div>
            </div>
          </div>
          <div style={{
            width: 44, height: 26, borderRadius: 13,
            background: interested ? c.leaf : c.sandMid,
            padding: 3, transition: "all 0.2s",
            display: "flex", alignItems: "center",
            justifyContent: interested ? "flex-end" : "flex-start",
          }}>
            <div style={{
              width: 20, height: 20, borderRadius: "50%", background: c.white,
              boxShadow: "0 1px 3px rgba(0,0,0,0.15)", transition: "all 0.2s",
            }} />
          </div>
        </div>

        <Label>23 interessados</Label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 32 }}>
          {["Maria", "João", "Ana", "Pedro", "Gabi", "Carlos"].map((n, i) => (
            <div key={i} onClick={() => go(S.PERSON)} style={{
              display: "flex", alignItems: "center", gap: 7,
              padding: "6px 14px 6px 6px", background: c.white, borderRadius: 22,
              border: `1.5px solid ${c.sand}`, cursor: "pointer",
            }}>
              <Avatar size={24} />
              <span style={{ fontFamily: body, fontSize: 13, color: c.ink }}>{n}</span>
            </div>
          ))}
          <div style={{
            padding: "6px 16px", background: c.sand, borderRadius: 22,
            fontFamily: body, fontSize: 13, color: c.inkMuted, display: "flex", alignItems: "center",
          }}>+17</div>
        </div>

        <Label>Anotações desta atividade</Label>
        <div style={{
          padding: 16, background: c.white, borderRadius: 14,
          border: `1.5px solid ${c.sand}`, marginBottom: 10,
        }}>
          <div style={{ fontFamily: body, fontSize: 14, color: c.ink, lineHeight: 1.55 }}>
            <span style={{ fontWeight: 700 }}>Maria:</span> A trilha é incrível, pega pela direita na bifurcação!
          </div>
          <div style={{ fontFamily: mono, fontSize: 11, color: c.inkLight, marginTop: 8 }}>há 2h</div>
        </div>
        <div style={{
          padding: "14px 0", textAlign: "center", fontFamily: body,
          fontSize: 14, color: c.leaf, cursor: "pointer", fontWeight: 500,
          border: `1.5px dashed ${c.leafSoft}`, borderRadius: 12,
          display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
        }}>{Icons.plus(c.leaf)} Adicionar anotação</div>

        {/* ── Related topics ── */}
        <div style={{ marginTop: 24 }}>
          <Label>Rodas relacionadas</Label>
          {[
            { emoji: "🌱", title: "Agroecologia", desc: "Tudo sobre cultivo, solo, sementes" },
          ].map((t, i) => (
            <div key={i} onClick={() => go(S.NODE)} style={{
              background: c.white, borderRadius: 12, padding: "12px 14px",
              border: `1px solid ${c.sand}`, marginBottom: 8, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 12,
            }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10, background: c.leafBg,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 18, flexShrink: 0,
              }}>{t.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink }}>{t.title}</div>
                <div style={{ fontFamily: body, fontSize: 11, color: c.inkMuted, marginTop: 2 }}>{t.desc}</div>
              </div>
              <span style={{ fontSize: 16, color: c.inkLight }}>›</span>
            </div>
          ))}
        </div>

        {/* ── Related notes ── */}
        <div style={{ marginTop: 16 }}>
          <Label>Notas relacionadas</Label>
          {[
            { title: "Técnicas de compostagem", author: "Dani", topic: "🌱 Agroecologia" },
          ].map((n, i) => (
            <div key={i} onClick={() => go(S.NOTE_DETAIL)} style={{
              background: c.white, borderRadius: 12, padding: "12px 14px",
              border: `1px solid ${c.sand}`, marginBottom: 8, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 12,
            }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10, background: c.sand,
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>{Icons.edit(c.inkMuted)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink }}>{n.title}</div>
                <div style={{ fontFamily: body, fontSize: 11, color: c.inkMuted, marginTop: 2 }}>
                  {n.author} · {n.topic}
                </div>
              </div>
              <span style={{ fontSize: 16, color: c.inkLight }}>›</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ── Mural ── */

const MuralScreen = ({ go }) => {
  const [composerOpen, setComposerOpen] = useState(false);
  const [postType, setPostType] = useState(null);
  const [actFilter, setActFilter] = useState(null);
  const [actSearch, setActSearch] = useState("");
  const [showActFilter, setShowActFilter] = useState(false);
  const [typeFilter, setTypeFilter] = useState(null);
  const [showTypeFilter, setShowTypeFilter] = useState(false);
  const [spaceFilter, setSpaceFilter] = useState(null);
  const [showSpaceFilter, setShowSpaceFilter] = useState(false);
  const { headerVisible: muralHeaderVis, onScroll: onScrollMural } = useScrollHeader();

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

  const typeConfig = {
    note: { icon: Icons.edit, color: c.inkMuted, bg: c.sand, label: "Nota" },
    photo: { icon: Icons.image, color: c.clay, bg: c.clayLight, label: "Momento" },
    idea: { icon: Icons.bulb, color: c.gold, bg: c.goldBg, label: "Ideia" },
    question: { icon: Icons.question, color: "#6B7BA5", bg: "#EEF0F6", label: "Dúvida" },
    tip: { icon: Icons.openBook, color: "#7B6BA5", bg: "#F0EEF6", label: "Dica" },
  };

  const types = [
    { id: "note", icon: Icons.edit, label: "Nota", color: c.inkMuted, bg: c.sand },
    { id: "photo", icon: Icons.image, label: "Momento", color: c.clay, bg: c.clayLight },
    { id: "idea", icon: Icons.bulb, label: "Ideia", color: c.gold, bg: c.goldBg },
    { id: "question", icon: Icons.question, label: "Dúvida", color: "#6B7BA5", bg: "#EEF0F6" },
    { id: "tip", icon: Icons.openBook, label: "Dica", color: "#7B6BA5", bg: "#F0EEF6" },
  ];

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

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* ── Header ── */}
      <div style={{
        padding: "0 24px 6px", flexShrink: 0,
        transition: "transform 280ms ease, opacity 280ms ease, max-height 280ms ease",
        transform: muralHeaderVis ? "translateY(0)" : "translateY(-100%)",
        opacity: muralHeaderVis ? 1 : 0,
        maxHeight: muralHeaderVis ? 60 : 0,
        overflow: "hidden",
      }}>
        <h1 style={{ margin: 0, fontFamily: serif, fontSize: 22, fontWeight: 700, color: c.soil }}>Registros</h1>
        <p style={{ margin: "2px 0 0", fontFamily: body, fontSize: 12, color: c.inkMuted }}>Diário coletivo do acampamento</p>
      </div>

      {/* ── Caderno link ── */}
      <div style={{ padding: "0 20px 10px", flexShrink: 0 }}>
        <div onClick={() => go(S.NOTEBOOK)} style={{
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

      {/* ── Compose area ── */}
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
            {/* public indicator */}
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 4,
              padding: "4px 10px", background: c.leafBg, borderRadius: 8,
              marginBottom: 10,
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

      {/* ── Filters row ── */}
      <div style={{ padding: "0 20px 8px", flexShrink: 0, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        {/* Activity filter with search */}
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
              {/* Search input */}
              <div style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "8px 12px", margin: "2px 2px 6px",
                background: c.bg, borderRadius: 10,
                border: `1.5px solid ${c.sand}`,
              }}>
                {Icons.search(c.inkLight)}
                <div style={{
                  fontFamily: body, fontSize: 13, color: actSearch ? c.ink : c.inkLight,
                  flex: 1,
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

      {/* ── Feed grouped by day ── */}
      <div onScroll={onScrollMural} style={{ flex: 1, overflowY: "auto", padding: "0 20px 16px" }}>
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
                    <div onClick={() => go(S.ACTIVITY)} style={{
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
                    <div onClick={() => go(S.THREAD)} style={{
                      display: "flex", alignItems: "center", gap: 5, cursor: "pointer",
                    }}>
                      {Icons.chat(c.inkLight)}
                      <span style={{
                        fontFamily: body, fontSize: 12,
                        color: p.replies > 0 ? c.inkSoft : c.inkLight,
                        fontWeight: p.replies > 0 ? 500 : 400,
                      }}>
                        {p.replies > 0 ? `${p.replies} resposta${p.replies > 1 ? "s" : ""}` : "Responder"}
                      </span>
                    </div>
                    <div onClick={() => go(S.PERSON)} style={{
                      display: "flex", alignItems: "center", gap: 6, cursor: "pointer",
                    }}>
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
const ThreadScreen = ({ go }) => {
  const replies = [
    { who: "Maria", t: "9 min", txt: "Eu vou! Pode contar comigo 🙋‍♀️", depth: 0 },
    { who: "Carlos", t: "8 min", txt: "Também quero ir. Alguém leva lanterna?", depth: 0 },
    { who: "Gabi", t: "7 min", txt: "@Carlos eu tenho uma extra, te empresto!", depth: 1, replyTo: "Carlos" },
    { who: "Ana", t: "6 min", txt: "Vai ser lindo! Levo café pra todo mundo ☕", depth: 0 },
    { who: "Felipe", t: "5 min", txt: "@Ana meu herói", depth: 1, replyTo: "Ana" },
    { who: "Dani", t: "4 min", txt: "Quantas pessoas cabem? Não quero que fique grupo muito grande", depth: 0 },
    { who: "Gabi", t: "3 min", txt: "@Dani acho que até uns 10 tá tranquilo. A trilha é larga", depth: 1, replyTo: "Dani" },
    { who: "João", t: "1 min", txt: "Conta comigo também! 🥾", depth: 0 },
  ];

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <Back go={go} to={S.MURAL} label="Registros" />

      <div style={{ flex: 1, overflowY: "auto", padding: "4px 20px 16px" }}>
        {/* ── Original post ── */}
        <div style={{
          background: c.white, borderRadius: 16, padding: "16px 18px",
          border: `1.5px solid ${c.sand}`, marginBottom: 4,
          borderLeft: `3.5px solid ${c.gold}`,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <Avatar size={32} />
            <div>
              <span style={{ fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink }}>Gabi Torres</span>
              <div style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>2h atrás</div>
            </div>
            <div style={{ marginLeft: "auto", opacity: 0.5 }}>{Icons.bulb(c.gold)}</div>
          </div>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 4,
            padding: "3px 10px", background: c.leafBg, borderRadius: 6, marginBottom: 8,
          }}>
            {Icons.tag(c.leaf)}
            <span style={{ fontFamily: body, fontSize: 11, color: c.leaf, fontWeight: 500 }}>Hack session: sensores</span>
          </div>
          <p style={{ margin: 0, fontFamily: body, fontSize: 15, color: c.ink, lineHeight: 1.6 }}>
            E se montássemos sensores de umidade na horta com Arduino? Daria pra integrar com o sistema de irrigação
          </p>
        </div>

        {/* ── Replies header ── */}
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          padding: "14px 0 10px",
        }}>
          <span style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.inkMuted }}>
            8 respostas
          </span>
          <div style={{ flex: 1, height: 1, background: c.sand }} />
        </div>

        {replies.map((r, i) => (
          <div key={i} style={{
            marginLeft: r.depth > 0 ? 28 : 0,
            marginBottom: 6,
          }}>
            <div style={{
              background: c.white, borderRadius: 12, padding: "11px 14px",
              border: `1px solid ${c.sand}`,
              borderLeft: r.depth > 0 ? `2.5px solid ${c.sandMid}` : `1px solid ${c.sand}`,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
                <Avatar size={20} />
                <span style={{ fontFamily: body, fontSize: 12, fontWeight: 600, color: c.ink }}>{r.who}</span>
                <span style={{ fontFamily: body, fontSize: 10, color: c.inkLight }}>· {r.t}</span>
              </div>
              {r.replyTo && (
                <div style={{
                  fontFamily: body, fontSize: 12, color: c.leaf, fontWeight: 500, marginBottom: 3,
                }}>@{r.replyTo}</div>
              )}
              <p style={{ margin: 0, fontFamily: body, fontSize: 13, color: c.ink, lineHeight: 1.5 }}>{r.txt}</p>
              <div style={{
                marginTop: 6, display: "flex", alignItems: "center", gap: 4, cursor: "pointer",
              }}>
                {Icons.chat(c.inkLight)}
                <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>Responder</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Reply input ── */}
      <div style={{
        padding: "10px 20px 24px", display: "flex", gap: 10,
        borderTop: `1px solid ${c.sand}`, flexShrink: 0, background: c.bg,
      }}>
        <div style={{
          flex: 1, padding: "11px 16px", background: c.white, borderRadius: 24,
          border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 14, color: c.inkLight,
        }}>Responder...</div>
        <div style={{
          width: 42, height: 42, borderRadius: "50%", background: c.soil,
          display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
        }}>{Icons.send(c.bg)}</div>
      </div>
    </div>
  );
};

const NotebookScreen = ({ go }) => (
  <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
    <Back go={go} to={S.MURAL} label="Registros" />
    <TopBar title="Caderno" sub="Só você vê" />

    {/* Direct input */}
    <div style={{ padding: "0 20px 12px", flexShrink: 0 }}>
      <div style={{
        background: c.white, borderRadius: 14,
        border: `1.5px solid ${c.sand}`, padding: "12px 16px",
        display: "flex", gap: 10, alignItems: "flex-start",
      }}>
        <div style={{
          flex: 1, fontFamily: body, fontSize: 14, color: c.inkLight,
          minHeight: 20,
        }}>Anotar algo rápido...</div>
        <div style={{
          width: 34, height: 34, borderRadius: "50%", background: c.soil,
          display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer", flexShrink: 0,
        }}>{Icons.send(c.bg)}</div>
      </div>
    </div>

    <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 20px" }}>
      {[
        { txt: "Lembrar de pegar lenha pro fogo da noite", t: "10:30", link: null },
        { txt: "Receita do fermentado que a Dani ensinou: gengibre, água, açúcar mascavo...", t: "Ontem", link: "Oficina fermentação" },
        { txt: "Ideia: propor hackathon de sensores no domingo", t: "Ontem", link: null },
      ].map((n, i) => (
        <div key={i} style={{
          background: c.white, borderRadius: 14, padding: "16px 18px",
          border: `1.5px solid ${c.sand}`, marginBottom: 10, borderLeft: `4px solid ${c.clay}`,
        }}>
          <p style={{ margin: "0 0 10px", fontFamily: body, fontSize: 15, color: c.ink, lineHeight: 1.6 }}>{n.txt}</p>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: mono, fontSize: 11, color: c.inkLight }}>{n.t}</span>
            {n.link && (
              <span style={{
                fontFamily: body, fontSize: 11, color: c.clay, fontWeight: 600,
                padding: "3px 10px", background: c.clayLight, borderRadius: 6,
              }}>{n.link}</span>
            )}
          </div>
        </div>
      ))}
    </div>
  </div>
);

/* ── Gente ── */

const GenteScreen = ({ go, subTab, setSubTab }) => {
  const [tagFilter, setTagFilter] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { headerVisible, onScroll: onScrollGente } = useScrollHeader();

  const ppl = [
    { name: "Ana Souza", tags: ["música", "yoga"], emoji: "🌻" },
    { name: "Carlos Lima", tags: ["hardware", "trilha"], emoji: "🔧" },
    { name: "Dani Reis", tags: ["fermentação", "culinária"], emoji: "🍄" },
    { name: "Felipe Rocha", tags: ["código", "permacultura"], emoji: "🌿" },
    { name: "Gabi Torres", tags: ["música", "agroecologia"], emoji: "🎶" },
  ];
  const convs = [
    { name: "Ana Souza", last: "Te vejo na trilha!", t: "5 min", unread: 2, emoji: "🌻" },
    { name: "Carlos Lima", last: "Trouxe violão extra", t: "1h", unread: 0, emoji: "🔧" },
    { name: "Dani Reis", last: "Obrigada pela receita!", t: "3h", unread: 0, emoji: "🍄" },
  ];
  const allTags = ["música", "código", "agroecologia", "trilha", "hardware", "fermentação", "permacultura", "yoga", "culinária"];
  const tab = subTab || "people";

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title="Gente" sub="187 participantes" visible={headerVisible} />
      <SubTabs active={tab} onSwitch={setSubTab} tabs={[
        { id: "people", label: "Pessoas", badge: 0 },
        { id: "msgs", label: "Conversas", badge: 2 },
      ]} />
      {tab === "people" ? (
        <>
          <div style={{ padding: "0 20px 10px", flexShrink: 0 }}>
            {/* Search with tag autocomplete */}
            <div style={{ position: "relative" }}>
              <div onClick={() => setShowSuggestions(!showSuggestions)} style={{
                padding: "12px 16px", background: c.white, borderRadius: 12,
                border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 14,
                color: c.inkLight, display: "flex", alignItems: "center", gap: 10,
              }}>
                {Icons.search(c.inkLight)}
                {tagFilter ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1 }}>
                    <span style={{
                      padding: "3px 10px", background: c.leafBg, borderRadius: 8,
                      fontFamily: body, fontSize: 12, color: c.leaf, fontWeight: 500,
                    }}>{tagFilter}</span>
                    <span onClick={(e) => { e.stopPropagation(); setTagFilter(null); }} style={{ cursor: "pointer" }}>
                      {Icons.x(c.inkLight)}
                    </span>
                  </div>
                ) : (
                  <span>Buscar nome ou interesse...</span>
                )}
              </div>
              {showSuggestions && !tagFilter && (
                <div style={{
                  position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0,
                  background: c.white, borderRadius: 12, padding: 6, zIndex: 10,
                  border: `1.5px solid ${c.sand}`, boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
                }}>
                  <div style={{
                    padding: "6px 10px", fontFamily: mono, fontSize: 9, color: c.inkLight,
                    letterSpacing: 1, textTransform: "uppercase",
                  }}>Filtrar por interesse</div>
                  {allTags.slice(0, 6).map((t, i) => (
                    <div key={i} onClick={() => { setTagFilter(t); setShowSuggestions(false); }} style={{
                      padding: "9px 12px", borderRadius: 8, cursor: "pointer",
                      fontFamily: body, fontSize: 13, color: c.ink,
                    }}>{t}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div onScroll={onScrollGente} style={{ flex: 1, overflowY: "auto", padding: "0 20px 16px" }}>
            {ppl.map((p, i) => (
              <div key={i} onClick={() => go(S.PERSON)} style={{
                display: "flex", alignItems: "center", gap: 14, padding: "14px 0",
                borderBottom: `1px solid ${c.sand}`, cursor: "pointer",
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: "50%", background: c.leafBg,
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22,
                  border: `1.5px solid ${c.sand}`,
                }}>{p.emoji}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: body, fontSize: 15, fontWeight: 600, color: c.ink }}>{p.name}</div>
                  <div style={{
                    fontFamily: body, fontSize: 12, color: c.inkMuted, marginTop: 3,
                  }}>{p.tags.join(" · ")}</div>
                </div>
                <span style={{ fontSize: 20, color: c.inkLight, fontWeight: 300 }}>›</span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div onScroll={onScrollGente} style={{ flex: 1, overflowY: "auto", padding: "0 20px 16px" }}>
          {convs.map((cv, i) => (
            <div key={i} onClick={() => go(S.CHAT)} style={{
              display: "flex", alignItems: "center", gap: 14, padding: "18px 0",
              borderBottom: `1px solid ${c.sand}`, cursor: "pointer",
            }}>
              <div style={{
                width: 46, height: 46, borderRadius: "50%", background: c.leafBg,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22,
                border: `1.5px solid ${c.sand}`, flexShrink: 0,
              }}>{cv.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontFamily: body, fontSize: 15, fontWeight: 600, color: c.ink }}>{cv.name}</span>
                  <span style={{ fontFamily: body, fontSize: 12, color: c.inkLight }}>{cv.t}</span>
                </div>
                <div style={{
                  fontFamily: body, fontSize: 14, marginTop: 4,
                  color: cv.unread ? c.ink : c.inkMuted,
                  fontWeight: cv.unread ? 600 : 400,
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>{cv.last}</div>
              </div>
              {cv.unread > 0 && (
                <div style={{
                  minWidth: 22, height: 22, borderRadius: 11, background: c.leaf,
                  color: c.white, fontFamily: body, fontSize: 11, fontWeight: 700,
                  display: "flex", alignItems: "center", justifyContent: "center", padding: "0 6px",
                }}>{cv.unread}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const PersonScreen = ({ go }) => (
  <div style={{ flex: 1, overflowY: "auto" }}>
    <Back go={go} to={S.GENTE} label="Gente" />
    <div style={{ padding: "14px 24px 28px", textAlign: "center" }}>
      <div style={{
        width: 88, height: 88, borderRadius: "50%", background: c.leafBg,
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40,
        margin: "0 auto 16px", border: `3px solid ${c.leaf}`,
      }}>🌻</div>
      <h2 style={{ margin: "0 0 6px", fontFamily: serif, fontSize: 22, color: c.soil }}>Ana Souza</h2>
      <p style={{ margin: "0 0 16px", fontFamily: body, fontSize: 14, color: c.inkMuted }}>
        planto código e colho feijão 🌱
      </p>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 24, flexWrap: "wrap" }}>
        {["música", "yoga", "agroecologia"].map((t, i) => (
          <span key={i} onClick={() => go(S.TAG)} style={{
            fontFamily: body, fontSize: 12, padding: "5px 14px", borderRadius: 8,
            background: c.leafBg, color: c.leaf, fontWeight: 500, cursor: "pointer",
          }}>{t}</span>
        ))}
      </div>
      <div onClick={() => go(S.CHAT)} style={{
        padding: "14px 0", background: c.soil, color: c.bg, borderRadius: 12,
        fontFamily: body, fontSize: 14, fontWeight: 600, cursor: "pointer",
        marginBottom: 28, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
      }}>{Icons.chat(c.bg)} Enviar mensagem</div>
      <div style={{ textAlign: "left" }}>
        <Label>Contatos</Label>
        {[
          { icon: "✉️", label: "Email", val: "ana@email.com" },
          { icon: "📱", label: "Telefone", val: "+55 11 99999-0000" },
          { icon: "💻", label: "Link", val: "github.com/anasouza" },
          { icon: "🔗", label: "Link", val: "instagram.com/anasouza" },
        ].map((ct, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 14, padding: "14px 0",
            borderBottom: `1px solid ${c.sand}`,
          }}>
            <span style={{ fontSize: 18 }}>{ct.icon}</span>
            <div>
              <div style={{ fontFamily: body, fontSize: 12, color: c.inkMuted }}>{ct.label}</div>
              <div style={{ fontFamily: body, fontSize: 14, fontWeight: 500, color: c.ink, marginTop: 2 }}>{ct.val}</div>
            </div>
          </div>
        ))}

        {/* Tópicos */}
        <div style={{ marginTop: 28 }}>
          <Label>Participa de</Label>
          {[
            { emoji: "🌱", title: "Agroecologia" },
            { emoji: "🎵", title: "Música no acampamento" },
            { emoji: "💻", title: "Referências tech" },
          ].map((t, i) => (
            <div key={i} onClick={() => go(S.NODE)} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "10px 14px",
              background: c.white, borderRadius: 12, border: `1.5px solid ${c.sand}`,
              marginBottom: 8, cursor: "pointer",
            }}>
              <span style={{ fontSize: 18 }}>{t.emoji}</span>
              <span style={{ fontFamily: body, fontSize: 14, fontWeight: 500, color: c.ink, flex: 1 }}>{t.title}</span>
              <span style={{ fontSize: 14, color: c.inkLight }}>›</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 20 }}>
          <Label>Tem interesse em</Label>
          {["Trilha na cachoeira", "Hack session: sensores", "Roda de violão"].map((a, i) => (
            <div key={i} style={{
              padding: "12px 16px", background: c.white, borderRadius: 12,
              border: `1.5px solid ${c.sand}`, marginBottom: 8,
              fontFamily: body, fontSize: 14, color: c.ink, borderLeft: `3.5px solid ${c.leaf}`,
            }}>{a}</div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const ChatScreen = ({ go }) => {
  const msgs = [
    { me: false, txt: "Oi! Vai na trilha hj?", t: "14:22" },
    { me: true, txt: "Vou sim! Que horas vc vai?", t: "14:25" },
    { me: false, txt: "Saio 14h, te vejo na entrada?", t: "14:26" },
    { me: true, txt: "Perfeito 🏕️", t: "14:27" },
    { me: false, txt: "Te vejo na trilha!", t: "14:30" },
  ];
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{
        padding: "10px 20px 14px", display: "flex", alignItems: "center", gap: 14,
        borderBottom: `1px solid ${c.sand}`, flexShrink: 0,
      }}>
        <div onClick={() => go(S.GENTE)} style={{ cursor: "pointer" }}>{Icons.back(c.inkMuted)}</div>
        <Avatar size={34} emoji="🌻" />
        <span style={{ fontFamily: body, fontSize: 15, fontWeight: 600, color: c.ink }}>Ana Souza</span>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 8 }}>
        {msgs.map((m, i) => (
          <div key={i} style={{ alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: "78%" }}>
            <div style={{
              padding: "11px 16px", borderRadius: 18,
              background: m.me ? c.soil : c.white,
              color: m.me ? "#F5F0EA" : c.ink,
              border: m.me ? "none" : `1.5px solid ${c.sand}`,
              fontFamily: body, fontSize: 15, lineHeight: 1.5,
              borderBottomRightRadius: m.me ? 5 : 18,
              borderBottomLeftRadius: m.me ? 18 : 5,
            }}>{m.txt}</div>
            <div style={{
              fontFamily: mono, fontSize: 10, color: c.inkLight, marginTop: 4,
              textAlign: m.me ? "right" : "left",
            }}>{m.t}</div>
          </div>
        ))}
      </div>
      <div style={{
        padding: "12px 20px 24px", display: "flex", gap: 10,
        borderTop: `1px solid ${c.sand}`, flexShrink: 0,
      }}>
        <div style={{
          flex: 1, padding: "12px 18px", background: c.white, borderRadius: 24,
          border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 14, color: c.inkLight,
        }}>Mensagem...</div>
        <div style={{
          width: 44, height: 44, borderRadius: "50%", background: c.soil,
          display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
        }}>{Icons.send(c.bg)}</div>
      </div>
    </div>
  );
};

const MapScreen = ({ go }) => {
  const [tab, setTab] = useState("camp");
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [showAddPoint, setShowAddPoint] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [focused, setFocused] = useState(null);          // null | collection id
  const [hidden, setHidden] = useState(new Set());        // toggled off collection ids
  const [sheetPhase, setSheetPhase] = useState(0);         // 0=closed, 1=peek, 2=full

  const toggleHidden = (id) => setHidden(s => {
    const next = new Set(s);
    next.has(id) ? next.delete(id) : next.add(id);
    if (focused === id) setFocused(null);
    return next;
  });

  // ── Collections (unified — org ones are pinned) ──
  const collections = [
    { id: "espaços", emoji: "📌", name: "Espaços oficiais", count: 8, pinned: true,
      origins: [{ type: "org", label: "Organização" }] },
    { id: "achados", emoji: "🌿", name: "Achados na trilha", count: 4, pinned: false,
      origins: [{ type: "pessoa", label: "Dani", emoji: "🌻" }, { type: "roda", label: "Agroecologia", emoji: "🌱" }] },
    { id: "tomada", emoji: "⚡", name: "Onde tem tomada", count: 3, pinned: false,
      origins: [{ type: "pessoa", label: "Carlos", emoji: "🎸" }] },
    { id: "vistas", emoji: "🌅", name: "Melhores vistas", count: 5, pinned: false,
      origins: [{ type: "pessoa", label: "Ana", emoji: "🦋" }] },
    { id: "aves", emoji: "🦜", name: "Avistamento de aves", count: 2, pinned: false,
      origins: [{ type: "pessoa", label: "Gabi", emoji: "🎨" }, { type: "roda", label: "Agroecologia", emoji: "🌱" }] },
    { id: "acústica", emoji: "🎵", name: "Spots acústicos", count: 3, pinned: false,
      origins: [{ type: "roda", label: "Música no acampamento", emoji: "🎵" }] },
    { id: "estrelas", emoji: "🌙", name: "Céu estrelado", count: 4, pinned: false,
      origins: [{ type: "pessoa", label: "Ana", emoji: "🦋" }] },
    { id: "sombras", emoji: "🍃", name: "Sombras boas", count: 6, pinned: false,
      origins: [{ type: "pessoa", label: "Dani", emoji: "🌻" }] },
    { id: "fotos", emoji: "📸", name: "Foto spots", count: 3, pinned: false,
      origins: [{ type: "roda", label: "Melhores fotos", emoji: "📸" }, { type: "pessoa", label: "Felipe", emoji: "🔧" }] },
  ];

  // ── Points (each belongs to a collection) ──
  const points = [
    { id: "o1", emoji: "🏕️", label: "Camping", top: "12%", left: "18%", desc: "Área de barracas", colId: "espaços", creator: "Organização", activity: null, roda: null },
    { id: "o2", emoji: "🔥", label: "Fogueira", top: "33%", left: "52%", desc: "Roda noturna, violão", colId: "espaços", creator: "Organização", activity: "Roda de violão", roda: null },
    { id: "o3", emoji: "🍳", label: "Cozinha", top: "52%", left: "22%", desc: "Refeições coletivas", colId: "espaços", creator: "Organização", activity: "Café coletivo", roda: null },
    { id: "o4", emoji: "🔧", label: "Galpão", top: "28%", left: "10%", desc: "Oficinas e workshops", colId: "espaços", creator: "Organização", activity: "Hack session: sensores", roda: null },
    { id: "o5", emoji: "💧", label: "Cachoeira", top: "68%", left: "68%", desc: "Trilha de 15min", colId: "espaços", creator: "Organização", activity: null, roda: null },
    { id: "o6", emoji: "🧘", label: "Gramado", top: "15%", left: "62%", desc: "Yoga, alongamento, descanso", colId: "espaços", creator: "Organização", activity: "Yoga ao nascer do sol", roda: null },
    { id: "o7", emoji: "🚩", label: "Entrada", top: "85%", left: "38%", desc: "Recepção e check-in", colId: "espaços", creator: "Organização", activity: null, roda: null },
    { id: "o8", emoji: "🌱", label: "Horta", top: "48%", left: "72%", desc: "Canteiros e composteira", colId: "espaços", creator: "Organização", activity: null, roda: "Agroecologia" },
    { id: "u1", emoji: "🔌", label: "Tomada externa", top: "40%", left: "15%", desc: "Funciona! 3 entradas.", colId: "tomada", creator: "Carlos", activity: null, roda: null },
    { id: "u2", emoji: "📶", label: "Melhor sinal", top: "22%", left: "45%", desc: "Aqui pega 4G às vezes", colId: "vistas", creator: "Ana", activity: null, roda: null },
    { id: "u3", emoji: "🍄", label: "Cogumelos!", top: "60%", left: "55%", desc: "Encontrei uns cogumelos bonitos na trilha", colId: "achados", creator: "Dani", activity: null, roda: "Agroecologia" },
    { id: "u4", emoji: "🌺", label: "Orquídea roxa", top: "72%", left: "42%", desc: "Linda orquídea no tronco caído", colId: "achados", creator: "Gabi", activity: null, roda: null },
    { id: "u5", emoji: "🔌", label: "Tomada galpão", top: "30%", left: "14%", desc: "Dentro, atrás da porta", colId: "tomada", creator: "Felipe", activity: null, roda: null },
  ];

  // ── Visibility ──
  const isVisible = (colId) => {
    if (focused) return colId === focused;
    return !hidden.has(colId);
  };
  const visiblePoints = points.filter(p => isVisible(p.colId));
  const sel = selectedPoint ? points.find(p => p.id === selectedPoint) : null;
  const focusedCol = focused ? collections.find(col => col.id === focused) : null;
  const pinnedCols = collections.filter(col => col.pinned);
  const otherCols = collections.filter(col => !col.pinned);

  // ── Toggle ──
  const Toggle = ({ on, onTap }) => (
    <div onClick={(e) => { e.stopPropagation(); onTap(); }} style={{
      width: 42, height: 26, borderRadius: 13, cursor: "pointer",
      background: on ? c.leaf : c.sand,
      position: "relative", transition: "background 0.25s",
      flexShrink: 0,
    }}>
      <div style={{
        width: 20, height: 20, borderRadius: "50%",
        background: c.white, position: "absolute", top: 3,
        left: on ? 19 : 3,
        transition: "left 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
        boxShadow: "0 1px 4px rgba(0,0,0,0.15)",
      }} />
    </div>
  );

  // ── Collection row ──
  const CollectionCard = ({ col }) => {
    const isOff = hidden.has(col.id);
    const isFoc = focused === col.id;
    return (
      <div style={{
        display: "flex", alignItems: "center", gap: 12,
        padding: "10px 0",
        borderBottom: `1px solid ${c.sand}`,
        opacity: isOff ? 0.35 : 1, transition: "all 0.25s",
        cursor: "pointer",
      }} onClick={() => {
        if (isFoc) { setFocused(null); }
        else { setFocused(col.id); setShowFilters(false); }
      }}>
        {/* Emoji */}
        <div style={{
          width: 38, height: 38, borderRadius: 12,
          background: isFoc ? c.soil : c.bg,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 18, flexShrink: 0,
          boxShadow: isFoc ? `0 0 0 2px ${c.gold}` : "none",
          transition: "all 0.2s",
        }}>{col.emoji}</div>

        {/* Info — name + origins inline */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{
              fontFamily: body, fontSize: 14, fontWeight: 600,
              color: isFoc ? c.soil : c.ink,
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>{col.name}</span>
            {col.pinned && (
              <span style={{
                fontFamily: mono, fontSize: 7, fontWeight: 700, color: c.clay,
                padding: "1px 5px", background: c.clayLight, borderRadius: 4,
                textTransform: "uppercase", letterSpacing: 0.5, flexShrink: 0,
              }}>fixo</span>
            )}
            <span style={{ fontFamily: mono, fontSize: 10, color: c.inkLight, flexShrink: 0 }}>
              {col.count}
            </span>
          </div>
          <div style={{
            fontFamily: body, fontSize: 11, color: c.inkLight, marginTop: 2,
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {col.origins.map((o, i) => (
              <span key={i}>
                {i > 0 && " · "}
                {o.emoji && <span style={{ fontSize: 10 }}>{o.emoji} </span>}
                {o.label}
              </span>
            ))}
          </div>
        </div>

        {/* Toggle */}
        <Toggle on={!isOff} onTap={() => toggleHidden(col.id)} />
      </div>
    );
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <SubTabs active={tab} onSwitch={setTab} tabs={[
        { id: "camp", label: "Acampamento", badge: 0 },
        { id: "world", label: "Mundo", badge: 0 },
      ]} />

      {/* Map area — full bleed */}
      <div style={{
        flex: 1, overflow: "hidden",
        position: "relative",
      }}>
        <div style={{
          width: "100%", height: "100%", position: "relative",
          background: tab === "camp"
            ? `radial-gradient(ellipse at 30% 40%, #D4E8C8 0%, transparent 50%),
               radial-gradient(ellipse at 70% 70%, #C8D8C0 0%, transparent 40%),
               linear-gradient(180deg, #EAE4DA 0%, #DDD5C4 100%)`
            : `linear-gradient(180deg, #B8D4E8 0%, #A8C8B8 30%, #C8D8B8 60%, #D8D0C0 100%)`,
        }}>

          {/* Points */}
          {tab === "camp" && visiblePoints.map(p => {
            const isSel = selectedPoint === p.id;
            const isOrg = p.colId === "espaços";
            return (
              <div key={p.id} onClick={() => { setSelectedPoint(p.id); setShowFilters(false); }} style={{
                position: "absolute", top: p.top, left: p.left,
                display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
                cursor: "pointer", zIndex: isSel ? 10 : 1, transition: "all 0.3s",
              }}>
                <div style={{
                  width: isOrg ? 40 : 34, height: isOrg ? 40 : 34,
                  borderRadius: "50%",
                  background: isSel ? c.white : "rgba(255,255,255,0.88)",
                  backdropFilter: "blur(6px)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: isOrg ? 18 : 15,
                  boxShadow: isSel
                    ? `0 2px 12px rgba(0,0,0,0.15), 0 0 0 2.5px ${c.gold}`
                    : "0 2px 8px rgba(0,0,0,0.08)",
                  border: isSel ? "none"
                    : isOrg ? `1.5px solid ${c.sand}` : `1.5px solid ${c.leafSoft}`,
                }}>{p.emoji}</div>
                <span style={{
                  fontFamily: body, fontSize: 10, fontWeight: 500, color: c.soilMid,
                  background: "rgba(255,255,255,0.85)", padding: "1px 6px", borderRadius: 4,
                  whiteSpace: "nowrap",
                }}>{p.label}</span>
              </div>
            );
          })}

          {/* World tab */}
          {tab === "world" && (
            <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{
                fontFamily: body, fontSize: 13, color: c.inkMuted, textAlign: "center",
                background: "rgba(255,255,255,0.8)", padding: "12px 20px", borderRadius: 12,
              }}>
                OpenStreetMap / Leaflet<br/>
                <span style={{ fontSize: 11, color: c.inkLight }}>Mesma lógica de pontos e coleções</span>
              </div>
            </div>
          )}

          {/* GPS dot */}
          {tab === "camp" && (
            <div style={{
              position: "absolute", top: "44%", left: "48%",
              width: 14, height: 14, borderRadius: "50%",
              background: "#4A90D9", border: "3px solid white",
              boxShadow: "0 0 0 6px rgba(74,144,217,0.2), 0 2px 6px rgba(0,0,0,0.15)",
              zIndex: 3,
            }} />
          )}
        </div>

        {/* ── COLLECTION SHEET — two-phase: peek then full ── */}
        {showFilters && (
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0,
            background: "rgba(248,245,240,0.97)", backdropFilter: "blur(12px)",
            borderRadius: sheetPhase === 2 ? "0" : "0 0 18px 18px",
            boxShadow: sheetPhase === 2 ? "none" : "0 8px 30px rgba(0,0,0,0.1)",
            height: sheetPhase === 2 ? "100%" : "50%",
            transition: "height 0.35s cubic-bezier(0.4, 0, 0.2, 1), border-radius 0.35s, box-shadow 0.35s",
            display: "flex", flexDirection: "column", zIndex: 6,
          }}>
            {/* Header */}
            <div style={{ padding: "10px 20px 0", flexShrink: 0 }}>
              <div style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                paddingBottom: 10, borderBottom: `1px solid ${c.sand}`,
              }}>
                <span style={{ fontFamily: body, fontSize: 16, fontWeight: 700, color: c.ink }}>
                  Coleções
                </span>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  {focused && (
                    <span onClick={() => setFocused(null)} style={{
                      fontFamily: body, fontSize: 12, color: c.clay, fontWeight: 600,
                      cursor: "pointer",
                    }}>Limpar</span>
                  )}
                  <div style={{
                    padding: "5px 11px", borderRadius: 10,
                    background: c.leafBg, cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 4,
                  }}>
                    {Icons.plus(c.leaf)}
                    <span style={{ fontFamily: body, fontSize: 12, color: c.leaf, fontWeight: 600 }}>Nova</span>
                  </div>
                  <div onClick={() => { setShowFilters(false); setSheetPhase(0); }} style={{
                    width: 28, height: 28, borderRadius: "50%",
                    background: c.sand, display: "flex", alignItems: "center", justifyContent: "center",
                    cursor: "pointer", flexShrink: 0, marginLeft: 2,
                  }}>{Icons.x(c.inkMuted)}</div>
                </div>
              </div>
            </div>

            {/* Scrollable list */}
            <div style={{ flex: 1, overflowY: "auto", padding: "4px 20px 4px" }}>
              {pinnedCols.map(col => <CollectionCard key={col.id} col={col} />)}
              {pinnedCols.length > 0 && <div style={{ height: 6 }} />}
              {otherCols.map(col => <CollectionCard key={col.id} col={col} />)}
            </div>

            {/* Bottom handle — tap to expand/collapse */}
            <div onClick={() => setSheetPhase(sheetPhase === 2 ? 1 : 2)} style={{
              padding: "8px 0 10px", cursor: "pointer", flexShrink: 0,
              display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
            }}>
              <div style={{
                width: 36, height: 4, borderRadius: 2, background: c.sandMid,
              }} />
              <span style={{
                fontFamily: body, fontSize: 10, color: c.inkLight,
                transition: "opacity 0.2s",
              }}>
                {sheetPhase === 2 ? "Recolher" : "Ver todas"}
              </span>
            </div>
          </div>
        )}

        {/* ── SELECTED POINT ── */}
        {sel && !showAddPoint && !showFilters && (
          <div style={{
            position: "absolute", bottom: 0, left: 0, right: 0,
            background: "rgba(255,255,255,0.97)", backdropFilter: "blur(10px)",
            borderRadius: "18px 18px 0 0", padding: "16px 20px 20px",
            boxShadow: "0 -4px 20px rgba(0,0,0,0.08)",
          }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
              <div style={{
                width: 48, height: 48, borderRadius: 14,
                background: sel.colId === "espaços" ? c.sand : c.leafBg,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 24, flexShrink: 0,
              }}>{sel.emoji}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                  <span style={{ fontFamily: body, fontSize: 16, fontWeight: 700, color: c.ink }}>{sel.label}</span>
                  {sel.colId === "espaços" && (
                    <span style={{
                      fontFamily: mono, fontSize: 8, color: c.clay, fontWeight: 700,
                      padding: "2px 6px", background: c.clayLight, borderRadius: 4,
                      textTransform: "uppercase", letterSpacing: 0.5,
                    }}>oficial</span>
                  )}
                </div>
                <p style={{ margin: "0 0 6px", fontFamily: body, fontSize: 13, color: c.inkMuted, lineHeight: 1.5 }}>{sel.desc}</p>
                <div style={{ fontFamily: body, fontSize: 11, color: c.inkLight, marginBottom: 8 }}>por {sel.creator}</div>
                {/* Related links */}
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {(() => {
                    const col = collections.find(x => x.id === sel.colId);
                    return col ? (
                      <div onClick={(e) => { e.stopPropagation(); setFocused(col.id); setSelectedPoint(null); }} style={{
                        display: "inline-flex", alignItems: "center", gap: 4,
                        padding: "4px 10px", background: c.sand, borderRadius: 8, cursor: "pointer",
                      }}>
                        <span style={{ fontSize: 11 }}>{col.emoji}</span>
                        <span style={{ fontFamily: body, fontSize: 11, color: c.soilMid, fontWeight: 500 }}>{col.name}</span>
                      </div>
                    ) : null;
                  })()}
                  {sel.activity && (
                    <div onClick={() => go(S.ACTIVITY)} style={{
                      display: "inline-flex", alignItems: "center", gap: 4,
                      padding: "4px 10px", background: c.leafBg, borderRadius: 8, cursor: "pointer",
                    }}>
                      {Icons.calendar(c.leaf)}
                      <span style={{ fontFamily: body, fontSize: 11, color: c.leaf, fontWeight: 500 }}>{sel.activity}</span>
                    </div>
                  )}
                  {sel.roda && (
                    <div onClick={() => go(S.NODE)} style={{
                      display: "inline-flex", alignItems: "center", gap: 4,
                      padding: "4px 10px", background: c.leafBg, borderRadius: 8, cursor: "pointer",
                    }}>
                      <span style={{ fontSize: 11 }}>🌱</span>
                      <span style={{ fontFamily: body, fontSize: 11, color: c.leaf, fontWeight: 500 }}>{sel.roda}</span>
                    </div>
                  )}
                </div>
              </div>
              <div onClick={() => setSelectedPoint(null)} style={{
                width: 28, height: 28, borderRadius: "50%", background: c.sand,
                display: "flex", alignItems: "center", justifyContent: "center",
                cursor: "pointer", flexShrink: 0,
              }}>{Icons.x(c.inkMuted)}</div>
            </div>
          </div>
        )}

        {/* ── ADD POINT ── */}
        {showAddPoint && (
          <div style={{
            position: "absolute", bottom: 0, left: 0, right: 0,
            background: "rgba(255,255,255,0.97)", backdropFilter: "blur(10px)",
            borderRadius: "18px 18px 0 0", padding: "16px 20px 20px",
            boxShadow: "0 -4px 20px rgba(0,0,0,0.08)",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <span style={{ fontFamily: body, fontSize: 15, fontWeight: 700, color: c.ink }}>Novo ponto</span>
              <div onClick={() => setShowAddPoint(false)} style={{
                width: 28, height: 28, borderRadius: "50%", background: c.sand,
                display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
              }}>{Icons.x(c.inkMuted)}</div>
            </div>
            <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
              {["📍", "⭐", "🔌", "📶", "🍄", "🌺", "🦜", "👀", "⚠️", "💡"].map((e, i) => (
                <div key={i} style={{
                  width: 36, height: 36, borderRadius: 10,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 17, cursor: "pointer",
                  background: i === 0 ? c.leafBg : c.white,
                  border: `1.5px solid ${i === 0 ? c.leaf : c.sand}`,
                }}>{e}</div>
              ))}
            </div>
            <div style={{
              padding: "10px 14px", background: c.white, borderRadius: 10,
              border: `1.5px solid ${c.sand}`, marginBottom: 8,
              fontFamily: body, fontSize: 14, color: c.inkLight,
            }}>Nome do ponto</div>
            <div style={{
              padding: "10px 14px", background: c.white, borderRadius: 10,
              border: `1.5px solid ${c.sand}`, marginBottom: 10,
              fontFamily: body, fontSize: 13, color: c.inkLight, minHeight: 40,
            }}>Descrição (opcional)</div>
            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              <div style={{
                flex: 1, padding: "8px 12px", borderRadius: 10,
                border: `1.5px solid ${c.sand}`, display: "flex", alignItems: "center", gap: 6,
                fontFamily: body, fontSize: 12, color: c.inkMuted, cursor: "pointer",
              }}>
                {Icons.calendar(c.inkLight)}
                <span>Vincular atividade</span>
              </div>
              <div style={{
                flex: 1, padding: "8px 12px", borderRadius: 10,
                border: `1.5px solid ${c.sand}`, display: "flex", alignItems: "center", gap: 6,
                fontFamily: body, fontSize: 12, color: c.inkMuted, cursor: "pointer",
              }}>
                <span style={{ fontSize: 12 }}>📂</span>
                <span>Coleção</span>
              </div>
            </div>
            <div style={{
              padding: "12px 0", background: c.soil, color: c.white, textAlign: "center",
              borderRadius: 12, fontFamily: body, fontSize: 14, fontWeight: 600, cursor: "pointer",
            }}>Salvar ponto</div>
          </div>
        )}

        {/* FAB */}
        {!showAddPoint && !sel && !showFilters && (
          <div onClick={() => setShowAddPoint(true)} style={{
            position: "absolute", bottom: 14, right: 14,
            width: 48, height: 48, borderRadius: "50%",
            background: c.soil, display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 4px 16px rgba(61,46,31,0.3)", cursor: "pointer", zIndex: 5,
          }}>{Icons.plus(c.white)}</div>
        )}

        {/* ── COLLECTION BAR — top of map, translucent overlay ── */}
        {!showAddPoint && !sel && !showFilters && (
          <div onClick={() => { setShowFilters(true); setSheetPhase(1); setSelectedPoint(null); }} style={{
            position: "absolute", top: 0, left: 0, right: 0,
            padding: "8px 18px",
            background: "rgba(248,245,240,0.82)",
            backdropFilter: "blur(10px)",
            borderBottom: `1px solid ${c.sand}66`,
            cursor: "pointer", zIndex: 4,
            display: "flex", alignItems: "center", gap: 10,
          }}>
            {focusedCol ? (
              <>
                <span style={{ fontSize: 15 }}>{focusedCol.emoji}</span>
                <span style={{
                  flex: 1, fontFamily: body, fontSize: 13, fontWeight: 600, color: c.soil,
                }}>
                  {focusedCol.name}
                  <span style={{ fontWeight: 400, color: c.inkLight, marginLeft: 6 }}>
                    {focusedCol.count} pontos
                  </span>
                </span>
                <div onClick={(e) => { e.stopPropagation(); setFocused(null); }} style={{
                  padding: "3px 10px", borderRadius: 8,
                  background: "rgba(255,255,255,0.6)", cursor: "pointer",
                  fontFamily: body, fontSize: 11, color: c.inkMuted, fontWeight: 500,
                }}>Limpar</div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke={c.inkLight} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                  stroke={c.inkMuted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  style={{ flexShrink: 0 }}>
                  <rect x="3" y="3" width="7" height="7" rx="1.5"/>
                  <rect x="14" y="3" width="7" height="7" rx="1.5"/>
                  <rect x="3" y="14" width="7" height="7" rx="1.5"/>
                  <rect x="14" y="14" width="7" height="7" rx="1.5"/>
                </svg>
                <span style={{
                  flex: 1, fontFamily: body, fontSize: 13, fontWeight: 500, color: c.inkMuted,
                }}>
                  Coleções
                  <span style={{ fontWeight: 400, color: c.inkLight }}>
                    {" "}· {collections.length - hidden.size} ativa{collections.length - hidden.size !== 1 ? "s" : ""}
                  </span>
                </span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke={c.inkLight} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  style={{ flexShrink: 0 }}>
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};


/* ── Rede ── */

const RedeScreen = ({ go }) => {
  const { headerVisible: redeHeaderVis, onScroll: onScrollRede } = useScrollHeader();
  const nodes = [
    { id: 1, emoji: "📌", title: "Informações importantes", desc: "Horários, regras, contatos de emergência", posts: 8, members: 187, pinned: true, creator: "Organização", linkedActs: ["Café coletivo"], linkedNodes: [], following: true },
    { id: 2, emoji: "🔍", title: "Achados e perdidos", desc: "Perdeu algo? Achou algo? Posta aqui", posts: 5, members: 23, pinned: true, creator: "Organização", linkedActs: [], linkedNodes: [], following: true },
    { id: 3, emoji: "👩‍💻", title: "Mulheres programadoras", desc: "Espaço de troca entre mulheres que codam", posts: 14, members: 18, pinned: false, creator: "Ana Souza", linkedActs: ["Hack session: sensores"], linkedNodes: ["Referências tech"], following: true },
    { id: 4, emoji: "🌱", title: "Agroecologia", desc: "Tudo sobre cultivo, solo, sementes e técnicas", posts: 22, members: 45, pinned: false, creator: "Dani Reis", linkedActs: ["Oficina de compostagem", "Trilha na cachoeira"], linkedNodes: ["Receitas coletivas"], following: true },
    { id: 5, emoji: "🍳", title: "Receitas coletivas", desc: "Receitas compartilhadas durante o acampamento", posts: 9, members: 31, pinned: false, creator: "Pedro", linkedActs: ["Café coletivo"], linkedNodes: ["Agroecologia"], following: false },
    { id: 6, emoji: "💻", title: "Referências tech", desc: "Links, repos, artigos e recursos técnicos", posts: 7, members: 12, pinned: false, creator: "Felipe Rocha", linkedActs: ["Hack session: sensores"], linkedNodes: ["Mulheres programadoras"], following: false },
    { id: 7, emoji: "🎵", title: "Música no acampamento", desc: "Quem toca o quê, partituras, jams", posts: 6, members: 15, pinned: false, creator: "Gabi Torres", linkedActs: ["Roda de violão"], linkedNodes: [], following: true },
    { id: 8, emoji: "📸", title: "Melhores fotos", desc: "Momentos capturados por todo mundo", posts: 18, members: 40, pinned: false, creator: "Felipe Rocha", linkedActs: [], linkedNodes: [], following: false },
  ];

  const pinned = nodes.filter(n => n.pinned);
  const followingNodes = nodes.filter(n => !n.pinned && n.following);
  const otherNodes = nodes.filter(n => !n.pinned && !n.following);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{
        padding: "0 24px 6px", flexShrink: 0,
        transition: "transform 280ms ease, opacity 280ms ease, max-height 280ms ease",
        transform: redeHeaderVis ? "translateY(0)" : "translateY(-100%)",
        opacity: redeHeaderVis ? 1 : 0,
        maxHeight: redeHeaderVis ? 60 : 0, overflow: "hidden",
      }}>
        <h1 style={{ margin: 0, fontFamily: serif, fontSize: 22, fontWeight: 700, color: c.soil }}>Rodas</h1>
        <p style={{ margin: "2px 0 0", fontFamily: body, fontSize: 12, color: c.inkMuted }}>Rodas e conexões do acampamento</p>
      </div>

      {/* Search */}
      <div style={{ padding: "0 20px 10px", flexShrink: 0 }}>
        <div style={{
          padding: "10px 16px", background: c.white, borderRadius: 12,
          border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 13,
          color: c.inkLight, display: "flex", alignItems: "center", gap: 10,
        }}>{Icons.search(c.inkLight)} Buscar roda...</div>
      </div>

      <div onScroll={onScrollRede} style={{ flex: 1, overflowY: "auto", padding: "0 20px 16px" }}>
        {/* Pinned */}
        {pinned.length > 0 && (
          <>
            <div style={{
              fontFamily: mono, fontSize: 9, letterSpacing: 1.5, textTransform: "uppercase",
              color: c.inkLight, marginBottom: 8, paddingLeft: 2,
            }}>📌 Fixados</div>
            {pinned.map(n => (
              <div key={n.id} onClick={() => go(S.NODE)} style={{
                background: c.white, borderRadius: 14, padding: "14px 16px",
                border: `1.5px solid ${c.gold}33`, marginBottom: 8, cursor: "pointer",
                display: "flex", alignItems: "flex-start", gap: 14,
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12, background: c.goldBg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 22, flexShrink: 0,
                }}>{n.emoji}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                    <span style={{ fontFamily: body, fontSize: 15, fontWeight: 600, color: c.ink }}>{n.title}</span>
                    {n.following && <span style={{ flexShrink: 0 }}>{Icons.star(c.gold)}</span>}
                  </div>
                  <div style={{
                    fontFamily: body, fontSize: 12, color: c.inkMuted,
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>{n.desc}</div>
                  <div style={{ display: "flex", gap: 10, marginTop: 8, alignItems: "center" }}>
                    <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>
                      {n.posts} posts
                    </span>
                    <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>
                      {n.members} pessoas
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}

        {/* Grid — Following */}
        {followingNodes.length > 0 && (
          <>
            <div style={{
              fontFamily: mono, fontSize: 9, letterSpacing: 1.5, textTransform: "uppercase",
              color: c.inkLight, marginBottom: 8, marginTop: pinned.length > 0 ? 12 : 0, paddingLeft: 2,
              display: "flex", alignItems: "center", gap: 5,
            }}>{Icons.star(c.gold)} Seguindo</div>
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 4,
            }}>
              {followingNodes.map(n => (
                <div key={n.id} onClick={() => go(S.NODE)} style={{
                  background: c.white, borderRadius: 14, padding: "14px",
                  border: `1px solid ${c.sand}`, cursor: "pointer",
                  position: "relative",
                }}>
                  <div style={{
                    position: "absolute", top: 10, right: 10,
                  }}>{Icons.star(c.gold)}</div>
                  <div style={{
                    width: 40, height: 40, borderRadius: 10, background: c.leafBg,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 20, marginBottom: 10,
                  }}>{n.emoji}</div>
                  <div style={{
                    fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink,
                    marginBottom: 4, lineHeight: 1.3,
                  }}>{n.title}</div>
                  <div style={{
                    fontFamily: body, fontSize: 11, color: c.inkMuted, lineHeight: 1.4,
                    marginBottom: 8,
                    display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}>{n.desc}</div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <span style={{ fontFamily: body, fontSize: 10, color: c.inkLight }}>{n.posts} posts</span>
                    <span style={{ width: 2, height: 2, borderRadius: 1, background: c.inkLight }} />
                    <span style={{ fontFamily: body, fontSize: 10, color: c.inkLight }}>{n.members} 👤</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Grid — Others */}
        <div style={{
          fontFamily: mono, fontSize: 9, letterSpacing: 1.5, textTransform: "uppercase",
          color: c.inkLight, marginBottom: 8, marginTop: 12, paddingLeft: 2,
        }}>Rodas</div>
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8,
        }}>
          {otherNodes.map(n => (
            <div key={n.id} onClick={() => go(S.NODE)} style={{
              background: c.white, borderRadius: 14, padding: "14px",
              border: `1px solid ${c.sand}`, cursor: "pointer",
              position: "relative",
            }}>
              {n.following && (
                <div style={{
                  position: "absolute", top: 10, right: 10,
                }}>{Icons.star(c.gold)}</div>
              )}
              <div style={{
                width: 40, height: 40, borderRadius: 10, background: c.leafBg,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 20, marginBottom: 10,
              }}>{n.emoji}</div>
              <div style={{
                fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink,
                marginBottom: 4, lineHeight: 1.3,
              }}>{n.title}</div>
              <div style={{
                fontFamily: body, fontSize: 11, color: c.inkMuted, lineHeight: 1.4,
                marginBottom: 8,
                display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}>{n.desc}</div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontFamily: body, fontSize: 10, color: c.inkLight }}>{n.posts} posts</span>
                <span style={{ width: 2, height: 2, borderRadius: 1, background: c.inkLight }} />
                <span style={{ fontFamily: body, fontSize: 10, color: c.inkLight }}>{n.members} 👤</span>
              </div>
              {n.linkedActs.length > 0 && (
                <div style={{ marginTop: 8, display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {n.linkedActs.slice(0, 1).map((a, i) => (
                    <span key={i} style={{
                      fontFamily: body, fontSize: 9, color: c.leaf, fontWeight: 500,
                      padding: "2px 6px", background: c.leafBg, borderRadius: 4,
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      maxWidth: "100%",
                    }}>{a}</span>
                  ))}
                  {n.linkedActs.length > 1 && (
                    <span style={{ fontFamily: body, fontSize: 9, color: c.inkLight }}>+{n.linkedActs.length - 1}</span>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Create new node */}
          <div onClick={() => go(S.CREATE_NODE)} style={{
            borderRadius: 14, padding: "14px",
            border: `2px dashed ${c.sandMid}`, cursor: "pointer",
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            minHeight: 140, gap: 8,
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: "50%", background: c.sand,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>{Icons.plus(c.inkMuted)}</div>
            <span style={{ fontFamily: body, fontSize: 13, color: c.inkMuted, fontWeight: 500 }}>Nova roda</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── Node detail ── */

const NodeScreen = ({ go }) => {
  const [tab, setTab] = useState("forum");
  const [following, setFollowing] = useState(true);

  // Simulating a node that has these sections enabled:
  const enabledSections = { conversas: true, notas: true, registros: true, links: true, atividades: true };

  const linkedActs = [
    { title: "Oficina de compostagem", time: "Sáb 14h", space: "Galpão", interested: 28 },
    { title: "Trilha na cachoeira", time: "Dom 9h", space: "Entrada", interested: 35 },
  ];
  const linkedNodes = ["Receitas coletivas"];
  const members = ["Dani", "Ana", "Carlos", "Maria", "João", "Gabi"];

  const forumPosts = [
    { who: "Dani", t: "1h", txt: "Alguém sabe a diferença entre compostagem termofílica e vermicompostagem? Na oficina de hoje falaram rápido e não consegui anotar.", replies: 3 },
    { who: "Ana", t: "3h", txt: "Trouxe sementes de PANC que peguei na última troca. Tem ora-pro-nóbis, beldroega e taioba. Quem quiser é só me procurar 🌿", replies: 7 },
    { who: "Carlos", t: "5h", txt: "O pessoal da horta tava comentando sobre consórcio de plantas. Feijão com milho e abóbora — a milpa mesoamericana. Funciona muito bem!", replies: 2 },
    { who: "Felipe", t: "ontem", txt: "Preparei um compilado de técnicas de compostagem que discutimos. Vou postar nos links também.", replies: 1 },
  ];

  const registroPosts = [
    { who: "Ana", t: "2h", txt: "A oficina de compostagem tá demais 🌱", type: "photo", replies: 5, activity: "Oficina de compostagem" },
    { who: "Gabi", t: "3h", txt: "E se montássemos sensores de umidade na horta com Arduino? Daria pra integrar com o sistema de irrigação", type: "idea", replies: 8, activity: "Hack session: sensores" },
    { who: "Dani", t: "ontem", txt: "Receita do fermentado de gengibre que compartilhei na oficina: 1L de água, 2 colheres de açúcar mascavo, gengibre ralado...", type: "note", replies: 4, activity: "Oficina fermentação" },
  ];

  const links = [
    { title: "Agrofloresta Ernst Götsch", url: "ernstgotsch.com", desc: "Site oficial com artigos e vídeos sobre sistemas sintrópicos" },
    { title: "Sintropia — documentário", url: "youtube.com/sintropia-film", desc: "Documentário completo sobre agricultura sintrópica" },
    { title: "Embrapa — Compostagem", url: "embrapa.br/compostagem", desc: "Manual técnico de compostagem da Embrapa" },
    { title: "Repo: sensores de solo", url: "github.com/horta-sensores", desc: "Código Arduino para monitorar umidade e pH" },
  ];

  const typeConfig = {
    note: { icon: Icons.edit, color: c.inkMuted },
    photo: { icon: Icons.image, color: c.clay },
    idea: { icon: Icons.bulb, color: c.gold },
    question: { icon: Icons.question, color: "#6B7BA5" },
    tip: { icon: Icons.openBook, color: "#7B6BA5" },
  };

  const allTabs = [
    { id: "forum", label: "Conversas", section: "conversas" },
    { id: "notas", label: "Notas", section: "notas" },
    { id: "atividades", label: "Atividades", section: "atividades" },
    { id: "registro", label: "Registros", section: "registros" },
    { id: "links", label: "Links", section: "links" },
    { id: "info", label: "Info", section: null },
  ];
  const tabs = allTabs.filter(t => !t.section || enabledSections[t.section]);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <Back go={go} to={S.REDE} label="Rodas" />

      <div style={{ flex: 1, overflowY: "auto", padding: "4px 20px 16px" }}>
        {/* Header */}
        <div style={{
          display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 14,
        }}>
          <div style={{
            width: 52, height: 52, borderRadius: 14, background: c.leafBg,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 28, flexShrink: 0,
          }}>🌱</div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <h1 style={{
                margin: 0, fontFamily: serif, fontSize: 21, fontWeight: 700,
                color: c.soil, lineHeight: 1.2, flex: 1,
              }}>Agroecologia</h1>
              <div onClick={() => setFollowing(!following)} style={{
                display: "flex", alignItems: "center", gap: 4,
                padding: "4px 10px", borderRadius: 16, cursor: "pointer",
                background: following ? c.goldBg : c.white,
                border: `1.5px solid ${following ? c.gold + "55" : c.sandMid}`,
                flexShrink: 0, marginLeft: 8, transition: "all 0.15s",
              }}>
                {Icons.star(following ? c.gold : c.inkLight)}
                <span style={{
                  fontFamily: body, fontSize: 11, fontWeight: 600,
                  color: following ? c.gold : c.inkMuted,
                }}>{following ? "Seguindo" : "Seguir"}</span>
              </div>
            </div>
            <p style={{
              margin: "3px 0 0", fontFamily: body, fontSize: 12, color: c.inkMuted, lineHeight: 1.4,
            }}>Tudo sobre cultivo, solo, sementes e técnicas</p>
            <div style={{
              fontFamily: body, fontSize: 11, color: c.inkLight, marginTop: 4,
              display: "flex", alignItems: "center", gap: 8,
            }}>
              <span>por <strong style={{ color: c.inkMuted }}>Dani Reis</strong></span>
              <span style={{ width: 3, height: 3, borderRadius: 2, background: c.inkLight }} />
              <span>45 pessoas</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{
          display: "flex", gap: 0, borderBottom: `1.5px solid ${c.sand}`,
          marginBottom: 14, overflowX: "auto", WebkitOverflowScrolling: "touch",
          scrollbarWidth: "none",
        }}>
          {tabs.map(t => (
            <div key={t.id} onClick={() => setTab(t.id)} style={{
              textAlign: "center", cursor: "pointer",
              padding: "9px 14px 8px",
              borderBottom: tab === t.id ? `2.5px solid ${c.soil}` : "2.5px solid transparent",
              marginBottom: -1.5,
              transition: "all 0.15s",
              whiteSpace: "nowrap", flexShrink: 0,
            }}>
              <span style={{
                fontFamily: body, fontSize: 12, fontWeight: tab === t.id ? 700 : 400,
                color: tab === t.id ? c.soil : c.inkLight,
              }}>{t.label}</span>
            </div>
          ))}
        </div>

        {/* ── Tab: Fórum ── */}
        {tab === "forum" && (
          <>
            {forumPosts.map((p, i) => (
              <div key={i} onClick={() => go(S.THREAD)} style={{
                background: c.white, borderRadius: 12, padding: "12px 14px",
                border: `1px solid ${c.sand}`, marginBottom: 6, cursor: "pointer",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 6 }}>
                  <Avatar size={24} />
                  <span style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.ink }}>{p.who}</span>
                  <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>· {p.t}</span>
                </div>
                <p style={{ margin: 0, fontFamily: body, fontSize: 13, color: c.ink, lineHeight: 1.55 }}>{p.txt}</p>
                <div style={{
                  marginTop: 8, display: "flex", alignItems: "center", gap: 5,
                }}>
                  {Icons.chat(c.inkLight)}
                  <span style={{
                    fontFamily: body, fontSize: 11,
                    color: p.replies > 0 ? c.inkSoft : c.inkLight,
                    fontWeight: p.replies > 0 ? 500 : 400,
                  }}>
                    {p.replies > 0 ? `${p.replies} respostas` : "Responder"}
                  </span>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ── Tab: Notas ── */}
        {tab === "notas" && (
          <>
            {/* Pinned root note with sub-notes */}
            <div style={{
              background: c.white, borderRadius: 14,
              border: `1px solid ${c.sand}`, marginBottom: 8,
              borderLeft: `3px solid ${c.gold}`, overflow: "hidden",
            }}>
              <div onClick={() => go(S.NOTE_DETAIL)} style={{
                padding: "14px 16px 10px", cursor: "pointer",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                  <span style={{ fontSize: 12 }}>📌</span>
                  <span style={{ fontFamily: body, fontSize: 15, fontWeight: 700, color: c.ink }}>Informações importantes</span>
                </div>
                <p style={{
                  margin: 0, fontFamily: body, fontSize: 12, color: c.inkMuted, lineHeight: 1.4,
                }}>Tudo que você precisa saber sobre o acampamento</p>
              </div>
              {/* Sub-notes */}
              <div style={{ padding: "0 16px 12px" }}>
                {["Regras do acampamento", "Contatos de emergência", "Horários de refeição", "Wi-Fi e comunicação"].map((sub, i) => (
                  <div key={i} onClick={() => go(S.NOTE_DETAIL)} style={{
                    padding: "9px 12px", marginTop: 4,
                    background: c.bg, borderRadius: 8, cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 8,
                  }}>
                    {Icons.edit(c.inkLight)}
                    <span style={{ fontFamily: body, fontSize: 13, color: c.ink }}>{sub}</span>
                    <span style={{ marginLeft: "auto", fontSize: 14, color: c.inkLight }}>›</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Regular root notes */}
            {[
              { title: "Técnicas de compostagem", author: "Dani", t: "2h", preview: "Resumo das três técnicas discutidas na oficina: termofílica, vermicompostagem e bokashi." },
              { title: "Consórcio de plantas — milpa", author: "Carlos", t: "5h", preview: "Feijão + milho + abóbora: o sistema milenar mesoamericano que funciona por simbiose." },
              { title: "Calendário de plantio — Sul", author: "Gabi", t: "ontem", preview: "Tabela com melhores épocas pra plantio das principais hortaliças na região Sul." },
            ].map((n, i) => (
              <div key={i} onClick={() => go(S.NOTE_DETAIL)} style={{
                background: c.white, borderRadius: 12, padding: "14px 16px",
                border: `1px solid ${c.sand}`, marginBottom: 6, cursor: "pointer",
              }}>
                <span style={{
                  fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink,
                  display: "block", marginBottom: 4,
                }}>{n.title}</span>
                <p style={{
                  margin: "0 0 8px", fontFamily: body, fontSize: 12, color: c.inkMuted,
                  lineHeight: 1.5,
                  display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}>{n.preview}</p>
                <div style={{
                  display: "flex", alignItems: "center", gap: 6,
                }}>
                  <Avatar size={18} />
                  <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>{n.author} · {n.t}</span>
                </div>
              </div>
            ))}

            <div style={{
              marginTop: 6, padding: "12px", textAlign: "center",
              border: `1.5px dashed ${c.sandMid}`, borderRadius: 12, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            }}>
              {Icons.plus(c.inkMuted)}
              <span style={{ fontFamily: body, fontSize: 12, color: c.inkMuted, fontWeight: 500 }}>Nova nota</span>
            </div>
          </>
        )}

        {/* ── Tab: Atividades ── */}
        {tab === "atividades" && (
          <>
            {linkedActs.map((a, i) => (
              <div key={i} onClick={() => go(S.ACTIVITY)} style={{
                background: c.white, borderRadius: 12, padding: "14px 16px",
                border: `1px solid ${c.sand}`, marginBottom: 8, cursor: "pointer",
                display: "flex", alignItems: "flex-start", gap: 14,
              }}>
                <div style={{
                  width: 42, height: 42, borderRadius: 12, background: c.leafBg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>{Icons.calendar(c.leaf)}</div>
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink,
                    marginBottom: 4,
                  }}>{a.title}</div>
                  <div style={{
                    display: "flex", gap: 8, alignItems: "center",
                  }}>
                    <span style={{ fontFamily: body, fontSize: 12, color: c.inkMuted }}>{a.time}</span>
                    <span style={{ width: 3, height: 3, borderRadius: 2, background: c.inkLight }} />
                    <span style={{ fontFamily: body, fontSize: 12, color: c.inkMuted }}>{a.space}</span>
                  </div>
                  <div style={{
                    marginTop: 6, display: "flex", alignItems: "center", gap: 4,
                  }}>
                    <div style={{ display: "flex" }}>
                      {[0,1,2].map(j => (
                        <div key={j} style={{
                          width: 16, height: 16, borderRadius: "50%", background: c.leafBg,
                          border: `1.5px solid ${c.white}`, marginLeft: j > 0 ? -4 : 0,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 7,
                        }}>🌱</div>
                      ))}
                    </div>
                    <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>{a.interested} interessados</span>
                  </div>
                </div>
                <span style={{ fontFamily: body, fontSize: 16, color: c.inkLight, marginTop: 4 }}>›</span>
              </div>
            ))}

            <div style={{
              marginTop: 6, padding: "12px", textAlign: "center",
              border: `1.5px dashed ${c.sandMid}`, borderRadius: 12, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            }}>
              {Icons.plus(c.inkMuted)}
              <span style={{ fontFamily: body, fontSize: 12, color: c.inkMuted, fontWeight: 500 }}>Conectar atividade</span>
            </div>
          </>
        )}

        {/* ── Tab: Registros ── */}
        {tab === "registro" && (
          <>
            <div style={{
              background: c.goldBg, borderRadius: 10, padding: "10px 14px",
              marginBottom: 12, display: "flex", alignItems: "center", gap: 8,
              border: `1px solid ${c.gold}22`,
            }}>
              <span style={{ fontSize: 13 }}>✨</span>
              <span style={{ fontFamily: body, fontSize: 12, color: c.soilMid, lineHeight: 1.4 }}>
                Posts do mural coletivo relacionados a esta roda
              </span>
            </div>

            {registroPosts.map((p, i) => {
              const tc = typeConfig[p.type] || typeConfig.note;
              return (
                <div key={i} onClick={() => go(S.THREAD)} style={{
                  background: c.white, borderRadius: 12, padding: "12px 14px",
                  border: `1px solid ${c.sand}`, marginBottom: 6,
                  borderLeft: `3px solid ${tc.color}`, cursor: "pointer",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 6 }}>
                    <Avatar size={24} />
                    <span style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.ink }}>{p.who}</span>
                    <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>· {p.t}</span>
                    <div style={{ marginLeft: "auto", opacity: 0.5 }}>{tc.icon(tc.color)}</div>
                  </div>
                  {p.activity && (
                    <div style={{
                      display: "inline-flex", alignItems: "center", gap: 3,
                      padding: "2px 8px", background: c.leafBg, borderRadius: 5,
                      marginBottom: 6,
                    }}>
                      {Icons.tag(c.leaf)}
                      <span style={{ fontFamily: body, fontSize: 10, color: c.leaf, fontWeight: 500 }}>{p.activity}</span>
                    </div>
                  )}
                  <p style={{ margin: 0, fontFamily: body, fontSize: 13, color: c.ink, lineHeight: 1.55 }}>{p.txt}</p>
                  <div style={{
                    marginTop: 8, display: "flex", alignItems: "center", gap: 5,
                  }}>
                    {Icons.chat(c.inkLight)}
                    <span style={{
                      fontFamily: body, fontSize: 11,
                      color: p.replies > 0 ? c.inkSoft : c.inkLight,
                      fontWeight: p.replies > 0 ? 500 : 400,
                    }}>{p.replies} respostas</span>
                    <span style={{
                      marginLeft: "auto", fontFamily: body, fontSize: 10, color: c.inkLight,
                      padding: "2px 7px", background: c.sand, borderRadius: 6,
                    }}>do mural</span>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* ── Tab: Links ── */}
        {tab === "links" && (
          <>
            {links.map((l, i) => (
              <div key={i} style={{
                background: c.white, borderRadius: 12, padding: "12px 14px",
                border: `1px solid ${c.sand}`, marginBottom: 6,
                display: "flex", alignItems: "flex-start", gap: 12,
              }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10, background: c.leafBg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>{Icons.link(c.leaf)}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink,
                    marginBottom: 2,
                  }}>{l.title}</div>
                  <div style={{
                    fontFamily: body, fontSize: 11, color: c.inkMuted, lineHeight: 1.4,
                    marginBottom: 4,
                  }}>{l.desc}</div>
                  <div style={{ fontFamily: mono, fontSize: 10, color: c.leaf }}>{l.url}</div>
                </div>
              </div>
            ))}

            <div style={{
              marginTop: 6, padding: "12px", textAlign: "center",
              border: `1.5px dashed ${c.sandMid}`, borderRadius: 12, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            }}>
              {Icons.plus(c.inkMuted)}
              <span style={{ fontFamily: body, fontSize: 12, color: c.inkMuted, fontWeight: 500 }}>Adicionar link</span>
            </div>
          </>
        )}

        {/* ── Tab: Info ── */}
        {tab === "info" && (
          <>
            {/* Related nodes */}
            <div style={{
              background: c.white, borderRadius: 14, padding: "14px 16px",
              border: `1px solid ${c.sand}`, marginBottom: 10,
            }}>
              <div style={{
                fontFamily: body, fontSize: 12, fontWeight: 600, color: c.ink,
                marginBottom: 10,
              }}>Rodas relacionadas</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {linkedNodes.map((n, i) => (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 5,
                    padding: "7px 12px", background: c.clayLight, borderRadius: 10, cursor: "pointer",
                  }}>
                    <span style={{ fontSize: 13 }}>🍳</span>
                    <span style={{ fontFamily: body, fontSize: 12, color: c.clay, fontWeight: 500 }}>{n}</span>
                  </div>
                ))}
                <div style={{
                  display: "flex", alignItems: "center", gap: 4,
                  padding: "7px 12px", border: `1px dashed ${c.sandMid}`, borderRadius: 10, cursor: "pointer",
                }}>
                  {Icons.plus(c.inkLight)}
                  <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>Conectar</span>
                </div>
              </div>
            </div>

            {/* Members */}
            <div style={{
              background: c.white, borderRadius: 14, padding: "14px 16px",
              border: `1px solid ${c.sand}`, marginBottom: 10,
            }}>
              <div style={{
                fontFamily: body, fontSize: 12, fontWeight: 600, color: c.ink,
                marginBottom: 10,
              }}>Pessoas · 45</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {members.map((m, i) => (
                  <div key={i} onClick={() => go(S.PERSON)} style={{
                    display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
                  }}>
                    <Avatar size={30} />
                    <span style={{ fontFamily: body, fontSize: 14, color: c.ink }}>{m}</span>
                    {i === 0 && <span style={{
                      fontFamily: mono, fontSize: 9, color: c.clay,
                      padding: "2px 6px", background: c.clayLight, borderRadius: 6,
                    }}>criador</span>}
                  </div>
                ))}
                <div style={{
                  fontFamily: body, fontSize: 12, color: c.inkLight, textAlign: "center",
                  padding: "6px 0",
                }}>+39 pessoas participam</div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Input - only on forum tab */}
      {tab === "forum" && (
        <div style={{
          padding: "10px 20px 24px", display: "flex", gap: 10,
          borderTop: `1px solid ${c.sand}`, flexShrink: 0, background: c.bg,
        }}>
          <div style={{
            flex: 1, padding: "11px 16px", background: c.white, borderRadius: 24,
            border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 14, color: c.inkLight,
          }}>Escrever na roda...</div>
          <div style={{
            width: 42, height: 42, borderRadius: "50%", background: c.soil,
            display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
          }}>{Icons.send(c.bg)}</div>
        </div>
      )}
    </div>
  );
};

/* ── Note Detail (wiki page) ── */

const NoteDetailScreen = ({ go }) => {
  const [editing, setEditing] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [linkCategory, setLinkCategory] = useState(null);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <Back go={go} to={S.NODE} label="Agroecologia" />

      <div style={{ flex: 1, overflowY: "auto", padding: "4px 20px 24px" }}>
        {/* Title */}
        <h1 style={{
          margin: "0 0 6px", fontFamily: serif, fontSize: 22, fontWeight: 700,
          color: c.soil, lineHeight: 1.3,
        }}>Técnicas de compostagem</h1>
        <div style={{
          display: "flex", alignItems: "center", gap: 8, marginBottom: 20,
        }}>
          <Avatar size={22} />
          <span style={{ fontFamily: body, fontSize: 12, color: c.inkMuted }}>Dani Reis · editado 2h atrás</span>
          {!editing && (
            <div onClick={() => setEditing(true)} style={{
              marginLeft: "auto", padding: "5px 12px", background: c.sand, borderRadius: 8,
              cursor: "pointer", display: "flex", alignItems: "center", gap: 5,
            }}>
              {Icons.edit(c.soil)}
              <span style={{ fontFamily: body, fontSize: 12, color: c.soil, fontWeight: 500 }}>Editar</span>
            </div>
          )}
          {editing && (
            <div onClick={() => { setEditing(false); setShowInsert(false); }} style={{
              marginLeft: "auto", padding: "5px 14px", background: c.soil, borderRadius: 8,
              cursor: "pointer",
            }}>
              <span style={{ fontFamily: body, fontSize: 12, color: c.bg, fontWeight: 600 }}>Salvar</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div style={{
          fontFamily: body, fontSize: 14, color: c.ink, lineHeight: 1.75,
          border: editing ? `1.5px solid ${c.soil}44` : "none",
          borderRadius: editing ? 14 : 0,
          padding: editing ? 16 : 0,
          background: editing ? c.white : "transparent",
          transition: "all 0.2s",
        }}>
          <p style={{ margin: "0 0 14px" }}>
            Na oficina de hoje, a Dani apresentou três técnicas de compostagem. Cada uma funciona melhor em contextos diferentes. Aqui vai um resumo:
          </p>

          <h2 style={{ fontFamily: serif, fontSize: 17, fontWeight: 700, color: c.soil, margin: "18px 0 8px" }}>
            1. Termofílica
          </h2>
          <p style={{ margin: "0 0 12px" }}>
            A mais comum. Pilhas grandes que aquecem até 65°C. Mata patógenos e sementes de invasoras. Precisa de espaço e de virar a pilha periodicamente.
          </p>

          <h2 style={{ fontFamily: serif, fontSize: 17, fontWeight: 700, color: c.soil, margin: "18px 0 8px" }}>
            2. Vermicompostagem
          </h2>
          <p style={{ margin: "0 0 12px" }}>
            Usa minhocas (californianas geralmente). Funciona bem em apartamento ou espaços pequenos. O húmus produzido é excelente.
          </p>

          {/* Existing internal link to note */}
          <div style={{
            padding: "10px 14px", background: c.leafBg, borderRadius: 10,
            border: `1px solid ${c.leaf}22`, marginBottom: 14,
            display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
          }}>
            {Icons.edit(c.leaf)}
            <div style={{ flex: 1 }}>
              <span style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.leaf }}>
                Consórcio de plantas — milpa
              </span>
              <span style={{ fontFamily: body, fontSize: 11, color: c.inkMuted, display: "block", marginTop: 1 }}>
                Nota nesta roda
              </span>
            </div>
            <span style={{ fontSize: 14, color: c.leaf }}>›</span>
          </div>

          <h2 style={{ fontFamily: serif, fontSize: 17, fontWeight: 700, color: c.soil, margin: "18px 0 8px" }}>
            3. Bokashi
          </h2>
          <p style={{ margin: "0 0 14px" }}>
            Fermentação anaeróbica com microorganismos eficientes (EM). Mais rápida, aceita até restos de carne e laticínios. Bom pra quem tem pouco espaço.
          </p>

          {/* Existing link to activity */}
          <div style={{
            padding: "10px 14px", background: c.sand, borderRadius: 10,
            border: `1px solid ${c.sand}`, marginBottom: 14,
            display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
          }} onClick={() => go(S.ACTIVITY)}>
            {Icons.calendar(c.soil)}
            <div style={{ flex: 1 }}>
              <span style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.soil }}>
                Oficina de compostagem
              </span>
              <span style={{ fontFamily: body, fontSize: 11, color: c.inkMuted, display: "block", marginTop: 1 }}>
                Sáb 14h · Galpão
              </span>
            </div>
            <span style={{ fontSize: 14, color: c.inkLight }}>›</span>
          </div>

          {/* Cursor indicator when editing */}
          {editing && (
            <div style={{
              height: 2, background: c.soil, borderRadius: 1,
              width: 20, margin: "8px 0 14px",
              animation: "blink 1s infinite",
            }} />
          )}

          <p style={{ margin: "0", color: c.inkMuted, fontSize: 13, fontStyle: "italic" }}>
            Pra mais detalhes, conversa com a Dani ou veja os links na aba Links desta roda.
          </p>
        </div>
      </div>

      {/* ── Editing toolbar ── */}
      {editing && (
        <div style={{
          borderTop: `1px solid ${c.sand}`, flexShrink: 0, background: c.bg,
        }}>
          {/* Link panel */}
          {showLink && (
            <div style={{
              padding: "16px 20px", background: c.white,
              borderBottom: `1px solid ${c.sand}`,
            }}>
              {/* Header */}
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                marginBottom: 14,
              }}>
                <span style={{ fontFamily: body, fontSize: 14, fontWeight: 700, color: c.ink }}>
                  {linkCategory ? (
                    <span onClick={() => setLinkCategory(null)} style={{ cursor: "pointer" }}>
                      <span style={{ color: c.inkLight, fontWeight: 400 }}>Vincular ›</span>{" "}
                      {linkCategory === "nota" ? "Nota" : linkCategory === "atividade" ? "Atividade" : linkCategory === "pessoa" ? "Pessoa" : "Link externo"}
                    </span>
                  ) : "Vincular conteúdo"}
                </span>
                <div onClick={() => { setShowLink(false); setLinkCategory(null); }} style={{
                  cursor: "pointer", display: "flex",
                }}>{Icons.x(c.inkLight)}</div>
              </div>

              {/* Category selection */}
              {!linkCategory && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {[
                    { id: "nota", icon: Icons.edit, label: "Nota desta roda", desc: "Outra nota dentro desta roda", color: c.soilMid, bg: c.sand },
                    { id: "atividade", icon: Icons.calendar, label: "Atividade da agenda", desc: "Uma atividade do acampamento", color: c.leaf, bg: c.leafBg },
                    { id: "pessoa", icon: Icons.people, label: "Pessoa", desc: "Alguém do acampamento", color: c.clay, bg: c.clayLight },
                    { id: "url", icon: Icons.link, label: "Link externo", desc: "Um site, artigo ou recurso na web", color: c.inkMuted, bg: c.sand },
                  ].map(cat => (
                    <div key={cat.id} onClick={() => setLinkCategory(cat.id)} style={{
                      display: "flex", alignItems: "center", gap: 12,
                      padding: "12px 14px", background: cat.bg, borderRadius: 12,
                      cursor: "pointer", border: `1px solid ${cat.color}15`,
                    }}>
                      <div style={{
                        width: 38, height: 38, borderRadius: 10,
                        background: c.white, display: "flex", alignItems: "center",
                        justifyContent: "center", flexShrink: 0,
                      }}>{cat.icon(cat.color)}</div>
                      <div>
                        <div style={{ fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink }}>{cat.label}</div>
                        <div style={{ fontFamily: body, fontSize: 11, color: c.inkMuted, marginTop: 1 }}>{cat.desc}</div>
                      </div>
                      <span style={{ marginLeft: "auto", color: c.inkLight, fontSize: 16 }}>›</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Sub-screen: search + results for a category */}
              {linkCategory === "nota" && (
                <div>
                  <div style={{
                    padding: "10px 14px", background: c.bg, borderRadius: 10,
                    border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 13,
                    color: c.inkLight, display: "flex", alignItems: "center", gap: 8,
                    marginBottom: 10,
                  }}>
                    {Icons.search(c.inkLight)} Buscar nota...
                  </div>
                  {["Consórcio de plantas — milpa", "Calendário de plantio — Sul", "Lista de sementes disponíveis"].map((item, i) => (
                    <div key={i} onClick={() => { setShowLink(false); setLinkCategory(null); }} style={{
                      padding: "10px 14px", borderRadius: 10, cursor: "pointer",
                      display: "flex", alignItems: "center", gap: 10,
                      marginBottom: 2, background: i === 0 ? c.sand : "transparent",
                    }}>
                      {Icons.edit(c.soilMid)}
                      <span style={{ fontFamily: body, fontSize: 14, color: c.ink, flex: 1 }}>{item}</span>
                      {Icons.plus(c.inkLight)}
                    </div>
                  ))}
                </div>
              )}

              {linkCategory === "atividade" && (
                <div>
                  <div style={{
                    padding: "10px 14px", background: c.bg, borderRadius: 10,
                    border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 13,
                    color: c.inkLight, display: "flex", alignItems: "center", gap: 8,
                    marginBottom: 10,
                  }}>
                    {Icons.search(c.inkLight)} Buscar atividade...
                  </div>
                  {[
                    { name: "Oficina de compostagem", time: "Sáb 14h" },
                    { name: "Hack session: sensores", time: "Sáb 16h" },
                    { name: "Trilha na cachoeira", time: "Dom 9h" },
                  ].map((item, i) => (
                    <div key={i} onClick={() => { setShowLink(false); setLinkCategory(null); }} style={{
                      padding: "10px 14px", borderRadius: 10, cursor: "pointer",
                      display: "flex", alignItems: "center", gap: 10,
                      marginBottom: 2, background: i === 0 ? c.leafBg : "transparent",
                    }}>
                      {Icons.calendar(c.leaf)}
                      <div style={{ flex: 1 }}>
                        <span style={{ fontFamily: body, fontSize: 14, color: c.ink, display: "block" }}>{item.name}</span>
                        <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>{item.time}</span>
                      </div>
                      {Icons.plus(c.inkLight)}
                    </div>
                  ))}
                </div>
              )}

              {linkCategory === "pessoa" && (
                <div>
                  <div style={{
                    padding: "10px 14px", background: c.bg, borderRadius: 10,
                    border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 13,
                    color: c.inkLight, display: "flex", alignItems: "center", gap: 8,
                    marginBottom: 10,
                  }}>
                    {Icons.search(c.inkLight)} Buscar pessoa...
                  </div>
                  {["Ana Souza", "Pedro Lima", "Gabi Torres"].map((item, i) => (
                    <div key={i} onClick={() => { setShowLink(false); setLinkCategory(null); }} style={{
                      padding: "10px 14px", borderRadius: 10, cursor: "pointer",
                      display: "flex", alignItems: "center", gap: 10,
                      marginBottom: 2,
                    }}>
                      <Avatar size={28} />
                      <span style={{ fontFamily: body, fontSize: 14, color: c.ink, flex: 1 }}>{item}</span>
                      {Icons.plus(c.inkLight)}
                    </div>
                  ))}
                </div>
              )}

              {linkCategory === "url" && (
                <div>
                  <div style={{
                    padding: "12px 14px", background: c.bg, borderRadius: 10,
                    border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 14,
                    color: c.inkLight,
                  }}>https://...</div>
                  <div onClick={() => { setShowLink(false); setLinkCategory(null); }} style={{
                    marginTop: 10, padding: "11px", textAlign: "center",
                    background: c.soil, borderRadius: 10, cursor: "pointer",
                    fontFamily: body, fontSize: 13, fontWeight: 600, color: c.bg,
                  }}>Adicionar link</div>
                </div>
              )}
            </div>
          )}

          {/* Toolbar */}
          <div style={{
            padding: "10px 20px 28px", display: "flex", alignItems: "center", gap: 6,
          }}>
            {[
              { label: "B", style: { fontWeight: 800 } },
              { label: "I", style: { fontStyle: "italic" } },
              { label: "H", style: { fontWeight: 700, fontSize: 13 } },
            ].map((b, i) => (
              <div key={i} style={{
                width: 36, height: 36, borderRadius: 8, background: c.white,
                border: `1.5px solid ${c.sand}`, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: serif, fontSize: 15, color: c.inkMuted,
                ...b.style,
              }}>{b.label}</div>
            ))}

            <div style={{ width: 1, height: 24, background: c.sand, margin: "0 4px" }} />

            {/* Link button */}
            <div onClick={() => { setShowLink(!showLink); setLinkCategory(null); }} style={{
              height: 36, borderRadius: 8, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 5,
              padding: "0 12px",
              background: showLink ? c.soil : c.white,
              border: `1.5px solid ${showLink ? c.soil : c.sand}`,
            }}>
              {Icons.link(showLink ? c.bg : c.soil)}
              <span style={{
                fontFamily: body, fontSize: 12, fontWeight: 600,
                color: showLink ? c.bg : c.soil,
              }}>Vincular</span>
            </div>

            <div style={{ flex: 1 }} />

            {/* Image */}
            <div style={{
              width: 36, height: 36, borderRadius: 8, background: c.white,
              border: `1.5px solid ${c.sand}`, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>{Icons.image(c.inkMuted)}</div>
          </div>
        </div>
      )}
    </div>
  );
};
/* ── Create Node ── */

/* ── Tag Profile ── */

const TagScreen = ({ go }) => {
  const [following, setFollowing] = useState(true);
  const [expanded, setExpanded] = useState(null);

  const tag = {
    name: "agroecologia",
    emoji: "🌱",
    desc: "Práticas de cultivo sustentável, agroflorestas, compostagem e soberania alimentar",
  };

  const sections = [
    {
      key: "pessoas",
      label: "Pessoas",
      icon: "👤",
      relation: "interesse",
      items: [
        { name: "Ana Souza", emoji: "🌻", detail: "planto código e colho feijão", rel: "interesse" },
        { name: "Dani Reis", emoji: "🌿", detail: "criadora da roda Agroecologia", rel: "criadora" },
        { name: "Carlos Lima", emoji: "🌎", detail: "técnico em agrofloresta", rel: "interesse" },
        { name: "Maria Oliveira", emoji: "🍂", detail: "bióloga e permacultora", rel: "interesse" },
        { name: "João Pedro", emoji: "☀️", detail: "agricultor familiar", rel: "mencionou" },
      ],
    },
    {
      key: "atividades",
      label: "Atividades",
      icon: "📅",
      items: [
        { name: "Oficina de compostagem", detail: "Sáb 14h · Galpão", rel: "tema", interested: 28 },
        { name: "Trilha na cachoeira", detail: "Dom 9h · Entrada", rel: "tema", interested: 35 },
        { name: "Horta coletiva — plantio", detail: "Dom 16h · Horta", rel: "relacionada", interested: 12 },
      ],
    },
    {
      key: "rodas",
      label: "Rodas",
      icon: "🔗",
      items: [
        { name: "Agroecologia", emoji: "🌱", detail: "45 pessoas · 22 posts", rel: "tema principal" },
        { name: "Receitas coletivas", emoji: "🍳", detail: "31 pessoas · 9 posts", rel: "relacionada" },
      ],
    },
    {
      key: "registros",
      label: "Registros",
      icon: "📝",
      items: [
        { name: "Ana", txt: "A oficina de compostagem tá demais 🌱", t: "2h", type: "photo" },
        { name: "Carlos", txt: "Feijão com milho e abóbora — a milpa mesoamericana. Funciona muito bem!", t: "5h", type: "note" },
        { name: "Gabi", txt: "E se montássemos sensores de umidade na horta com Arduino?", t: "3h", type: "idea" },
        { name: "Dani", txt: "Receita do fermentado de gengibre que compartilhei na oficina...", t: "ontem", type: "note" },
      ],
    },
    {
      key: "notas",
      label: "Notas",
      icon: "📄",
      items: [
        { name: "Técnicas de compostagem", author: "Dani", t: "2h", rel: "tema" },
        { name: "Consórcio de plantas — milpa", author: "Carlos", t: "5h", rel: "mencionada" },
        { name: "Calendário de plantio — Sul", author: "Gabi", t: "ontem", rel: "tema" },
      ],
    },
    {
      key: "links",
      label: "Links",
      icon: "🔗",
      items: [
        { name: "Agrofloresta Ernst Götsch", url: "ernstgotsch.com", rel: "referência" },
        { name: "Sintropia — documentário", url: "youtube.com", rel: "referência" },
        { name: "Embrapa — Compostagem", url: "embrapa.br", rel: "referência" },
      ],
    },
  ];

  const relColor = (rel) => {
    if (rel === "tema principal" || rel === "tema" || rel === "criadora") return { bg: c.leafBg, fg: c.leaf };
    if (rel === "relacionada" || rel === "referência") return { bg: c.clayLight, fg: c.clay };
    if (rel === "mencionou" || rel === "mencionada") return { bg: c.goldBg, fg: c.gold };
    return { bg: c.sand, fg: c.inkMuted };
  };

  const typeIcon = { photo: "📸", note: "✏️", idea: "💡", question: "❓", tip: "📖" };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <Back go={go} to={S.PERSON} label="Voltar" />

      <div style={{ flex: 1, overflowY: "auto" }}>
        {/* ── Header ── */}
        <div style={{ padding: "6px 24px 14px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 16, flexShrink: 0,
              background: `linear-gradient(135deg, ${c.leafBg}, ${c.bg})`,
              border: `2px solid ${c.leaf}30`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 28,
            }}>{tag.emoji}</div>

            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 2 }}>
                <span style={{
                  fontFamily: mono, fontSize: 9, letterSpacing: 0.8, textTransform: "uppercase",
                  color: c.inkLight, background: c.sand, padding: "2px 7px", borderRadius: 4,
                }}>tópico</span>
              </div>
              <h2 style={{
                margin: "0 0 2px", fontFamily: serif, fontSize: 22, fontWeight: 700,
                color: c.soil, letterSpacing: -0.3,
              }}>{tag.name}</h2>
              <p style={{
                margin: 0, fontFamily: body, fontSize: 12, color: c.inkMuted,
              }}>{sections.reduce((sum, s) => sum + s.items.length, 0)} conexões</p>
            </div>
          </div>

          <p style={{
            margin: "10px 0 0", fontFamily: body, fontSize: 13, color: c.inkSoft,
            lineHeight: 1.5,
          }}>{tag.desc}</p>

          <div onClick={() => setFollowing(!following)} style={{
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            marginTop: 12, padding: "9px 0", borderRadius: 10, cursor: "pointer",
            background: following ? c.leafBg : c.white,
            border: `1.5px solid ${following ? c.leaf + "44" : c.sandMid}`,
            transition: "all 0.2s",
          }}>
            {following
              ? <>{Icons.check(c.leaf)}<span style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.leaf }}>Tenho interesse</span></>
              : <>{Icons.plus(c.inkMuted)}<span style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.inkSoft }}>Tenho interesse</span></>
            }
          </div>
        </div>

        {/* ── Divider ── */}
        <div style={{ height: 6, background: c.sand + "66", margin: "0 0 4px" }} />

        {/* ── Sections ── */}
        <div style={{ padding: "8px 20px 24px" }}>
          {sections.map((section) => {
            const isExpanded = expanded === section.key;
            const previewCount = 3;
            const hasMore = section.items.length > previewCount;
            const visibleItems = isExpanded ? section.items : section.items.slice(0, previewCount);

            return (
              <div key={section.key} style={{ marginBottom: 18 }}>
                {/* Section header */}
                <div style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  marginBottom: 8, padding: "0 2px",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 14 }}>{section.icon}</span>
                    <span style={{
                      fontFamily: body, fontSize: 13, fontWeight: 700, color: c.soil,
                    }}>{section.label}</span>
                    <span style={{
                      fontFamily: mono, fontSize: 10, color: c.inkLight,
                      background: c.sand, padding: "2px 6px", borderRadius: 5,
                    }}>{section.items.length}</span>
                  </div>
                </div>

                {/* Items */}
                {section.key === "pessoas" && visibleItems.map((p, i) => (
                  <div key={i} onClick={() => go(S.PERSON)} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "10px 12px", background: c.white, borderRadius: 12,
                    border: `1px solid ${c.sand}`, marginBottom: 5, cursor: "pointer",
                  }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: "50%", background: c.leafBg,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 18, flexShrink: 0,
                    }}>{p.emoji}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink }}>{p.name}</div>
                      <div style={{
                        fontFamily: body, fontSize: 12, color: c.inkMuted,
                        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                      }}>{p.detail}</div>
                    </div>
                    {p.rel && (() => { const rc = relColor(p.rel); return (
                      <span style={{
                        fontFamily: mono, fontSize: 9, padding: "3px 7px", borderRadius: 5,
                        background: rc.bg, color: rc.fg, flexShrink: 0, fontWeight: 500,
                      }}>{p.rel}</span>
                    );})()}
                    <span style={{ fontSize: 14, color: c.inkLight }}>›</span>
                  </div>
                ))}

                {section.key === "atividades" && visibleItems.map((a, i) => (
                  <div key={i} onClick={() => go(S.ACTIVITY)} style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "10px 12px", background: c.white, borderRadius: 12,
                    border: `1px solid ${c.sand}`, marginBottom: 5, cursor: "pointer",
                  }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 10, background: c.leafBg,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      flexShrink: 0,
                    }}>{Icons.calendar(c.leaf)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink }}>{a.name}</div>
                      <div style={{ fontFamily: body, fontSize: 12, color: c.inkMuted }}>{a.detail}</div>
                    </div>
                    {a.rel && (() => { const rc = relColor(a.rel); return (
                      <span style={{
                        fontFamily: mono, fontSize: 9, padding: "3px 7px", borderRadius: 5,
                        background: rc.bg, color: rc.fg, flexShrink: 0, fontWeight: 500,
                      }}>{a.rel}</span>
                    );})()}
                    <span style={{ fontSize: 14, color: c.inkLight }}>›</span>
                  </div>
                ))}

                {section.key === "rodas" && visibleItems.map((r, i) => (
                  <div key={i} onClick={() => go(S.NODE)} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "10px 12px", background: c.white, borderRadius: 12,
                    border: `1px solid ${c.sand}`, marginBottom: 5, cursor: "pointer",
                  }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 12, background: c.leafBg,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 18, flexShrink: 0,
                    }}>{r.emoji}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink }}>{r.name}</div>
                      <div style={{ fontFamily: body, fontSize: 12, color: c.inkMuted }}>{r.detail}</div>
                    </div>
                    {r.rel && (() => { const rc = relColor(r.rel); return (
                      <span style={{
                        fontFamily: mono, fontSize: 9, padding: "3px 7px", borderRadius: 5,
                        background: rc.bg, color: rc.fg, flexShrink: 0, fontWeight: 500,
                      }}>{r.rel}</span>
                    );})()}
                    <span style={{ fontSize: 14, color: c.inkLight }}>›</span>
                  </div>
                ))}

                {section.key === "registros" && visibleItems.map((p, i) => (
                  <div key={i} onClick={() => go(S.THREAD)} style={{
                    background: c.white, borderRadius: 12, padding: "10px 12px",
                    border: `1px solid ${c.sand}`, marginBottom: 5, cursor: "pointer",
                    borderLeft: `3px solid ${p.type === "idea" ? c.gold : p.type === "photo" ? c.clay : c.inkMuted}`,
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                      <span style={{ fontSize: 12 }}>{typeIcon[p.type] || "📝"}</span>
                      <Avatar size={20} />
                      <span style={{ fontFamily: body, fontSize: 12, fontWeight: 600, color: c.ink }}>{p.name}</span>
                      <span style={{ fontFamily: body, fontSize: 10, color: c.inkLight }}>· {p.t}</span>
                    </div>
                    <p style={{
                      margin: 0, fontFamily: body, fontSize: 13, color: c.ink, lineHeight: 1.45,
                      display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                    }}>{p.txt}</p>
                  </div>
                ))}

                {section.key === "notas" && visibleItems.map((n, i) => (
                  <div key={i} onClick={() => go(S.NOTE_DETAIL)} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "10px 12px", background: c.white, borderRadius: 12,
                    border: `1px solid ${c.sand}`, marginBottom: 5, cursor: "pointer",
                  }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink }}>{n.name}</div>
                      <div style={{
                        fontFamily: body, fontSize: 12, color: c.inkMuted, display: "flex", alignItems: "center", gap: 4,
                      }}>
                        <Avatar size={14} emoji="✏️" />
                        <span>{n.author} · {n.t}</span>
                      </div>
                    </div>
                    {n.rel && (() => { const rc = relColor(n.rel); return (
                      <span style={{
                        fontFamily: mono, fontSize: 9, padding: "3px 7px", borderRadius: 5,
                        background: rc.bg, color: rc.fg, flexShrink: 0, fontWeight: 500,
                      }}>{n.rel}</span>
                    );})()}
                    <span style={{ fontSize: 14, color: c.inkLight }}>›</span>
                  </div>
                ))}

                {section.key === "links" && visibleItems.map((l, i) => (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "10px 12px", background: c.white, borderRadius: 12,
                    border: `1px solid ${c.sand}`, marginBottom: 5,
                  }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 8, background: c.leafBg,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      flexShrink: 0,
                    }}>{Icons.link(c.leaf)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.ink }}>{l.name}</div>
                      <div style={{ fontFamily: mono, fontSize: 10, color: c.leaf }}>{l.url}</div>
                    </div>
                    {l.rel && (() => { const rc = relColor(l.rel); return (
                      <span style={{
                        fontFamily: mono, fontSize: 9, padding: "3px 7px", borderRadius: 5,
                        background: rc.bg, color: rc.fg, flexShrink: 0, fontWeight: 500,
                      }}>{l.rel}</span>
                    );})()}
                  </div>
                ))}

                {/* Expand/collapse */}
                {hasMore && (
                  <div onClick={() => setExpanded(isExpanded ? null : section.key)} style={{
                    textAlign: "center", padding: "8px 0", cursor: "pointer",
                  }}>
                    <span style={{
                      fontFamily: body, fontSize: 12, color: c.leaf, fontWeight: 500,
                    }}>{isExpanded ? "Recolher" : `Ver ${section.items.length - previewCount} mais`}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const CreateNodeScreen = ({ go }) => {
  const [selectedEmoji, setSelectedEmoji] = useState(null);
  const [sections, setSections] = useState({ conversas: true, notas: true, registros: true, links: false, atividades: false });
  const [order, setOrder] = useState(["conversas", "notas", "registros", "links", "atividades"]);

  const emojiOptions = ["🌱", "💻", "🎵", "📸", "🍳", "🔧", "🎨", "📚", "⚡", "🌍", "🧪", "🤝", "♻️", "🏕️", "💡", "🔍"];

  const toggleSection = (key) => setSections(s => ({ ...s, [key]: !s[key] }));

  const moveSection = (id, dir) => {
    setOrder(prev => {
      const idx = prev.indexOf(id);
      const swapIdx = idx + dir;
      if (swapIdx < 0 || swapIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      return next;
    });
  };

  const sectionsMeta = {
    conversas: { icon: Icons.chat, title: "Conversas", desc: "Canal de discussão aberto. Qualquer participante pode postar." },
    notas: { icon: Icons.edit, title: "Notas", desc: "Textos colaborativos. Ideal pra documentar conhecimento." },
    registros: { icon: Icons.board, title: "Registros", desc: "Posts do mural coletivo relacionados automaticamente." },
    links: { icon: Icons.link, title: "Links", desc: "Lista curada de links, referências e recursos externos." },
    atividades: { icon: Icons.calendar, title: "Atividades", desc: "Conecte atividades da agenda a esta roda." },
  };

  const activities = ["Oficina de compostagem", "Hack session: sensores", "Oficina fermentação", "Trilha na cachoeira", "Roda de violão", "Yoga ao nascer do sol"];

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <Back go={go} to={S.REDE} label="Rodas" />

      <div style={{ flex: 1, overflowY: "auto", padding: "4px 20px 16px" }}>
        <h1 style={{
          margin: "0 0 4px", fontFamily: serif, fontSize: 20, fontWeight: 700, color: c.soil,
        }}>Nova roda</h1>
        <p style={{
          margin: "0 0 20px", fontFamily: body, fontSize: 12, color: c.inkMuted,
        }}>Crie um espaço para organizar conversas, links e conteúdo sobre um tema.</p>

        {/* Emoji picker */}
        <div style={{ marginBottom: 20 }}>
          <label style={{
            fontFamily: body, fontSize: 12, fontWeight: 600, color: c.ink,
            display: "block", marginBottom: 8,
          }}>Ícone</label>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {emojiOptions.map((e, i) => (
              <div key={i} onClick={() => setSelectedEmoji(e)} style={{
                width: 40, height: 40, borderRadius: 10, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 20, transition: "all 0.15s",
                background: selectedEmoji === e ? c.leafBg : c.white,
                border: `2px solid ${selectedEmoji === e ? c.leaf : c.sand}`,
              }}>{e}</div>
            ))}
          </div>
        </div>

        {/* Title */}
        <div style={{ marginBottom: 20 }}>
          <label style={{
            fontFamily: body, fontSize: 12, fontWeight: 600, color: c.ink,
            display: "block", marginBottom: 8,
          }}>Nome da roda</label>
          <div style={{
            padding: "12px 16px", background: c.white, borderRadius: 12,
            border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 15,
            color: c.inkLight,
          }}>Ex: Agroecologia, Achados e perdidos...</div>
        </div>

        {/* Description */}
        <div style={{ marginBottom: 24 }}>
          <label style={{
            fontFamily: body, fontSize: 12, fontWeight: 600, color: c.ink,
            display: "block", marginBottom: 8,
          }}>Descrição <span style={{ fontWeight: 400, color: c.inkLight }}>(opcional)</span></label>
          <div style={{
            padding: "12px 16px", background: c.white, borderRadius: 12,
            border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 14,
            color: c.inkLight, minHeight: 60,
          }}>Sobre o que é essa roda?</div>
        </div>

        {/* Sections */}
        <div style={{ marginBottom: 20 }}>
          <label style={{
            fontFamily: body, fontSize: 12, fontWeight: 600, color: c.ink,
            display: "block", marginBottom: 4,
          }}>Seções da roda</label>
          <p style={{
            margin: "0 0 12px", fontFamily: body, fontSize: 11, color: c.inkMuted,
          }}>Escolha o que essa roda vai ter. Você pode mudar depois.</p>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {order.map((id, idx) => {
              const s = sectionsMeta[id];
              const active = sections[id];
              return (
                <div key={id} style={{
                  background: active ? c.leafBg : c.white,
                  borderRadius: 14, padding: "12px 14px",
                  border: `1.5px solid ${active ? c.leaf + "44" : c.sand}`,
                  display: "flex", alignItems: "center", gap: 10,
                  transition: "all 0.15s",
                }}>
                  {/* Reorder arrows */}
                  <div style={{
                    display: "flex", flexDirection: "column", gap: 2,
                    flexShrink: 0, alignItems: "center",
                  }}>
                    <div onClick={() => moveSection(id, -1)} style={{
                      cursor: idx === 0 ? "default" : "pointer",
                      opacity: idx === 0 ? 0.2 : 0.5,
                      fontSize: 11, lineHeight: 1, userSelect: "none",
                      color: c.inkMuted, padding: "2px 4px",
                    }}>▲</div>
                    <div onClick={() => moveSection(id, 1)} style={{
                      cursor: idx === order.length - 1 ? "default" : "pointer",
                      opacity: idx === order.length - 1 ? 0.2 : 0.5,
                      fontSize: 11, lineHeight: 1, userSelect: "none",
                      color: c.inkMuted, padding: "2px 4px",
                    }}>▼</div>
                  </div>

                  {/* Checkbox */}
                  <div onClick={() => toggleSection(id)} style={{
                    width: 22, height: 22, borderRadius: 6, flexShrink: 0,
                    border: `2px solid ${active ? c.leaf : c.sandMid}`,
                    background: active ? c.leaf : "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all 0.15s", cursor: "pointer",
                  }}>
                    {active && Icons.check(c.white)}
                  </div>

                  {/* Title + description (2 lines) */}
                  <div onClick={() => toggleSection(id)} style={{ flex: 1, cursor: "pointer" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {s.icon(active ? c.leaf : c.inkMuted)}
                      <span style={{
                        fontFamily: body, fontSize: 14, fontWeight: 600,
                        color: active ? c.leaf : c.ink,
                      }}>{s.title}</span>
                    </div>
                    <p style={{
                      margin: "3px 0 0", fontFamily: body, fontSize: 11,
                      color: active ? c.inkMuted : c.inkLight, lineHeight: 1.4,
                    }}>{s.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <p style={{
            margin: "8px 0 0", fontFamily: body, fontSize: 11, color: c.inkLight,
            textAlign: "center",
          }}>Use as setas para ordenar. A primeira seção é a aba padrão.</p>
        </div>

        {/* Link activities — only if atividades section is on */}
        {sections.atividades && (
          <div style={{
            marginBottom: 24, padding: "16px", background: c.leafBg,
            borderRadius: 14, border: `1px solid ${c.leaf}22`,
          }}>
            <label style={{
              fontFamily: body, fontSize: 12, fontWeight: 600, color: c.leaf,
              display: "block", marginBottom: 4,
            }}>Conectar atividades da agenda</label>
            <p style={{
              margin: "0 0 12px", fontFamily: body, fontSize: 11, color: c.inkMuted,
            }}>Selecione atividades relacionadas a esta roda. Você pode adicionar mais depois.</p>
            
            {/* Search */}
            <div style={{
              padding: "10px 14px", background: c.white, borderRadius: 10,
              border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 13,
              color: c.inkLight, display: "flex", alignItems: "center", gap: 8,
              marginBottom: 10,
            }}>
              {Icons.search(c.inkLight)}
              <span>Buscar atividade...</span>
            </div>

            {/* Activity list with toggles */}
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {activities.slice(0, 4).map((a, i) => {
                const selected = i < 2;
                return (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "9px 12px", background: c.white, borderRadius: 10,
                    border: `1.5px solid ${selected ? c.leaf + "55" : c.sand}`,
                  }}>
                    <div style={{
                      width: 18, height: 18, borderRadius: 4, flexShrink: 0,
                      border: `2px solid ${selected ? c.leaf : c.sandMid}`,
                      background: selected ? c.leaf : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      {selected && Icons.check(c.white)}
                    </div>
                    <span style={{
                      fontFamily: body, fontSize: 13,
                      color: selected ? c.ink : c.inkMuted,
                      fontWeight: selected ? 500 : 400,
                    }}>{a}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom bar */}
      <div style={{
        padding: "12px 20px 28px", borderTop: `1px solid ${c.sand}`,
        flexShrink: 0, background: c.bg,
        display: "flex", gap: 10,
      }}>
        <div onClick={() => go(S.REDE)} style={{
          flex: 1, padding: "14px", textAlign: "center",
          borderRadius: 12, fontFamily: body, fontSize: 14,
          color: c.inkMuted, cursor: "pointer",
          border: `1.5px solid ${c.sand}`,
        }}>Cancelar</div>
        <div onClick={() => go(S.NODE)} style={{
          flex: 2, padding: "14px", textAlign: "center",
          borderRadius: 12, fontFamily: body, fontSize: 14, fontWeight: 600,
          color: c.bg, background: c.soil, cursor: "pointer",
        }}>Criar roda</div>
      </div>
    </div>
  );
};
/* ── App ── */

export default function App() {
  const [screen, setScreen] = useState(S.ONBOARD);
  const [genteTab, setGenteTab] = useState("people");

  const go = (s) => {
    if (s === S.GENTE_MSGS) { setGenteTab("msgs"); setScreen(S.GENTE); }
    else setScreen(s);
  };

  const hasNav = [S.HOME, S.MURAL, S.REDE, S.GENTE, S.MAP].includes(screen);
  const screens = {
    [S.ONBOARD]: () => <Onboard go={go} />,
    [S.PROFILE]: () => <ProfileScreen go={go} />,
    [S.HOME]: () => <Home go={go} />,
    [S.ACTIVITY]: () => <ActivityScreen go={go} />,
    [S.MURAL]: () => <MuralScreen go={go} />,
    [S.NOTEBOOK]: () => <NotebookScreen go={go} />,
    [S.GENTE]: () => <GenteScreen go={go} subTab={genteTab} setSubTab={setGenteTab} />,
    [S.PERSON]: () => <PersonScreen go={go} />,
    [S.CHAT]: () => <ChatScreen go={go} />,
    [S.THREAD]: () => <ThreadScreen go={go} />,
    [S.REDE]: () => <RedeScreen go={go} />,
    [S.NODE]: () => <NodeScreen go={go} />,
    [S.CREATE_NODE]: () => <CreateNodeScreen go={go} />,
    [S.NOTE_DETAIL]: () => <NoteDetailScreen go={go} />,
    [S.MAP]: () => <MapScreen go={go} />,
    [S.TAG]: () => <TagScreen go={go} />,
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "#2A2520", padding: 24, gap: 48,
    }}>
      <Phone>
        {(screens[screen] || screens[S.HOME])()}
        {hasNav && <Nav active={screen} go={go} />}
      </Phone>

      <div style={{ maxWidth: 260, fontFamily: body, fontSize: 13, lineHeight: 1.8 }}>
        <div style={{
          fontFamily: mono, fontSize: 10, letterSpacing: 3, textTransform: "uppercase",
          color: "rgba(255,255,255,0.25)", marginBottom: 8,
        }}>wireframe v21</div>
        <h2 style={{ fontFamily: serif, color: "rgba(255,255,255,0.85)", fontSize: 20, margin: "0 0 20px" }}>
          LabLab
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {[
            [S.ONBOARD, "Código de convite"],
            [S.PROFILE, "Completar perfil"],
            [S.HOME, "Agenda"],
            [S.ACTIVITY, "Detalhe atividade"],
            [S.MURAL, "Registros"],
            [S.THREAD, "Thread"],
            [S.NOTEBOOK, "Caderno pessoal"],
            [S.GENTE, "Gente — Pessoas"],
            [S.GENTE_MSGS, "Gente — Conversas"],
            [S.PERSON, "Perfil"],
            [S.CHAT, "Conversa"],
            [S.REDE, "Rodas"],
            [S.NODE, "Dentro da roda"],
            [S.CREATE_NODE, "Criar roda"],
            [S.NOTE_DETAIL, "Nota (wiki)"],
            [S.MAP, "Mapa"],
            [S.TAG, "Perfil da tag"],
          ].map(([s, label]) => {
            const on = screen === s || (s === S.GENTE && screen === S.GENTE && genteTab === "people") || (s === S.GENTE_MSGS && screen === S.GENTE && genteTab === "msgs");
            return (
              <div key={s + label} onClick={() => go(s)} style={{
                padding: "6px 14px", borderRadius: 8, cursor: "pointer",
                background: on ? "rgba(255,255,255,0.1)" : "transparent",
                color: on ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.35)",
                fontWeight: on ? 600 : 400, transition: "all 0.15s",
              }}>{label}</div>
            );
          })}
        </div>
        <div style={{
          marginTop: 24, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.08)",
          fontFamily: mono, fontSize: 10, color: "rgba(255,255,255,0.2)", letterSpacing: 0.8,
        }}>tech · agroecologia · cultura hacker</div>
      </div>
    </div>
  );
}
