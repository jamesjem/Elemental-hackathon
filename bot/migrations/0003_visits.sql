-- Web app opens, for "how many people use it and when". The visitor id is a random number the
-- browser made up and keeps in a cookie: not a name, LINE id, phone or IP. No message text.
CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,          -- ISO time (UTC)
  visitor TEXT NOT NULL,     -- random id from the browser cookie
  page TEXT NOT NULL,        -- 'check' | 'learn' | 'media' | 'quiz' | 'shared'
  app TEXT NOT NULL          -- 'line' (opened inside LINE) | 'web'
);
CREATE INDEX IF NOT EXISTS visits_at ON visits (at);
