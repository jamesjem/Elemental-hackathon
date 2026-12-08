// Copies the link lists from the web app (web/src/lib/links.js) into the Android app,
// so both warn about the same sites. Runs before every Android build (see app/build.gradle.kts).
import { mkdirSync, writeFileSync } from 'node:fs'
import { BRANDS, CAUTION, LINK_PATTERN, ODD_TLD, SHORTENERS } from '../web/src/lib/links.js'

const out = new URL('./app/src/main/assets/links.json', import.meta.url)
mkdirSync(new URL('.', out), { recursive: true })
writeFileSync(out, JSON.stringify({
  brands: BRANDS, // token → [name, real domains]
  shorteners: [...SHORTENERS],
  oddTld: ODD_TLD.source,
  link: LINK_PATTERN.source,
  caution: Object.fromEntries(Object.entries(CAUTION).map(([k, v]) => [k, v.reason])),
}, null, 1))
console.log(`wrote ${out.pathname}`)
