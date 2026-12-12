import { requireRole } from "@/lib/auth/authorization";
import { StudentDashboard } from "@/components/student/student-dashboard";

export default async function StudentDashboardPage() {
  const profile = await requireRole(["student"]);
  return <StudentDashboard fullName={profile.full_name} />;
}
