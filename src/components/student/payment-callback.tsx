"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

export function PaymentCallback({ reference }: { reference: string }) {
  const [status, setStatus] = useState("checking");
  const [message, setMessage] = useState("Checking the payment provider. Course access is granted only after the signed webhook is processed.");
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    if (!reference) { setStatus("invalid"); setMessage("No payment reference was supplied."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/student/payments/verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }), cache: "no-store"
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to verify payment.");
      if (data.status === "success") {
        setStatus("success");
        setMessage("Paystack reports a successful transaction. Your course access will appear once the signed payment webhook has completed processing.");
      } else {
        setStatus("pending");
        setMessage(`The payment provider currently reports: ${data.status}. If you completed payment, wait briefly and check again.`);
      }
    } catch (e) {
      setStatus("error"); setMessage(e instanceof Error ? e.message : "Payment verification failed.");
    } finally { setBusy(false); }
  }, [reference]);

  useEffect(() => { void Promise.resolve().then(check); }, [check]);

  return <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]"><div className="mx-auto max-w-3xl">
    <header className="flex items-center justify-between border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><MobileMenu label="Student navigation" items={[{href:"/student",label:"Dashboard"},{href:"/student/assessments",label:"Assessments"},{href:"/student/certificates",label:"My certificates"}]} /></header>
    <section className="mt-16 rounded-3xl border border-white/10 bg-[#111] p-8 sm:p-12"><p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">PAYMENT STATUS</p><h1 className="mt-4 text-3xl font-black">{status === "success" ? "Payment received" : status === "pending" ? "Payment processing" : status === "error" ? "Unable to confirm payment" : "Checking payment"}</h1><p className="mt-5 text-sm leading-7 text-white/55">{message}</p><p className="mt-4 break-all text-xs text-white/35">Reference: {reference || "Not provided"}</p><div className="mt-8 flex flex-wrap gap-3"><button onClick={check} disabled={busy} className="rounded-full bg-[#d6ad55] px-6 py-3 text-xs font-bold text-black disabled:opacity-50">{busy ? "Checking..." : "Check payment again"}</button><Link href="/student" className="rounded-full border border-white/15 px-6 py-3 text-xs">Go to student portal</Link></div></section>
  </div></main>;
}
