/**
 * @fileoverview User Mongoose schema and model.
 * Stores FIFA World Cup 2026 platform users with their persona selection.
 * Supports both Google OAuth and email/password credentials.
 */

import mongoose, { Schema, Document, Model } from "mongoose";

/** User document interface */
export interface IUser extends Document {
  email: string;
  name: string;
  image?: string;
  provider: "google" | "credentials";
  password?: string; // hashed — only for credentials provider
  persona: "fan" | "organizer" | "volunteer" | "staff";
  preferredLanguage: string;
  createdAt: Date;
  lastLoginAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    image: {
      type: String,
      default: undefined,
    },
    provider: {
      type: String,
      enum: ["google", "credentials"],
      default: "credentials",
    },
    /** Bcrypt-hashed password — only set for credentials provider */
    password: {
      type: String,
      default: undefined,
      select: false, // never returned by default — must be explicitly requested
    },
    persona: {
      type: String,
      enum: ["fan", "organizer", "volunteer", "staff"],
      default: "fan",
    },
    preferredLanguage: {
      type: String,
      default: "English",
      maxlength: 20,
    },
    lastLoginAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent model re-registration in dev hot-reload
const UserModel: Model<IUser> =
  mongoose.models.User ?? mongoose.model<IUser>("User", UserSchema);

export default UserModel;
