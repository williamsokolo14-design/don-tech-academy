import { NextRequest, NextResponse } from "next/server";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { createStreamDirectUpload } from "@/lib/video/cloudflare-stream";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const maxDurationSeconds =
    input.maxDurationSeconds === undefined ? 7200 : Number(input.maxDurationSeconds);

  if (
    name.length < 2 ||
    name.length > 200 ||
    !Number.isInteger(maxDurationSeconds) ||
    maxDurationSeconds < 1 ||
    maxDurationSeconds > 7200
  ) {
    return NextResponse.json(
      { error: "Provide a video name and a maximum duration between 1 and 7200 seconds." },
      { status: 400 }
    );
  }

  try {
    const upload = await createStreamDirectUpload({ name, maxDurationSeconds });
    return NextResponse.json(
      { videoAssetId: upload.uid, uploadUrl: upload.uploadUrl },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Video upload could not be prepared. Check the Cloudflare Stream configuration." },
      { status: 503 }
    );
  }
}
