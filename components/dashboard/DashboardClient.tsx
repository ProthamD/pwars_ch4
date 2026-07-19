"use client";

import { useState } from "react";
import { Session } from "next-auth";
import Navbar from "@/components/Navbar";
import styles from "./DashboardClient.module.css";

interface DashboardClientProps { session: Session; }

const STADIUMS = [
  "MetLife Stadium","SoFi Stadium","AT&T Stadium","Levi's Stadium",
  "Hard Rock Stadium","Gillette Stadium","Arrowhead Stadium","Rose Bowl",
  "Seattle's Lumen Field","BC Place","Estadio Azteca","Estadio BBVA Bancomer",
];

// SVG icons inline
const IcoStadium = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M2 20h20M4 20V8l8-6 8 6v12"/><path d="M9 20v-5h6v5"/></svg>;
const IcoMatch   = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 000 20"/><path d="M2 12h20"/><path d="M12 2c2.76 3.33 4 6.67 4 10s-1.24 6.67-4 10"/><path d="M12 2c-2.76 3.33-4 6.67-4 10s1.24 6.67 4 10"/></svg>;
const IcoFans    = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>;
const IcoAI      = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>;
const IcoNav     = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>;
const IcoFood    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z"/></svg>;
const IcoBus     = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"/><path d="M16 8h4l3 3v3h-7V8zM1 17h18M5 21l-1-4M19 21l-1-4"/><circle cx="5.5" cy="18.5" r="1.5"/><circle cx="18.5" cy="18.5" r="1.5"/></svg>;
const IcoAccess  = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="4" r="2"/><path d="M5 22l4-8 3 2 3-2 4 8M12 6v6"/></svg>;
const IcoChart   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>;
const IcoAlert   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const IcoReport  = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>;
const IcoStaff   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>;
const IcoZone    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const IcoHelp    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const IcoGlobe   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>;
const IcoClip    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>;
const IcoTool    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>;
const IcoRecycle = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><polyline points="23 20 23 14 17 14"/><path d="M20.49 9A9 9 0 005.64 5.64L1 10M23 14l-4.64 4.36A9 9 0 013.51 15"/></svg>;
const IcoZap     = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>;
const IcoShield  = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
const IcoCheck   = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoPin     = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>;

const STATS = [
  { label:"Active Stadiums", value:"16", Icon:IcoStadium, delta:"+3 countries" },
  { label:"Match Days",      value:"104", Icon:IcoMatch,   delta:"Jun–Jul 2026" },
  { label:"Expected Fans",   value:"5M+", Icon:IcoFans,    delta:"globally" },
  { label:"AI Queries/day",  value:"50K+",Icon:IcoAI,      delta:"real-time" },
];

const PERSONAS = [
  { id:"fan",       Icon:IcoMatch,   label:"Fan",          desc:"Navigate, find facilities, match info", color:"#3b82f6" },
  { id:"organizer", Icon:IcoChart,   label:"Organizer",    desc:"Crowd management, ops intelligence",    color:"#f59e0b" },
  { id:"volunteer", Icon:IcoStaff,   label:"Volunteer",    desc:"Zone briefings, escalation support",    color:"#22c55e" },
  { id:"staff",     Icon:IcoTool,    label:"Venue Staff",  desc:"Maintenance, sustainability, safety",   color:"#8b5cf6" },
];

const QUICK_ACTIONS: Record<string,{Icon:()=>React.ReactNode;label:string;href:string}[]> = {
  fan: [
    { Icon:IcoNav,    label:"Find my seat",        href:"/navigation" },
    { Icon:IcoFood,   label:"Nearest food court",  href:"/assistant"  },
    { Icon:IcoBus,    label:"Transport options",   href:"/assistant"  },
    { Icon:IcoAccess, label:"Accessibility routes",href:"/navigation"  },
  ],
  organizer: [
    { Icon:IcoChart,  label:"Crowd heatmap",     href:"/navigation" },
    { Icon:IcoAlert,  label:"Active alerts",     href:"/alerts"     },
    { Icon:IcoReport, label:"Generate report",   href:"/assistant"  },
    { Icon:IcoStaff,  label:"Staff assignments", href:"/assistant"  },
  ],
  volunteer: [
    { Icon:IcoZone,  label:"My zone briefing",    href:"/assistant" },
    { Icon:IcoAlert, label:"Escalation guide",    href:"/assistant" },
    { Icon:IcoGlobe, label:"Translate for fan",   href:"/assistant" },
    { Icon:IcoClip,  label:"Handover report",     href:"/assistant" },
  ],
  staff: [
    { Icon:IcoTool,    label:"Maintenance check",  href:"/assistant" },
    { Icon:IcoRecycle, label:"Sustainability log",  href:"/assistant" },
    { Icon:IcoZap,     label:"Energy alerts",       href:"/alerts"   },
    { Icon:IcoShield,  label:"Safety protocol",     href:"/assistant" },
  ],
};

export default function DashboardClient({ session }: DashboardClientProps) {
  const currentPersona = (session.user as { persona?: string }).persona ?? "fan";
  const [selectedPersona, setSelectedPersona] = useState(currentPersona);
  const [selectedStadium, setSelectedStadium] = useState("MetLife Stadium");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);

  const handlePersonaChange = async (persona: string) => {
    setSelectedPersona(persona); setSaving(true); setSaved(false);
    try {
      await fetch("/api/user/persona", {
        method:"PATCH", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ persona }),
      });
      setSaved(true); setTimeout(()=>setSaved(false),2000);
    } catch {} finally { setSaving(false); }
  };

  const personaData = PERSONAS.find(p=>p.id===selectedPersona) ?? PERSONAS[0];
  const actions = QUICK_ACTIONS[selectedPersona] ?? QUICK_ACTIONS.fan;

  return (
    <div className={styles.page}>
      <Navbar session={session}/>
      <div className={styles.body}>

        {/* Hero */}
        <section className={styles.hero}>
          <div className={styles.heroContent}>
            <div className={styles.heroBadge}>
              <IcoMatch/> FIFA World Cup 2026
            </div>
            <h1 className={styles.heroTitle}>
              Welcome back, <span className={styles.heroName}>{session.user?.name?.split(" ")[0]}</span>
            </h1>
            <p className={styles.heroSub}>AI-powered stadium operations hub. Select your role to personalize.</p>
            <div className={styles.stadiumPicker}>
              <label htmlFor="stadium-select">
                <IcoPin/> Your Stadium:
              </label>
              <select id="stadium-select" className="select" value={selectedStadium}
                onChange={e=>setSelectedStadium(e.target.value)}
                style={{width:"auto",minWidth:200}}>
                {STADIUMS.map(s=><option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </section>

        <div className={styles.content}>
          {/* Stats */}
          <section aria-label="Event statistics">
            <div className="grid-4" style={{marginBottom:32}}>
              {STATS.map(stat=>(
                <div key={stat.label} className={`card ${styles.statCard}`}>
                  <div className={styles.statIcon}><stat.Icon/></div>
                  <div className={styles.statValue}>{stat.value}</div>
                  <div className={styles.statLabel}>{stat.label}</div>
                  <div className={styles.statDelta}>{stat.delta}</div>
                </div>
              ))}
            </div>
          </section>

          <div className={styles.lower}>
            {/* Persona */}
            <section className={styles.personaSection}>
              <h2 className={styles.sectionTitle}>Your Role</h2>
              <p className={styles.sectionSub}>Choose your role to get personalized AI assistance</p>
              <div className={styles.personaGrid} role="radiogroup" aria-label="Select your role">
                {PERSONAS.map(p=>(
                  <button key={p.id}
                    className={`${styles.personaCard} ${selectedPersona===p.id?styles.personaActive:""}`}
                    onClick={()=>handlePersonaChange(p.id)}
                    role="radio" aria-checked={selectedPersona===p.id}
                    style={{"--p-color":p.color} as React.CSSProperties} type="button">
                    <span className={styles.personaIcon} style={{color:p.color}}><p.Icon/></span>
                    <span className={styles.personaLabel}>{p.label}</span>
                    <span className={styles.personaDesc}>{p.desc}</span>
                    {selectedPersona===p.id && (
                      <span className={styles.personaCheck}><IcoCheck/></span>
                    )}
                  </button>
                ))}
              </div>
              {saving && <p className={styles.savingMsg} role="status">Saving...</p>}
              {saved  && <p className={styles.savedMsg}  role="status"><IcoCheck/> Role updated!</p>}
            </section>

            {/* Quick actions */}
            <section className={styles.actionsSection}>
              <h2 className={styles.sectionTitle}>
                Quick Actions
                <span className={styles.personaBadge} style={{color:personaData.color}}>
                  <personaData.Icon/> {personaData.label}
                </span>
              </h2>
              <div className={styles.actionsGrid}>
                {actions.map(action=>(
                  <a key={action.label} href={action.href} className={styles.actionCard} aria-label={action.label}>
                    <span className={styles.actionIcon}><action.Icon/></span>
                    <span className={styles.actionLabel}>{action.label}</span>
                    <span className={styles.actionArrow}>→</span>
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
