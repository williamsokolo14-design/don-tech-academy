-- DON TECH ACADEMY — security and audit foundation
-- Apply after 001_core_schema.sql on the dedicated academy database.
-- This migration does not grant browser clients direct database access.

CREATE TABLE IF NOT EXISTS audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (length(trim(action)) BETWEEN 1 AND 120),
  entity_type TEXT NOT NULL CHECK (length(trim(entity_type)) BETWEEN 1 AND 80),
  entity_id TEXT,
  before_data JSONB,
  after_data JSONB,
  reason TEXT,
  request_id TEXT,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS audit_events_created_at_idx
  ON audit_events(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_actor_created_idx
  ON audit_events(actor_profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_entity_idx
  ON audit_events(entity_type, entity_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'profiles', 'programmes', 'courses', 'course_modules',
    'lessons', 'enrolments', 'lesson_progress'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'set_updated_at_' || table_name, table_name);
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      'set_updated_at_' || table_name,
      table_name
    );
  END LOOP;
END;
$$;

COMMENT ON TABLE audit_events IS
  'Append-only security and business audit trail. Writes must be performed by trusted server code.';
COMMENT ON COLUMN profiles.role IS
  'Privileged field: never accept from public registration or ordinary profile update requests.';
COMMENT ON COLUMN profiles.is_active IS
  'Disabled profiles must be rejected by server authorization even if an auth session exists.';
