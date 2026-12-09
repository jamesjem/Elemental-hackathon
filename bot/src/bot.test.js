import { afterEach, describe, expect, it, vi } from 'vitest'
import worker, { answerFeedback, answerPick, checkImage, checkQuoted, checkText, typedComment } from './index.js'
import { cleanFeedback } from './feedback.js'
import { cleanVisit } from './visits.js'
import { verifySignature } from './line.js'

const LIFF = 'https://liff.line.me/test'
const SECRET = 'test-secret'

async function sign(body) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body)))
  return btoa(String.fromCharCode(...mac))
}

// Every flex/text node must respect LINE's hard limits or the whole reply is rejected.
function checkLineLimits(node) {
  if (Array.isArray(node)) return node.forEach(checkLineLimits)
  if (!node || typeof node !== 'object') return
  if (node.type === 'text' && !node.contents) expect(node.text, 'empty flex text').toBeTruthy()
  if (node.action?.label) expect([...node.action.label].length).toBeLessThanOrEqual(20)
  if (node.action?.data) expect(node.action.data.length).toBeLessThanOrEqual(300)
  if (node.altText) expect(node.altText.length).toBeLessThanOrEqual(400)
  if (node.type === 'buttons') expect(node.text.length).toBeLessThanOrEqual(160)
  if (node.type === 'text' && typeof node.text === 'string' && !node.contents && !node.size) expect(node.text.length).toBeLessThanOrEqual(5000)
  Object.values(node).forEach(checkLineLimits)
}

afterEach(() => vi.unstubAllGlobals())

describe('signature', () => {
  it('accepts a correct signature and rejects a wrong one', async () => {
    const body = '{"events":[]}'
    expect(await verifySignature(body, await sign(body), SECRET)).toBe(true)
    expect(await verifySignature(body, await sign(body + ' '), SECRET)).toBe(false)
    expect(await verifySignature(body, null, SECRET)).toBe(false)
  })

  it('webhook refuses unsigned requests', async () => {
    const res = await worker.fetch(new Request('https://x/', { method: 'POST', body: '{}' }), { LINE_CHANNEL_SECRET: SECRET }, { waitUntil() {} })
    expect(res.status).toBe(401)
  })
})

describe('checking a forwarded message', () => {
  it('a fake AOC message gets a red card with highlighted words, without searching', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const msgs = await checkText('ศูนย์ AOC 1441 แจ้งบัญชีพัวพันฟอกเงิน แอดไลน์ @aoc-police แล้วโอนเงินด่วน', LIFF)
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(msgs).toHaveLength(1)
    expect(msgs[0].altText).toContain('อันตราย')
    const json = JSON.stringify(msgs[0])
    expect(json).toContain('"decoration":"underline"')
    expect(json).toContain('tel:1441')
    for (const h of ['ทำไม', 'ตอนนี้ต้องทำอย่างไร', 'แหล่งที่มา', 'อาจผิดพลาดได้']) expect(json).toContain(h)
    checkLineLimits(msgs)
  })

  it('found fact-checks are offered as a carousel to confirm', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (String(url).includes('cofact')) {
        return Response.json({ data: { ListArticles: { edges: [{ node: { id: 'Ab-9_x', text: 'น้ำมะนาวรักษามะเร็ง', createdAt: '2024-01-01', articleReplies: [{ reply: { type: 'RUMOR', text: 'ไม่จริง' } }] } }] } } })
      }
      return Response.json([])
    }))
    const msgs = await checkText('ดื่มน้ำมะนาวทุกวันรักษามะเร็งได้', LIFF)
    expect(msgs[1].contents.type).toBe('carousel')
    checkLineLimits(msgs)

    const pick = msgs[1].contents.contents[0].footer.contents[0].action.data
    const [card] = answerPick(pick, LIFF)
    expect(card.altText).toContain('ข่าวปลอม')
    expect(JSON.stringify(card)).toContain('https://cofact.org/article/Ab-9_x')
    checkLineLimits(card)

    const none = msgs[1].quickReply.items[0].action.data
    expect(answerPick(none, LIFF)[0].altText).toContain('ยังไม่มีใครยืนยัน')
  })

  it('search failure still answers (grey, never green)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('down') }))
    const msgs = await checkText('พรุ่งนี้ฝนตกหนักทั่วกรุงเทพ', LIFF)
    expect(msgs[0].altText).toContain('ยังไม่มีใครยืนยัน')
    checkLineLimits(msgs)
  })
})

describe('webhook flow', () => {
  it('replies to a signed text event in the background', async () => {
    const calls = []
    vi.stubGlobal('fetch', vi.fn(async (url, init) => {
      calls.push({ url: String(url), body: init?.body && JSON.parse(init.body) })
      return new Response('{}')
    }))
    const body = JSON.stringify({ events: [{ type: 'message', replyToken: 'rt', source: { type: 'user', userId: 'U1' }, message: { type: 'text', text: 'ขอรหัส OTP ด่วน' } }] })
    const waits = []
    const res = await worker.fetch(
      new Request('https://x/', { method: 'POST', body, headers: { 'x-line-signature': await sign(body) } }),
      { LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 'tok', LIFF_URL: LIFF },
      { waitUntil: (p) => waits.push(p) },
    )
    expect(res.status).toBe(200)
    await Promise.all(waits)
    const replyCall = calls.find((c) => c.url.endsWith('/message/reply'))
    expect(replyCall.body.replyToken).toBe('rt')
    expect(replyCall.body.messages[0].altText).toContain('อันตราย')
  })

  it('in a group, checks the text when the bot is tagged', async () => {
    const calls = []
    vi.stubGlobal('fetch', vi.fn(async (url, init) => {
      calls.push({ url: String(url), body: init?.body && JSON.parse(init.body) })
      return new Response('{}')
    }))
    const text = '@เช็กก่อนส่ง ขอรหัส OTP ด่วน'
    const body = JSON.stringify({ events: [{ type: 'message', replyToken: 'rt', source: { type: 'group', groupId: 'G' }, message: { type: 'text', text, mention: { mentionees: [{ index: 0, length: 12, isSelf: true }] } } }] })
    const waits = []
    await worker.fetch(new Request('https://x/', { method: 'POST', body, headers: { 'x-line-signature': await sign(body) } }), { LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 't', LIFF_URL: LIFF }, { waitUntil: (p) => waits.push(p) })
    await Promise.all(waits)
    expect(calls.some((c) => c.url.includes('loading'))).toBe(false) // loading animation is 1:1 only
    const r = calls.find((c) => c.url.endsWith('/message/reply'))
    expect(r.body.messages[0].altText).toContain('อันตราย')
  })

  it('ignores untagged group messages', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const body = JSON.stringify({ events: [{ type: 'message', replyToken: 'rt', source: { type: 'group', groupId: 'G' }, message: { type: 'text', text: 'สวัสดี' } }] })
    const waits = []
    await worker.fetch(new Request('https://x/', { method: 'POST', body, headers: { 'x-line-signature': await sign(body) } }), { LINE_CHANNEL_SECRET: SECRET }, { waitUntil: (p) => waits.push(p) })
    await Promise.all(waits)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe('screenshots', () => {
  const event = { source: { type: 'user', userId: 'U1' }, message: { id: 'm1', type: 'image' } }
  const lineFetch = () =>
    vi.fn(async (url) => {
      if (String(url).includes('/content')) return new Response(new Uint8Array([1, 2, 3]))
      if (String(url).includes('cofact') || String(url).includes('antifakenews')) return Response.json(String(url).includes('cofact') ? { data: { ListArticles: { edges: [] } } } : [])
      return new Response('{}')
    })

  it('reads the text in a screenshot and checks it', async () => {
    vi.stubGlobal('fetch', lineFetch())
    const ai = { run: vi.fn(async () => ({ response: 'ธนาคารแจ้ง กรุณาแจ้งรหัส OTP ด่วน' })) }
    const msgs = await checkImage({ AI: ai, LINE_CHANNEL_ACCESS_TOKEN: 't' }, event, LIFF)
    expect(ai.run.mock.calls[0][1].messages[0].content[1].image_url.url).toMatch(/^data:image\/jpeg;base64,/)
    expect(msgs[0].text).toContain('อ่านจากรูปได้ว่า')
    expect(msgs[1].altText).toContain('อันตราย')
    checkLineLimits(msgs)
  })

  it('a photo with no text gets the media guide', async () => {
    vi.stubGlobal('fetch', lineFetch())
    const msgs = await checkImage({ AI: { run: async () => ({ response: 'NO_TEXT' }) }, LINE_CHANNEL_ACCESS_TOKEN: 't' }, event, LIFF)
    expect(msgs[0].template.actions[0].uri).toContain('tab=media')
    checkLineLimits(msgs)
  })

  it('flags a picture Sightengine scores as AI, even with no text', async () => {
    const f = lineFetch()
    vi.stubGlobal('fetch', vi.fn(async (url, init) => (String(url).includes('sightengine') ? Response.json({ status: 'success', type: { ai_generated: 0.97 } }) : f(url, init))))
    const env = { AI: { run: async () => ({ response: 'NO_TEXT' }) }, LINE_CHANNEL_ACCESS_TOKEN: 't', SIGHTENGINE_USER: 'u', SIGHTENGINE_SECRET: 's' }
    const msgs = await checkImage(env, event, LIFF)
    expect(msgs[0].text).toContain('น่าจะสร้างด้วย AI')
    expect(msgs[0].text).toContain('97%')
    expect(msgs[1].template.actions[0].uri).toContain('tab=media')
    checkLineLimits(msgs)
  })

  it('flags a face swap on a real-looking photo', async () => {
    const f = lineFetch()
    vi.stubGlobal('fetch', vi.fn(async (url, init) => (String(url).includes('sightengine') ? Response.json({ status: 'success', type: { ai_generated: 0.1, deepfake: 0.93 } }) : f(url, init))))
    const env = { AI: { run: async () => ({ response: 'NO_TEXT' }) }, LINE_CHANNEL_ACCESS_TOKEN: 't', SIGHTENGINE_USER: 'u', SIGHTENGINE_SECRET: 's' }
    const msgs = await checkImage(env, event, LIFF)
    expect(msgs[0].text).toContain('deepfake')
    expect(msgs[0].text).toContain('93%')
  })

  it('if the plan refuses face-swap detection, still checks "made by AI"', async () => {
    const f = lineFetch()
    const models = []
    vi.stubGlobal('fetch', vi.fn(async (url, init) => {
      if (!String(url).includes('sightengine')) return f(url, init)
      models.push(init.body.get('models'))
      return init.body.get('models').includes('deepfake')
        ? Response.json({ status: 'failure', error: { message: 'model not available on plan' } })
        : Response.json({ status: 'success', type: { ai_generated: 0.97 } })
    }))
    const env = { AI: { run: async () => ({ response: 'NO_TEXT' }) }, LINE_CHANNEL_ACCESS_TOKEN: 't', SIGHTENGINE_USER: 'u', SIGHTENGINE_SECRET: 's' }
    const msgs = await checkImage(env, event, LIFF)
    expect(models).toEqual(['genai,deepfake', 'genai'])
    expect(msgs[0].text).toContain('น่าจะสร้างด้วย AI')
  })

  it('a low AI score says no AI was found, never "real"', async () => {
    const f = lineFetch()
    vi.stubGlobal('fetch', vi.fn(async (url, init) => (String(url).includes('sightengine') ? Response.json({ status: 'success', type: { ai_generated: 0.3 } }) : f(url, init))))
    const env = { AI: { run: async () => ({ response: 'NO_TEXT' }) }, LINE_CHANNEL_ACCESS_TOKEN: 't', SIGHTENGINE_USER: 'u', SIGHTENGINE_SECRET: 's' }
    const msgs = await checkImage(env, event, LIFF)
    expect(msgs[0].text).toContain('ไม่พบร่องรอย')
    expect(msgs.map((m) => m.text ?? m.template.text).join(' ')).not.toMatch(/ภาพจริง|รูปจริง/)
    expect(msgs[1].type).toBe('template')
  })

  it('without Sightengine keys it never calls the service', async () => {
    const f = vi.fn(lineFetch())
    vi.stubGlobal('fetch', f)
    await checkImage({ AI: { run: async () => ({ response: 'NO_TEXT' }) }, LINE_CHANNEL_ACCESS_TOKEN: 't' }, event, LIFF)
    expect(f.mock.calls.some(([u]) => String(u).includes('sightengine'))).toBe(false)
  })

  it('an AI failure still answers with the guide', async () => {
    vi.stubGlobal('fetch', lineFetch())
    const msgs = await checkImage({ AI: { run: async () => { throw new Error('quota') } }, LINE_CHANNEL_ACCESS_TOKEN: 't' }, event, LIFF)
    expect(msgs[0].type).toBe('template')
  })
})

describe('group: reply to a picture and tag the bot', () => {
  it('checks the quoted picture', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => (String(url).includes('/content') ? new Response(new Uint8Array([1])) : new Response('{}'))))
    const msgs = await checkQuoted({ AI: { run: async () => ({ response: 'ธนาคารแจ้ง กรุณาแจ้งรหัส OTP ด่วน เพื่อรับเงินคืน' }) }, LINE_CHANNEL_ACCESS_TOKEN: 't' }, 'q1', LIFF)
    expect(msgs[0].text).toContain('อ่านจากรูปได้ว่า')
    expect(msgs[1].altText).toContain('อันตราย')
  })

  it('quoting a text message explains how to paste it instead', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('not found', { status: 404 })))
    const msgs = await checkQuoted({ AI: { run: vi.fn() }, LINE_CHANNEL_ACCESS_TOKEN: 't' }, 'q1', LIFF)
    expect(msgs[0].text).toContain('คัดลอกข้อความ')
  })

  it('webhook: tag with no text but a quote goes to the quoted picture', async () => {
    const urls = []
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      urls.push(String(url))
      return String(url).includes('/content') ? new Response(new Uint8Array([1])) : new Response('{}')
    }))
    const body = JSON.stringify({ events: [{ type: 'message', replyToken: 'rt', source: { type: 'group', groupId: 'G' }, message: { type: 'text', text: '@เช็กก่อนส่ง', quotedMessageId: 'img9', mention: { mentionees: [{ index: 0, length: 12, isSelf: true }] } } }] })
    const waits = []
    await worker.fetch(new Request('https://x/', { method: 'POST', body, headers: { 'x-line-signature': await sign(body) } }), { LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 't', LIFF_URL: LIFF, AI: { run: async () => ({ response: 'NO_TEXT' }) } }, { waitUntil: (p) => waits.push(p) })
    await Promise.all(waits)
    expect(urls.some((u) => u.includes('/message/img9/content'))).toBe(true)
  })
})

import { readImageText } from './ocr.js'

describe('reading pictures', () => {
  const ai = (response) => ({ run: async () => ({ response }) })
  it('ignores descriptions, watermarks and NO_TEXT', async () => {
    expect(await readImageText(ai('The image shows a young woman with long hair smiling at the camera'), new Uint8Array([1]))).toBe('')
    expect(await readImageText(ai('ภาพนี้แสดงผู้หญิงผมยาวกำลังยิ้มอยู่ในสวนดอกไม้'), new Uint8Array([1]))).toBe('')
    expect(await readImageText(ai('AI generated'), new Uint8Array([1]))).toBe('')
    expect(await readImageText(ai('NO_TEXT'), new Uint8Array([1]))).toBe('')
  })
  it('keeps real screenshot text', async () => {
    const t = 'การไฟฟ้าแจ้ง ค่าไฟค้างชำระ กรุณาชำระด่วนที่ pea-billpay.xyz'
    expect(await readImageText(ai(t), new Uint8Array([1]))).toBe(t)
  })
})

import { checkVoice } from './index.js'

const noSearch = () =>
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    if (String(url).includes('cofact')) return Response.json({ data: { ListArticles: { edges: [] } } })
    if (String(url).includes('line.me')) return new Response(new Uint8Array([1, 2, 3]))
    return Response.json([])
  }))
const aiSays = (json) => ({ run: vi.fn(async (model) => (model.includes('whisper') ? { text: json } : { response: json })) })

describe('AI reading', () => {
  it('a shopping scam the rules only half-catch becomes red with fitting advice', async () => {
    noSearch()
    const env = { AI: aiSays({ risk: 'high', type: 'shopping', reasons: ['ให้โอนมัดจำก่อน'] }) }
    const msgs = await checkText('ขายไอโฟนมือสอง 8,900 ทักไลน์ส่วนตัว ไม่ต้องสั่งผ่านแอป', LIFF, env)
    const json = JSON.stringify(msgs)
    expect(msgs[0].altText).toContain('อันตราย')
    expect(json).toContain('คล้ายกลโกงซื้อขายออนไลน์')
    expect(json).toContain('blacklistseller.com')
    checkLineLimits(msgs)
  })

  it('AI alone saying low never makes anything green', async () => {
    noSearch()
    const msgs = await checkText('ข่าวนี้จริงไหม มีคนบอกว่าพรุ่งนี้ฝนตก', LIFF, { AI: aiSays({ risk: 'low', type: 'none', reasons: [] }) })
    expect(msgs[0].altText).not.toContain('ยืนยันว่าจริง')
  })

  it('health misinformation tops out at orange', async () => {
    noSearch()
    const msgs = await checkText('ดื่มน้ำมะพร้าวรักษาเบาหวาน ส่งต่อให้คนที่คุณรัก', LIFF, { AI: aiSays({ risk: 'high', type: 'health_misinfo', reasons: ['อ้างรักษาเบาหวาน'] }) })
    expect(msgs[0].altText).toContain('น่าสงสัย')
    expect(JSON.stringify(msgs)).toContain('ถามหมอ')
  })

  it('a broken or failing AI is ignored', async () => {
    noSearch()
    const bad = { run: vi.fn(async () => ({ response: 'not json at all' })) }
    expect((await checkText('สวัสดีตอนเช้า', LIFF, { AI: bad }))[0].altText).toContain('ยังไม่มีใครยืนยัน')
    const boom = { run: vi.fn(async () => { throw new Error('quota') }) }
    expect((await checkText('สวัสดีตอนเช้า', LIFF, { AI: boom }))[0].altText).toContain('ยังไม่มีใครยืนยัน')
  })

  it('reasons in other scripts are dropped', async () => {
    const { parseAiReply } = await import('../../web/src/lib/ai.js')
    expect(parseAiReply('{"risk":"high","type":"false_alert","reasons":["แจ้งเตือน恐吓","ส่งต่อให้คนรัก"]}').reasons).toEqual(['ส่งต่อให้คนรัก'])
    expect(parseAiReply('{"risk":"maybe"}')).toBeNull()
  })
})

describe('voice messages', () => {
  const ev = (duration = 5000) => ({ type: 'message', replyToken: 'r', source: { type: 'user', userId: 'U1' }, message: { type: 'audio', id: 'm1', duration } })

  it('transcribes and checks what was said', async () => {
    noSearch()
    const env = { LINE_CHANNEL_ACCESS_TOKEN: 't', AI: { run: vi.fn(async (model) => (model.includes('whisper') ? { text: 'แม่ ผมเปลี่ยนไลน์ใหม่ ขอยืมเงินด่วนโอนเข้าบัญชีเพื่อน' } : { response: '{"risk":"high","type":"impersonation_family","reasons":[]}' })) } }
    const msgs = await checkVoice(env, ev(), LIFF)
    expect(msgs[0].text).toContain('ฟังจากเสียงได้ว่า')
    expect(msgs[1].altText).toContain('อันตราย')
    checkLineLimits(msgs)
  })

  it('unclear audio asks for text instead', async () => {
    noSearch()
    const msgs = await checkVoice({ LINE_CHANNEL_ACCESS_TOKEN: 't', AI: aiSays('') }, ev(), LIFF)
    expect(msgs[0].text).toContain('ไม่ชัด')
  })
})

describe('web app endpoint', () => {
  const call = (origin, body = { text: 'ลงทุนกำไร 300% ใน 7 วัน' }) =>
    worker.fetch(new Request('https://x/api/analyze', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) }), { AI: aiSays({ risk: 'high', type: 'investment', reasons: ['กำไรเกินจริง'] }) }, { waitUntil() {} })

  it('answers our own site', async () => {
    const res = await call('https://jamesjem.github.io')
    expect(res.headers.get('access-control-allow-origin')).toBe('https://jamesjem.github.io')
    expect((await res.json()).ai.type).toBe('investment')
  })

  it('refuses other sites and respects the rate limit', async () => {
    expect((await call('https://evil.example')).status).toBe(403)
    const res = await worker.fetch(new Request('https://x/api/analyze', { method: 'POST', headers: { origin: 'https://jamesjem.github.io' }, body: '{"text":"x"}' }), { AI: aiSays({}), AI_LIMIT: { limit: async () => ({ success: false }) } }, {})
    expect(res.status).toBe(429)
  })
})

describe('postback keeps the AI type', () => {
  it('picking a fact-check still gives advice for the kind of trick', () => {
    const msgs = answerPick('k=pick&r=off-app&a=high.shopping', LIFF)
    expect(JSON.stringify(msgs)).toContain('blacklistseller.com')
  })
})

describe('voice transcript filter', () => {
  it('keeps clean Thai, drops mixed-script gibberish', async () => {
    const { clearThai } = await import('./analyze.js')
    expect(clearThai('แม่ ผมเปลี่ยนไลน์ใหม่ ขอยืมเงินด่วน')).toBeTruthy()
    expect(clearThai('ฉันจะ่าหลาอย between these young people แต่ Esa is it隊ดา')).toBe('')
    expect(clearThai('ก็ตล่อเลย Rus para ixon열 ançaกตล trad define')).toBe('')
  })
})

describe('rich menu how-to button', () => {
  it('"วิธีใช้" gets the welcome guide, not a check', async () => {
    const sent = []
    vi.stubGlobal('fetch', vi.fn(async (url, init) => { if (String(url).includes('/reply')) sent.push(JSON.parse(init.body)); return Response.json({}) }))
    const body = JSON.stringify({ events: [{ type: 'message', replyToken: 'r', source: { type: 'user', userId: 'U' }, message: { type: 'text', id: '1', text: 'วิธีใช้' } }] })
    let job
    await worker.fetch(new Request('https://x/', { method: 'POST', body, headers: { 'x-line-signature': await sign(body) } }), { LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 't', LIFF_URL: LIFF }, { waitUntil: (p) => (job = p) })
    await job
    expect(JSON.stringify(sent)).toContain('ยินดีต้อนรับ')
  })
})

describe('web /api/image', () => {
  const origin = 'https://jamesjem.github.io'
  const keys = { SIGHTENGINE_USER: 'u', SIGHTENGINE_SECRET: 's' }
  it('returns the AI score for a picture from the web app', async () => {
    const f = vi.fn(async () => Response.json({ status: 'success', type: { ai_generated: 0.95 } }))
    vi.stubGlobal('fetch', f)
    const res = await worker.fetch(new Request('https://x/api/image', { method: 'POST', headers: { origin }, body: new Uint8Array([1, 2, 3]) }), keys, {})
    expect(res.headers.get('access-control-allow-origin')).toBe(origin)
    expect(await res.json()).toEqual({ genai: { score: 0.95, likely: true, faceSwapScore: null, faceSwap: false } })
    const form = f.mock.calls[0][1].body
    expect(form.get('models')).toBe('genai,deepfake')
  })

  it('refuses other sites and empty bodies', async () => {
    vi.stubGlobal('fetch', vi.fn())
    expect((await worker.fetch(new Request('https://x/api/image', { method: 'POST', headers: { origin: 'https://evil.example' }, body: 'x' }), keys, {})).status).toBe(403)
    expect((await worker.fetch(new Request('https://x/api/image', { method: 'POST', headers: { origin } }), keys, {})).status).toBe(400)
  })
})

describe('video in chat', () => {
  it('points to the app to check the clip', async () => {
    const fetchSpy = vi.fn(async () => new Response('{}'))
    vi.stubGlobal('fetch', fetchSpy)
    const body = JSON.stringify({ events: [{ type: 'message', replyToken: 'rt', source: { type: 'user', userId: 'U1' }, message: { id: 'v1', type: 'video' } }] })
    const waits = []
    await worker.fetch(new Request('https://x/', { method: 'POST', body, headers: { 'x-line-signature': await sign(body) } }), { LINE_CHANNEL_SECRET: SECRET, LIFF_URL: LIFF }, { waitUntil: (p) => waits.push(p) })
    await Promise.all(waits)
    const sent = JSON.parse(fetchSpy.mock.calls.find(([u]) => String(u).includes('/reply'))[1].body)
    expect(sent.messages[0].template.text).toContain('คลิป')
    expect(sent.messages[0].template.actions[0].uri).toBe(`${LIFF}?tab=media`)
  })
})

describe('feedback', () => {
  // A fake D1 that keeps the rows it was given.
  const fakeDb = () => {
    const rows = []
    return { rows, prepare: () => ({ bind: (...v) => ({ run: async () => rows.push(v) }) }) }
  }

  it('every result asks whether it was right, within LINE limits', async () => {
    const [card] = await checkText('บัญชีของท่านถูกระงับ กรุณายืนยันตัวตนที่ http://kbank-th.top', LIFF)
    expect(card.quickReply.items.map((i) => i.action.data)).toEqual(['k=fb&v=red&y=1', 'k=fb&v=red&y=0', 'k=fb&v=red&c=1'])
    checkLineLimits(card)
  })

  it('a vote is saved with the verdict only, and a wrong vote invites a comment', async () => {
    const DB = fakeDb()
    const [msg] = await answerFeedback({ DB }, 'k=fb&v=red&y=0')
    expect(msg.text).toContain('ความเห็น')
    expect(DB.rows[0].slice(1)).toEqual(['line', 'red', 0, null])
  })

  it('"ความเห็น …" typed in chat is saved as a comment, not checked', async () => {
    const DB = fakeDb()
    const sent = []
    vi.stubGlobal('fetch', vi.fn(async (url, init) => { if (String(url).includes('/reply')) sent.push(JSON.parse(init.body)); return Response.json({}) }))
    const body = JSON.stringify({ events: [{ type: 'message', replyToken: 'r', source: { type: 'user', userId: 'U' }, message: { type: 'text', id: '1', text: 'ความเห็น: อันนี้เป็น SMS จริงของธนาคาร' } }] })
    let job
    await worker.fetch(new Request('https://x/', { method: 'POST', body, headers: { 'x-line-signature': await sign(body) } }), { LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 't', LIFF_URL: LIFF, DB }, { waitUntil: (p) => (job = p) })
    await job
    expect(DB.rows[0].slice(1)).toEqual(['line', null, null, 'อันนี้เป็น SMS จริงของธนาคาร'])
    expect(JSON.stringify(sent)).toContain('ได้รับความเห็นแล้ว')
  })

  it('only a separate "ความเห็น" word starts a comment', () => {
    expect(typedComment('ความเห็นของแพทย์: ดื่มน้ำมะนาวรักษามะเร็ง')).toBeNull()
    expect(typedComment('feedback too slow')).toBe('too slow')
  })

  it('drops bad values and empty feedback', () => {
    expect(cleanFeedback({ channel: 'web', verdict: 'purple', vote: 5, comment: '  ' })).toBeNull()
    expect(cleanFeedback({ channel: 'x', verdict: 'green', vote: 1, comment: 'ก'.repeat(900) })).toEqual({ channel: 'line', verdict: 'green', vote: 1, comment: 'ก'.repeat(500) })
  })

  it('web /api/feedback saves from our site only', async () => {
    const DB = fakeDb()
    const call = (origin, body) =>
      worker.fetch(new Request('https://x/api/feedback', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) }), { DB }, {})
    const res = await call('https://jamesjem.github.io', { verdict: 'orange', vote: 0, comment: 'จริง ๆ เป็นข่าวจริง', text: 'not stored' })
    expect(await res.json()).toEqual({ saved: true })
    expect(DB.rows[0].slice(1)).toEqual(['web', 'orange', 0, 'จริง ๆ เป็นข่าวจริง'])
    expect((await call('https://evil.example', { vote: 1 })).status).toBe(403)
    expect((await call('https://jamesjem.github.io', {})).status).toBe(400)
  })
})

describe('commands', async () => {
  const { commandOf, commandMessages } = await import('./commands.js')

  it('short requests get a link instead of a check', () => {
    expect(commandOf('ขอ webapp หน่อย')).toBe('app')
    expect(commandOf('ขอเว็บแอปหน่อยครับ')).toBe('app')
    expect(commandOf('เปิดแอป')).toBe('app')
    expect(commandOf('ลิงก์แอปอยู่ไหนคะ?')).toBe('app')
    expect(commandOf('รู้ทัน AI')).toBe('learn')
    expect(commandOf('ฝึกจับโกงหน่อย')).toBe('quiz')
    expect(commandOf('ขอแอปเตือนเว็บหลอก')).toBe('android')
    expect(commandOf('วิธีใช้')).toBe('help')
    expect(commandOf('help?')).toBe('help')
  })

  it('messages that only mention an app or website are still checked', () => {
    for (const t of [
      'เปิดแอปธนาคารเพื่อยืนยันตัวตน',
      'กรุณาเข้าเว็บ kbank-th.top',
      'ดาวน์โหลดแอปนี้รับเงิน 500',
      'ขอเงินหน่อย',
      'แอปเงินกู้ อนุมัติไว ไม่เช็กบูโร',
      'ข่าวนี้จริงไหม',
    ]) expect(commandOf(t), t).toBeNull()
  })

  it('replies fit LINE limits', () => {
    for (const k of ['app', 'learn', 'quiz', 'android']) checkLineLimits(commandMessages(k, LIFF))
  })

  it('tagging the bot in a group with "ขอ webapp หน่อย" sends the app link, not fact-check choices', async () => {
    const sent = []
    vi.stubGlobal('fetch', vi.fn(async (url, init) => { if (String(url).includes('/reply')) sent.push(JSON.parse(init.body)); return Response.json({}) }))
    const body = JSON.stringify({ events: [{ type: 'message', replyToken: 'r', source: { type: 'group', groupId: 'G', userId: 'U' }, message: { type: 'text', id: '1', text: '@เช็กก่อนส่ง ขอ webapp หน่อย', mention: { mentionees: [{ index: 0, length: 12, isSelf: true }] } } }] })
    let job
    await worker.fetch(new Request('https://x/', { method: 'POST', body, headers: { 'x-line-signature': await sign(body) } }), { LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 't', LIFF_URL: LIFF }, { waitUntil: (p) => (job = p) })
    await job
    expect(sent[0].messages[0].template.actions[0].uri).toBe(LIFF)
  })
})

describe('AI notices a request to the bot', () => {
  const ai = (reply) => ({ AI: { run: async () => ({ response: JSON.stringify(reply) }) } })
  const noSources = () => vi.stubGlobal('fetch', vi.fn(async () => Response.json({ data: { ListArticles: { edges: [] } } })))

  it('a request with no phrase in commands.js gets the how-to', async () => {
    noSources()
    const msgs = await checkText('มีแอปให้โหลดไว้ในมือถือไหม', LIFF, ai({ risk: 'low', type: 'none', reasons: [], to_bot: true }))
    expect(JSON.stringify(msgs)).toContain(LIFF)
    expect(msgs[0].type).not.toBe('flex')
  })

  it('never when a rule fires, even if the AI says it is for the bot', async () => {
    noSources()
    const msgs = await checkText('ขอรหัส OTP หน่อย', LIFF, ai({ risk: 'low', type: 'none', reasons: [], to_bot: true }))
    expect(msgs[0].altText).toContain('อันตราย')
  })
})

describe('similar examples for the AI', async () => {
  const { similarExamples, analyzeText } = await import('./analyze.js')
  const { EXAMPLES } = await import('./examples.js')
  // Fake embeddings: a message "looks like" an example when they share its first word.
  const vec = (t) => Array.from({ length: 8 }, (_, k) => (t.split(/\s/)[0].charCodeAt(k % t.length) % 7) + (k === 0 ? 50 * (t === EXAMPLES[0].text) : 0))
  const embedAi = (calls = []) => ({ run: async (model, input) => (calls.push(model), model.includes('bge') ? { data: input.text.map(vec) } : { response: '{"risk":"low","type":"none","reasons":[]}' }) })

  it('finds the closest labelled examples and puts them in the prompt', async () => {
    const got = await similarExamples(embedAi(), EXAMPLES[0].text)
    expect(got).toHaveLength(4)
    expect(got[0]).toEqual(EXAMPLES[0])
    let system = ''
    await analyzeText({ run: async (m, input) => (m.includes('bge') ? { data: input.text.map(vec) } : ((system = input.messages[0].content), { response: '{"risk":"low","type":"none","reasons":[]}' })) }, EXAMPLES[0].text)
    expect(system).toContain(EXAMPLES[0].text)
  })

  it('still answers without examples when embeddings fail', async () => {
    const ai = { run: async (m) => (m.includes('bge') ? { error: 'down' } : { response: '{"risk":"high","type":"phishing","reasons":[]}' }) }
    expect((await analyzeText(ai, 'ข้อความทดสอบ')).risk).toBe('high')
  })
})

describe('fact-check index', async () => {
  const { searchIndex, words } = await import('./factcheck.js')
  const rows = [
    { id: 'afnc-1', source: 'afnc', title: 'ข่าวปลอม อย่าแชร์! มะนาวโซดารักษามะเร็ง', explanation: '', verdict: 'false', date: '2024', url: 'u1' },
    { id: 'cofact-2', source: 'cofact', title: 'ประกาศวันหยุดราชการ', explanation: '', verdict: 'true', date: '2024', url: 'u2' },
  ]
  let bound
  const DB = { prepare: () => ({ bind: (...a) => ((bound = a), { all: async () => ({ results: rows }) }) }) }
  // Fake embeddings: the message is close to the first row only.
  const AI = { run: async (_m, { text }) => ({ data: text.map((t) => (t.includes('มะนาว') ? [1, 0] : [0, 1])) }) }

  it('cuts Thai into words for full-text search', () => {
    expect(words('ดื่มมะนาวโซดา รักษามะเร็ง https://x.y')).toContain('มะเร็ง')
    expect(words('ดื่มมะนาวโซดา https://x.y')).not.toContain('http')
  })

  it('keeps only fact-checks that mean the same thing, named by source', async () => {
    const got = await searchIndex({ DB, AI }, 'ดื่มน้ำมะนาวโซดาฆ่ามะเร็ง')
    expect(bound[0]).toMatch(/^words : \(".+" OR /)
    expect(got).toHaveLength(1)
    expect(got[0]).toMatchObject({ id: 'afnc-1', verdict: 'false', sourceName: 'ศูนย์ต่อต้านข่าวปลอม (AFNC)' })
  })

  it('returns nothing when the index or AI is down', async () => {
    expect(await searchIndex({ DB: { prepare: () => { throw new Error('down') } }, AI }, 'มะนาวโซดา')).toEqual([])
    expect(await searchIndex({ AI }, 'มะนาวโซดา')).toEqual([])
  })
})

describe('fact-check judge', async () => {
  const { searchIndex } = await import('./factcheck.js')
  const rows = ['มะนาวโซดารักษามะเร็ง', 'มะนาวช่วยลดน้ำหนัก'].map((title, i) => ({ id: `afnc-${i}`, source: 'afnc', title, explanation: '', verdict: 'false', date: '', url: '' }))
  const DB = { prepare: () => ({ bind: () => ({ all: async () => ({ results: rows }) }) }) }
  const AI = (judgeReply) => ({ run: async (_m, input) => (input.text ? { data: input.text.map(() => [1, 0]) } : { response: judgeReply }) })

  it('keeps only what the model says is the same claim', async () => {
    const got = await searchIndex({ DB, AI: AI('{"same":[1]}') }, 'ดื่มมะนาวโซดาฆ่ามะเร็ง')
    expect(got.map((m) => m.id)).toEqual(['afnc-0'])
  })

  it('keeps none when the model says none match', async () => {
    expect(await searchIndex({ DB, AI: AI('{"same":[]}') }, 'มะนาวราคาแพง')).toEqual([])
  })
})

describe('fact-check judge reply shapes', async () => {
  const { searchIndex } = await import('./factcheck.js')
  it('accepts a reply that Workers AI already parsed into an object', async () => {
    const DB = { prepare: () => ({ bind: () => ({ all: async () => ({ results: [{ id: 'afnc-9', source: 'afnc', title: 'ไมโครเวฟทำให้เป็นมะเร็ง', explanation: '', verdict: 'false', date: '', url: '' }] }) }) }) }
    const AI = { run: async (_m, input) => (input.text ? { data: input.text.map(() => [0.7, 0.71]) } : { response: { same: [1] } }) }
    expect((await searchIndex({ DB, AI }, 'อุ่นอาหารด้วยไมโครเวฟเป็นมะเร็ง')).map((m) => m.id)).toEqual(['afnc-9'])
  })
})

describe('web app visits', () => {
  it('keeps only a random id, a known page and line/web', () => {
    expect(cleanVisit({ visitor: 'abc123def456ghi789', page: 'learn', app: 'line', ip: '1.2.3.4' }))
      .toEqual({ visitor: 'abc123def456ghi789', page: 'learn', app: 'line' })
    expect(cleanVisit({ visitor: 'abc123def456ghi789', page: '<script>', app: 'x' }))
      .toEqual({ visitor: 'abc123def456ghi789', page: 'check', app: 'web' })
  })

  it('refuses ids that are not random-looking', () => {
    expect(cleanVisit({ visitor: 'short' })).toBeNull()
    expect(cleanVisit({ visitor: 'someone@example.com-0812345678' })).toBeNull()
    expect(cleanVisit({})).toBeNull()
  })
})
