-- DON TECH ACADEMY — automatically prepared certificate drafts
-- Apply after 004_certificates.sql. Issued certificates remain in the certificates table.
CREATE TABLE IF NOT EXISTS certificate_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrolment_id UUID NOT NULL UNIQUE REFERENCES enrolments(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  student_name_snapshot TEXT NOT NULL,
  course_title_snapshot TEXT NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'issued', 'cancelled')),
  certificate_id UUID UNIQUE REFERENCES certificates(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((status = 'issued' AND certificate_id IS NOT NULL) OR (status <> 'issued' AND certificate_id IS NULL))
);

CREATE INDEX IF NOT EXISTS certificate_drafts_pending_idx
  ON certificate_drafts(status, completed_at DESC)
  WHERE status = 'pending';

CREATE OR REPLACE FUNCTION prepare_certificate_draft_on_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  existing_certificate_id UUID;
BEGIN
  IF NEW.status = 'completed' THEN
    IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'completed' THEN
      SELECT id INTO existing_certificate_id
        FROM certificates WHERE enrolment_id = NEW.id LIMIT 1;

      INSERT INTO certificate_drafts (
        enrolment_id, student_id, course_id,
        student_name_snapshot, course_title_snapshot, completed_at,
        status, certificate_id
      )
      SELECT NEW.id, NEW.student_id, NEW.course_id,
             p.full_name, c.title, COALESCE(NEW.completed_at, NOW()),
             CASE WHEN existing_certificate_id IS NULL THEN 'pending' ELSE 'issued' END,
             existing_certificate_id
        FROM profiles p
        JOIN courses c ON c.id = NEW.course_id
       WHERE p.id = NEW.student_id
      ON CONFLICT (enrolment_id) DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prepare_certificate_draft_after_completion ON enrolments;
CREATE TRIGGER prepare_certificate_draft_after_completion
AFTER INSERT OR UPDATE OF status ON enrolments
FOR EACH ROW EXECUTE FUNCTION prepare_certificate_draft_on_completion();

-- Backfill all completed enrolments, preserving any certificate already issued.
INSERT INTO certificate_drafts (
  enrolment_id, student_id, course_id,
  student_name_snapshot, course_title_snapshot, completed_at,
  status, certificate_id
)
SELECT e.id, e.student_id, e.course_id,
       p.full_name, c.title, COALESCE(e.completed_at, NOW()),
       CASE WHEN cert.id IS NULL THEN 'pending' ELSE 'issued' END,
       cert.id
  FROM enrolments e
  JOIN profiles p ON p.id = e.student_id
  JOIN courses c ON c.id = e.course_id
  LEFT JOIN certificates cert ON cert.enrolment_id = e.id
 WHERE e.status = 'completed'
ON CONFLICT (enrolment_id) DO NOTHING;
