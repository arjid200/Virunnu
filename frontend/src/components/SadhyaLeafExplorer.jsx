import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MapPin, Shirt, Sparkles } from "lucide-react";

const BANQUET_ROLES = [
  {
    id: "server",
    title: "Sadhya Leaf Server",
    malayalam: "സദ്യ വിളമ്പുകാർ",
    pay: "₹900 / shift",
    dress: "Kasavu Mundu & White Shirt",
    zone: { cx: 170, cy: 82, label: "Elayila Front Row" },
    desc: "Coordinated 24-course Sadhya service, parippu, ghee, and sambar rounds on traditional banana leaf.",
  },
  {
    id: "steward",
    title: "Payasam & Buffet Steward",
    malayalam: "പായസം & ബഫെ",
    pay: "₹850 / shift",
    dress: "Black Trousers & White Shirt",
    zone: { cx: 268, cy: 76, label: "Payasam & Counter Bay" },
    desc: "Ada Pradhaman, Palada service, welcome drink trays, and VIP table hospitality.",
  },
  {
    id: "counter",
    title: "Live Counter & Hospitality",
    malayalam: "ലൈവ് കൗണ്ടർ",
    pay: "₹950 / shift",
    dress: "All-Black Hospitality Formal",
    zone: { cx: 342, cy: 112, label: "Gala Live Station" },
    desc: "Appam, dosa, and grill live stations for corporate galas and Nikah evening banquets.",
  },
  {
    id: "kitchen",
    title: "Kitchen & Prep Assistant",
    malayalam: "അടുക്കള സഹായി",
    pay: "₹750 / shift",
    dress: "White Mundu & Clean Tee",
    zone: { cx: 215, cy: 146, label: "Prep & Refill Line" },
    desc: "Chopping, vessel staging, leaf laying, and fast kitchen-to-hall refill support.",
  },
];

const HUB_NODES = [
  { name: "Kozhikode", x: 64, y: 74 },
  { name: "Thrissur", x: 90, y: 126 },
  { name: "Kakkanad", x: 108, y: 158 },
  { name: "Kochi", x: 96, y: 164 },
  { name: "Ernakulam", x: 104, y: 174 },
  { name: "Thiruvananthapuram", x: 146, y: 266 },
];

export function SadhyaLeafExplorer() {
  const [activeId, setActiveId] = useState("server");
  const activeRole = BANQUET_ROLES.find((r) => r.id === activeId) || BANQUET_ROLES[0];

  return (
    <div className="grid-2" style={{ gap: "24px", alignItems: "stretch" }}>
      {/* Left: Interactive Sadhya Banana Leaf Role Explorer */}
      <div className="card scroll-card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
          <div>
            <span className="mono" style={{ fontSize: "0.72rem", color: "var(--gold-kasavu)", fontWeight: 700 }}>
              INTERACTIVE BANQUET MAP
            </span>
            <h3 style={{ fontSize: "1.25rem", marginTop: "2px" }}>
              Explore Sadhya &amp; Banquet Roles
            </h3>
          </div>
          <span className="pill pill-leaf">
            <Sparkles size={12} /> Hover or Tap Role
          </span>
        </div>

        {/* Role Selector Pills */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {BANQUET_ROLES.map((role) => {
            const selected = role.id === activeId;
            return (
              <motion.button
                key={role.id}
                whileTap={{ scale: 0.97 }}
                type="button"
                onMouseEnter={() => setActiveId(role.id)}
                onClick={() => setActiveId(role.id)}
                className={`btn btn-sm ${selected ? "btn-primary" : "btn-secondary"}`}
              >
                {role.title}
              </motion.button>
            );
          })}
        </div>

        {/* Stylized Banana Leaf SVG */}
        <div
          style={{
            background: "var(--bg-kasavu)",
            border: "1px solid var(--border-hairline)",
            borderRadius: "var(--radius-md)",
            padding: "14px",
            position: "relative",
          }}
        >
          <svg viewBox="0 0 440 220" fill="none" style={{ width: "100%", height: "auto", display: "block" }}>
            {/* Banana Leaf Stem / Petiole (Left) */}
            <path
              d="M14 118 Q42 115 68 112"
              stroke="#143D29"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M14 118 Q42 115 68 112"
              stroke="#C69320"
              strokeWidth="1.5"
              strokeLinecap="round"
            />

            {/* Upper Half of Sadhya Banana Leaf (Darker Pachila Green) */}
            <path
              d="M66 112 C74 62, 128 38, 224 38 C306 38, 376 58, 420 106 C320 108, 175 110, 66 112 Z"
              fill="#143D29"
            />

            {/* Lower Half of Sadhya Banana Leaf (Lighter Sunlit Leaf Green) */}
            <path
              d="M66 112 C175 110, 320 108, 420 106 C380 156, 312 184, 226 184 C132 184, 76 160, 66 112 Z"
              fill="#1D5439"
            />

            {/* Outer Leaf Edge Outline + Subtle Natural Leaf Notch */}
            <path
              d="M66 112 C74 62, 128 38, 224 38 C264 38, 298 43, 326 51 L322 66 L334 54 C374 67, 402 85, 420 106 C380 156, 312 184, 226 184 C132 184, 76 160, 66 112 Z"
              stroke="#C69320"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />

            {/* Parallel Lateral Veins (Characteristic Banana Leaf Ribbing) */}
            {[98, 124, 150, 176, 202, 228, 254, 280, 306, 332, 358, 384].map((vx) => (
              <g key={vx} stroke="#FAF7F0" strokeOpacity="0.16" strokeWidth="1.15" strokeLinecap="round">
                <path d={`M${vx} 110 Q${vx + 8} 76 ${vx + 16} 46`} />
                <path d={`M${vx} 111 Q${vx + 8} 145 ${vx + 16} 174`} />
              </g>
            ))}

            {/* Central Midrib Spine */}
            <path
              d="M64 112 Q240 109 418 106"
              stroke="#E8C364"
              strokeOpacity="0.88"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* Role Hotspots on Leaf */}
            {BANQUET_ROLES.map((r) => {
              const isSelected = r.id === activeId;
              return (
                <g
                  key={r.id}
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveId(r.id)}
                >
                  {isSelected && (
                    <circle
                      cx={r.zone.cx}
                      cy={r.zone.cy}
                      r="20"
                      fill="#C69320"
                      fillOpacity="0.28"
                    />
                  )}
                  <circle
                    cx={r.zone.cx}
                    cy={r.zone.cy}
                    r={isSelected ? "9" : "6"}
                    fill={isSelected ? "#C69320" : "#FAF7F0"}
                    stroke="#143D29"
                    strokeWidth="2.2"
                  />
                </g>
              );
            })}
          </svg>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeRole.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              style={{
                marginTop: "12px",
                paddingTop: "12px",
                borderTop: "1px solid var(--border-hairline)",
                display: "grid",
                gap: "6px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: "1rem" }}>{activeRole.title}</span>{" "}
                  <span className="ml-script" style={{ fontSize: "0.85rem", color: "var(--green-leaf)" }}>
                    ({activeRole.malayalam})
                  </span>
                </div>
                <span className="mono pill pill-gold">{activeRole.pay}</span>
              </div>
              <p style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>{activeRole.desc}</p>
              <div style={{ fontSize: "0.78rem", color: "var(--green-leaf)", fontWeight: 600, display: "flex", alignItems: "center", gap: "6px" }}>
                <Shirt size={13} color="var(--gold-kasavu)" /> Dress Code: {activeRole.dress}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Right: Kerala Corridor Mini-Map SVG */}
      <div
        className="card-leaf scroll-card"
        style={{
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: "16px",
          border: "1px solid rgba(198, 147, 32, 0.35)",
        }}
      >
        <div>
          <span className="mono" style={{ fontSize: "0.72rem", color: "#E8C364", fontWeight: 700 }}>
            ACTIVE KERALA CORRIDOR
          </span>
          <h3 style={{ fontSize: "1.25rem", color: "#FAF7F0", marginTop: "2px" }}>
            6 Banquet Hubs Connected
          </h3>
          <p style={{ fontSize: "0.84rem", color: "#D2CEC2", marginTop: "6px" }}>
            Convention centres, temple festival grounds, and auditoriums across Central &amp; Malabar Kerala.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "180px 1fr",
            gap: "14px",
            alignItems: "center",
          }}
          className="kerala-map-inner"
        >
          <svg viewBox="0 0 210 300" fill="none" style={{ width: "100%", maxWidth: "180px", height: "auto" }}>
            {/* Authentic Kerala State Silhouette (Kasaragod/Wayanad -> Palakkad/Idukki bulge -> Vembanad coast -> Trivandrum tip) */}
            <path
              d="M36 24 L54 22 L66 36 L88 44 L96 62 L84 74 L98 92 L122 104 L132 122 L118 134 L138 148 L154 166 L150 190 L138 206 L142 226 L154 246 L160 272 L148 280 L136 266 L124 238 L108 210 L96 184 L92 162 L86 142 L78 122 L66 96 L56 72 L44 48 Z"
              fill="rgba(250, 247, 240, 0.08)"
              stroke="#C69320"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Subtle Western Ghats Ridge Accent */}
            <path
              d="M84 48 Q118 108 146 168 Q138 218 150 270"
              stroke="#FAF7F0"
              strokeOpacity="0.14"
              strokeWidth="1.1"
              strokeDasharray="2 3"
            />
            {/* Connecting Corridor Line */}
            <polyline
              points={HUB_NODES.map((n) => `${n.x},${n.y}`).join(" ")}
              stroke="#E8C364"
              strokeOpacity="0.45"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            {HUB_NODES.map((node) => (
              <g key={node.name}>
                <circle cx={node.x} cy={node.y} r="7" fill="#C69320" fillOpacity="0.28" />
                <circle cx={node.x} cy={node.y} r="3.5" fill="#E8C364" />
              </g>
            ))}
          </svg>

          <div style={{ display: "grid", gap: "8px" }}>
            {HUB_NODES.map((node) => (
              <div
                key={node.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "7px 10px",
                  borderRadius: "var(--radius-sm)",
                  background: "rgba(250, 247, 240, 0.06)",
                  border: "1px solid rgba(250, 247, 240, 0.12)",
                  fontSize: "0.82rem",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#FAF7F0", fontWeight: 600 }}>
                  <MapPin size={13} color="#E8C364" /> {node.name}
                </span>
                <span className="mono" style={{ fontSize: "0.7rem", color: "#E8C364" }}>
                  ACTIVE
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 560px) {
          .kerala-map-inner {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
