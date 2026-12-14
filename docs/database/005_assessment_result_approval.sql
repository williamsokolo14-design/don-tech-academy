-- DON TECH ACADEMY — final assessment result approval
-- Apply after 003_assessments.sql. Additive and safe for existing attempts.
ALTER TABLE assessment_attempts
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES profiles(id) ON DELETE SET NULL;

-- Preserve results that were already finalized before the approval workflow existed.
UPDATE assessment_attempts
   SET approved_at = COALESCE(graded_at, updated_at, NOW()),
       approved_by = COALESCE(approved_by, reviewer_id)
 WHERE status = 'graded' AND approved_at IS NULL;

CREATE INDEX IF NOT EXISTS assessment_attempts_pending_approval_idx
  ON assessment_attempts(status, approved_at)
  WHERE status = 'graded' AND approved_at IS NULL;
