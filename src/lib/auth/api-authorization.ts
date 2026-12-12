import "server-only";
import { NextResponse } from "next/server";
import { getCurrentProfile, type AcademyRole } from "@/lib/auth/authorization";
import { db } from "@/lib/db";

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

export async function authorizeCourseApi(courseId: string, allowed: AcademyRole[] = ["super_admin", "instructor"]) {
  const access = await authorizeApi(allowed);
  if (access.response) return access;
  if (access.profile!.role === "super_admin") return access;

  const assigned = await db.query(
    "SELECT 1 FROM course_instructors WHERE course_id = $1 AND instructor_id = $2 LIMIT 1",
    [courseId, access.profile!.id]
  );
  if (!assigned.rowCount) {
    return { profile: null, response: NextResponse.json({ error: "You are not assigned to manage this course." }, { status: 403 }) };
  }
  return access;
}
