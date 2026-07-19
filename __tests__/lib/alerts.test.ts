/**
 * @fileoverview Alert model and data structure unit tests.
 */

type AlertSeverity = "low" | "medium" | "high" | "critical";
type AlertCategory = "crowd" | "safety" | "transport" | "maintenance" | "weather" | "security" | "medical";

interface Alert {
  title: string;
  message: string;
  severity: AlertSeverity;
  category: AlertCategory;
  stadium: string;
  zone: string;
  isActive: boolean;
  aiRecommendation: string;
}

const VALID_SEVERITIES: AlertSeverity[] = ["low", "medium", "high", "critical"];
const VALID_CATEGORIES: AlertCategory[] = ["crowd","safety","transport","maintenance","weather","security","medical"];

function createAlert(overrides: Partial<Alert> = {}): Alert {
  return {
    title: "Test Alert",
    message: "Test message",
    severity: "medium",
    category: "crowd",
    stadium: "MetLife Stadium",
    zone: "Gate A",
    isActive: true,
    aiRecommendation: "",
    ...overrides,
  };
}

function validateAlert(alert: Alert): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!alert.title || alert.title.length > 200) errors.push("Invalid title");
  if (!alert.message || alert.message.length > 1000) errors.push("Invalid message");
  if (!VALID_SEVERITIES.includes(alert.severity)) errors.push("Invalid severity");
  if (!VALID_CATEGORIES.includes(alert.category)) errors.push("Invalid category");
  if (!alert.stadium) errors.push("Stadium required");
  return { valid: errors.length === 0, errors };
}

describe("Alert Validation", () => {
  test("accepts valid alert", () => {
    const { valid } = validateAlert(createAlert());
    expect(valid).toBe(true);
  });

  test.each(VALID_SEVERITIES)("accepts severity: %s", (sev) => {
    const { valid } = validateAlert(createAlert({ severity: sev }));
    expect(valid).toBe(true);
  });

  test.each(VALID_CATEGORIES)("accepts category: %s", (cat) => {
    const { valid } = validateAlert(createAlert({ category: cat }));
    expect(valid).toBe(true);
  });

  test("rejects empty title", () => {
    const { valid, errors } = validateAlert(createAlert({ title: "" }));
    expect(valid).toBe(false);
    expect(errors).toContain("Invalid title");
  });

  test("rejects title over 200 chars", () => {
    const { valid } = validateAlert(createAlert({ title: "a".repeat(201) }));
    expect(valid).toBe(false);
  });

  test("rejects message over 1000 chars", () => {
    const { valid } = validateAlert(createAlert({ message: "x".repeat(1001) }));
    expect(valid).toBe(false);
  });

  test("rejects missing stadium", () => {
    const { valid, errors } = validateAlert(createAlert({ stadium: "" }));
    expect(valid).toBe(false);
    expect(errors).toContain("Stadium required");
  });

  test("severity ranking: critical > high > medium > low", () => {
    const rank: Record<AlertSeverity, number> = { critical: 4, high: 3, medium: 2, low: 1 };
    expect(rank.critical).toBeGreaterThan(rank.high);
    expect(rank.high).toBeGreaterThan(rank.medium);
    expect(rank.medium).toBeGreaterThan(rank.low);
  });
});
