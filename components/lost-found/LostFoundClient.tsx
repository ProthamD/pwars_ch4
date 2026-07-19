"use client";
import { useState } from "react";
import { Session } from "next-auth";
import Navbar from "@/components/Navbar";
import styles from "./LostFoundClient.module.css";

interface Props { session: Session; }

const CATEGORY_COLORS: Record<string,string> = {
  bag:"#3b82f6", bottle:"#22c55e", phone:"#f59e0b",
  clothing:"#8b5cf6", accessories:"#00d4aa", wallet:"#ef4444", electronics:"#f97316",
};

const IcoSearch  = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>;
const IcoUpload  = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const IcoCheck   = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoPin     = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const IcoClock   = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const IcoPackage = () => <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>;

interface Match {
  id: string; description: string; location: string; color: string;
  time: string; category: string; confidence: number; autoSuggest: boolean;
}

export default function LostFoundClient({ session }: Props) {
  const [tab, setTab]         = useState<"search"|"report">("search");
  const [query, setQuery]     = useState("");
  const [location, setLocation] = useState("");
  const [matches, setMatches] = useState<Match[]|null>(null);
  const [searching, setSearching] = useState(false);
  const [reportDesc, setReportDesc] = useState("");
  const [reportLoc, setReportLoc]   = useState("");
  const [reporting, setReporting]   = useState(false);
  const [reported, setReported]     = useState(false);
  const [claimed, setClaimed]       = useState<Set<string>>(new Set());

  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true); setMatches(null);
    try {
      const res = await fetch("/api/lost-items", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ description: query, action:"match" }),
      });
      const data = await res.json();
      setMatches(data.matches ?? []);
    } catch { setMatches([]); }
    finally { setSearching(false); }
  };

  const handleReport = async () => {
    if (!reportDesc.trim()) return;
    setReporting(true);
    try {
      await fetch("/api/lost-items", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ description: reportDesc, location: reportLoc }),
      });
      setReported(true); setReportDesc(""); setReportLoc("");
    } catch {}
    finally { setReporting(false); }
  };

  const confidenceColor = (c: number) =>
    c >= 60 ? "#22c55e" : c >= 35 ? "#f59e0b" : "#64748b";

  return (
    <div className={styles.page}>
      <Navbar session={session}/>
      <div className={styles.body}>
        <section className={styles.header}>
          <h1 className={styles.title}>
            <IcoPackage/>
            Lost &amp; Found
          </h1>
          <p className={styles.subtitle}>
            AI-powered item matching · MetLife Stadium · FIFA World Cup 2026
          </p>
        </section>

        {/* Tabs */}
        <div className={styles.tabs} role="tablist">
          <button className={`${styles.tab} ${tab==="search"?styles.tabActive:""}`}
            onClick={()=>{setTab("search");setMatches(null);}} role="tab" aria-selected={tab==="search"} type="button">
            <IcoSearch/> Find My Item
          </button>
          <button className={`${styles.tab} ${tab==="report"?styles.tabActive:""}`}
            onClick={()=>setTab("report")} role="tab" aria-selected={tab==="report"} type="button">
            <IcoUpload/> Report Found Item
          </button>
        </div>

        {tab === "search" && (
          <div className={styles.searchPanel}>
            <div className={styles.searchBox}>
              <label htmlFor="lost-desc">Describe your lost item</label>
              <textarea id="lost-desc" className={`input ${styles.textarea}`} rows={3}
                value={query} onChange={e=>setQuery(e.target.value)}
                placeholder="e.g. black backpack with red zipper, left near Gate B after halftime..."
                aria-label="Describe your lost item"/>
              <button className="btn btn-primary" onClick={handleSearch} disabled={searching||!query.trim()} type="button">
                {searching ? <><span className="spinner" aria-hidden="true"/> Searching...</> : <><IcoSearch/> Find Matches</>}
              </button>
            </div>

            {matches !== null && (
              <div className={styles.results} aria-live="polite" aria-label="Search results">
                <p className={styles.resultsMeta}>
                  {matches.length === 0
                    ? "No matches found. Try rephrasing or report to staff."
                    : `${matches.length} potential match${matches.length!==1?"es":""} found`}
                </p>
                <div className={styles.matchGrid}>
                  {matches.map(m => (
                    <article key={m.id} className={`${styles.matchCard} ${m.autoSuggest?styles.matchHighlight:""}`}
                      aria-label={`Match: ${m.description}, ${m.confidence}% confidence`}>
                      {m.autoSuggest && (
                        <div className={styles.autoTag}>
                          <IcoCheck/> Strong match
                        </div>
                      )}
                      <div className={styles.matchTop}>
                        <span className={styles.catBadge}
                          style={{background:`${CATEGORY_COLORS[m.category]}22`,color:CATEGORY_COLORS[m.category],
                            border:`1px solid ${CATEGORY_COLORS[m.category]}44`}}>
                          {m.category}
                        </span>
                        <span className={styles.confBadge} style={{color:confidenceColor(m.confidence)}}>
                          {m.confidence}% match
                        </span>
                      </div>
                      <p className={styles.matchDesc}>{m.description}</p>
                      <div className={styles.matchMeta}>
                        <span><IcoPin/> {m.location}</span>
                        <span><IcoClock/> Found at {m.time}</span>
                        {m.color && <span style={{display:"flex",alignItems:"center",gap:4}}>
                          <span style={{width:10,height:10,borderRadius:"50%",background:m.color,display:"inline-block",border:"1px solid rgba(255,255,255,0.2)"}}/>
                          {m.color}
                        </span>}
                      </div>
                      <button
                        className={`btn ${claimed.has(m.id)?"btn-secondary":"btn-primary"} btn-sm`}
                        style={{marginTop:12,width:"100%"}}
                        disabled={claimed.has(m.id)}
                        onClick={()=>setClaimed(prev=>new Set([...prev,m.id]))}
                        type="button">
                        {claimed.has(m.id) ? <><IcoCheck/> Claim Submitted</> : "This is mine — Claim it"}
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* Found items pool */}
            {matches === null && (
              <div className={styles.foundPool}>
                <p className={styles.poolTitle}>Recently found items at this venue</p>
                <div className={styles.poolGrid}>
                  {[
                    {label:"Black Backpack",loc:"Gate B East",cat:"bag",color:"#3b82f6"},
                    {label:"Blue Water Bottle",loc:"Section 228",cat:"bottle",color:"#22c55e"},
                    {label:"iPhone 14 Pro",loc:"North Concourse",cat:"phone",color:"#f59e0b"},
                    {label:"Red Kids Cap",loc:"Food Court NE",cat:"clothing",color:"#8b5cf6"},
                    {label:"Ray-Ban Sunglasses",loc:"Gate A North",cat:"accessories",color:"#00d4aa"},
                    {label:"Brown Leather Wallet",loc:"Section 101",cat:"wallet",color:"#ef4444"},
                    {label:"Yellow Rain Jacket",loc:"West Concourse",cat:"clothing",color:"#8b5cf6"},
                    {label:"Canon DSLR Camera",loc:"Media Section",cat:"electronics",color:"#f97316"},
                  ].map((item,i)=>(
                    <div key={i} className={styles.poolItem}>
                      <span className={styles.poolDot} style={{background:CATEGORY_COLORS[item.cat]}}/>
                      <div>
                        <p className={styles.poolLabel}>{item.label}</p>
                        <p className={styles.poolLoc}><IcoPin/> {item.loc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "report" && (
          <div className={styles.reportPanel}>
            {reported ? (
              <div className={styles.successMsg} role="status">
                <IcoCheck/>
                <h3>Item Reported!</h3>
                <p>Thank you. Our staff will review your report and match it against active lost-item queries. You&apos;ll be notified if a match is found.</p>
                <button className="btn btn-secondary" onClick={()=>setReported(false)} type="button">Report Another</button>
              </div>
            ) : (
              <div className={styles.reportForm}>
                <div className={styles.field}>
                  <label htmlFor="found-desc">Describe the item you found</label>
                  <textarea id="found-desc" className={`input ${styles.textarea}`} rows={3}
                    value={reportDesc} onChange={e=>setReportDesc(e.target.value)}
                    placeholder="e.g. black backpack with red zipper, contains laptop..."
                    aria-label="Describe found item"/>
                </div>
                <div className={styles.field}>
                  <label htmlFor="found-loc">Where did you find it?</label>
                  <input id="found-loc" type="text" className="input"
                    value={reportLoc} onChange={e=>setReportLoc(e.target.value)}
                    placeholder="e.g. Gate B East, near entrance 3"
                    aria-label="Location where item was found"/>
                </div>
                <div className={styles.reportNote}>
                  <IcoPin/>
                  Please hand the physical item to the nearest staff member or Lost &amp; Found desk.
                  This form registers it digitally for matching.
                </div>
                <button className="btn btn-primary" onClick={handleReport}
                  disabled={reporting||!reportDesc.trim()} type="button">
                  {reporting ? <><span className="spinner" aria-hidden="true"/> Submitting...</> : <><IcoUpload/> Submit Report</>}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
