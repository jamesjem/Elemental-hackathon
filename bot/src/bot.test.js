import { afterEach, describe, expect, it, vi } from 'vitest'
import worker, { answerPick, checkText } from './index.js'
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
