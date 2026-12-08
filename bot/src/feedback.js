// "Was this result right?" votes and comments, from the LINE bot and the web app.
// Stored in D1 (binding DB, table in migrations/). Never stores the checked message or who sent it.

const VERDICTS = ['red', 'orange', 'grey', 'green']
export const MAX_COMMENT = 500

/** Cleans one feedback entry. Returns null if there is nothing worth saving. */
export function cleanFeedback({ channel, verdict, vote, comment }) {
  const v = VERDICTS.includes(verdict) ? verdict : null
  const y = vote === 1 || vote === 0 ? vote : null
  const c = typeof comment === 'string' ? comment.trim().slice(0, MAX_COMMENT) : ''
  if (y === null && !c) return null
  return { channel: channel === 'web' ? 'web' : 'line', verdict: v, vote: y, comment: c || null }
}

/** true if saved. Without a DB binding (tests, local dev) it saves nothing. */
export async function saveFeedback(db, entry) {
  const row = cleanFeedback(entry)
  if (!row || !db) return false
  try {
    await db
      .prepare('INSERT INTO feedback (at, channel, verdict, vote, comment) VALUES (?, ?, ?, ?, ?)')
      .bind(new Date().toISOString(), row.channel, row.verdict, row.vote, row.comment)
      .run()
    return true
  } catch (e) {
    console.error('feedback save failed', String(e))
    return false
  }
}
