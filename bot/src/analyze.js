// The AI reading (Workers AI). Any failure or slow answer just means "no AI opinion".
import { AI_PROMPT, parseAiReply } from '../../web/src/lib/ai.js'
import { EXAMPLES } from './examples.js'

const MODEL = '@cf/meta/llama-4-scout-17b-16e-instruct' // tested best on Thai scam/normal messages
const MAX_CHARS = 2000
const TIMEOUT_MS = 9000

// Retrieval few-shot: show the model the labelled messages most like this one.
// Cheaper and faster to improve than fine-tuning: add rows to web/eval/messages.csv, run make-examples.mjs, deploy.
const EMBED = '@cf/baai/bge-m3' // multilingual, handles Thai
const SHOWN = 4
const LABEL = { scam: 'scam (risk high)', fake: 'false information (risk medium or high)', normal: 'normal (risk low)' }
let bank = null // Promise of unit vectors for EXAMPLES, made once per Worker instance

const unit = (v) => {
  const n = Math.hypot(...v) || 1
  return v.map((x) => x / n)
}

export async function embed(ai, texts) {
  const vecs = []
  for (let i = 0; i < texts.length; i += 50) {
    const batch = texts.slice(i, i + 50)
    const out = await ai.run(EMBED, { text: batch })
    if (!Array.isArray(out?.data) || out.data.length !== batch.length) throw new Error('no embeddings')
    vecs.push(...out.data.map(unit))
  }
  return vecs
}

/** The SHOWN labelled examples closest to text, or [] if embeddings are unavailable. */
export async function similarExamples(ai, text) {
  if (!EXAMPLES.length) return []
  try {
    bank ??= embed(ai, EXAMPLES.map((e) => e.text)).catch((e) => {
      bank = null // try again on the next message
      throw e
    })
    const [vecs, [q]] = await Promise.all([bank, embed(ai, [text.slice(0, MAX_CHARS)])])
    return vecs
      .map((v, i) => ({ i, score: v.reduce((sum, x, k) => sum + x * q[k], 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, SHOWN)
      .map(({ i }) => EXAMPLES[i])
  } catch (e) {
    console.error('examples failed', String(e))
    return []
  }
}

function examplesBlock(examples) {
  if (!examples.length) return ''
  const lines = examples.map((e) => `- ${LABEL[e.label]}: "${e.text}"`)
  return `\n\nSimilar messages that people already labelled (for calibration only; judge the new message on its own words):\n${lines.join('\n')}`
}

export async function analyzeText(ai, text) {
  if (!ai || !text?.trim()) return null
  const examples = await Promise.race([similarExamples(ai, text), new Promise((ok) => setTimeout(() => ok([]), 3000))])
  const run = ai.run(MODEL, {
    messages: [
      { role: 'system', content: AI_PROMPT + examplesBlock(examples) },
      { role: 'user', content: `Message:\n"""\n${text.slice(0, MAX_CHARS)}\n"""` },
    ],
    max_tokens: 300,
    temperature: 0.1,
  })
  const timeout = new Promise((ok) => setTimeout(() => ok(null), TIMEOUT_MS))
  try {
    const out = await Promise.race([run, timeout])
    return out ? parseAiReply(out.response) : null
  } catch (e) {
    console.error('analyze failed', String(e))
    return null
  }
}

const WHISPER = '@cf/openai/whisper-large-v3-turbo'

/** Voice message → Thai text ('' if nothing clear was said). */
export async function transcribe(ai, bytes) {
  let bin = ''
  const u8 = new Uint8Array(bytes)
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000))
  const out = await ai.run(WHISPER, { audio: btoa(bin), language: 'th' })
  return clearThai((out?.text ?? '').trim())
}

/** Whisper's Thai is shaky: drop transcripts that mix in other scripts or are mostly Latin gibberish. */
export function clearThai(text) {
  const letters = text.replace(/[\s\d\p{P}]/gu, '')
  if (letters.length < 8) return ''
  if (/[\p{Script=Han}\p{Script=Hangul}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return ''
  const thai = (letters.match(/[\u0E00-\u0E7F]/g) ?? []).length
  return thai / letters.length >= 0.85 ? text : ''
}
