/**
 * @fileoverview Input sanitization and validation utility tests.
 */

// Extracted sanitize function for testing (mirrors API route logic)
function sanitizeInput(input: string): string {
  return input.trim().slice(0, 1000).replace(/[<>]/g, "");
}

function isValidPersona(persona: string): boolean {
  return ["fan", "organizer", "volunteer", "staff"].includes(persona);
}

function isValidLanguage(lang: string): boolean {
  const valid = ["English","Spanish","French","Arabic","Portuguese","German","Japanese","Chinese","Hindi","Korean"];
  return valid.includes(lang);
}

describe("Input Sanitization", () => {
  test("trims whitespace", () => {
    expect(sanitizeInput("  hello  ")).toBe("hello");
  });

  test("removes angle brackets (XSS prevention)", () => {
    expect(sanitizeInput("<script>alert('xss')</script>")).toBe("scriptalert('xss')/script");
  });

  test("truncates at 1000 characters", () => {
    const long = "a".repeat(1500);
    expect(sanitizeInput(long)).toHaveLength(1000);
  });

  test("preserves normal text", () => {
    expect(sanitizeInput("Where is Gate A?")).toBe("Where is Gate A?");
  });

  test("handles empty string", () => {
    expect(sanitizeInput("")).toBe("");
  });

  test("handles unicode characters", () => {
    expect(sanitizeInput("¿Dónde está la puerta A?")).toContain("Dónde");
  });
});

describe("Persona Validation", () => {
  test.each(["fan", "organizer", "volunteer", "staff"])("accepts valid persona: %s", (p) => {
    expect(isValidPersona(p)).toBe(true);
  });

  test("rejects invalid persona", () => {
    expect(isValidPersona("admin")).toBe(false);
    expect(isValidPersona("")).toBe(false);
    expect(isValidPersona("hacker")).toBe(false);
  });
});

describe("Language Validation", () => {
  test.each(["English", "Spanish", "French", "Arabic"])("accepts valid language: %s", (l) => {
    expect(isValidLanguage(l)).toBe(true);
  });

  test("rejects invalid language", () => {
    expect(isValidLanguage("Klingon")).toBe(false);
    expect(isValidLanguage("")).toBe(false);
  });
});
