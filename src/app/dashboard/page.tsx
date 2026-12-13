import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth/authorization";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const profile = await requireProfile();
  if (profile.role === "super_admin") redirect("/admin");
  if (profile.role === "instructor") redirect("/instructor");
  redirect("/student");
}
