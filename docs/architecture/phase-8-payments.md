# Phase 8 — Course pricing and Paystack payment foundation

## Implemented in the repository
- Course prices stored as integer kobo and NGN currency.
- Course creation form accepts a Naira amount and the server converts it to kobo.
- Course catalogue and learner discovery display course prices.
- Paid courses launch Paystack hosted checkout from the learner dashboard.
- Checkout initialization uses the authenticated learner email and a server-generated unique reference.
- Payment records persist amount, currency, course, enrolment, reference and provider status.
- Signed Paystack `charge.success` webhook validation using HMAC SHA-512 and constant-time signature comparison.
- Successful webhook events are independently verified against Paystack's transaction verification API.
- Amount, currency and reference are compared with the academy payment ledger before payment success is recorded.
- Only verified payments activate paid course enrolments.
- Manual admin approval cannot activate a paid course without a verified successful payment.
- Learner callback page checks provider status but does not independently grant course access.
- Payment success is recorded in the academy audit event table.

## Important security boundaries
- The Paystack secret key is server-side only. Do not place it in client code or commit a real key.
- Browser redirects and client-submitted success claims never activate enrolments.
- The signed webhook plus Paystack server-side transaction verification is the authoritative payment path.
- The webhook is designed to tolerate duplicate successful notifications.
- The current payment endpoint supports NGN and integer kobo only.
- Test credentials should be used until the full payment flow has been tested and reviewed.

## Migration and environment
- Apply `docs/database/005_payments.sql` after migrations 001–004.
- Configure `PAYSTACK_SECRET_KEY` and `NEXT_PUBLIC_APP_URL` as server environment variables.
- Configure the Paystack dashboard webhook URL to `/api/payments/paystack/webhook`.
- No live Paystack credentials have been configured and no real transaction has been performed.

## Remaining work / verification boundary
- No live database migration, dependency install, lint, typecheck, production build or end-to-end test has been run.
- No Paystack test transaction or webhook delivery has been verified in a live test environment.
- The admin UI supports setting the price when creating a course; editing an existing course price is not yet available.
- Payment history and refund workflows are not implemented.
- Failed/abandoned provider events are not yet reconciled into the ledger automatically.
- Rate limiting, webhook delivery monitoring, reconciliation jobs, idempotency tests and operational alerts remain outstanding.
- Confirm the Paystack webhook signing configuration and callback behavior in the Paystack test dashboard before production use.
- Do not mark the payment integration production-ready until verified test transactions prove that mismatched amounts, duplicate webhooks, forged signatures and unpaid enrolments are rejected.
