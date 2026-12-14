import { requireRole } from "@/lib/auth/authorization";
import { AssessmentReviewManager } from "@/components/assessments/assessment-review-manager";

export const dynamic = "force-dynamic";

export default async function AdminAssessmentReviewsPage() {
  await requireRole(["super_admin"]);
  return <AssessmentReviewManager portal="admin" />;
}
