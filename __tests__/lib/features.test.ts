/**
 * Unit tests for pure deterministic functions across StadiumIQ features.
 * These test the rule engines — no LLM calls, no DB, no network.
 */

import { predictWaitTime, TRANSPORT_FACTORS, FOOD_FACTORS } from "@/lib/stadiumUtils";
import { calculateFootprint } from "@/lib/stadiumUtils";
import { cosineSimilarity } from "@/lib/stadiumUtils";

// ─── Wait-Time Predictor ──────────────────────────────────────────────────────

describe("predictWaitTime", () => {
  it("returns higher wait for high-crowd gate than low-crowd gate", () => {
    const high = predictWaitTime("gate", "high", 1.0);
    const low  = predictWaitTime("gate", "low",  1.0);
    expect(high.estimatedMinutes).toBeGreaterThan(low.estimatedMinutes);
  });

  it("returns higher wait during peak time factor", () => {
    const peak    = predictWaitTime("gate", "medium", 2.0);
    const offPeak = predictWaitTime("gate", "medium", 0.6);
    expect(peak.estimatedMinutes).toBeGreaterThan(offPeak.estimatedMinutes);
  });

  it("trend is rising when timeFactor >= 1.6", () => {
    const result = predictWaitTime("food", "high", 1.8);
    expect(result.trend).toBe("rising");
  });

  it("trend is falling when timeFactor <= 0.8", () => {
    const result = predictWaitTime("food", "low", 0.6);
    expect(result.trend).toBe("falling");
  });

  it("trend is stable at neutral time factor", () => {
    const result = predictWaitTime("restroom", "medium", 1.0);
    expect(result.trend).toBe("stable");
  });

  it("never returns negative wait time", () => {
    const result = predictWaitTime("section", "low", 0.1);
    expect(result.estimatedMinutes).toBeGreaterThanOrEqual(1);
  });

  it("confidence is between 0 and 1", () => {
    const result = predictWaitTime("gate", "high", 1.5);
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });

  it("medical zone has lower base wait than gate", () => {
    const gate    = predictWaitTime("gate",    "medium", 1.0);
    const medical = predictWaitTime("medical", "medium", 1.0);
    expect(medical.estimatedMinutes).toBeLessThan(gate.estimatedMinutes);
  });

  it("unknown zone type defaults to 5 min base", () => {
    const result = predictWaitTime("unknown_zone", "medium", 1.0);
    expect(result.estimatedMinutes).toBeGreaterThan(0);
  });
});

// ─── Sustainability Footprint Calculator ─────────────────────────────────────

describe("calculateFootprint", () => {
  it("walking has zero transport CO2", () => {
    const result = calculateFootprint("walking", 10, "vegan", 1);
    expect(result.transportCO2).toBe(0);
  });

  it("cycling has zero transport CO2", () => {
    const result = calculateFootprint("cycling", 15, "vegan", 1);
    expect(result.transportCO2).toBe(0);
  });

  it("private car has higher CO2 than transit for same distance", () => {
    const car     = calculateFootprint("car",     20, "mixed", 2);
    const transit = calculateFootprint("transit", 20, "mixed", 2);
    expect(car.totalCO2).toBeGreaterThan(transit.totalCO2);
  });

  it("beef has higher food CO2 than vegan", () => {
    const beef  = calculateFootprint("transit", 10, "beef",  2);
    const vegan = calculateFootprint("transit", 10, "vegan", 2);
    expect(beef.foodCO2).toBeGreaterThan(vegan.foodCO2);
  });

  it("totalCO2 equals sum of transport and food", () => {
    const result = calculateFootprint("car", 30, "chicken", 2);
    expect(result.totalCO2).toBeCloseTo(result.transportCO2 + result.foodCO2, 1);
  });

  it("treesEquivalent is proportional to totalCO2", () => {
    const small = calculateFootprint("walking", 0,  "vegan", 1);
    const large = calculateFootprint("car",     50, "beef",  3);
    expect(large.treesEquivalent).toBeGreaterThan(small.treesEquivalent);
  });

  it("savedVsAvg is positive when choosing eco options", () => {
    const result = calculateFootprint("transit", 20, "vegan", 2);
    expect(result.savedVsAvg).toBeGreaterThan(0);
  });

  it("savedVsAvg is negative for high-impact choices", () => {
    const result = calculateFootprint("car", 200, "beef", 3);
    expect(result.savedVsAvg).toBeLessThan(0);
  });

  it("distance zero returns only food CO2", () => {
    const result = calculateFootprint("car", 0, "chicken", 1);
    expect(result.transportCO2).toBe(0);
    expect(result.foodCO2).toBeGreaterThan(0);
  });

  it("known reference values match IPCC factors", () => {
    // 10km by transit: 10 * 0.041 = 0.41 kg
    const result = calculateFootprint("transit", 10, "vegan", 0);
    expect(result.transportCO2).toBeCloseTo(0.41, 1);
  });

  it("all transport factors are non-negative", () => {
    Object.values(TRANSPORT_FACTORS).forEach(f => expect(f).toBeGreaterThanOrEqual(0));
  });

  it("all food factors are non-negative", () => {
    Object.values(FOOD_FACTORS).forEach(f => expect(f).toBeGreaterThanOrEqual(0));
  });
});

// ─── Lost & Found — Cosine Similarity ────────────────────────────────────────

describe("cosineSimilarity", () => {
  it("identical strings return 1", () => {
    expect(cosineSimilarity("black backpack", "black backpack")).toBeCloseTo(1.0);
  });

  it("completely different strings return 0", () => {
    expect(cosineSimilarity("apple juice", "football match")).toBe(0);
  });

  it("partial match returns value between 0 and 1", () => {
    const score = cosineSimilarity("black backpack red zipper", "black backpack");
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThan(1);
  });

  it("more similar descriptions score higher", () => {
    const highMatch = cosineSimilarity("black backpack red zipper laptop", "black backpack red zipper");
    const lowMatch  = cosineSimilarity("yellow hat small child", "black backpack red zipper");
    expect(highMatch).toBeGreaterThan(lowMatch);
  });

  it("empty string returns 0", () => {
    expect(cosineSimilarity("", "black backpack")).toBe(0);
    expect(cosineSimilarity("black backpack", "")).toBe(0);
  });

  it("order does not affect score (symmetric)", () => {
    const a = cosineSimilarity("blue water bottle stainless", "stainless water bottle blue");
    const b = cosineSimilarity("stainless water bottle blue", "blue water bottle stainless");
    expect(a).toBeCloseTo(b, 5);
  });

  it("case insensitive matching", () => {
    const upper = cosineSimilarity("BLACK BACKPACK", "black backpack");
    const lower = cosineSimilarity("black backpack", "black backpack");
    expect(upper).toBeCloseTo(lower, 5);
  });

  it("score is not affected by punctuation", () => {
    const a = cosineSimilarity("black, backpack! red-zipper.", "black backpack red zipper");
    const b = cosineSimilarity("black backpack red zipper", "black backpack red zipper");
    expect(a).toBeCloseTo(b, 1);
  });

  it("returns number between 0 and 1 for any input", () => {
    const score = cosineSimilarity("lost my iPhone near the food court section 228", "iPhone 14 pro case clear");
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });
});
