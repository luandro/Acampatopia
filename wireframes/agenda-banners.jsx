import { useState } from "react";

/*
  Agenda Banners — Agora + Próximas
  Componentes colapsáveis para a tela de Agenda.
  
  NowBanner: atividade(s) acontecendo agora (vermelho)
  ProximasBanner: próximas atividades com interesse (branco, colapsável)
*/

/* ═══════ Tokens (ajustar conforme tema do app) ═══════ */

const c = {
  bg: "#F8F5F0", white: "#FFFFFF",
  soil: "#3D2E1F", soilMid: "#5C4A37",
  sand: "#EAE4DA", sandMid: "#D8D0C4",
  ink: "#2A2520", inkMuted: "#8A8278", inkLight: "#BAB4AA",
  red: "#BF4E3A", redBg: "#FEF0EC",
};
const mono = `'SF Mono', 'Cascadia Code', 'Courier New', monospace`;
const body = `-apple-system, 'Segoe UI', system-ui, sans-serif`;

const ChevDown = ({ color = c.inkLight }) => (
  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
);

/* ═══════ NowBanner — atividade(s) acontecendo agora ═══════
   
   Props esperadas:
   - activities: [{ title, loc }]
   
   Colapsado: [● dot] Título (agora) [+N] [chevron]
   Expandido: lista de cards brancos com dot + título + local
*/

const NowBanner = ({ activities }) => {
  const [expanded, setExpanded] = useState(false);
  if (!activities?.length) return null;

  return (
    <div style={{
      margin: "0 20px 8px", flexShrink: 0,
      background: c.redBg, borderRadius: expanded ? 14 : 10,
      border: `1px solid ${c.red}22`, overflow: "hidden",
      transition: "all 300ms ease",
    }}>
      {/* Header — sempre visível */}
      <div onClick={() => setExpanded(!expanded)} style={{
        padding: "8px 14px", display: "flex", alignItems: "center", gap: 8, cursor: "pointer",
      }}>
        <div style={{ width: 7, height: 7, borderRadius: "50%", background: c.red, boxShadow: `0 0 6px ${c.red}55`, flexShrink: 0 }} />
        <span style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.ink, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {activities[0].title}
        </span>
        <span style={{ fontFamily: body, fontSize: 10, fontStyle: "italic", color: c.red, flexShrink: 0 }}>(agora)</span>
        {activities.length > 1 && (
          <span style={{ fontFamily: mono, fontSize: 10, color: c.red, fontWeight: 600, background: `${c.red}15`, padding: "2px 7px", borderRadius: 6, flexShrink: 0 }}>+{activities.length - 1}</span>
        )}
        <div style={{ flexShrink: 0, display: "flex", transition: "transform 200ms ease", transform: expanded ? "rotate(180deg)" : "rotate(0)" }}>
          <ChevDown color={c.red} />
        </div>
      </div>

      {/* Lista expandida */}
      <div style={{ maxHeight: expanded ? 300 : 0, opacity: expanded ? 1 : 0, transition: "max-height 300ms ease, opacity 200ms ease", overflow: "hidden" }}>
        <div style={{ padding: "0 14px 10px" }}>
          {activities.map((a, i) => (
            <div key={i} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", marginTop: 2,
              background: c.white, borderRadius: 10, cursor: "pointer",
            }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: c.red, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: body, fontSize: 13, fontWeight: 600, color: c.ink }}>{a.title}</div>
                <div style={{ fontFamily: body, fontSize: 11, color: c.inkMuted }}>{a.loc}</div>
              </div>
              <span style={{ fontSize: 14, color: c.sandMid }}>›</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ═══════ ProximasBanner — próximas atividades ═══════
   
   Props esperadas:
   - activities: [{ title, time, loc, mins }]
   - mins do primeiro item é usado no header "em X min"
   
   Header: PRÓXIMAS ........... em 12 min [chevron]
   Items:  14:00  Roda de Escuta       Sala Ipê  ›
*/

const ProximasBanner = ({ activities }) => {
  const [expanded, setExpanded] = useState(true);
  if (!activities?.length) return null;

  return (
    <div style={{
      margin: "0 20px 10px", flexShrink: 0,
      background: c.white, borderRadius: 12,
      border: `1.5px solid ${c.sand}`, overflow: "hidden",
    }}>
      {/* Header — sempre visível, clica pra colapsar */}
      <div onClick={() => setExpanded(!expanded)} style={{
        padding: "8px 14px",
        display: "flex", alignItems: "center", cursor: "pointer",
      }}>
        <span style={{
          fontFamily: mono, fontSize: 9, letterSpacing: 1, textTransform: "uppercase",
          color: c.ink, fontWeight: 700, flex: 1,
        }}>próximas</span>
        <span style={{ fontFamily: mono, fontSize: 10, color: c.soil, fontWeight: 700, marginRight: 8 }}>em {activities[0].mins} min</span>
        <div style={{ display: "flex", transition: "transform 200ms ease", transform: expanded ? "rotate(180deg)" : "rotate(0)" }}>
          <ChevDown color={c.inkLight} />
        </div>
      </div>

      {/* Lista colapsável */}
      <div style={{
        maxHeight: expanded ? 300 : 0, opacity: expanded ? 1 : 0,
        transition: "max-height 300ms ease, opacity 200ms ease", overflow: "hidden",
      }}>
        {activities.map((a, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "7px 14px", cursor: "pointer",
            borderTop: `1px solid ${c.sand}`,
          }}>
            <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: c.soil, width: 34, flexShrink: 0 }}>{a.time}</span>
            <span style={{ fontFamily: body, fontSize: 12.5, fontWeight: 600, color: c.ink, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.title}</span>
            <span style={{ fontFamily: body, fontSize: 10, color: c.inkMuted, flexShrink: 0, maxWidth: 90, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.loc}</span>
            <span style={{ fontSize: 12, color: c.sandMid, flexShrink: 0 }}>›</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ═══════ Demo ═══════ */

const nowData = [
  { title: "Roda de Escuta", loc: "Sala Ipê" },
  { title: "Oficina de Barro", loc: "Ateliê" },
  { title: "Meditação Guiada", loc: "Jardim" },
];

const nextData = [
  { title: "Roda de Escuta", time: "14:00", loc: "Sala Ipê", mins: 12 },
  { title: "Oficina de Argila", time: "15:30", loc: "Ateliê", mins: 102 },
  { title: "Fogueira & Violão", time: "19:00", loc: "Terreiro", mins: 312 },
];

export default function App() {
  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "#2A2520", padding: 24,
    }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.7)", letterSpacing: 1, textTransform: "uppercase" }}>
          Agenda — Banners
        </div>
        <div style={{
          width: 375, height: 740, borderRadius: 40, background: c.bg,
          border: "6px solid #1a1a1a", overflow: "hidden",
          display: "flex", flexDirection: "column",
          boxShadow: "0 12px 48px rgba(0,0,0,0.4)",
        }}>
          {/* TopBar placeholder */}
          <div style={{ padding: "14px 20px 8px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
            <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 800, color: c.ink, letterSpacing: 1, textTransform: "uppercase" }}>agenda</span>
          </div>

          <NowBanner activities={nowData} />
          <ProximasBanner activities={nextData} />

          {/* Resto da agenda */}
          <div style={{ flex: 1, padding: "8px 20px", overflow: "auto" }}>
            {[
              { t: "09:00", title: "Café Coletivo", loc: "Cozinha" },
              { t: "10:30", title: "Círculo de Partilha", loc: "Varanda" },
              { t: "12:00", title: "Almoço", loc: "Refeitório" },
              { t: "14:00", title: "Roda de Escuta", loc: "Sala Ipê" },
              { t: "15:30", title: "Oficina de Argila", loc: "Ateliê" },
              { t: "19:00", title: "Fogueira & Violão", loc: "Terreiro" },
            ].map((a, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "center", gap: 10, padding: "6px 0",
                borderBottom: `1px solid ${c.sand}`,
              }}>
                <span style={{ fontFamily: mono, fontSize: 11, color: c.inkMuted, width: 36, flexShrink: 0 }}>{a.t}</span>
                <span style={{ fontFamily: body, fontSize: 13, color: c.ink, flex: 1 }}>{a.title}</span>
                <span style={{ fontFamily: body, fontSize: 10, color: c.inkMuted }}>{a.loc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
