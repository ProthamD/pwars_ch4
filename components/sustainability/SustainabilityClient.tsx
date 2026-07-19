"use client";
import { useState } from "react";
import { Session } from "next-auth";
import Navbar from "@/components/Navbar";
import styles from "./SustainabilityClient.module.css";

interface Props { session: Session; }

const TRANSPORT_OPTIONS = [
  { id:"walking",   label:"Walking",      co2:"0 g/km",   color:"#22c55e" },
  { id:"cycling",   label:"Cycling",      co2:"0 g/km",   color:"#22c55e" },
  { id:"transit",   label:"Bus / Metro",  co2:"41 g/km",  color:"#3b82f6" },
  { id:"carpool",   label:"Carpool",      co2:"58 g/km",  color:"#00d4aa" },
  { id:"rideshare", label:"Rideshare",    co2:"142 g/km", color:"#f59e0b" },
  { id:"car",       label:"Private Car",  co2:"192 g/km", color:"#f97316" },
];

const FOOD_OPTIONS = [
  { id:"vegan",      label:"Vegan",        co2:"0.5 kg/meal", color:"#22c55e" },
  { id:"vegetarian", label:"Vegetarian",   co2:"1.0 kg/meal", color:"#4ade80" },
  { id:"chicken",    label:"Chicken",      co2:"2.4 kg/meal", color:"#f59e0b" },
  { id:"seafood",    label:"Seafood",      co2:"1.8 kg/meal", color:"#3b82f6" },
  { id:"mixed",      label:"Mixed",        co2:"3.5 kg/meal", color:"#f97316" },
  { id:"beef",       label:"Beef",         co2:"7.2 kg/meal", color:"#ef4444" },
];

const IcoLeaf    = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 20A7 7 0 014 13c0-4.2 3-9 7-13 4 4 7 8.8 7 13a7 7 0 01-7 7z"/><path d="M11 20c0-5.5-3-9-3-9"/></svg>;
const IcoCar     = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v9a2 2 0 01-2 2h-3"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="17.5" cy="17.5" r="1.5"/></svg>;
const IcoFood    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8zM6 1v3M10 1v3M14 1v3"/></svg>;
const IcoTree    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 14l-5-9-5 9h10z"/><path d="M15 18l-3-5-3 5h6z"/><line x1="12" y1="22" x2="12" y2="18"/></svg>;
const IcoSave    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>;

interface Result {
  transportCO2: number; foodCO2: number; totalCO2: number;
  treesEquivalent: number; savedVsAvg: number; aiSummary: string;
}

export default function SustainabilityClient({ session }: Props) {
  const [transport, setTransport] = useState("transit");
  const [food,      setFood]      = useState("mixed");
  const [distance,  setDistance]  = useState(25);
  const [meals,     setMeals]     = useState(2);
  const [result,    setResult]    = useState<Result|null>(null);
  const [loading,   setLoading]   = useState(false);

  const persona   = (session.user as {persona?:string}).persona ?? "fan";
  const isOrgView = persona === "organizer" || persona === "staff";

  const handleCalculate = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sustainability", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ transportMode:transport, distanceKm:distance, foodChoice:food, meals }),
      });
      setResult(await res.json());
    } catch { /* show nothing */ }
    finally { setLoading(false); }
  };

  const tColor = TRANSPORT_OPTIONS.find(t=>t.id===transport)?.color ?? "#00d4aa";
  const fColor = FOOD_OPTIONS.find(f=>f.id===food)?.color ?? "#00d4aa";

  // Bar chart widths (max reference = 20 kg)
  const maxCO2 = 20;
  const tBar = result ? Math.min(100, (result.transportCO2/maxCO2)*100) : 0;
  const fBar = result ? Math.min(100, (result.foodCO2/maxCO2)*100) : 0;

  return (
    <div className={styles.page}>
      <Navbar session={session}/>
      <div className={styles.body}>

        <section className={styles.header}>
          <h1 className={styles.title}>
            <IcoLeaf/> Sustainability Tracker
          </h1>
          <p className={styles.subtitle}>
            Calculate your carbon footprint for matchday · Emission factors: IPCC AR6 + EPA eGRID 2023
          </p>
        </section>

        <div className={styles.layout}>
          {/* Left: form */}
          <div className={styles.form}>

            {/* Transport */}
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}><IcoCar/> How did you get here?</h2>
              <div className={styles.optionGrid} role="radiogroup" aria-label="Transport mode">
                {TRANSPORT_OPTIONS.map(t => (
                  <button key={t.id}
                    className={`${styles.optCard} ${transport===t.id?styles.optActive:""}`}
                    onClick={()=>setTransport(t.id)} type="button" role="radio"
                    aria-checked={transport===t.id}
                    style={transport===t.id?{"--opt-color":t.color} as React.CSSProperties:undefined}>
                    <span className={styles.optLabel}>{t.label}</span>
                    <span className={styles.optCO2} style={{color:t.color}}>{t.co2}</span>
                  </button>
                ))}
              </div>
              <div className={styles.sliderRow}>
                <label htmlFor="dist-slider">Distance from home: <strong style={{color:"var(--primary)"}}>{distance} km</strong></label>
                <input id="dist-slider" type="range" min={1} max={500} value={distance}
                  onChange={e=>setDistance(+e.target.value)} className={styles.slider}
                  aria-label={`Distance: ${distance} kilometers`}/>
              </div>
            </div>

            {/* Food */}
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}><IcoFood/> What did you eat?</h2>
              <div className={styles.optionGrid} role="radiogroup" aria-label="Food choice">
                {FOOD_OPTIONS.map(f => (
                  <button key={f.id}
                    className={`${styles.optCard} ${food===f.id?styles.optActive:""}`}
                    onClick={()=>setFood(f.id)} type="button" role="radio"
                    aria-checked={food===f.id}
                    style={food===f.id?{"--opt-color":f.color} as React.CSSProperties:undefined}>
                    <span className={styles.optLabel}>{f.label}</span>
                    <span className={styles.optCO2} style={{color:f.color}}>{f.co2}</span>
                  </button>
                ))}
              </div>
              <div className={styles.sliderRow}>
                <label htmlFor="meal-slider">Meals / snacks: <strong style={{color:"var(--primary)"}}>{meals}</strong></label>
                <input id="meal-slider" type="range" min={1} max={6} value={meals}
                  onChange={e=>setMeals(+e.target.value)} className={styles.slider}
                  aria-label={`Number of meals: ${meals}`}/>
              </div>
            </div>

            <button className="btn btn-primary btn-lg" onClick={handleCalculate} disabled={loading} type="button">
              {loading ? <><span className="spinner" aria-hidden="true"/> Calculating...</> : <><IcoLeaf/> Calculate My Footprint</>}
            </button>
          </div>

          {/* Right: results */}
          <div className={styles.results}>
            {!result && (
              <div className={styles.placeholder}>
                <IcoLeaf/>
                <p>Your footprint results will appear here after calculation.</p>
                <p style={{fontSize:"0.78rem",color:"var(--text-muted)",marginTop:4}}>
                  Emission factors sourced from IPCC AR6 &amp; EPA eGRID 2023
                </p>
              </div>
            )}

            {result && (<>
              {/* Total CO2 ring */}
              <div className={styles.ringCard}>
                <div className={styles.ring} style={{"--pct":`${Math.min(100,(result.totalCO2/20)*100)}`} as React.CSSProperties}>
                  <div className={styles.ringInner}>
                    <span className={styles.ringValue}>{result.totalCO2}</span>
                    <span className={styles.ringUnit}>kg CO₂e</span>
                    <span className={styles.ringLabel}>Today's footprint</span>
                  </div>
                </div>
                <div className={styles.ringMeta}>
                  {result.savedVsAvg > 0 ? (
                    <div className={`${styles.metaBadge} ${styles.green}`}>
                      <IcoSave/> Saved {result.savedVsAvg} kg vs avg fan
                    </div>
                  ) : (
                    <div className={`${styles.metaBadge} ${styles.orange}`}>
                      {Math.abs(result.savedVsAvg)} kg above avg fan
                    </div>
                  )}
                  <div className={styles.metaBadge}>
                    <IcoTree/> = {result.treesEquivalent} trees/year to offset
                  </div>
                </div>
              </div>

              {/* Breakdown bars */}
              <div className={styles.breakdown}>
                <p className={styles.bkTitle}>Breakdown</p>
                <div className={styles.bkRow}>
                  <span><IcoCar/> Transport</span>
                  <div className={styles.barTrack}>
                    <div className={styles.barFill} style={{width:`${tBar}%`,background:tColor}}/>
                  </div>
                  <span className={styles.bkVal}>{result.transportCO2} kg</span>
                </div>
                <div className={styles.bkRow}>
                  <span><IcoFood/> Food</span>
                  <div className={styles.barTrack}>
                    <div className={styles.barFill} style={{width:`${fBar}%`,background:fColor}}/>
                  </div>
                  <span className={styles.bkVal}>{result.foodCO2} kg</span>
                </div>
              </div>

              {/* AI summary */}
              {result.aiSummary && (
                <div className={styles.aiSummary} aria-label="AI sustainability tip">
                  <div className={styles.aiLabel}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/></svg>
                    AI Sustainability Tip
                  </div>
                  <p>{result.aiSummary}</p>
                </div>
              )}

              {/* Tips */}
              <div className={styles.tips}>
                <p className={styles.tipsTitle}>Ways to reduce next time</p>
                {[
                  transport!=="transit"&&transport!=="walking"&&transport!=="cycling"
                    ? "Switch to public transit to cut transport emissions by up to 80%." : null,
                  food==="beef"
                    ? "Choosing chicken or vegetarian meals cuts food emissions by 65%." : null,
                  distance > 100
                    ? "For long distances, offsetting via certified carbon credits is a great option." : null,
                  "Stay hydrated with a reusable bottle — saves ~0.3 kg CO₂ per event.",
                ].filter(Boolean).map((tip,i) => (
                  <div key={i} className={styles.tip}>
                    <IcoLeaf/> {tip}
                  </div>
                ))}
              </div>

              {/* Organizer aggregate view */}
              {isOrgView && (
                <div className={styles.orgView}>
                  <p className={styles.orgTitle}>Organizer View — Tournament Estimate</p>
                  <div className={styles.orgStats}>
                    <div><span>{(result.totalCO2 * 50000).toLocaleString()}</span><p>kg CO₂e · estimated today (50K fans)</p></div>
                    <div><span>{(result.totalCO2 * 5000000 / 1000).toLocaleString()}</span><p>tonnes CO₂e · full tournament (5M fans)</p></div>
                  </div>
                </div>
              )}
            </>)}
          </div>
        </div>
      </div>
    </div>
  );
}
