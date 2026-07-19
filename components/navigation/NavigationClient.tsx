"use client";

import { useState, useEffect, useRef } from "react";
import { Session } from "next-auth";
import Navbar from "@/components/Navbar";
import { STADIUMS, STADIUM_NAMES, StadiumNode } from "@/lib/stadiumData";
import styles from "./NavigationClient.module.css";

interface Props { session: Session; }

const ZONE_COLORS: Record<string, string> = {
  gate:"#3b82f6", food:"#f59e0b", restroom:"#8b5cf6",
  medical:"#ef4444", merch:"#22c55e", access:"#00d4aa",
  pitch:"#1d4ed8", section:"#64748b", concourse:"#475569",
};
const CROWD_COLORS = { low:"rgba(34,197,94,0.25)", medium:"rgba(245,158,11,0.3)", high:"rgba(239,68,68,0.35)" };

function dijkstra(nodes: Record<string,StadiumNode>, edges:[string,string,number][], from:string, to:string):string[] {
  const dist: Record<string,number> = {};
  const prev: Record<string,string|null> = {};
  const graph: Record<string,{to:string;w:number}[]> = {};
  for (const id of Object.keys(nodes)) { dist[id]=Infinity; prev[id]=null; graph[id]=[]; }
  for (const [a,b,w] of edges) { graph[a]?.push({to:b,w}); graph[b]?.push({to:a,w}); }
  dist[from]=0;
  const queue = Object.keys(nodes).slice();
  const visited = new Set<string>();
  while (queue.length) {
    queue.sort((a,b)=>dist[a]-dist[b]);
    const u = queue.shift()!;
    if (u===to) break;
    if (visited.has(u)) continue;
    visited.add(u);
    for (const {to:v,w} of graph[u]||[]) {
      const alt = dist[u]+w;
      if (alt<dist[v]) { dist[v]=alt; prev[v]=u; }
    }
  }
  const path:string[]=[];
  let cur:string|null=to;
  while (cur) { path.unshift(cur); cur=prev[cur]??null; }
  return path[0]===from?path:[];
}

export default function NavigationClient({ session }:Props) {
  const [stadiumName, setStadiumName] = useState("MetLife Stadium");
  const [showCrowd, setShowCrowd] = useState(false);
  const [path, setPath]     = useState<string[]>([]);
  const [step, setStep]     = useState(-1);
  const [animating, setAnimating] = useState(false);
  const [aiAnswer, setAiAnswer]   = useState<string|null>(null);
  const [asking, setAsking]       = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval>|null>(null);

  const stadium = STADIUMS[stadiumName] ?? STADIUMS["MetLife Stadium"];
  const nodes   = stadium.nodes;
  const edges   = stadium.edges;

  const nodeOptions = Object.entries(nodes)
    .filter(([,n])=>n.type!=="concourse"&&n.type!=="pitch")
    .map(([id,n])=>({id,label:n.label}));

  const [from, setFrom] = useState(nodeOptions[0]?.id??"");
  const [to,   setTo]   = useState(nodeOptions[1]?.id??"");

  // Reset when stadium changes
  useEffect(()=>{
    if (timerRef.current) clearInterval(timerRef.current);
    const opts = Object.entries(nodes).filter(([,n])=>n.type!=="concourse"&&n.type!=="pitch");
    setFrom(opts[0]?.[0]??"");
    setTo(opts[1]?.[0]??"");
    setPath([]); setStep(-1); setAnimating(false); setAiAnswer(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stadiumName]);

  const resetSim = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setPath([]); setStep(-1); setAnimating(false);
  };

  const startSim = () => {
    const p = dijkstra(nodes, edges, from, to);
    if (p.length<2) return;
    setPath(p); setStep(0); setAnimating(true);
    let i=0;
    timerRef.current = setInterval(()=>{ i++; setStep(i); if(i>=p.length-1){ clearInterval(timerRef.current!); setAnimating(false); } }, 800);
  };

  const getAI = async () => {
    setAsking(true);
    try {
      const res = await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          message:`Give step-by-step directions from "${nodes[from]?.label}" to "${nodes[to]?.label}" at ${stadiumName}. Include landmarks and estimated walking time.`,
          persona:(session.user as {persona?:string}).persona??"fan",
          language:"English", stadium:stadiumName,
        }),
      });
      const d = await res.json();
      setAiAnswer(d.response);
    } catch { setAiAnswer("Unable to get directions right now."); }
    finally { setAsking(false); }
  };

  const pathPts = path.slice(0,step+1).map(id=>`${nodes[id]?.x??0},${nodes[id]?.y??0}`).join(" ");
  const estMin  = path.length>1?Math.round(path.length*1.5+1):null;
  const persona = (session.user as {persona?:string}).persona??"fan";

  return (
    <div className={styles.page}>
      <Navbar session={session}/>
      <div className={styles.body}>
        <section className={styles.header}>
          <h1 className={styles.title}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2" style={{marginRight:8,verticalAlign:"middle"}}><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
            Stadium Navigation
          </h1>
          <p className={styles.subtitle}>Real pathfinding simulation · {stadium.city} · Capacity {stadium.capacity}</p>
        </section>

        {/* Stadium selector */}
        <div className={styles.stadiumBar}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <span>Stadium:</span>
          <select className="select" value={stadiumName} onChange={e=>{setStadiumName(e.target.value);}}
            aria-label="Select stadium" style={{minWidth:220}}>
            {STADIUM_NAMES.map(s=><option key={s}>{s}</option>)}
          </select>
          <span className={styles.countryBadge}>{stadium.country}</span>
        </div>

        <div className={styles.layout}>
          {/* Map */}
          <div className={styles.mapContainer}>
            <div className={styles.mapHeader}>
              <span className={styles.mapName}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{marginRight:5,verticalAlign:"middle"}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                {stadium.name} — {stadium.city}
              </span>
              <label className={styles.crowdToggle}>
                <input type="checkbox" checked={showCrowd} onChange={e=>setShowCrowd(e.target.checked)} aria-label="Toggle crowd density"/>
                <span>Crowd density</span>
              </label>
            </div>

            <div className={styles.map}>
              <svg viewBox="0 0 600 500" className={styles.svg} aria-label={`${stadium.name} navigation map`}>
                {/* Stadium shell */}
                {stadium.shape==="oval" ? <>
                  <ellipse cx="300" cy="250" rx="270" ry="230" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1.5"/>
                  <ellipse cx="300" cy="250" rx="205" ry="170" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.05)" strokeWidth="1"/>
                </> : <>
                  <rect x="30" y="30" width="540" height="440" rx="30" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1.5"/>
                  <rect x="90" y="75" width="420" height="350" rx="20" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>
                </>}
                {/* Pitch */}
                <rect x="185" y="165" width="230" height="170" rx="6" fill="rgba(34,197,94,0.08)" stroke="rgba(34,197,94,0.25)" strokeWidth="1"/>
                <line x1="185" y1="250" x2="415" y2="250" stroke="rgba(34,197,94,0.15)" strokeWidth="0.8"/>
                <circle cx="300" cy="250" r="30" fill="none" stroke="rgba(34,197,94,0.12)" strokeWidth="0.8"/>
                <text x="300" y="254" textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.2)">PITCH</text>

                {/* Concourse paths */}
                {edges.filter(([a,b])=>nodes[a]?.type==="concourse"||nodes[b]?.type==="concourse").map(([a,b],i)=>
                  nodes[a]&&nodes[b]?<line key={i} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} stroke="rgba(255,255,255,0.04)" strokeWidth="10" strokeLinecap="round"/>:null
                )}

                {/* Crowd overlays */}
                {showCrowd && Object.entries(stadium.crowd).map(([id,lvl])=>{
                  const n=nodes[id]; if(!n) return null;
                  return <circle key={id} cx={n.x} cy={n.y} r="30" fill={CROWD_COLORS[lvl]} stroke="none"/>;
                })}

                {/* Animated path */}
                {path.length>1&&step>=0&&<>
                  <polyline points={path.map(id=>`${nodes[id]?.x??0},${nodes[id]?.y??0}`).join(" ")}
                    fill="none" stroke="rgba(0,212,170,0.15)" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round"/>
                  <polyline points={pathPts} fill="none" stroke="#00d4aa" strokeWidth="5"
                    strokeLinecap="round" strokeLinejoin="round" style={{filter:"drop-shadow(0 0 6px #00d4aa)"}}/>
                  {step<path.length&&nodes[path[step]]&&
                    <circle cx={nodes[path[step]].x} cy={nodes[path[step]].y} r="9"
                      fill="#00d4aa" stroke="#fff" strokeWidth="2" style={{filter:"drop-shadow(0 0 10px #00d4aa)"}}/>}
                </>}

                {/* Zone nodes */}
                {Object.entries(nodes).filter(([,n])=>n.type!=="concourse").map(([id,node])=>{
                  const isFrom=id===from, isTo=id===to;
                  const inPath=path.includes(id);
                  const isPassed=path.indexOf(id)<=step&&inPath;
                  const color=ZONE_COLORS[node.type]??"#64748b";
                  return (
                    <g key={id} transform={`translate(${node.x},${node.y})`}>
                      {(isFrom||isTo)&&<circle r="20" fill={color} opacity="0.15"/>}
                      <circle r={isFrom||isTo?13:8}
                        fill={isPassed?"#00d4aa":isFrom||isTo?color:"rgba(255,255,255,0.08)"}
                        stroke={isFrom||isTo?color:inPath?"#00d4aa":color}
                        strokeWidth={isFrom||isTo?2.5:1.5}
                        style={isFrom||isTo?{filter:`drop-shadow(0 0 8px ${color})`}:undefined}/>
                      <text y="-16" textAnchor="middle" fontSize="8.5"
                        fill={isFrom||isTo?"#fff":"rgba(255,255,255,0.6)"}
                        fontWeight={isFrom||isTo?"700":"400"}>
                        {node.label.split(" ").slice(0,3).join(" ")}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Legend */}
              <div className={styles.legend}>
                {[["gate","#3b82f6","Gate"],["food","#f59e0b","Food"],["restroom","#8b5cf6","Restroom"],
                  ["medical","#ef4444","Medical"],["merch","#22c55e","Merch"],["access","#00d4aa","Access"]].map(([t,c,l])=>(
                  <div key={t} className={styles.legendItem}>
                    <span style={{width:10,height:10,borderRadius:"50%",background:c,display:"inline-block"}}/>
                    <span>{l}</span>
                  </div>
                ))}
                <div className={styles.legendItem}>
                  <span style={{display:"inline-block",width:16,height:4,background:"#00d4aa",borderRadius:2}}/>
                  <span>Your route</span>
                </div>
              </div>
            </div>

            {/* Steps */}
            {path.length>1&&(
              <div className={styles.steps}>
                <div className={styles.stepsHeader}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
                  <span>{path.length-1} segments · ~{estMin} min walk</span>
                </div>
                <div className={styles.stepsList}>
                  {path.map((id,i)=>(
                    <div key={id} className={`${styles.stepItem}${i<=step?" "+styles.stepDone:""}${i===step?" "+styles.stepActive:""}`}>
                      <div className={styles.stepDot}>{i<step?"✓":i+1}</div>
                      <span>{nodes[id]?.label??id}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Panel */}
          <aside className={styles.panel}>
            <h2 className={styles.panelTitle}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2" style={{marginRight:6}}><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
              Route Planner
            </h2>

            <div className={styles.navForm}>
              <div className={styles.field}>
                <label htmlFor="from-sel">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{marginRight:4}}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>
                  From
                </label>
                <select id="from-sel" className="select" value={from} onChange={e=>{setFrom(e.target.value);resetSim();}}>
                  {nodeOptions.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="to-sel">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2" style={{marginRight:4}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  Destination
                </label>
                <select id="to-sel" className="select" value={to} onChange={e=>{setTo(e.target.value);resetSim();}}>
                  {nodeOptions.filter(o=>o.id!==from).map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              </div>
              <button className="btn btn-primary" onClick={startSim} disabled={animating||from===to} type="button">
                {animating?<><span className="spinner" aria-hidden="true"/> Navigating...</>:
                  <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{marginRight:6}}><polygon points="5 3 19 12 5 21 5 3"/></svg>Simulate Route</>}
              </button>
              {path.length>0&&!animating&&(
                <button className="btn btn-secondary" onClick={resetSim} type="button">Reset</button>
              )}
            </div>

            <div className={styles.divider}/>
            <p className={styles.quickTitle}>Quick Routes</p>
            <div className={styles.quickBtns}>
              {nodeOptions.slice(0,4).map((o,i)=>{
                const dest = nodeOptions[(i+3)%nodeOptions.length];
                return dest&&dest.id!==o.id?(
                  <button key={o.id} className={styles.quickBtn} type="button"
                    onClick={()=>{setFrom(o.id);setTo(dest.id);resetSim();}}>
                    {o.label.split(" ").slice(0,2).join(" ")} → {dest.label.split(" ").slice(0,2).join(" ")}
                  </button>
                ):null;
              })}
            </div>

            <div className={styles.divider}/>
            <button className="btn btn-secondary" onClick={getAI} disabled={asking} type="button">
              {asking?<><span className="spinner" aria-hidden="true"/> Getting AI directions...</>:
                <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{marginRight:6}}><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>Get AI Directions</>}
            </button>

            {aiAnswer&&(
              <div className={styles.aiAnswer} aria-live="polite">
                <div className={styles.aiLabel}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2" style={{marginRight:4}}><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/></svg>
                  AI Directions — {stadium.name}
                </div>
                <p dangerouslySetInnerHTML={{__html:aiAnswer.replace(/\*\*(.*?)\*\*/g,"<strong>$1</strong>").replace(/\n/g,"<br/>")}}/>
              </div>
            )}

            {showCrowd&&<>
              <div className={styles.divider}/>
              <p className={styles.quickTitle}>Crowd Density</p>
              {(["high","medium","low"] as const).map(l=>(
                <div key={l} style={{display:"flex",alignItems:"center",gap:8,fontSize:"0.78rem",color:"var(--text-secondary)",marginBottom:4}}>
                  <span style={{width:12,height:12,borderRadius:"50%",background:CROWD_COLORS[l],display:"inline-block"}}/>
                  <span style={{textTransform:"capitalize"}}>{l} density</span>
                </div>
              ))}
            </>}

            <div className={styles.divider}/>
            <div style={{fontSize:"0.72rem",color:"var(--text-muted)",lineHeight:1.5}}>
              <strong style={{color:"var(--text-secondary)"}}>About {stadium.name}</strong><br/>
              {stadium.city} · {stadium.country}<br/>
              Capacity: {stadium.capacity}<br/>
              FIFA World Cup 2026 Venue
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
