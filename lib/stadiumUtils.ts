/**
 * @fileoverview Pure deterministic functions for StadiumIQ features.
 * No Next.js, no DB, no LLM — fully unit-testable in isolation.
 */

// ─── Wait-Time Predictor ──────────────────────────────────────────────────────

export const BASE_WAIT: Record<string, number> = {
  gate: 8, food: 6, restroom: 4, medical: 2, merch: 5,
  access: 3, concourse: 1, section: 2,
};

export const CROWD_FACTOR: Record<string, number> = {
  high: 2.4, medium: 1.5, low: 0.8,
};

/**
 * Predict queue wait time — pure, no side-effects.
 * @param zoneType - e.g. "gate", "food", "restroom"
 * @param crowdLevel - "high" | "medium" | "low"
 * @param timeFactor - hour-of-day multiplier (0.6–2.0)
 */
export function predictWaitTime(
  zoneType: string,
  crowdLevel: "high" | "medium" | "low",
  timeFactor: number
): { estimatedMinutes: number; confidence: number; trend: "rising"|"stable"|"falling" } {
  const base  = BASE_WAIT[zoneType] ?? 5;
  const crowd = CROWD_FACTOR[crowdLevel] ?? 1.0;
  const raw   = base * crowd * timeFactor;
  const estimatedMinutes = Math.round(Math.max(1, raw));
  const confidence = Math.round(
    (0.75 + (crowdLevel === "high" ? 0.10 : crowdLevel === "medium" ? 0.07 : 0.04)) * 100
  ) / 100;
  const trend: "rising"|"stable"|"falling" =
    timeFactor >= 1.6 ? "rising" : timeFactor <= 0.8 ? "falling" : "stable";
  return { estimatedMinutes, confidence, trend };
}

// ─── Sustainability Footprint Calculator ─────────────────────────────────────

/** IPCC AR6 WG3 Table 10.SM.7 + EPA eGRID 2023 — kg CO2e per km */
export const TRANSPORT_FACTORS: Record<string, number> = {
  walking:   0.000,
  cycling:   0.000,
  transit:   0.041,
  carpool:   0.058,
  rideshare: 0.142,
  car:       0.192,
  flight:    0.255,
};

/** Poore & Nemecek 2018 (Science) — kg CO2e per meal */
export const FOOD_FACTORS: Record<string, number> = {
  vegan:       0.5,
  vegetarian:  1.0,
  chicken:     2.4,
  seafood:     1.8,
  mixed:       3.5,
  beef:        7.2,
};

/**
 * Calculate carbon footprint — pure, deterministic, testable.
 * @returns transportCO2, foodCO2, totalCO2, treesEquivalent, savedVsAvg (all in kg CO2e)
 */
export function calculateFootprint(
  transportMode: string,
  distanceKm: number,
  foodChoice: string,
  meals: number
): { transportCO2: number; foodCO2: number; totalCO2: number; treesEquivalent: number; savedVsAvg: number } {
  const tf = TRANSPORT_FACTORS[transportMode] ?? TRANSPORT_FACTORS.car;
  const ff = FOOD_FACTORS[foodChoice]         ?? FOOD_FACTORS.mixed;

  const transportCO2    = Math.round(tf * distanceKm * 100) / 100;
  const foodCO2         = Math.round(ff * meals * 100) / 100;
  const totalCO2        = Math.round((transportCO2 + foodCO2) * 100) / 100;
  const treesEquivalent = Math.round(totalCO2 / 21.77 * 100) / 100;
  const avgFanFootprint = Math.round(
    (TRANSPORT_FACTORS.rideshare * distanceKm + FOOD_FACTORS.mixed * meals) * 100
  ) / 100;
  const savedVsAvg = Math.round((avgFanFootprint - totalCO2) * 100) / 100;

  return { transportCO2, foodCO2, totalCO2, treesEquivalent, savedVsAvg };
}

// ─── Lost & Found — TF-IDF Cosine Similarity ─────────────────────────────────

function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
}

function termFreq(tokens: string[]): Record<string, number> {
  const tf: Record<string, number> = {};
  for (const t of tokens) tf[t] = (tf[t] ?? 0) + 1;
  return tf;
}

/**
 * Cosine similarity between two text descriptions.
 * Pure function — no API calls, no DB, fully deterministic.
 * @returns number 0–1 (1 = identical)
 */
export function cosineSimilarity(a: string, b: string): number {
  const tokA = tokenize(a);
  const tokB = tokenize(b);
  if (tokA.length === 0 || tokB.length === 0) return 0;

  const tfA = termFreq(tokA);
  const tfB = termFreq(tokB);
  const vocab = new Set([...Object.keys(tfA), ...Object.keys(tfB)]);

  let dot = 0, normA = 0, normB = 0;
  for (const word of vocab) {
    const wa = tfA[word] ?? 0;
    const wb = tfB[word] ?? 0;
    dot   += wa * wb;
    normA += wa * wa;
    normB += wb * wb;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
