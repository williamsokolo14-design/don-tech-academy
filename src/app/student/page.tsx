import { requireRole } from "@/lib/auth/authorization";
import { StudentDashboard } from "@/components/student/student-dashboard";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const profile = await requireRole(["student"]);
  return <StudentDashboard fullName={profile.full_name} />;
}
