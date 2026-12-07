// Thai scam-pattern rules. Runs entirely on the device; nothing is sent anywhere (see links.js for link checks).
// STRONG rules alone are enough for a red verdict. SIGNALS only count when 2+ appear.
import { CAUTION, LINK_PATTERN, linkRules } from './links.js'

const LINK_IDS = ['fake-brand-link', 'new-domain', ...Object.values(CAUTION).map((r) => r.id)]

const ADD_LINE = /(แอดไลน์|แอด\s*line|add\s*line|เพิ่มเพื่อน|ไอดีไลน์|line\s*id)/i
const TRANSFER = /(โอน(เงิน)?|ชำระ(เงิน)?|มัดจำ|ค่าธรรมเนียม)/
const INSTALL_APP = /(ติดตั้ง|ดาวน์โหลด|โหลด)\s*(แอป|แอพ|app|โปรแกรม)|\.apk\b/i
const AGENCY = /(สรรพากร|กรมที่ดิน|การไฟฟ้า|การประปา|ประกันสังคม|กรมบัญชีกลาง|ภาษีคืน|เงินคืน|ธนาคาร|ตำรวจ|กรมการขนส่ง|เงินดิจิทัล)/
const NEW_ACCOUNT = /(เปลี่ยน\s*(ไลน์|line|เบอร์)\s*ใหม่|(ไลน์|line|เฟส|บัญชี)\s*(เก่า)?\s*(โดน|ถูก)\s*แฮ[กค]|มือถือ(หาย|พัง)|เบอร์ใหม่|ใช้เบอร์เพื่อน)/i
const MONEY_ASK = /(โอน|ยืม(เงิน)?|ขอเงิน|ต้องการเงิน|เงินด่วน)/
const EASY_JOB = /(กดไลก์|กดไลค์|กดติดตาม|กดหัวใจ|กดแชร์|รีวิวสินค้า|ทำภารกิจ|งานออนไลน์|ทำงานที่บ้าน|งานเสริม|งานพาร์ท\s*ไทม์)/
const LOAN = /(ไม่เช็ค?\s*บูโร|ไม่ต้องมีคนค้ำ|ไม่ต้องค้ำ|อนุมัติ\s*(ไว|เร็ว|ทันที|ใน\s*\d+)|กู้\s*ง่าย|เงินกู้\s*ด่วน|สินเชื่อ\s*ด่วน)/
const OFF_APP = /(ทัก\s*(ไลน์|line|แชท)\s*ส่วนตัว|ไม่ต้อง\s*(สั่ง|ซื้อ|จ่าย)\s*ผ่าน\s*(แอป|แอพ)|นอกแอป|โอนตรง)/i
const SHARE_CHAIN = /((ส่ง|แชร์)\s*ต่อ|แชร์\s*ด่วน).{0,25}(คน\s*ที่\s*(คุณ|ท่าน)?\s*รัก|\d+\s*กลุ่ม|ให้มากที่สุด|ทุกกลุ่ม)/
const MIRACLE = /((รักษา|หาย|ล้างพิษ|ป้องกัน).{0,25}(มะเร็ง|เบาหวาน|ความดัน|ไต|หัวใจ|อัมพาต|เก๊าท์)|หายขาด|ไม่ต้อง(คีโม|ผ่าตัด|กินยา))/
const PRESS_NUMBER = /กด\s*(หมายเลข\s*)?\d\s*เพื่อ/
const ID_DATA = /(เลข(บัตร)?ประชาชน|เลขบัญชี|รหัสบัตร|สแกน\s*ใบหน้า|ถ่ายรูป\s*(คู่|บัตร))/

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
    id: 'remote-app',
    test: (t) => INSTALL_APP.test(t) && (AGENCY.test(t) || /ลิงก์|link|http/i.test(t)),
    reason: 'ให้ติดตั้งแอปจากลิงก์ แอปแบบนี้ควบคุมมือถือและดูดเงินได้',
  },
  {
    id: 'new-account-money',
    test: (t) => NEW_ACCOUNT.test(t) && MONEY_ASK.test(t),
    reason: 'อ้างว่าเปลี่ยนไลน์หรือเบอร์ใหม่ แล้วขอเงิน มักเป็นคนปลอมตัว',
  },
  {
    id: 'money-trail',
    test: (t) => /(ตรวจ(สอบ)?เส้นทางการเงิน|บัญชีปลอดภัย|บัญชีกลาง|พัวพัน.{0,15}(ฟอกเงิน|ยาเสพติด))/.test(t),
    reason: 'ให้โอนเงินไป "ตรวจสอบ" หรือเข้า "บัญชีปลอดภัย"',
  },
]


const SIGNALS = [
  { id: 'easy-job', test: (t) => EASY_JOB.test(t) && /(รายได้|บาท|ค่าตอบแทน|ได้เงิน|รับเงิน|งานละ)/.test(t), reason: 'งานง่ายได้เงินเยอะ เช่น กดไลก์ได้เงิน' },
  { id: 'loan', test: (t) => LOAN.test(t), reason: 'เงินกู้ง่ายเกินจริง ไม่เช็กบูโร' },
  { id: 'off-app', test: (t) => OFF_APP.test(t), reason: 'ชวนซื้อขายนอกแอป ไม่มีใครคุ้มครองเงิน' },
  { id: 'share-chain', test: (t) => SHARE_CHAIN.test(t), reason: 'เร่งให้ส่งต่อ ลักษณะข่าวลือ' },
  { id: 'miracle', test: (t) => MIRACLE.test(t), reason: 'อ้างรักษาโรคร้ายหายขาด' },
  { id: 'press-number', test: (t) => PRESS_NUMBER.test(t), reason: 'ให้กดหมายเลขคุยกับ "เจ้าหน้าที่" แบบแก๊งคอลเซ็นเตอร์' },
  { id: 'id-data', test: (t) => ID_DATA.test(t), reason: 'ขอเลขบัตรประชาชน เลขบัญชี หรือสแกนหน้า' },
  {
    id: 'urgent',
    test: (t) => /(ด่วน|ภายใน\s*\d+\s*(ชม|ชั่วโมง|วัน|นาที)|วันนี้เท่านั้น|รีบ|ระงับ(บัญชี|การใช้)|ถูกตัด|หมดเขต)/.test(t),
    reason: 'เร่งให้รีบทำ ไม่ให้มีเวลาคิด',
  },
  { id: 'add-line', test: (t) => ADD_LINE.test(t), reason: 'ชวนแอดไลน์คนแปลกหน้า' },
  { id: 'transfer', test: (t) => TRANSFER.test(t), reason: 'ขอให้โอนเงินหรือจ่ายค่าธรรมเนียมก่อน' },
  {
    id: 'high-return',
    test: (t) => /((กำไร|ผลตอบแทน|ปันผล)\s*\d+\s*%|รายได้\s*(วันละ|ต่อวัน)|ลงทุน(น้อย|เริ่มต้น)|การันตี|ไม่มีความเสี่ยง|กำไรสม่ำเสมอ|(ได้|รับ)\s*คืน\s*[\d,]+|กลุ่ม\s*vip|(เทรด|ฟอเร็กซ์|forex|คริปโต|crypto).{0,30}(กำไร|ผลตอบแทน))/i.test(t),
    reason: 'สัญญาว่าได้เงินง่าย ไม่มีความเสี่ยง',
  },
  {
    id: 'bill',
    test: (t) => /(ค่าน้ำ|ค่าไฟ|การไฟฟ้า|การประปา|ภาษี|พัสดุ).{0,25}(ค้าง|เกินกำหนด|คืนเงิน|ตัด|ตกค้าง|ชำระ|ถูกกัก|ผิดกฎหมาย)|ค่าศุลกากร|ด่านศุลกากร/.test(t),
    reason: 'อ้างค่าน้ำ ค่าไฟ ภาษี หรือพัสดุมีปัญหา',
  },
  {
    id: 'prize',
    test: (t) => /(ได้รับรางวัล|ถูกรางวัล|รับสิทธิ์|รับเงินคืน|ของฟรี|แจกฟรี|แจกเงิน|ลุ้นรับ|ลงทะเบียน\s*(รับ|ด่วน))/.test(t),
    reason: 'บอกว่าได้รางวัลหรือของฟรี',
  },
]

/** Rebuild rule hits from their ids (the LINE bot carries ids in button data, not the text). */
export function rulesFromIds(ids) {
  const pick = (list) => list.filter((r) => ids.includes(r.id)).map(({ id, reason }) => ({ id, reason }))
  return { strong: pick(STRONG), caution: pick(Object.values(CAUTION)), signals: pick(SIGNALS) }
}

export function checkRules(text) {
  const t = text.normalize('NFC')
  const links = linkRules(t)
  return {
    strong: [...STRONG.filter((r) => r.test(t)).map(({ id, reason }) => ({ id, reason })), ...links.strong],
    caution: links.caution,
    known: links.known,
    signals: SIGNALS.filter((r) => r.test(t)).map(({ id, reason }) => ({ id, reason })),
  }
}

// Words to highlight in the user's message for each rule that fired.
const MARKS = {
  'fake-officer': [/(aoc|1441|ตำรวจ|สอท|ดีเอสไอ|ปปง)/gi, ADD_LINE, TRANSFER],
  otp: [/(otp|รหัสยืนยัน|รหัสผ่าน|รหัส\s*pin|pin)/gi],
  'money-trail': [/(ตรวจ(สอบ)?เส้นทางการเงิน|บัญชีปลอดภัย|บัญชีกลาง|ฟอกเงิน|ยาเสพติด)/g],
  urgent: [/(ด่วน|ภายใน\s*\d+\s*(ชม\.?|ชั่วโมง|วัน|นาที)|วันนี้เท่านั้น|รีบ|ระงับ(บัญชี|การใช้)|ถูกตัด|หมดเขต)/g],
  ...Object.fromEntries(LINK_IDS.map((id) => [id, [LINK_PATTERN]])),
  'add-line': [ADD_LINE, /@[\w.-]+/g],
  transfer: [TRANSFER],
  'high-return': [/((กำไร|ผลตอบแทน|ปันผล)\s*\d+\s*%|รายได้\s*(วันละ|ต่อวัน)|ลงทุน(น้อย|เริ่มต้น)|การันตี|ไม่มีความเสี่ยง|กำไรสม่ำเสมอ|(ได้|รับ)\s*คืน\s*[\d,]+|กลุ่ม\s*vip|(เทรด|ฟอเร็กซ์|forex|คริปโต|crypto).{0,30}(กำไร|ผลตอบแทน))/gi],
  bill: [/(ค่าน้ำ|ค่าไฟ|การไฟฟ้า|การประปา|ภาษี|พัสดุ|ค้างชำระ|เกินกำหนด|ตกค้าง|ศุลกากร|ถูกกัก)/g],
  prize: [/(ได้รับรางวัล|ถูกรางวัล|รับสิทธิ์|รับเงินคืน|ของฟรี|แจกฟรี|แจกเงิน|ลุ้นรับ|ลงทะเบียน\s*(รับ|ด่วน))/g],
  'remote-app': [INSTALL_APP, AGENCY],
  'new-account-money': [NEW_ACCOUNT, MONEY_ASK],
  'easy-job': [EASY_JOB, /(รายได้|งานละ)[^\s]*/g],
  loan: [LOAN],
  'off-app': [OFF_APP],
  'share-chain': [SHARE_CHAIN],
  miracle: [MIRACLE],
  'press-number': [PRESS_NUMBER],
  'id-data': [ID_DATA],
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
