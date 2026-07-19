"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Session } from "next-auth";
import Navbar from "@/components/Navbar";
import styles from "./AnnouncementsClient.module.css";
import {
  TEMPLATES,
  LANGUAGES,
  CATEGORY_META,
  fillSlots,
  getTranslation,
  getMissingSlots,
  resolveAnnouncement,
  type AnnouncementTemplate,
  type Language,
} from "@/lib/announcementTemplates";

interface Props { session: Session; }

// ─── Icons ─────────────────────────────────────────────────────────────────────
const IcoSpeaker   = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07"/></svg>;
const IcoPlay      = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>;
const IcoStop      = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>;
const IcoTranslate = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 8l6 6M4 6h7M2 12h9M19 6s-1.9 8-7 12M22 20l-3-3-4 4"/></svg>;
const IcoCopy      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>;
const IcoCheck2    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoHistory   = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const IcoWave      = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12h4l3-9 4 18 3-9h4 "/></svg>;

// ─── TTS Hook ─────────────────────────────────────────────────────────────────

function useTTS() {
  const [speaking, setSpeaking]   = useState(false);
  const [supported, setSupported] = useState(false);
  const [voices, setVoices]       = useState<SpeechSynthesisVoice[]>([]);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    setSupported(true);

    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  const speak = useCallback((text: string, langCode: string, rate = 0.92, pitch = 1.05) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang  = langCode;
    utterance.rate  = rate;
    utterance.pitch = pitch;

    // Pick the best matching voice for the language
    const match = voices.find(v => v.lang === langCode)
      ?? voices.find(v => v.lang.startsWith(langCode.slice(0, 2)))
      ?? null;
    if (match) utterance.voice = match;

    utterance.onstart = () => setSpeaking(true);
    utterance.onend   = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    utterRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [voices]);

  const stop = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  return { speak, stop, speaking, supported, voices };
}

// ─── History item ─────────────────────────────────────────────────────────────

interface HistoryItem {
  id: string;
  text: string;
  langCode: string;
  langName: string;
  langFlag: string;
  templateLabel: string;
  time: string;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AnnouncementsClient({ session }: Props) {
  const { speak, stop, speaking, supported } = useTTS();

  // Selection state
  const [selectedLang, setSelectedLang]     = useState<Language>(LANGUAGES[0]);
  const [selectedTpl,  setSelectedTpl]      = useState<AnnouncementTemplate>(TEMPLATES[0]);
  const [slotValues,   setSlotValues]       = useState<Record<string, string>>({});
  const [category,     setCategory]         = useState<string>("all");

  // Text state
  const [resolvedText, setResolved]         = useState<string>("");
  const [copied,       setCopied]           = useState(false);
  const [rate,         setRate]             = useState(0.92);

  // Live translation
  const [translating,    setTranslating]    = useState(false);
  const [customText,     setCustomText]     = useState("");
  const [customMode,     setCustomMode]     = useState(false);
  const [customTranslated, setCustomTranslated] = useState("");

  // History
  const [history, setHistory]              = useState<HistoryItem[]>([]);

  const persona = (session.user as { persona?: string }).persona ?? "fan";
  const canAnnounce = persona === "staff" || persona === "organizer" || persona === "volunteer";

  // Re-resolve text when selections change
  useEffect(() => {
    const text = resolveAnnouncement(selectedTpl, selectedLang.code, slotValues);
    setResolved(text);
    setCustomTranslated(""); // clear custom translated when switching
  }, [selectedTpl, selectedLang, slotValues]);

  // Reset slots when template changes
  useEffect(() => {
    setSlotValues({});
  }, [selectedTpl]);

  const missingSlots = getMissingSlots(selectedTpl, slotValues);
  const hasUnfilledSlots = missingSlots.length > 0;

  const filteredTemplates = category === "all"
    ? TEMPLATES
    : TEMPLATES.filter(t => t.category === category);

  // Play announcement
  const handlePlay = useCallback(() => {
    const text = customMode && customTranslated ? customTranslated : resolvedText;
    if (!text.trim()) return;

    speak(text, selectedLang.code, rate);

    // Add to history
    const item: HistoryItem = {
      id: Date.now().toString(),
      text,
      langCode: selectedLang.code,
      langName: selectedLang.name,
      langFlag: selectedLang.flag,
      templateLabel: customMode ? "Custom" : selectedTpl.en.slice(0, 40) + "…",
      time: new Date().toLocaleTimeString(),
    };
    setHistory(prev => [item, ...prev].slice(0, 10));

    // Log to backend (best-effort)
    fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateId: selectedTpl.id, languageCode: selectedLang.code, resolvedText: text }),
    }).catch(() => {});
  }, [resolvedText, customMode, customTranslated, selectedLang, selectedTpl, speak, rate]);

  // Live translate custom text via Groq
  const handleLiveTranslate = useCallback(async () => {
    if (!customText.trim()) return;
    setTranslating(true);
    try {
      const res = await fetch("/api/announcements?action=translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: customText,
          targetLanguage: selectedLang.name,
          targetCode: selectedLang.code,
        }),
      });
      const data = await res.json();
      setCustomTranslated(data.translated ?? customText);
    } catch {
      setCustomTranslated(customText); // fallback: use original
    } finally {
      setTranslating(false);
    }
  }, [customText, selectedLang]);

  const handleCopy = useCallback(() => {
    const text = customMode && customTranslated ? customTranslated : resolvedText;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [resolvedText, customMode, customTranslated]);

  const isRtl = selectedLang.rtl;
  const playText = customMode && customTranslated ? customTranslated : resolvedText;

  return (
    <div className={styles.page}>
      <Navbar session={session} />
      <div className={styles.body}>

        {/* Header */}
        <section className={styles.header}>
          <h1 className={styles.title}><IcoSpeaker /> Multilingual Announcements</h1>
          <p className={styles.subtitle}>
            Accessible stadium announcements in 10 languages · Powered by Web Speech API (browser-native, free, offline)
          </p>
          {!canAnnounce && (
            <div className={styles.readOnlyBanner} role="note">
              👁 View-only mode — only Staff, Volunteer, and Organizer personas can broadcast announcements.
            </div>
          )}
        </section>

        <div className={styles.layout}>

          {/* ── Left column: config ── */}
          <div className={styles.leftCol}>

            {/* Language picker */}
            <div className={styles.card}>
              <h2 className={styles.cardTitle}><span>🌐</span> Language</h2>
              <div className={styles.langGrid} role="radiogroup" aria-label="Select language">
                {LANGUAGES.map(lang => (
                  <button
                    key={lang.code}
                    className={`${styles.langBtn} ${selectedLang.code === lang.code ? styles.langActive : ""}`}
                    onClick={() => setSelectedLang(lang)}
                    type="button"
                    role="radio"
                    aria-checked={selectedLang.code === lang.code}
                    aria-label={lang.name}
                    id={`lang-${lang.code}`}
                  >
                    <span className={styles.langFlag}>{lang.flag}</span>
                    <span className={styles.langName}>{lang.name}</span>
                    {lang.rtl && <span className={styles.rtlBadge}>RTL</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Mode toggle: template vs custom */}
            <div className={styles.card}>
              <div className={styles.modeToggle} role="tablist">
                <button
                  className={`${styles.modeBtn} ${!customMode ? styles.modeBtnActive : ""}`}
                  onClick={() => setCustomMode(false)} role="tab" aria-selected={!customMode} type="button"
                >
                  📋 Templates
                </button>
                <button
                  className={`${styles.modeBtn} ${customMode ? styles.modeBtnActive : ""}`}
                  onClick={() => setCustomMode(true)} role="tab" aria-selected={customMode} type="button"
                >
                  ✏️ Custom Text
                </button>
              </div>
            </div>

            {/* Template selector */}
            {!customMode && (
              <>
                {/* Category filter */}
                <div className={styles.card}>
                  <h2 className={styles.cardTitle}><span>📁</span> Category</h2>
                  <div className={styles.catRow} role="group" aria-label="Filter by category">
                    <button
                      className={`${styles.catBtn} ${category === "all" ? styles.catActive : ""}`}
                      onClick={() => setCategory("all")} type="button"
                    >All</button>
                    {Object.entries(CATEGORY_META).map(([key, meta]) => (
                      <button
                        key={key}
                        className={`${styles.catBtn} ${category === key ? styles.catActive : ""}`}
                        onClick={() => setCategory(key)} type="button"
                        style={category === key ? { borderColor: meta.color, color: meta.color } : {}}
                      >
                        {meta.emoji} {meta.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Template list */}
                <div className={styles.card}>
                  <h2 className={styles.cardTitle}><span>📢</span> Announcement Type</h2>
                  <div className={styles.tplList} role="listbox" aria-label="Announcement templates">
                    {filteredTemplates.map(tpl => {
                      const meta = CATEGORY_META[tpl.category];
                      return (
                        <button
                          key={tpl.id}
                          className={`${styles.tplBtn} ${selectedTpl.id === tpl.id ? styles.tplActive : ""}`}
                          onClick={() => setSelectedTpl(tpl)}
                          type="button"
                          role="option"
                          aria-selected={selectedTpl.id === tpl.id}
                          style={selectedTpl.id === tpl.id ? { borderColor: meta.color, background: `${meta.color}10` } : {}}
                        >
                          <span className={styles.tplEmoji}>{meta.emoji}</span>
                          <span className={styles.tplText}>{tpl.en.slice(0, 55)}{tpl.en.length > 55 ? "…" : ""}</span>
                          {tpl.category === "emergency" && (
                            <span className={styles.emergencyTag}>🚨 Emergency</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slot fillers */}
                {selectedTpl.slots.length > 0 && (
                  <div className={styles.card}>
                    <h2 className={styles.cardTitle}><span>✏️</span> Fill in Details</h2>
                    <div className={styles.slotGrid}>
                      {selectedTpl.slots.map(slot => (
                        <div key={slot} className={styles.slotField}>
                          <label htmlFor={`slot-${slot}`} className={styles.slotLabel}>
                            {slot.charAt(0).toUpperCase() + slot.slice(1)}
                          </label>
                          <input
                            id={`slot-${slot}`}
                            className="input"
                            type="text"
                            placeholder={`e.g. ${slot === "gate" ? "Gate C" : slot === "zone" ? "North Concourse" : slot === "minutes" ? "10" : slot === "item" ? "black backpack" : "..."}`}
                            value={slotValues[slot] ?? ""}
                            onChange={e => setSlotValues(prev => ({ ...prev, [slot]: e.target.value }))}
                            aria-required="true"
                          />
                        </div>
                      ))}
                    </div>
                    {hasUnfilledSlots && (
                      <p className={styles.slotWarning}>
                        ⚠ Fill in: {missingSlots.join(", ")} to complete the announcement.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Custom text mode */}
            {customMode && (
              <div className={styles.card}>
                <h2 className={styles.cardTitle}><span>✏️</span> Custom Announcement</h2>
                <textarea
                  className={styles.customTextarea}
                  placeholder="Type any announcement in English…"
                  value={customText}
                  onChange={e => setCustomText(e.target.value)}
                  rows={4}
                  maxLength={500}
                  aria-label="Custom announcement text"
                />
                <div className={styles.customActions}>
                  <span className={styles.charCount}>{customText.length}/500</span>
                  <button
                    className="btn btn-secondary"
                    onClick={handleLiveTranslate}
                    disabled={translating || !customText.trim() || selectedLang.code === "en-US"}
                    type="button"
                  >
                    {translating
                      ? <><span className="spinner" aria-hidden="true"/> Translating…</>
                      : <><IcoTranslate /> Translate to {selectedLang.name}</>}
                  </button>
                </div>
                {customTranslated && (
                  <div className={styles.translatedBox} dir={isRtl ? "rtl" : "ltr"} aria-label="Translated text">
                    <p className={styles.translatedLabel}><IcoTranslate /> {selectedLang.flag} {selectedLang.name}</p>
                    <p className={styles.translatedText}>{customTranslated}</p>
                  </div>
                )}
              </div>
            )}

            {/* Speed control */}
            <div className={styles.card}>
              <h2 className={styles.cardTitle}><span>⚡</span> Speech Speed</h2>
              <div className={styles.rateRow}>
                <span className={styles.rateLabel}>Slow</span>
                <input
                  type="range" min={0.6} max={1.4} step={0.05} value={rate}
                  onChange={e => setRate(+e.target.value)}
                  className={styles.rateSlider}
                  aria-label={`Speech rate: ${rate.toFixed(2)}x`}
                />
                <span className={styles.rateLabel}>Fast</span>
                <span className={styles.rateBadge}>{rate.toFixed(2)}×</span>
              </div>
            </div>
          </div>

          {/* ── Right column: preview + playback ── */}
          <div className={styles.rightCol}>

            {/* Preview card */}
            <div className={`${styles.previewCard} ${speaking ? styles.previewSpeaking : ""}`}>
              <div className={styles.previewHeader}>
                <div className={styles.previewLangBadge}>
                  {selectedLang.flag} {selectedLang.name}
                  {isRtl && <span className={styles.rtlBadge}>RTL</span>}
                </div>
                {!customMode && (
                  <span className={styles.previewCategory} style={{ color: CATEGORY_META[selectedTpl.category].color }}>
                    {CATEGORY_META[selectedTpl.category].emoji} {CATEGORY_META[selectedTpl.category].label}
                  </span>
                )}
              </div>

              {/* Main text display */}
              <div
                className={styles.previewText}
                dir={isRtl ? "rtl" : "ltr"}
                role="region"
                aria-label="Announcement text preview"
                aria-live="polite"
              >
                {customMode
                  ? (customTranslated || customText || <span className={styles.placeholder}>Type your announcement and translate…</span>)
                  : resolvedText
                }
              </div>

              {/* English transcript (WCAG: always pair audio with text) */}
              {!customMode && selectedLang.code !== "en-US" && (
                <div className={styles.transcript} aria-label="English transcript">
                  <span className={styles.transcriptLabel}>🇺🇸 Transcript:</span>
                  <span>{fillSlots(selectedTpl.en, slotValues)}</span>
                </div>
              )}

              {/* Speaking indicator */}
              {speaking && (
                <div className={styles.speakingBar} aria-live="assertive" aria-label="Speaking">
                  <IcoWave />
                  <span>Broadcasting…</span>
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className={styles.wavebar} style={{ animationDelay: `${i * 0.1}s` }} />
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className={styles.actions}>
                {!speaking ? (
                  <button
                    className={`btn btn-primary btn-lg ${styles.playBtn}`}
                    onClick={handlePlay}
                    disabled={!supported || !canAnnounce || (!playText.trim()) || (customMode && !customTranslated && selectedLang.code !== "en-US")}
                    type="button"
                    id="play-announcement-btn"
                    aria-label={`Play announcement in ${selectedLang.name}`}
                  >
                    <IcoPlay /> Announce in {selectedLang.name}
                  </button>
                ) : (
                  <button
                    className="btn btn-danger btn-lg"
                    onClick={stop}
                    type="button"
                    id="stop-announcement-btn"
                    aria-label="Stop announcement"
                  >
                    <IcoStop /> Stop
                  </button>
                )}

                <button
                  className="btn btn-secondary"
                  onClick={handleCopy}
                  type="button"
                  aria-label="Copy announcement text"
                  disabled={!playText.trim()}
                >
                  {copied ? <><IcoCheck2 /> Copied!</> : <><IcoCopy /> Copy</>}
                </button>
              </div>

              {!supported && (
                <p className={styles.noSupport} role="alert">
                  ⚠ Web Speech API is not supported in this browser. Try Chrome or Edge.
                </p>
              )}
            </div>

            {/* Coverage panel */}
            <div className={styles.coverageCard}>
              <h2 className={styles.cardTitle}><span>📊</span> Translation Coverage</h2>
              <div className={styles.coverageGrid}>
                {LANGUAGES.map(lang => {
                  const pct = Math.round(
                    (TEMPLATES.filter(t => t.translations[lang.code] || lang.code === "en-US").length / TEMPLATES.length) * 100
                  );
                  return (
                    <div key={lang.code} className={styles.covRow} aria-label={`${lang.name}: ${pct}% translated`}>
                      <span className={styles.covFlag}>{lang.flag}</span>
                      <div className={styles.covBar}>
                        <div className={styles.covFill} style={{ width: `${pct}%`, background: pct === 100 ? "#22c55e" : "#00d4aa" }} />
                      </div>
                      <span className={styles.covPct}>{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* History */}
            {history.length > 0 && (
              <div className={styles.historyCard}>
                <h2 className={styles.cardTitle}><IcoHistory /> Recent Announcements</h2>
                <div className={styles.historyList}>
                  {history.map(h => (
                    <div key={h.id} className={styles.historyItem}>
                      <span className={styles.historyFlag}>{h.langFlag}</span>
                      <div className={styles.historyBody}>
                        <p className={styles.historyText}>{h.text.slice(0, 80)}{h.text.length > 80 ? "…" : ""}</p>
                        <p className={styles.historyMeta}>{h.langName} · {h.time}</p>
                      </div>
                      <button
                        className={styles.historyReplay}
                        onClick={() => speak(h.text, h.langCode, rate)}
                        type="button"
                        aria-label={`Replay: ${h.text.slice(0, 40)}`}
                        title="Replay"
                      >
                        <IcoPlay />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
