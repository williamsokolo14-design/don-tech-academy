import Link from "next/link";
import { requireRole } from "@/lib/auth/authorization";
import { AnnouncementManager } from "@/components/admin/announcement-manager";

export default async function AdminAnnouncementsPage() {
  await requireRole(["super_admin"]);
  return <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]"><div className="mx-auto max-w-5xl">
    <header className="flex items-center justify-between border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><Link href="/admin" className="text-xs text-white/50">Back to admin</Link></header>
    <p className="mt-12 text-xs font-bold tracking-[0.2em] text-[#d6ad55]">ACADEMY COMMUNICATIONS</p><h1 className="mt-3 text-4xl font-black">Announcements</h1>
    <p className="mt-3 max-w-2xl text-sm leading-7 text-white/50">Publish an announcement to everyone, students, or instructors. Publishing also creates an in-app notification for active recipients.</p>
    <AnnouncementManager />
  </div></main>;
}
