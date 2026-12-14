"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Certificate = { id: string; certificate_number: string; verification_code: string; student_name_snapshot: string; course_title_snapshot: string; issued_at: string; revoked_at: string | null };

export function StudentCertificates() {
  const [items, setItems] = useState<Certificate[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/student/certificates").then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || "Unable to load certificates."); setItems(d.certificates); }).catch(e => setError(e.message));
  }, []);
  return <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10"><div className="mx-auto max-w-5xl">
    <header className="flex items-center justify-between gap-3 border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.2em] text-[#d6ad55]">DON TECH ACADEMY</Link><MobileMenu label="Certificate page navigation" items={[{ href: "/student", label: "Dashboard" }, { href: "/student/assessments", label: "Assessments" }, { href: "/student/certificates", label: "My certificates" }]} /></header>
    <p className="mt-8 text-xs sm:mt-12 font-bold tracking-[0.2em] text-[#d6ad55]">MY ACHIEVEMENTS</p><h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">My certificates</h1><p className="mt-3 text-sm text-white/50">Download and share certificates issued for your completed courses.</p>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
    <div className="mt-8 space-y-4">{items.map(c => <article key={c.id} className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-[#d6ad55]">{c.certificate_number}</p><h2 className="mt-2 text-xl font-bold">{c.course_title_snapshot}</h2><p className="mt-2 text-xs text-white/45">Issued {new Date(c.issued_at).toLocaleDateString()}</p></div><span className={`text-xs ${c.revoked_at ? "text-red-300" : "text-emerald-300"}`}>{c.revoked_at ? "Revoked" : "Verified record"}</span></div>{!c.revoked_at && <div className="mt-5 flex flex-wrap gap-4"><a href={`/api/certificates/${c.id}/pdf`} className="rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black">Download PDF</a><Link href={`/verify/${c.verification_code}`} className="rounded-full border border-white/15 px-5 py-3 text-xs">Verification page</Link></div>}</article>)}{!items.length && !error && <p className="rounded-xl border border-white/10 bg-[#111] p-6 text-sm text-white/45">You do not have any certificates yet. Certificates appear here after the academy issues them for completed courses.</p>}</div>
  </div></main>;
}
