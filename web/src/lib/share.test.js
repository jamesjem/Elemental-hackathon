import { describe, expect, it } from 'vitest'
import { quotedMessage, sharedInput, shareText } from './share.js'

const input = (q) => sharedInput(new URLSearchParams(q))

describe('shared into the app', () => {
  it('drops the link when the text already has it', () => {
    const link = 'https://bit.ly/abc'
    expect(input({ text: `รับเงินคืน ${link}`, url: link })).toBe(`รับเงินคืน ${link}`)
  })

  it('keeps title, text and link when all differ', () => {
    expect(input({ title: 'ข่าวด่วน', text: 'ธนาคารแจกเงิน', url: 'https://x.co' })).toBe('ข่าวด่วน\nธนาคารแจกเงิน\nhttps://x.co')
  })

  it('keeps one copy when text and link are the same', () => {
    expect(input({ text: 'https://x.co', url: 'https://x.co' })).toBe('https://x.co')
  })

  it('is empty when nothing was shared', () => {
    expect(input({ tab: 'learn' })).toBe('')
  })
})

describe('sharing a result with family', () => {
  const result = (text) => ({ key: 'red', title: 'อันตราย', reasons: ['ลิงก์ปลอม'], parts: [{ text, hit: false }] })

  it('quotes the message with links made untappable', () => {
    const q = quotedMessage(result('ค่าไฟค้าง จ่ายที่ https://pea-billpay.xyz/th หรือ bit.ly/abc'))
    expect(q).toBe('ค่าไฟค้าง จ่ายที่ hxxps://pea-billpay[.]xyz/th หรือ bit[.]ly/abc')
  })

  it('leaves numbers and times alone', () => {
    expect(quotedMessage(result('โอน 1,250.00 บาท ภายใน 2 ชม.'))).toBe('โอน 1,250.00 บาท ภายใน 2 ชม.')
  })

  it('cuts long messages', () => {
    expect(quotedMessage(result('ก'.repeat(500)))).toHaveLength(301)
  })

  it('puts the quote in the shared text, with no live link to the scam', () => {
    const text = shareText(result('กดรับเงิน https://evil.xyz'), 'https://app.example')
    expect(text).toContain('hxxps://evil[.]xyz')
    expect(text).not.toContain('evil.xyz')
  })
})

import { visitorId } from './aiClient.js'

describe('visitor cookie', () => {
  it('makes one random id and then reuses it', () => {
    const doc = { cookie: '' }
    const id = visitorId(doc)
    expect(id).toMatch(/^[a-f0-9]{24}$/)
    expect(doc.cookie).toContain(`cbs_vid=${id}`)
    expect(visitorId({ cookie: `theme=dark; cbs_vid=${id}` })).toBe(id)
  })
})
