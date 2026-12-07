// One full check, shared by the web app and the LINE bot:
// local rules → (if not already red) fact-check search + link age lookup in parallel.
import { linkAgeRules } from './links.js'
import { checkRules } from './rules.js'
import { searchAll } from './sources.js'

const NO_SEARCH = { matches: [], failed: 0 }

/** @returns {Promise<{rules: ReturnType<typeof checkRules>, search: {matches: object[], failed: number}}>} */
export async function checkMessage(text) {
  const rules = checkRules(text)
  if (rules.strong.length) return { rules, search: NO_SEARCH }
  const [search, age] = await Promise.all([searchAll(text), linkAgeRules(text)])
  if (age.length) return { rules: { ...rules, strong: age }, search: NO_SEARCH }
  return { rules, search }
}

/** Ids of every rule that fired, for highlighting and for the bot's button data. */
export const firedIds = (rules) => [...rules.strong, ...(rules.caution ?? []), ...rules.signals].map((r) => r.id)
