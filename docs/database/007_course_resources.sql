-- DON TECH ACADEMY — downloadable course resources
-- Apply after migrations 001–006 on the dedicated academy database.

CREATE TYPE course_resource_status AS ENUM ('pending_upload', 'ready', 'archived');

CREATE TABLE course_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 180),
  description TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL CHECK (length(trim(file_name)) BETWEEN 1 AND 255),
  content_type TEXT NOT NULL CHECK (length(trim(content_type)) BETWEEN 1 AND 160),
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes BETWEEN 1 AND 52428800),
  object_key TEXT NOT NULL UNIQUE,
  is_preview BOOLEAN NOT NULL DEFAULT FALSE,
  status course_resource_status NOT NULL DEFAULT 'pending_upload',
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX course_resources_course_created_idx
  ON course_resources(course_id, created_at DESC);
CREATE INDEX course_resources_lesson_idx
  ON course_resources(lesson_id);
CREATE INDEX course_resources_status_idx
  ON course_resources(status);

CREATE TRIGGER set_updated_at_course_resources
  BEFORE UPDATE ON course_resources
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMENT ON TABLE course_resources IS
  'Metadata for course files stored in private S3-compatible object storage. Download access is issued by trusted server code.';
COMMENT ON COLUMN course_resources.object_key IS
  'Private storage object key only; never expose bucket credentials or public object URLs.';
