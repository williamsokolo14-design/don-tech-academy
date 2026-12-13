import Link from "next/link";
import { requireRole } from "@/lib/auth/authorization";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const money = (kobo: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(kobo / 100);

export default async function AdminPaymentsPage() {
  await requireRole(["super_admin"]);
  const [summary, payments] = await Promise.all([
    db.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE status = 'succeeded')::int AS successful,
              COUNT(*) FILTER (WHERE status IN ('pending','initializing'))::int AS pending,
              COUNT(*) FILTER (WHERE status = 'failed')::int AS failed,
              COALESCE(SUM(amount_kobo) FILTER (WHERE status = 'succeeded'), 0)::bigint AS revenue_kobo
         FROM payments`
    ),
    db.query(
      `SELECT p.id, p.reference, p.amount_kobo, p.currency, p.status, p.created_at, p.paid_at,
              pr.full_name AS student_name, pr.email AS student_email, c.title AS course_title
         FROM payments p
         JOIN profiles pr ON pr.id = p.student_id
         JOIN courses c ON c.id = p.course_id
        ORDER BY p.created_at DESC
        LIMIT 300`
    )
  ]);
  const totals = summary.rows[0];
  return <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10"><div className="mx-auto max-w-6xl">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><Link href="/admin" className="text-xs text-white/50">Back to admin</Link></header>
    <p className="mt-8 text-xs sm:mt-12 font-bold tracking-[0.2em] text-[#d6ad55]">FINANCE & RECONCILIATION</p><h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">Payments</h1>
    <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-4">
      <article className="rounded-2xl border border-white/10 bg-[#111] p-5"><p className="text-xs text-white/40">Successful revenue</p><p className="mt-3 text-2xl font-black text-[#d6ad55]">{money(Number(totals.revenue_kobo))}</p></article>
      <article className="rounded-2xl border border-white/10 bg-[#111] p-5"><p className="text-xs text-white/40">Successful payments</p><p className="mt-3 text-2xl font-black">{totals.successful}</p></article>
      <article className="rounded-2xl border border-white/10 bg-[#111] p-5"><p className="text-xs text-white/40">Pending / initializing</p><p className="mt-3 text-2xl font-black">{totals.pending}</p></article>
      <article className="rounded-2xl border border-white/10 bg-[#111] p-5"><p className="text-xs text-white/40">Failed payments</p><p className="mt-3 text-2xl font-black">{totals.failed}</p></article>
    </div>
    <section className="mt-10"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Recent transactions</h2><span className="text-xs text-white/35">{totals.total} total</span></div>
      <div className="overflow-x-auto rounded-2xl border border-white/10"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-[#151515] text-white/45"><tr><th className="p-4">Student</th><th className="p-4">Course</th><th className="p-4">Reference</th><th className="p-4">Amount</th><th className="p-4">Status</th><th className="p-4">Date</th></tr></thead><tbody>{payments.rows.map((p: {id:string;student_name:string;student_email:string;course_title:string;reference:string;amount_kobo:number;status:string;created_at:string}) => <tr key={p.id} className="border-t border-white/5"><td className="p-4"><span className="block font-semibold">{p.student_name}</span><span className="mt-1 block text-white/35">{p.student_email}</span></td><td className="p-4">{p.course_title}</td><td className="p-4 font-mono text-white/45">{p.reference}</td><td className="p-4">{money(Number(p.amount_kobo))}</td><td className="p-4"><span className={p.status === "succeeded" ? "text-emerald-300" : p.status === "failed" ? "text-red-300" : "text-[#d6ad55]"}>{p.status}</span></td><td className="p-4 text-white/45">{new Date(p.created_at).toLocaleString("en-NG")}</td></tr>)}</tbody></table>{!payments.rows.length && <p className="p-6 text-sm text-white/40">No payment records exist yet.</p>}</div>
    </section>
    <p className="mt-5 text-xs leading-6 text-white/35">This is the academy&apos;s application ledger, not a substitute for settlement reconciliation in the Paystack dashboard. Refund and chargeback workflows are not yet implemented.</p>
  </div></main>;
}
