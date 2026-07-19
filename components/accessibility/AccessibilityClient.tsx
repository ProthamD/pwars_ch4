"use client";
import { useState, useCallback } from "react";
import { Session } from "next-auth";
import Navbar from "@/components/Navbar";
import styles from "./AccessibilityClient.module.css";
import { scoreToGrade, scoreToStatus, DEMO_ROUTES, type AccessibilityReport, type EnrichedViolation } from "@/lib/accessibilityUtils";

interface Props { session: Session; }

// ─── Icons ────────────────────────────────────────────────────────────────────

const IcoShield  = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
const IcoScan    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const IcoCheck   = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoWarn    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const IcoCrit    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>;
const IcoInfo    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
const IcoCode    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>;
const IcoRoute   = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12h18M3 6h18M3 18h18"/></svg>;
const IcoAi      = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/></svg>;
const IcoExtLink = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>;

// ─── Impact config ────────────────────────────────────────────────────────────

const IMPACT_CONFIG = {
  critical: { color: "#ef4444", bg: "rgba(239,68,68,0.12)",  border: "rgba(239,68,68,0.3)",  Icon: IcoCrit,  label: "Critical" },
  serious:  { color: "#f97316", bg: "rgba(249,115,22,0.12)", border: "rgba(249,115,22,0.3)", Icon: IcoWarn,  label: "Serious"  },
  moderate: { color: "#f59e0b", bg: "rgba(245,158,11,0.12)", border: "rgba(245,158,11,0.3)", Icon: IcoInfo,  label: "Moderate" },
  minor:    { color: "#3b82f6", bg: "rgba(59,130,246,0.12)", border: "rgba(59,130,246,0.3)", Icon: IcoInfo,  label: "Minor"    },
  unknown:  { color: "#8899bb", bg: "rgba(136,153,187,0.1)", border: "rgba(136,153,187,0.2)",Icon: IcoInfo,  label: "Unknown"  },
} as const;

// ─── Grade display ────────────────────────────────────────────────────────────

function gradeColor(grade: string): string {
  return { A: "#22c55e", B: "#00d4aa", C: "#f59e0b", D: "#f97316", F: "#ef4444" }[grade] ?? "#8899bb";
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ScoreRing({ score, size = 88 }: { score: number; size?: number }) {
  const grade = scoreToGrade(score);
  const status = scoreToStatus(score);
  const color = gradeColor(grade);
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;

  return (
    <div className={styles.ring} style={{ width: size, height: size }} aria-label={`Accessibility score: ${score} out of 100, grade ${grade}`}>
      <svg width={size} height={size} viewBox="0 0 88 88" aria-hidden="true">
        <circle cx="44" cy="44" r={r} stroke="rgba(255,255,255,0.07)" strokeWidth="8" fill="none"/>
        <circle cx="44" cy="44" r={r}
          stroke={color} strokeWidth="8" fill="none"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 44 44)"
          style={{ transition: "stroke-dasharray 0.8s ease" }}
        />
      </svg>
      <div className={styles.ringInner}>
        <span className={styles.ringGrade} style={{ color }}>{grade}</span>
        <span className={styles.ringScore}>{score}</span>
      </div>
      <div className={styles.ringStatus} style={{ color }}>{status}</div>
    </div>
  );
}

function ViolationCard({ v, index }: { v: EnrichedViolation; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const impact = v.severity as keyof typeof IMPACT_CONFIG;
  const cfg = IMPACT_CONFIG[impact] ?? IMPACT_CONFIG.unknown;
  const { Icon } = cfg;

  return (
    <div
      className={styles.violationCard}
      style={{ borderLeft: `3px solid ${cfg.color}`, animationDelay: `${index * 60}ms` }}
      aria-label={`Violation: ${v.id}, severity ${cfg.label}`}
    >
      <div className={styles.vHeader} onClick={() => setExpanded(e => !e)} role="button" aria-expanded={expanded} tabIndex={0}
        onKeyDown={e => (e.key === "Enter" || e.key === " ") && setExpanded(x => !x)}>
        <span className={styles.vImpact} style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}>
          <Icon /> {cfg.label}
        </span>
        <span className={styles.vId}>{v.id}</span>
        <span className={styles.vChevron} style={{ transform: expanded ? "rotate(180deg)" : "rotate(0deg)" }}>▾</span>
      </div>

      <p className={styles.vDesc}>{v.explanation}</p>

      {/* Affected element */}
      {v.elementSample && (
        <pre className={styles.vElement} aria-label="Affected HTML element"><code>{v.elementSample}</code></pre>
      )}

      {/* Expanded: fix snippet + links */}
      {expanded && (
        <div className={styles.vExpanded}>
          {v.fixSnippet && (
            <div className={styles.fixBlock}>
              <div className={styles.fixLabel}><IcoCode /> <IcoAi /> AI-Suggested Fix</div>
              <pre className={styles.fixCode} aria-label="Suggested code fix"><code>{v.fixSnippet}</code></pre>
              <p className={styles.fixDisclaimer}>⚠ Review before applying. Never auto-apply AI-suggested code.</p>
            </div>
          )}
          <a href={v.helpUrl} target="_blank" rel="noopener noreferrer" className={styles.helpLink}>
            <IcoExtLink /> WCAG guidance for {v.id}
          </a>
        </div>
      )}
    </div>
  );
}

function RouteReportCard({ report, selected, onSelect }: {
  report: AccessibilityReport;
  selected: boolean;
  onSelect: () => void;
}) {
  const grade = scoreToGrade(report.score);
  const color = gradeColor(grade);

  return (
    <button
      className={`${styles.routeCard} ${selected ? styles.routeCardActive : ""}`}
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`Route ${report.route}, score ${report.score}, grade ${grade}`}
    >
      <div className={styles.routeTop}>
        <span className={styles.routeGrade} style={{ color }}>{grade}</span>
        <span className={styles.routeScore} style={{ color }}>{report.score}</span>
      </div>
      <p className={styles.routePath}>{report.route}</p>
      <div className={styles.routeCounts}>
        {report.criticalCount > 0 && <span style={{ color: "#ef4444" }}>{report.criticalCount} crit</span>}
        {report.seriousCount  > 0 && <span style={{ color: "#f97316" }}>{report.seriousCount} ser</span>}
        {report.moderateCount > 0 && <span style={{ color: "#f59e0b" }}>{report.moderateCount} mod</span>}
        {report.totalViolations === 0 && <span style={{ color: "#22c55e" }}>✓ Clean</span>}
      </div>
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AccessibilityClient({ session }: Props) {
  const [reports, setReports]           = useState<AccessibilityReport[]>([]);
  const [overallScore, setOverallScore] = useState<number | null>(null);
  const [totalViolations, setTotal]     = useState<number | null>(null);
  const [loading, setLoading]           = useState(false);
  const [selectedRoute, setSelected]    = useState<string | null>(null);
  const [error, setError]               = useState<string | null>(null);
  const [source, setSource]             = useState<"db" | "demo" | "scan" | null>(null);

  /** Fetch stored / demo reports on load */
  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/accessibility");
      const data = await res.json();
      if (data.reports?.length) {
        setReports(data.reports);
        const avg = Math.round(data.reports.reduce((s: number, r: AccessibilityReport) => s + r.score, 0) / data.reports.length);
        setOverallScore(avg);
        setTotal(data.reports.reduce((s: number, r: AccessibilityReport) => s + r.totalViolations, 0));
        setSelected(data.reports[0]?.route ?? null);
        setSource(data.source ?? "demo");
      }
    } catch {
      setError("Failed to load reports. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  /** Trigger a fresh scan */
  const runScan = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/accessibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ routes: DEMO_ROUTES, demo: true }),
      });
      const data = await res.json();
      if (data.reports?.length) {
        setReports(data.reports);
        setOverallScore(data.overallScore);
        setTotal(data.totalViolations);
        setSelected(data.reports[0]?.route ?? null);
        setSource("scan");
      }
    } catch {
      setError("Scan failed. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const selectedReport = reports.find(r => r.route === selectedRoute) ?? null;
  const persona = (session.user as { persona?: string }).persona ?? "fan";
  const isPrivileged = persona === "staff" || persona === "organizer";

  return (
    <div className={styles.page}>
      <Navbar session={session} />
      <div className={styles.body}>

        {/* Header */}
        <section className={styles.header}>
          <h1 className={styles.title}><IcoShield /> Accessibility Scanner</h1>
          <p className={styles.subtitle}>
            WCAG 2.1 AA compliance audit · AI-powered fix suggestions · Axe-core rule engine
          </p>
          <div className={styles.headerActions}>
            {reports.length === 0 ? (
              <button className="btn btn-primary btn-lg" onClick={loadReports} disabled={loading} type="button" id="load-reports-btn">
                {loading ? <><span className="spinner" aria-hidden="true"/> Loading...</> : <><IcoScan /> Load Reports</>}
              </button>
            ) : (
              <button className="btn btn-secondary" onClick={runScan} disabled={loading} type="button" id="run-scan-btn">
                {loading ? <><span className="spinner" aria-hidden="true"/> Scanning...</> : <><IcoScan /> Re-scan All Routes</>}
              </button>
            )}
            {source && (
              <span className={styles.sourceTag}>
                {source === "scan" ? "Fresh scan" : source === "db" ? "From database" : "Demo data"}
              </span>
            )}
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className={styles.errorBanner} role="alert">
            <IcoWarn /> {error}
          </div>
        )}

        {/* Empty state */}
        {reports.length === 0 && !loading && !error && (
          <div className={styles.emptyState} role="status">
            <IcoShield />
            <h2>No scan results yet</h2>
            <p>Click <strong>Load Reports</strong> to see accessibility scores for all StadiumIQ pages, or <strong>Re-scan All Routes</strong> to run a fresh audit.</p>
            <ul className={styles.featureList} aria-label="Scanner features">
              <li><IcoCheck /> Detects WCAG 2.1 AA violations</li>
              <li><IcoCheck /> AI-generated plain-language fix suggestions</li>
              <li><IcoCheck /> Per-page score (0–100) with letter grade</li>
              <li><IcoCheck /> Graceful fallback if AI is unavailable</li>
            </ul>
          </div>
        )}

        {/* Main dashboard */}
        {reports.length > 0 && (
          <div className={styles.dashboard}>

            {/* Summary cards */}
            <div className={styles.summaryRow} role="region" aria-label="Overall accessibility summary">
              <div className={styles.summaryCard}>
                <div className={styles.summaryTop}>
                  <ScoreRing score={overallScore ?? 0} />
                  <div className={styles.summaryMeta}>
                    <p className={styles.summaryLabel}>Overall Score</p>
                    <p className={styles.summaryHint}>{reports.length} routes scanned</p>
                    {totalViolations !== null && (
                      <p className={styles.summaryHint}>{totalViolations} total violation{totalViolations !== 1 ? "s" : ""} found</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Counts by severity */}
              {[
                { label: "Critical", key: "criticalCount" as const, color: "#ef4444" },
                { label: "Serious",  key: "seriousCount"  as const, color: "#f97316" },
                { label: "Moderate", key: "moderateCount" as const, color: "#f59e0b" },
              ].map(({ label, key, color }) => {
                const total = reports.reduce((s, r) => s + r[key], 0);
                return (
                  <div key={key} className={styles.countCard} aria-label={`${label} violations: ${total}`}>
                    <span className={styles.countNum} style={{ color }}>{total}</span>
                    <span className={styles.countLabel}>{label}</span>
                    <span className={styles.countSub}>violations</span>
                  </div>
                );
              })}

              {/* Clean routes */}
              <div className={styles.countCard} aria-label={`Clean routes: ${reports.filter(r => r.totalViolations === 0).length}`}>
                <span className={styles.countNum} style={{ color: "#22c55e" }}>
                  {reports.filter(r => r.totalViolations === 0).length}
                </span>
                <span className={styles.countLabel} style={{ color: "#22c55e" }}>Clean</span>
                <span className={styles.countSub}>routes</span>
              </div>
            </div>

            {/* Staff-only notice */}
            {!isPrivileged && (
              <div className={styles.infoBanner} role="note">
                <IcoInfo /> Issues are assigned to <strong>Staff</strong> for review and remediation.
              </div>
            )}

            {/* Route grid + detail */}
            <div className={styles.mainLayout}>

              {/* Route cards (left sidebar) */}
              <nav className={styles.routeList} aria-label="Route report list">
                <p className={styles.routeListTitle}><IcoRoute /> Routes</p>
                {reports.map(r => (
                  <RouteReportCard
                    key={r.route}
                    report={r}
                    selected={selectedRoute === r.route}
                    onSelect={() => setSelected(r.route)}
                  />
                ))}
              </nav>

              {/* Detail panel */}
              {selectedReport && (
                <div className={styles.detail} role="region" aria-label={`Report for ${selectedReport.route}`}>
                  <div className={styles.detailHeader}>
                    <div>
                      <h2 className={styles.detailRoute}>{selectedReport.route}</h2>
                      <p className={styles.detailTime}>
                        Scanned {new Date(selectedReport.timestamp).toLocaleString()}
                        {selectedReport.aiEnriched && (
                          <span className={styles.aiTag}><IcoAi /> AI enriched</span>
                        )}
                      </p>
                    </div>
                    <ScoreRing score={selectedReport.score} />
                  </div>

                  {/* Violation breakdown bar */}
                  {selectedReport.totalViolations > 0 && (
                    <div className={styles.breakdown} aria-label="Violation severity breakdown">
                      {[
                        { count: selectedReport.criticalCount, color: "#ef4444", label: "Critical" },
                        { count: selectedReport.seriousCount,  color: "#f97316", label: "Serious"  },
                        { count: selectedReport.moderateCount, color: "#f59e0b", label: "Moderate" },
                        { count: selectedReport.minorCount,    color: "#3b82f6", label: "Minor"    },
                      ].filter(x => x.count > 0).map(({ count, color, label }) => (
                        <div key={label} className={styles.bkChip} style={{ background: `${color}18`, border: `1px solid ${color}40`, color }}>
                          {count} {label}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Violations list */}
                  {selectedReport.violations.length === 0 ? (
                    <div className={styles.cleanBanner} role="status">
                      <IcoCheck /> No violations found on this route. Excellent!
                    </div>
                  ) : (
                    <div className={styles.violationList} aria-label="Violations">
                      {selectedReport.violations.map((v, i) => (
                        <ViolationCard key={`${v.id}-${i}`} v={v} index={i} />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* CI reminder (staff/organizer only) */}
            {isPrivileged && (
              <div className={styles.ciBox} role="complementary" aria-label="CI integration info">
                <p className={styles.ciTitle}>CI Gate</p>
                <p className={styles.ciDesc}>
                  This scanner runs automatically on every pull request via GitHub Actions.
                  Builds fail if new <strong>critical</strong> violations are introduced.
                  See <code>.github/workflows/accessibility-ci.yml</code>.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
