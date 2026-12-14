"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Draft = { draft_id: string; enrolment_id: string; student_name: string; course_title: string; completed_at: string };
type Certificate = { id: string; certificate_number: string; verification_code: string; student_name_snapshot: string; course_title_snapshot: string; issued_at: string; revoked_at: string | null; student_email: string };

export function AdminCertificateManager() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/certificates");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load certificates.");
    setDrafts(data.pendingDrafts || []); setCertificates(data.certificates || []);
  }, []);
  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);

  async function revoke(certificateId: string) {
    const reason = window.prompt("Why is this certificate being revoked? (Minimum 8 characters)");
    if (!reason) return;
    setBusy(certificateId); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/admin/certificates/${certificateId}/revoke`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Certificate revocation failed.");
      setNotice("Certificate revoked. Its public verification status is now invalid.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(""); }
  }

  async function issue(enrolmentId: string) {
    setBusy(enrolmentId); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/certificates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ draftId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Certificate issuance failed.");
      setNotice(`Certificate ${data.certificate.certificate_number} issued successfully.`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(""); }
  }

  return <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]"><div className="mx-auto max-w-6xl">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><div className="flex items-center gap-4"><MobileMenu label="Account navigation" items={[{href:"/admin",label:"Dashboard"},{href:"/admin/certificates",label:"Certificates"},{href:"/admin/reviews",label:"Written answer grading"},{href:"/admin/approvals",label:"Result approvals"}]} /></div></header>
    <p className="mt-12 text-xs font-bold tracking-[0.2em] text-[#d6ad55]">ACADEMY ADMINISTRATION</p><h1 className="mt-3 text-4xl font-black">Certificates</h1><p className="mt-3 text-sm text-white/50">Course completion automatically creates a certificate draft. Review the preview, then approve it to issue the official certificate.</p>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}{notice && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-300">{notice}</p>}
    <section className="mt-10"><h2 className="text-xl font-bold">Certificate drafts awaiting approval</h2><div className="mt-4 space-y-3">{drafts.map(e => <article key={e.draft_id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#111] p-5"><div><h3 className="font-semibold">{e.student_name}</h3><p className="mt-1 text-xs text-white/45">{e.course_title} · Completed {new Date(e.completed_at).toLocaleDateString()}</p></div><a href={`/api/admin/certificates/drafts/${e.draft_id}/pdf`} target="_blank" rel="noreferrer" className="rounded-full border border-white/15 px-4 py-3 text-xs text-white/75">Preview draft</a><button disabled={busy === e.draft_id} onClick={() => issue(e.draft_id)} className="rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-50">{busy === e.draft_id ? "Issuing..." : "Approve & issue certificate"}</button></article>)}{!drafts.length && <p className="rounded-xl border border-white/10 bg-[#111] p-5 text-sm text-white/45">No certificate drafts are waiting for approval.</p>}</div></section>
    <section className="mt-12"><h2 className="text-xl font-bold">Issued certificates</h2><div className="mt-4 space-y-3">{certificates.map(c => <article key={c.id} className="rounded-xl border border-white/10 bg-[#111] p-5"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-semibold">{c.student_name_snapshot}</h3><p className="mt-1 text-xs text-white/45">{c.course_title_snapshot} · {c.student_email}</p><p className="mt-2 text-[11px] text-[#d6ad55]">{c.certificate_number}</p></div><span className={`text-xs ${c.revoked_at ? "text-red-300" : "text-emerald-300"}`}>{c.revoked_at ? "Revoked" : "Valid"}</span></div><div className="mt-3 flex flex-wrap gap-4 text-xs"><a href={`/api/certificates/${c.id}/pdf`} className="text-[#d6ad55]">Download PDF</a><Link href={`/verify/${c.verification_code}`} className="text-white/50">Public verification</Link>{!c.revoked_at && <button disabled={busy === c.id} onClick={() => revoke(c.id)} className="text-red-300 disabled:opacity-40">{busy === c.id ? "Revoking..." : "Revoke certificate"}</button>}</div></article>)}{!certificates.length && <p className="rounded-xl border border-white/10 bg-[#111] p-5 text-sm text-white/45">No certificates have been issued.</p>}</div></section>
  </div></main>;
}
