// Daily quiz: which question goes out on which Thai date. Pure functions only (no D1, no LINE).
// Days rotate media → scam → news. Each bank is walked in a fixed shuffled order, so nothing repeats;
// when the media or scam bank runs out, that day takes a news question instead (thousands of them).
import { MEDIA_QUIZ } from '../../web/src/lib/mediaQuiz.js'
import { QUIZ } from '../../web/src/lib/quiz.js'

export const START_DAY = '2026-12-10'
export const SITE = 'https://jamesjem.github.io/Elemental-hackathon/'
const DAY_MS = 86400000
const TYPES = ['media', 'scam', 'news']

/** Thai calendar date (UTC+7) as 'YYYY-MM-DD'. */
export const thaiDay = (now = new Date()) => new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 10)
export const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10)
export const dayNumber = (day) => Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${START_DAY}T00:00:00Z`)) / DAY_MS)
export const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`))
export const isSunday = (day) => new Date(`${day}T00:00:00Z`).getUTCDay() === 0

const gcd = (a, b) => (b ? gcd(b, a % b) : a)

/** i-th item of a fixed shuffle of 0..n-1: (a·i + c) mod n with a coprime to n is a one-to-one walk. */
export function perm(i, n, seed = 7) {
  if (n <= 1) return 0
  let a = 7919 + seed * 2
  while (gcd(a, n) !== 1) a++
  return (((a * (i % n)) % n) + (seed * 104729) % n) % n
}

// How many of the days 0..n-1 have day % 3 === r.
const countBefore = (n, r) => Math.max(0, Math.floor((n - r + 2) / 3))

export const mediaId = (i, media = MEDIA_QUIZ) => media[perm(i, media.length, 3)].id
export const scamId = (i, scam = QUIZ) => `t${perm(i, scam.length, 5)}`

/**
 * The question slot of a Thai date: { day, type, qid } for media/scam, or { day, type: 'news', newsIndex }.
 * newsIndex counts news days from the start, so two days never share one (see newsPick).
 */
export function slotOf(day, { media = MEDIA_QUIZ, scam = QUIZ } = {}) {
  let n = dayNumber(day)
  if (n < 0) n = 100000 - n // test days before the launch: far-future news slots, never used for real
  const r = n % 3
  const i = Math.floor(n / 3)
  if (r === 0 && i < media.length) return { day, type: 'media', qid: mediaId(i, media) }
  if (r === 1 && i < scam.length) return { day, type: 'scam', qid: scamId(i, scam) }
  const newsIndex =
    countBefore(n, 2) + Math.max(0, countBefore(n, 0) - media.length) + Math.max(0, countBefore(n, 1) - scam.length)
  return { day, type: 'news', newsIndex }
}

/** k-th news question: true and fake news take turns (more fakes exist, so the rest are fakes). */
export function newsPick(k, nTrue, nFake) {
  const total = nTrue + nFake
  if (!total) return null
  k %= total
  const both = 2 * Math.min(nTrue, nFake)
  let fake, i
  if (k < both) [fake, i] = [k % 2 === 1, Math.floor(k / 2)]
  else [fake, i] = [nFake > nTrue, Math.min(nTrue, nFake) + (k - both)]
  const n = fake ? nFake : nTrue
  return { fake, index: perm(i, n, 11) }
}

// Headlines that give the answer away ("ข่าวปลอม อย่าแชร์!") can't be a quiz question.
const GIVES_AWAY = /ปลอม|จริง|บิดเบือน|หลอก|มิจฉาชีพ|อย่าแชร์|ข่าวลือ|เท็จ/

/** AFNC fact-check rows → { trueList, fakeList } usable as questions, in a stable order. */
export function newsLists(rows) {
  const ok = rows
    .filter((r) => r.source === 'afnc' && (r.verdict === 'true' || r.verdict === 'false'))
    .filter((r) => r.title && r.title.length >= 15 && r.title.length <= 160 && !GIVES_AWAY.test(r.title))
    .sort((a, b) => Number(a.id.replace(/\D/g, '')) - Number(b.id.replace(/\D/g, '')))
  return { trueList: ok.filter((r) => r.verdict === 'true'), fakeList: ok.filter((r) => r.verdict === 'false') }
}

/** The bank item behind a media/scam qid: { type, fake, item } or null. News lives in D1. */
export function bankItem(qid, { media = MEDIA_QUIZ, scam = QUIZ } = {}) {
  if (/^m\d+$/.test(qid)) {
    const item = media.find((m) => m.id === qid)
    return item ? { type: 'media', fake: !!item.fake, item } : null
  }
  if (/^t\d+$/.test(qid)) {
    const item = scam[Number(qid.slice(1))]
    return item ? { type: 'scam', fake: !!item.scam, item } : null
  }
  return null
}

export const typeOfQid = (qid) => (qid.startsWith('f:') ? 'news' : qid.startsWith('m') ? 'media' : qid.startsWith('t') ? 'scam' : null)

const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

/** One short line about a question, for the family log and stats page (≤ 80 chars). */
export function shortQuestion(qid, stored = '') {
  const b = bankItem(qid)
  if (b?.type === 'media') return cut(`${b.item.kind === 'video' ? 'คลิป' : 'รูป'}: ${b.item.q || (b.item.kind === 'video' ? 'คลิปนี้จริงหรือปลอม' : 'รูปนี้จริงหรือปลอม')}`, 80)
  if (b?.type === 'scam') return cut(b.item.text, 80)
  return cut(stored || 'ข่าวประจำวัน', 80)
}

export const mediaUrl = (src) => SITE + String(src).replace(/^\/+/, '')

/** Postback for an answer: k=dq&d=<day>&q=<qid>&a=1 (said fake) | 0 (said real). */
export const answerData = (day, qid, saidFake) => `k=dq&d=${day}&q=${qid}&a=${saidFake ? 1 : 0}`

/** Parsed answer postback, or null when it is not a valid one. */
export function parseAnswer(data) {
  const q = new URLSearchParams(data)
  const day = q.get('d')
  const qid = q.get('q') ?? ''
  const a = q.get('a')
  if (q.get('k') !== 'dq' || !isDay(day) || !typeOfQid(qid) || !/^(m\d+|t\d+|f:[\w-]{1,80})$/.test(qid) || (a !== '0' && a !== '1')) return null
  return { day, qid, type: typeOfQid(qid), saidFake: a === '1' }
}

export { TYPES }
