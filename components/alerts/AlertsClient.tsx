"use client";

import { useState, useEffect, useCallback } from "react";
import { Session } from "next-auth";
import Navbar from "@/components/Navbar";
import styles from "./AlertsClient.module.css";

interface Alert {
  _id: string;
  title: string;
  message: string;
  severity: "low" | "medium" | "high" | "critical";
  category: string;
  stadium: string;
  zone: string;
  aiRecommendation: string;
  isActive: boolean;
  createdAt: string;
}

interface AlertsClientProps { session: Session; }

// SVG icon components
const IcoCritical = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
const IcoHigh     = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const IcoMedium   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const IcoLow      = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>;
const IcoCrowd    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>;
const IcoShield   = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
const IcoBus      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"/><path d="M16 8h4l3 3v3h-7V8z"/><circle cx="5.5" cy="18.5" r="1.5"/><circle cx="18.5" cy="18.5" r="1.5"/></svg>;
const IcoTool     = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>;
const IcoCloud    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 10h-1.26A8 8 0 109 20h9a5 5 0 000-10z"/></svg>;
const IcoLock     = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>;
const IcoCross    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8h1a4 4 0 010 8h-1"/><rect x="2" y="9" width="11" height="6" rx="1"/><line x1="6" y1="12" x2="16" y2="12"/></svg>;
const IcoRefresh  = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>;
const IcoBot      = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4M8 14v1M16 14v1"/></svg>;
const IcoOk       = () => <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoPin      = () => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>;

const SEVERITY_CONFIG = {
  critical: { color: "#ef4444", bg: "rgba(239,68,68,0.1)",  label: "CRITICAL", Icon: IcoCritical },
  high:     { color: "#f97316", bg: "rgba(249,115,22,0.1)", label: "HIGH",     Icon: IcoHigh     },
  medium:   { color: "#f59e0b", bg: "rgba(245,158,11,0.1)", label: "MEDIUM",   Icon: IcoMedium   },
  low:      { color: "#22c55e", bg: "rgba(34,197,94,0.1)",  label: "LOW",      Icon: IcoLow      },
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  crowd: <IcoCrowd/>, safety: <IcoShield/>, transport: <IcoBus/>,
  maintenance: <IcoTool/>, weather: <IcoCloud/>, security: <IcoLock/>, medical: <IcoCross/>,
};

// Simulated demo alerts for showcase
const DEMO_ALERTS: Alert[] = [
  { _id: "1", title: "High crowd density at Gate C", message: "Gate C is operating at 94% capacity. Fan flow is significantly slowed. Consider redirecting fans to Gate B or D.", severity: "critical", category: "crowd", stadium: "MetLife Stadium", zone: "Gate C", aiRecommendation: "Deploy 3 additional stewards to Gate C. Open overflow lane and activate digital signage to redirect fans to Gate B. Estimated resolution: 15 minutes.", isActive: true, createdAt: new Date(Date.now() - 300000).toISOString() },
  { _id: "2", title: "Shuttle bus delay — Lot P3", message: "Shuttle service from Parking Lot P3 is delayed by 20 minutes due to traffic congestion on Route 3.", severity: "high", category: "transport", stadium: "MetLife Stadium", zone: "Lot P3", aiRecommendation: "Notify waiting fans via app and stadium screens. Dispatch 2 additional buses from standby. Coordinate with traffic control for priority lane access.", isActive: true, createdAt: new Date(Date.now() - 600000).toISOString() },
  { _id: "3", title: "Medical assistance required — Section 228", message: "A fan reported feeling unwell in Section 228, Row 14. Medical team has been notified.", severity: "high", category: "medical", stadium: "MetLife Stadium", zone: "Section 228", aiRecommendation: "Medical team should approach from Concourse 2 access point. Clear aisle for stretcher access if needed. Alert nearest first aid post.", isActive: true, createdAt: new Date(Date.now() - 120000).toISOString() },
  { _id: "4", title: "Restroom maintenance — North Concourse", message: "Restrooms on North Concourse Level 2 are closed for emergency cleaning. Estimated reopening: 30 minutes.", severity: "medium", category: "maintenance", stadium: "MetLife Stadium", zone: "North Concourse L2", aiRecommendation: "Update digital signage to direct fans to East Concourse Level 2 restrooms. Post temporary signage at the entrance.", isActive: true, createdAt: new Date(Date.now() - 900000).toISOString() },
  { _id: "5", title: "Weather advisory — Strong winds forecast", message: "Wind speeds expected to reach 35 mph during the match. Monitor open-air sections and secure any loose materials.", severity: "medium", category: "weather", stadium: "MetLife Stadium", zone: "Open Sections", aiRecommendation: "Secure banners and temporary structures. Brief stewards on fan safety in exposed sections. Have extra ponchos available at merchandise stands.", isActive: true, createdAt: new Date(Date.now() - 1800000).toISOString() },
  { _id: "6", title: "Merchandise stand restocking needed", message: "South concourse merchandise Stand 7 is running low on official match jerseys. Restocking required.", severity: "low", category: "maintenance", stadium: "MetLife Stadium", zone: "South Concourse S7", aiRecommendation: "Contact warehouse team for urgent restock. Estimated delivery from storage: 20 minutes. Display 'Limited Stock' sign in the interim.", isActive: true, createdAt: new Date(Date.now() - 2400000).toISOString() },
];

/**
 * Real-time alerts dashboard with severity filtering and AI recommendations.
 */
export default function AlertsClient({ session }: AlertsClientProps) {
  const [alerts, setAlerts] = useState<Alert[]>(DEMO_ALERTS);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/alerts?stadium=MetLife%20Stadium");
      if (res.ok) {
        const data = await res.json();
        if (data.alerts?.length > 0) setAlerts(data.alerts);
      }
    } catch {
      // keep demo data
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  const filtered = filter === "all" ? alerts : alerts.filter((a) => a.severity === filter);
  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  alerts.forEach((a) => { counts[a.severity] = (counts[a.severity] ?? 0) + 1; });

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m ago`;
    return `${Math.floor(m / 60)}h ago`;
  };

  return (
    <div className={styles.page}>
      <Navbar session={session} />
      <div className={styles.body}>
        {/* Header */}
        <section className={styles.header} aria-labelledby="alerts-heading">
          <div className={styles.headerInner}>
            <div>
              <h1 id="alerts-heading" className={styles.title}>
                <IcoCritical/> Live Stadium Alerts
              </h1>
              <p className={styles.subtitle}>
                Real-time operational alerts with AI-powered recommendations · MetLife Stadium
              </p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={fetchAlerts} disabled={loading} aria-label="Refresh alerts" type="button">
              {loading ? <span className="spinner" aria-hidden="true"/> : <><IcoRefresh/> Refresh</>}
            </button>
          </div>

          {/* Severity summary */}
          <div className={styles.summary} role="group" aria-label="Alert severity summary">
            {(["critical","high","medium","low"] as const).map((sev) => {
              const cfg = SEVERITY_CONFIG[sev];
              return (
                <button key={sev}
                  className={`${styles.summaryCard} ${filter === sev ? styles.summaryActive : ""}`}
                  onClick={() => setFilter(filter === sev ? "all" : sev)}
                  style={{ "--s-color": cfg.color } as React.CSSProperties}
                  aria-pressed={filter === sev} type="button"
                  aria-label={`Filter by ${sev}. ${counts[sev]} alert${counts[sev] !== 1 ? "s" : ""}`}>
                  <span className={styles.summaryIcon} style={{color:cfg.color}}><cfg.Icon/></span>
                  <span className={styles.summaryCount} style={{ color: cfg.color }}>{counts[sev]}</span>
                  <span className={styles.summaryLabel}>{cfg.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Alert list */}
        <div className={styles.content}>
          <div
            role="feed"
            aria-label={`${filtered.length} active alerts`}
            aria-busy={loading}
          >
            {filtered.length === 0 ? (
              <div className={styles.empty} role="status">
                <IcoOk/>
                <p>No {filter !== "all" ? filter : ""} alerts at this time</p>
              </div>
            ) : (
              filtered.map((alert) => {
                const cfg = SEVERITY_CONFIG[alert.severity];
                const isOpen = expanded === alert._id;
                return (
                  <article
                    key={alert._id}
                    className={styles.alertCard}
                    style={{ "--s-color": cfg.color, "--s-bg": cfg.bg } as React.CSSProperties}
                    aria-label={`${cfg.label} alert: ${alert.title}`}
                  >
                    <div className={styles.alertTop}>
                      <div className={styles.alertLeft}>
                        <span className={styles.severityDot} style={{ background: cfg.color }} aria-hidden="true"/>
                        <span className={styles.catIcon} style={{color:cfg.color}} aria-hidden="true">{CATEGORY_ICONS[alert.category] ?? <IcoPin/>}</span>
                        <div>
                          <h3 className={styles.alertTitle}>{alert.title}</h3>
                          <div className={styles.alertMeta}>
                            <span>{alert.zone}</span>
                            <span aria-hidden="true">·</span>
                            <time dateTime={alert.createdAt}>{timeAgo(alert.createdAt)}</time>
                            <span
                              className={styles.sevBadge}
                              style={{ color: cfg.color, background: cfg.bg }}
                              aria-label={`Severity: ${cfg.label}`}
                            >
                              {cfg.label}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        className={styles.expandBtn}
                        onClick={() => setExpanded(isOpen ? null : alert._id)}
                        aria-expanded={isOpen}
                        aria-controls={`alert-detail-${alert._id}`}
                        aria-label={isOpen ? "Collapse alert details" : "Expand alert details"}
                        type="button"
                      >
                        {isOpen ? "▲" : "▼"}
                      </button>
                    </div>

                    {isOpen && (
                      <div id={`alert-detail-${alert._id}`} className={styles.alertDetail}>
                        <p className={styles.alertMsg}>{alert.message}</p>
                        {alert.aiRecommendation && (
                          <div className={styles.aiRec} role="note" aria-label="AI recommendation">
                            <span className={styles.aiRecLabel}><IcoBot/> AI Recommendation</span>
                            <p>{alert.aiRecommendation}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
