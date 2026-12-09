// Thin LINE Messaging API helpers.
const API = 'https://api.line.me/v2/bot'

/** Check X-Line-Signature: base64(HMAC-SHA256(channel secret, raw body)). */
export async function verifySignature(body, signature, secret) {
  if (!signature || !secret) return false
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body)))
  const expected = btoa(String.fromCharCode(...mac))
  if (expected.length !== signature.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i)
  return diff === 0
}

async function call(path, token, payload) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  })
  if (!res.ok) console.error(`LINE ${path} failed`, res.status, await res.text())
  return res.ok
}

export const reply = (token, replyToken, messages) => call('/message/reply', token, { replyToken, messages })

/** "..." typing animation while we search (1:1 chats only). */
export const showLoading = (token, chatId) => call('/chat/loading/start', token, { chatId, loadingSeconds: 10 })

/** Download an image someone sent (LINE keeps it only for a short time). */
export async function getContent(token, messageId) {
  const res = await fetch(`https://api-data.line.me/v2/bot/message/${messageId}/content`, {
    headers: { authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`LINE content ${res.status}`)
  return new Uint8Array(await res.arrayBuffer())
}

/**
 * Push messages (≤ 5) to a user, group or room. Costs LINE quota: one message per recipient (per member in a group),
 * however many message objects are in the request. Returns the HTTP status (0 = network error).
 */
export async function push(token, to, messages) {
  try {
    const res = await fetch(`${API}/message/push`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ to, messages: messages.slice(0, 5) }),
    })
    if (!res.ok) console.error('LINE push failed', res.status, await res.text())
    return res.status
  } catch (e) {
    console.error('LINE push failed', String(e))
    return 0
  }
}

/** A friend's display name, or null (not a friend of this bot, or LINE is down). */
export async function getProfileName(token, userId) {
  try {
    const res = await fetch(`${API}/profile/${encodeURIComponent(userId)}`, { headers: { authorization: `Bearer ${token}` } })
    if (!res.ok) return null
    return (await res.json()).displayName || null
  } catch {
    return null
  }
}
