// LINE message objects. Limits that matter: button/quick-reply label ≤ 20 chars,
// postback data ≤ 300 chars, flex text must never be empty.
const COLOR = { red: '#B42318', orange: '#B54708', grey: '#475467', green: '#067647' }
const BG = { red: '#FEF3F2', orange: '#FFFAEB', grey: '#F2F4F7', green: '#ECFDF3' }
const ICON = { red: '⛔', orange: '⚠️', grey: '❔', green: '✅' }
const NAVY = '#13294B'

const text = (t, extra = {}) => ({ type: 'text', text: t, wrap: true, ...extra })
const uriButton = (label, uri, style = 'secondary', color) => ({
  type: 'button', style, height: 'sm', ...(color && { color }), action: { type: 'uri', label, uri },
})

/** The user's message with suspicious words in red bold. */
function markedText(parts) {
  let left = 400
  const spans = []
  for (const p of parts) {
    if (left <= 0) break
    const t = p.text.slice(0, left)
    left -= t.length
    if (t) spans.push(p.hit ? { type: 'span', text: t, color: COLOR.red, weight: 'bold', decoration: 'underline' } : { type: 'span', text: t })
  }
  if (left <= 0) spans.push({ type: 'span', text: '…' })
  return { type: 'text', wrap: true, size: 'sm', contents: spans }
}

const heading = (t) => text(t, { weight: 'bold', size: 'sm', margin: 'lg', color: NAVY })

/** แหล่งที่มา: the fact-check the person picked, or what the result is based on when there is none. */
function sourceLines(v) {
  if (v.basis === 'source' && v.source) {
    return [`${v.source.sourceName}${v.source.date ? ` (${thaiDate(v.source.date)})` : ''}`, v.source.title?.trim()].filter(Boolean)
  }
  return [
    v.basis === 'ai' ? 'กฎจับกลโกง การตรวจลิงก์ และ AI ช่วยอ่านของเช็กก่อนส่ง' : 'กฎจับกลโกงและการตรวจลิงก์ของเช็กก่อนส่ง',
    'ยังไม่พบรายงานจากศูนย์ต่อต้านข่าวปลอม (AFNC) หรือ Cofact ที่ตรงกับเรื่องนี้',
  ]
}

export const DISCLAIMER = 'ผลนี้มาจากระบบอัตโนมัติ อาจผิดพลาดได้ ใช้ประกอบการตัดสินใจเท่านั้น เรื่องเงินให้โทรถามหน่วยงานเองด้วยเบอร์ทางการก่อนเสมอ'

/** Verdict card: ทำไม, คำที่น่าสงสัย, ตอนนี้ต้องทำอย่างไร, แหล่งที่มา, disclaimer. */
export function resultMessage(v, { parts, liffUrl }) {
  const danger = v.key === 'red' || v.key === 'orange'
  const marked = parts?.some((p) => p.hit)
  const body = [
    text('ทำไม', { weight: 'bold', size: 'sm', color: NAVY }),
    ...v.reasons.slice(0, 3).map((r) => text(`• ${r}`, { size: 'sm', color: '#334155' })),
    ...(marked ? [{ type: 'separator', margin: 'lg' }, heading('คำที่น่าสงสัย'), markedText(parts)] : []),
    { type: 'separator', margin: 'lg' },
    heading('ตอนนี้ต้องทำอย่างไร'),
    ...v.todo.map((t, i) => text(`${i + 1}. ${t}`, { size: 'sm' })),
    { type: 'separator', margin: 'lg' },
    heading('แหล่งที่มา'),
    ...sourceLines(v).map((t) => text(t, { size: 'xs', color: '#475467' })),
    text(`⚠️ ${DISCLAIMER}`, { size: 'xxs', color: '#98A2B3', margin: 'lg' }),
  ]
  const buttons = [
    ...(v.source ? [uriButton('ดูที่มา', v.source.url)] : []),
    ...(danger ? [uriButton('โทร 1441', 'tel:1441', 'primary', '#C4271B')] : []),
    uriButton('เปิดแอปเช็กก่อนส่ง', liffUrl, danger ? 'secondary' : 'primary', danger ? undefined : NAVY),
  ]
  return {
    type: 'flex',
    altText: `${ICON[v.key]} ${v.title}`,
    contents: {
      type: 'bubble',
      header: {
        type: 'box', layout: 'vertical', backgroundColor: BG[v.key], paddingAll: '16px',
        contents: [
          text(`ผลตรวจ: ${v.short}`, { size: 'xs', weight: 'bold', color: COLOR[v.key] }),
          text(`${ICON[v.key]} ${v.title}`, { size: 'lg', weight: 'bold', color: COLOR[v.key] }),
        ],
      },
      body: { type: 'box', layout: 'vertical', spacing: 'sm', contents: body },
      footer: { type: 'box', layout: 'vertical', spacing: 'sm', contents: buttons },
    },
    quickReply: feedbackQuickReply(v.key),
  }
}

// "Was this right?" under every result. Postback k=fb: v = verdict shown, y = 1 right / 0 wrong, c = wants to comment.
const feedbackAction = (label, data, displayText) => ({ type: 'action', action: { type: 'postback', label, data, displayText } })
const feedbackQuickReply = (key) => ({
  items: [
    feedbackAction('👍 ผลนี้ถูก', `k=fb&v=${key}&y=1`, '👍 ผลนี้ถูก'),
    feedbackAction('👎 ผลนี้ผิด', `k=fb&v=${key}&y=0`, '👎 ผลนี้ผิด'),
    feedbackAction('💬 บอกความเห็น', `k=fb&v=${key}&c=1`, '💬 อยากบอกความเห็น'),
  ],
})

export const COMMENT_PREFIX = 'ความเห็น'
const HOW_TO_COMMENT = `พิมพ์ “${COMMENT_PREFIX}” ตามด้วยสิ่งที่อยากบอก เช่น\n${COMMENT_PREFIX} ข้อความนี้เป็นของธนาคารจริง`
export const feedbackThanksMessage = (vote) =>
  text(vote === 0 ? `ขอบคุณค่ะ 🙏 จะนำไปปรับปรุงให้ตรวจแม่นขึ้น\nถ้าอยากบอกว่าผิดตรงไหน ${HOW_TO_COMMENT}` : 'ขอบคุณค่ะ 🙏 ดีใจที่ช่วยได้')
export const commentHowToMessage = () => text(`ยินดีรับฟังค่ะ 😊\n${HOW_TO_COMMENT}`)
export const commentThanksMessage = () => text('ได้รับความเห็นแล้ว ขอบคุณมากค่ะ 🙏')

const thaiDate = (iso) => {
  try {
    return new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return ''
  }
}

/** Ask which fact-check (if any) is about the same story. data = postback payload builder. */
export function pickMessages(matches, data) {
  const bubbles = matches.slice(0, 5).map((m) => ({
    type: 'bubble', size: 'kilo',
    body: {
      type: 'box', layout: 'vertical', spacing: 'sm',
      contents: [
        text([m.sourceName, thaiDate(m.date)].filter(Boolean).join(' · '), { size: 'xxs', color: '#64748B' }),
        text(m.title.trim() || 'ไม่มีหัวข้อ', { size: 'sm', weight: 'bold', maxLines: 5 }),
      ],
    },
    footer: {
      type: 'box', layout: 'vertical',
      contents: [{ type: 'button', style: 'primary', height: 'sm', color: NAVY, action: { type: 'postback', label: 'ใช่ เรื่องนี้', data: data(m), displayText: 'ใช่ เรื่องนี้' } }],
    },
  }))
  const none = data(null)
  return [
    text('เจอเรื่องที่คล้ายกัน 🔎\nเรื่องไหนตรงกับข้อความของคุณ? เลื่อนดูแล้วกด “ใช่ เรื่องนี้”'),
    {
      type: 'flex', altText: 'เรื่องไหนตรงกับข้อความของคุณ?',
      contents: { type: 'carousel', contents: bubbles },
      quickReply: { items: [{ type: 'action', action: { type: 'postback', label: 'ไม่ตรงเลย', data: none, displayText: 'ไม่ตรงกับเรื่องไหนเลย' } }] },
    },
  ]
}

export const welcomeMessages = (liffUrl) => [
  text('สวัสดีค่ะ 🙏 ยินดีต้อนรับสู่ “เช็กก่อนส่ง”\n\nได้ข้อความแปลก ๆ มา? กด “ส่งต่อ” มาที่แชตนี้ได้เลย\n💬 ข้อความหรือลิงก์\n📷 รูปแคปหน้าจอ เช่น SMS หรือโพสต์ข่าว\n🎙️ ข้อความเสียง\nแล้วจะตอบให้ว่าน่าเชื่อหรือเป็นกลโกง พร้อมบอกว่าควรทำอะไรต่อ\n\n👨‍👩‍👧 เชิญเข้ากลุ่มครอบครัวได้ด้วย\n\nถูกหลอกโอนเงิน โทร 1441 ได้ตลอด 24 ชั่วโมง'),
  {
    type: 'template', altText: 'เปิดแอปเช็กก่อนส่ง',
    template: {
      type: 'buttons', text: 'หรือเปิดแอปเพื่อเรียนรู้และฝึกจับโกง',
      actions: [
        { type: 'uri', label: 'เปิดแอปเช็กก่อนส่ง', uri: liffUrl },
        { type: 'uri', label: 'รู้ทัน AI และสื่อปลอม', uri: `${liffUrl}?tab=learn` },
        { type: 'uri', label: 'ฝึกจับโกง 5 ข้อ', uri: `${liffUrl}?tab=quiz` },
      ],
    },
  },
]

export const mediaMessages = (liffUrl) => [
  {
    type: 'template', altText: 'รูป คลิป หรือเสียง ตรวจอัตโนมัติไม่ได้',
    template: {
      type: 'buttons',
      text: 'รูปนี้ไม่มีข้อความให้ตรวจ\nถ้าสงสัยว่าเป็นรูปปลอมหรือรูป AI ระบบฟันธงให้ไม่ได้ เพราะของปลอมสมัยนี้เนียนมาก กดดูวิธีเช็กว่ารูปมาจากไหน',
      actions: [{ type: 'uri', label: 'วิธีเช็กรูป/คลิป AI', uri: `${liffUrl}?tab=media` }],
    },
  },
]

export const askTextMessage = () => text('ส่งเป็นข้อความหรือลิงก์มาได้เลยค่ะ 😊 กดค้างที่ข้อความแปลก ๆ แล้วเลือก “ส่งต่อ” มาที่แชตนี้')

const GROUP_HOWTO =
  '📷 รูป: กดค้างที่รูป → “ตอบกลับ” → พิมพ์ @เช็กก่อนส่ง\n' +
  '💬 ข้อความ: พิมพ์ @เช็กก่อนส่ง แล้ววางข้อความที่สงสัยต่อท้าย'

export const groupWelcomeMessage = () =>
  text(`สวัสดีทุกคนค่ะ 🙏 “เช็กก่อนส่ง” มาช่วยดูข่าวและข้อความแปลก ๆ ในกลุ่มนี้\n\nวิธีใช้\n${GROUP_HOWTO}\n\n🧠 อยากได้ควิซจับโกงทุกเช้า 8 โมง พิมพ์ @เช็กก่อนส่ง ควิซรายวัน\n\nบอทจะตอบเฉพาะเมื่อถูกแท็ก และไม่อ่านรูปหรือข้อความอื่นในกลุ่ม`)

export const groupHowToMessage = () => text(`วิธีให้ช่วยตรวจในกลุ่ม 😊\n${GROUP_HOWTO}`)

export const quotedTextHowToMessage = () =>
  text('ข้อความที่ตอบกลับ บอทอ่านไม่ได้ค่ะ 🙏 ให้คัดลอกข้อความนั้น แล้วพิมพ์ @เช็กก่อนส่ง วางต่อท้ายในข้อความเดียวกัน\n\n(ถ้าเป็นรูป กด “ตอบกลับ” ที่รูปแล้วแท็กบอทได้เลย)')

/** Show what we read from the screenshot, so people can see the check is about the right text. */
export const voiceReadMessage = (t) => {
  const short = t.length > 300 ? `${t.slice(0, 300)}…` : t
  return text(`🎙️ ฟังจากเสียงได้ว่า:\n“${short}”\n\n(ถ้าฟังผิด พิมพ์ข้อความมาแทนได้เลย)`)
}

export const voiceUnclearMessage = () =>
  text('🎙️ ฟังเสียงนี้ไม่ชัด หรือไม่มีคำพูด\nลองพิมพ์ข้อความ หรือส่งรูปหน้าจอแทนได้ไหมคะ')

export const aiImageMessage = (score) =>
  text(`🤖 รูปนี้น่าจะสร้างด้วย AI (ระบบตรวจรูปมั่นใจ ${Math.round(score * 100)}%)\nอย่าเชื่อว่าเป็นเหตุการณ์จริง และอย่าส่งต่อ`)

export const faceSwapMessage = (score) =>
  text(`🎭 หน้าคนในรูปนี้น่าจะถูกเปลี่ยนด้วย AI (deepfake) ระบบตรวจมั่นใจ ${Math.round(score * 100)}%\nอย่าเชื่อว่าคนนี้พูดหรือทำแบบนั้นจริง และอย่าส่งต่อ`)

export const notAiImageMessage = () =>
  text('🔍 ตรวจแล้ว ไม่พบร่องรอยว่ารูปนี้ทำด้วย AI\nแต่ไม่ได้แปลว่าเรื่องในรูปเป็นเรื่องจริง เครื่องตรวจพลาดได้')

/** Videos can't be checked in chat (the server can't take frames out of a clip); the app can. */
export const videoMessages = (liffUrl) => [
  {
    type: 'template', altText: 'ตรวจคลิปในแอป',
    template: {
      type: 'buttons',
      text: 'คลิปตรวจในแชตไม่ได้ กดปุ่มด้านล่าง แล้วเลือกคลิปจากเครื่อง ระบบจะดูว่าคลิปทำด้วย AI ไหม',
      actions: [{ type: 'uri', label: 'ตรวจคลิปในแอป', uri: `${liffUrl}?tab=media` }],
    },
  },
]

export const imageReadMessage = (t) => {
  const short = t.length > 300 ? `${t.slice(0, 300)}…` : t
  return text(`📷 อ่านจากรูปได้ว่า:\n“${short}”`)
}
