import { requireRole } from "@/lib/auth/authorization";
import { AssessmentReviewManager } from "@/components/assessments/assessment-review-manager";

export default async function InstructorAssessmentReviewsPage() {
  await requireRole(["instructor"]);
  return <AssessmentReviewManager />;
}
