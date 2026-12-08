// "Was this picture made by AI?" via Sightengine's genai model (free plan: 2,000 checks/month, 500/day).
// Its model is trained on re-shared, compressed pictures, unlike the labels in the file, which LINE strips.
// No keys, an error or a slow answer = no opinion. The picture is checked and dropped, never stored by us.

const API = 'https://api.sightengine.com/1.0/check.json'
const TIMEOUT_MS = 8000
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024
// Only a high score counts. A lower one says nothing: it must never be shown as "real".
export const LIKELY_AI = 0.9
// Face swap on a real photo (model "deepfake"; the vendor says > 0.5 usually means one). Kept strict.
export const LIKELY_FACE_SWAP = 0.8

/**
 * Returns { score, likely, faceSwap, faceSwapScore } or null when no opinion.
 * Asks for both models; if the plan refuses face-swap detection, asks again for "made by AI" only.
 */
export async function aiImageScore(env, bytes) {
  return (await askSightengine(env, bytes, 'genai,deepfake')) ?? (await askSightengine(env, bytes, 'genai'))
}

async function askSightengine(env, bytes, models) {
  if (!env.SIGHTENGINE_USER || !env.SIGHTENGINE_SECRET || !bytes?.length || bytes.length > MAX_IMAGE_BYTES) return null
  const form = new FormData()
  form.append('media', new Blob([bytes]), 'image')
  form.append('models', models)
  form.append('api_user', env.SIGHTENGINE_USER)
  form.append('api_secret', env.SIGHTENGINE_SECRET)
  try {
    const res = await fetch(API, { method: 'POST', body: form, signal: AbortSignal.timeout(TIMEOUT_MS) })
    const data = await res.json()
    const score = data?.type?.ai_generated
    if (data?.status !== 'success' || typeof score !== 'number') {
      console.error('genai check failed', models, data?.error?.message ?? res.status)
      return null
    }
    const swap = typeof data.type.deepfake === 'number' ? data.type.deepfake : null
    return { score, likely: score >= LIKELY_AI, faceSwapScore: swap, faceSwap: swap !== null && swap >= LIKELY_FACE_SWAP }
  } catch (e) {
    console.error('genai check failed', String(e))
    return null
  }
}
