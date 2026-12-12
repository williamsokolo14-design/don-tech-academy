import { requireRole } from "@/lib/auth/authorization";
import { AssessmentManager } from "@/components/assessments/assessment-manager";

export default async function InstructorAssessmentsPage() {
  await requireRole(["instructor"]);
  return <AssessmentManager />;
}
