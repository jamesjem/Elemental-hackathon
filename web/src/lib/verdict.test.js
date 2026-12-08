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

import { findLinks, linkAgeRules, linkRules } from './links.js'
import { checkMessage } from './check.js'
import { vi, afterEach } from 'vitest'

describe('links', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('finds links with or without http and ignores LINE ids, times and money', () => {
    const hosts = findLinks('กด pea-billpay.xyz/th หรือ https://www.kasikornbank.com/x แอด @pea-service ภายใน 24 ชม. 1,250.00 บาท').map((l) => l.host)
    expect(hosts).toEqual(['pea-billpay.xyz', 'kasikornbank.com'])
  })

  it('a link pretending to be PEA is red and names the real site', () => {
    const r = linkRules('ชำระค่าไฟที่ pea-billpay.xyz')
    expect(r.strong[0].reason).toContain('pea.co.th')
  })

  it('real official and news sites are not flagged', () => {
    for (const t of ['https://www.pea.co.th/news', 'www.thairath.co.th/news/1', 'rd.go.th', 'https://m.facebook.com/x', 'https://cofact.org/article/1']) {
      const r = linkRules(t)
      expect([...r.strong, ...r.caution], t).toEqual([])
    }
  })

  it('a bare unknown link alone is orange, never grey', () => {
    expect(verdictOf('https://super-deal-today.com/promo')).toBe('orange')
    expect(verdictOf('bit.ly/3abcd')).toBe('orange')
    expect(verdictOf('http://203.0.113.5/login')).toBe('orange')
  })

  it('a site registered a few days ago is red', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ events: [{ eventAction: 'registration', eventDate: '2026-12-01T00:00:00Z' }] })))
    const r = await linkAgeRules('https://super-deal-today.com', { now: Date.parse('2026-12-08T00:00:00Z') })
    expect(r[0].reason).toContain('7 วันก่อน')
  })

  it('an old site or a failed lookup adds nothing', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ events: [{ eventAction: 'registration', eventDate: '2005-01-01T00:00:00Z' }] })))
    expect(await linkAgeRules('https://old-shop-example.com')).toEqual([])
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await linkAgeRules('https://old-shop-example.com')).toEqual([])
  })

  it('full check: a new unknown site turns the verdict red', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (String(url).includes('rdap')) return Response.json({ events: [{ eventAction: 'registration', eventDate: new Date(Date.now() - 3 * 86400000).toISOString() }] })
      if (String(url).includes('cofact')) return Response.json({ data: { ListArticles: { edges: [] } } })
      return Response.json([])
    }))
    const { rules } = await checkMessage('https://super-deal-today.com/promo')
    expect(decide(rules, null).key).toBe('red')
  })
})

describe('AI in the verdict', () => {
  const none = { strong: [], caution: [], signals: [] }
  const one = { strong: [], caution: [], signals: [{ id: 'transfer', reason: 'ขอให้โอนเงิน' }] }
  it('AI high + one rule = red; AI high alone = orange; AI low never green', () => {
    expect(decide(one, null, { risk: 'high', type: 'job', reasons: [] }).key).toBe('red')
    expect(decide(none, null, { risk: 'high', type: 'job', reasons: [] }).key).toBe('orange')
    expect(decide(none, null, { risk: 'low', type: 'none', reasons: [] }).key).toBe('grey')
    expect(decide(none, null, { risk: 'medium', type: null, reasons: [] }).key).toBe('grey')
    expect(decide(one, null, { risk: 'medium', type: null, reasons: [] }).key).toBe('orange')
  })
  it('misinformation stays orange and gets its own advice', () => {
    const v = decide(one, null, { risk: 'high', type: 'health_misinfo', reasons: ['อ้างรักษาโรค'] })
    expect(v.key).toBe('orange')
    expect(v.kind).toBe('ข้อมูลสุขภาพที่น่าจะไม่จริง')
    expect(v.reasons[0]).toContain('AI ช่วยอ่าน')
  })
  it('a source saying true still wins green, without AI advice', () => {
    const v = decide(none, { verdict: 'true', sourceName: 'Cofact' }, { risk: 'high', type: 'job', reasons: [] })
    expect(v.key).toBe('green')
    expect(v.kind).toBeUndefined()
  })
})

describe('accuracy rules', async () => {
  const { checkRules } = await import('./rules.js')
  const key = (t) => decide(checkRules(t), null).key

  it('a fee before a loan or prize is red', () => {
    expect(key('ขอค่าดำเนินการ 1,500 บาท ก่อนปล่อยเงินกู้')).toBe('red')
    expect(key('ค่าจัดส่งฟรีเมื่อซื้อครบ 300 บาท')).toBe('grey')
  })

  it('a fixed % profit within days is red, a yearly bank rate is not', () => {
    expect(key('เทรดคริปโต ผลตอบแทนวันละ 5% ถอนได้ทันที')).toBe('red')
    expect(key('สหกรณ์แจ้งปันผลประจำปี 5.5% จะโอนเข้าบัญชีวันที่ 20')).toBe('grey')
  })

  it('chain letters and miracle cures are orange on their own', () => {
    expect(key('ไข่ปลอมจากจีนขายในตลาดแล้ว ส่งต่อให้คนที่คุณรัก')).toBe('orange')
    expect(key('น้ำต้มใบมะละกอรักษามะเร็งระยะสุดท้ายได้')).toBe('orange')
    expect(key('ออกกำลังกายช่วยป้องกันโรคหัวใจ')).toBe('grey')
  })

  it('someone warning about a fake officer is not flagged as one', () => {
    expect(key('มีคนโทรมาอ้างเป็นตำรวจ บอกให้โอนเงิน แม่วางสายแล้ว')).toBe('grey')
    expect(key('ตำรวจแจ้ง ท่านมีหมายจับ ติดต่อเจ้าหน้าที่ทางไลน์ด่วน')).toBe('red')
  })
})

describe('AFNC verdict', () => {
  it('reads the #ข่าวปลอม / #ข่าวจริง tags, then the headline', async () => {
    const { afncVerdict } = await import('./verdict.js')
    expect(afncVerdict('เช็กความเสี่ยงมะเร็งแค่ 5 วินาที', [635, 11])).toBe('false')
    expect(afncVerdict('กรมทางหลวงยกเว้นค่าผ่านทาง', [35])).toBe('true')
    expect(afncVerdict('ข่าวปลอม อย่าแชร์! ดื่มน้ำมะนาวรักษามะเร็ง')).toBe('false')
    expect(afncVerdict('ประกาศรับสมัครงาน', [635])).toBe('unknown')
  })
})
