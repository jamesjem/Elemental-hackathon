// Downloads AFNC fact-checks (#ข่าวปลอม, #ข่าวบิดเบือน, #ข่าวจริง) to data/afnc.json.
// Public WordPress REST API, robots.txt allows it; one request every 0.5 s to be polite.
// Usage: node scripts/fetch-afnc.mjs   (then node scripts/build-factchecks.mjs)
import { writeFileSync } from 'node:fs'
import { decodeHtml } from '../../web/src/lib/sources.js'
import { afncVerdict } from '../../web/src/lib/verdict.js'

const API = 'https://www.antifakenewscenter.com/wp-json/wp/v2/posts'
const out = []
for (let page = 1; ; page++) {
  const url = `${API}?tags=11,374,35&per_page=100&page=${page}&orderby=id&order=desc&_fields=id,date,link,title,tags`
  const res = await fetch(url, { headers: { 'user-agent': 'check-before-send (student hackathon project)' } })
  if (res.status === 400) break // past the last page
  if (!res.ok) throw new Error(`page ${page}: HTTP ${res.status}`)
  const posts = await res.json()
  if (!posts.length) break
  for (const p of posts) {
    const title = decodeHtml(p.title?.rendered ?? '').trim()
    const verdict = afncVerdict(title, p.tags ?? [])
    if (title && verdict !== 'unknown') out.push({ id: `afnc-${p.id}`, title, verdict, date: p.date, url: p.link })
  }
  process.stdout.write(`\rpage ${page}, ${out.length} fact-checks`)
  await new Promise((r) => setTimeout(r, 500))
}
writeFileSync(new URL('../data/afnc.json', import.meta.url), JSON.stringify(out))
console.log(`\nsaved ${out.length}`)
