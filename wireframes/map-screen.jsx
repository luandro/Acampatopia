import { useState, useEffect } from "react";

/*
  MapScreen — Standalone
  
  Estrutura:
  - SubTabs (Acampamento | Mundo) — sem TopBar, mais espaço vertical
  - Mapa com gradients e pontos interativos
  - Barra inferior: Coleções toggle + "X ativas"
  - Collection Sheet: duas fases (peek 50% → full 100%)
    - Peek: tap "Ver todas" expande
    - Full: tap "Recolher" volta
  - Point detail card com emoji + título + info
  - Add point overlay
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
  calendar: (co) => <Icon color={co} d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />,
  plus: (co) => <Icon color={co} d="M12 5v14M5 12h14" size={18} />,
  x: (co) => <Icon color={co} d="M18 6L6 18M6 6l12 12" size={14} />,
};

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

/* ═══════ MapScreen ═══════ */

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


/* ═══════ Demo wrapper ═══════ */

export default function App() {
  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "#2A2520", padding: 24,
    }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.7)", letterSpacing: 1, textTransform: "uppercase" }}>
          Mapa
        </div>
        <div style={{
          width: 375, height: 812, borderRadius: 40, background: c.bg,
          border: "6px solid #1a1a1a", overflow: "hidden",
          display: "flex", flexDirection: "column",
          boxShadow: "0 12px 48px rgba(0,0,0,0.4)",
        }}>
          <div style={{ padding: "10px 0 0", flexShrink: 0 }} />
          <MapScreen go={() => {}} />
        </div>
      </div>
    </div>
  );
}
