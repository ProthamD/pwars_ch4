/**
 * @fileoverview Announcements API.
 *
 * GET  /api/announcements              — list all templates + languages
 * POST /api/announcements              — log a played announcement + optional Groq live translation
 * POST /api/announcements?action=translate — translate an arbitrary text via Groq
 *
 * TTS playback is handled entirely client-side via the Web Speech API (free, zero API keys).
 * This backend handles: template serving, logging, and on-demand Groq translation for
 * custom texts that don't have a hardcoded translation.
 */

import { NextRequest, NextResponse } from "next/server";
import { getGroqClient } from "@/lib/groq";
import { connectToDatabase } from "@/lib/mongodb";
import {
  TEMPLATES,
  LANGUAGES,
  CATEGORY_META,
  getMissingTranslations,
} from "@/lib/announcementTemplates";

// ─── GET — serve templates and language catalogue ─────────────────────────────

export async function GET() {
  // Report translation coverage per language
  const coverage = LANGUAGES.reduce<Record<string, number>>((acc, lang) => {
    const missing = getMissingTranslations(lang.code).length;
    acc[lang.code] = Math.round(((TEMPLATES.length - missing) / TEMPLATES.length) * 100);
    return acc;
  }, {});

  return NextResponse.json({
    templates: TEMPLATES,
    languages: LANGUAGES,
    categories: CATEGORY_META,
    coverage,
    totalTemplates: TEMPLATES.length,
    totalLanguages: LANGUAGES.length,
  });
}

// ─── POST — log announcement or request live translation ──────────────────────

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    const body = await request.json();

    // ── Live translation via Groq ───────────────────────────────────────────
    if (action === "translate") {
      const { text, targetLanguage, targetCode } = body as {
        text: string;
        targetLanguage: string;
        targetCode: string;
      };

      if (!text?.trim() || !targetLanguage) {
        return NextResponse.json({ error: "text and targetLanguage are required" }, { status: 400 });
      }

      // Security: cap input length to prevent token abuse
      const safeText = text.slice(0, 500);

      try {
        const groq = getGroqClient();
        const completion = await groq.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: `You are a professional stadium announcer translator. Translate the given announcement text to ${targetLanguage}.
Rules:
- Return ONLY the translated text, no explanations, no quotes
- Preserve {slot} placeholders exactly as-is (e.g. {gate}, {zone}, {minutes})
- Use formal, clear language suitable for public announcement
- Keep the same tone and urgency as the original`,
            },
            { role: "user", content: safeText },
          ],
          max_tokens: 300,
          temperature: 0.2,
          stream: false,
        });

        const translated = completion.choices[0]?.message?.content?.trim() ?? safeText;

        // Log translation request to DB (best-effort)
        try {
          const mongoose = await connectToDatabase();
          const db = mongoose.connection.db;
          if (db) {
            await db
              .collection("announcement_logs")
              .insertOne({
                type: "live_translation",
                originalText: safeText,
                translatedText: translated,
                targetLanguage,
                targetCode,
                timestamp: new Date(),
              });
          }
        } catch { /* DB unavailable — continue */ }

        return NextResponse.json({ translated, source: "groq" });
      } catch {
        // AI unavailable — return original text (graceful degradation)
        return NextResponse.json({ translated: text, source: "fallback" });
      }
    }

    // ── Log a played announcement ───────────────────────────────────────────
    const { templateId, languageCode, resolvedText } = body as {
      templateId?: string;
      languageCode?: string;
      resolvedText?: string;
    };

    try {
      const mongoose = await connectToDatabase();
      const db = mongoose.connection.db;
      if (db) {
        await db
          .collection("announcement_logs")
          .insertOne({
            type: "played",
            templateId,
            languageCode,
            resolvedText,
            timestamp: new Date(),
          });
      }
    } catch { /* DB unavailable */ }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Request failed" }, { status: 500 });
  }
}
