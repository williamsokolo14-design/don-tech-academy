import { requireRole } from "@/lib/auth/authorization";
import { EnrolmentReview } from "@/components/admin/enrolment-review";

export default async function AdminEnrolmentsPage() {
  await requireRole(["super_admin"]);
  return <EnrolmentReview />;
}
