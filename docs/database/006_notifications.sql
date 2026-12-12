-- DON TECH ACADEMY — notifications and announcements
-- Apply after 001_core_schema.sql and 002_security_audit.sql.
CREATE TYPE announcement_audience AS ENUM ('all', 'students', 'instructors');
CREATE TYPE announcement_status AS ENUM ('draft', 'published', 'archived');

CREATE TABLE announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 180),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 12000),
  audience announcement_audience NOT NULL DEFAULT 'all',
  status announcement_status NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((status = 'published' AND published_at IS NOT NULL) OR status <> 'published')
);
CREATE INDEX announcements_published_idx ON announcements(status, published_at DESC);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 180),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  category TEXT NOT NULL DEFAULT 'general' CHECK (char_length(category) BETWEEN 1 AND 40),
  href TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX notifications_recipient_created_idx ON notifications(recipient_id, created_at DESC);
CREATE INDEX notifications_unread_idx ON notifications(recipient_id) WHERE read_at IS NULL;

-- Notifications are private to their recipient. All writes must be performed by trusted
-- server routes; do not expose the database directly to browser clients.
