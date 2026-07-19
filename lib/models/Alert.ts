/**
 * @fileoverview Alert Mongoose schema for real-time stadium operational alerts.
 */

import mongoose, { Schema, Document, Model } from "mongoose";

export type AlertSeverity = "low" | "medium" | "high" | "critical";
export type AlertCategory =
  | "crowd"
  | "safety"
  | "transport"
  | "maintenance"
  | "weather"
  | "security"
  | "medical";

/** Alert document interface */
export interface IAlert extends Document {
  title: string;
  message: string;
  severity: AlertSeverity;
  category: AlertCategory;
  stadium: string;
  zone: string;
  isActive: boolean;
  aiRecommendation: string;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AlertSchema = new Schema<IAlert>(
  {
    title: { type: String, required: true, maxlength: 200 },
    message: { type: String, required: true, maxlength: 1000 },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
      index: true,
    },
    category: {
      type: String,
      enum: ["crowd", "safety", "transport", "maintenance", "weather", "security", "medical"],
      required: true,
    },
    stadium: { type: String, required: true, index: true },
    zone: { type: String, default: "General" },
    isActive: { type: Boolean, default: true, index: true },
    aiRecommendation: { type: String, maxlength: 500 },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const AlertModel: Model<IAlert> =
  mongoose.models.Alert ?? mongoose.model<IAlert>("Alert", AlertSchema);

export default AlertModel;
