import { requireRole } from "@/lib/auth/authorization";
import { AdminCertificateManager } from "@/components/certificates/admin-certificate-manager";

export default async function AdminCertificatesPage() {
  await requireRole(["super_admin"]);
  return <AdminCertificateManager />;
}
