import Link from "next/link";
import { requireProfile } from "@/lib/auth/authorization";
import { db } from "@/lib/db";
import { SignOutButton } from "@/components/auth/sign-out-button";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const profile = await requireProfile();
  const audience = profile.role === "student" ? ["all", "students"] : profile.role === "instructor" ? ["all", "instructors"] : ["all", "students", "instructors"];
  let announcements: Array<{id:string;title:string;body:string;audience:string;published_at:string}> = [];
  let unavailable = false;
  try {
    const result = await db.query(
      `SELECT id, title, body, audience, published_at
         FROM announcements
        WHERE status = 'published' AND audience = ANY($1::announcement_audience[])
        ORDER BY published_at DESC
        LIMIT 100`,
      [audience]
    );
    announcements = result.rows;
  } catch { unavailable = true; }

  return <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]"><div className="mx-auto max-w-3xl">
    <header className="flex items-center justify-between border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><SignOutButton /></header>
    <div className="mt-10"><Link href="/dashboard" className="text-xs text-[#d6ad55]">← Dashboard</Link><h1 className="mt-4 text-3xl font-black">Academy announcements</h1><p className="mt-2 text-sm text-white/50">Official updates and notices for your academy community.</p></div>
    {unavailable ? <p className="mt-8 rounded-xl border border-red-400/20 p-5 text-sm text-red-200">Announcements are unavailable. The database migration may not have been applied yet.</p> : <div className="mt-8 space-y-3">{announcements.map(item => <article key={item.id} className="rounded-2xl border border-white/10 bg-[#111] p-6"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">{item.title}</h2><span className="text-[10px] uppercase tracking-wider text-[#d6ad55]">{item.audience}</span></div><p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-white/65">{item.body}</p><p className="mt-4 text-[11px] text-white/35">{new Date(item.published_at).toLocaleString("en-NG")}</p></article>)}{!announcements.length && <p className="rounded-xl border border-white/10 p-5 text-sm text-white/50">No announcements have been published yet.</p>}</div>}
  </div></main>;
}
