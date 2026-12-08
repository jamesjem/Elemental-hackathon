// Downloads Cofact messages that volunteers already answered (rumour / not rumour) to data/cofact.json.
// Cofact's own GraphQL endpoint (unofficial, may change); 100 per request, one request every 0.5 s.
import { writeFileSync } from 'node:fs'
import { cofactVerdict } from '../../web/src/lib/verdict.js'

const QUERY = `query($after: String) {
  ListArticles(first: 100, after: $after, filter: { replyCount: { GT: 0 } }, orderBy: [{ createdAt: DESC }]) {
    pageInfo { lastCursor }
    edges { cursor node { id text createdAt articleReplies { reply { type text } } } }
  }
}`
const out = []
let after = null
for (let page = 1; ; page++) {
  const res = await fetch('https://cofact.org/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': 'check-before-send (student hackathon project)' },
    body: JSON.stringify({ query: QUERY, variables: { after } }),
  })
  if (!res.ok) throw new Error(`page ${page}: HTTP ${res.status}`)
  const list = (await res.json())?.data?.ListArticles
  const edges = list?.edges ?? []
  if (!edges.length) break
  for (const { node } of edges) {
    const text = (node.text ?? '').replace(/\s+/g, ' ').trim()
    const words = text.replace(/https?:\/\/\S+/g, '').trim()
    if (words.length < 20) continue // only a link or a few words: nothing to match on
    const replies = (node.articleReplies ?? []).map((a) => a.reply).filter(Boolean)
    const verdict = cofactVerdict(replies.map((r) => r.type))
    if (verdict === 'unknown') continue
    const why = replies.find((r) => r.type === 'RUMOR' || r.type === 'NOT_RUMOR')?.text ?? ''
    out.push({ id: `cofact-${node.id}`, title: text.slice(0, 300), explanation: why.replace(/\s+/g, ' ').slice(0, 300), verdict, date: node.createdAt, url: `https://cofact.org/article/${node.id}` })
  }
  process.stdout.write(`\rpage ${page}, ${out.length} kept`)
  // pageInfo.lastCursor is the last item of the whole list, not of this page
  const end = list.pageInfo?.lastCursor
  after = edges.at(-1).cursor
  if (!after || after === end) break
  await new Promise((r) => setTimeout(r, 500))
}
writeFileSync(new URL('../data/cofact.json', import.meta.url), JSON.stringify(out))
console.log(`\nsaved ${out.length}`)
