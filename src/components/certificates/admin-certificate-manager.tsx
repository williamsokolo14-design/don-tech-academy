"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Eligible = { enrolment_id: string; student_name: string; student_email: string; course_title: string; completed_at: string | null };
type Certificate = { id: string; certificate_number: string; verification_code: string; student_name_snapshot: string; course_title_snapshot: string; issued_at: string; revoked_at: string | null; student_email: string };

export function AdminCertificateManager() {
  const [eligible, setEligible] = useState<Eligible[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/certificates");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load certificates.");
    setEligible(data.eligibleEnrolments || []); setCertificates(data.certificates || []);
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
      const response = await fetch("/api/admin/certificates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enrolmentId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Certificate issuance failed.");
      setNotice(`Certificate ${data.certificate.certificate_number} issued successfully.`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(""); }
  }

  return <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10"><div className="mx-auto max-w-6xl">
    <header className="flex items-center justify-between gap-3 border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.2em] text-[#d6ad55]">DON TECH ACADEMY</Link><MobileMenu label="Certificate administration navigation" items={[{ href: "/admin", label: "Dashboard" }, { href: "/admin/certificates", label: "Certificates" }, { href: "/admin/reviews", label: "Written reviews" }]} /></header>
    <p className="mt-8 text-xs font-bold tracking-[0.2em] text-[#d6ad55] sm:mt-12">ACADEMY ADMINISTRATION</p><h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">Certificates</h1><p className="mt-3 text-sm text-white/50">Issue certificates only after a course enrolment has been marked completed.</p>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}{notice && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-300">{notice}</p>}
    <section className="mt-10"><h2 className="text-xl font-bold">Eligible completed courses</h2><div className="mt-4 space-y-3">{eligible.map(e => <article key={e.enrolment_id} className="flex min-w-0 flex-col items-stretch justify-between gap-4 rounded-xl border border-white/10 bg-[#111] p-4 sm:flex-row sm:items-center sm:p-5"><div><h3 className="font-semibold">{e.student_name}</h3><p className="mt-1 text-xs text-white/45">{e.student_email} · {e.course_title}</p></div><button disabled={busy === e.enrolment_id} onClick={() => issue(e.enrolment_id)} className="rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-50">{busy === e.enrolment_id ? "Issuing..." : "Issue certificate"}</button></article>)}{!eligible.length && <p className="rounded-xl border border-white/10 bg-[#111] p-5 text-sm text-white/45">No completed enrolments are awaiting certificates.</p>}</div></section>
    <section className="mt-12"><h2 className="text-xl font-bold">Issued certificates</h2><div className="mt-4 space-y-3">{certificates.map(c => <article key={c.id} className="min-w-0 rounded-xl border border-white/10 bg-[#111] p-4 sm:p-5"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-semibold">{c.student_name_snapshot}</h3><p className="mt-1 text-xs text-white/45">{c.course_title_snapshot} · {c.student_email}</p><p className="mt-2 text-[11px] text-[#d6ad55]">{c.certificate_number}</p></div><span className={`text-xs ${c.revoked_at ? "text-red-300" : "text-emerald-300"}`}>{c.revoked_at ? "Revoked" : "Valid"}</span></div><div className="mt-3 flex flex-wrap gap-4 text-xs"><a href={`/api/certificates/${c.id}/pdf`} className="text-[#d6ad55]">Download PDF</a><Link href={`/verify/${c.verification_code}`} className="text-white/50">Public verification</Link>{!c.revoked_at && <button disabled={busy === c.id} onClick={() => revoke(c.id)} className="text-red-300 disabled:opacity-40">{busy === c.id ? "Revoking..." : "Revoke certificate"}</button>}</div></article>)}{!certificates.length && <p className="rounded-xl border border-white/10 bg-[#111] p-5 text-sm text-white/45">No certificates have been issued.</p>}</div></section>
  </div></main>;
}
