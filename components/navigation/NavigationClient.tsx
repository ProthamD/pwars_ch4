"use client";

import { useState } from "react";
import { Session } from "next-auth";
import Navbar from "@/components/Navbar";
import styles from "./NavigationClient.module.css";

interface NavigationClientProps {
  session: Session;
}

const ZONES: { id: string; label: string; x: number; y: number; type: string }[] = [
  { id: "gate-a", label: "Gate A", x: 50, y: 5, type: "gate" },
  { id: "gate-b", label: "Gate B", x: 90, y: 40, type: "gate" },
  { id: "gate-c", label: "Gate C", x: 50, y: 90, type: "gate" },
  { id: "gate-d", label: "Gate D", x: 8, y: 40, type: "gate" },
  { id: "food-ne", label: "Food Court NE", x: 75, y: 20, type: "food" },
  { id: "food-sw", label: "Food Court SW", x: 25, y: 75, type: "food" },
  { id: "restroom-n", label: "Restrooms N", x: 50, y: 22, type: "restroom" },
  { id: "restroom-s", label: "Restrooms S", x: 50, y: 72, type: "restroom" },
  { id: "medical", label: "Medical Aid", x: 15, y: 60, type: "medical" },
  { id: "merch", label: "Merchandise", x: 80, y: 70, type: "merch" },
  { id: "accessibility", label: "Accessibility", x: 20, y: 25, type: "access" },
  { id: "pitch", label: "Pitch", x: 50, y: 47, type: "pitch" },
];

const ZONE_ICONS: Record<string, string> = {
  gate: "🚪", food: "🍔", restroom: "🚻", medical: "🏥",
  merch: "🛍️", access: "♿", pitch: "⚽",
};

const ZONE_COLORS: Record<string, string> = {
  gate: "#3b82f6", food: "#f59e0b", restroom: "#8b5cf6",
  medical: "#ef4444", merch: "#22c55e", access: "#00d4aa", pitch: "#1a2640",
};

type CrowdLevel = "low" | "medium" | "high";

const CROWD_DATA: Record<string, CrowdLevel> = {
  "gate-a": "high", "gate-b": "medium", "gate-c": "low",
  "gate-d": "medium", "food-ne": "high", "food-sw": "low",
};

const CROWD_COLORS: Record<CrowdLevel, string> = {
  low: "rgba(34,197,94,0.3)",
  medium: "rgba(245,158,11,0.3)",
  high: "rgba(239,68,68,0.3)",
};

/**
 * Interactive stadium navigation map with zone details and crowd overlay.
 */
export default function NavigationClient({ session }: NavigationClientProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [showCrowd, setShowCrowd] = useState(false);
  const [asking, setAsking] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [navFrom, setNavFrom] = useState("");
  const [navTo, setNavTo] = useState("");

  const selectedZone = ZONES.find((z) => z.id === selected);

  const handleAskDirections = async () => {
    if (!navFrom || !navTo) return;
    setAsking(true);
    setAiAnswer(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `Give me step-by-step directions from ${navFrom} to ${navTo} at MetLife Stadium. Include walking time and landmarks.`,
          persona: (session.user as { persona?: string }).persona ?? "fan",
          language: "English",
          stadium: "MetLife Stadium",
        }),
      });
      const data = await res.json();
      setAiAnswer(data.response);
    } catch {
      setAiAnswer("Unable to get directions right now. Please try again.");
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className={styles.page}>
      <Navbar session={session} />
      <div className={styles.body}>
        {/* Header */}
        <section className={styles.header} aria-labelledby="nav-heading">
          <h1 id="nav-heading" className={styles.title}>🧭 Stadium Navigation</h1>
          <p className={styles.subtitle}>Interactive stadium map with real-time crowd density and AI wayfinding</p>
        </section>

        <div className={styles.layout}>
          {/* Map */}
          <div className={styles.mapContainer}>
            <div className={styles.mapHeader}>
              <span className={styles.mapName}>MetLife Stadium — East Rutherford, NJ</span>
              <label className={styles.crowdToggle}>
                <input
                  type="checkbox"
                  checked={showCrowd}
                  onChange={(e) => setShowCrowd(e.target.checked)}
                  aria-label="Toggle crowd density overlay"
                />
                <span>Crowd density</span>
              </label>
            </div>

            <div
              className={styles.map}
              role="img"
              aria-label="Stadium map showing gates, facilities, and crowd density"
            >
              {/* Stadium outline (SVG-based) */}
              <svg
                viewBox="0 0 100 100"
                className={styles.svg}
                aria-hidden="true"
              >
                {/* Outer boundary */}
                <ellipse cx="50" cy="47" rx="46" ry="44" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
                {/* Inner stands */}
                <ellipse cx="50" cy="47" rx="35" ry="33" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
                {/* Pitch */}
                <rect x="31" y="33" width="38" height="28" rx="2" fill="rgba(34,197,94,0.12)" stroke="rgba(34,197,94,0.3)" strokeWidth="0.5" />
                {/* Center circle */}
                <circle cx="50" cy="47" r="5" fill="none" stroke="rgba(34,197,94,0.2)" strokeWidth="0.3" />
                {/* Center line */}
                <line x1="31" y1="47" x2="69" y2="47" stroke="rgba(34,197,94,0.2)" strokeWidth="0.3" />

                {/* Crowd overlays */}
                {showCrowd && Object.entries(CROWD_DATA).map(([id, level]) => {
                  const zone = ZONES.find((z) => z.id === id);
                  if (!zone) return null;
                  return (
                    <circle
                      key={id}
                      cx={zone.x}
                      cy={zone.y}
                      r="6"
                      fill={CROWD_COLORS[level]}
                      stroke="none"
                    />
                  );
                })}

                {/* Zone markers */}
                {ZONES.map((zone) => (
                  <g
                    key={zone.id}
                    transform={`translate(${zone.x},${zone.y})`}
                    onClick={() => setSelected(zone.id === selected ? null : zone.id)}
                    style={{ cursor: "pointer" }}
                    role="button"
                    aria-label={`${zone.label} - click for details`}
                  >
                    <circle
                      r="3.5"
                      fill={selected === zone.id ? ZONE_COLORS[zone.type] : "rgba(255,255,255,0.1)"}
                      stroke={ZONE_COLORS[zone.type]}
                      strokeWidth="0.6"
                    />
                    <text
                      y="-5"
                      textAnchor="middle"
                      fontSize="2.5"
                      fill="rgba(255,255,255,0.7)"
                    >
                      {zone.type !== "pitch" ? ZONE_ICONS[zone.type] : ""}
                    </text>
                  </g>
                ))}
              </svg>

              {/* Legend */}
              <div className={styles.legend} role="list" aria-label="Map legend">
                {Object.entries(ZONE_ICONS).filter(([k]) => k !== "pitch").map(([type, icon]) => (
                  <div key={type} className={styles.legendItem} role="listitem">
                    <span aria-hidden="true">{icon}</span>
                    <span>{type.charAt(0).toUpperCase() + type.slice(1)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Zone detail panel */}
            {selectedZone && (
              <div
                className={styles.zoneDetail}
                role="region"
                aria-label={`Details for ${selectedZone.label}`}
                aria-live="polite"
              >
                <div className={styles.zoneIcon} aria-hidden="true">{ZONE_ICONS[selectedZone.type]}</div>
                <div>
                  <h3 className={styles.zoneName}>{selectedZone.label}</h3>
                  <p className={styles.zoneType}>{selectedZone.type}</p>
                  {CROWD_DATA[selectedZone.id] && (
                    <span
                      className={styles.crowdBadge}
                      style={{ background: CROWD_COLORS[CROWD_DATA[selectedZone.id]] }}
                      aria-label={`Crowd level: ${CROWD_DATA[selectedZone.id]}`}
                    >
                      {CROWD_DATA[selectedZone.id].toUpperCase()} crowd
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* AI Directions panel */}
          <aside className={styles.panel} role="complementary" aria-label="AI wayfinding">
            <h2 className={styles.panelTitle}>🤖 AI Wayfinding</h2>
            <p className={styles.panelSub}>Get AI-powered step-by-step directions between any two points</p>

            <div className={styles.navForm}>
              <div className={styles.field}>
                <label htmlFor="from-input">From</label>
                <input
                  id="from-input"
                  className="input"
                  placeholder="e.g. Gate A, Section 114"
                  value={navFrom}
                  onChange={(e) => setNavFrom(e.target.value)}
                  aria-label="Starting location"
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="to-input">To</label>
                <input
                  id="to-input"
                  className="input"
                  placeholder="e.g. Restrooms, Food Court"
                  value={navTo}
                  onChange={(e) => setNavTo(e.target.value)}
                  aria-label="Destination"
                />
              </div>
              <button
                className="btn btn-primary"
                onClick={handleAskDirections}
                disabled={asking || !navFrom || !navTo}
                aria-label="Get AI directions"
                type="button"
              >
                {asking ? <><span className="spinner" aria-hidden="true" /> Getting directions...</> : "Get Directions →"}
              </button>
            </div>

            {aiAnswer && (
              <div
                className={styles.aiAnswer}
                role="region"
                aria-label="AI directions result"
                aria-live="polite"
              >
                <div className={styles.aiLabel}>🤖 Directions</div>
                <p
                  dangerouslySetInnerHTML={{
                    __html: aiAnswer.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br/>"),
                  }}
                />
              </div>
            )}

            <div className={styles.divider} />
            <h3 className={styles.quickTitle}>Quick Locations</h3>
            <div className={styles.quickBtns} role="list">
              {["Gate A → My Seat", "Parking → Gate D", "Section 228 → Medical Aid", "Gate B → Food Court NE"].map((r) => {
                const [from, to] = r.split(" → ");
                return (
                  <button
                    key={r}
                    className={styles.quickBtn}
                    onClick={() => { setNavFrom(from); setNavTo(to); }}
                    aria-label={`Quick route: ${r}`}
                    type="button"
                    role="listitem"
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
