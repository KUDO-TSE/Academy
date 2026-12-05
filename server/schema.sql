CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'trainee' CHECK (role IN ('admin','trainee')),
  region TEXT,
  team TEXT,
  weight NUMERIC NOT NULL DEFAULT 1,
  demand_scenario TEXT,
  struggle_scenarios TEXT[] NOT NULL DEFAULT '{}',
  struggle_text TEXT,
  profile JSONB NOT NULL DEFAULT '{}',
  password_hash TEXT NOT NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  failed_logins INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower ON users (lower(email));

CREATE TABLE IF NOT EXISTS rounds (
  id SERIAL PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('self','live')),
  taken_on DATE,
  sort INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS scores (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  round_id INT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  scenario TEXT NOT NULL,
  pct NUMERIC NOT NULL,
  correct INT,
  total INT,
  PRIMARY KEY (user_id, round_id, scenario)
);

CREATE TABLE IF NOT EXISTS questions (
  round_id INT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  qnum INT NOT NULL,
  scenario TEXT NOT NULL,
  level TEXT,
  question TEXT NOT NULL,
  answer TEXT,
  PRIMARY KEY (round_id, qnum)
);

CREATE TABLE IF NOT EXISTS question_results (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  round_id INT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  qnum INT NOT NULL,
  correct BOOLEAN NOT NULL,
  PRIMARY KEY (user_id, round_id, qnum)
);

CREATE TABLE IF NOT EXISTS plan_items (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month INT NOT NULL DEFAULT 1 CHECK (month BETWEEN 1 AND 3),
  title TEXT NOT NULL,
  description TEXT,
  scenario TEXT,
  kind TEXT NOT NULL DEFAULT 'resource' CHECK (kind IN ('session','resource','one_to_one','practice','checkpoint')),
  delivery TEXT NOT NULL DEFAULT 'both' CHECK (delivery IN ('both','hi','ai')),
  due_date DATE,
  link TEXT,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','in_progress','done')),
  completed_at TIMESTAMPTZ,
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS plan_items_user ON plan_items (user_id);

CREATE TABLE IF NOT EXISTS targets (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scenario TEXT NOT NULL,
  target_pct NUMERIC NOT NULL,
  due_date DATE,
  PRIMARY KEY (user_id, scenario)
);

CREATE TABLE IF NOT EXISTS notes (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_id INT REFERENCES users(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  shared BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notes_user ON notes (user_id);

CREATE TABLE IF NOT EXISTS audit_log (
  id SERIAL PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_id INT REFERENCES users(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_trainee BOOLEAN NOT NULL DEFAULT FALSE;

-- ---- Programme (v2): plans are built automatically from inputs and approved by the Academy owner
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS plan_overrides JSONB NOT NULL DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS tour_seen_at TIMESTAMPTZ;
-- A role changed by hand (Users & access, or a correction below) is never overridden by ADMIN_EMAILS at start-up.
ALTER TABLE users ADD COLUMN IF NOT EXISTS role_locked BOOLEAN NOT NULL DEFAULT FALSE;
-- 2026-11-25 correction: Bayardo is a trainee, not an admin. Runs once (role_locked), keeps his data.
UPDATE users SET role='trainee', is_trainee=FALSE, role_locked=TRUE,
       team = CASE WHEN team IS NULL OR team='Admin' THEN 'Technical Solutions / Support' ELSE team END,
       weight = CASE WHEN team IS NULL OR team='Admin' THEN 0.5 ELSE weight END
 WHERE lower(email)='bayardo@kudo.ai' AND role='admin' AND NOT role_locked;

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS plans (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  version INT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft','approved','superseded')),
  data JSONB NOT NULL,
  signature TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_at TIMESTAMPTZ,
  approved_by INT REFERENCES users(id) ON DELETE SET NULL,
  started_on DATE
);
CREATE INDEX IF NOT EXISTS plans_user ON plans (user_id, version DESC);

CREATE TABLE IF NOT EXISTS plan_progress (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_key TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('done')),
  note TEXT,
  signed_off_by INT REFERENCES users(id) ON DELETE SET NULL,
  signed_off_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_key)
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL,
  item_key TEXT,
  correct INT NOT NULL,
  total INT NOT NULL,
  answers JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS quiz_attempts_user ON quiz_attempts (user_id, created_at);

-- Inputs added by the Academy team: 1:1 sessions, call or video reviews, observations
CREATE TABLE IF NOT EXISTS inputs (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_id INT REFERENCES users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK (kind IN ('one_to_one','recording','observation','other')),
  happened_on DATE NOT NULL DEFAULT CURRENT_DATE,
  title TEXT NOT NULL,
  link TEXT,
  body TEXT,
  signals JSONB NOT NULL DEFAULT '[]',
  item_key TEXT,
  shared_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS inputs_user ON inputs (user_id, happened_on);

-- ---- Assessment v3: mixed formats, certainty, walkthroughs, explain-it, feedback
ALTER TABLE quiz_attempts ALTER COLUMN correct TYPE NUMERIC;
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS knowledge NUMERIC;
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS cbm NUMERIC;
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'check';

CREATE TABLE IF NOT EXISTS module_feedback (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL,
  clear INT NOT NULL CHECK (clear BETWEEN 1 AND 5),
  relevant INT NOT NULL CHECK (relevant BETWEEN 1 AND 5),
  confidence INT NOT NULL CHECK (confidence BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, module_key)
);

CREATE TABLE IF NOT EXISTS survey_responses (
  user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  answers JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS submissions (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL,
  text_answer TEXT,
  audio BYTEA,
  audio_mime TEXT,
  audio_seconds INT,
  self_points JSONB NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','reviewed')),
  rubric JSONB,
  review_comment TEXT,
  reviewer_id INT REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS submissions_user ON submissions (user_id, module_key);

-- ---- Action board: snoozed or handled board tasks
CREATE TABLE IF NOT EXISTS board_tasks (
  task_key TEXT PRIMARY KEY,
  snoozed_until DATE,
  handled_at TIMESTAMPTZ,
  handled_by INT REFERENCES users(id) ON DELETE SET NULL,
  note TEXT
);

-- ---- Automatic review of explain-it recordings
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS transcript TEXT;
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS auto JSONB;
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS needs_human BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS human_requested BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE submissions DROP CONSTRAINT IF EXISTS submissions_status_check;
ALTER TABLE submissions ADD CONSTRAINT submissions_status_check CHECK (status IN ('processing','submitted','auto','reviewed'));

ALTER TABLE submissions ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'explain';

-- ---- First attempt is the score of record (per assessment cycle); retakes are practice
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS counts BOOLEAN;
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS cycle INT NOT NULL DEFAULT 0;
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS counts BOOLEAN;
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS cycle INT NOT NULL DEFAULT 0;
UPDATE quiz_attempts a SET counts = (x.rn = 1) FROM (
  SELECT id, row_number() OVER (PARTITION BY user_id, module_key, kind, CASE WHEN item_key LIKE 'review.%' THEN item_key ELSE '' END, cycle ORDER BY created_at, id) rn FROM quiz_attempts) x
  WHERE a.id = x.id AND a.counts IS NULL;
UPDATE submissions s SET counts = (x.rn = 1) FROM (
  SELECT id, row_number() OVER (PARTITION BY user_id, module_key, kind, cycle ORDER BY created_at, id) rn FROM submissions) x
  WHERE s.id = x.id AND s.counts IS NULL;

-- ---- Sessions (v5): recordings or transcripts of 1:1 and group sessions, and what the Academy learns from them
CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('one_to_one','group')),
  title TEXT NOT NULL,
  happened_on DATE NOT NULL DEFAULT CURRENT_DATE,
  host_name TEXT,
  user_ids INT[] NOT NULL DEFAULT '{}',
  filename TEXT,
  status TEXT NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded','processing','ready','failed')),
  progress INT NOT NULL DEFAULT 0,
  error TEXT,
  duration_s INT,
  transcript TEXT,
  utterances JSONB,
  findings JSONB NOT NULL DEFAULT '[]',
  signals JSONB NOT NULL DEFAULT '[]',
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS field_notes (
  id SERIAL PRIMARY KEY,
  module_key TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('faq','item')),
  question TEXT NOT NULL,
  answer TEXT,
  item JSONB,
  session_id INT REFERENCES sessions(id) ON DELETE SET NULL,
  finding_id INT,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','withdrawn')),
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS field_notes_module ON field_notes (module_key, status);

-- ---- Collectibles (v6): cards trainees earn at milestones. Never taken back.
CREATE TABLE IF NOT EXISTS collectibles (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  seen_at TIMESTAMPTZ,
  PRIMARY KEY (user_id, key)
);

-- ---- Release notes (v7): imported KUDO release notes, what they change in the Academy, and the edits applied.
CREATE TABLE IF NOT EXISTS releases (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  released_on DATE NOT NULL DEFAULT CURRENT_DATE,
  raw TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'review' CHECK (status IN ('review','applied')),
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  applied_at TIMESTAMPTZ
);
ALTER TABLE field_notes ADD COLUMN IF NOT EXISTS release_id INT REFERENCES releases(id) ON DELETE SET NULL;
ALTER TABLE field_notes DROP CONSTRAINT IF EXISTS field_notes_kind_check;
ALTER TABLE field_notes ADD CONSTRAINT field_notes_kind_check CHECK (kind IN ('faq','item','update'));
CREATE TABLE IF NOT EXISTS content_edits (
  id SERIAL PRIMARY KEY,
  ref TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('line','retire')),
  text TEXT,
  original TEXT,
  release_id INT REFERENCES releases(id) ON DELETE SET NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS content_edits_active ON content_edits (active, ref);

-- ---- One-off (v8): the coaching role is "your KUDO Trainer", not a named person. Rewrites stored plan texts.
UPDATE plans SET data = replace(replace(replace(replace(data::text, ' with Jack', ' with your KUDO Trainer'), 'Jack plays the client', 'Your KUDO Trainer plays the client'), 'Jack reviews it', 'Your KUDO Trainer reviews it'), 'chosen by Jack', 'chosen by your KUDO Trainer')::jsonb
  WHERE data::text ~ '( with Jack|Jack plays the client|Jack reviews it|chosen by Jack)';
UPDATE inputs SET title = replace(title, ' with Jack', ' with your KUDO Trainer') WHERE title LIKE '% with Jack%';
UPDATE plan_items SET title = replace(title, ' with Jack', ' with your KUDO Trainer') WHERE title LIKE '% with Jack%';
UPDATE plans SET data = replace(data::text, 'Your KUDO Trainer reviews it and it counts towards your level.', 'It is reviewed automatically and your KUDO Trainer spot-checks it.')::jsonb
  WHERE data::text LIKE '%it counts towards your level%';

-- ---- Sandbox practice (v9): runs on a replica of the KUDO screens. The first run is the result of record.
CREATE TABLE IF NOT EXISTS sandbox_runs (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scenario TEXT NOT NULL,
  score INT NOT NULL,
  result JSONB NOT NULL,
  events JSONB NOT NULL DEFAULT '[]',
  record BOOLEAN NOT NULL DEFAULT false,
  seconds INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sandbox_runs_user ON sandbox_runs (user_id, scenario, created_at);

-- Group sessions scheduled by the KUDO Trainer (shown to trainees and to the virtual coach).
CREATE TABLE IF NOT EXISTS group_sessions (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  topic TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  minutes INT NOT NULL DEFAULT 60,
  link TEXT,
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Messages from a trainee to the KUDO Trainer, sent from the virtual coach panel; they land on the trainer's board.
CREATE TABLE IF NOT EXISTS trainer_messages (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('question','remark','observation')),
  text TEXT NOT NULL,
  page TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','answered','noted')),
  reply TEXT,
  replied_at TIMESTAMPTZ,
  replied_by INT REFERENCES users(id) ON DELETE SET NULL,
  seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- A trainee may brag about a card once, on the Team wall (brag_posts below).
ALTER TABLE collectibles ADD COLUMN IF NOT EXISTS bragged_at TIMESTAMPTZ;

-- KUDOG's module recap: shown once when every step of a module in the plan is done.
CREATE TABLE IF NOT EXISTS module_recaps (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL,
  overall INT,
  shown_at TIMESTAMPTZ,
  PRIMARY KEY (user_id, module_key)
);
-- KUDO News: each release carries its version and an executive summary (drafted automatically, editable by an admin).
ALTER TABLE releases ADD COLUMN IF NOT EXISTS version TEXT;
ALTER TABLE releases ADD COLUMN IF NOT EXISTS summary TEXT;
ALTER TABLE releases ADD COLUMN IF NOT EXISTS summary_by TEXT;
-- A release can be shown in KUDO News before its lesson changes are applied (the release history loads this way).
ALTER TABLE releases ADD COLUMN IF NOT EXISTS in_news BOOLEAN NOT NULL DEFAULT false;
-- My Activities: visits (a connection and how long it lasted). No IP address is kept, only the kind of device.
CREATE TABLE IF NOT EXISTS user_visits (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  device TEXT,
  requests INT NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS user_visits_user ON user_visits (user_id, last_seen_at DESC);

-- The weekly challenge competition: one run per trainee per week (Monday, UTC), timed from the moment the questions
-- are shown. Ranked by correct answers, then time. Test accounts can play but never rank.
CREATE TABLE IF NOT EXISTS challenge_runs (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week DATE NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  correct REAL,
  total INT,
  seconds INT,
  PRIMARY KEY (user_id, week)
);
CREATE INDEX IF NOT EXISTS challenge_runs_week ON challenge_runs (week, finished_at);
-- Who actually played: the KUDO admin stepping into a test account, so the standing shows their own name.
ALTER TABLE challenge_runs ADD COLUMN IF NOT EXISTS played_by INT REFERENCES users(id) ON DELETE SET NULL;
-- The Team wall: a trainee shares an earned card with the other trainees (once per card); KUDOG's line is drawn from
-- its id (collectibles.js BRAG_LINES). Others send a Paw five, one per person. Admins can remove a post.
CREATE TABLE IF NOT EXISTS brag_posts (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_key TEXT NOT NULL,
  line_id INT NOT NULL,
  note TEXT,
  posted_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  removed_at TIMESTAMPTZ,
  removed_by INT REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE (user_id, card_key)
);
CREATE INDEX IF NOT EXISTS brag_posts_new ON brag_posts (created_at DESC);
CREATE TABLE IF NOT EXISTS brag_paws (
  post_id INT NOT NULL REFERENCES brag_posts(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS wall_seen_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS paws_seen_at TIMESTAMPTZ;
-- Tracks (tracks.js): client (the client-facing Program, the default), marketing, finance, infosec, engineering, general.
-- stage 'onboarding' marks a client-facing newcomer in Month 0, until their baseline check. background: their five
-- answers about what they bring (not scored).
ALTER TABLE users ADD COLUMN IF NOT EXISTS track TEXT NOT NULL DEFAULT 'client';
ALTER TABLE users ADD COLUMN IF NOT EXISTS stage TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS background JSONB;
-- The weekly challenge runs two leagues: the client-facing set, and an easier set for everyone else and newcomers.
ALTER TABLE challenge_runs ADD COLUMN IF NOT EXISTS league TEXT NOT NULL DEFAULT 'client';

-- Launch checklist: what is left before the Academy opens (source: server/launch.js, plus items admins add).
CREATE TABLE IF NOT EXISTS launch_items (
  key TEXT PRIMARY KEY,
  grp TEXT NOT NULL,
  who TEXT NOT NULL DEFAULT 'any',
  due DATE,
  title TEXT NOT NULL,
  what TEXT NOT NULL DEFAULT '',
  how TEXT NOT NULL DEFAULT '',
  done_when TEXT NOT NULL DEFAULT '',
  waits TEXT[] NOT NULL DEFAULT '{}',
  sort INT NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'plan',
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','doing','done')),
  taken_by INT REFERENCES users(id) ON DELETE SET NULL,
  note TEXT,
  done_at TIMESTAMPTZ,
  done_by INT REFERENCES users(id) ON DELETE SET NULL,
  retired BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by INT REFERENCES users(id) ON DELETE SET NULL
);

-- Quick recall (practice): when the trainee revealed the question; the timer runs from here.
CREATE TABLE IF NOT EXISTS recall_starts (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, module_key)
);

-- Capstone (2 Dec 2026): the week 11 mock client call is scored on the four review criteria.
ALTER TABLE inputs ADD COLUMN IF NOT EXISTS capstone JSONB;

-- First-time tips (2 Dec 2026): which of KUDOG's onboarding tips each user has seen, and whether they turned them off.
ALTER TABLE users ADD COLUMN IF NOT EXISTS hints JSONB NOT NULL DEFAULT '{}'::jsonb;

-- IBM streaming is not offered (2 Dec 2026): plans saved earlier carry the old RTMP course name.
UPDATE plans SET data = replace(replace(data::text, 'YouTube, Facebook and IBM', 'YouTube and Facebook'), 'YouTube, Facebook or IBM', 'YouTube or Facebook')::jsonb
 WHERE data::text LIKE '%Facebook and IBM%' OR data::text LIKE '%Facebook or IBM%';

-- Access lock (December 2026): an admin prepares an account before the person may use it (other departments join in
-- Q1 2027). A locked person can't sign in; with an opening date the lock lifts by itself that day (Paris time).
ALTER TABLE users ADD COLUMN IF NOT EXISTS access_locked BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS opens_on DATE;

-- ---- Recordings (v9, December 2026): product recordings teach the Academy, sessions get a recap for the people in them.
-- A product recording (new release or feature demo) becomes a review like a release note: the admin applies the changes.
ALTER TABLE sessions DROP CONSTRAINT IF EXISTS sessions_kind_check;
ALTER TABLE sessions ADD CONSTRAINT sessions_kind_check CHECK (kind IN ('one_to_one','group','product'));
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS release_id INT REFERENCES releases(id) ON DELETE SET NULL;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS video_url TEXT;
-- The recap: { summary, takeaways[], answers[{q,a}], next[], by: 'claude'|'academy'|'admin' }, sent in the app.
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS recap JSONB;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS recap_sent_at TIMESTAMPTZ;
ALTER TABLE releases ADD COLUMN IF NOT EXISTS session_id INT;
ALTER TABLE releases ADD COLUMN IF NOT EXISTS extras JSONB NOT NULL DEFAULT '{}';
ALTER TABLE content_edits DROP CONSTRAINT IF EXISTS content_edits_kind_check;
ALTER TABLE content_edits ADD CONSTRAINT content_edits_kind_check CHECK (kind IN ('line','retire','add','learn'));
ALTER TABLE inputs ADD COLUMN IF NOT EXISTS session_id INT REFERENCES sessions(id) ON DELETE SET NULL;
ALTER TABLE inputs ADD COLUMN IF NOT EXISTS recap JSONB;
ALTER TABLE inputs ADD COLUMN IF NOT EXISTS seen_at TIMESTAMPTZ;
-- Audit of the recordings (v9.1): who sent a recap, edits that can't overwrite a colleague's, "no recap needed",
-- and a release that only one KUDO Trainer can apply at a time.
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS recap_sent_by INT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS recap_updated_at TIMESTAMPTZ;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS recap_updated_by INT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS recap_skipped_at TIMESTAMPTZ;
-- Sessions analyzed before recaps existed (5 Dec 2026) don't ask for one.
-- Once only (a flag in app_settings), so a session marked as needing a recap again is never skipped by a restart.
UPDATE sessions SET recap_skipped_at=now() WHERE recap IS NULL AND recap_sent_at IS NULL AND recap_skipped_at IS NULL AND processed_at < '2026-12-05T08:45:00Z'
  AND NOT EXISTS (SELECT 1 FROM app_settings WHERE key='recap_backfill_v91');
INSERT INTO app_settings (key,value) VALUES ('recap_backfill_v91','{"at":"2026-12-05"}') ON CONFLICT (key) DO NOTHING;
ALTER TABLE releases DROP CONSTRAINT IF EXISTS releases_status_check;
ALTER TABLE releases ADD CONSTRAINT releases_status_check CHECK (status IN ('review','applying','applied'));
UPDATE releases SET status='review' WHERE status='applying' AND applied_at IS NULL;

-- ---- Photos (v10): from the BambooHR org chart (matched on work email) or uploaded by an admin. A trainee can hide theirs.
CREATE TABLE IF NOT EXISTS user_photos (
  user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data BYTEA NOT NULL,
  mime TEXT NOT NULL DEFAULT 'image/jpeg',
  source TEXT NOT NULL CHECK (source IN ('bamboo','upload')),
  bamboo_id TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_hidden BOOLEAN NOT NULL DEFAULT false;

-- ---- Backups (v10): a snapshot of every table, compressed, taken every night inside the app (no Railway plan needed).
-- Admins download them to keep a copy outside Railway. Restore: scripts/restore-backup.mjs, run by a person.
CREATE TABLE IF NOT EXISTS backups (
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  kind TEXT NOT NULL CHECK (kind IN ('nightly','manual')),
  bytes INT NOT NULL,
  tables JSONB NOT NULL DEFAULT '{}',
  data BYTEA NOT NULL,
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  downloaded_at TIMESTAMPTZ,
  downloaded_by INT REFERENCES users(id) ON DELETE SET NULL
);

-- ---- KPIs (v11): a weekly snapshot of each figure (so trends stay true when a target changes later), the first time a
-- plan was drafted (drafts are rebuilt and their created_at moves), and when an account was deactivated.
CREATE TABLE IF NOT EXISTS kpi_snapshots (
  week DATE NOT NULL,
  track TEXT NOT NULL DEFAULT 'all',
  key TEXT NOT NULL,
  value REAL NOT NULL,
  n INT,
  target REAL,
  taken_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (week, track, key)
);
ALTER TABLE plans ADD COLUMN IF NOT EXISTS first_drafted_at TIMESTAMPTZ;
UPDATE plans SET first_drafted_at = created_at WHERE first_drafted_at IS NULL;
ALTER TABLE plans ALTER COLUMN first_drafted_at SET DEFAULT now();
ALTER TABLE users ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ;

-- ---- Security fixes (v12, Dec 2026 audit).
-- One-time passwords: admin accounts, promotions to admin and every password reset get their own random password,
-- valid 7 days, instead of the generic one (which every trainee knows). Trainees still start on the generic password.
ALTER TABLE users ADD COLUMN IF NOT EXISTS temp_password_expires_at TIMESTAMPTZ;
-- First attempts of record are decided by the database: one row of record per person, course, kind and cycle (a
-- refresher is its own bucket). Older duplicates from requests sent at the same moment become practice, the earliest
-- one staying the record, before the unique indexes are made.
UPDATE quiz_attempts a SET counts = FALSE FROM (
  SELECT id, row_number() OVER (PARTITION BY user_id, module_key, kind, cycle, (CASE WHEN item_key LIKE 'review.%' THEN item_key ELSE '' END) ORDER BY created_at, id) AS rn
  FROM quiz_attempts WHERE counts AND kind IN ('check','scenario')) x WHERE a.id = x.id AND x.rn > 1;
CREATE UNIQUE INDEX IF NOT EXISTS quiz_attempts_one_record ON quiz_attempts (user_id, module_key, kind, cycle, (CASE WHEN item_key LIKE 'review.%' THEN item_key ELSE '' END))
  WHERE counts AND kind IN ('check','scenario');
UPDATE submissions s SET counts = FALSE FROM (
  SELECT id, row_number() OVER (PARTITION BY user_id, module_key, kind, cycle ORDER BY created_at, id) AS rn FROM submissions WHERE counts) x
  WHERE s.id = x.id AND x.rn > 1;
CREATE UNIQUE INDEX IF NOT EXISTS submissions_one_record ON submissions (user_id, module_key, kind, cycle) WHERE counts;
UPDATE sandbox_runs r SET record = FALSE FROM (
  SELECT id, row_number() OVER (PARTITION BY user_id, scenario ORDER BY created_at, id) AS rn FROM sandbox_runs WHERE record) x
  WHERE r.id = x.id AND x.rn > 1;
CREATE UNIQUE INDEX IF NOT EXISTS sandbox_runs_one_record ON sandbox_runs (user_id, scenario) WHERE record;
-- Decide: the first choice made at each step, kept on the server. The score of record comes from these, because each
-- step shows its best choice once answered.
CREATE TABLE IF NOT EXISTS walk_first (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL,
  cycle INT NOT NULL,
  step INT NOT NULL,
  choice INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, module_key, cycle, step)
);
-- A session file being received claims the session ('receiving'), so two uploads at once can't both be processed.
ALTER TABLE sessions DROP CONSTRAINT IF EXISTS sessions_status_check;
ALTER TABLE sessions ADD CONSTRAINT sessions_status_check CHECK (status IN ('uploaded','receiving','processing','ready','failed'));
