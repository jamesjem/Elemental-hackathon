-- AFNC and Cofact fact-checks for "have fact-checkers already answered this?".
-- words = the title cut into Thai words with spaces (FTS5 cannot split Thai itself). Filled by scripts/build-factchecks.mjs.
CREATE VIRTUAL TABLE IF NOT EXISTS factchecks USING fts5(
  words,
  id UNINDEXED, source UNINDEXED, title UNINDEXED, explanation UNINDEXED,
  verdict UNINDEXED, date UNINDEXED, url UNINDEXED
);
