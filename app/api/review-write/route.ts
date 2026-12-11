import { NextResponse } from "next/server";
import { guardReviewWrite } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * A light gate in front of review writes. The row itself is written to
 * Supabase by the client under RLS; this route only enforces a write limit so
 * one address cannot fill the table in a burst.
 */
export async function POST(request: Request) {
  const limited = guardReviewWrite(request);
  if (limited) return limited;
  return NextResponse.json({ ok: true });
}
