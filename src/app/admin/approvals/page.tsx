import { requireRole } from "@/lib/auth/authorization";
import { AssessmentApprovalManager } from "@/components/assessments/assessment-approval-manager";

export const dynamic = "force-dynamic";

export default async function AdminAssessmentApprovalsPage() {
  await requireRole(["super_admin"]);
  return <AssessmentApprovalManager />;
}
