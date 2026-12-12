"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Data = { valid: boolean; status?: string; error?: string; certificate?: { certificateNumber: string; studentName: string; courseTitle: string; issuedAt: string; revokedAt?: string } };

export default function VerifyCertificatePage({ params }: { params: Promise<{ code: string }> }) {
  const [code, setCode] = useState("");
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => { params.then(p => setCode(p.code)); }, [params]);
  useEffect(() => { if (!code) return; fetch(`/api/certificates/verify/${encodeURIComponent(code)}`).then(async r => { const d = await r.json(); setData(d); }).catch(() => setData({ valid: false, error: "Verification service is unavailable." })); }, [code]);
  return <main className="min-h-screen bg-[#090909] px-5 py-16 text-[#f5f0e6]"><div className="mx-auto max-w-2xl"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><section className="mt-16 rounded-3xl border border-white/10 bg-[#111] p-8 sm:p-12"><p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">CERTIFICATE VERIFICATION</p><h1 className="mt-4 text-3xl font-black">Official record check</h1>{!data ? <p className="mt-8 text-sm text-white/45">Checking certificate record...</p> : data.certificate ? <><p className={`mt-8 inline-flex rounded-full px-4 py-2 text-xs font-bold ${data.valid ? "bg-emerald-400/10 text-emerald-300" : "bg-red-400/10 text-red-300"}`}>{data.valid ? "VALID CERTIFICATE" : "REVOKED CERTIFICATE"}</p><dl className="mt-8 space-y-5 text-sm"><div><dt className="text-xs text-white/40">Certificate holder</dt><dd className="mt-1 font-semibold">{data.certificate.studentName}</dd></div><div><dt className="text-xs text-white/40">Course completed</dt><dd className="mt-1 font-semibold">{data.certificate.courseTitle}</dd></div><div><dt className="text-xs text-white/40">Certificate number</dt><dd className="mt-1 font-semibold">{data.certificate.certificateNumber}</dd></div><div><dt className="text-xs text-white/40">Date issued</dt><dd className="mt-1 font-semibold">{new Date(data.certificate.issuedAt).toLocaleDateString()}</dd></div>{data.certificate.revokedAt && <div><dt className="text-xs text-white/40">Date revoked</dt><dd className="mt-1 font-semibold">{new Date(data.certificate.revokedAt).toLocaleDateString()}</dd></div>}</dl></> : <p className="mt-8 rounded-xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-300">{data.error || "No certificate record was found."}</p>}</section><p className="mt-6 text-center text-xs text-white/30">DON TECH ACADEMY · Learn. Build. Innovate.</p></div></main>;
}
