"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [verificationStep, setVerificationStep] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function finishVerifiedSignup() {
    const provision = await fetch("/api/profile/provision", { method: "POST" });
    if (!provision.ok) {
      setNotice("Your email is verified. Please sign in to finish setting up your learner profile.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await authClient.signUp.email({ name, email, password });
      if (result.error) {
        setError(result.error.message || "Unable to create your account.");
        return;
      }
      setVerificationStep(true);
      setNotice("We've sent a one-time verification code to your email. Enter that code below to verify your account.");
    } catch {
      setError("Registration failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await authClient.emailOtp.verifyEmail({ email, otp: otp.trim() });
      if (result.error) {
        setError(result.error.message || "That code could not be verified. Check it and try again.");
        return;
      }
      await finishVerifiedSignup();
    } catch {
      setError("Verification failed. Check the code and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
      if (result.error) {
        setError(result.error.message || "We couldn't resend the code. Please try again.");
        return;
      }
      setNotice("A new verification code has been sent. Check your inbox and spam folder.");
    } catch {
      setError("We couldn't resend the code. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090909] px-5 py-12 text-[#f5f0e6]">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111] p-5 shadow-2xl sm:rounded-3xl sm:p-8">
        <Link href="/" className="text-xs font-bold tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
        <h1 className="mt-6 text-2xl font-black sm:mt-8 sm:text-3xl">{verificationStep ? "Verify your email." : "Create your account."}</h1>
        <p className="mt-2 text-sm text-white/50">
          {verificationStep ? `Enter the one-time code sent to ${email}.` : "Registration creates a learner account."}
        </p>
        {!verificationStep ? (
          <form onSubmit={submit} className="mt-8 space-y-5">
            <label className="block text-sm text-white/70">Full name
              <input required minLength={2} autoComplete="name" value={name} onChange={e => setName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#d6ad55]" />
            </label>
            <label className="block text-sm text-white/70">Email address
              <input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#d6ad55]" />
            </label>
            <label className="block text-sm text-white/70">Password
              <input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#d6ad55]" />
              <span className="mt-1 block text-xs text-white/35">Use at least 8 characters.</span>
            </label>
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            {notice && <p role="status" className="text-sm leading-6 text-emerald-300">{notice}</p>}
            <button disabled={busy} className="w-full rounded-xl bg-[#d6ad55] px-5 py-3 font-bold text-black disabled:opacity-60">{busy ? "Creating account…" : "Create student account"}</button>
          </form>
        ) : (
          <form onSubmit={verify} className="mt-8 space-y-5">
            <label className="block text-sm text-white/70">Email verification code
              <input required inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={e => setOtp(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black px-4 py-3 text-center text-xl tracking-[0.35em] text-white outline-none focus:border-[#d6ad55]" placeholder="Enter OTP" />
            </label>
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            {notice && <p role="status" className="text-sm leading-6 text-emerald-300">{notice}</p>}
            <button disabled={busy} className="w-full rounded-xl bg-[#d6ad55] px-5 py-3 font-bold text-black disabled:opacity-60">{busy ? "Verifying…" : "Verify email"}</button>
            <button type="button" disabled={busy} onClick={resendCode} className="w-full text-sm text-[#d6ad55] hover:underline disabled:opacity-50">Resend verification code</button>
          </form>
        )}
        <p className="mt-6 text-center text-sm text-white/50">Already registered? <Link className="text-[#d6ad55] hover:underline" href="/login">Sign in</Link></p>
      </section>
    </main>
  );
}
