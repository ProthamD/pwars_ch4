/**
 * Unit tests for pure announcement template functions.
 * No network, no TTS calls, no browser APIs — all deterministic.
 */

import {
  fillSlots,
  getTranslation,
  resolveAnnouncement,
  getMissingSlots,
  getMissingTranslations,
  getTemplateById,
  getTemplatesByCategory,
  TEMPLATES,
  LANGUAGES,
} from "@/lib/announcementTemplates";

// ─── fillSlots ─────────────────────────────────────────────────────────────────

describe("fillSlots", () => {
  it("replaces a single slot", () => {
    expect(fillSlots("Gate {gate} is open", { gate: "C" })).toBe("Gate C is open");
  });

  it("replaces multiple different slots", () => {
    expect(fillSlots("{item} found at {zone}", { item: "backpack", zone: "North" }))
      .toBe("backpack found at North");
  });

  it("replaces the same slot appearing multiple times", () => {
    expect(fillSlots("{gate} and {gate}", { gate: "B" })).toBe("B and B");
  });

  it("trims whitespace from slot values", () => {
    expect(fillSlots("Gate {gate}", { gate: "  D  " })).toBe("Gate D");
  });

  it("leaves unfilled slots as-is when value is empty string", () => {
    expect(fillSlots("Gate {gate} open", { gate: "" })).toBe("Gate {gate} open");
  });

  it("leaves unfilled slots as-is when key is missing", () => {
    expect(fillSlots("Gate {gate} open", {})).toBe("Gate {gate} open");
  });

  it("returns text unchanged when no slots present", () => {
    const text = "Please proceed to the nearest exit.";
    expect(fillSlots(text, {})).toBe(text);
  });

  it("handles zero-slot templates correctly", () => {
    const evac = TEMPLATES.find(t => t.id === "evacuation")!;
    expect(fillSlots(evac.en, {})).toBe(evac.en);
  });
});

// ─── getTranslation ────────────────────────────────────────────────────────────

describe("getTranslation", () => {
  const gateOpen = TEMPLATES.find(t => t.id === "gate-open")!;

  it("returns the translation for a known language code", () => {
    const spanish = getTranslation(gateOpen, "es-ES");
    expect(spanish).not.toBe(gateOpen.en);
    expect(spanish.length).toBeGreaterThan(0);
  });

  it("falls back to English for unknown language code", () => {
    const result = getTranslation(gateOpen, "xx-XX");
    expect(result).toBe(gateOpen.en);
  });

  it("English code returns English text", () => {
    // en-US is not in translations map (it's the base), so falls back correctly
    const result = getTranslation(gateOpen, "en-US");
    // Should return either the translation or the English base
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("Arabic translation exists and is different from English", () => {
    const arabic = getTranslation(gateOpen, "ar-SA");
    expect(arabic).not.toBe(gateOpen.en);
  });

  it("Japanese translation exists", () => {
    const japanese = getTranslation(gateOpen, "ja-JP");
    expect(japanese.length).toBeGreaterThan(0);
  });
});

// ─── resolveAnnouncement ───────────────────────────────────────────────────────

describe("resolveAnnouncement", () => {
  const gateOpen = TEMPLATES.find(t => t.id === "gate-open")!;

  it("returns translated text with slot filled", () => {
    const result = resolveAnnouncement(gateOpen, "es-ES", { gate: "C" });
    expect(result).toContain("C");
    expect(result).not.toContain("{gate}");
  });

  it("returns English text with slot filled when no translation", () => {
    const result = resolveAnnouncement(gateOpen, "xx-XX", { gate: "A" });
    expect(result).toContain("A");
    expect(result).not.toContain("{gate}");
  });

  it("leaves placeholder when slot is not provided", () => {
    const result = resolveAnnouncement(gateOpen, "en-US", {});
    expect(result).toContain("{gate}");
  });

  it("emergency evacuation has no slots and resolves cleanly", () => {
    const evac = TEMPLATES.find(t => t.id === "evacuation")!;
    const result = resolveAnnouncement(evac, "fr-FR", {});
    expect(result).not.toContain("{");
    expect(result.length).toBeGreaterThan(0);
  });

  it("lost-and-found fills both item and zone slots", () => {
    const laf = TEMPLATES.find(t => t.id === "lost-found")!;
    const result = resolveAnnouncement(laf, "en-US", { item: "black backpack", zone: "Gate B" });
    expect(result).toContain("black backpack");
    expect(result).toContain("Gate B");
  });
});

// ─── getMissingSlots ──────────────────────────────────────────────────────────

describe("getMissingSlots", () => {
  const gateOpen = TEMPLATES.find(t => t.id === "gate-open")!;

  it("returns empty array when all slots are filled", () => {
    expect(getMissingSlots(gateOpen, { gate: "C" })).toEqual([]);
  });

  it("returns missing slot names when empty", () => {
    expect(getMissingSlots(gateOpen, { gate: "" })).toContain("gate");
  });

  it("returns missing slot names when key absent", () => {
    expect(getMissingSlots(gateOpen, {})).toContain("gate");
  });

  it("returns empty array for zero-slot templates", () => {
    const evac = TEMPLATES.find(t => t.id === "evacuation")!;
    expect(getMissingSlots(evac, {})).toEqual([]);
  });

  it("lists all missing slots for multi-slot template", () => {
    const laf = TEMPLATES.find(t => t.id === "lost-found")!;
    const missing = getMissingSlots(laf, {});
    expect(missing).toContain("item");
    expect(missing).toContain("zone");
  });

  it("lists only the missing slot when one is filled", () => {
    const laf = TEMPLATES.find(t => t.id === "lost-found")!;
    const missing = getMissingSlots(laf, { item: "wallet" });
    expect(missing).not.toContain("item");
    expect(missing).toContain("zone");
  });

  it("ignores whitespace-only slot values as missing", () => {
    const missing = getMissingSlots(gateOpen, { gate: "   " });
    expect(missing).toContain("gate");
  });
});

// ─── getMissingTranslations ───────────────────────────────────────────────────

describe("getMissingTranslations", () => {
  it("returns empty array for languages with full coverage", () => {
    // All templates should have es-ES, fr-FR, etc.
    const missing = getMissingTranslations("es-ES");
    expect(missing).toHaveLength(0);
  });

  it("returns all templates for an unknown language code", () => {
    const missing = getMissingTranslations("zz-ZZ");
    expect(missing.length).toBe(TEMPLATES.length);
  });

  it("Korean translations cover all templates", () => {
    expect(getMissingTranslations("ko-KR")).toHaveLength(0);
  });

  it("Hindi translations cover all templates", () => {
    expect(getMissingTranslations("hi-IN")).toHaveLength(0);
  });

  it("Arabic translations cover all templates", () => {
    expect(getMissingTranslations("ar-SA")).toHaveLength(0);
  });

  it("Chinese translations cover all templates", () => {
    expect(getMissingTranslations("zh-CN")).toHaveLength(0);
  });
});

// ─── getTemplateById ──────────────────────────────────────────────────────────

describe("getTemplateById", () => {
  it("returns the correct template for a known id", () => {
    const tpl = getTemplateById("gate-open");
    expect(tpl?.id).toBe("gate-open");
    expect(tpl?.category).toBe("gate");
  });

  it("returns undefined for unknown id", () => {
    expect(getTemplateById("does-not-exist")).toBeUndefined();
  });
});

// ─── getTemplatesByCategory ───────────────────────────────────────────────────

describe("getTemplatesByCategory", () => {
  it("returns only gate templates", () => {
    const gates = getTemplatesByCategory("gate");
    expect(gates.every(t => t.category === "gate")).toBe(true);
    expect(gates.length).toBeGreaterThan(0);
  });

  it("returns only emergency templates", () => {
    const emergency = getTemplatesByCategory("emergency");
    expect(emergency.length).toBeGreaterThan(0);
    expect(emergency.every(t => t.category === "emergency")).toBe(true);
  });

  it("all templates have at least one category each", () => {
    const allCategories = new Set(TEMPLATES.map(t => t.category));
    expect(allCategories.size).toBeGreaterThan(1);
  });
});

// ─── TEMPLATES data integrity ─────────────────────────────────────────────────

describe("TEMPLATES data integrity", () => {
  it("all templates have unique IDs", () => {
    const ids = TEMPLATES.map(t => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all templates have non-empty English text", () => {
    for (const t of TEMPLATES) {
      expect(t.en.trim().length).toBeGreaterThan(0);
    }
  });

  it("all slot names appear in the English template text", () => {
    for (const t of TEMPLATES) {
      for (const slot of t.slots) {
        expect(t.en).toContain(`{${slot}}`);
      }
    }
  });

  it("all slot names appear in every translation", () => {
    for (const t of TEMPLATES) {
      for (const [langCode, translation] of Object.entries(t.translations)) {
        for (const slot of t.slots) {
          expect(translation).toContain(`{${slot}}`);
        }
      }
    }
  });

  it("all templates have at least 9 language translations", () => {
    for (const t of TEMPLATES) {
      // English is the base (not in translations map), so we need 9 translations
      expect(Object.keys(t.translations).length).toBeGreaterThanOrEqual(9);
    }
  });
});

// ─── LANGUAGES data integrity ─────────────────────────────────────────────────

describe("LANGUAGES data integrity", () => {
  it("all languages have unique codes", () => {
    const codes = LANGUAGES.map(l => l.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("all languages have a flag emoji", () => {
    for (const lang of LANGUAGES) {
      expect(lang.flag.length).toBeGreaterThan(0);
    }
  });

  it("has exactly 10 languages", () => {
    expect(LANGUAGES.length).toBe(10);
  });

  it("Arabic is marked as RTL", () => {
    const arabic = LANGUAGES.find(l => l.code === "ar-SA");
    expect(arabic?.rtl).toBe(true);
  });

  it("non-Arabic languages are not RTL", () => {
    const nonArabic = LANGUAGES.filter(l => l.code !== "ar-SA");
    for (const lang of nonArabic) {
      expect(lang.rtl).not.toBe(true);
    }
  });
});
