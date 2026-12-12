import "server-only";
import { NextResponse } from "next/server";
import { getCurrentProfile, type AcademyRole } from "@/lib/auth/authorization";

export async function authorizeApi(allowed: AcademyRole[]) {
  const profile = await getCurrentProfile();
  if (!profile) {
    return { profile: null, response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  }
  if (!allowed.includes(profile.role)) {
    return { profile: null, response: NextResponse.json({ error: "You do not have permission to perform this action." }, { status: 403 }) };
  }
  return { profile, response: null };
}
