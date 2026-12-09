import { describe, expect, it } from 'vitest'
import { GLOSSARY } from './glossary.js'
import { MEDIA_QUIZ } from './mediaQuiz.js'
import { MEDIA_IN_MIX, QUIZ, ROUND_SIZE, isMedia, mediaUrl, pickMixedRound, pickRound } from './quiz.js'

describe('quiz', () => {
  it('has 50 distinct questions, each with an answer and a reason', () => {
    expect(QUIZ).toHaveLength(50)
    expect(new Set(QUIZ.map((q) => q.text)).size).toBe(50)
    for (const q of QUIZ) {
      expect(typeof q.scam).toBe('boolean')
      expect(q.why.length).toBeGreaterThan(10)
    }
    expect(QUIZ.some((q) => !q.scam)).toBe(true)
  })

  it('a round is 5 different questions from the pool', () => {
    const round = pickRound()
    expect(round).toHaveLength(ROUND_SIZE)
    expect(new Set(round).size).toBe(ROUND_SIZE)
    for (const q of round) expect(QUIZ).toContain(q)
  })

  it('rounds are random', () => {
    const texts = (r) => r.map((q) => q.text).join('|')
    expect(texts(pickRound(5, () => 0))).not.toBe(texts(pickRound(5, () => 0.999)))
  })
})

const fakeMedia = Array.from({ length: 6 }, (_, k) => ({
  id: `t${k}`, kind: k % 2 ? 'video' : 'image', src: `media/quiz/t${k}.jpg`, fake: k < 3, type: 'x', why: 'y', credit: 'z',
}))

describe('mixed quiz rounds', () => {
  it('mixed round: 3 pictures/clips + 2 messages, all different', () => {
    const round = pickMixedRound('mix', { media: fakeMedia })
    expect(round).toHaveLength(ROUND_SIZE)
    expect(round.filter(isMedia)).toHaveLength(MEDIA_IN_MIX)
    expect(round.filter((q) => q.kind === 'text')).toHaveLength(ROUND_SIZE - MEDIA_IN_MIX)
    expect(new Set(round.map((q) => q.id ?? q.text)).size).toBe(ROUND_SIZE)
  })

  it('every question knows its right answer', () => {
    for (const mode of ['mix', 'text', 'media']) {
      for (const q of pickMixedRound(mode, { media: fakeMedia })) expect(typeof q.fake).toBe('boolean')
    }
    const t = pickMixedRound('text').find((q) => q.kind === 'text')
    expect(t.fake).toBe(t.scam)
  })

  it('text mode has only messages; media mode only pictures/clips', () => {
    expect(pickMixedRound('text', { media: fakeMedia }).every((q) => q.kind === 'text')).toBe(true)
    const m = pickMixedRound('media', { media: fakeMedia })
    expect(m).toHaveLength(ROUND_SIZE)
    expect(m.every(isMedia)).toBe(true)
  })

  it('few pictures: mixed round fills up with messages; no pictures: messages only', () => {
    const two = fakeMedia.slice(0, 2)
    const round = pickMixedRound('mix', { media: two })
    expect(round).toHaveLength(ROUND_SIZE)
    expect(round.filter(isMedia)).toHaveLength(2)
    expect(pickMixedRound('media', { media: two })).toHaveLength(2)
    expect(pickMixedRound('media', { media: [] }).every((q) => q.kind === 'text')).toBe(true)
  })

  it('real media questions have what the screen needs', () => {
    expect(new Set(MEDIA_QUIZ.map((m) => m.id)).size).toBe(MEDIA_QUIZ.length)
    for (const m of MEDIA_QUIZ) {
      expect(['image', 'video']).toContain(m.kind)
      expect(typeof m.fake).toBe('boolean')
      expect(m.src).toBeTruthy()
      expect(m.why.length).toBeGreaterThan(5)
    }
  })

  it('media paths are put under the site base', () => {
    expect(mediaUrl('media/quiz/m01.jpg', '/Elemental-hackathon/')).toBe('/Elemental-hackathon/media/quiz/m01.jpg')
    expect(mediaUrl('./media/a.jpg', '/Elemental-hackathon')).toBe('/Elemental-hackathon/media/a.jpg')
    expect(mediaUrl('/media/a.jpg', './')).toBe('./media/a.jpg')
    expect(mediaUrl('https://x.test/a.jpg', '/b/')).toBe('https://x.test/a.jpg')
    expect(mediaUrl('', '/b/')).toBe('')
  })
})

describe('glossary', () => {
  it('has 20 distinct words, each explained', () => {
    expect(GLOSSARY).toHaveLength(20)
    expect(new Set(GLOSSARY.map((g) => g.term)).size).toBe(20)
    for (const g of GLOSSARY) expect(g.meaning.length).toBeGreaterThan(10)
  })
})
