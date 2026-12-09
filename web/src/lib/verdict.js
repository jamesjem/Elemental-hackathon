// Turns rule hits, a user-confirmed fact-check match and the AI reading into one of 4 verdicts.
// Key rule from research: "not found" is GREY, never green. Green needs a named source.
// The AI can only make a verdict more careful, and misinformation (not a money trick) tops out at orange.
import { SCAM_TYPES, aiLine } from './ai.js'

export const VERDICTS = {
  red: {
    key: 'red',
    title: 'อันตราย อย่าเชื่อ อย่าโอน',
    short: 'อันตราย',
    todo: ['อย่าโอน อย่ากดลิงก์ อย่าให้รหัส', 'โอนไปแล้ว? โทร 1441 ทันที', 'บล็อกแล้วลบข้อความนี้'],
  },
  orange: {
    key: 'orange',
    title: 'ระวัง น่าสงสัย',
    short: 'น่าสงสัย',
    todo: ['อย่าเพิ่งกดลิงก์หรือโอนเงิน', 'โทรถามหน่วยงานเอง ด้วยเบอร์ทางการ', 'ส่งให้ลูกหลานช่วยดู'],
  },
  grey: {
    key: 'grey',
    title: 'ยังไม่มีใครยืนยัน อย่าเพิ่งส่งต่อ',
    short: 'ยังไม่ยืนยัน',
    todo: ['ยังไม่ควรส่งต่อ', 'รอข่าวจากแหล่งที่เชื่อถือได้', 'มีลิงก์? ตรวจที่ css.ncsa.or.th'],
  },
  green: {
    key: 'green',
    title: 'มีแหล่งข่าวยืนยันว่าจริง',
    short: 'มีแหล่งยืนยัน',
    todo: ['อ่านคำอธิบายจากแหล่งที่มา', 'ถ้าส่งต่อ แนบลิงก์แหล่งที่มาด้วย'],
  },
}

/**
 * @param {{strong: {reason:string}[], caution?: {reason:string}[], signals: {reason:string}[]}} rules
 * @param {null | {verdict: 'false'|'true'|'unknown', sourceName: string}} confirmed
 * @param {null | {risk: 'high'|'medium'|'low', type: string|null, reasons: string[]}} [ai]
 */
/** Shown under every result, web and LINE. */
export const DISCLAIMER = 'ผลนี้มาจากระบบอัตโนมัติ อาจผิดพลาดได้ ใช้ประกอบการตัดสินใจเท่านั้น เรื่องเงินให้โทรถามหน่วยงานเองด้วยเบอร์ทางการก่อนเสมอ'

/** แหล่งที่มา when no fact-check was picked: say what the verdict rests on. */
export function basisLines(basis) {
  return [
    basis === 'ai' ? 'กฎจับกลโกง การตรวจลิงก์ และ AI ช่วยอ่านของเช็กก่อนส่ง' : 'กฎจับกลโกงและการตรวจลิงก์ของเช็กก่อนส่ง',
    'ยังไม่พบรายงานจากศูนย์ต่อต้านข่าวปลอม (AFNC) หรือ Cofact ที่ตรงกับเรื่องนี้',
  ]
}

export function decide(rules, confirmed, ai = null) {
  const kind = ai?.type ? SCAM_TYPES[ai.type] : null
  const suspicious = ai && ai.risk !== 'low'
  const aiReasons = suspicious ? [aiLine(ai), ...ai.reasons] : []
  // Advice that fits the kind of trick, when the AI recognised one.
  const fit = (v) => (suspicious && kind && v.key !== 'green' ? { ...v, todo: kind.todo, kind: kind.label } : v)

  if (rules.strong.length) {
    return fit({ ...VERDICTS.red, reasons: [...rules.strong.map((r) => r.reason), ...aiReasons], basis: 'rules' })
  }
  if (confirmed?.verdict === 'false') {
    return { ...VERDICTS.red, title: 'ข่าวปลอมหรือกลโกง อย่าเชื่อ', reasons: [`${confirmed.sourceName} ตรวจแล้ว: ไม่จริงหรือเป็นกลโกง`], basis: 'source' }
  }
  if (confirmed?.verdict === 'true') {
    return { ...VERDICTS.green, reasons: [`${confirmed.sourceName} ตรวจแล้ว: เป็นเรื่องจริง`], basis: 'source' }
  }
  const caution = rules.caution ?? []
  const ruleReasons = [...caution, ...rules.signals].map((r) => r.reason)
  const signalWeight = rules.signals.reduce((n, r) => n + (r.weight ?? 1), 0)
  const weakHits = caution.length + signalWeight
  // AI sure it's a money trick, and at least one rule agrees: red.
  if (ai?.risk === 'high' && !kind?.misinfo && weakHits >= 1) {
    return fit({ ...VERDICTS.red, reasons: [...aiReasons, ...ruleReasons], basis: 'ai' })
  }
  if (caution.length || signalWeight >= 2 || ai?.risk === 'high' || (ai?.risk === 'medium' && weakHits >= 1)) {
    return fit({ ...VERDICTS.orange, reasons: [...aiReasons, ...ruleReasons], basis: aiReasons.length ? 'ai' : 'rules' })
  }
  return {
    ...VERDICTS.grey,
    reasons: [
      ...(rules.known ?? []).map((r) => r.reason),
      'ยังไม่พบเรื่องนี้ในฐานข้อมูลข่าวปลอม',
      ...rules.signals.map((r) => r.reason),
      ...aiReasons,
    ],
    basis: 'none',
  }
}

// Cofact reply types: RUMOR / NOT_RUMOR / OPINIONATED / NOT_ARTICLE.
export function cofactVerdict(replyTypes) {
  const hasRumor = replyTypes.includes('RUMOR')
  const hasTrue = replyTypes.includes('NOT_RUMOR')
  if (hasRumor && !hasTrue) return 'false'
  if (hasTrue && !hasRumor) return 'true'
  return 'unknown'
}

// AFNC tags each post (#ข่าวปลอม 11, #ข่าวบิดเบือน 374, #ข่าวจริง 35); older posts only said it in the headline.
export const AFNC_TAGS = { 11: 'false', 374: 'false', 35: 'true' }
export function afncVerdict(title, tags = []) {
  const tagged = tags.map((t) => AFNC_TAGS[t]).filter(Boolean)
  if (tagged.includes('false')) return 'false'
  if (tagged.includes('true')) return 'true'
  if (/(ไม่ใช่ข่าวจริง|ข่าวปลอม|ปลอม|หลอก|บิดเบือน|อย่าแชร์|มิจฉาชีพ)/.test(title)) return 'false'
  if (/ข่าวจริง/.test(title)) return 'true'
  return 'unknown'
}
