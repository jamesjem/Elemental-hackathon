-- Daily quiz (bot 1) and the family bot (bot 2). Stores LINE ids and quiz answers only:
-- never the messages people send to be checked.

-- Chats that get the 08:00 question: a person (1:1), a group or a room.
CREATE TABLE IF NOT EXISTS quiz_subs (
  chat_id TEXT PRIMARY KEY,  -- userId, groupId or roomId
  kind TEXT NOT NULL,        -- 'user' | 'group' | 'room'
  created_at TEXT NOT NULL   -- ISO time (UTC)
);

-- The question chosen for each Thai date (cached, so every chat gets the same one and none repeats).
CREATE TABLE IF NOT EXISTS quiz_days (
  day TEXT PRIMARY KEY,      -- 'YYYY-MM-DD', Thai time
  qid TEXT NOT NULL,         -- 'm01' media, 't12' scam text, 'f:afnc-123' news
  type TEXT NOT NULL,        -- 'media' | 'scam' | 'news'
  fake INTEGER NOT NULL,     -- 1 = fake / scam / AI, 0 = real
  question TEXT NOT NULL,    -- scam text or news headline ('' for media)
  url TEXT,                  -- fact-check link (news)
  why TEXT                   -- fact-check explanation, shortened (news)
);
CREATE INDEX IF NOT EXISTS quiz_days_qid ON quiz_days (qid);

-- One row per person per question; a second tap on the same question is ignored.
CREATE TABLE IF NOT EXISTS quiz_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,         -- the question's Thai date (late answers count there)
  user_id TEXT NOT NULL,     -- LINE userId of who tapped (bot 1)
  qid TEXT NOT NULL,
  type TEXT NOT NULL,        -- 'media' | 'scam' | 'news'
  correct INTEGER NOT NULL,  -- 1 / 0
  created_at TEXT NOT NULL,
  UNIQUE (day, user_id, qid)
);
CREATE INDEX IF NOT EXISTS quiz_answers_user ON quiz_answers (user_id, day);

-- 6-digit codes an elder gives a child to link the family bot (valid 24 h).
CREATE TABLE IF NOT EXISTS family_codes (
  code TEXT PRIMARY KEY,
  elder_id TEXT NOT NULL,    -- LINE userId in bot 1
  expires_at TEXT NOT NULL   -- ISO time (UTC)
);

-- Child (family bot userId) ↔ elder (bot 1 userId). token = secret part of the stats page link.
CREATE TABLE IF NOT EXISTS family_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  elder_id TEXT NOT NULL,
  child_id TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  elder_name TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (elder_id, child_id)
);
CREATE INDEX IF NOT EXISTS family_links_child ON family_links (child_id);
