// Read results aloud with the phone's own Thai voice. Hidden when the device has none.
// Why it sounded odd before: one long utterance (Chrome cuts it off / reads without pauses),
// emoji and symbols read out, "1441" read as a big number, and the first Thai voice found
// was often the robotic offline one. Fixes: pick the most natural voice, clean the text,
// and speak one short sentence at a time.
import { useEffect, useState } from 'react'

// Higher score = more natural sounding.
function score(v) {
  const n = v.name.toLowerCase()
  let s = 0
  if (/natural|online|neural/.test(n)) s += 4 // Edge: "Microsoft Premwadee Online (Natural)"
  if (/google/.test(n)) s += 3
  if (/premium|enhanced/.test(n)) s += 2 // iOS downloaded voices
  if (!v.localService) s += 1
  return s
}

function bestThaiVoice() {
  const voices = window.speechSynthesis?.getVoices() ?? []
  return voices
    .filter((v) => v.lang?.toLowerCase().replace('_', '-').startsWith('th'))
    .sort((a, b) => score(b) - score(a))[0]
}

export function useThaiVoice() {
  const [voice, setVoice] = useState(() => (typeof window !== 'undefined' ? bestThaiVoice() : undefined))
  useEffect(() => {
    const synth = window.speechSynthesis
    if (!synth) return
    const update = () => setVoice(bestThaiVoice())
    synth.addEventListener?.('voiceschanged', update)
    update()
    return () => synth.removeEventListener?.('voiceschanged', update)
  }, [])
  return voice
}

const DIGITS = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า']
const WORDS = [
  [/\bOTP\b/gi, 'โอทีพี'],
  [/\bAOC\b/gi, 'เอโอซี'],
  [/\bPIN\b/gi, 'พิน'],
  [/\bLINE\b/g, 'ไลน์'],
  [/\bSMS\b/gi, 'เอสเอ็มเอส'],
  [/ชม\./g, 'ชั่วโมง'],
  [/\bCofact\b/gi, 'โคแฟค'],
]

/** Make text sound right when read by a Thai voice. Exported for tests. */
export function cleanForSpeech(text) {
  let t = text
  for (const [re, word] of WORDS) t = t.replace(re, word)
  t = t
    .replace(/https?:\/\/\S+|\b[\w-]+\.(com|net|org|go\.th|or\.th|co\.th)\S*/gi, 'ลิงก์') // never spell out URLs
    .replace(/\d{4,}/g, (n) => [...n].map((d) => DIGITS[d]).join(' ')) // hotline 1441 → หนึ่ง สี่ สี่ หนึ่ง
    .replace(/[\p{Extended_Pictographic}‍️"“”'‘’()›‹•·*#@]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return t
}

// Chrome stops long utterances after ~15 s, so keep each one short.
function chunks(text, max = 120) {
  const out = []
  for (const part of text.split(/(?<=[.!?])\s+|\n+/)) {
    let rest = part.trim()
    while (rest.length > max) {
      const cut = rest.lastIndexOf(' ', max)
      const at = cut > 40 ? cut : max
      out.push(rest.slice(0, at))
      rest = rest.slice(at).trim()
    }
    if (rest) out.push(rest)
  }
  return out
}

/**
 * Speak a list of sentences, one utterance each (natural pauses between them).
 * Calls onDone when finished or stopped.
 */
export function speak(sentences, voice, onDone) {
  const synth = window.speechSynthesis
  if (!synth || !voice) return
  synth.cancel()
  const parts = sentences.flatMap((s) => chunks(cleanForSpeech(s))).filter(Boolean)
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p)
    u.voice = voice
    u.lang = voice.lang
    u.rate = 0.95
    u.pitch = 1
    if (i === parts.length - 1) {
      u.onend = onDone
      u.onerror = onDone
    }
    synth.speak(u)
  })
}

export function stopSpeaking() {
  window.speechSynthesis?.cancel()
}
