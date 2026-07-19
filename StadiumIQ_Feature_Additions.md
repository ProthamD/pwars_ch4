# StadiumIQ — Additional Feature Recommendations & Implementation Guide

## Why add these

Judging criteria: Code Quality, Security, Efficiency, Testing, Accessibility. A chatbot is hard to unit-test (non-deterministic LLM output) and doesn't demo well against "Testing" as a rubric line item. The features below use AI in ways that produce **structured, deterministic-ish outputs** you can actually write tests against, while still being genuinely useful and accessible.

Ranked by effort-to-impact for a hackathon judge:

1. Accessibility Compliance Scanner (dev-tool angle, hits "Accessibility" + "Testing" directly)
2. AI Lost & Found Matcher (embeddings, testable, novel)
3. Smart Queue / Wait-Time Predictor (operational intelligence, no LLM needed at inference)
4. Sustainability Footprint Tracker (rule engine + AI summary)
5. Offline-First Multilingual Audio Announcements (TTS, accessibility for visually impaired)

Build #1 and #2 first if time is short — they're the most differentiated and the easiest to demo with a test suite.

---

## 1. Accessibility Compliance Scanner (Recommended Priority #1)

**What it does:** Automatically audits every StadiumIQ page (and can be pointed at partner apps/kiosk UIs) for WCAG 2.1 AA violations, then uses GenAI to turn raw violations into plain-language fix suggestions with code snippets — not just "missing alt text" but a ready-to-paste fix.

**Why it's strong for judging:** It directly demonstrates the Accessibility criterion in a way graders can verify with one click, and it's inherently testable (axe-core output is deterministic JSON).

### Architecture
```
Page/Route → axe-core (headless via Playwright) → violations JSON
                                                        ↓
                                          Groq/Llama 3.3 (batch, structured output)
                                                        ↓
                                    Fix suggestions + severity + code diff
                                                        ↓
                                        Dashboard: score, trend, per-page report
```

### Implementation steps
1. **Scan engine:** `@axe-core/playwright` to crawl your own Next.js routes headlessly. Run in CI (GitHub Actions) on every PR.
2. **Storage:** MongoDB collection `accessibility_reports { route, timestamp, violations[], score }`.
3. **AI layer:** Feed each violation (rule id, target selector, HTML snippet) to the LLM with a strict system prompt asking for **JSON only**: `{ "explanation": "", "fix_snippet": "", "severity": "" }`. Never let the model free-write — structured output = testable output.
4. **Dashboard widget:** Score per page (0–100), trend line over time, list of open issues assigned to Staff persona.
5. **Fallback:** If AI call fails/times out, still show raw axe-core violations — feature must degrade gracefully, not break.

### Testing (this is the point of this feature)
- Unit test the JSON parser/validator for the LLM response (reject malformed output, retry once, fall back to raw violation text).
- Snapshot test: known bad HTML fixture → expect axe-core to catch specific rule IDs (`color-contrast`, `image-alt`, `label`, `aria-required-attr`).
- Integration test: run scanner against a page you've intentionally broken, assert score drops.
- CI gate: fail build if new critical violations introduced.

### Security notes
- Sanitize any HTML snippet before sending to the LLM (strip inline scripts) to avoid prompt injection via malicious page content.
- Never execute AI-suggested code automatically — always human-in-the-loop (Staff approves the diff).

---

## 2. AI Lost & Found Matcher

**What it does:** Fans/staff upload a photo + short description of a lost item. The system generates embeddings (text + optionally image) and matches against a "found items" pool, returning ranked candidates with confidence scores — no chat needed, just a match list.

### Architecture
```
Upload (photo + text) → CLIP/text-embedding model (via Groq or a small local model)
                              ↓
                    Vector stored in MongoDB Atlas Vector Search
                              ↓
              Cosine similarity search against found-items index
                              ↓
                  Ranked matches with confidence % → Staff review queue
```

### Implementation steps
1. **Embedding generation:** Use a text-embedding model for description ("black backpack, red zipper, Gate 4") — MongoDB Atlas Vector Search supports this natively, or use `sentence-transformers` locally to keep it free/offline.
2. **Schema:** `found_items { embedding[], description, location, timestamp, photoUrl, claimedBy }`.
3. **Matching endpoint:** `POST /api/lost-items` → generate embedding → `$vectorSearch` aggregation → return top 5 matches with similarity score.
4. **UI:** Simple grid, no chat — "Is this yours? [Yes, claim] [No]".
5. **Staff workflow:** Matches above 85% confidence auto-suggested; below that, goes to manual review queue.

### Testing
- Unit test embedding similarity math with fixed known vectors (deterministic, no API call needed).
- Integration test: seed 10 found items, query with a known-similar description, assert correct item ranks #1.
- Edge case tests: empty description, duplicate items, no matches found.

### Security notes
- Rate-limit uploads per user to prevent abuse/spam of the matching index.
- Strip EXIF/location metadata from uploaded photos before storage (privacy).

---

## 3. Smart Queue & Wait-Time Predictor

**What it does:** Predicts wait time at gates, food courts, and restrooms using historical + live check-in data, surfaced on the map you already built (no new AI-chat surface).

### Implementation steps
1. Log timestamped check-in/check-out events per zone (you likely already have some of this from crowd density).
2. Simple regression/moving-average model (doesn't need an LLM at inference — cheaper, faster, more testable): `predicted_wait = f(current_queue_length, historical_avg_at_this_hour, staff_count)`.
3. Optional: use GenAI once, offline, to help you write/tune the heuristic — not at runtime.
4. Expose `GET /api/wait-time?zone=gate-c` → `{ estimatedMinutes, confidence }`.
5. Overlay on your existing SVG map as a color-coded badge.

### Testing
- Pure function → trivially unit-testable with fixed inputs/outputs.
- Backtest against historical data (if you can simulate it) to report MAE (mean absolute error) — gives you a real "efficiency" metric to show judges.

---

## 4. Sustainability Footprint Tracker

**What it does:** Tracks estimated carbon footprint of a fan's day (transport mode, food choices) and gives AI-generated personalized tips — but the calculation itself is a rule-based formula (testable), AI only writes the summary sentence.

### Implementation steps
1. Fan logs transport mode (walk/transit/car/rideshare) during onboarding or via a quick widget.
2. Rule engine: `co2_kg = distance_km * emission_factor[mode]` — standard published emission factors, deterministic.
3. AI layer generates one friendly sentence: "You saved ~2.3kg CO2 by taking transit today — that's like planting 0.1 trees." (fixed template + computed number, low hallucination risk since number is pre-computed, not generated by the model).
4. Aggregate dashboard for Organizers: total tournament-wide footprint estimate.

### Testing
- Unit test emission calculations against known reference values.
- Snapshot test the message template with fixed inputs.

---

## 5. Offline Multilingual Audio Announcements (Accessibility)

**What it does:** Pre-generates TTS audio for common stadium announcements in all 10+ supported languages, cached and served instantly — helps visually impaired fans and anyone who can't read signage fast enough.

### Implementation steps
1. Maintain a fixed list of announcement templates ("Gate {X} is now closed", "Medical assistance needed at {zone}").
2. Batch-generate audio via TTS (e.g., ElevenLabs, or open-source Coqui TTS for cost control) **ahead of time**, not live — cheaper, faster, cacheable.
3. Store audio files in blob storage keyed by `{template_id}_{language}`, fill in dynamic slots (gate number) via lightweight audio concatenation or a small live TTS call only for the variable part.
4. Expose as accessible `<audio>` player with transcripts (also satisfies WCAG — always pair audio with text).

### Testing
- Verify every template has audio generated for every supported language (completeness check script).
- Accessibility test: transcript text matches audio content (manual QA checklist, or diff against original template).

---

## Suggested build order for remaining time

| Priority | Feature | Effort | Judging impact |
|---|---|---|---|
| 1 | Accessibility Scanner | Medium | High — direct rubric hit |
| 2 | Lost & Found Matcher | Medium | High — novel, testable, real feature |
| 3 | Wait-Time Predictor | Low | Medium — cheap to build, good demo |
| 4 | Sustainability Tracker | Low | Medium |
| 5 | Multilingual Audio | Medium-High | Medium — nice polish if time allows |

## General testing checklist to add regardless of which features you pick
- [ ] Unit tests for every pure function (calculations, parsers, validators)
- [ ] Integration tests for API routes (mock DB, mock AI calls)
- [ ] AI response validation: schema-check every LLM output before using it; never trust free-text as structured data
- [ ] Graceful degradation: what happens if the AI call fails or times out? (show cached/fallback data, don't crash)
- [ ] Accessibility: automated axe-core scan + at least one manual screen-reader pass (VoiceOver/NVDA)
- [ ] Security: rate limiting on AI-calling endpoints, input sanitization before sending anything to the LLM, no secrets in client bundle
