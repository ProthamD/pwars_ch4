/**
 * @fileoverview Health check endpoint for monitoring.
 * GET /api/health — returns service status.
 */
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "StadiumIQ",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    event: "FIFA World Cup 2026",
  });
}
