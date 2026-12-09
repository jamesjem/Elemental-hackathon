// Short requests to the bot ("ขอเว็บแอปหน่อย", "วิธีใช้") that get a link instead of a scam check.
// A message is a command only when nothing is left after removing the command and polite filler words,
// so a forwarded scam like "เปิดแอปธนาคารเพื่อยืนยัน" (leaves "ธนาคารเพื่อยืนยัน") is still checked.

const ANDROID_PAGE = 'https://jamesjem.github.io/Elemental-hackathon/android.html'

// Longest first, so "เว็บแอป" is removed whole before "เว็บ" or "แอป".
const FILLER = [
  'ได้ไหม', 'ได้มั้ย', 'ได้ป่าว', 'หน่อย', 'ด้วย', 'ครับ', 'ค่ะ', 'คะ', 'คับ', 'จ้า', 'จ้ะ', 'นะ', 'ที', 'ไหม', 'มั้ย',
  'ขอ', 'ส่ง', 'เปิด', 'ไป', 'ให้', 'ของ', 'อยาก', 'ดู', 'ลิงก์', 'ลิ้งก์', 'ลิ้งค์', 'ลิงค์', 'link', 'อยู่', 'ไหน', 'ตรง',
  'น้อง', 'บอท', 'bot', 'please', 'pls', 'the', 'open',
]

// words: any of them makes it this command; also: extra words allowed around them ("สมัคร", "รายวัน").
// Order matters: "เปิดควิซ" must be dailyOn before "ควิซ" alone (today's question) gets a chance.
const COMMANDS = [
  { kind: 'android', words: ['แอปเตือนเว็บหลอก', 'แอปเตือน', 'แอนดรอยด์', 'android', 'apk'] },
  { kind: 'learn', words: ['รู้ทันai', 'รู้ทัน', 'บทเรียน', 'เรียนรู้', 'learn'] },
  { kind: 'dailyOn', words: ['ควิซรายวัน', 'สมัครควิซ', 'เปิดควิซ', 'รับควิซ', 'ควิซทุกวัน'], also: ['สมัคร', 'รับ', 'รายวัน', 'ทุกวัน', 'ทุกเช้า'] },
  { kind: 'dailyOff', words: ['ยกเลิกควิซ', 'หยุดควิซ', 'เลิกควิซ', 'ปิดควิซ', 'ไม่รับควิซ'], also: ['รายวัน', 'ทุกวัน', 'แล้ว'] },
  { kind: 'family', words: ['ลิงก์ครอบครัว', 'ลิงค์ครอบครัว', 'ลิ้งค์ครอบครัว', 'ลิ้งก์ครอบครัว', 'เชื่อมลูกหลาน', 'เชื่อมครอบครัว', 'รหัสครอบครัว'], also: ['รหัส', 'กับ'] },
  { kind: 'dailyNow', words: ['ควิซวันนี้', 'คำถามวันนี้', 'ควิซ'], also: ['เล่น', 'วันนี้', 'ตอบ', 'ข้อ'] },
  { kind: 'quiz', words: ['ฝึกจับโกง', 'ฝึก', 'แบบทดสอบ', 'quiz'] },
  { kind: 'app', words: ['เว็บแอป', 'webapp', 'เว็บไซต์', 'website', 'web', 'เว็บ', 'แอป', 'แอพ', 'app', 'liff'] },
  { kind: 'help', words: ['วิธีใช้', 'ใช้ยังไง', 'ใช้ไง', 'ช่วยด้วย', 'เมนู', 'menu', 'help'] },
]

const strip = (s, words) => [...words].sort((a, b) => b.length - a.length).reduce((t, w) => t.split(w).join(''), s)

/** 'app' | 'learn' | 'quiz' | 'android' | 'help' | 'dailyOn' | 'dailyOff' | 'dailyNow' | 'family', or null when the text should be checked. */
export function commandOf(text) {
  const t = String(text).toLowerCase().replace(/[\s?？!！.,~]+/g, '')
    // People spell "quiz" ควิช, ควิส, ควิซ์ … as well; treat them all as ควิซ.
    .replace(/ควิ[ซชสศษ]+์?/g, 'ควิซ')
  if (!t || t.length > 40) return null
  for (const { kind, words, also = [] } of COMMANDS) {
    if (!words.some((w) => t.includes(w))) continue
    if (strip(strip(t, words), [...also, ...FILLER]) === '') return kind
  }
  return null
}

const linkMessage = (say, label, uri) => ({
  type: 'template', altText: say,
  template: { type: 'buttons', text: say, actions: [{ type: 'uri', label, uri }] },
})

/** Reply for a link command (help and the daily-quiz commands are built by the caller). */
export function commandMessages(kind, liffUrl) {
  if (kind === 'app') return [linkMessage('เปิดแอปเช็กก่อนส่งได้ที่นี่ค่ะ 👇', 'เปิดแอปเช็กก่อนส่ง', liffUrl)]
  if (kind === 'learn') return [linkMessage('เรียนรู้วิธีจับ AI และสื่อปลอมได้ที่นี่ค่ะ 👇', 'รู้ทัน AI และสื่อปลอม', `${liffUrl}?tab=learn`)]
  if (kind === 'quiz') return [linkMessage('ลองฝึกจับโกง 5 ข้อได้ที่นี่ค่ะ 👇', 'ฝึกจับโกง 5 ข้อ', `${liffUrl}?tab=quiz`)]
  if (kind === 'android') return [linkMessage('แอปเตือนเว็บหลอก (Android รุ่นทดลอง) มีวิธีติดตั้งและข้อจำกัดในหน้านี้ค่ะ 👇', 'ดูแอปเตือนเว็บหลอก', ANDROID_PAGE)]
  return null
}
