import { NextResponse } from "next/server";

// Liveness only: no user, database, or privileged information is queried.
// A successful response does not prove database readiness or user login health.
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { service: "biblioteca-web", status: "ok" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
