// Draws the rich menu pictures from MENUS (src/richmenu.js) into web/public/richmenu/<bot>.png.
// Run: cd bot && npm i --no-save playwright && npx playwright install chromium && node richmenu/render.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { MENUS } from '../src/richmenu.js'

const ICON = {
  question: 'M9.2 9a3 3 0 115.6 1.5c-.8 1-2.8 1.8-2.8 3.5M12 17.5v.5M12 21a9 9 0 100-18 9 9 0 000 18z',
  check: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8 12.5l2.8 2.8L16.5 9.5',
  chart: 'M4 20h16M7 16v-4M12 16V7M17 16v-9',
  book: 'M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5zM4 20.5A2.5 2.5 0 006.5 23H20',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3zM8.8 12l2.2 2.2 4.2-4.4',
  quiz: 'M4 4h16v12H8l-4 4zM9.5 8.5a2.5 2.5 0 114 2c-.7.5-1.5.9-1.5 1.8M12 14v.1',
  bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
  family: 'M8 11a3 3 0 100-6 3 3 0 000 6zM17 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM2.5 20a5.5 5.5 0 0111 0M13.5 20a4 4 0 017.5-2',
}
// Look of each tile, by label: icon, icon background, small line under the title.
const LOOK = {
  'วิธีใช้': ['question', '#FBBF24', null],
  'รู้ทัน AI': ['book', '#DCEEFB', 'Deepfake · ข่าวปลอม'],
  'เปิดแอป': ['shield', '#D1FAE5', 'ตรวจ · ฝึกจับโกง'],
  'ควิซวันนี้': ['quiz', '#FBBF24', 'เล่น 1 ข้อ ตอนนี้เลย'],
  'รับควิซทุกเช้า': ['bell', '#DCEEFB', 'ส่งให้ 8 โมงทุกวัน'],
  'ให้ลูกหลานดูผล': ['family', '#D1FAE5', 'ขอรหัสครอบครัว'],
  'สรุปวันนี้': ['check', '#FBBF24', 'ท่านตอบควิซถูกไหม'],
  'หน้าสถิติ': ['chart', '#DCEEFB', 'ผลทั้งสัปดาห์'],
}
const SUB = { main: { 'วิธีใช้': 'ส่งต่อข้อความมาตรวจ' }, family: { 'วิธีใช้': 'ใส่รหัส 6 หลัก' } }

const font = fileURLToPath(new URL('../../web/node_modules/@fontsource/ibm-plex-sans-thai/files/ibm-plex-sans-thai-thai-700-normal.woff2', import.meta.url))
const fontLatin = font.replace('-thai-700', '-latin-700')
// setContent pages can't load file:// fonts, so embed them.
const dataUrl = (f) => `data:font/woff2;base64,${readFileSync(f).toString('base64')}`

function html(key) {
  const m = MENUS[key]
  const rowH = m.height / m.rows.length
  const big = rowH > 600
  const tiles = m.rows.map((row) => `<div class="row">${row.map((t) => {
    const [icon, bg, sub] = LOOK[t.label]
    return `<div class="tile"><div class="ic" style="background:${bg}"><svg viewBox="0 0 24 24"><path d="${ICON[icon]}"/></svg></div>
      <div class="t">${t.label}</div><div class="s">${SUB[key]?.[t.label] ?? sub}</div></div>`
  }).join('')}</div>`).join('')
  return `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: P; src: url(${dataUrl(font)}); unicode-range: U+0E00-0E7F; }
  @font-face { font-family: P; src: url(${dataUrl(fontLatin)}); }
  body { margin: 0; width: 2500px; height: ${m.height}px; background: #13294B; font-family: P; overflow: hidden }
  .row { display: flex; height: ${rowH}px; border-top: 4px solid #2B4166 } .row:first-child { border-top: 0 }
  .tile { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; border-left: 4px solid #2B4166 }
  .tile:first-child { border-left: 0 }
  .ic { width: ${big ? 230 : 270}px; height: ${big ? 230 : 270}px; border-radius: 70px; display: grid; place-items: center }
  svg { width: 62%; height: 62%; fill: none; stroke: #13294B; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round }
  .t { color: #fff; font-size: ${big ? 104 : 130}px; font-weight: 700; white-space: nowrap; line-height: 1.25; margin-top: 18px }
  .s { color: #FCD34D; font-size: ${big ? 60 : 66}px; font-weight: 700; line-height: 1.2 }
  </style>${tiles}`
}

const { chromium } = await import('playwright')
const browser = await chromium.launch()
for (const key of Object.keys(MENUS)) {
  const page = await browser.newPage({ viewport: { width: 2500, height: MENUS[key].height } })
  await page.setContent(html(key), { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  const out = fileURLToPath(new URL(`../../web/public/richmenu/${key}.png`, import.meta.url))
  writeFileSync(out, await page.screenshot({ type: 'png' }))
  console.log('wrote', out)
}
await browser.close()
