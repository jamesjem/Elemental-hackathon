import { describe, expect, it } from 'vitest'
import { activeDays, chartBars, fetchFamily, normalize, percent, thaiDate, weakestType } from './family.js'

describe('family stats helpers', () => {
  it('percent rounds, and is null when nothing answered', () => {
    expect(percent(2, 3)).toBe(67)
    expect(percent(5, 5)).toBe(100)
    expect(percent(0, 4)).toBe(0)
    expect(percent(0, 0)).toBeNull()
  })

  it('weakest type is the lowest accuracy with enough answers', () => {
    const byType = {
      news: { answered: 4, correct: 3 },
      scam: { answered: 5, correct: 2 },
      media: { answered: 1, correct: 0 }, // too few to judge
    }
    expect(weakestType(byType)).toBe('scam')
    expect(weakestType(byType, 1)).toBe('media')
  })

  it('no weakest type when nothing answered or all correct', () => {
    expect(weakestType({})).toBeNull()
    expect(weakestType({ news: { answered: 3, correct: 3 }, scam: { answered: 2, correct: 2 } })).toBeNull()
  })

  it('ties go to the type with more answers', () => {
    expect(weakestType({ news: { answered: 2, correct: 1 }, media: { answered: 4, correct: 2 } })).toBe('media')
  })

  it('chart bars scale to the busiest day', () => {
    const bars = chartBars([
      { day: '2026-12-08', answered: 0, correct: 0 },
      { day: '2026-12-09', answered: 4, correct: 1 },
      { day: '2026-12-10', answered: 2, correct: 2 },
    ])
    expect(bars.map((b) => b.h)).toEqual([0, 1, 0.5])
    expect(bars[1].hc).toBe(0.25)
    expect(chartBars([{ day: 'x', answered: 0, correct: 0 }])[0].h).toBe(0)
    expect(activeDays(bars)).toBe(2)
  })

  it('Thai dates', () => {
    expect(thaiDate('2026-12-09')).toBe('9 ธ.ค.')
    expect(thaiDate('2026-01-31', true)).toBe('31 ม.ค. 2569')
    expect(thaiDate('bad')).toBe('')
  })

  it('normalize fills gaps and caps correct at answered', () => {
    const d = normalize({ ok: true, total: { answered: 3, correct: 9 }, byType: { news: { answered: 1, correct: 1 } } })
    expect(d.elder).toBe('ผู้ใช้')
    expect(d.total).toEqual({ answered: 3, correct: 3 })
    expect(d.byType.scam).toEqual({ answered: 0, correct: 0 })
    expect(d.days).toEqual([])
    expect(d.advice).toEqual([])
    expect(d.family).toEqual([])
  })

  it('normalize keeps only well-formed family cards', () => {
    const d = normalize({ family: [{ elder: 'ปู่', token: 'T1', today: 'right', week: { answered: 3, correct: 2 }, level: 'ok', streak: 2 }, { elder: 'x' }, { token: 'T2', today: 'hack', level: '<b>' }] })
    expect(d.family).toEqual([
      { elder: 'ปู่', token: 'T1', today: 'right', week: { answered: 3, correct: 2 }, level: 'ok', streak: 2 },
      { elder: 'ผู้ใช้', token: 'T2', today: 'none', week: { answered: 0, correct: 0 }, level: 'none', streak: 0 },
    ])
  })
})

describe('fetchFamily', () => {
  const reply = (status, body) => async () => ({ status, ok: status < 300, json: async () => body })

  it('calls the bot with the token and returns the data', async () => {
    let url = ''
    const res = await fetchFamily('abc123', {
      base: 'https://bot.test',
      fetchImpl: async (u) => { url = u; return reply(200, { ok: true, elder: 'แม่', total: { answered: 2, correct: 1 } })() },
    })
    expect(url).toBe('https://bot.test/api/family?t=abc123')
    expect(res.ok).toBe(true)
    expect(res.data.elder).toBe('แม่')
  })

  it('unknown token -> bad; server down -> network; no token -> bad without calling', async () => {
    expect(await fetchFamily('abc123', { fetchImpl: reply(404, { ok: false }) })).toEqual({ ok: false, reason: 'bad' })
    expect(await fetchFamily('abc123', { fetchImpl: reply(500, {}) })).toEqual({ ok: false, reason: 'network' })
    expect(await fetchFamily('abc123', { fetchImpl: async () => { throw new Error('offline') } })).toEqual({ ok: false, reason: 'network' })
    let called = false
    expect(await fetchFamily('', { fetchImpl: async () => { called = true } })).toEqual({ ok: false, reason: 'bad' })
    expect(await fetchFamily('a b<script>', { fetchImpl: async () => { called = true } })).toEqual({ ok: false, reason: 'bad' })
    expect(called).toBe(false)
  })
})
