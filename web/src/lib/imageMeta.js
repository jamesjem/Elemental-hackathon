// Looks for AI labels that generators write into the picture or video file itself (C2PA/IPTC tags, EXIF, PNG text).
// Runs on the phone; the picture never leaves it.
// Only proves "made with AI" when a label is found. No label proves nothing: LINE, Facebook and
// screenshots strip this data, so a clean file must never be shown as "real".

// Checked in order; first match wins. Patterns run on lower-cased file bytes.
const SIGNS = [
  { re: /compositewithtrainedalgorithmicmedia|edited with google ai/, tool: null, edited: true },
  { re: /trainedalgorithmicmedia|made with google ai/, tool: null },
  { re: /midjourney/, tool: 'Midjourney' },
  { re: /chatgpt|openai|dall[-· ]?e/, tool: 'OpenAI (ChatGPT / DALL·E / Sora)' },
  { re: /adobe firefly/, tool: 'Adobe Firefly' },
  { re: /novelai/, tool: 'NovelAI' },
  { re: /"class_type"/, tool: 'ComfyUI (Stable Diffusion)' },
  { re: /stable diffusion|steps: \d+, sampler: /, tool: 'Stable Diffusion' },
  { re: /leonardo\.ai|ideogram|bing image creator/, tool: 'เว็บสร้างรูป AI' },
]

/** bytes: Uint8Array of the whole file. Returns { edited, tool } or null. */
export function findAiLabel(bytes) {
  // latin1 keeps one char per byte, so ASCII tags inside binary data stay searchable
  const text = new TextDecoder('latin1').decode(bytes).toLowerCase()
  const hit = SIGNS.find((s) => s.re.test(text))
  if (!hit) return null
  // a generic IPTC/C2PA label: name the tool too if the file says which one
  const tool = hit.tool ?? SIGNS.find((s) => s.tool && s.re.test(text))?.tool ?? null
  return { edited: Boolean(hit.edited), tool }
}

// Labels sit in the file's header or trailer, so a big video is read only at both ends (keeps phones from running out of memory).
const EDGE = 8 * 1024 * 1024

/** Picture or video file → { edited, tool } or null. */
export async function checkFileLabel(file) {
  if (file.size <= 2 * EDGE) return findAiLabel(new Uint8Array(await file.arrayBuffer()))
  const [head, tail] = await Promise.all([file.slice(0, EDGE), file.slice(-EDGE)].map((b) => b.arrayBuffer()))
  return findAiLabel(new Uint8Array(head)) ?? findAiLabel(new Uint8Array(tail))
}
