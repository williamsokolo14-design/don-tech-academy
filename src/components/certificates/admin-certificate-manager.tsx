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
    setDrafts(data.pendingDrafts || []);
    setCertificates(data.certificates || []);
  }, []);

  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);

  async function issue(draftId: string) {
    if (!window.confirm("Approve this certificate draft and issue the official certificate?")) return;
    setBusy(draftId);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Certificate issuance failed.");
      setNotice(`Certificate ${data.certificate.certificate_number} approved and issued successfully.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setBusy("");
    }
  }

  async function revoke(certificateId: string) {
    const reason = window.prompt("Why is this certificate being revoked? (Minimum 8 characters)");
    if (!reason) return;
    setBusy(certificateId);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/certificates/${certificateId}/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Certificate revocation failed.");
      setNotice("Certificate revoked. Its public verification status is now invalid.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setBusy("");
    }
  }

  return (
    <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
          <MobileMenu label="Account navigation" items={[
            { href: "/admin", label: "Dashboard" },
            { href: "/admin/certificates", label: "Certificates" },
            { href: "/admin/reviews", label: "Written answer grading" },
            { href: "/admin/approvals", label: "Result approvals" }
          ]} />
        </header>

        <p className="mt-12 text-xs font-bold tracking-[0.2em] text-[#d6ad55]">ACADEMY ADMINISTRATION</p>
        <h1 className="mt-3 text-4xl font-black">Certificates</h1>
        <p className="mt-3 text-sm leading-6 text-white/50">Course completion automatically creates a certificate draft. Review the preview, then approve it to issue the official certificate.</p>

        {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
        {notice && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-300">{notice}</p>}

        <section className="mt-10">
          <h2 className="text-xl font-bold">Certificate drafts awaiting approval</h2>
          <div className="mt-4 space-y-3">
            {drafts.map(draft => (
              <article key={draft.draft_id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#111] p-5">
                <div className="min-w-0">
                  <h3 className="font-semibold">{draft.student_name}</h3>
                  <p className="mt-1 text-xs text-white/45">{draft.course_title} · Completed {new Date(draft.completed_at).toLocaleDateString()}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a href={`/api/admin/certificates/drafts/${draft.draft_id}/pdf`} target="_blank" rel="noreferrer" className="rounded-full border border-white/15 px-4 py-3 text-xs text-white/75">Preview draft</a>
                  <button disabled={busy === draft.draft_id} onClick={() => issue(draft.draft_id)} className="min-h-11 rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-50">
                    {busy === draft.draft_id ? "Issuing..." : "Approve & issue certificate"}
                  </button>
                </div>
              </article>
            ))}
            {!drafts.length && <p className="rounded-xl border border-white/10 bg-[#111] p-5 text-sm text-white/45">No certificate drafts are waiting for approval.</p>}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-bold">Issued certificates</h2>
          <div className="mt-4 space-y-3">
            {certificates.map(cert => (
              <article key={cert.id} className="rounded-xl border border-white/10 bg-[#111] p-5">
                <div className="flex flex-wrap justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{cert.student_name_snapshot}</h3>
                    <p className="mt-1 break-all text-xs text-white/45">{cert.course_title_snapshot} · {cert.student_email}</p>
                    <p className="mt-2 text-[11px] text-[#d6ad55]">{cert.certificate_number}</p>
                  </div>
                  <span className={`text-xs ${cert.revoked_at ? "text-red-300" : "text-emerald-300"}`}>{cert.revoked_at ? "Revoked" : "Valid"}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-xs">
                  <a href={`/api/certificates/${cert.id}/pdf`} className="text-[#d6ad55]">Download PDF</a>
                  <Link href={`/verify/${cert.verification_code}`} className="text-white/50">Public verification</Link>
                  {!cert.revoked_at && <button disabled={busy === cert.id} onClick={() => revoke(cert.id)} className="text-red-300 disabled:opacity-40">{busy === cert.id ? "Revoking..." : "Revoke certificate"}</button>}
                </div>
              </article>
            ))}
            {!certificates.length && <p className="rounded-xl border border-white/10 bg-[#111] p-5 text-sm text-white/45">No certificates have been issued.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
