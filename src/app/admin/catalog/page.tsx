import { requireRole } from "@/lib/auth/authorization";
import { CatalogManager } from "@/components/admin/catalog-manager";

export default async function AdminCatalogPage() {
  await requireRole(["super_admin"]);
  return <CatalogManager />;
}
