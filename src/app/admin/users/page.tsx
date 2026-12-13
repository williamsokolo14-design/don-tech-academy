import Link from "next/link";
import { requireRole } from "@/lib/auth/authorization";
import { UserManager } from "@/components/admin/user-manager";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  await requireRole(["super_admin"]);
  return (
    <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-6">
          <Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
          <Link href="/admin" className="text-xs text-white/50">Back to admin</Link>
        </header>
        <p className="mt-8 text-xs sm:mt-12 font-bold tracking-[0.2em] text-[#d6ad55]">ACCOUNT ADMINISTRATION</p>
        <h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">Users & access</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-white/50">Manage student and instructor access. Super-admin privileges are intentionally not assignable from this screen.</p>
        <UserManager />
      </div>
    </main>
  );
}
