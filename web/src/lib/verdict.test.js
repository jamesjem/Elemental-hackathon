import { describe, expect, it } from 'vitest'
import { checkRules } from './rules.js'
import { decide, cofactVerdict, afncVerdict } from './verdict.js'

const verdictOf = (text, confirmed = null) => decide(checkRules(text), confirmed).key

describe('verdict logic', () => {
  it('fake AOC 1441 LINE account is red (AOC has no LINE account)', () => {
    const t = 'ศูนย์ AOC 1441 แจ้งว่าบัญชีของท่านพัวพันการฟอกเงิน กรุณาแอดไลน์ @aoc-police เพื่อยืนยันตัวตน'
    expect(verdictOf(t)).toBe('red')
  })

  it('a message asking for an OTP is red', () => {
    expect(verdictOf('ธนาคารขอให้ท่านแจ้งรหัส OTP ที่ได้รับทาง SMS เพื่อรับเงินคืน')).toBe('red')
  })

  it("a bank's own OTP warning is not red", () => {
    expect(verdictOf('ธนาคารไม่มีนโยบายขอรหัส OTP อย่าบอกรหัส OTP กับใคร')).not.toBe('red')
  })

  it('two weak signals give orange', () => {
    expect(verdictOf('ลงทุนวันนี้ แอดไลน์รับสิทธิ์ แล้วโอนเงินค่าธรรมเนียมก่อน bit.ly/xyz')).toBe('orange')
  })

  it('nothing found is grey, never green (implied truth effect)', () => {
    const r = decide(checkRules('พรุ่งนี้ฝนตกหนักทั่วกรุงเทพ'), null)
    expect(r.key).toBe('grey')
    expect(r.basis).toBe('none')
  })

  it('green only when a named source confirms it is true', () => {
    const r = decide(checkRules('พรุ่งนี้ฝนตกหนักทั่วกรุงเทพ'), { verdict: 'true', sourceName: 'Cofact' })
    expect(r.key).toBe('green')
    expect(r.reasons[0]).toContain('Cofact')
  })

  it('a source saying false gives red', () => {
    expect(verdictOf('ดื่มน้ำมะนาวรักษามะเร็งได้', { verdict: 'false', sourceName: 'AFNC' })).toBe('red')
  })

  it('a strong scam rule wins over a source saying true', () => {
    const t = 'ตำรวจขอให้ท่านแจ้งรหัส OTP ทันที'
    expect(verdictOf(t, { verdict: 'true', sourceName: 'Cofact' })).toBe('red')
  })
})

describe('source verdict parsing', () => {
  it('reads Cofact reply types', () => {
    expect(cofactVerdict(['RUMOR'])).toBe('false')
    expect(cofactVerdict(['NOT_RUMOR'])).toBe('true')
    expect(cofactVerdict(['RUMOR', 'NOT_RUMOR'])).toBe('unknown')
    expect(cofactVerdict([])).toBe('unknown')
  })

  it('reads AFNC headlines', () => {
    expect(afncVerdict('ข่าวปลอม อย่าแชร์! ดื่มน้ำร้อนฆ่าไวรัส')).toBe('false')
    expect(afncVerdict('เพจปลอมหลอก รับฝากสัตว์เลี้ยง')).toBe('false')
    expect(afncVerdict('ข่าวจริง กรมอุตุฯ เตือนพายุ')).toBe('true')
    expect(afncVerdict('กรมอุตุฯ ประกาศ')).toBe('unknown')
  })
})

import { highlight } from './rules.js'
import { cleanForSpeech } from './speech.js'

describe('highlight', () => {
  it('marks the scam words of rules that fired', () => {
    const parts = highlight('ด่วน! แอดไลน์ @aoc-police แล้วโอนเงิน', ['urgent', 'add-line', 'transfer'])
    const hits = parts.filter((p) => p.hit).map((p) => p.text)
    expect(hits).toEqual(['ด่วน', 'แอดไลน์', '@aoc-police', 'โอนเงิน'])
    expect(parts.map((p) => p.text).join('')).toBe('ด่วน! แอดไลน์ @aoc-police แล้วโอนเงิน')
  })

  it('marks nothing when no rule fired', () => {
    expect(highlight('ฝนตกหนัก', []).every((p) => !p.hit)).toBe(true)
  })
})

describe('speech text', () => {
  it('reads hotline digits one by one and drops emoji and links', () => {
    expect(cleanForSpeech('โทร 1441 📞 ดูที่ https://x.com/a')).toBe('โทร หนึ่ง สี่ สี่ หนึ่ง ดูที่ ลิงก์')
  })
  it('spells English acronyms in Thai', () => {
    expect(cleanForSpeech('ขอรหัส OTP ภายใน 24 ชม.')).toBe('ขอรหัส โอทีพี ภายใน 24 ชั่วโมง')
  })
})

import { decodeHtml } from './sources.js'
import { rulesFromIds } from './rules.js'

describe('portable helpers', () => {
  it('decodes WordPress title HTML without a DOM', () => {
    expect(decodeHtml('ข่าวปลอม &#8211; อย่าแชร์ &amp; <b>เตือน</b> &#x1F6AB;')).toBe('ข่าวปลอม – อย่าแชร์ & เตือน 🚫')
  })
  it('rebuilds rule hits from ids', () => {
    const r = rulesFromIds(['urgent', 'otp'])
    expect(r.strong.map((x) => x.id)).toEqual(['otp'])
    expect(r.signals.map((x) => x.id)).toEqual(['urgent'])
  })
})
