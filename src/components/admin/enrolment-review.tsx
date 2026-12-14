"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Enrolment = { id: string; student_name: string; student_email: string; course_title: string; created_at: string };

export function EnrolmentReview() {
  const [items, setItems] = useState<Enrolment[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/enrolments");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load requests.");
    setItems(data.enrolments);
  }, []);
  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);
  async function review(id: string, status: "active" | "cancelled") {
    setBusy(id); setError("");
    try {
      const response = await fetch(`/api/admin/enrolments/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Review failed.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(""); }
  }
  return <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10"><div className="mx-auto max-w-5xl"><header className="flex flex-col items-start justify-between gap-4 border-b sm:flex-row sm:items-center border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><MobileMenu label="Admin navigation" items={[{href:"/admin",label:"Dashboard"},{href:"/admin/catalog",label:"Course catalogue"},{href:"/admin/enrolments",label:"Enrolments"},{href:"/admin/assessments",label:"Assessments"},{href:"/admin/reviews",label:"Written answer grading"},{href:"/admin/approvals",label:"Result approvals"},{href:"/admin/certificates",label:"Certificates"}]} /></header><p className="mt-8 text-xs sm:mt-12 font-bold tracking-[0.2em] text-[#d6ad55]">ENROLMENT MANAGEMENT</p><h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">Pending requests</h1>{error && <p role="alert" className="mt-6 text-sm text-red-300">{error}</p>}<div className="mt-6 space-y-3 sm:mt-8 sm:space-y-4">{items.map(item => <article key={item.id} className="flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-white/10 bg-[#111] p-4 sm:flex-row sm:items-center sm:p-6"><div><h2 className="font-bold">{item.student_name}</h2><p className="mt-1 text-xs text-white/45">{item.student_email}</p><p className="mt-2 text-sm text-[#d6ad55]">{item.course_title}</p><p className="mt-1 text-[10px] text-white/35">Requested {new Date(item.created_at).toLocaleString()}</p></div><div className="flex flex-wrap gap-2"><button disabled={busy === item.id} onClick={() => review(item.id, "active")} className="rounded-full bg-[#d6ad55] px-4 py-2 text-xs font-bold text-black disabled:opacity-50">Approve access</button><button disabled={busy === item.id} onClick={() => review(item.id, "cancelled")} className="rounded-full border border-white/15 px-4 py-2 text-xs disabled:opacity-50">Decline</button></div></article>)}{items.length === 0 && <p className="rounded-xl border border-white/10 bg-[#111] p-6 text-sm text-white/45">There are no pending enrolment requests.</p>}</div></div></main>;
}
