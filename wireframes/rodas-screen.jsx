import { useState } from "react";

/*
  Rodas Screen — Layout V1d
  
  Estrutura:
  - Header "Rodas"
  - Search bar
  - PARTICIPANDO section:
    - Oficiais (pinned): mini-cards brancos com borda, emoji 30px sand, badge "GERAL"
    - Pessoais: lista flat com emoji 42px leafBg, tag de atividade em pill verde
  - EXPLORAR section: grid 2col compacto com emoji + título + desc
  - Card "Nova roda" no final do grid
*/

/* ═══════ Tokens ═══════ */

const c = {
  bg: "#F8F5F0", white: "#FFFFFF",
  soil: "#3D2E1F", soilMid: "#5C4A37",
  leaf: "#4A7C59", leafSoft: "#6B9E78", leafBg: "#ECF3E8",
  clay: "#C67D4A", clayLight: "#F5E6D8",
  sand: "#EAE4DA", sandMid: "#D8D0C4",
  ink: "#2A2520", inkSoft: "#5A5248", inkMuted: "#8A8278", inkLight: "#BAB4AA",
  gold: "#C89B2A", goldBg: "#FDF8EA",
};
const mono = `'SF Mono', 'Cascadia Code', 'Courier New', monospace`;
const serif = `'Georgia', 'Palatino', serif`;
const body = `-apple-system, 'Segoe UI', system-ui, sans-serif`;

const Icon = ({ d, size = 22, color = c.ink, stroke = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const Icons = {
  search: (co) => <Icon color={co} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" size={16} />,
  plus: (co) => <Icon color={co} d="M12 5v14M5 12h14" size={18} />,
};

/* ═══════ Demo data ═══════ */

const mine = [
  { id: 1, emoji: "📌", title: "Informações importantes", official: true },
  { id: 2, emoji: "🔍", title: "Achados e perdidos", official: true },
  { id: 3, emoji: "👩‍💻", title: "Mulheres programadoras", activity: "Hack session" },
  { id: 4, emoji: "🌱", title: "Agroecologia", activity: "Oficina compostagem" },
  { id: 7, emoji: "🎵", title: "Música no acampamento", activity: "Roda de violão" },
  { id: 12, emoji: "🌀", title: "Facilitação", activity: "Círculo de partilha" },
];

const exploreNodes = [
  { id: 5, emoji: "🍳", title: "Receitas coletivas", desc: "Receitas compartilhadas durante o acampamento" },
  { id: 6, emoji: "💻", title: "Referências tech", desc: "Links, repos, artigos e recursos técnicos" },
  { id: 8, emoji: "📸", title: "Melhores fotos", desc: "Momentos capturados por todo mundo" },
  { id: 9, emoji: "🧘", title: "Meditação e corpo", desc: "Práticas contemplativas e movimento" },
  { id: 10, emoji: "🔧", title: "Gambiarra coletiva", desc: "Consertos, adaptações e soluções criativas" },
  { id: 11, emoji: "📚", title: "Troca de livros", desc: "Biblioteca comunitária do acampamento" },
];

/* ═══════ Components ═══════ */

const SectionLabel = ({ children }) => (
  <div style={{
    fontFamily: mono, fontSize: 9, letterSpacing: 1.5, textTransform: "uppercase",
    color: c.inkLight, marginBottom: 8, paddingLeft: 2,
  }}>{children}</div>
);

/* ═══════ Rodas Screen ═══════ */

const RodasScreen = () => {
  const officials = mine.filter(n => n.official);
  const personal = mine.filter(n => !n.official);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Header */}
      <div style={{ padding: "14px 24px 6px", flexShrink: 0 }}>
        <h1 style={{ margin: 0, fontFamily: serif, fontSize: 22, fontWeight: 700, color: c.soil }}>Rodas</h1>
      </div>

      {/* Search */}
      <div style={{ padding: "0 20px 10px", flexShrink: 0 }}>
        <div style={{
          padding: "10px 14px", background: c.white, borderRadius: 12,
          border: `1.5px solid ${c.sand}`, fontFamily: body, fontSize: 13,
          color: c.inkLight, display: "flex", alignItems: "center", gap: 10,
        }}>{Icons.search(c.inkLight)} Buscar roda...</div>
      </div>

      {/* Scrollable content */}
      <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 16px" }}>

        {/* ── Participando ── */}
        <SectionLabel>Participando</SectionLabel>

        {/* Oficiais — mini-cards brancos */}
        <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 10 }}>
          {officials.map(n => (
            <div key={n.id} style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "9px 12px", cursor: "pointer",
              background: c.white, borderRadius: 10,
              border: `1px solid ${c.sand}`,
            }}>
              <div style={{
                width: 30, height: 30, borderRadius: 7, background: c.sand,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 14, flexShrink: 0,
              }}>{n.emoji}</div>
              <span style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.inkSoft, flex: 1 }}>{n.title}</span>
              <span style={{
                fontFamily: mono, fontSize: 7.5, color: c.inkLight, letterSpacing: 0.5,
                background: c.sand, padding: "2px 5px", borderRadius: 3,
              }}>GERAL</span>
              <span style={{ fontSize: 12, color: c.sandMid }}>›</span>
            </div>
          ))}
        </div>

        {/* Pessoais — lista flat */}
        {personal.map((n, i) => (
          <div key={n.id} style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "11px 0", cursor: "pointer",
            borderBottom: i < personal.length - 1 ? `1px solid ${c.sand}` : "none",
          }}>
            <div style={{
              width: 42, height: 42, borderRadius: 10, background: c.leafBg,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 20, flexShrink: 0,
            }}>{n.emoji}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span style={{ fontFamily: body, fontSize: 14.5, fontWeight: 600, color: c.ink }}>{n.title}</span>
              {n.activity && (
                <div style={{ marginTop: 3 }}>
                  <span style={{
                    fontFamily: body, fontSize: 10, color: c.leaf, fontWeight: 500,
                    padding: "2px 7px", background: c.leafBg, borderRadius: 4,
                  }}>{n.activity}</span>
                </div>
              )}
            </div>
            <span style={{ fontSize: 14, color: c.sandMid, flexShrink: 0 }}>›</span>
          </div>
        ))}

        {/* ── Explorar ── */}
        <div style={{ marginTop: 18 }}>
          <SectionLabel>Explorar</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {exploreNodes.map(n => (
              <div key={n.id} style={{
                background: c.white, borderRadius: 10, padding: "10px",
                border: `1px solid ${c.sand}`, cursor: "pointer",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 7, background: c.leafBg,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 13, flexShrink: 0,
                  }}>{n.emoji}</div>
                  <div style={{ fontFamily: body, fontSize: 12, fontWeight: 600, color: c.ink, lineHeight: 1.3, flex: 1 }}>{n.title}</div>
                </div>
                <div style={{
                  fontFamily: body, fontSize: 10, color: c.inkMuted, lineHeight: 1.4,
                  display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                }}>{n.desc}</div>
              </div>
            ))}

            {/* Nova roda */}
            <div style={{
              borderRadius: 10, padding: "10px",
              border: `2px dashed ${c.sandMid}`, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              minHeight: 60,
            }}>
              {Icons.plus(c.inkMuted)}
              <span style={{ fontFamily: body, fontSize: 12, color: c.inkMuted, fontWeight: 500 }}>Nova roda</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ═══════ Demo wrapper ═══════ */

export default function App() {
  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "#2A2520", padding: 24,
    }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.7)", letterSpacing: 1, textTransform: "uppercase" }}>
          Rodas — V1d
        </div>
        <div style={{
          width: 375, height: 812, borderRadius: 40, background: c.bg,
          border: "6px solid #1a1a1a", overflow: "hidden",
          display: "flex", flexDirection: "column",
          boxShadow: "0 12px 48px rgba(0,0,0,0.4)",
        }}>
          <RodasScreen />
        </div>
      </div>
    </div>
  );
}
