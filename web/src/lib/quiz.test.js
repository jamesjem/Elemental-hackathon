import { describe, expect, it } from 'vitest'
import { GLOSSARY } from './glossary.js'
import { QUIZ, ROUND_SIZE, pickRound } from './quiz.js'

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

describe('glossary', () => {
  it('has 20 distinct words, each explained', () => {
    expect(GLOSSARY).toHaveLength(20)
    expect(new Set(GLOSSARY.map((g) => g.term)).size).toBe(20)
    for (const g of GLOSSARY) expect(g.meaning.length).toBeGreaterThan(10)
  })
})
