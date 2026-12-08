// data/afnc.json + data/cofact.json → data/factchecks.sql (replaces the whole table).
// Load: npx wrangler d1 execute check-before-send-feedback --remote --file data/factchecks.sql
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { words } from '../src/factcheck.js'

const read = (name) => {
  const url = new URL(`../data/${name}`, import.meta.url)
  return existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : []
}
const rows = [
  // WordPress ?p=<id> redirects to the post; the full Thai slug URL is ~10x longer
  ...read('afnc.json').map((r) => ({ ...r, source: 'afnc', explanation: '', url: `https://www.antifakenewscenter.com/?p=${r.id.slice(5)}` })),
  // Cofact posts that were only a picture come through as "$image__…": nothing to match on
  ...read('cofact.json').filter((r) => !r.title.startsWith('$image')).map((r) => ({ ...r, source: 'cofact' })),
]
const q = (s) => `'${String(s ?? '').replaceAll("'", "''")}'`
const sql = ['DELETE FROM factchecks;']
for (let i = 0; i < rows.length; i += 10) {
  const values = rows.slice(i, i + 10).map((r) =>
    `(${[words(`${r.title} ${r.explanation}`), r.id, r.source, r.title, r.explanation, r.verdict, r.date, r.url].map(q).join(',')})`)
  sql.push(`INSERT INTO factchecks (words, id, source, title, explanation, verdict, date, url) VALUES ${values.join(',')};`)
}
writeFileSync(new URL('../data/factchecks.sql', import.meta.url), sql.join('\n'))
console.log(`${rows.length} fact-checks → data/factchecks.sql`)
