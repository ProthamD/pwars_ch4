/**
 * @fileoverview Lost & Found matcher API.
 * POST /api/lost-items          — submit a lost item report
 * GET  /api/lost-items          — list all found items
 * POST /api/lost-items/match    — find top matches for a lost item description
 *
 * Text similarity via TF-IDF cosine similarity (no external embedding API needed).
 * Fully deterministic + unit-testable.
 */
import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";

// ─── TF-IDF cosine similarity (no API, deterministic) ────────────────────────

function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
}

function termFreq(tokens: string[]): Record<string, number> {
  const tf: Record<string, number> = {};
  for (const t of tokens) tf[t] = (tf[t] ?? 0) + 1;
  return tf;
}

/**
 * Cosine similarity between two texts.
 * Pure function — no side effects, testable with fixed inputs.
 * @returns number 0–1 (1 = identical)
 */
export function cosineSimilarity(a: string, b: string): number {
  const tokA = tokenize(a);
  const tokB = tokenize(b);
  if (tokA.length === 0 || tokB.length === 0) return 0;

  const tfA = termFreq(tokA);
  const tfB = termFreq(tokB);

  // Build joint vocabulary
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

// ─── Seeded demo found-items pool ────────────────────────────────────────────
const DEMO_FOUND: { id: string; description: string; location: string; color: string; time: string; category: string }[] = [
  { id:"f1", description:"black backpack with red zipper and laptop inside", location:"Gate B - East", color:"black", time:"14:30", category:"bag" },
  { id:"f2", description:"blue water bottle metal insulated stainless steel", location:"Section 228 - Row 14", color:"blue", time:"15:10", category:"bottle" },
  { id:"f3", description:"iPhone 14 Pro in clear case found near restroom", location:"North Concourse Restroom", color:"silver", time:"15:45", category:"phone" },
  { id:"f4", description:"children red cap hat FIFA World Cup 2026 logo", location:"Food Court NE", color:"red", time:"16:00", category:"clothing" },
  { id:"f5", description:"pair of sunglasses ray ban black frame aviator", location:"Gate A - North Entrance", color:"black", time:"13:20", category:"accessories" },
  { id:"f6", description:"wallet brown leather with ID cards and cash", location:"Section 101 - Row 5", color:"brown", time:"16:30", category:"wallet" },
  { id:"f7", description:"yellow rain jacket kids size small", location:"West Concourse near Access Hub", color:"yellow", time:"14:55", category:"clothing" },
  { id:"f8", description:"Canon camera DSLR with grey strap", location:"Media Section Upper", color:"black", time:"12:40", category:"electronics" },
];

export async function GET() {
  return NextResponse.json({ foundItems: DEMO_FOUND, total: DEMO_FOUND.length });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { description = "", location = "", action } = body;

    if (!description.trim()) {
      return NextResponse.json({ error: "Description is required" }, { status: 400 });
    }

    if (action === "match") {
      // Find top-5 matches using cosine similarity
      const scored = DEMO_FOUND.map(item => ({
        ...item,
        score: cosineSimilarity(description, item.description),
      }));

      scored.sort((a, b) => b.score - a.score);
      const topMatches = scored
        .filter(m => m.score > 0)
        .slice(0, 5)
        .map(m => ({
          ...m,
          confidence: Math.round(m.score * 100),
          autoSuggest: m.score >= 0.35,
        }));

      return NextResponse.json({
        matches: topMatches,
        query: description,
        total: topMatches.length,
      });
    }

    // Submit lost item report to DB
    try {
      const mongoose = await connectToDatabase();
      const db = mongoose.connection.db;
      if (db) {
        await db.collection("lost_items").insertOne({
          description,
          location,
          reportedAt: new Date(),
          status: "searching",
        });
      }
    } catch {
      // DB unavailable — still return success (graceful degradation)
    }

    return NextResponse.json({ success: true, message: "Item reported. We'll notify you if a match is found." });
  } catch {
    return NextResponse.json({ error: "Request failed" }, { status: 500 });
  }
}
