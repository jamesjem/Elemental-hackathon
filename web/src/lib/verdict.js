// Turns rule hits and a user-confirmed fact-check match into one of 4 verdicts.
// Key rule from research: "not found" is GREY, never green. Green needs a named source.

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
 */
export function decide(rules, confirmed) {
  if (rules.strong.length) {
    return { ...VERDICTS.red, reasons: rules.strong.map((r) => r.reason), basis: 'rules' }
  }
  if (confirmed?.verdict === 'false') {
    return { ...VERDICTS.red, title: 'ข่าวปลอมหรือกลโกง อย่าเชื่อ', reasons: [`${confirmed.sourceName} ตรวจแล้ว: ไม่จริงหรือเป็นกลโกง`], basis: 'source' }
  }
  if (confirmed?.verdict === 'true') {
    return { ...VERDICTS.green, reasons: [`${confirmed.sourceName} ตรวจแล้ว: เป็นเรื่องจริง`], basis: 'source' }
  }
  const caution = rules.caution ?? []
  if (caution.length || rules.signals.length >= 2) {
    return { ...VERDICTS.orange, reasons: [...caution, ...rules.signals].map((r) => r.reason), basis: 'rules' }
  }
  return {
    ...VERDICTS.grey,
    reasons: [
      ...(rules.known ?? []).map((r) => r.reason),
      'ยังไม่พบเรื่องนี้ในฐานข้อมูลข่าวปลอม',
      ...rules.signals.map((r) => r.reason),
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

// AFNC puts its verdict in the headline text.
export function afncVerdict(title) {
  if (/(ไม่ใช่ข่าวจริง|ข่าวปลอม|ปลอม|หลอก|บิดเบือน|อย่าแชร์|มิจฉาชีพ)/.test(title)) return 'false'
  if (/ข่าวจริง/.test(title)) return 'true'
  return 'unknown'
}
