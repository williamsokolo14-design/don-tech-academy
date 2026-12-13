import { requireRole } from "@/lib/auth/authorization";
import { StudentCertificates } from "@/components/certificates/student-certificates";

export const dynamic = "force-dynamic";

export default async function StudentCertificatesPage() {
  await requireRole(["student"]);
  return <StudentCertificates />;
}
