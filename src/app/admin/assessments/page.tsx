import { requireRole } from "@/lib/auth/authorization";
import { AssessmentManager } from "@/components/assessments/assessment-manager";

export default async function AdminAssessmentsPage() {
  await requireRole(["super_admin"]);
  return <AssessmentManager role="admin" />;
}
