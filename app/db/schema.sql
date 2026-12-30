-- Pariksha AI schema for PostgreSQL 13 or newer. Safe to run more than once.

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  password_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON users (lower(email));
-- Google accounts have no password. Each account gets a Pariksha ID to show on screen.
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS pariksha_id TEXT NOT NULL UNIQUE
  DEFAULT 'PAR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);

CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Statistical Officer',
  department TEXT NOT NULL DEFAULT 'Census Operations',
  cadre TEXT NOT NULL DEFAULT 'SSS',
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0)
);
-- Set when the officer finishes the competency test. Courses open after that.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS diagnostic_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS officer_skills (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, skill_name)
);

CREATE TABLE IF NOT EXISTS quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  skill TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'Mixed',
  source_name TEXT,
  engine TEXT NOT NULL DEFAULT 'offline',
  questions JSONB NOT NULL
    CHECK (jsonb_typeof(questions) = 'array' AND jsonb_array_length(questions) BETWEEN 1 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS quizzes_user_idx ON quizzes (user_id, created_at DESC);

-- quiz_ref is TEXT because the competency test is not stored in quizzes. It writes one row per skill.
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_ref TEXT NOT NULL,
  quiz_title TEXT NOT NULL,
  skill TEXT NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL CHECK (total > 0 AND correct BETWEEN 0 AND total),
  answers JSONB NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS breakdown JSONB;
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS seconds INTEGER;
CREATE INDEX IF NOT EXISTS attempts_user_idx ON quiz_attempts (user_id, completed_at DESC);

CREATE TABLE IF NOT EXISTS enrolled_courses (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, course_id)
);

-- Course ids are iGOT ids such as do_1136364937253437441916.
ALTER TABLE enrolled_courses ALTER COLUMN course_id TYPE TEXT;

-- One row per call made with the shared AI key. Used for the daily limit.
CREATE TABLE IF NOT EXISTS generation_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  questions INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS generation_log_user_idx ON generation_log (user_id, created_at);

-- Officers take tests. Trainers make them, share them with a code and see the results.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS account_type TEXT NOT NULL DEFAULT 'officer'
  CHECK (account_type IN ('officer', 'trainer'));
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS share_code TEXT UNIQUE;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS due_on DATE;

-- One row per officer who added a trainer's test.
CREATE TABLE IF NOT EXISTS shared_tests (
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (quiz_id, user_id)
);
CREATE INDEX IF NOT EXISTS shared_tests_user_idx ON shared_tests (user_id);

-- 'questions' for generated tests, 'chat' for assistant messages. Each has its own daily limit.
ALTER TABLE generation_log ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'questions';

-- The last reminder a trainer sent. The officer sees it on their dashboard until they take the test.
ALTER TABLE shared_tests ADD COLUMN IF NOT EXISTS reminder TEXT;
ALTER TABLE shared_tests ADD COLUMN IF NOT EXISTS reminded_at TIMESTAMPTZ;
