import "server-only";
import { NextResponse } from "next/server";
import { UpstreamError } from "./http";

export function jsonError(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

export function routeError(error: unknown) {
  if (error instanceof UpstreamError) {
    return jsonError(error.status, error.message);
  }
  console.error("[healthverse] route error:", error instanceof Error ? error.message : error);
  return jsonError(500, "Something went wrong. Please try again.");
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
