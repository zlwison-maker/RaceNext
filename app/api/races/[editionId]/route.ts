import { NextResponse } from "next/server";

import { loadPublicRaceDetailResult } from "../../../../lib/raceGraphPublicServer";

export const dynamic = "force-dynamic";

const PUBLIC_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=0, s-maxage=120, must-revalidate",
} as const;

type Context = {
  params: Promise<{ editionId: string }>;
};

export async function GET(_request: Request, { params }: Context) {
  const { editionId } = await params;
  const result = await loadPublicRaceDetailResult(editionId);
  return NextResponse.json(result.body, { status: result.status, headers: PUBLIC_HEADERS });
}
