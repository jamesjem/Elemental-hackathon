import { describe, expect, it } from 'vitest'
import { sharedInput } from './share.js'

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
