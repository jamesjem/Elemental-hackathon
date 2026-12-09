// LINE messages for the daily quiz (bot 1). Big buttons, simple Thai.
import { answerData, bankItem, mediaUrl } from './dailyQuiz.js'
import { lessonFor, quizSource } from '../../web/src/lib/quiz.js'

const NAVY = '#13294B'
const text = (t, extra = {}) => ({ type: 'text', text: t, wrap: true, ...extra })

const thaiDate = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', timeZone: 'UTC' })

// Button labels: what saying "fake" and "real" mean for each kind of question.
const LABELS = {
  media: { fake: 'ปลอม / AI', real: 'ของจริง' },
  scam: { fake: 'หลอก', real: 'ไม่หลอก' },
  news: { fake: 'ข่าวปลอม', real: 'ข่าวจริง' },
}
export const answerLabel = (type, fake) => LABELS[type][fake ? 'fake' : 'real']

const button = (label, data, color, style = 'primary') => ({
  type: 'button', style, height: 'md', ...(color && { color }),
  action: { type: 'postback', label, data, displayText: label },
})

function ask(q) {
  if (q.type === 'media') {
    const { item } = bankItem(q.qid)
    return item.q || (item.kind === 'video' ? 'คลิปนี้จริงหรือปลอม?' : 'รูปนี้จริงหรือปลอม?')
  }
  return q.type === 'scam' ? 'ข้อความนี้หลอกไหม?' : 'ข่าวนี้จริงไหม?'
}

/** The question: a picture/clip first for media questions, then the card with two answer buttons. ≤ 2 messages. */
export function questionMessages(q) {
  const out = []
  if (q.type === 'media') {
    const { item } = bankItem(q.qid)
    if (item.kind === 'video') out.push({ type: 'video', originalContentUrl: mediaUrl(item.src), previewImageUrl: mediaUrl(item.poster || item.src) })
    else out.push({ type: 'image', originalContentUrl: mediaUrl(item.src), previewImageUrl: mediaUrl(item.src) })
  }
  const body = [text(ask(q), { size: 'xl', weight: 'bold', color: NAVY })]
  if (q.type !== 'media') {
    body.push({
      type: 'box', layout: 'vertical', backgroundColor: '#F2F4F7', cornerRadius: '8px', paddingAll: '12px', margin: 'md',
      contents: [text(q.question || ' ', { size: 'md' })],
    })
  } else body.push(text('ดูรูป/คลิปด้านบน แล้วเลือกคำตอบ 👇', { size: 'sm', color: '#475467', margin: 'md' }))
  out.push({
    type: 'flex',
    altText: `🧠 ควิซรู้ทัน AI ประจำวัน: ${ask(q)}`,
    contents: {
      type: 'bubble',
      header: {
        type: 'box', layout: 'vertical', backgroundColor: '#EEF4FF', paddingAll: '16px',
        contents: [
          text('🧠 ควิซรู้ทัน AI ประจำวัน', { weight: 'bold', size: 'md', color: NAVY }),
          text(thaiDate(q.day), { size: 'xs', color: '#475467' }),
        ],
      },
      body: { type: 'box', layout: 'vertical', spacing: 'sm', contents: body },
      footer: {
        type: 'box', layout: 'vertical', spacing: 'md',
        contents: [
          button(LABELS[q.type].real, answerData(q.day, q.qid, false), '#067647'),
          button(LABELS[q.type].fake, answerData(q.day, q.qid, true), '#B42318'),
          text('พิมพ์ “ยกเลิกควิซ” ถ้าไม่อยากรับแล้ว', { size: 'xxs', color: '#98A2B3', align: 'center' }),
        ],
      },
    },
  })
  return out
}

const FAMILY_HINT = 'ให้ลูกหลานดูสถิติ: พิมพ์ “ลิงก์ครอบครัว”'

/**
 * Reply to an answer: right or wrong, the answer, ทำไม, สรุป, ที่มา.
 * In a group the person is named with a LINE mention (textV2), so the family sees who answered.
 * a = { type, correct, fake, why, sourceUrl, credit, already }
 */
export function answerMessage(a, { userId, inGroup } = {}) {
  const who = inGroup && userId ? '{user} ' : ''
  const head = a.already
    ? `${who}ตอบข้อนี้ไปแล้วค่ะ 😊 นับคำตอบแรกนะคะ`
    : a.correct ? `✅ ${who}ตอบถูก! เก่งมากค่ะ 👏` : `❌ ${who}ตอบยังไม่ถูก ไม่เป็นไรค่ะ ข้อนี้ยากจริง ๆ`
  const lines = [head, '', `คำตอบ: ${answerLabel(a.type, a.fake)}`]
  if (a.why) lines.push('', `🔎 ทำไม\n${a.why}`)
  lines.push('', `📌 สรุป\n${lessonFor(a.type, a.fake)}`)
  const src = quizSource(a)
  if (src) lines.push('', `📚 ที่มา\n${src}`)
  lines.push('', '🌅 พรุ่งนี้ 8 โมงเช้ามีข้อใหม่', `👨‍👩‍👧 ${FAMILY_HINT}`)
  const t = lines.join('\n')
  if (who) {
    return { type: 'textV2', text: t, substitution: { user: { type: 'mention', mentionee: { type: 'user', userId } } } }
  }
  return {
    type: 'text', text: t,
    ...(!inGroup && { quickReply: { items: [{ type: 'action', action: { type: 'message', label: 'ลิงก์ครอบครัว', text: 'ลิงก์ครอบครัว' } }] } }),
  }
}

export const subscribedMessage = (inGroup) =>
  text(`เปิดควิซรายวันแล้วค่ะ 🎉\nทุกวัน 8 โมงเช้า จะส่งคำถาม 1 ข้อ${inGroup ? 'มาในกลุ่มนี้ ใครตอบก็ได้' : ''} ฝึกจับรูป AI ข้อความหลอก และข่าวปลอม\n\nอยากเล่นตอนนี้เลย พิมพ์ ${inGroup ? '@เช็กก่อนส่ง ' : ''}“ควิซ”\nไม่อยากรับแล้ว พิมพ์ ${inGroup ? '@เช็กก่อนส่ง ' : ''}“ยกเลิกควิซ”`)

export const unsubscribedMessage = () => text('หยุดส่งควิซรายวันแล้วค่ะ 🙏\nอยากกลับมาเล่น พิมพ์ “ควิซรายวัน” ได้ทุกเมื่อ')

export const quizUnavailableMessage = () => text('ตอนนี้ระบบควิซยังไม่พร้อม ลองใหม่อีกครั้งนะคะ 🙏')

/** Elder asked to link family: the code + where the child adds the family bot. */
/** The family bot's LINE ID (e.g. @934jyzbo) from its add-friend link. */
const familyBotId = (addUrl) => String(addUrl ?? '').match(/@[\w.-]+/)?.[0] ?? null

/**
 * One tap for the elder: "ส่งให้ลูกหลาน" opens LINE's share picker with a link that opens the family bot
 * with the code already typed, so the child only taps send. Share URIs must stay ≤ 1000 chars (Thai is 9 each).
 */
export function familyCodeMessage(code, addUrl) {
  const id = familyBotId(addUrl)
  if (!id) return text(`👨‍👩‍👧 รหัสครอบครัวของคุณคือ\n\n${code}\n\nส่งรหัสนี้ให้ลูกหลาน (ถามทีมงานเช็กก่อนส่งเรื่องบอทครอบครัว)\nรหัสใช้ได้ 24 ชั่วโมง`)
  const open = `https://line.me/R/oaMessage/${id}/?${code}`
  const share = `https://line.me/R/share?text=${encodeURIComponent(`ช่วยดูผลควิซจับโกงของฉันหน่อยนะ 🙏 กดลิงก์แล้วกดส่ง\n${open}`)}`
  return {
    type: 'flex',
    altText: `ส่งรหัสครอบครัว ${code} ให้ลูกหลาน`,
    contents: {
      type: 'bubble',
      body: {
        type: 'box', layout: 'vertical', spacing: 'md', contents: [
          text('👨‍👩‍👧 ให้ลูกหลานดูผลควิซ', { weight: 'bold', size: 'lg', color: NAVY }),
          text('1. กดปุ่มด้านล่าง\n2. เลือกลูกหลาน แล้วกดส่ง\n\nลูกหลานกดลิงก์ แล้วกด “ส่ง” อีกครั้ง ก็เสร็จ', { size: 'md' }),
          text('ลูกหลานจะเห็นผลทุกครั้งที่คุณตอบควิซ ไม่เห็นแชตหรือข้อความที่ส่งมาตรวจ', { size: 'sm', color: '#475467' }),
          text(`รหัส ${code} · ใช้ได้ 24 ชั่วโมง`, { size: 'xs', color: '#98A2B3' }),
        ],
      },
      footer: {
        type: 'box', layout: 'vertical', contents: [
          { type: 'button', style: 'primary', height: 'md', color: '#067647', action: { type: 'uri', label: '📤 ส่งให้ลูกหลาน', uri: share } },
        ],
      },
    },
  }
}
