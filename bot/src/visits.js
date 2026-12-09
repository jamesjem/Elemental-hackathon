// Web app opens ("how many people, and when"). Stored in D1 (binding DB, migrations/0003).
// The visitor id is random, made by the browser; we never store IPs, names or LINE ids.

const PAGES = ['check', 'learn', 'media', 'quiz', 'shared', 'family']
const VISITOR = /^[a-z0-9]{16,40}$/

/** Cleans one visit. Returns null if it is not a valid one. */
export function cleanVisit({ visitor, page, app } = {}) {
  if (typeof visitor !== 'string' || !VISITOR.test(visitor)) return null
  return { visitor, page: PAGES.includes(page) ? page : 'check', app: app === 'line' ? 'line' : 'web' }
}

/** true if saved. Without a DB binding (tests, local dev) it saves nothing. */
export async function saveVisit(db, entry) {
  const row = cleanVisit(entry)
  if (!row || !db) return false
  try {
    await db
      .prepare('INSERT INTO visits (at, visitor, page, app) VALUES (?, ?, ?, ?)')
      .bind(new Date().toISOString(), row.visitor, row.page, row.app)
      .run()
    return true
  } catch (e) {
    console.error('visit save failed', String(e))
    return false
  }
}
