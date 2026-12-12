-- DON TECH ACADEMY — certificates
-- Apply after migrations 001, 002 and 003 on the academy database.

CREATE TABLE certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrolment_id UUID NOT NULL UNIQUE REFERENCES enrolments(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  certificate_number TEXT NOT NULL UNIQUE,
  verification_code TEXT NOT NULL UNIQUE,
  student_name_snapshot TEXT NOT NULL,
  course_title_snapshot TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  issued_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  revocation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((revoked_at IS NULL AND revoked_by IS NULL AND revocation_reason IS NULL)
      OR revoked_at IS NOT NULL)
);

CREATE INDEX certificates_student_issued_idx ON certificates(student_id, issued_at DESC);
CREATE INDEX certificates_course_idx ON certificates(course_id);
CREATE INDEX certificates_verification_idx ON certificates(verification_code) WHERE revoked_at IS NULL;

-- Issuance is deliberately a privileged server-side action. The API must verify
-- that the enrolment is completed before creating a certificate. Never accept
-- student/course names, certificate numbers, or verification codes from clients.
-- Public verification exposes only certificate validity and the snapshot names.
