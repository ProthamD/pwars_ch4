/**
 * @fileoverview User signup API endpoint.
 * POST /api/auth/signup — creates a new user with hashed password in MongoDB.
 *
 * Security:
 * - Password hashed with bcrypt (12 rounds)
 * - Email sanitized and validated
 * - Prevents duplicate accounts
 * - Returns only safe fields (no password in response)
 */

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import UserModel from "@/lib/models/User";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;
const NAME_MAX = 100;
const BCRYPT_ROUNDS = 12;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, password } = body;

    // --- Validation ---
    const errors: string[] = [];

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      errors.push("Name must be at least 2 characters.");
    }
    if (name?.trim().length > NAME_MAX) {
      errors.push(`Name must be under ${NAME_MAX} characters.`);
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      errors.push("A valid email address is required.");
    }
    if (!password || password.length < PASSWORD_MIN) {
      errors.push(`Password must be at least ${PASSWORD_MIN} characters.`);
    }
    if (password && !/[A-Z]/.test(password)) {
      errors.push("Password must contain at least one uppercase letter.");
    }
    if (password && !/[0-9]/.test(password)) {
      errors.push("Password must contain at least one number.");
    }

    if (errors.length > 0) {
      return NextResponse.json({ error: errors.join(" ") }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanName = name.trim().slice(0, NAME_MAX);

    await connectToDatabase();

    // Prevent duplicate accounts
    const existing = await UserModel.findOne({ email: cleanEmail });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // Hash password with bcrypt
    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // Create user in MongoDB
    const newUser = await UserModel.create({
      email: cleanEmail,
      name: cleanName,
      provider: "credentials",
      password: hashedPassword,
      persona: "fan",
      preferredLanguage: "English",
    });

    // Return safe user object (never include password)
    return NextResponse.json(
      {
        success: true,
        user: {
          id: newUser._id.toString(),
          email: newUser.email,
          name: newUser.name,
          persona: newUser.persona,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Internal server error. Please try again." },
      { status: 500 }
    );
  }
}
