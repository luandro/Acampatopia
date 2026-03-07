import { useState } from "react";

/*
  Agenda List — 5 Variantes de Design

  Cada versao mostra: DayPills + FilterRow + lista de atividades
  com dados iguais pra facilitar comparacao.

  V1 — Timeline (atual, refinado)
  V2 — Cards Limpos (sem timeline, card-based)
  V3 — Tabela Compacta (density-first)
  V4 — Blocos de Tempo (agrupados por faixa horaria)
  V5 — Tiras Laterais (color-coded, editorial)
*/

/* ══ Tokens ══ */
const c = {
  bg: "#F8F5F0", white: "#FFFFFF",
  soil: "#3D2E1F", soilMid: "#5C4A37",
  leaf: "#4A7C59", leafSoft: "#6B9E78", leafBg: "#ECF3E8",
  clay: "#C67D4A", clayLight: "#F5E6D8",
  sand: "#EAE4DA", sandMid: "#D8D0C4",
  ink: "#2A2520", inkSoft: "#5A5248", inkMuted: "#8A8278", inkLight: "#BAB4AA",
  red: "#BF4E3A", redBg: "#FEF0EC",
  gold: "#C89B2A", goldBg: "#FDF8EA",
  blue: "#5B7FA6", blueBg: "#EDF2F7",
  purple: "#8B6E99", purpleBg: "rgba(139,110,153,0.15)",
};
const mono = `'SF Mono', 'Cascadia Code', 'Courier New', monospace`;
const body = `-apple-system, 'Segoe UI', system-ui, sans-serif`;

/* ══ Dados compartilhados ══ */
const DAYS = [
  { num: "03", short: "seg", key: "seg" },
  { num: "04", short: "ter", key: "ter" },
  { num: "05", short: "qua", key: "qua" },
  { num: "06", short: "qui", key: "qui", isToday: true },
  { num: "07", short: "sex", key: "sex" },
  { num: "08", short: "sab", key: "sab" },
  { num: "09", short: "dom", key: "dom" },
];

const ACTIVITIES = [
  { id: 1, time: "07:30", title: "Cafe Coletivo", space: "Cozinha", status: "past", interest: 0, isMine: false },
  { id: 2, time: "09:00", title: "Circulo de Abertura", space: "Varanda", status: "past", interest: 8, isMine: true },
  { id: 3, time: "10:30", title: "Oficina de Barro", space: "Atelie", status: "now", interest: 12, isMine: true },
  { id: 4, time: "10:30", title: "Roda de Leitura", space: "Biblioteca", status: "now", interest: 5, isMine: false },
  { id: 5, time: "12:00", title: "Almoco", space: "Refeitorio", status: "upcoming", interest: 0, isMine: false },
  { id: 6, time: "14:00", title: "Roda de Escuta", space: "Sala Ipe", status: "upcoming", interest: 7, isMine: true },
  { id: 7, time: "15:30", title: "Yoga no Jardim", space: "Jardim", status: "upcoming", interest: 15, isMine: false },
  { id: 8, time: "17:00", title: "Oficina de Argila", space: "Atelie", status: "upcoming", interest: 4, isMine: true },
  { id: 9, time: "19:00", title: "Fogueira & Violao", space: "Terreiro", status: "upcoming", interest: 22, isMine: true },
];

/* ══ Icones SVG inline ══ */
const ChevDown = ({ color = c.inkLight, size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
);
const CheckIcon = ({ color = c.leaf, size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
);
const PinIcon = ({ color = c.inkLight, size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0zM12 13a3 3 0 100-6 3 3 0 000 6z" /></svg>
);
const PeopleIcon = ({ color = c.inkMuted, size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z" /></svg>
);
const ClockIcon = ({ color = c.inkMuted, size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2" /></svg>
);

/* ══ Shared: Phone frame ══ */
const Phone = ({ children, label }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
    <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.5)", letterSpacing: 1.5, textTransform: "uppercase" }}>{label}</span>
    <div style={{
      width: 375, height: 760, borderRadius: 40, background: "#1a1714",
      padding: 7, boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
    }}>
      <div style={{
        width: "100%", height: "100%", borderRadius: 34, background: c.bg,
        overflow: "hidden", display: "flex", flexDirection: "column",
      }}>
        {/* Notch */}
        <div style={{ height: 48, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <div style={{ width: 120, height: 28, background: "#1a1714", borderRadius: 14 }} />
        </div>
        {children}
        {/* Nav */}
        <div style={{
          height: 52, borderTop: `1px solid ${c.sand}`, display: "flex",
          alignItems: "center", justifyContent: "space-around", flexShrink: 0,
          background: c.bg,
        }}>
          {["Agenda", "Caderno", "Gente", "Rodas"].map((t, i) => (
            <span key={t} style={{
              fontFamily: mono, fontSize: 9, fontWeight: i === 0 ? 700 : 500,
              color: i === 0 ? c.soil : c.inkLight, letterSpacing: 0.5,
              textTransform: "uppercase",
            }}>{t}</span>
          ))}
        </div>
      </div>
    </div>
  </div>
);

/* ══ Shared: TopBar ══ */
const TopBar = () => (
  <div style={{ padding: "1px 24px 12px", flexShrink: 0 }}>
    <div style={{ fontFamily: body, fontSize: 24, fontWeight: 700, color: c.ink, lineHeight: 1.15 }}>Agenda</div>
    <div style={{ fontFamily: mono, fontSize: 12, color: c.inkMuted, marginTop: 2 }}>Quinta-feira, 6 de marco</div>
  </div>
);

/* ══ Shared: DayPills ══ */
const DayPills = ({ selected, onSelect }) => (
  <div style={{ margin: "0 20px 10px" }}>
    <div style={{ display: "flex", background: c.sand, borderRadius: 10, padding: 3, position: "relative" }}>
      {DAYS.map(d => {
        const isActive = d.key === selected;
        return (
          <button key={d.key} onClick={() => onSelect(d.key)} style={{
            flex: 1, padding: "7px 0", border: "none", borderRadius: 8, cursor: "pointer",
            background: isActive ? c.clayLight : "transparent",
            position: "relative", display: "flex", alignItems: "center", justifyContent: "center",
            ...(isActive ? { border: `1.5px solid rgba(198,125,74,0.25)` } : { border: "1.5px solid transparent" }),
          }}>
            <span style={{
              fontFamily: body, fontSize: 14, lineHeight: 1, fontWeight: isActive || d.isToday ? 700 : 500,
              color: isActive ? c.clay : d.isToday ? c.soil : c.inkMuted,
            }}>{d.num}</span>
            {d.isToday && (
              <span style={{
                width: 12, height: 2, borderRadius: 1, position: "absolute", bottom: 3,
                background: isActive ? c.clay : c.leafSoft,
              }} />
            )}
          </button>
        );
      })}
    </div>
    <div style={{ display: "flex", marginTop: 5 }}>
      {DAYS.map(d => (
        <span key={d.key} style={{
          flex: 1, textAlign: "center", fontFamily: mono, fontSize: 10, letterSpacing: 0.5,
          textTransform: "uppercase",
          color: d.key === selected || d.isToday ? c.soilMid : c.inkLight,
          fontWeight: d.key === selected || d.isToday ? 600 : 400,
        }}>{d.short}</span>
      ))}
    </div>
  </div>
);

/* ══ Shared: FilterRow ══ */
const FilterRow = ({ compact = false }) => (
  <div style={{ display: "flex", alignItems: "center", gap: compact ? 6 : 8, padding: compact ? "0 20px 6px" : "0 20px 8px", flexShrink: 0 }}>
    <div style={{
      padding: compact ? "4px 10px" : "5px 12px", borderRadius: 9999, display: "flex", alignItems: "center", gap: 5,
      background: c.leafBg, border: `1.5px solid ${c.leaf}`,
    }}>
      <CheckIcon color={c.leaf} size={14} />
      <span style={{ fontFamily: body, fontSize: compact ? 11 : 12, color: c.leaf, fontWeight: 600 }}>Minha agenda</span>
    </div>
    <div style={{
      padding: compact ? "4px 10px" : "5px 12px", borderRadius: 9999, display: "flex", alignItems: "center", gap: 5,
      background: "transparent", border: `1.5px solid ${c.sandMid}`,
    }}>
      <PinIcon color={c.inkLight} size={14} />
      <span style={{ fontFamily: body, fontSize: compact ? 11 : 12, color: c.inkMuted }}>Espaco</span>
    </div>
  </div>
);

/* ══ Shared: NowBanner ══ */
const NowBanner = () => (
  <div style={{
    margin: "0 20px 8px", background: c.redBg, borderRadius: 10,
    border: "1px solid rgba(191,78,58,0.13)", padding: "8px 14px",
    display: "flex", alignItems: "center", gap: 8,
  }}>
    <span style={{ width: 7, height: 7, borderRadius: "50%", background: c.red, boxShadow: `0 0 6px rgba(191,78,58,0.33)`, flexShrink: 0 }} />
    <span style={{ fontFamily: body, fontSize: 13, fontWeight: 700, color: c.red, flexShrink: 0 }}>Agora:</span>
    <span style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.ink, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Oficina de Barro</span>
    <span style={{ fontFamily: mono, fontSize: 10, color: c.red, fontWeight: 600, background: "rgba(191,78,58,0.08)", padding: "2px 7px", borderRadius: 6 }}>+1</span>
    <ChevDown color={c.red} />
  </div>
);


/* ════════════════════════════════════════════════════════════
   V1 — TIMELINE (versao atual, refinada)
   Linha vertical + dot + card branco a direita
   ════════════════════════════════════════════════════════════ */

const V1Card = ({ act, isLast }) => {
  const isPast = act.status === "past";
  const isNow = act.status === "now";
  return (
    <div style={{ display: "flex", gap: 12, marginBottom: 2, opacity: isPast ? 0.35 : 1 }}>
      {/* Time */}
      <div style={{ width: 48, paddingTop: 14, textAlign: "right", flexShrink: 0 }}>
        <span style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: isNow ? c.red : c.soil }}>{act.time}</span>
      </div>
      {/* Line */}
      <div style={{ width: 12, display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, paddingTop: 16 }}>
        <div style={{
          width: isNow ? 10 : 7, height: isNow ? 10 : 7, borderRadius: "50%", flexShrink: 0,
          background: isNow ? c.red : act.isMine ? c.leaf : c.sandMid,
          ...(isNow ? { boxShadow: `0 0 0 3px ${c.redBg}` } : {}),
        }} />
        {!isLast && <div style={{ width: 1.5, flex: 1, background: c.sand, marginTop: 3 }} />}
      </div>
      {/* Card */}
      <div style={{
        flex: 1, padding: "12px 16px", marginBottom: 6, borderRadius: 12,
        background: isNow ? c.redBg : c.white,
        border: isNow ? `1.5px solid ${c.red}` : `1px solid ${c.sand}`,
      }}>
        {isNow && (
          <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: c.red, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 4 }}>
            ● acontecendo agora
          </div>
        )}
        <div style={{ fontFamily: body, fontSize: 15, fontWeight: 600, color: c.ink, lineHeight: 1.35, marginBottom: 3 }}>{act.title}</div>
        <div style={{ fontFamily: body, fontSize: 12, color: c.inkMuted }}>
          {act.space}
          {act.interest > 0 && <span style={{ color: c.inkLight }}> · {act.interest} interessados</span>}
        </div>
        {act.isMine && !isPast && (
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 4, marginTop: 6,
            padding: "2px 8px", background: c.leafBg, borderRadius: 6,
            fontFamily: body, fontSize: 10, color: c.leaf, fontWeight: 600,
          }}>
            <CheckIcon /> Tenho interesse
          </div>
        )}
      </div>
    </div>
  );
};

const Version1 = () => {
  const [day, setDay] = useState("qui");
  return (
    <Phone label="V1 — Timeline (atual)">
      <TopBar />
      <NowBanner />
      <DayPills selected={day} onSelect={setDay} />
      <FilterRow />
      <div style={{ flex: 1, overflow: "auto", padding: "10px 20px 16px" }}>
        {ACTIVITIES.map((a, i) => <V1Card key={a.id} act={a} isLast={i === ACTIVITIES.length - 1} />)}
      </div>
    </Phone>
  );
};


/* ════════════════════════════════════════════════════════════
   V2 — CARDS LIMPOS
   Sem timeline, cards full-width com borda lateral colorida.
   Mais clean, mais espaco pro conteudo. Hora integrada no card.
   ════════════════════════════════════════════════════════════ */

const V2Card = ({ act }) => {
  const isPast = act.status === "past";
  const isNow = act.status === "now";
  const borderColor = isNow ? c.red : act.isMine ? c.leaf : "transparent";
  return (
    <div style={{
      padding: "12px 16px", marginBottom: 8, borderRadius: 12,
      background: isNow ? c.redBg : c.white,
      border: `1px solid ${isNow ? "rgba(191,78,58,0.2)" : c.sand}`,
      borderLeft: `3.5px solid ${borderColor}`,
      opacity: isPast ? 0.4 : 1,
      transition: "opacity 200ms ease",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <span style={{
          fontFamily: mono, fontSize: 11, fontWeight: 700,
          color: isNow ? c.red : c.soil,
          background: isNow ? "rgba(191,78,58,0.08)" : "rgba(61,46,31,0.06)",
          padding: "2px 8px", borderRadius: 6,
        }}>{act.time}</span>
        {isNow && (
          <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: c.red, letterSpacing: 1, textTransform: "uppercase" }}>
            ● agora
          </span>
        )}
        <span style={{ flex: 1 }} />
        {act.isMine && !isPast && <CheckIcon color={c.leaf} size={14} />}
      </div>
      <div style={{ fontFamily: body, fontSize: 15, fontWeight: 600, color: c.ink, lineHeight: 1.35, marginBottom: 2 }}>{act.title}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <PinIcon color={c.inkLight} size={11} />
        <span style={{ fontFamily: body, fontSize: 12, color: c.inkMuted }}>{act.space}</span>
        {act.interest > 0 && (
          <>
            <span style={{ color: c.inkLight, fontSize: 10 }}>·</span>
            <PeopleIcon color={c.inkLight} size={11} />
            <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>{act.interest}</span>
          </>
        )}
      </div>
    </div>
  );
};

const Version2 = () => {
  const [day, setDay] = useState("qui");
  return (
    <Phone label="V2 — Cards Limpos">
      <TopBar />
      <NowBanner />
      <DayPills selected={day} onSelect={setDay} />
      <FilterRow />
      <div style={{ flex: 1, overflow: "auto", padding: "6px 20px 16px" }}>
        {ACTIVITIES.map(a => <V2Card key={a.id} act={a} />)}
      </div>
    </Phone>
  );
};


/* ════════════════════════════════════════════════════════════
   V3 — TABELA COMPACTA
   Linhas densas sem cards, como uma pauta/schedule.
   Maximo de atividades visiveis sem scroll.
   ════════════════════════════════════════════════════════════ */

const V3Row = ({ act, isLast }) => {
  const isPast = act.status === "past";
  const isNow = act.status === "now";
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: "10px 0",
      borderBottom: isLast ? "none" : `1px solid ${c.sand}`,
      opacity: isPast ? 0.35 : 1,
    }}>
      {/* Dot */}
      <div style={{
        width: 6, height: 6, borderRadius: "50%", flexShrink: 0,
        background: isNow ? c.red : act.isMine ? c.leaf : c.sandMid,
        ...(isNow ? { boxShadow: `0 0 0 2.5px ${c.redBg}` } : {}),
      }} />
      {/* Time */}
      <span style={{
        fontFamily: mono, fontSize: 12, fontWeight: 700, width: 40, flexShrink: 0,
        color: isNow ? c.red : c.soil,
      }}>{act.time}</span>
      {/* Title + space inline */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <span style={{
          fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink,
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block",
        }}>{act.title}</span>
      </div>
      {/* Space */}
      <span style={{
        fontFamily: body, fontSize: 10, color: c.inkLight, flexShrink: 0,
        maxWidth: 70, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
      }}>{act.space}</span>
      {/* Interest badge */}
      {act.interest > 0 && (
        <span style={{
          fontFamily: mono, fontSize: 9, color: c.inkLight, fontWeight: 600,
          background: c.sand, padding: "2px 6px", borderRadius: 4, flexShrink: 0,
        }}>{act.interest}</span>
      )}
      {/* Mine dot */}
      {act.isMine && !isPast && (
        <div style={{ width: 4, height: 4, borderRadius: "50%", background: c.leaf, flexShrink: 0 }} />
      )}
    </div>
  );
};

const Version3 = () => {
  const [day, setDay] = useState("qui");
  return (
    <Phone label="V3 — Tabela Compacta">
      <TopBar />
      <NowBanner />
      <DayPills selected={day} onSelect={setDay} />
      <FilterRow compact />
      <div style={{ flex: 1, overflow: "auto", padding: "0 20px 16px" }}>
        {ACTIVITIES.map((a, i) => <V3Row key={a.id} act={a} isLast={i === ACTIVITIES.length - 1} />)}
      </div>
    </Phone>
  );
};


/* ════════════════════════════════════════════════════════════
   V4 — BLOCOS DE TEMPO
   Atividades agrupadas em faixas (Manha, Tarde, Noite).
   Section headers com icone. Cards mais compactos.
   ════════════════════════════════════════════════════════════ */

const TIME_BLOCKS = [
  { label: "Manha", range: "07h — 12h", acts: ACTIVITIES.filter(a => parseInt(a.time) < 12) },
  { label: "Tarde", range: "12h — 18h", acts: ACTIVITIES.filter(a => { const h = parseInt(a.time); return h >= 12 && h < 18; }) },
  { label: "Noite", range: "18h+", acts: ACTIVITIES.filter(a => parseInt(a.time) >= 18) },
];

const V4Card = ({ act }) => {
  const isPast = act.status === "past";
  const isNow = act.status === "now";
  return (
    <div style={{
      display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 12px",
      background: isNow ? c.redBg : c.white, borderRadius: 10,
      border: isNow ? `1.5px solid rgba(191,78,58,0.2)` : `1px solid ${c.sand}`,
      marginBottom: 6, opacity: isPast ? 0.35 : 1,
    }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, paddingTop: 1 }}>
        <span style={{ fontFamily: mono, fontSize: 12, fontWeight: 700, color: isNow ? c.red : c.soil, lineHeight: 1 }}>{act.time.split(":")[0]}</span>
        <span style={{ fontFamily: mono, fontSize: 9, color: isNow ? c.red : c.inkMuted, lineHeight: 1 }}>:{act.time.split(":")[1]}</span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: body, fontSize: 14, fontWeight: 600, color: c.ink, lineHeight: 1.3 }}>{act.title}</div>
        <div style={{ fontFamily: body, fontSize: 11, color: c.inkMuted, marginTop: 2 }}>
          {act.space}
          {act.interest > 0 && <span style={{ color: c.inkLight }}> · {act.interest}</span>}
        </div>
      </div>
      {act.isMine && !isPast && (
        <div style={{
          padding: "3px 7px", background: c.leafBg, borderRadius: 6,
          fontFamily: body, fontSize: 9, color: c.leaf, fontWeight: 600, flexShrink: 0, marginTop: 2,
        }}>vou</div>
      )}
      {isNow && (
        <div style={{
          width: 6, height: 6, borderRadius: "50%", background: c.red,
          boxShadow: `0 0 4px ${c.red}`, flexShrink: 0, marginTop: 6,
        }} />
      )}
    </div>
  );
};

const Version4 = () => {
  const [day, setDay] = useState("qui");
  return (
    <Phone label="V4 — Blocos de Tempo">
      <TopBar />
      <NowBanner />
      <DayPills selected={day} onSelect={setDay} />
      <FilterRow compact />
      <div style={{ flex: 1, overflow: "auto", padding: "4px 20px 16px" }}>
        {TIME_BLOCKS.map(block => {
          if (!block.acts.length) return null;
          return (
            <div key={block.label} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
                <span style={{
                  fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: 1.5,
                  textTransform: "uppercase", color: c.inkMuted,
                }}>{block.label}</span>
                <span style={{ flex: 1, height: 1, background: c.sand }} />
                <span style={{ fontFamily: mono, fontSize: 9, color: c.inkLight }}>{block.range}</span>
              </div>
              {block.acts.map(a => <V4Card key={a.id} act={a} />)}
            </div>
          );
        })}
      </div>
    </Phone>
  );
};


/* ════════════════════════════════════════════════════════════
   V5 — TIRAS LATERAIS (editorial / fora da caixinha)
   Layout horizontal com faixa de cor lateral por status.
   Tipografia maior, sem bordas nos cards — usa background
   e whitespace. Vibe de zine/caderno de campo.
   ════════════════════════════════════════════════════════════ */

const V5Item = ({ act, isLast }) => {
  const isPast = act.status === "past";
  const isNow = act.status === "now";

  const accentColor = isNow ? c.red : act.isMine ? c.leaf : c.sandMid;
  const bgColor = isNow ? c.redBg : "transparent";

  return (
    <div style={{
      display: "flex", opacity: isPast ? 0.3 : 1,
      marginBottom: isLast ? 0 : 4,
    }}>
      {/* Tira lateral colorida */}
      <div style={{ width: 3, borderRadius: 2, background: accentColor, marginRight: 14, flexShrink: 0 }} />

      {/* Conteudo */}
      <div style={{
        flex: 1, padding: "14px 16px 14px 0", background: bgColor,
        borderBottom: isLast ? "none" : `1px solid rgba(234,228,218,0.6)`,
      }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 4 }}>
          <span style={{
            fontFamily: mono, fontSize: 18, fontWeight: 700,
            color: isNow ? c.red : c.soil, lineHeight: 1, letterSpacing: -0.5,
          }}>{act.time}</span>
          {isNow && (
            <span style={{
              fontFamily: mono, fontSize: 8, fontWeight: 700, letterSpacing: 2,
              textTransform: "uppercase", color: c.red, padding: "2px 6px",
              background: "rgba(191,78,58,0.1)", borderRadius: 3,
            }}>ao vivo</span>
          )}
        </div>
        <div style={{
          fontFamily: body, fontSize: 16, fontWeight: 600, color: c.ink,
          lineHeight: 1.3, marginBottom: 4,
        }}>{act.title}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontFamily: body, fontSize: 11, color: c.inkMuted }}>{act.space}</span>
          {act.interest > 0 && (
            <span style={{ fontFamily: body, fontSize: 11, color: c.inkLight }}>
              {act.interest} pessoas
            </span>
          )}
          {act.isMine && !isPast && (
            <span style={{
              fontFamily: mono, fontSize: 9, color: c.leaf, fontWeight: 700,
              letterSpacing: 0.5, textTransform: "uppercase",
            }}>inscrito</span>
          )}
        </div>
      </div>
    </div>
  );
};

const Version5 = () => {
  const [day, setDay] = useState("qui");
  return (
    <Phone label="V5 — Tiras Laterais">
      <TopBar />
      <NowBanner />
      <DayPills selected={day} onSelect={setDay} />
      <FilterRow />
      <div style={{ flex: 1, overflow: "auto", padding: "8px 20px 16px" }}>
        {ACTIVITIES.map((a, i) => <V5Item key={a.id} act={a} isLast={i === ACTIVITIES.length - 1} />)}
      </div>
    </Phone>
  );
};


/* ══════════════════════════════════════════════════════
   DEMO — todas as 5 versoes lado a lado
   ══════════════════════════════════════════════════════ */

export default function AgendaListVariations() {
  return (
    <div style={{
      minHeight: "100vh", background: "#1E1B18", padding: "40px 24px",
      display: "flex", flexDirection: "column", alignItems: "center", gap: 20,
    }}>
      <div style={{ textAlign: "center", marginBottom: 12 }}>
        <div style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.7)", letterSpacing: 2, textTransform: "uppercase" }}>
          Agenda — Variacoes de Design
        </div>
        <div style={{ fontFamily: body, fontSize: 13, color: "rgba(255,255,255,0.35)", marginTop: 6 }}>
          DayPills + Filtros + Lista de atividades — 5 abordagens
        </div>
      </div>

      <div style={{
        display: "flex", gap: 32, flexWrap: "wrap", justifyContent: "center",
        maxWidth: 2200, width: "100%",
      }}>
        <Version1 />
        <Version2 />
        <Version3 />
        <Version4 />
        <Version5 />
      </div>

      {/* Legenda */}
      <div style={{
        marginTop: 20, padding: "20px 32px", background: "rgba(255,255,255,0.04)",
        borderRadius: 16, maxWidth: 900,
      }}>
        <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.5)", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 12 }}>
          Notas sobre cada versao
        </div>
        {[
          ["V1 — Timeline", "Design atual. Linha vertical + dot + card. Visual de agenda de papel. Pro: bom senso temporal. Con: usa bastante espaco horizontal com a timeline."],
          ["V2 — Cards Limpos", "Sem timeline, borda lateral colorida (verde = meu, vermelho = agora). Hora em pill dentro do card. Pro: mais espaco pro titulo. Con: perde a sensacao de progressao temporal."],
          ["V3 — Tabela Compacta", "Linhas densas como schedule/pauta. Tudo em uma linha. Pro: ve muitas atividades sem scroll. Con: menos visual, menos convite a explorar."],
          ["V4 — Blocos de Tempo", "Agrupado por manha/tarde/noite com section headers. Cards compactos com hora dividida. Pro: navegacao por periodo, boa escaneabilidade. Con: mais niveis de hierarquia."],
          ["V5 — Tiras Laterais", "Tira vertical colorida a esquerda, tipografia maior, layout editorial. Pro: muito legivel, vibe de zine/caderno. Con: menos itens por tela."],
        ].map(([title, desc]) => (
          <div key={title} style={{ marginBottom: 10 }}>
            <span style={{ fontFamily: body, fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.7)" }}>{title}</span>
            <span style={{ fontFamily: body, fontSize: 12, color: "rgba(255,255,255,0.35)", marginLeft: 8 }}>{desc}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
