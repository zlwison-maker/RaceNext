import { NextResponse } from "next/server";

import { loadPublicRaceListResult } from "../../../lib/raceGraphPublicServer";

export const dynamic = "force-dynamic";

const PUBLIC_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=0, s-maxage=120, must-revalidate",
} as const;

export async function GET() {
  const result = await loadPublicRaceListResult();
  return NextResponse.json(result.body, { status: result.status, headers: PUBLIC_HEADERS });
}
