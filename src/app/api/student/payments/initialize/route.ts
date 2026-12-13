import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Payment service is not configured yet." }, { status: 503 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const courseId = (body as Record<string, unknown>)?.courseId;
  if (typeof courseId !== "string" || !/^[0-9a-f-]{36}$/i.test(courseId)) {
    return NextResponse.json({ error: "A valid course ID is required." }, { status: 400 });
  }

  const courseResult = await db.query(
    "SELECT id, title, price_kobo, currency FROM courses WHERE id = $1 AND status = 'published'",
    [courseId]
  );
  const course = courseResult.rows[0];
  if (!course) return NextResponse.json({ error: "Published course not found." }, { status: 404 });
  if (Number(course.price_kobo) <= 0) return NextResponse.json({ error: "This course does not require payment." }, { status: 409 });

  const enrolmentResult = await db.query(
    `INSERT INTO enrolments (student_id, course_id, status)
     VALUES ($1, $2, 'pending')
     ON CONFLICT (student_id, course_id) DO UPDATE
       SET status = CASE WHEN enrolments.status = 'cancelled' THEN 'pending'::enrolment_status ELSE enrolments.status END
     RETURNING id, status`,
    [access.profile!.id, courseId]
  );
  const enrolment = enrolmentResult.rows[0];
  if (enrolment.status === "active" || enrolment.status === "completed") {
    return NextResponse.json({ error: "You already have access to this course." }, { status: 409 });
  }

  const reference = `DTA_${Date.now()}_${randomBytes(8).toString("hex")}`;
  const payment = await db.query(
    `INSERT INTO payments (student_id, course_id, enrolment_id, reference, amount_kobo, currency)
     VALUES ($1,$2,$3,$4,$5,$6)
     RETURNING id, reference, amount_kobo, currency`,
    [access.profile!.id, courseId, enrolment.id, reference, course.price_kobo, course.currency]
  );

  const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin}/payments/callback`;
  try {
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: access.profile!.email,
        amount: String(course.price_kobo),
        currency: course.currency,
        reference,
        callback_url: callbackUrl,
        metadata: { payment_id: payment.rows[0].id, course_id: courseId, enrolment_id: enrolment.id }
      }),
      cache: "no-store"
    });
    const data = await response.json();
    if (!response.ok || !data.status || !data.data?.authorization_url) {
      await db.query("UPDATE payments SET status = 'failed', gateway_response = $1::jsonb WHERE id = $2",
        [JSON.stringify({ message: data.message || "Paystack initialization failed" }), payment.rows[0].id]);
      return NextResponse.json({ error: "Could not initialize payment. Please try again." }, { status: 502 });
    }
    await db.query(
      "UPDATE payments SET status = 'pending', authorization_url = $1, access_code = $2, gateway_response = $3::jsonb WHERE id = $4",
      [data.data.authorization_url, data.data.access_code, JSON.stringify({ message: data.message }), payment.rows[0].id]
    );
    return NextResponse.json({ authorizationUrl: data.data.authorization_url, reference });
  } catch {
    await db.query("UPDATE payments SET status = 'failed' WHERE id = $1", [payment.rows[0].id]).catch(() => undefined);
    return NextResponse.json({ error: "Payment provider is temporarily unavailable." }, { status: 502 });
  }
}
