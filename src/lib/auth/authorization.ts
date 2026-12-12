import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";

export type AcademyRole = "super_admin" | "instructor" | "student";

export type AcademyProfile = {
  id: string;
  auth_subject: string;
  email: string;
  full_name: string;
  role: AcademyRole;
  is_active: boolean;
};

export async function getCurrentProfile(): Promise<AcademyProfile | null> {
  const { data, error } = await auth.getSession();
  if (error || !data?.user?.id) return null;

  const result = await db.query<AcademyProfile>(
    `SELECT id, auth_subject, email, full_name, role, is_active
       FROM profiles
      WHERE auth_subject = $1
      LIMIT 1`,
    [data.user.id]
  );

  const profile = result.rows[0];
  if (!profile || !profile.is_active) return null;
  return profile;
}

export async function requireProfile(): Promise<AcademyProfile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  return profile;
}

export async function requireRole(
  allowed: AcademyRole[]
): Promise<AcademyProfile> {
  const profile = await requireProfile();
  if (!allowed.includes(profile.role)) redirect("/dashboard");
  return profile;
}
