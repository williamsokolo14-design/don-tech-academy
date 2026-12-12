import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") || "";
  const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
  const suppliedBuffer = Buffer.from(signature, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  if (suppliedBuffer.length !== expectedBuffer.length || !timingSafeEqual(suppliedBuffer, expectedBuffer)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let event: Record<string, unknown>;
  try { event = JSON.parse(rawBody) as Record<string, unknown>; } catch {
    return NextResponse.json({ error: "Invalid event payload." }, { status: 400 });
  }
  if (event.event !== "charge.success") return NextResponse.json({ received: true });
  const payload = event.data as Record<string, unknown> | undefined;
  const reference = typeof payload?.reference === "string" ? payload.reference : "";
  if (!reference) return NextResponse.json({ error: "Missing payment reference." }, { status: 400 });

  const secretKey = secret;
  let verified: Record<string, unknown>;
  try {
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secretKey}` }, cache: "no-store"
    });
    const result = await response.json();
    if (!response.ok || !result.status || !result.data) return NextResponse.json({ error: "Could not verify transaction with Paystack." }, { status: 502 });
    verified = result.data as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Paystack verification is temporarily unavailable." }, { status: 502 });
  }

  if (verified.status !== "success" || verified.reference !== reference) {
    return NextResponse.json({ error: "Transaction is not successful." }, { status: 409 });
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const paymentResult = await client.query(
      "SELECT pay.*, prof.email AS student_email FROM payments pay JOIN profiles prof ON prof.id = pay.student_id WHERE pay.reference = $1 FOR UPDATE OF pay",
      [reference]
    );
    const payment = paymentResult.rows[0];
    if (!payment) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Payment reference not found." }, { status: 404 }); }
    if (payment.status === "succeeded") { await client.query("COMMIT"); return NextResponse.json({ received: true, alreadyProcessed: true }); }

    const amount = Number(verified.amount);
    const currency = String(verified.currency || "");
    const meta = verified.metadata as Record<string, unknown> | undefined;
    const customer = verified.customer as Record<string, unknown> | undefined;
    if (amount !== Number(payment.amount_kobo) || currency !== payment.currency ||
        String(verified.reference) !== payment.reference ||
        String(meta?.payment_id ?? "") !== payment.id ||
        String(meta?.course_id ?? "") !== payment.course_id ||
        String(meta?.enrolment_id ?? "") !== payment.enrolment_id ||
        String(customer?.email ?? "").toLowerCase() !== String(payment.student_email).toLowerCase()) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Verified transaction does not match the academy payment record." }, { status: 409 });
    }

    await client.query(
      `UPDATE payments
          SET status = 'succeeded', gateway_transaction_id = $1,
              gateway_response = $2::jsonb, paid_at = NOW(), updated_at = NOW()
        WHERE id = $3`,
      [String(verified.id), JSON.stringify({ status: verified.status, channel: verified.channel, paid_at: verified.paid_at }), payment.id]
    );
    await client.query(
      `UPDATE enrolments SET status = 'active', enrolled_at = COALESCE(enrolled_at, NOW()), updated_at = NOW()
        WHERE id = $1 AND status = 'pending'`,
      [payment.enrolment_id]
    );
    await client.query(
      `INSERT INTO payment_webhook_events (provider_event_key, event_name, reference, payload)
       VALUES ($1,$2,$3,$4::jsonb) ON CONFLICT (provider_event_key) DO NOTHING`,
      [`charge.success:${reference}`, "charge.success", reference, JSON.stringify({ reference, transaction_id: verified.id })]
    );
    await client.query(
      `INSERT INTO audit_events (actor_profile_id, action, entity_type, entity_id, after_data)
       VALUES (NULL, 'payment.verified', 'payment', $1, $2::jsonb)`,
      [payment.id, JSON.stringify({ reference, amount_kobo: amount, currency })]
    );
    await client.query("COMMIT");
    return NextResponse.json({ received: true });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not process payment event." }, { status: 500 });
  } finally {
    client.release();
  }
}
