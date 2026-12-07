// Thai scam-pattern rules. Runs entirely in the browser; nothing is sent anywhere.
// STRONG rules alone are enough for a red verdict. SIGNALS only count when 2+ appear.

const ADD_LINE = /(แอดไลน์|แอด\s*line|add\s*line|เพิ่มเพื่อน|ไอดีไลน์|line\s*id)/i
const TRANSFER = /(โอน(เงิน)?|ชำระ(เงิน)?|มัดจำ|ค่าธรรมเนียม)/

const STRONG = [
  {
    id: 'fake-officer',
    test: (t) =>
      /(aoc|1441|ตำรวจ|สอท|ดีเอสไอ|\bdsi\b|ปปง)/i.test(t) && (ADD_LINE.test(t) || TRANSFER.test(t)),
    reason: 'อ้างเป็นตำรวจหรือ AOC 1441 แล้วให้แอดไลน์หรือโอนเงิน (AOC ไม่มีบัญชี LINE)',
  },
  {
    id: 'otp',
    // "asks for a code", but not a bank's own warning like "อย่าบอกรหัส OTP กับใคร"
    test: (t) =>
      /(ขอ|แจ้ง|กรอก|ส่ง|บอก|ยืนยัน)\s*(เลข|รหัส)?\s*(otp|รหัสยืนยัน|รหัสผ่าน|รหัส\s*pin|pin)/i.test(t) &&
      !/(อย่า|ห้าม|ไม่ควร|ไม่มีนโยบาย)\s*(ขอ|แจ้ง|กรอก|ส่ง|บอก)/.test(t),
    reason: 'ขอรหัส OTP หรือรหัสผ่าน หน่วยงานจริงไม่ขอ',
  },
  {
    id: 'money-trail',
    test: (t) => /(ตรวจ(สอบ)?เส้นทางการเงิน|บัญชีปลอดภัย|บัญชีกลาง|พัวพัน.{0,15}(ฟอกเงิน|ยาเสพติด))/.test(t),
    reason: 'ให้โอนเงินไป "ตรวจสอบ" หรือเข้า "บัญชีปลอดภัย"',
  },
]

const SHORT_LINK = /(bit\.ly|tinyurl|cutt\.ly|shorturl|rb\.gy|is\.gd|s\.id\/|t\.ly|lnk\.to|t\.co\/)/i
const ODD_TLD = /\.(xyz|top|cc|vip|shop|icu|club|live|site|online|buzz|win|bond|cfd|sbs|monster|rest)(\/|\b)/i

const SIGNALS = [
  {
    id: 'urgent',
    test: (t) => /(ด่วน|ภายใน\s*\d+\s*(ชม|ชั่วโมง|วัน|นาที)|วันนี้เท่านั้น|รีบ|ระงับ(บัญชี|การใช้)|ถูกตัด|หมดเขต)/.test(t),
    reason: 'เร่งให้รีบทำ ไม่ให้มีเวลาคิด',
  },
  { id: 'short-link', test: (t) => SHORT_LINK.test(t), reason: 'มีลิงก์ย่อ ซ่อนปลายทางจริง' },
  { id: 'odd-domain', test: (t) => ODD_TLD.test(t), reason: 'ลิงก์ชื่อแปลก ไม่ใช่เว็บหน่วยงานไทย' },
  { id: 'add-line', test: (t) => ADD_LINE.test(t), reason: 'ชวนแอดไลน์คนแปลกหน้า' },
  { id: 'transfer', test: (t) => TRANSFER.test(t), reason: 'ขอให้โอนเงินหรือจ่ายค่าธรรมเนียมก่อน' },
  {
    id: 'high-return',
    test: (t) => /((กำไร|ผลตอบแทน|ปันผล)\s*\d+\s*%|รายได้\s*(วันละ|ต่อวัน)|ลงทุน(น้อย|เริ่มต้น)|การันตี|ไม่มีความเสี่ยง)/.test(t),
    reason: 'สัญญาว่าได้เงินง่าย ไม่มีความเสี่ยง',
  },
  {
    id: 'bill',
    test: (t) => /(ค่าน้ำ|ค่าไฟ|การไฟฟ้า|การประปา|ภาษี|พัสดุ).{0,25}(ค้าง|เกินกำหนด|คืนเงิน|ตัด|ตกค้าง|ชำระ)/.test(t),
    reason: 'อ้างค่าน้ำ ค่าไฟ ภาษี หรือพัสดุมีปัญหา',
  },
  {
    id: 'prize',
    test: (t) => /(ได้รับรางวัล|ถูกรางวัล|รับสิทธิ์|รับเงินคืน|ของฟรี|แจกฟรี)/.test(t),
    reason: 'บอกว่าได้รางวัลหรือของฟรี',
  },
]

/** Rebuild rule hits from their ids (the LINE bot carries ids in button data, not the text). */
export function rulesFromIds(ids) {
  const pick = (list) => list.filter((r) => ids.includes(r.id)).map(({ id, reason }) => ({ id, reason }))
  return { strong: pick(STRONG), signals: pick(SIGNALS) }
}

export function checkRules(text) {
  const t = text.normalize('NFC')
  return {
    strong: STRONG.filter((r) => r.test(t)).map(({ id, reason }) => ({ id, reason })),
    signals: SIGNALS.filter((r) => r.test(t)).map(({ id, reason }) => ({ id, reason })),
  }
}

// Words to highlight in the user's message for each rule that fired.
const URL_WITH = (re) => new RegExp(`\\S*${re.source}\\S*`, 'gi')
const MARKS = {
  'fake-officer': [/(aoc|1441|ตำรวจ|สอท|ดีเอสไอ|ปปง)/gi, ADD_LINE, TRANSFER],
  otp: [/(otp|รหัสยืนยัน|รหัสผ่าน|รหัส\s*pin|pin)/gi],
  'money-trail': [/(ตรวจ(สอบ)?เส้นทางการเงิน|บัญชีปลอดภัย|บัญชีกลาง|ฟอกเงิน|ยาเสพติด)/g],
  urgent: [/(ด่วน|ภายใน\s*\d+\s*(ชม\.?|ชั่วโมง|วัน|นาที)|วันนี้เท่านั้น|รีบ|ระงับ(บัญชี|การใช้)|ถูกตัด|หมดเขต)/g],
  'short-link': [URL_WITH(SHORT_LINK)],
  'odd-domain': [URL_WITH(ODD_TLD)],
  'add-line': [ADD_LINE, /@[\w.-]+/g],
  transfer: [TRANSFER],
  'high-return': [/((กำไร|ผลตอบแทน|ปันผล)\s*\d+\s*%|รายได้\s*(วันละ|ต่อวัน)|ลงทุน(น้อย|เริ่มต้น)|การันตี|ไม่มีความเสี่ยง)/g],
  bill: [/(ค่าน้ำ|ค่าไฟ|การไฟฟ้า|การประปา|ภาษี|พัสดุ|ค้างชำระ|เกินกำหนด|ตกค้าง)/g],
  prize: [/(ได้รับรางวัล|ถูกรางวัล|รับสิทธิ์|รับเงินคืน|ของฟรี|แจกฟรี)/g],
}

/**
 * Split text into pieces, flagging the parts that match the fired rules.
 * @returns {{text: string, hit: boolean}[]}
 */
export function highlight(text, ids) {
  const t = text.normalize('NFC')
  const ranges = []
  for (const id of ids) {
    for (const re of MARKS[id] ?? []) {
      const g = re.global ? re : new RegExp(re.source, re.flags + 'g')
      for (const m of t.matchAll(g)) if (m[0]) ranges.push([m.index, m.index + m[0].length])
    }
  }
  ranges.sort((a, b) => a[0] - b[0])
  const merged = []
  for (const r of ranges) {
    const last = merged.at(-1)
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1])
    else merged.push([...r])
  }
  const out = []
  let pos = 0
  for (const [s, e] of merged) {
    if (s > pos) out.push({ text: t.slice(pos, s), hit: false })
    out.push({ text: t.slice(s, e), hit: true })
    pos = e
  }
  if (pos < t.length) out.push({ text: t.slice(pos), hit: false })
  return out
}
