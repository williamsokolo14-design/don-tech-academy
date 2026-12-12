import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/authorization";

export const runtime = "nodejs";

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile) {
    return NextResponse.json({ error: "Profile not found or account disabled." }, { status: 403 });
  }

  return NextResponse.json({
    profile: {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role
    }
  });
}
