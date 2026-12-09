// Family sharing. Order: LIFF shareTargetPicker (inside LINE) → Web Share → LINE share URL.
// LIFF only loads when VITE_LIFF_ID is set, so the plain web version never depends on LINE.

const LIFF_ID = import.meta.env.VITE_LIFF_ID
let liffPromise = null

export function initLiff() {
  if (!LIFF_ID) return Promise.resolve(null)
  liffPromise ??= import('@line/liff')
    .then(async ({ default: liff }) => {
      await liff.init({ liffId: LIFF_ID })
      return liff
    })
    .catch(() => null) // LINE outage or wrong ID: fall back to plain web
  return liffPromise
}

import { LINK_PATTERN } from './links.js'

const EMOJI = { red: '🔴', orange: '🟠', grey: '⚪', green: '🟢' }
const COLOR = { red: '#B71C1C', orange: '#B45309', grey: '#475569', green: '#1B5E20' }

/**
 * Text shared into the app from another app (PWA share target: ?title=&text=&url=).
 * Android often repeats the link in both text and url, and the title is often the page name,
 * so drop any part already contained in another.
 */
export function sharedInput(params) {
  const parts = ['title', 'text', 'url'].map((k) => params.get(k)?.trim()).filter(Boolean)
  return parts.filter((p, i) => !parts.some((o, j) => j !== i && o.includes(p) && (o !== p || j < i))).join('\n')
}

const MAX_QUOTE = 300

/**
 * The checked message, safe to forward: links become "bit[.]ly/abc" so LINE cannot turn them
 * into something the family can tap. Long messages are cut.
 */
export function quotedMessage(result) {
  const text = (result.parts ?? []).map((p) => p.text).join('').trim()
  if (!text) return ''
  const safe = text.replace(LINK_PATTERN, (m) => m.replace(/^http(s?):\/\//i, 'hxxp$1://').replaceAll('.', '[.]'))
  return safe.length > MAX_QUOTE ? `${safe.slice(0, MAX_QUOTE)}…` : safe
}

export function shareText(result, appUrl) {
  const quote = quotedMessage(result)
  return [
    'ช่วยดูข้อความนี้ให้หน่อยนะ',
    quote ? `ข้อความที่ได้รับ (ลิงก์ถูกปิดไว้ กดไม่ได้):\n「${quote}」` : '',
    `แอป "เช็กก่อนส่ง" ตรวจแล้วบอกว่า: ${EMOJI[result.key]} ${result.title}`,
    result.reasons[0] ? `เหตุผล: ${result.reasons[0]}` : '',
    result.source ? `ที่มา: ${result.source.sourceName} ${result.source.url}` : '',
    `ลองเช็กเองได้ที่ ${appUrl}`,
  ].filter(Boolean).join('\n')
}

function flexCard(result, appUrl) {
  const quote = quotedMessage(result)
  return {
    type: 'flex',
    altText: `${EMOJI[result.key]} ${result.title} — ช่วยดูข้อความนี้ให้หน่อยนะ`,
    contents: {
      type: 'bubble',
      header: {
        type: 'box', layout: 'vertical', backgroundColor: COLOR[result.key], paddingAll: '16px',
        contents: [{ type: 'text', text: `${EMOJI[result.key]} ${result.title}`, color: '#FFFFFF', weight: 'bold', size: 'lg', wrap: true }],
      },
      body: {
        type: 'box', layout: 'vertical', spacing: 'md',
        contents: [
          { type: 'text', text: 'ช่วยดูข้อความนี้ให้หน่อยนะ', weight: 'bold', size: 'md', wrap: true },
          ...(quote ? [{
            type: 'box', layout: 'vertical', backgroundColor: '#F1F5F9', cornerRadius: '8px', paddingAll: '12px', spacing: 'xs',
            contents: [
              { type: 'text', text: 'ข้อความที่ได้รับ (ลิงก์ถูกปิดไว้ กดไม่ได้)', size: 'xs', color: '#64748B', wrap: true },
              { type: 'text', text: quote, size: 'sm', color: '#0F172A', wrap: true },
            ],
          }] : []),
          { type: 'text', text: result.reasons[0] ?? '', size: 'sm', color: '#334155', wrap: true },
          ...(result.source ? [{ type: 'text', text: `ที่มา: ${result.source.sourceName}`, size: 'xs', color: '#64748B', wrap: true }] : []),
        ],
      },
      footer: {
        type: 'box', layout: 'vertical',
        contents: [{ type: 'button', style: 'primary', color: '#13294B', action: { type: 'uri', label: 'เปิดแอปเช็กก่อนส่ง', uri: appUrl } }],
      },
    },
  }
}

/** @returns {Promise<'liff'|'native'|'line-url'|'cancelled'>} */
export async function shareResult(result) {
  const appUrl = LIFF_ID ? `https://liff.line.me/${LIFF_ID}` : window.location.href.split('#')[0]
  const liff = await initLiff()
  if (liff?.isApiAvailable?.('shareTargetPicker')) {
    try {
      const res = await liff.shareTargetPicker([flexCard(result, appUrl)])
      return res ? 'liff' : 'cancelled'
    } catch {
      /* fall through to the next method */
    }
  }
  const text = shareText(result, appUrl)
  if (navigator.share) {
    try {
      await navigator.share({ text })
      return 'native'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled'
    }
  }
  window.open(`https://line.me/R/share?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  return 'line-url'
}
