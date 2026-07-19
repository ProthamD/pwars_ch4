/**
 * @fileoverview Sustainability footprint calculator API.
 * POST /api/sustainability — computes CO2 from transport + food, returns AI summary.
 *
 * Rule engine is deterministic (testable). AI only writes the summary sentence.
 * Emission factors from IPCC AR6 / EPA / UK BEIS published values.
 */
import { NextRequest, NextResponse } from "next/server";
import { getGroqClient } from "@/lib/groq";

// ─── Emission factors (kg CO2e per km or per item) ───────────────────────────

/** @see EPA eGRID 2023, IPCC AR6 WG3 Table 10.SM.7 */
export const TRANSPORT_FACTORS: Record<string, number> = {
  walking:   0.000,
  cycling:   0.000,
  transit:   0.041,  // bus/metro avg
  carpool:   0.058,  // shared ride, 2.5 occupants
  rideshare: 0.142,  // Uber/Lyft solo
  car:       0.192,  // average gasoline car
  flight:    0.255,  // short-haul per km
};

/** @see WWF / Poore & Nemecek 2018 (Science) — per meal serving */
export const FOOD_FACTORS: Record<string, number> = {
  vegan:       0.5,
  vegetarian:  1.0,
  chicken:     2.4,
  beef:        7.2,
  seafood:     1.8,
  mixed:       3.5,
};

/**
 * Pure calculation function — no side effects, unit-testable.
 * @returns { transportCO2, foodCO2, totalCO2, treesEquivalent }
 */
export function calculateFootprint(
  transportMode: string,
  distanceKm: number,
  foodChoice: string,
  meals: number
): { transportCO2: number; foodCO2: number; totalCO2: number; treesEquivalent: number; savedVsAvg: number } {
  const tfactor = TRANSPORT_FACTORS[transportMode] ?? TRANSPORT_FACTORS.car;
  const ffactor = FOOD_FACTORS[foodChoice]         ?? FOOD_FACTORS.mixed;

  const transportCO2     = Math.round(tfactor * distanceKm * 100) / 100;
  const foodCO2          = Math.round(ffactor * meals * 100) / 100;
  const totalCO2         = Math.round((transportCO2 + foodCO2) * 100) / 100;
  const treesEquivalent  = Math.round(totalCO2 / 21.77 * 100) / 100; // 1 tree absorbs ~21.77 kg CO2/yr
  const avgFanFootprint  = Math.round((TRANSPORT_FACTORS.rideshare * distanceKm + FOOD_FACTORS.mixed * meals) * 100) / 100;
  const savedVsAvg       = Math.round((avgFanFootprint - totalCO2) * 100) / 100;

  return { transportCO2, foodCO2, totalCO2, treesEquivalent, savedVsAvg };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      transportMode = "car",
      distanceKm    = 20,
      foodChoice    = "mixed",
      meals         = 2,
      language      = "English",
    } = body;

    // Validate inputs
    if (distanceKm < 0 || distanceKm > 5000) {
      return NextResponse.json({ error: "Invalid distance" }, { status: 400 });
    }
    if (meals < 0 || meals > 10) {
      return NextResponse.json({ error: "Invalid meal count" }, { status: 400 });
    }

    const result = calculateFootprint(transportMode, distanceKm, foodChoice, meals);

    // AI generates ONE friendly summary sentence — number is pre-computed, not hallucinated
    let aiSummary = "";
    try {
      const client = getGroqClient();
      const prompt = result.savedVsAvg > 0
        ? `You saved ${result.savedVsAvg} kg CO2 today vs average fan (${result.totalCO2} kg total). Transport: ${transportMode} (${distanceKm}km). Food: ${foodChoice} (${meals} meals). Write ONE encouraging sentence in ${language}. Max 30 words. Mention the savings number.`
        : `Your footprint today: ${result.totalCO2} kg CO2. Transport: ${transportMode} (${distanceKm}km). Food: ${foodChoice} (${meals} meals). Write ONE constructive tip in ${language} to reduce next time. Max 30 words.`;

      const completion = await client.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 60,
        temperature: 0.5,
      });
      aiSummary = completion.choices[0]?.message?.content?.trim() ?? "";
    } catch {
      // Fallback template if AI fails — feature degrades gracefully
      aiSummary = result.savedVsAvg > 0
        ? `Great choice! You saved ${result.savedVsAvg} kg CO2 compared to an average fan today.`
        : `Your footprint today is ${result.totalCO2} kg CO2. Consider transit next time to reduce emissions.`;
    }

    return NextResponse.json({ ...result, aiSummary, transportMode, foodChoice, distanceKm, meals });
  } catch {
    return NextResponse.json({ error: "Calculation failed" }, { status: 500 });
  }
}
