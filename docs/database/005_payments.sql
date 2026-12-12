-- DON TECH ACADEMY — course pricing and Paystack payment ledger
-- Apply after migrations 001–004 on the dedicated academy database.

ALTER TABLE courses
  ADD COLUMN price_kobo BIGINT NOT NULL DEFAULT 0 CHECK (price_kobo >= 0),
  ADD COLUMN currency CHAR(3) NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN');

CREATE TYPE payment_status AS ENUM ('initializing', 'pending', 'succeeded', 'failed', 'abandoned');

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  enrolment_id UUID NOT NULL REFERENCES enrolments(id) ON DELETE RESTRICT,
  provider TEXT NOT NULL DEFAULT 'paystack' CHECK (provider = 'paystack'),
  reference TEXT NOT NULL UNIQUE,
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  currency CHAR(3) NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  status payment_status NOT NULL DEFAULT 'initializing',
  authorization_url TEXT,
  access_code TEXT,
  gateway_transaction_id TEXT,
  gateway_response JSONB,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payment_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_event_key TEXT NOT NULL UNIQUE,
  event_name TEXT NOT NULL,
  reference TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX payments_student_created_idx ON payments(student_id, created_at DESC);
CREATE INDEX payments_enrolment_status_idx ON payments(enrolment_id, status);
CREATE INDEX payment_webhook_reference_idx ON payment_webhook_events(reference);

CREATE TRIGGER set_updated_at_payments
  BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Paystack secret keys must remain server-side. Only verified successful transactions
-- may activate an enrolment. Browser redirects are never proof of payment.
