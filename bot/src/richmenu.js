// Rich menus set through the Messaging API (POST /api/richmenu?bot=main|family, header x-admin-key).
// Images are drawn from bot/richmenu/menus.html and served by the web app at /richmenu/<bot>.png.
import { SITE } from './dailyQuiz.js'

const LIFF = 'https://liff.line.me/2013046936-1Bz8Khr2'
const W = 2500

/** Tiles in reading order; each row is split evenly. */
export const MENUS = {
  // Family bot: three big buttons, nothing to type.
  family: {
    name: 'family-v1', chatBarText: 'เมนูครอบครัว', height: 843, rows: [[
      { label: 'สรุปวันนี้', action: { type: 'message', text: 'สรุปวันนี้' } },
      { label: 'หน้าสถิติ', action: { type: 'message', text: 'สถิติ' } },
      { label: 'วิธีใช้', action: { type: 'message', text: 'วิธีใช้' } },
    ]],
  },
  // Bot 1: the three tiles set in OA Manager, plus the daily quiz and the family link.
  main: {
    name: 'main-v2', chatBarText: 'เปิดเมนู', height: 1686, rows: [[
      { label: 'วิธีใช้', action: { type: 'message', text: 'วิธีใช้' } },
      { label: 'รู้ทัน AI', action: { type: 'uri', uri: `${LIFF}?tab=learn` } },
      { label: 'เปิดแอป', action: { type: 'uri', uri: LIFF } },
    ], [
      { label: 'ควิซวันนี้', action: { type: 'message', text: 'ควิซ' } },
      { label: 'รับควิซทุกเช้า', action: { type: 'message', text: 'ควิซรายวัน' } },
      { label: 'ให้ลูกหลานดูผล', action: { type: 'message', text: 'ลิงก์ครอบครัว' } },
    ]],
  },
}

/** LINE rich menu object: tiles become tap areas of equal size. */
export function richMenuBody(menu) {
  const rowH = Math.floor(menu.height / menu.rows.length)
  const areas = menu.rows.flatMap((row, r) => {
    const w = Math.floor(W / row.length)
    return row.map((t, i) => ({
      bounds: { x: i * w, y: r * rowH, width: i === row.length - 1 ? W - i * w : w, height: r === menu.rows.length - 1 ? menu.height - r * rowH : rowH },
      action: { ...t.action, label: t.label },
    }))
  })
  return { size: { width: W, height: menu.height }, selected: true, name: menu.name, chatBarText: menu.chatBarText, areas }
}

const api = (token, path, init = {}, host = 'api.line.me') =>
  fetch(`https://${host}/v2/bot${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, ...init.headers } }).then(async (r) => {
    if (!r.ok) throw new Error(`${path} ${r.status} ${await r.text()}`)
    return r.headers.get('content-type')?.includes('json') ? r.json() : null
  })

/** Create the menu, upload its picture, make it everyone's default, then delete older menus of the same bot. */
export async function installMenu(token, key, { imageBase = SITE } = {}) {
  const menu = MENUS[key]
  const img = await fetch(`${imageBase}richmenu/${key}.png`)
  if (!img.ok) throw new Error(`image ${img.status}`)
  const { richMenuId } = await api(token, '/richmenu', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(richMenuBody(menu)) })
  await api(token, `/richmenu/${richMenuId}/content`, { method: 'POST', headers: { 'content-type': 'image/png' }, body: await img.arrayBuffer() }, 'api-data.line.me')
  await api(token, `/user/all/richmenu/${richMenuId}`, { method: 'POST' })
  const { richmenus = [] } = await api(token, '/richmenu/list')
  const old = richmenus.filter((m) => m.richMenuId !== richMenuId)
  await Promise.all(old.map((m) => api(token, `/richmenu/${m.richMenuId}`, { method: 'DELETE' })))
  return { richMenuId, removed: old.length }
}
