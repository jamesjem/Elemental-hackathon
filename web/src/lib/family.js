// Family stats page (?tab=family&t=<token>): a grandchild reads how their parent does in the daily LINE quiz.
// Data comes from the bot: GET /api/family?t=<token>. Pure helpers below are tested in family.test.js.
import { BOT_URL } from './aiClient.js'

export const TYPE_LABEL = { news: 'ข่าวปลอม', scam: 'ข้อความหลอก', media: 'รูป-คลิป AI' }
export const TYPE_ORDER = ['news', 'scam', 'media']

// Returns { ok: true, data } | { ok: false, reason: 'bad' | 'network' }.
export async function fetchFamily(token, { fetchImpl = globalThis.fetch, base = BOT_URL, timeoutMs = 10000 } = {}) {
  if (!token || !/^\S{1,200}$/.test(token)) return { ok: false, reason: 'bad' }
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null
  const timer = ctrl && setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetchImpl(`${base}/api/family?t=${encodeURIComponent(token)}`, { signal: ctrl?.signal })
    if (res.status === 404 || res.status === 400 || res.status === 403) return { ok: false, reason: 'bad' }
    if (!res.ok) return { ok: false, reason: 'network' }
    const data = await res.json()
    if (!data?.ok) return { ok: false, reason: 'bad' }
    return { ok: true, data: normalize(data) }
  } catch {
    return { ok: false, reason: 'network' }
  } finally {
    if (timer) clearTimeout(timer)
  }
}

const num = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Math.floor(Number(n)) : 0)
const pair = (x) => ({ answered: num(x?.answered), correct: Math.min(num(x?.correct), num(x?.answered)) })

// Fill missing fields so the screen never crashes on a partial answer.
export function normalize(d) {
  return {
    elder: (typeof d.elder === 'string' && d.elder.trim()) || 'ผู้ใช้',
    since: typeof d.since === 'string' ? d.since : '',
    total: pair(d.total),
    streak: num(d.streak),
    days: Array.isArray(d.days) ? d.days.map((x) => ({ day: String(x.day ?? ''), ...pair(x) })) : [],
    byType: Object.fromEntries(TYPE_ORDER.map((t) => [t, pair(d.byType?.[t])])),
    recent: Array.isArray(d.recent) ? d.recent.slice(0, 14) : [],
    advice: Array.isArray(d.advice) ? d.advice.filter((a) => typeof a === 'string' && a.trim()) : [],
    family: Array.isArray(d.family)
      ? d.family.filter((f) => typeof f?.token === 'string').slice(0, 10).map((f) => ({
          elder: (typeof f.elder === 'string' && f.elder.trim()) || 'ผู้ใช้',
          token: f.token,
          today: ['right', 'wrong'].includes(f.today) ? f.today : 'none',
          week: pair(f.week),
          level: ['great', 'good', 'ok', 'risk'].includes(f.level) ? f.level : 'none',
          streak: num(f.streak),
        }))
      : [],
  }
}

// Dashboard wording for one elder (same levels as the weekly LINE summary).
export const TODAY_LABEL = { right: '✅ วันนี้ตอบถูก', wrong: '❌ วันนี้ตอบผิด', none: '⏳ วันนี้ยังไม่เล่น' }
export const LEVEL_LABEL = { great: '🟢 เก่งมาก', good: '🟢 แม่นดี', ok: '🟡 พอใช้', risk: '🔴 ควรช่วยเพิ่ม', none: '⚪ ยังไม่ได้เริ่ม' }

// Whole-number percent, or null when nothing was answered (show "-" instead of 0%).
export function percent(correct, answered) {
  if (!answered) return null
  return Math.round((Math.min(correct, answered) / answered) * 100)
}

// The type with the lowest accuracy, among types with at least `min` answers. null if none, or all perfect.
// Ties: the one with more answers (more sure), then TYPE_ORDER.
export function weakestType(byType, min = 2) {
  let best = null
  for (const t of TYPE_ORDER) {
    const x = byType?.[t]
    if (!x || x.answered < min) continue
    const p = x.correct / x.answered
    if (!best || p < best.p || (p === best.p && x.answered > best.answered)) best = { type: t, p, answered: x.answered }
  }
  if (!best || best.p >= 1) return null
  return best.type
}

// Bars for the 28-day chart, heights as 0..1 of the busiest day.
export function chartBars(days) {
  const max = Math.max(1, ...days.map((d) => d.answered))
  return days.map((d) => ({ ...d, h: d.answered / max, hc: d.correct / max }))
}

export function activeDays(days) {
  return days.filter((d) => d.answered > 0).length
}

const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

// '2026-12-09' -> '9 ธ.ค.' (with year: '9 ธ.ค. 2569', Thai Buddhist year).
export function thaiDate(day, withYear = false) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day || '')
  if (!m) return ''
  const base = `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? ''}`.trim()
  return withYear ? `${base} ${Number(m[1]) + 543}` : base
}
