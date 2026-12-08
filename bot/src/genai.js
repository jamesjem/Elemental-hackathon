// "Was this picture made by AI?" via Sightengine's genai model (free plan: 2,000 checks/month, 500/day).
// Its model is trained on re-shared, compressed pictures, unlike the labels in the file, which LINE strips.
// No keys, an error or a slow answer = no opinion. The picture is checked and dropped, never stored by us.

const API = 'https://api.sightengine.com/1.0/check.json'
const TIMEOUT_MS = 8000
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024
// Only a high score counts. A lower one says nothing: it must never be shown as "real".
export const LIKELY_AI = 0.9

/** Returns { score, likely } or null when no opinion. */
export async function aiImageScore(env, bytes) {
  if (!env.SIGHTENGINE_USER || !env.SIGHTENGINE_SECRET || !bytes?.length || bytes.length > MAX_IMAGE_BYTES) return null
  const form = new FormData()
  form.append('media', new Blob([bytes]), 'image')
  form.append('models', 'genai')
  form.append('api_user', env.SIGHTENGINE_USER)
  form.append('api_secret', env.SIGHTENGINE_SECRET)
  try {
    const res = await fetch(API, { method: 'POST', body: form, signal: AbortSignal.timeout(TIMEOUT_MS) })
    const data = await res.json()
    const score = data?.type?.ai_generated
    if (data?.status !== 'success' || typeof score !== 'number') {
      console.error('genai check failed', data?.error?.message ?? res.status)
      return null
    }
    return { score, likely: score >= LIKELY_AI }
  } catch (e) {
    console.error('genai check failed', String(e))
    return null
  }
}
