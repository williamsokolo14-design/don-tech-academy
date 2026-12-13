import { requireRole } from "@/lib/auth/authorization";
import { StudentAssessmentList } from "@/components/assessments/student-assessment-list";

export const dynamic = "force-dynamic";

export default async function StudentAssessmentsPage() {
  await requireRole(["student"]);
  return <StudentAssessmentList />;
}
