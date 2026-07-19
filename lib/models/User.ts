/**
 * @fileoverview User Mongoose schema and model.
 * Stores FIFA World Cup 2026 platform users with their persona selection.
 */

import mongoose, { Schema, Document, Model } from "mongoose";

/** User document interface */
export interface IUser extends Document {
  email: string;
  name: string;
  image?: string;
  provider: "google" | "credentials";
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
      default: null,
    },
    provider: {
      type: String,
      enum: ["google", "credentials"],
      default: "google",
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
