/**
 * @fileoverview AI Chat API endpoint.
 * POST /api/chat — receives user message, returns AI response.
 * Persists conversation to MongoDB.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getChatResponse, Persona, SupportedLanguage } from "@/lib/groq";
import { connectToDatabase } from "@/lib/mongodb";
import ChatLogModel from "@/lib/models/ChatLog";

/** Sanitize user input to prevent injection */
function sanitizeInput(input: string): string {
  return input.trim().slice(0, 1000).replace(/[<>]/g, "");
}

export async function POST(request: NextRequest) {
  try {
    // Authentication check
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      message,
      persona = "fan",
      language = "English",
      sessionId,
      stadium = "MetLife Stadium",
      history = [],
    } = body;

    // Input validation
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const sanitizedMessage = sanitizeInput(message);
    if (!sanitizedMessage) {
      return NextResponse.json({ error: "Invalid message" }, { status: 400 });
    }

    // Get AI response
    const aiResponse = await getChatResponse(
      sanitizedMessage,
      persona as Persona,
      language as SupportedLanguage,
      history
    );

    // Persist to MongoDB
    try {
      await connectToDatabase();
      const sid = sessionId || `${session.user.email}-${Date.now()}`;

      await ChatLogModel.findOneAndUpdate(
        { sessionId: sid },
        {
          $set: {
            userId: (session.user as { userId?: string }).userId ?? session.user.email,
            userEmail: session.user.email,
            persona,
            language,
            stadium,
            sessionId: sid,
          },
          $push: {
            messages: {
              $each: [
                { role: "user", content: sanitizedMessage, timestamp: new Date() },
                { role: "assistant", content: aiResponse, timestamp: new Date() },
              ],
            },
          },
        },
        { upsert: true, new: true }
      );
    } catch (dbError) {
      console.error("DB persist error (non-fatal):", dbError);
    }

    return NextResponse.json({
      response: aiResponse,
      persona,
      language,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Internal server error. Please try again." },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({ message: "StadiumIQ Chat API v1.0" });
}
