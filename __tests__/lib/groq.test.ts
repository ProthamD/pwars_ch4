/**
 * @fileoverview Unit tests for Groq AI utility functions.
 * The Groq SDK is mocked to allow testing in the Jest JSDOM environment.
 */

// Mock the Groq SDK before imports
jest.mock("groq-sdk", () => {
  return jest.fn().mockImplementation(() => ({
    chat: { completions: { create: jest.fn() } },
  }));
});

import { buildSystemPrompt, Persona, SupportedLanguage } from "@/lib/groq";

describe("buildSystemPrompt", () => {
  const PERSONAS: Persona[] = ["fan", "organizer", "volunteer", "staff"];
  const LANGUAGES: SupportedLanguage[] = ["English", "Spanish", "French"];

  test.each(PERSONAS)("generates non-empty prompt for persona: %s", (persona) => {
    const prompt = buildSystemPrompt(persona, "English");
    expect(prompt).toBeTruthy();
    expect(typeof prompt).toBe("string");
    expect(prompt.length).toBeGreaterThan(50);
  });

  test.each(LANGUAGES)("includes language instruction for: %s", (lang) => {
    const prompt = buildSystemPrompt("fan", lang);
    expect(prompt).toContain(lang);
  });

  test("fan prompt mentions navigation and facilities", () => {
    const prompt = buildSystemPrompt("fan", "English");
    expect(prompt.toLowerCase()).toContain("navigation");
  });

  test("organizer prompt mentions crowd", () => {
    const prompt = buildSystemPrompt("organizer", "English");
    expect(prompt.toLowerCase()).toContain("crowd");
  });

  test("volunteer prompt mentions escalation", () => {
    const prompt = buildSystemPrompt("volunteer", "English");
    expect(prompt.toLowerCase()).toContain("escalation");
  });

  test("staff prompt mentions maintenance", () => {
    const prompt = buildSystemPrompt("staff", "English");
    expect(prompt.toLowerCase()).toContain("maintenance");
  });

  test("all prompts mention FIFA World Cup 2026", () => {
    PERSONAS.forEach((persona) => {
      const prompt = buildSystemPrompt(persona, "English");
      expect(prompt).toContain("FIFA World Cup 2026");
    });
  });

  test("prompt contains max_tokens guidance (concise response hint)", () => {
    const prompt = buildSystemPrompt("fan", "English");
    expect(prompt).toContain("200 words");
  });
});
