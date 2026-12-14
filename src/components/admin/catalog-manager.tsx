"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Programme = { id: string; title: string; slug: string; status: string; course_count: number };
type Course = { id: string; title: string; slug: string; status: string; programme_title: string | null; module_count: number; price_kobo: number };

export function CatalogManager() {
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [p, c] = await Promise.all([fetch("/api/admin/programmes"), fetch("/api/admin/courses")]);
    if (!p.ok || !c.ok) throw new Error("Unable to load the catalogue.");
    const pd = await p.json(); const cd = await c.json();
    setProgrammes(pd.programmes); setCourses(cd.courses);
  }, []);

  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);

  async function create(event: FormEvent<HTMLFormElement>, kind: "programmes" | "courses") {
    event.preventDefault(); setBusy(true); setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    try {
      const response = await fetch(`/api/admin/${kind}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Creation failed.");
      formElement.reset();
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(false); }
  }

  async function changeStatus(kind: "courses" | "programmes", id: string, status: string) {
    setError("");
    try {
      const response = await fetch(`/api/admin/${kind}/${id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Status update failed.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
  }

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col items-start justify-between gap-4 border-b sm:flex-row sm:items-center border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><MobileMenu label="Admin navigation" items={[{href:"/admin",label:"Dashboard"},{href:"/admin/catalog",label:"Course catalogue"},{href:"/admin/enrolments",label:"Enrolments"},{href:"/admin/assessments",label:"Assessments"},{href:"/admin/reviews",label:"Written answer grading"},{href:"/admin/approvals",label:"Result approvals"},{href:"/admin/certificates",label:"Certificates"}]} /></header>
        <p className="mt-8 text-xs sm:mt-12 font-bold tracking-[0.2em] text-[#d6ad55]">ACADEMY ADMINISTRATION</p><h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">Programme & course catalogue</h1>
        {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
        <div className="mt-7 grid gap-4 sm:mt-10 sm:gap-6 lg:grid-cols-2">
          <form onSubmit={e => create(e, "programmes")} className="min-w-0 space-y-4 rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-6"><h2 className="text-xl font-bold">Create programme</h2><input name="title" required minLength={3} maxLength={160} placeholder="Programme title" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><input name="slug" placeholder="URL slug (optional)" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><textarea name="description" rows={3} maxLength={5000} placeholder="Programme description" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><button disabled={busy} className="rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-50">Create programme</button></form>
          <form onSubmit={e => create(e, "courses")} className="min-w-0 space-y-4 rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-6"><h2 className="text-xl font-bold">Create course</h2><input name="title" required minLength={3} maxLength={160} placeholder="Course title" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><input name="slug" placeholder="URL slug (optional)" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><select name="programmeId" defaultValue="" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm"><option value="">No programme</option>{programmes.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select><input name="priceNaira" type="number" min="0" step="0.01" defaultValue="0" placeholder="Course price in NGN (0 = free)" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><input name="summary" maxLength={500} placeholder="Short summary" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><textarea name="description" rows={3} maxLength={10000} placeholder="Course description" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><button disabled={busy} className="rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-50">Create course</button></form>
        </div>
        <section className="mt-9 sm:mt-12"><h2 className="text-xl font-bold sm:text-2xl">Programmes</h2><div className="mt-5 space-y-3">{programmes.map(p => <article key={p.id} className="flex flex-col items-stretch justify-between gap-3 rounded-xl border border-white/10 bg-[#111] p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5"><div><h3 className="font-semibold">{p.title}</h3><p className="mt-1 text-xs text-white/40">{p.course_count} courses · {p.status}</p></div><select aria-label={`Status for ${p.title}`} value={p.status} onChange={e => changeStatus("programmes", p.id, e.target.value)} className="rounded-lg border border-white/10 bg-black px-3 py-2 text-xs"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></article>)}</div></section>
        <section className="mt-9 sm:mt-12"><h2 className="text-xl font-bold sm:text-2xl">Courses</h2><div className="mt-5 space-y-3">{courses.map(c => <article key={c.id} className="flex flex-col items-stretch justify-between gap-3 rounded-xl border border-white/10 bg-[#111] p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5"><div><h3 className="font-semibold">{c.title}</h3><p className="mt-1 text-xs text-white/40">{c.programme_title || "Unassigned"} · {c.module_count} modules · {c.status} · {Number(c.price_kobo) > 0 ? new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(Number(c.price_kobo) / 100) : "Free"}</p><Link href={`/admin/catalog/${c.id}`} className="mt-2 inline-block text-xs text-[#d6ad55]">Manage curriculum →</Link></div><select aria-label={`Status for ${c.title}`} value={c.status} onChange={e => changeStatus("courses", c.id, e.target.value)} className="rounded-lg border border-white/10 bg-black px-3 py-2 text-xs"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></article>)}</div></section>
      </div>
    </main>
  );
}
