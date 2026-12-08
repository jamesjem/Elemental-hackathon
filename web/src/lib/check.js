// One full check, shared by the web app and the LINE bot:
// local rules, then fact-check search, link age lookup and the AI reading, all in parallel.
// `analyze(text)` is passed in because the bot and the web app reach the AI differently.
import { linkAgeRules } from './links.js'
import { checkRules } from './rules.js'
import { searchAll } from './sources.js'

const NO_SEARCH = { matches: [], failed: 0 }

/**
 * @param {string} text
 * @param {{analyze?: (text: string) => Promise<null | {risk: string, type: string|null, reasons: string[]}>}} [opts]
 */
export async function checkMessage(text, { analyze, searchIndex } = {}) {
  const rules = checkRules(text)
  const aiJob = analyze ? analyze(text).catch(() => null) : Promise.resolve(null)
  if (rules.strong.length) return { rules, search: NO_SEARCH, ai: await aiJob }
  const [search, age, ai] = await Promise.all([searchAll(text, { index: searchIndex }), linkAgeRules(text), aiJob])
  if (age.length) return { rules: { ...rules, strong: age }, search: NO_SEARCH, ai }
  return { rules, search, ai }
}

/** Ids of every rule that fired, for highlighting and for the bot's button data. */
export const firedIds = (rules) => [...rules.strong, ...(rules.caution ?? []), ...rules.signals].map((r) => r.id)
