"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type PendingApproval = {
  attempt_id: string; attempt_number: number; submitted_at: string | null; graded_at: string | null;
  score: string; max_score: string; percentage: string; passed: boolean;
  assessment_title: string; course_title: string; student_name: string; student_email: string;
};

export function AssessmentApprovalManager() {
  const [items, setItems] = useState<PendingApproval[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/attempts/approval");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load results awaiting approval.");
    setItems(data.pendingApprovals || []);
  }, []);
  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);

  async function approve(id: string) {
    if (!window.confirm("Approve and release this final assessment result to the student?")) return;
    setBusy(id); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/admin/attempts/${id}/approve`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not approve this result.");
      setNotice("Result approved and released to the student.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(""); }
  }

  return <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]"><div className="mx-auto max-w-6xl">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
      <Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
      <MobileMenu label="Account navigation" items={[{href:"/admin",label:"Dashboard"},{href:"/admin/assessments",label:"Assessments"},{href:"/admin/reviews",label:"Written answer grading"},{href:"/admin/approvals",label:"Result approvals"},{href:"/admin/certificates",label:"Certificates"}]} />
    </header>
    <p className="mt-12 text-xs font-bold tracking-[0.2em] text-[#d6ad55]">ACADEMY ADMINISTRATION</p>
    <h1 className="mt-3 text-4xl font-black">Final result approvals</h1>
    <p className="mt-3 max-w-2xl text-sm leading-6 text-white/50">Objective questions are marked automatically. Written answers must be graded first. Only after your approval will the final score and answer review become visible in the student&apos;s account.</p>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
    {notice && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-300">{notice}</p>}
    <section className="mt-8 space-y-3">
      {items.map(item => <article key={item.attempt_id} className="rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0"><h2 className="font-bold">{item.student_name}</h2><p className="mt-1 break-all text-xs text-white/40">{item.student_email}</p><p className="mt-3 text-sm text-white/75">{item.assessment_title} · {item.course_title}</p><p className="mt-1 text-xs text-white/40">Attempt {item.attempt_number}</p></div>
          <span className={item.passed ? "rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300" : "rounded-full bg-red-400/10 px-3 py-1 text-xs text-red-300"}>{item.passed ? "Pass" : "Not passed"}</span>
        </div>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-4">
          <div><p className="text-2xl font-black text-[#d6ad55]">{Number(item.percentage).toFixed(1)}%</p><p className="text-xs text-white/40">{item.score} / {item.max_score} points · fully graded</p></div>
          <button disabled={busy === item.attempt_id} onClick={() => approve(item.attempt_id)} className="min-h-11 rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-50">{busy === item.attempt_id ? "Approving..." : "Approve & release result"}</button>
        </div>
      </article>)}
      {!items.length && <p className="rounded-2xl border border-white/10 bg-[#111] p-6 text-sm text-white/45">No fully graded results are waiting for approval.</p>}
    </section>
  </div></main>;
}
