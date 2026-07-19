/**
 * @fileoverview ChatLog Mongoose schema and model.
 * Persists all AI assistant conversations for analytics and audit.
 */

import mongoose, { Schema, Document, Model } from "mongoose";

/** Individual chat message */
export interface IChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

/** ChatLog document interface */
export interface IChatLog extends Document {
  userId: string;
  userEmail: string;
  persona: string;
  language: string;
  stadium: string;
  messages: IChatMessage[];
  sessionId: string;
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true, maxlength: 5000 },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ChatLogSchema = new Schema<IChatLog>(
  {
    userId: { type: String, required: true, index: true },
    userEmail: { type: String, required: true, index: true },
    persona: { type: String, required: true },
    language: { type: String, default: "English" },
    stadium: { type: String, default: "MetLife Stadium" },
    sessionId: { type: String, required: true, index: true },
    messages: [ChatMessageSchema],
  },
  { timestamps: true }
);

const ChatLogModel: Model<IChatLog> =
  mongoose.models.ChatLog ?? mongoose.model<IChatLog>("ChatLog", ChatLogSchema);

export default ChatLogModel;
