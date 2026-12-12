-- DON TECH ACADEMY — assessment and examination foundation
-- Apply after 001_core_schema.sql and 002_security_audit.sql on a dedicated database.
-- This migration creates storage only; server-side authorization is still mandatory.

CREATE TYPE assessment_kind AS ENUM ('quiz', 'exam', 'assignment');
CREATE TYPE assessment_question_kind AS ENUM ('single_choice', 'multiple_choice', 'true_false', 'short_answer', 'essay');
CREATE TYPE assessment_attempt_status AS ENUM ('in_progress', 'submitted', 'graded', 'expired');

CREATE TABLE assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  module_id UUID REFERENCES course_modules(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 180),
  instructions TEXT NOT NULL DEFAULT '',
  kind assessment_kind NOT NULL DEFAULT 'quiz',
  status publication_status NOT NULL DEFAULT 'draft',
  duration_minutes INTEGER CHECK (duration_minutes IS NULL OR duration_minutes BETWEEN 1 AND 600),
  attempts_allowed INTEGER NOT NULL DEFAULT 1 CHECK (attempts_allowed BETWEEN 1 AND 20),
  pass_mark NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (pass_mark BETWEEN 0 AND 100),
  available_from TIMESTAMPTZ,
  available_until TIMESTAMPTZ,
  shuffle_questions BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (available_until IS NULL OR available_from IS NULL OR available_until > available_from)
);

CREATE TABLE assessment_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  question_type assessment_question_kind NOT NULL,
  prompt TEXT NOT NULL CHECK (char_length(prompt) BETWEEN 1 AND 10000),
  points NUMERIC(8,2) NOT NULL DEFAULT 1 CHECK (points > 0 AND points <= 10000),
  explanation TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL CHECK (position >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (assessment_id, position)
);

CREATE TABLE assessment_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES assessment_questions(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL CHECK (char_length(option_text) BETWEEN 1 AND 2000),
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  position INTEGER NOT NULL CHECK (position >= 0),
  UNIQUE (question_id, position)
);

CREATE TABLE assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  attempt_number INTEGER NOT NULL CHECK (attempt_number > 0),
  status assessment_attempt_status NOT NULL DEFAULT 'in_progress',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  graded_at TIMESTAMPTZ,
  score NUMERIC(10,2),
  max_score NUMERIC(10,2),
  percentage NUMERIC(5,2),
  passed BOOLEAN,
  reviewer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (assessment_id, student_id, attempt_number),
  CHECK (score IS NULL OR score >= 0),
  CHECK (max_score IS NULL OR max_score >= 0),
  CHECK (percentage IS NULL OR percentage BETWEEN 0 AND 100),
  CHECK (submitted_at IS NULL OR submitted_at >= started_at)
);

CREATE TABLE assessment_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES assessment_questions(id) ON DELETE RESTRICT,
  response JSONB NOT NULL DEFAULT 'null'::jsonb,
  awarded_points NUMERIC(8,2),
  is_correct BOOLEAN,
  feedback TEXT NOT NULL DEFAULT '',
  graded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  graded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (attempt_id, question_id),
  CHECK (awarded_points IS NULL OR awarded_points >= 0)
);

CREATE INDEX assessments_course_status_idx ON assessments(course_id, status);
CREATE INDEX assessment_questions_assessment_position_idx ON assessment_questions(assessment_id, position);
CREATE INDEX assessment_options_question_position_idx ON assessment_options(question_id, position);
CREATE INDEX assessment_attempts_student_idx ON assessment_attempts(student_id, assessment_id, created_at DESC);
CREATE INDEX assessment_attempts_status_expiry_idx ON assessment_attempts(status, expires_at);
CREATE INDEX assessment_answers_attempt_idx ON assessment_answers(attempt_id);

-- Correct answers are stored separately from question prompts. Student-facing queries
-- MUST explicitly omit assessment_options.is_correct and question explanations until
-- grading/review policy permits disclosure.
-- Application code must enforce course enrolment, instructor assignment, attempt limits,
-- publication windows, timer expiry, and immutable submitted attempts.
