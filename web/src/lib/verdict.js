// Turns rule hits and a user-confirmed fact-check match into one of 4 verdicts.
// Key rule from research: "not found" is GREY, never green. Green needs a named source.

export const VERDICTS = {
  red: {
    key: 'red',
    title: 'อันตราย อย่าเชื่อ อย่าโอน',
    short: 'อันตราย',
    icon: '✕',
    todo: [
      'อย่าโอนเงิน อย่ากดลิงก์ และอย่าให้รหัสใด ๆ',
      'ถ้าโอนเงินไปแล้ว โทร 1441 ทันที เพื่อขออายัดบัญชี',
      'บล็อกผู้ส่ง แล้วลบข้อความนี้',
    ],
  },
  orange: {
    key: 'orange',
    title: 'ระวัง น่าสงสัย',
    short: 'น่าสงสัย',
    icon: '!',
    todo: [
      'อย่าเพิ่งกดลิงก์หรือโอนเงิน',
      'โทรถามหน่วยงานนั้นเอง ด้วยเบอร์จากเว็บไซต์ทางการ',
      'ส่งให้ลูกหลานหรือคนที่ไว้ใจช่วยดูอีกคน',
    ],
  },
  grey: {
    key: 'grey',
    title: 'ยังไม่พบข้อมูลยืนยัน อย่าเพิ่งส่งต่อ',
    short: 'ยังไม่ยืนยัน',
    icon: '?',
    todo: [
      'ยังไม่มีใครยืนยันเรื่องนี้ จึงยังไม่ควรส่งต่อ',
      'รอดูข่าวจากหน่วยงานหรือสำนักข่าวที่เชื่อถือได้',
      'ถ้ามีลิงก์ ลองตรวจที่ Cyber Scammer Shield (css.ncsa.or.th)',
    ],
  },
  green: {
    key: 'green',
    title: 'พบแหล่งข่าวยืนยันว่าเป็นเรื่องจริง',
    short: 'มีแหล่งยืนยัน',
    icon: '✓',
    todo: [
      'อ่านคำอธิบายเต็มจากแหล่งที่มาด้านล่าง',
      'ถ้าจะส่งต่อ ให้แนบลิงก์แหล่งที่มาไปด้วย',
    ],
  },
}

/**
 * @param {{strong: {reason:string}[], signals: {reason:string}[]}} rules
 * @param {null | {verdict: 'false'|'true'|'unknown', sourceName: string}} confirmed
 */
export function decide(rules, confirmed) {
  if (rules.strong.length) {
    return { ...VERDICTS.red, reasons: rules.strong.map((r) => r.reason), basis: 'rules' }
  }
  if (confirmed?.verdict === 'false') {
    return { ...VERDICTS.red, title: 'ข่าวปลอมหรือกลโกง อย่าเชื่อ', reasons: [`${confirmed.sourceName} ตรวจสอบแล้วว่าเรื่องนี้ไม่จริงหรือเป็นกลโกง`], basis: 'source' }
  }
  if (confirmed?.verdict === 'true') {
    return { ...VERDICTS.green, reasons: [`${confirmed.sourceName} ตรวจสอบแล้วว่าเรื่องนี้เป็นความจริง`], basis: 'source' }
  }
  if (rules.signals.length >= 2) {
    return { ...VERDICTS.orange, reasons: rules.signals.map((r) => r.reason), basis: 'rules' }
  }
  return {
    ...VERDICTS.grey,
    reasons: [
      'ระบบยังหาเรื่องนี้ในฐานข้อมูลข่าวปลอมไม่เจอ',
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
