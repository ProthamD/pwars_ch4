/**
 * Unit tests for pure deterministic accessibility scanner functions.
 * No LLM calls, no DB, no network — all inputs/outputs are fixed.
 */

import {
  calculateScore,
  countByImpact,
  parseAiFixSuggestion,
  enrichViolationFallback,
  enrichViolationWithAi,
  sanitizeHtmlForAi,
  scoreToGrade,
  scoreToStatus,
  IMPACT_DEDUCTIONS,
  type RawViolation,
} from "@/lib/accessibilityUtils";

// ─── Fixtures ──────────────────────────────────────────────────────────────────

const makeCritical = (id = "color-contrast"): RawViolation => ({
  id,
  impact: "critical",
  description: "Elements must have sufficient color contrast",
  helpUrl: "https://dequeuniversity.com/rules/axe/4.9/color-contrast",
  nodes: [{ target: [".link"], html: '<a class="link">Click</a>' }],
});

const makeSerious = (id = "image-alt"): RawViolation => ({
  id,
  impact: "serious",
  description: "Images must have alternate text",
  helpUrl: "https://dequeuniversity.com/rules/axe/4.9/image-alt",
  nodes: [{ target: ["img"], html: '<img src="/avatar.jpg">' }],
});

const makeModerate = (): RawViolation => ({
  id: "label",
  impact: "moderate",
  description: "Form elements must have labels",
  helpUrl: "https://dequeuniversity.com/rules/axe/4.9/label",
  nodes: [{ target: ["input"], html: '<input type="text">' }],
});

const makeMinor = (): RawViolation => ({
  id: "region",
  impact: "minor",
  description: "All page content should be contained by landmarks",
  helpUrl: "https://dequeuniversity.com/rules/axe/4.9/region",
  nodes: [{ target: ["div.content"], html: '<div class="content">text</div>' }],
});

// ─── calculateScore ────────────────────────────────────────────────────────────

describe("calculateScore", () => {
  it("returns 100 for zero violations", () => {
    expect(calculateScore([])).toBe(100);
  });

  it("deducts 20 per critical violation node", () => {
    const score = calculateScore([makeCritical()]);
    expect(score).toBe(100 - IMPACT_DEDUCTIONS.critical);
  });

  it("deducts 10 per serious violation node", () => {
    expect(calculateScore([makeSerious()])).toBe(100 - IMPACT_DEDUCTIONS.serious);
  });

  it("deducts 5 per moderate violation node", () => {
    expect(calculateScore([makeModerate()])).toBe(100 - IMPACT_DEDUCTIONS.moderate);
  });

  it("deducts 2 per minor violation node", () => {
    expect(calculateScore([makeMinor()])).toBe(100 - IMPACT_DEDUCTIONS.minor);
  });

  it("accumulates deductions for multiple violations", () => {
    const violations = [makeCritical(), makeSerious(), makeModerate()];
    const expected = 100 - 20 - 10 - 5;
    expect(calculateScore(violations)).toBe(expected);
  });

  it("never returns a negative score", () => {
    const manyViolations = Array(10).fill(null).map((_, i) => makeCritical(`id-${i}`));
    expect(calculateScore(manyViolations)).toBeGreaterThanOrEqual(0);
  });

  it("never exceeds 100", () => {
    expect(calculateScore([])).toBeLessThanOrEqual(100);
  });

  it("violation with null impact defaults to minor deduction", () => {
    const nullImpact: RawViolation = { ...makeMinor(), impact: null };
    const score = calculateScore([nullImpact]);
    expect(score).toBe(100 - 2);
  });

  it("multiple nodes on one violation each count separately", () => {
    const twoNodes: RawViolation = {
      ...makeCritical(),
      nodes: [
        { target: [".a"], html: '<a class="a">x</a>' },
        { target: [".b"], html: '<a class="b">y</a>' },
      ],
    };
    // 2 nodes × 20 deduction = 40 total
    expect(calculateScore([twoNodes])).toBe(60);
  });
});

// ─── countByImpact ────────────────────────────────────────────────────────────

describe("countByImpact", () => {
  it("returns zero counts for empty violations", () => {
    const counts = countByImpact([]);
    expect(counts.critical).toBe(0);
    expect(counts.serious).toBe(0);
    expect(counts.moderate).toBe(0);
    expect(counts.minor).toBe(0);
  });

  it("counts one critical correctly", () => {
    expect(countByImpact([makeCritical()]).critical).toBe(1);
  });

  it("counts mixed violations correctly", () => {
    const violations = [makeCritical(), makeCritical("other"), makeSerious(), makeModerate()];
    const counts = countByImpact(violations);
    expect(counts.critical).toBe(2);
    expect(counts.serious).toBe(1);
    expect(counts.moderate).toBe(1);
    expect(counts.minor).toBe(0);
  });

  it("ignores null impact in count (no crash)", () => {
    const nullImpact: RawViolation = { ...makeMinor(), impact: null };
    expect(() => countByImpact([nullImpact])).not.toThrow();
  });
});

// ─── parseAiFixSuggestion ─────────────────────────────────────────────────────

describe("parseAiFixSuggestion", () => {
  it("parses a valid JSON response", () => {
    const raw = JSON.stringify({
      explanation: "Missing alt text on image prevents screen readers from describing it.",
      fixSnippet: '<img src="/avatar.jpg" alt="User avatar">',
      severity: "serious",
    });
    const result = parseAiFixSuggestion(raw);
    expect(result).not.toBeNull();
    expect(result?.severity).toBe("serious");
    expect(result?.explanation).toContain("alt text");
  });

  it("extracts JSON wrapped in backtick code fences", () => {
    const raw = '```json\n{"explanation":"Fix this","fixSnippet":"<div>","severity":"minor"}\n```';
    const result = parseAiFixSuggestion(raw);
    expect(result).not.toBeNull();
    expect(result?.severity).toBe("minor");
  });

  it("returns null for malformed JSON", () => {
    expect(parseAiFixSuggestion("{not valid json}")).toBeNull();
  });

  it("returns null for missing explanation field", () => {
    const raw = JSON.stringify({ fixSnippet: "foo", severity: "minor" });
    expect(parseAiFixSuggestion(raw)).toBeNull();
  });

  it("returns null for missing fixSnippet field", () => {
    const raw = JSON.stringify({ explanation: "Something", severity: "minor" });
    expect(parseAiFixSuggestion(raw)).toBeNull();
  });

  it("returns null for invalid severity value", () => {
    const raw = JSON.stringify({ explanation: "Something", fixSnippet: "x", severity: "extreme" });
    expect(parseAiFixSuggestion(raw)).toBeNull();
  });

  it("returns null for empty string", () => {
    expect(parseAiFixSuggestion("")).toBeNull();
  });

  it("returns null for whitespace-only explanation", () => {
    const raw = JSON.stringify({ explanation: "   ", fixSnippet: "x", severity: "minor" });
    expect(parseAiFixSuggestion(raw)).toBeNull();
  });

  it("accepts all valid severity values", () => {
    for (const severity of ["critical", "serious", "moderate", "minor", "unknown"]) {
      const raw = JSON.stringify({ explanation: "Explanation here", fixSnippet: "fix", severity });
      expect(parseAiFixSuggestion(raw)).not.toBeNull();
    }
  });

  it("trims whitespace from explanation and fixSnippet", () => {
    const raw = JSON.stringify({ explanation: "  Fix this  ", fixSnippet: "  code  ", severity: "minor" });
    const result = parseAiFixSuggestion(raw);
    expect(result?.explanation).toBe("Fix this");
    expect(result?.fixSnippet).toBe("code");
  });
});

// ─── enrichViolationFallback ──────────────────────────────────────────────────

describe("enrichViolationFallback", () => {
  it("uses violation description as explanation", () => {
    const v = makeCritical();
    const enriched = enrichViolationFallback(v);
    expect(enriched.explanation).toBe(v.description);
  });

  it("sets empty fixSnippet", () => {
    expect(enrichViolationFallback(makeCritical()).fixSnippet).toBe("");
  });

  it("maps impact to severity", () => {
    expect(enrichViolationFallback(makeCritical()).severity).toBe("critical");
    expect(enrichViolationFallback(makeSerious()).severity).toBe("serious");
  });

  it("sets unknown severity when impact is null", () => {
    const nullImpact: RawViolation = { ...makeMinor(), impact: null };
    expect(enrichViolationFallback(nullImpact).severity).toBe("unknown");
  });

  it("extracts elementSample from first node html", () => {
    const enriched = enrichViolationFallback(makeCritical());
    expect(enriched.elementSample).toBe('<a class="link">Click</a>');
  });

  it("elementSample is empty string when no nodes", () => {
    const noNodes: RawViolation = { ...makeMinor(), nodes: [] };
    expect(enrichViolationFallback(noNodes).elementSample).toBe("");
  });
});

// ─── enrichViolationWithAi ────────────────────────────────────────────────────

describe("enrichViolationWithAi", () => {
  it("uses AI explanation when response is valid", () => {
    const v = makeCritical();
    const raw = JSON.stringify({
      explanation: "AI-generated explanation.",
      fixSnippet: '<a style="color:#fff">Click</a>',
      severity: "critical",
    });
    const enriched = enrichViolationWithAi(v, raw);
    expect(enriched.explanation).toBe("AI-generated explanation.");
    expect(enriched.fixSnippet).toBe('<a style="color:#fff">Click</a>');
  });

  it("falls back to raw violation when AI response is malformed", () => {
    const v = makeCritical();
    const enriched = enrichViolationWithAi(v, "not json at all");
    expect(enriched.explanation).toBe(v.description);
    expect(enriched.fixSnippet).toBe("");
  });

  it("falls back gracefully for empty AI response", () => {
    expect(() => enrichViolationWithAi(makeCritical(), "")).not.toThrow();
  });
});

// ─── sanitizeHtmlForAi ────────────────────────────────────────────────────────

describe("sanitizeHtmlForAi", () => {
  it("removes onclick handlers", () => {
    const html = '<button onclick="alert(1)">Click</button>';
    expect(sanitizeHtmlForAi(html)).not.toContain("onclick");
  });

  it("removes onmouseover handlers", () => {
    const html = '<div onmouseover="steal()">hover</div>';
    expect(sanitizeHtmlForAi(html)).not.toContain("onmouseover");
  });

  it("removes script tags", () => {
    const html = '<div><script>alert(1)</script>Content</div>';
    expect(sanitizeHtmlForAi(html)).not.toContain("<script>");
  });

  it("removes javascript: URIs", () => {
    const html = '<a href="javascript:alert(1)">link</a>';
    expect(sanitizeHtmlForAi(html)).not.toContain("javascript:");
  });

  it("caps output at 500 characters", () => {
    const longHtml = '<div class="x">'.repeat(200);
    expect(sanitizeHtmlForAi(longHtml).length).toBeLessThanOrEqual(500);
  });

  it("leaves clean HTML intact", () => {
    const clean = '<img src="/avatar.jpg" alt="User avatar">';
    expect(sanitizeHtmlForAi(clean)).toBe(clean);
  });

  it("handles empty string without throwing", () => {
    expect(() => sanitizeHtmlForAi("")).not.toThrow();
    expect(sanitizeHtmlForAi("")).toBe("");
  });
});

// ─── scoreToGrade ─────────────────────────────────────────────────────────────

describe("scoreToGrade", () => {
  it("returns A for score >= 95", () => {
    expect(scoreToGrade(100)).toBe("A");
    expect(scoreToGrade(95)).toBe("A");
  });

  it("returns B for score 80–94", () => {
    expect(scoreToGrade(80)).toBe("B");
    expect(scoreToGrade(94)).toBe("B");
  });

  it("returns C for score 60–79", () => {
    expect(scoreToGrade(60)).toBe("C");
    expect(scoreToGrade(79)).toBe("C");
  });

  it("returns D for score 40–59", () => {
    expect(scoreToGrade(40)).toBe("D");
    expect(scoreToGrade(59)).toBe("D");
  });

  it("returns F for score below 40", () => {
    expect(scoreToGrade(0)).toBe("F");
    expect(scoreToGrade(39)).toBe("F");
  });
});

// ─── scoreToStatus ────────────────────────────────────────────────────────────

describe("scoreToStatus", () => {
  it("returns Excellent for 95+", () => {
    expect(scoreToStatus(100)).toBe("Excellent");
  });

  it("returns Good for 80-94", () => {
    expect(scoreToStatus(85)).toBe("Good");
  });

  it("returns Needs Attention for 60-79", () => {
    expect(scoreToStatus(70)).toBe("Needs Attention");
  });

  it("returns Poor for 40-59", () => {
    expect(scoreToStatus(50)).toBe("Poor");
  });

  it("returns Critical for 0-39", () => {
    expect(scoreToStatus(0)).toBe("Critical");
  });

  it("grade and status are consistent", () => {
    const pairs: [number, string, string][] = [
      [100, "A", "Excellent"],
      [88,  "B", "Good"],
      [65,  "C", "Needs Attention"],
      [45,  "D", "Poor"],
      [20,  "F", "Critical"],
    ];
    for (const [score, grade, status] of pairs) {
      expect(scoreToGrade(score)).toBe(grade);
      expect(scoreToStatus(score)).toBe(status);
    }
  });
});
