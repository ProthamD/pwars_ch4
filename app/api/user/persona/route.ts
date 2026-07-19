/**
 * @fileoverview User persona update API endpoint.
 * PATCH /api/user/persona — updates user's persona selection.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import UserModel from "@/lib/models/User";

const VALID_PERSONAS = ["fan", "organizer", "volunteer", "staff"];

export async function PATCH(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { persona, preferredLanguage } = body;

    if (persona && !VALID_PERSONAS.includes(persona)) {
      return NextResponse.json({ error: "Invalid persona" }, { status: 400 });
    }

    await connectToDatabase();

    const updateData: Record<string, string> = {};
    if (persona) updateData.persona = persona;
    if (preferredLanguage && typeof preferredLanguage === "string") {
      updateData.preferredLanguage = preferredLanguage.slice(0, 20);
    }

    const updated = await UserModel.findOneAndUpdate(
      { email: session.user.email },
      { $set: updateData },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      persona: updated.persona,
      preferredLanguage: updated.preferredLanguage,
    });
  } catch (error) {
    console.error("Persona update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const user = await UserModel.findOne({ email: session.user.email }).select(
      "name email persona preferredLanguage"
    );

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error("User GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
