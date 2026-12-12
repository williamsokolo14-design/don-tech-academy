import { requireRole } from "@/lib/auth/authorization";
import { StudentCertificates } from "@/components/certificates/student-certificates";

export default async function StudentCertificatesPage() {
  await requireRole(["student"]);
  return <StudentCertificates />;
}
