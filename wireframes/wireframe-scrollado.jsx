import { useState } from "react";

const c = {
  bg: "#F8F5F0", surface: "#FFFFFF", soil: "#3D2E1F", soilMid: "#5C4A37",
  leaf: "#4A7C59", leafSoft: "#6B9E78", leafBg: "#ECF3E8",
  clay: "#C67D4A", clayLight: "#F5E6D8",
  sand: "#EAE4DA", sandMid: "#D8D0C4",
  ink: "#2A2520", inkSoft: "#5A5248", inkMuted: "#8A8278", inkLight: "#BAB4AA",
  white: "#FFFFFF", gold: "#C89B2A", goldBg: "#FDF8EA",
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
  calendar: (co) => <Icon color={co} d="M19 4H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zM16 2v4M8 2v4M3 10h18" size={20} />,
  board: (co) => <Icon color={co} d="M3 3h7v7H3zM14 3h7v4h-7zM14 10h7v7h-7zM3 13h7v4H3z" size={20} />,
  people: (co) => <Icon color={co} d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" size={20} />,
  map: (co) => <Icon color={co} d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4zM8 2v16M16 6v16" size={20} />,
  roda: (co) => <Icon color={co} d="M12 22a10 10 0 100-20 10 10 0 000 20zM12 16a4 4 0 100-8 4 4 0 000 8z" size={20} />,
  book: (co) => <Icon color={co} d="M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" size={18} />,
  eye: (co) => <Icon color={co} d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" size={14} />,
  image: (co) => <Icon color={co} d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 21" size={16} />,
  bulb: (co) => <Icon color={co} d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z" size={16} />,
  edit: (co) => <Icon color={co} d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" size={16} />,
  plus: (co) => <Icon color={co} d="M12 5v14M5 12h14" size={18} />,
  send: (co) => <Icon color={co} d="M22 2L11 13M22 2l-7 20-4-9-9-4z" size={18} />,
  filter: (co) => <Icon color={co} d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" size={16} />,
};

const Avatar = ({ size = 32 }) => (
  <div style={{
    width: size, height: size, borderRadius: "50%", background: c.leafBg,
    border: `1.5px solid ${c.sand}`, flexShrink: 0,
  }} />
);

/* ── Shared Nav ── */
const Nav = ({ visible = true }) => {
  const tabs = [
    { icon: Icons.roda, label: "Rodas" },
    { icon: Icons.board, label: "Registros", active: true },
    { icon: Icons.calendar, label: "Agenda" },
    { icon: Icons.people, label: "Gente" },
    { icon: Icons.map, label: "Mapa" },
  ];
  return (
    <div style={{
      height: 72, background: c.white, borderTop: `1px solid ${c.sand}`,
      display: "flex", alignItems: "flex-start", justifyContent: "space-around",
      paddingTop: 10, flexShrink: 0,
      transition: "all 0.3s ease",
      transform: visible ? "translateY(0)" : "translateY(100%)",
      opacity: visible ? 1 : 0,
      position: visible ? "relative" : "absolute",
      bottom: 0, left: 0, right: 0,
    }}>
      {tabs.map((t, i) => (
        <div key={i} style={{
          display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
          padding: "2px 10px",
        }}>
          {t.icon(t.active ? c.soil : c.inkLight)}
          <span style={{
            fontFamily: body, fontSize: 10, fontWeight: t.active ? 700 : 400,
            color: t.active ? c.soil : c.inkLight,
          }}>{t.label}</span>
        </div>
      ))}
    </div>
  );
};

/* ── Post Card ── */
const PostCard = ({ who, t, txt, type, replies, activity }) => {
  const typeConfig = {
    note: { icon: Icons.edit, color: c.inkMuted, label: "nota" },
    photo: { icon: Icons.image, color: c.clay, label: "foto" },
    idea: { icon: Icons.bulb, color: c.gold, label: "ideia" },
  };
  const tp = typeConfig[type];
  return (
    <div style={{
      background: c.white, borderRadius: 14, padding: "14px 16px",
      border: `1.5px solid ${c.sand}`, marginBottom: 8,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <Avatar size={32} />
        <div style={{ flex: 1 }}>
          <span style={{ fontFamily: body, fontSize: 14, fontWeight: 700, color: c.ink }}>{who}</span>
          <span style={{ fontFamily: body, fontSize: 12, color: c.inkLight, marginLeft: 8 }}>{t}</span>
        </div>
        {tp && (
          <div style={{
            display: "flex", alignItems: "center", gap: 4,
            padding: "3px 10px", borderRadius: 8, background: tp.color + "15",
          }}>
            {tp.icon(tp.color)}
            <span style={{ fontFamily: body, fontSize: 11, color: tp.color, fontWeight: 500 }}>{tp.label}</span>
          </div>
        )}
      </div>
      <p style={{ margin: "0 0 10px", fontFamily: body, fontSize: 15, color: c.ink, lineHeight: 1.6 }}>{txt}</p>
      {type === "photo" && (
        <div style={{
          height: 120, borderRadius: 10, background: `linear-gradient(135deg, ${c.leafBg}, ${c.clayLight})`,
          marginBottom: 10, display: "flex", alignItems: "center", justifyContent: "center",
        }}>{Icons.image(c.inkLight)}</div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {activity && (
          <span style={{
            fontFamily: body, fontSize: 11, color: c.leaf, fontWeight: 500,
            padding: "3px 10px", background: c.leafBg, borderRadius: 6,
          }}>{activity}</span>
        )}
        {!activity && <span />}
        <span style={{ fontFamily: body, fontSize: 12, color: c.inkMuted }}>
          {replies} resposta{replies !== 1 ? "s" : ""}
        </span>
      </div>
    </div>
  );
};

const posts = [
  { who: "Ana", t: "2h", txt: "A oficina de compostagem tá demais! Aprendendo muito sobre bokashi 🌱", type: "photo", replies: 5, activity: "Oficina compostagem" },
  { who: "Carlos", t: "3h", txt: "E se montássemos sensores de umidade na horta com Arduino? Daria pra integrar com o sistema de irrigação 💡", type: "idea", replies: 8, activity: "Hack session" },
  { who: "Dani", t: "4h", txt: "Receita do fermentado de gengibre: 1L de água, 2 colheres de açúcar mascavo, gengibre ralado fresco.", type: "note", replies: 4, activity: "Oficina fermentação" },
  { who: "Gabi", t: "5h", txt: "A roda de violão ontem foi incrível. Já combinamos a próxima pra terça 🎵", type: "note", replies: 12, activity: null },
];

/* ════════════════════════════════════════════
   PHONE FRAME
   ════════════════════════════════════════════ */

const Phone = ({ children, label }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
    <div style={{
      fontFamily: mono, fontSize: 11, letterSpacing: 1, color: c.inkMuted,
      textTransform: "uppercase", fontWeight: 700,
    }}>{label}</div>
    <div style={{
      width: 375, height: 780, borderRadius: 44, background: "#1a1714",
      padding: 8, boxShadow: "0 30px 80px rgba(0,0,0,0.35)",
    }}>
      <div style={{
        width: "100%", height: "100%", borderRadius: 36, background: c.bg,
        overflow: "hidden", display: "flex", flexDirection: "column",
        position: "relative",
      }}>
        <div style={{ height: 50, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <div style={{ width: 100, height: 4, borderRadius: 2, background: c.sandMid }} />
        </div>
        {children}
      </div>
    </div>
  </div>
);

/* ════════════════════════════════════════════
   STATE: NORMAL (initial load)
   ════════════════════════════════════════════ */

const NormalState = () => (
  <Phone label="Estado inicial">
    {/* Full header */}
    <div style={{ padding: "0 24px 6px", flexShrink: 0 }}>
      <h1 style={{ margin: 0, fontFamily: serif, fontSize: 22, fontWeight: 700, color: c.soil }}>Registros</h1>
      <p style={{ margin: "2px 0 0", fontFamily: body, fontSize: 12, color: c.inkMuted }}>Diário coletivo do acampamento</p>
    </div>

    {/* Caderno link */}
    <div style={{ padding: "0 20px 10px", flexShrink: 0 }}>
      <div style={{
        display: "flex", alignItems: "center", gap: 10,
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

    {/* Composer inline */}
    <div style={{ padding: "0 20px 10px", flexShrink: 0 }}>
      <div style={{
        background: c.white, borderRadius: 14,
        border: `1.5px solid ${c.sand}`, padding: "12px 16px",
      }}>
        <div style={{
          fontFamily: body, fontSize: 14, color: c.inkLight,
        }}>Registrar algo no mural coletivo...</div>
      </div>
    </div>

    {/* Day label */}
    <div style={{ padding: "4px 20px 8px", flexShrink: 0 }}>
      <span style={{
        fontFamily: mono, fontSize: 10, letterSpacing: 1.5, color: c.inkLight,
        textTransform: "uppercase",
      }}>Hoje — Sábado</span>
    </div>

    {/* Posts */}
    <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 8px" }}>
      {posts.map((p, i) => <PostCard key={i} {...p} />)}
    </div>

    {/* Navbar visible */}
    <Nav visible={true} />
  </Phone>
);

/* ════════════════════════════════════════════
   STATE: SCROLLED (user scrolled down)
   ════════════════════════════════════════════ */

const ScrolledState = () => (
  <Phone label="Após scrollar ↓">
    {/* Collapsed header — compact single line */}
    <div style={{
      padding: "8px 24px", flexShrink: 0,
      borderBottom: `1px solid ${c.sand}`,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      background: c.bg,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <h1 style={{
          margin: 0, fontFamily: serif, fontSize: 16, fontWeight: 700, color: c.soil,
        }}>Registros</h1>
        <span style={{ fontFamily: body, fontSize: 11, color: c.inkMuted }}>Diário coletivo</span>
      </div>
      <div style={{
        display: "flex", alignItems: "center", gap: 4,
        padding: "4px 10px", background: c.sand, borderRadius: 8,
      }}>
        {Icons.filter(c.inkMuted)}
      </div>
    </div>

    {/* Caderno + Composer hidden — posts start immediately */}
    {/* Day label */}
    <div style={{ padding: "10px 20px 8px", flexShrink: 0 }}>
      <span style={{
        fontFamily: mono, fontSize: 10, letterSpacing: 1.5, color: c.inkLight,
        textTransform: "uppercase",
      }}>Hoje — Sábado</span>
    </div>

    {/* Posts — more visible now */}
    <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 8px" }}>
      {posts.map((p, i) => <PostCard key={i} {...p} />)}

      {/* Older day */}
      <div style={{ padding: "12px 0 8px" }}>
        <span style={{
          fontFamily: mono, fontSize: 10, letterSpacing: 1.5, color: c.inkLight,
          textTransform: "uppercase",
        }}>Ontem — Sexta</span>
      </div>
      <PostCard who="Felipe" t="ontem" txt="Compilei as técnicas de compostagem que discutimos. Vermicompostagem, termofílica e bokashi — vou colocar nos links da roda." type="note" replies={3} activity="Oficina compostagem" />
    </div>

    {/* FAB — floating compose button */}
    <div style={{
      position: "absolute", bottom: 24, right: 24,
      width: 56, height: 56, borderRadius: "50%",
      background: c.soil, display: "flex", alignItems: "center", justifyContent: "center",
      boxShadow: "0 4px 20px rgba(61,46,31,0.35)",
      cursor: "pointer",
    }}>
      {Icons.edit("#F5F0EA")}
    </div>

    {/* Navbar hidden */}
    <Nav visible={false} />
  </Phone>
);

/* ════════════════════════════════════════════
   AGENDA comparison
   ════════════════════════════════════════════ */

const AgendaNormal = () => (
  <Phone label="Agenda — inicial">
    {/* Full header */}
    <div style={{ padding: "0 24px 4px", flexShrink: 0 }}>
      <h1 style={{ margin: 0, fontFamily: serif, fontSize: 22, fontWeight: 700, color: c.soil }}>Agenda</h1>
      <p style={{ margin: "2px 0 0", fontFamily: body, fontSize: 12, color: c.inkMuted }}>Sábado, 15 de março</p>
    </div>

    {/* My agenda toggle + filters */}
    <div style={{ padding: "6px 20px 8px", display: "flex", gap: 8, flexShrink: 0 }}>
      <div style={{
        padding: "6px 14px", borderRadius: 20, background: c.soil,
        fontFamily: body, fontSize: 12, fontWeight: 600, color: c.white,
      }}>Minha agenda</div>
      <div style={{
        padding: "6px 14px", borderRadius: 20, border: `1.5px solid ${c.sandMid}`,
        fontFamily: body, fontSize: 12, color: c.inkMuted,
      }}>Local ▾</div>
    </div>

    {/* Day pills */}
    <div style={{ padding: "4px 20px 10px", display: "flex", gap: 6, flexShrink: 0 }}>
      {["Sex", "Sáb", "Dom", "Seg"].map((d, i) => (
        <div key={i} style={{
          padding: "8px 16px", borderRadius: 10,
          background: i === 1 ? c.soil : c.white,
          color: i === 1 ? c.white : c.inkMuted,
          border: i === 1 ? "none" : `1.5px solid ${c.sand}`,
          fontFamily: body, fontSize: 13, fontWeight: i === 1 ? 700 : 400,
        }}>{d}</div>
      ))}
    </div>

    {/* Next up card */}
    <div style={{ padding: "0 20px 10px", flexShrink: 0 }}>
      <div style={{
        padding: "14px 16px", borderRadius: 14,
        background: `linear-gradient(135deg, ${c.soil}, ${c.soilMid})`,
      }}>
        <div style={{
          fontFamily: mono, fontSize: 9, color: "rgba(255,255,255,0.5)",
          letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 6,
        }}>Próxima na sua agenda</div>
        <div style={{ fontFamily: body, fontSize: 15, fontWeight: 700, color: "#F5F0EA" }}>
          Oficina de compostagem
        </div>
        <div style={{ fontFamily: body, fontSize: 12, color: "rgba(255,255,255,0.6)", marginTop: 4 }}>
          14:00 · Galpão · em 45min
        </div>
      </div>
    </div>

    {/* Activities */}
    <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 8px" }}>
      {[
        { time: "07:00", title: "Yoga ao nascer do sol", loc: "Gramado", n: 12, st: "past" },
        { time: "09:30", title: "Café coletivo", loc: "Cozinha", n: 45, st: "past" },
        { time: "14:00", title: "Oficina de compostagem", loc: "Galpão", n: 28, st: "now" },
        { time: "16:00", title: "Hack session: sensores", loc: "Galpão", n: 15, st: "future" },
      ].map((a, i) => (
        <div key={i} style={{
          display: "flex", gap: 14, marginBottom: 4, padding: "12px 0",
          borderBottom: `1px solid ${c.sand}`,
          opacity: a.st === "past" ? 0.5 : 1,
        }}>
          <div style={{
            fontFamily: mono, fontSize: 13, fontWeight: 600,
            color: a.st === "now" ? c.leaf : c.inkMuted, width: 50, flexShrink: 0,
            paddingTop: 2,
          }}>{a.time}</div>
          <div style={{ flex: 1 }}>
            <div style={{
              fontFamily: body, fontSize: 15, fontWeight: 600,
              color: a.st === "past" ? c.inkMuted : c.ink,
            }}>{a.title}</div>
            <div style={{
              fontFamily: body, fontSize: 12, color: c.inkLight, marginTop: 3,
            }}>{a.loc} · {a.n} interessados</div>
          </div>
          {a.st === "now" && (
            <div style={{
              padding: "3px 8px", background: c.leafBg, borderRadius: 6,
              fontFamily: mono, fontSize: 9, color: c.leaf, fontWeight: 700,
              alignSelf: "center", letterSpacing: 0.5,
            }}>AGORA</div>
          )}
        </div>
      ))}
    </div>

    <Nav visible={true} />
  </Phone>
);

const AgendaScrolled = () => (
  <Phone label="Agenda — scrollado ↓">
    {/* Collapsed header */}
    <div style={{
      padding: "8px 24px", flexShrink: 0,
      borderBottom: `1px solid ${c.sand}`,
      display: "flex", alignItems: "center", justifyContent: "space-between",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <h1 style={{ margin: 0, fontFamily: serif, fontSize: 16, fontWeight: 700, color: c.soil }}>Agenda</h1>
        <span style={{ fontFamily: body, fontSize: 11, color: c.inkMuted }}>Sábado</span>
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <div style={{
          padding: "4px 10px", borderRadius: 14, background: c.soil,
          fontFamily: body, fontSize: 11, fontWeight: 600, color: c.white,
        }}>Minha</div>
        <div style={{
          padding: "4px 10px", borderRadius: 14, background: c.sand,
          fontFamily: body, fontSize: 11, color: c.inkMuted,
        }}>Local ▾</div>
      </div>
    </div>

    {/* Day pills sticky compact */}
    <div style={{ padding: "8px 20px", display: "flex", gap: 6, flexShrink: 0 }}>
      {["Sex", "Sáb", "Dom", "Seg"].map((d, i) => (
        <div key={i} style={{
          padding: "6px 14px", borderRadius: 8,
          background: i === 1 ? c.soil : "transparent",
          color: i === 1 ? c.white : c.inkMuted,
          fontFamily: body, fontSize: 12, fontWeight: i === 1 ? 700 : 400,
        }}>{d}</div>
      ))}
    </div>

    {/* Activities start immediately — no "next up" card */}
    <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 8px" }}>
      {[
        { time: "14:00", title: "Oficina de compostagem", loc: "Galpão", n: 28, st: "now" },
        { time: "16:00", title: "Hack session: sensores", loc: "Galpão", n: 15, st: "future" },
        { time: "18:30", title: "Roda de violão", loc: "Fogueira", n: 22, st: "future" },
        { time: "20:00", title: "Jantar coletivo", loc: "Cozinha", n: 80, st: "future" },
        { time: "21:30", title: "Projeção documentário", loc: "Galpão", n: 35, st: "future" },
      ].map((a, i) => (
        <div key={i} style={{
          display: "flex", gap: 14, marginBottom: 4, padding: "12px 0",
          borderBottom: `1px solid ${c.sand}`,
        }}>
          <div style={{
            fontFamily: mono, fontSize: 13, fontWeight: 600,
            color: a.st === "now" ? c.leaf : c.inkMuted, width: 50, flexShrink: 0,
            paddingTop: 2,
          }}>{a.time}</div>
          <div style={{ flex: 1 }}>
            <div style={{
              fontFamily: body, fontSize: 15, fontWeight: 600, color: c.ink,
            }}>{a.title}</div>
            <div style={{
              fontFamily: body, fontSize: 12, color: c.inkLight, marginTop: 3,
            }}>{a.loc} · {a.n} interessados</div>
          </div>
          {a.st === "now" && (
            <div style={{
              padding: "3px 8px", background: c.leafBg, borderRadius: 6,
              fontFamily: mono, fontSize: 9, color: c.leaf, fontWeight: 700,
              alignSelf: "center", letterSpacing: 0.5,
            }}>AGORA</div>
          )}
        </div>
      ))}
    </div>

    <Nav visible={false} />
  </Phone>
);

/* ════════════════════════════════════════════
   GAIN ANNOTATION
   ════════════════════════════════════════════ */

const Annotation = ({ top, label, gain }) => (
  <div style={{
    position: "absolute", top, right: -160, width: 140,
    display: "flex", alignItems: "center", gap: 8,
  }}>
    <div style={{ width: 30, height: 2, background: c.clay }} />
    <div>
      <div style={{ fontFamily: body, fontSize: 11, color: c.clay, fontWeight: 700 }}>+{gain}px</div>
      <div style={{ fontFamily: body, fontSize: 10, color: c.inkMuted }}>{label}</div>
    </div>
  </div>
);

/* ════════════════════════════════════════════
   MAIN EXPORT
   ════════════════════════════════════════════ */

export default function ScrollDemo() {
  const [view, setView] = useState("registros");

  return (
    <div style={{
      minHeight: "100vh", background: "#1a1714",
      padding: "40px 20px 60px",
      display: "flex", flexDirection: "column", alignItems: "center", gap: 20,
    }}>
      <div style={{ textAlign: "center", marginBottom: 10 }}>
        <h1 style={{ fontFamily: serif, color: "#F5F0EA", fontSize: 24, margin: "0 0 6px" }}>
          Scroll Behavior Demo
        </h1>
        <p style={{ fontFamily: body, color: c.inkMuted, fontSize: 14, margin: 0 }}>
          Como a tela ganha espaço vertical ao scrollar
        </p>
      </div>

      {/* Toggle */}
      <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.08)", borderRadius: 12, padding: 4 }}>
        {["registros", "agenda"].map(v => (
          <div key={v} onClick={() => setView(v)} style={{
            padding: "8px 20px", borderRadius: 10, cursor: "pointer",
            fontFamily: body, fontSize: 13, fontWeight: 600,
            background: view === v ? c.soil : "transparent",
            color: view === v ? "#F5F0EA" : c.inkMuted,
          }}>{v === "registros" ? "Registros" : "Agenda"}</div>
        ))}
      </div>

      {/* Side by side */}
      <div style={{
        display: "flex", gap: 60, alignItems: "flex-start",
        flexWrap: "wrap", justifyContent: "center",
      }}>
        {view === "registros" ? (
          <>
            <NormalState />
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <ScrolledState />
              <div style={{
                marginTop: 16, padding: "16px 24px", background: "rgba(255,255,255,0.05)",
                borderRadius: 14, maxWidth: 375,
              }}>
                <div style={{ fontFamily: body, fontSize: 13, fontWeight: 700, color: "#F5F0EA", marginBottom: 10 }}>
                  O que muda ao scrollar ↓
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[
                    { label: "Header colapsa", desc: "Título grande → linha compacta", gain: "+40px" },
                    { label: "Caderno esconde", desc: "Banner some, acessível pelo header", gain: "+48px" },
                    { label: "Composer → FAB", desc: "Input vira botão flutuante", gain: "+52px" },
                    { label: "Navbar esconde", desc: "Reaparece ao scrollar ↑", gain: "+72px" },
                  ].map((item, i) => (
                    <div key={i} style={{
                      display: "flex", alignItems: "center", gap: 10,
                    }}>
                      <span style={{
                        fontFamily: mono, fontSize: 11, fontWeight: 700, color: c.leaf,
                        width: 46, textAlign: "right",
                      }}>{item.gain}</span>
                      <div>
                        <div style={{ fontFamily: body, fontSize: 12, fontWeight: 600, color: "#F5F0EA" }}>{item.label}</div>
                        <div style={{ fontFamily: body, fontSize: 11, color: c.inkMuted }}>{item.desc}</div>
                      </div>
                    </div>
                  ))}
                  <div style={{
                    marginTop: 8, padding: "8px 12px", background: c.leaf + "22", borderRadius: 8,
                    display: "flex", alignItems: "center", gap: 8,
                  }}>
                    <span style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: c.leaf }}>≈ 212px</span>
                    <span style={{ fontFamily: body, fontSize: 12, color: c.leafSoft }}>de conteúdo extra visível</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <AgendaNormal />
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <AgendaScrolled />
              <div style={{
                marginTop: 16, padding: "16px 24px", background: "rgba(255,255,255,0.05)",
                borderRadius: 14, maxWidth: 375,
              }}>
                <div style={{ fontFamily: body, fontSize: 13, fontWeight: 700, color: "#F5F0EA", marginBottom: 10 }}>
                  O que muda ao scrollar ↓
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[
                    { label: "Header + filtros colapsam", desc: "Tudo em 1 linha compacta", gain: "+44px" },
                    { label: "Day pills compactos", desc: "Sem bordas, menos padding", gain: "+12px" },
                    { label: "Card 'Próxima' some", desc: "Já passou, foco no restante", gain: "+72px" },
                    { label: "Navbar esconde", desc: "Reaparece ao scrollar ↑", gain: "+72px" },
                  ].map((item, i) => (
                    <div key={i} style={{
                      display: "flex", alignItems: "center", gap: 10,
                    }}>
                      <span style={{
                        fontFamily: mono, fontSize: 11, fontWeight: 700, color: c.leaf,
                        width: 46, textAlign: "right",
                      }}>{item.gain}</span>
                      <div>
                        <div style={{ fontFamily: body, fontSize: 12, fontWeight: 600, color: "#F5F0EA" }}>{item.label}</div>
                        <div style={{ fontFamily: body, fontSize: 11, color: c.inkMuted }}>{item.desc}</div>
                      </div>
                    </div>
                  ))}
                  <div style={{
                    marginTop: 8, padding: "8px 12px", background: c.leaf + "22", borderRadius: 8,
                    display: "flex", alignItems: "center", gap: 8,
                  }}>
                    <span style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: c.leaf }}>≈ 200px</span>
                    <span style={{ fontFamily: body, fontSize: 12, color: c.leafSoft }}>de conteúdo extra visível</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
