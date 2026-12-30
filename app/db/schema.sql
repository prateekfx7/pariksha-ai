-- Pariksha AI schema for PostgreSQL 13 or newer. Safe to run more than once.

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON users (lower(email));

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

-- quiz_ref is TEXT because the built-in sample quizzes are not stored in quizzes.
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
CREATE INDEX IF NOT EXISTS attempts_user_idx ON quiz_attempts (user_id, completed_at DESC);

CREATE TABLE IF NOT EXISTS enrolled_courses (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, course_id)
);

-- One row per call made with the shared Gemini key. Used for the daily limit.
CREATE TABLE IF NOT EXISTS generation_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  questions INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS generation_log_user_idx ON generation_log (user_id, created_at);
