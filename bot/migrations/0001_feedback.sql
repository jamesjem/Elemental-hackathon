-- "Was this result right?" from the LINE bot and the web app. No message text, no user ids.
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,          -- ISO time
  channel TEXT NOT NULL,     -- 'line' | 'web'
  verdict TEXT,              -- 'red' | 'orange' | 'grey' | 'green' shown to the person
  vote INTEGER,              -- 1 = right, 0 = wrong, NULL = comment only
  comment TEXT
);
