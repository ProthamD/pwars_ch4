/**
 * @fileoverview Signup validation unit tests (mirrors API route logic).
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;

function validateSignup(name: string, email: string, password: string): string[] {
  const errors: string[] = [];
  if (!name || name.trim().length < 2) errors.push("Name must be at least 2 characters.");
  if (name?.trim().length > 100) errors.push("Name too long.");
  if (!email || !EMAIL_REGEX.test(email)) errors.push("A valid email address is required.");
  if (!password || password.length < PASSWORD_MIN) errors.push(`Password must be at least ${PASSWORD_MIN} characters.`);
  if (password && !/[A-Z]/.test(password)) errors.push("Password must contain at least one uppercase letter.");
  if (password && !/[0-9]/.test(password)) errors.push("Password must contain at least one number.");
  return errors;
}

describe("Signup Validation", () => {
  test("accepts valid credentials", () => {
    expect(validateSignup("John Doe", "john@example.com", "Password1")).toHaveLength(0);
  });

  test("rejects name shorter than 2 chars", () => {
    const errs = validateSignup("J", "john@example.com", "Password1");
    expect(errs.some(e => e.includes("Name"))).toBe(true);
  });

  test("rejects invalid email", () => {
    const errs = validateSignup("John", "not-an-email", "Password1");
    expect(errs.some(e => e.includes("email"))).toBe(true);
  });

  test("rejects password under 8 chars", () => {
    const errs = validateSignup("John", "john@example.com", "Ab1");
    expect(errs.some(e => e.includes("8 characters"))).toBe(true);
  });

  test("rejects password without uppercase", () => {
    const errs = validateSignup("John", "john@example.com", "password1");
    expect(errs.some(e => e.includes("uppercase"))).toBe(true);
  });

  test("rejects password without number", () => {
    const errs = validateSignup("John", "john@example.com", "Password");
    expect(errs.some(e => e.includes("number"))).toBe(true);
  });

  test("accepts strong password", () => {
    expect(validateSignup("John Doe", "john@example.com", "Secur3Pass!")).toHaveLength(0);
  });

  test("rejects empty fields", () => {
    const errs = validateSignup("", "", "");
    expect(errs.length).toBeGreaterThan(0);
  });

  test("rejects all invalid simultaneously", () => {
    const errs = validateSignup("", "bad", "weak");
    expect(errs.length).toBeGreaterThanOrEqual(3);
  });
});
