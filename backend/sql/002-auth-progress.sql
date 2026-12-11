BEGIN;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(320) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_email_lowercase CHECK (email = lower(email))
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS auth_sessions_user_idx
  ON auth_sessions (user_id);

CREATE UNIQUE INDEX IF NOT EXISTS questions_lesson_id_id_idx
  ON questions (lesson_id, id);

CREATE TABLE IF NOT EXISTS user_progress (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id VARCHAR(80) NOT NULL,
  prompt_id VARCHAR(80) NOT NULL,
  status VARCHAR(16) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, lesson_id, prompt_id),
  CONSTRAINT user_progress_status_check
    CHECK (status IN ('spoke', 'review')),
  CONSTRAINT user_progress_prompt_fk
    FOREIGN KEY (lesson_id, prompt_id)
    REFERENCES questions (lesson_id, id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS user_progress_user_updated_idx
  ON user_progress (user_id, updated_at DESC);

COMMIT;
