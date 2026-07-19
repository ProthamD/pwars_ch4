/**
 * @fileoverview Alerts API endpoint.
 * GET /api/alerts — returns active stadium operational alerts.
 * POST /api/alerts — creates a new alert (staff/organizer only).
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import AlertModel from "@/lib/models/Alert";
import { getGroqClient } from "@/lib/groq";

const STAFF_PERSONAS = ["organizer", "staff"];

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const stadium = searchParams.get("stadium") || "MetLife Stadium";
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);

    await connectToDatabase();

    const alerts = await AlertModel.find({ stadium, isActive: true })
      .sort({ severity: -1, createdAt: -1 })
      .limit(limit)
      .select("-__v");

    return NextResponse.json({ alerts, count: alerts.length });
  } catch (error) {
    console.error("Alerts GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { title, message, severity, category, stadium, zone } = body;

    if (!title || !message || !category) {
      return NextResponse.json({ error: "title, message, and category are required" }, { status: 400 });
    }

    // Generate AI recommendation for the alert
    let aiRecommendation = "";
    try {
      const client = getGroqClient();
      const completion = await client.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: "You are a FIFA World Cup 2026 stadium operations expert. Provide a brief, actionable recommendation (max 100 words) for the given alert.",
          },
          {
            role: "user",
            content: `Alert: ${title}\nDetails: ${message}\nCategory: ${category}\nSeverity: ${severity}\nLocation: ${zone} at ${stadium}`,
          },
        ],
        max_tokens: 150,
        temperature: 0.5,
      });
      aiRecommendation = completion.choices[0]?.message?.content ?? "";
    } catch (aiError) {
      console.error("AI recommendation error (non-fatal):", aiError);
    }

    await connectToDatabase();

    const alert = await AlertModel.create({
      title: title.slice(0, 200),
      message: message.slice(0, 1000),
      severity: severity || "medium",
      category,
      stadium: stadium || "MetLife Stadium",
      zone: zone || "General",
      aiRecommendation,
      isActive: true,
    });

    return NextResponse.json({ success: true, alert }, { status: 201 });
  } catch (error) {
    console.error("Alerts POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
