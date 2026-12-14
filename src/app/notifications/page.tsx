import Link from "next/link";
import { requireProfile } from "@/lib/auth/authorization";
import { db } from "@/lib/db";
import { MobileMenu } from "@/components/navigation/mobile-menu";
import { MarkReadButton } from "@/components/notifications/mark-read-button";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const profile = await requireProfile();
  const dashboardPath = profile.role === "super_admin" ? "/admin" : profile.role === "instructor" ? "/instructor" : "/student";
  const menuItems = profile.role === "super_admin"
    ? [{ href: "/admin", label: "Dashboard" }, { href: "/admin/catalog", label: "Course catalogue" }, { href: "/admin/enrolments", label: "Enrolments" }, { href: "/admin/reviews", label: "Written answer grading" }, { href: "/admin/approvals", label: "Result approvals" }, { href: "/admin/certificates", label: "Certificates" }]
    : profile.role === "instructor"
      ? [{ href: "/instructor", label: "Dashboard" }, { href: "/instructor/courses", label: "Assigned courses" }, { href: "/instructor/assessments", label: "Assessments" }, { href: "/instructor/reviews", label: "Written answer grading" }, { href: "/notifications", label: "Notifications" }]
      : [{ href: "/student", label: "Dashboard" }, { href: "/student/assessments", label: "Assessments" }, { href: "/student/certificates", label: "My certificates" }, { href: "/notifications", label: "Notifications" }, { href: "/programmes", label: "Public catalogue" }];
  let notifications: Array<{id:string;title:string;body:string;category:string;href:string|null;read_at:string|null;created_at:string}> = [];
  let unavailable = false;
  try {
    const result = await db.query(
      `SELECT id, title, body, category, href, read_at, created_at
         FROM notifications WHERE recipient_id = $1
        ORDER BY created_at DESC LIMIT 50`,
      [profile.id]
    );
    notifications = result.rows;
  } catch {
    unavailable = true;
  }

  return (
    <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
          <MobileMenu label="Account navigation" items={menuItems} />
        </header>
        <div className="mt-10">
          <Link href={dashboardPath} className="text-xs text-[#d6ad55]">← Dashboard</Link>
          <h1 className="mt-4 text-3xl font-black">Notifications</h1>
          <p className="mt-2 text-sm text-white/50">Updates and announcements from your academy.</p>
        </div>
        {unavailable ? <p className="mt-8 rounded-xl border border-red-400/20 p-5 text-sm text-red-200">Notifications are unavailable. The database migration may not have been applied yet.</p> :
          notifications.length === 0 ? <p className="mt-8 rounded-xl border border-white/10 p-5 text-sm text-white/50">You have no notifications yet.</p> :
          <div className="mt-8 space-y-3">{notifications.map((item) => (
            <article key={item.id} className={`rounded-xl border p-5 ${item.read_at ? "border-white/10 bg-[#101010]" : "border-[#d6ad55]/40 bg-[#17130b]"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{item.title}</h2>
                <span className="text-[10px] uppercase tracking-wider text-[#d6ad55]">{item.read_at ? "Read" : "New"}</span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/65">{item.body}</p>
              {item.category === "announcement" && <Link href="/announcements" className="mt-4 inline-block text-xs font-semibold text-[#d6ad55]">Read announcement →</Link>}
              <p className="mt-3 text-[11px] text-white/35">{new Date(item.created_at).toLocaleString("en-NG")}</p>
              {!item.read_at && <MarkReadButton notificationId={item.id} />}
            </article>
          ))}</div>}
      </div>
    </main>
  );
}
