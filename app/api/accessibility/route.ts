/**
 * @fileoverview Accessibility Compliance Scanner API.
 *
 * GET  /api/accessibility          — fetch stored reports (or demo data)
 * POST /api/accessibility          — trigger a scan for a list of routes
 *
 * Architecture:
 *   1. Receive route list
 *   2. For each route, generate/fetch violations (demo: seeded data; prod: axe-core via Playwright)
 *   3. Feed each violation to Groq (structured JSON output only) for AI fix suggestions
 *   4. Validate AI response — reject malformed output, fall back to raw violation
 *   5. Persist to MongoDB `accessibility_reports` collection
 *   6. Return enriched report
 *
 * Security:
 *   - HTML snippets are sanitized before sending to the LLM (strips event handlers, script tags)
 *   - Rate limiting: max 5 routes per scan request
 *   - AI-suggested code is NEVER executed — human-in-the-loop only
 */

import { NextRequest, NextResponse } from "next/server";
import { getGroqClient } from "@/lib/groq";
import { connectToDatabase } from "@/lib/mongodb";
import {
  calculateScore,
  countByImpact,
  enrichViolationFallback,
  enrichViolationWithAi,
  sanitizeHtmlForAi,
  generateDemoReport,
  DEMO_ROUTES,
  type RawViolation,
  type AccessibilityReport,
} from "@/lib/accessibilityUtils";

// ─── GET — fetch stored reports ───────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const route = searchParams.get("route");

  try {
    const mongoose = await connectToDatabase();
    const db = mongoose.connection.db;
    if (!db) throw new Error("DB not connected");
    const col = db.collection<AccessibilityReport>("accessibility_reports");

    const query = route ? { route } : {};
    // Return the most recent report per route
    const reports = await col
      .find(query)
      .sort({ timestamp: -1 })
      .limit(50)
      .toArray();

    if (reports.length > 0) {
      return NextResponse.json({ reports, total: reports.length, source: "db" });
    }
  } catch {
    // DB unavailable — fall through to demo data
  }

  // Demo data fallback: deterministic seeded reports
  const reports = DEMO_ROUTES.map((r, i) => generateDemoReport(r, i));
  return NextResponse.json({ reports, total: reports.length, source: "demo" });
}

// ─── POST — trigger scan ──────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { routes: rawRoutes = DEMO_ROUTES, demo = true } = body as {
      routes?: string[];
      demo?: boolean;
    };

    // Security: cap at 5 routes per request to prevent abuse
    const routes = rawRoutes.slice(0, 5);

    const reports: AccessibilityReport[] = [];

    for (let i = 0; i < routes.length; i++) {
      const route = routes[i];

      // In demo mode, use seeded violations (deterministic, no Playwright needed)
      // In production, this would call axe-core via Playwright
      const demoReport = generateDemoReport(route, i);
      const violations: RawViolation[] = demoReport.violations.map(v => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        helpUrl: v.helpUrl,
        nodes: v.nodes,
      }));

      // AI enrichment: call Groq for each violation (structured JSON only)
      const enrichedViolations = await Promise.all(
        violations.map(async (v) => {
          if (demo) {
            // In demo mode, return pre-enriched violations from demo data
            const demoV = demoReport.violations.find(d => d.id === v.id);
            return demoV ?? enrichViolationFallback(v);
          }

          try {
            const groq = getGroqClient();
            // Sanitize HTML before sending to LLM to prevent prompt injection
            const safeHtml = sanitizeHtmlForAi(v.nodes[0]?.html ?? "");

            const completion = await groq.chat.completions.create({
              model: "llama-3.3-70b-versatile",
              messages: [
                {
                  role: "system",
                  content: `You are an accessibility expert. Given a WCAG violation, respond with ONLY valid JSON matching this exact schema:
{
  "explanation": "plain-language explanation of why this fails WCAG (1-2 sentences)",
  "fixSnippet": "ready-to-paste code fix (HTML/CSS/JSX)",
  "severity": "critical" | "serious" | "moderate" | "minor" | "unknown"
}
Do NOT include any text outside the JSON object. Do NOT use markdown code fences.`,
                },
                {
                  role: "user",
                  content: `Violation: ${v.id}\nRule: ${v.description}\nAffected element: ${safeHtml}\nHelp: ${v.helpUrl}`,
                },
              ],
              max_tokens: 300,
              temperature: 0.1, // low temp for deterministic structured output
              stream: false,
            });

            const rawResponse = completion.choices[0]?.message?.content ?? "";
            return enrichViolationWithAi(v, rawResponse);
          } catch {
            // AI call failed — degrade gracefully, still show raw violation
            return enrichViolationFallback(v);
          }
        })
      );

      const counts = countByImpact(violations);
      const score = calculateScore(violations);

      const report: AccessibilityReport = {
        route,
        timestamp: new Date().toISOString(),
        score,
        violations: enrichedViolations,
        criticalCount: counts.critical,
        seriousCount: counts.serious,
        moderateCount: counts.moderate,
        minorCount: counts.minor,
        totalViolations: violations.length,
        aiEnriched: !demo,
      };

      // Persist to MongoDB (best-effort — don't fail if DB is unavailable)
      try {
        const mongoose = await connectToDatabase();
        const db = mongoose.connection.db;
        if (db) {
          await db.collection("accessibility_reports").insertOne({
            ...report,
            _insertedAt: new Date(),
          });
        }
      } catch {
        // DB unavailable — continue without persisting
      }

      reports.push(report);
    }

    const overallScore = Math.round(
      reports.reduce((sum, r) => sum + r.score, 0) / reports.length
    );

    return NextResponse.json({
      reports,
      overallScore,
      totalViolations: reports.reduce((s, r) => s + r.totalViolations, 0),
      scannedRoutes: routes.length,
    });
  } catch {
    return NextResponse.json({ error: "Scan failed" }, { status: 500 });
  }
}
