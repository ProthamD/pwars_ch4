"use client";

import { useState } from "react";
import { Session } from "next-auth";
import Navbar from "@/components/Navbar";
import styles from "./DashboardClient.module.css";

interface DashboardClientProps {
  session: Session;
}

const STADIUMS = [
  "MetLife Stadium", "SoFi Stadium", "AT&T Stadium",
  "Levi's Stadium", "Hard Rock Stadium", "Gillette Stadium",
  "Arrowhead Stadium", "Rose Bowl", "Seattle's Lumen Field",
  "BC Place", "Estadio Azteca", "Estadio BBVA Bancomer",
];

const PERSONAS = [
  { id: "fan", icon: "⚽", label: "Fan", desc: "Navigate, find facilities, get match info", color: "#3b82f6" },
  { id: "organizer", icon: "📋", label: "Organizer", desc: "Crowd management, ops intelligence", color: "#f59e0b" },
  { id: "volunteer", icon: "🤝", label: "Volunteer", desc: "Zone briefings, escalation support", color: "#22c55e" },
  { id: "staff", icon: "🔧", label: "Venue Staff", desc: "Maintenance, sustainability, safety", color: "#8b5cf6" },
];

const STATS = [
  { label: "Active Stadiums", value: "16", icon: "🏟️", delta: "+3 countries" },
  { label: "Match Days", value: "104", icon: "⚽", delta: "Jun–Jul 2026" },
  { label: "Expected Fans", value: "5M+", icon: "👥", delta: "globally" },
  { label: "AI Queries/day", value: "50K+", icon: "🤖", delta: "real-time" },
];

/**
 * Main dashboard client component — shows persona-aware widgets and quick actions.
 */
export default function DashboardClient({ session }: DashboardClientProps) {
  const currentPersona = (session.user as { persona?: string }).persona ?? "fan";
  const [selectedPersona, setSelectedPersona] = useState(currentPersona);
  const [selectedStadium, setSelectedStadium] = useState("MetLife Stadium");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handlePersonaChange = async (persona: string) => {
    setSelectedPersona(persona);
    setSaving(true);
    setSaved(false);
    try {
      await fetch("/api/user/persona", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // silent fail
    } finally {
      setSaving(false);
    }
  };

  const personaData = PERSONAS.find((p) => p.id === selectedPersona) ?? PERSONAS[0];

  const quickActions = {
    fan: [
      { icon: "🧭", label: "Find my seat", href: "/navigation" },
      { icon: "🍔", label: "Nearest food court", href: "/assistant" },
      { icon: "🚌", label: "Transport options", href: "/assistant" },
      { icon: "♿", label: "Accessibility routes", href: "/navigation" },
    ],
    organizer: [
      { icon: "📊", label: "Crowd heatmap", href: "/alerts" },
      { icon: "🚨", label: "Active alerts", href: "/alerts" },
      { icon: "📝", label: "Generate report", href: "/assistant" },
      { icon: "👥", label: "Staff assignments", href: "/assistant" },
    ],
    volunteer: [
      { icon: "📍", label: "My zone briefing", href: "/assistant" },
      { icon: "🆘", label: "Escalation guide", href: "/assistant" },
      { icon: "🌍", label: "Translate for fan", href: "/assistant" },
      { icon: "📋", label: "Handover report", href: "/assistant" },
    ],
    staff: [
      { icon: "🔧", label: "Maintenance check", href: "/assistant" },
      { icon: "♻️", label: "Sustainability log", href: "/assistant" },
      { icon: "⚡", label: "Energy alerts", href: "/alerts" },
      { icon: "🛡️", label: "Safety protocol", href: "/assistant" },
    ],
  };

  const actions = quickActions[selectedPersona as keyof typeof quickActions] ?? quickActions.fan;

  return (
    <div className={styles.page}>
      <Navbar session={session} />
      <div className={styles.body}>
        {/* Hero */}
        <section className={styles.hero} aria-labelledby="dashboard-heading">
          <div className={styles.heroContent}>
            <div className={styles.heroBadge} aria-label="World Cup 2026">⚽ FIFA World Cup 2026</div>
            <h1 id="dashboard-heading" className={styles.heroTitle}>
              Welcome back, <span className={styles.heroName}>{session.user?.name?.split(" ")[0]}</span>
            </h1>
            <p className={styles.heroSub}>
              Your AI-powered stadium operations hub. Select your role below to personalize your experience.
            </p>
            <div className={styles.stadiumPicker}>
              <label htmlFor="stadium-select">📍 Your Stadium:</label>
              <select
                id="stadium-select"
                className="select"
                value={selectedStadium}
                onChange={(e) => setSelectedStadium(e.target.value)}
                aria-label="Select your current stadium"
                style={{ width: "auto", minWidth: 200 }}
              >
                {STADIUMS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <div className={styles.content}>
          {/* Stats row */}
          <section aria-label="Event statistics">
            <div className="grid-4" style={{ marginBottom: 32 }}>
              {STATS.map((stat) => (
                <div key={stat.label} className={`card ${styles.statCard}`} aria-label={`${stat.label}: ${stat.value}`}>
                  <div className={styles.statIcon} aria-hidden="true">{stat.icon}</div>
                  <div className={styles.statValue}>{stat.value}</div>
                  <div className={styles.statLabel}>{stat.label}</div>
                  <div className={styles.statDelta}>{stat.delta}</div>
                </div>
              ))}
            </div>
          </section>

          <div className={styles.lower}>
            {/* Persona selector */}
            <section className={styles.personaSection} aria-labelledby="persona-heading">
              <h2 id="persona-heading" className={styles.sectionTitle}>Your Role</h2>
              <p className={styles.sectionSub}>Choose your role to get personalized AI assistance</p>
              <div className={styles.personaGrid} role="radiogroup" aria-label="Select your role">
                {PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    className={`${styles.personaCard} ${selectedPersona === p.id ? styles.personaActive : ""}`}
                    onClick={() => handlePersonaChange(p.id)}
                    role="radio"
                    aria-checked={selectedPersona === p.id}
                    aria-label={`Select ${p.label} role: ${p.desc}`}
                    style={{ "--p-color": p.color } as React.CSSProperties}
                    type="button"
                  >
                    <span className={styles.personaIcon} aria-hidden="true">{p.icon}</span>
                    <span className={styles.personaLabel}>{p.label}</span>
                    <span className={styles.personaDesc}>{p.desc}</span>
                    {selectedPersona === p.id && (
                      <span className={styles.personaCheck} aria-hidden="true">✓</span>
                    )}
                  </button>
                ))}
              </div>
              {saving && <p className={styles.savingMsg} role="status" aria-live="polite">Saving...</p>}
              {saved && <p className={styles.savedMsg} role="status" aria-live="polite">✓ Role updated!</p>}
            </section>

            {/* Quick actions */}
            <section className={styles.actionsSection} aria-labelledby="actions-heading">
              <h2 id="actions-heading" className={styles.sectionTitle}>
                Quick Actions
                <span className={styles.personaBadge} style={{ color: personaData.color }}>
                  {personaData.icon} {personaData.label}
                </span>
              </h2>
              <div className={styles.actionsGrid}>
                {actions.map((action) => (
                  <a
                    key={action.label}
                    href={action.href}
                    className={styles.actionCard}
                    aria-label={action.label}
                  >
                    <span className={styles.actionIcon} aria-hidden="true">{action.icon}</span>
                    <span className={styles.actionLabel}>{action.label}</span>
                    <span className={styles.actionArrow} aria-hidden="true">→</span>
                  </a>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
