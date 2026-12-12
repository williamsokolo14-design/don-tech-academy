import { requireRole } from "@/lib/auth/authorization";
import { AssessmentReviewManager } from "@/components/assessments/assessment-review-manager";

export default async function AdminAssessmentReviewsPage() {
  await requireRole(["super_admin"]);
  return <AssessmentReviewManager />;
}
