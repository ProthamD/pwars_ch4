/**
 * @fileoverview Pure deterministic functions for the Accessibility Compliance Scanner.
 * No Next.js, no DB, no network — fully unit-testable in isolation.
 *
 * Scoring model: Each violation deducts points based on WCAG impact level.
 *   critical: -20  serious: -10  moderate: -5  minor: -2
 * Score is clamped to [0, 100].
 */

// ─── Types ─────────────────────────────────────────────────────────────────────

export type ViolationImpact = "critical" | "serious" | "moderate" | "minor";

/** Raw axe-core violation shape (subset we care about) */
export interface RawViolation {
  id: string;
  impact: ViolationImpact | null;
  description: string;
  helpUrl: string;
  nodes: Array<{ target: string[]; html: string; failureSummary?: string }>;
}

/** Violation enriched with AI fix suggestion (or raw fallback) */
export interface EnrichedViolation extends RawViolation {
  /** AI-generated explanation. Falls back to description if AI unavailable. */
  explanation: string;
  /** AI-suggested code snippet fix. Empty string if unavailable. */
  fixSnippet: string;
  /** Severity label (mirrors impact) */
  severity: ViolationImpact | "unknown";
  /** Affected HTML element sample (first node) */
  elementSample: string;
}

/** Persisted accessibility report for one route */
export interface AccessibilityReport {
  route: string;
  timestamp: string;       // ISO 8601
  score: number;           // 0–100
  violations: EnrichedViolation[];
  criticalCount: number;
  seriousCount: number;
  moderateCount: number;
  minorCount: number;
  totalViolations: number;
  /** Whether the AI enrichment succeeded */
  aiEnriched: boolean;
}

// ─── Score calculation ─────────────────────────────────────────────────────────

/** Deduction per impact level */
export const IMPACT_DEDUCTIONS: Record<ViolationImpact, number> = {
  critical: 20,
  serious:  10,
  moderate:  5,
  minor:     2,
};

/**
 * Calculate accessibility score from a list of violations.
 * Pure, deterministic — safe to unit-test with fixed inputs.
 *
 * @param violations - Array of raw axe-core violations
 * @returns score 0–100 (100 = no violations)
 */
export function calculateScore(violations: RawViolation[]): number {
  let deduction = 0;
  for (const v of violations) {
    const impact = v.impact ?? "minor";
    deduction += (IMPACT_DEDUCTIONS[impact] ?? 2) * v.nodes.length;
  }
  return Math.max(0, Math.min(100, 100 - deduction));
}

// ─── Violation counters ────────────────────────────────────────────────────────

/**
 * Count violations by impact level.
 * @returns Record of impact → count
 */
export function countByImpact(
  violations: RawViolation[]
): Record<ViolationImpact, number> {
  const counts: Record<ViolationImpact, number> = {
    critical: 0, serious: 0, moderate: 0, minor: 0,
  };
  for (const v of violations) {
    if (v.impact && v.impact in counts) counts[v.impact]++;
  }
  return counts;
}

// ─── AI response JSON validator ────────────────────────────────────────────────

/**
 * Expected shape of the LLM structured-output response per violation.
 * The LLM is instructed to return ONLY this JSON — never free text.
 */
export interface AiFixSuggestion {
  explanation: string;
  fixSnippet: string;
  severity: ViolationImpact | "unknown";
}

/**
 * Validate and parse a raw LLM response string into AiFixSuggestion.
 * Returns null on malformed input instead of throwing — caller falls back to raw violation.
 *
 * @param raw - Raw string from LLM (should be valid JSON)
 * @returns Parsed AiFixSuggestion or null if invalid
 */
export function parseAiFixSuggestion(raw: string): AiFixSuggestion | null {
  try {
    // Extract JSON from the string (model may wrap in backticks)
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[0]);

    // Validate required fields and types
    if (typeof parsed.explanation !== "string") return null;
    if (typeof parsed.fixSnippet !== "string") return null;

    const validSeverities: Array<ViolationImpact | "unknown"> = [
      "critical", "serious", "moderate", "minor", "unknown",
    ];
    if (!validSeverities.includes(parsed.severity)) return null;

    // Reject empty explanations (model hallucinated nothing useful)
    if (parsed.explanation.trim().length < 5) return null;

    return {
      explanation: parsed.explanation.trim(),
      fixSnippet: parsed.fixSnippet.trim(),
      severity: parsed.severity,
    };
  } catch {
    return null;
  }
}

// ─── Violation enrichment (fallback path, no AI) ──────────────────────────────

/**
 * Enrich a raw axe-core violation with fallback values when AI is unavailable.
 * This ensures the feature degrades gracefully — still shows violation data.
 */
export function enrichViolationFallback(v: RawViolation): EnrichedViolation {
  return {
    ...v,
    explanation: v.description,
    fixSnippet: "",
    severity: v.impact ?? "unknown",
    elementSample: v.nodes[0]?.html ?? "",
  };
}

/**
 * Enrich a raw violation with AI-provided fix suggestion.
 * Falls back gracefully if the AI response is malformed.
 */
export function enrichViolationWithAi(
  v: RawViolation,
  aiRaw: string
): EnrichedViolation {
  const suggestion = parseAiFixSuggestion(aiRaw);
  if (!suggestion) return enrichViolationFallback(v);

  return {
    ...v,
    explanation: suggestion.explanation,
    fixSnippet: suggestion.fixSnippet,
    severity: suggestion.severity,
    elementSample: v.nodes[0]?.html ?? "",
  };
}

// ─── Score grading ─────────────────────────────────────────────────────────────

export type ScoreGrade = "A" | "B" | "C" | "D" | "F";

/**
 * Convert numeric score to letter grade.
 * Pure function — deterministic, testable.
 */
export function scoreToGrade(score: number): ScoreGrade {
  if (score >= 95) return "A";
  if (score >= 80) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  return "F";
}

/**
 * Return a human-readable status label for a score.
 */
export function scoreToStatus(score: number): string {
  if (score >= 95) return "Excellent";
  if (score >= 80) return "Good";
  if (score >= 60) return "Needs Attention";
  if (score >= 40) return "Poor";
  return "Critical";
}

// ─── HTML sanitizer (before sending to LLM) ───────────────────────────────────

/**
 * Strip inline event handlers and script-related content from an HTML snippet
 * before sending to the AI, to prevent prompt injection.
 *
 * @param html - Raw HTML snippet from axe-core node
 * @returns Sanitized HTML string
 */
export function sanitizeHtmlForAi(html: string): string {
  return html
    .replace(/on\w+="[^"]*"/gi, "")   // remove event handlers: onclick="..."
    .replace(/on\w+='[^']*'/gi, "")   // remove: onclick='...'
    .replace(/<script[\s\S]*?<\/script>/gi, "") // remove script tags
    .replace(/javascript:[^"'`\s]*/gi, "")      // remove javascript: URIs
    .slice(0, 500); // cap length to prevent token abuse
}

// ─── Seeded demo data (for offline/test mode) ─────────────────────────────────

/** Demo routes to scan (matches the actual Next.js app routes) */
export const DEMO_ROUTES: string[] = [
  "/dashboard",
  "/assistant",
  "/navigation",
  "/alerts",
  "/lost-found",
  "/sustainability",
  "/accessibility",
];

/**
 * Generate a seeded demo report for a route (used when scanner is in demo mode).
 * Deterministic given the same routeIndex.
 */
export function generateDemoReport(route: string, routeIndex: number): AccessibilityReport {
  // Deterministically vary score by route index for a realistic demo
  const baseScore = Math.max(50, 95 - routeIndex * 7);
  const criticalCount = routeIndex === 0 ? 0 : routeIndex > 3 ? 1 : 0;
  const seriousCount = routeIndex > 2 ? 1 : 0;
  const moderateCount = Math.min(2, routeIndex);
  const minorCount = routeIndex;

  const violations: EnrichedViolation[] = [];

  if (criticalCount > 0) {
    violations.push({
      id: "color-contrast",
      impact: "critical",
      description: "Elements must have sufficient color contrast",
      helpUrl: "https://dequeuniversity.com/rules/axe/4.9/color-contrast",
      nodes: [{ target: [".nav-link"], html: '<a class="nav-link" style="color:#aaa">Sign In</a>' }],
      explanation: "The navigation link has insufficient contrast ratio (2.1:1). WCAG AA requires at least 4.5:1 for normal text.",
      fixSnippet: '/* Fix: increase contrast */\n.nav-link { color: #e0e0e0; /* ratio 7.2:1 */ }',
      severity: "critical",
      elementSample: '<a class="nav-link" style="color:#aaa">Sign In</a>',
    });
  }

  if (seriousCount > 0) {
    violations.push({
      id: "image-alt",
      impact: "serious",
      description: "Images must have alternate text",
      helpUrl: "https://dequeuniversity.com/rules/axe/4.9/image-alt",
      nodes: [{ target: ["img.avatar"], html: '<img class="avatar" src="/avatar.jpg">' }],
      explanation: "The avatar image is missing an alt attribute. Screen readers cannot describe this image to visually impaired users.",
      fixSnippet: '<img class="avatar" src="/avatar.jpg" alt="User profile photo">',
      severity: "serious",
      elementSample: '<img class="avatar" src="/avatar.jpg">',
    });
  }

  if (moderateCount > 0) {
    violations.push({
      id: "label",
      impact: "moderate",
      description: "Form elements must have labels",
      helpUrl: "https://dequeuniversity.com/rules/axe/4.9/label",
      nodes: [{ target: ["input#search"], html: '<input id="search" type="text" placeholder="Search...">' }],
      explanation: "The search input has no associated label. Users relying on screen readers will not know the purpose of this field.",
      fixSnippet: '<label for="search">Search venues</label>\n<input id="search" type="text" placeholder="Search...">',
      severity: "moderate",
      elementSample: '<input id="search" type="text" placeholder="Search...">',
    });
  }

  return {
    route,
    timestamp: new Date(Date.now() - routeIndex * 3600000).toISOString(),
    score: Math.max(0, baseScore - criticalCount * 20 - seriousCount * 10 - moderateCount * 5 - minorCount * 2),
    violations,
    criticalCount,
    seriousCount,
    moderateCount,
    minorCount,
    totalViolations: violations.length,
    aiEnriched: true,
  };
}
