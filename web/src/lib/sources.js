// Searches Thai fact-check sources straight from the browser (both allow CORS, no API key).
// Cofact: unofficial GraphQL endpoint used by cofact.org itself — may change without notice.
// AFNC: standard WordPress REST search of antifakenewscenter.com.
import { afncVerdict, cofactVerdict } from './verdict.js'

const TIMEOUT_MS = 9000

async function fetchJson(url, options = {}) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

const COFACT_QUERY = `query($like: String!) {
  ListArticles(first: 5, filter: { moreLikeThis: { like: $like } }) {
    edges { node { id text createdAt articleReplies { reply { type text } } } }
  }
}`

export async function searchCofact(text) {
  const data = await fetchJson('https://cofact.org/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: COFACT_QUERY, variables: { like: text.slice(0, 1000) } }),
  })
  return (data?.data?.ListArticles?.edges ?? []).map(({ node }) => {
    const replies = (node.articleReplies ?? []).map((ar) => ar.reply).filter(Boolean)
    const explained = replies.find((r) => r.type === 'RUMOR' || r.type === 'NOT_RUMOR')
    return {
      id: `cofact-${node.id}`,
      sourceName: 'Cofact ประเทศไทย',
      title: node.text,
      explanation: explained?.text ?? '',
      verdict: cofactVerdict(replies.map((r) => r.type)),
      date: node.createdAt,
      url: `https://cofact.org/article/${node.id}`,
    }
  })
}

const STOPWORDS = new Set(['ที่', 'และ', 'ของ', 'ใน', 'ได้', 'ให้', 'เป็น', 'มี', 'การ', 'ความ', 'แล้ว', 'จะ', 'ไม่', 'กับ', 'จาก', 'นี้', 'ว่า', 'คุณ', 'ท่าน', 'ครับ', 'ค่ะ', 'คะ', 'นะ', 'ด้วย', 'เพื่อ', 'โดย', 'หรือ', 'แต่', 'ก็', 'ยัง', 'เลย', 'อยู่', 'ไป', 'มา', 'มาก', 'ทุก', 'วัน', 'ภาพ', 'รูป', 'คน', 'ผู้', 'เรา', 'เขา', 'นั้น', 'อีก', 'กัน', 'ทำ', 'the', 'and', 'with', 'this', 'that', 'image', 'shows'])

// WordPress search ANDs every word, and Thai has no spaces, so pick a few strong keywords.
export function keywords(text, max = 3) {
  const seg = new Intl.Segmenter('th', { granularity: 'word' })
  const words = [...seg.segment(text.replace(/https?:\/\/\S+/g, ' '))]
    .filter((s) => s.isWordLike)
    .map((s) => s.segment.trim())
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w.toLowerCase()) && !/^\d+$/.test(w))
  const unique = [...new Set(words)]
  return unique.sort((a, b) => b.length - a.length).slice(0, max)
}

// WordPress titles come as HTML (e.g. "&#8211;"). Plain string decoding so this also runs
// outside the browser (the LINE bot on Cloudflare Workers has no DOMParser).
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
export function decodeHtml(html) {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : m
    })
}

async function afncQuery(terms) {
  const url = `https://www.antifakenewscenter.com/wp-json/wp/v2/posts?per_page=3&_fields=id,date,link,title,tags&search=${encodeURIComponent(terms)}`
  const posts = await fetchJson(url)
  return posts.map((p) => {
    const title = decodeHtml(p.title?.rendered ?? '')
    return {
      id: `afnc-${p.id}`,
      sourceName: 'ศูนย์ต่อต้านข่าวปลอม (AFNC)',
      title,
      explanation: '',
      verdict: afncVerdict(title, p.tags ?? []),
      date: p.date,
      url: p.link,
    }
  })
}

export async function searchAfnc(text) {
  const kw = keywords(text)
  if (!kw.length) return []
  const first = await afncQuery(kw.slice(0, 2).join(' '))
  if (first.length || kw.length < 2) return first
  return afncQuery(kw[0])
}

/**
 * Cofact's "more like this" always returns its nearest article, even when nothing is related.
 * Keep a match only if it shares at least 2 real keywords with the message.
 */
export function isRelevant(text, match) {
  const mine = new Set(keywords(text, 40).map((w) => w.toLowerCase()))
  const theirs = keywords(`${match.title} ${match.explanation.slice(0, 400)}`, 80).map((w) => w.toLowerCase())
  return new Set(theirs.filter((w) => mine.has(w))).size >= 2
}

/**
 * Runs the live searches and, when given, our own index of ~25,000 fact-checks (matched by meaning, see bot/src/factcheck.js).
 * Index matches come first; a failing source is reported, not thrown.
 */
export async function searchAll(text, { index } = {}) {
  const [indexed, cofact, afnc] = await Promise.allSettled([index ? index(text) : [], searchCofact(text), searchAfnc(text)])
  const ok = (r) => (r.status === 'fulfilled' ? r.value : [])
  const live = [...ok(cofact).slice(0, 3), ...ok(afnc).slice(0, 2)].filter((m) => m.verdict !== 'unknown' && isRelevant(text, m))
  const seen = new Set()
  const matches = [...ok(indexed), ...live].filter((m) => m.verdict !== 'unknown' && !seen.has(m.id) && seen.add(m.id)).slice(0, 5)
  return {
    matches,
    failed: [cofact, afnc].filter((r) => r.status === 'rejected').length,
  }
}
