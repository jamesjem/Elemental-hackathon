// Reads the text in a screenshot (scam SMS, chat, news post) so it can go through the normal check.
// We do NOT try to detect deepfakes: detectors are unreliable on re-shared, compressed media.
// Model picked by testing Thai screenshots: Llama 4 Scout transcribed Thai accurately;
// Mistral Small 3.1 garbled Thai; Gemma 4 spent its budget on hidden reasoning.
const MODEL = '@cf/meta/llama-4-scout-17b-16e-instruct'
const PROMPT =
  'Transcribe all readable text in this image exactly as written, keeping the original language (usually Thai). ' +
  'Output only the transcribed text with no commentary or translation. If the image contains no readable text, output exactly: NO_TEXT'

function toDataUrl(bytes, type = 'image/jpeg') {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return `data:${type};base64,${btoa(s)}`
}

/** @returns {Promise<string>} the text in the image, or '' when there is none worth checking */
export async function readImageText(ai, bytes) {
  const out = await ai.run(MODEL, {
    messages: [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image_url', image_url: { url: toDataUrl(bytes) } }] }],
    max_tokens: 700,
  })
  const text = String(out?.response ?? out?.choices?.[0]?.message?.content ?? '').trim()
  if (!text || /NO_TEXT/.test(text) || text.replace(/\s/g, '').length < 8) return ''
  return text
}
