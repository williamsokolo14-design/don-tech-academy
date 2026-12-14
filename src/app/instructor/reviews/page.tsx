import { requireRole } from "@/lib/auth/authorization";
import { AssessmentReviewManager } from "@/components/assessments/assessment-review-manager";

export const dynamic = "force-dynamic";

export default async function InstructorAssessmentReviewsPage() {
  await requireRole(["instructor"]);
  return <AssessmentReviewManager portal="instructor" />;
}
