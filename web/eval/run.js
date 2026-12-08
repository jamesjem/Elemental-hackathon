// Accuracy check for the pitch: runs every message in a CSV through the same check the app uses.
//   npm run eval                 rules + link age + AI reading (via the bot, ~4 s per message)
//   npm run eval -- --offline    rules only (fast, no internet)
//   npm run eval -- other.csv    another file
// CSV columns: label,text   label = scam (หลอกเงิน/ข้อมูล), fake (ข่าวปลอม) or normal (ข้อความปกติ)
// Writes eval/results.csv with each message's verdict, so the team can see what was missed.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkMessage } from '../src/lib/check.js'
import { checkRules } from '../src/lib/rules.js'
import { decide } from '../src/lib/verdict.js'

const here = dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const offline = args.includes('--offline')
const file = args.find((a) => !a.startsWith('--')) ?? join(here, 'messages.csv')
const BOT = process.env.EVAL_BOT ?? 'https://check-before-send-bot.checkbot-2569.workers.dev/api/analyze'
const GAP_MS = 4500 // the bot allows 15 AI readings a minute

/** Minimal CSV (quotes, commas and line breaks inside quotes), as Google Sheets exports it. */
function parseCsv(src) {
  const rows = [[]]
  let cell = ''
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') (cell += '"'), i++
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') rows.at(-1).push(cell), (cell = '')
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      rows.at(-1).push(cell), (cell = ''), rows.push([])
    } else cell += c
  }
  rows.at(-1).push(cell)
  return rows.filter((r) => r.some((x) => x.trim()))
}

const csvCell = (s) => `"${String(s).replaceAll('"', '""')}"`

async function analyze(text) {
  const res = await fetch(BOT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://jamesjem.github.io' },
    body: JSON.stringify({ text: text.slice(0, 2000) }),
  })
  return res.ok ? (await res.json()).ai : null
}

const [header, ...rows] = parseCsv(readFileSync(file, 'utf8').replace(/^﻿/, ''))
const col = (name) => header.findIndex((h) => h.trim().toLowerCase() === name)
const [li, ti] = [col('label'), col('text')]
if (li < 0 || ti < 0) throw new Error('CSV ต้องมีหัวคอลัมน์ label และ text')
const items = rows.map((r) => ({ label: r[li].trim().toLowerCase(), text: r[ti].trim() })).filter((x) => x.text)
const bad = items.filter((x) => !['scam', 'fake', 'normal'].includes(x.label))
if (bad.length) throw new Error(`label ต้องเป็น scam, fake หรือ normal: ${bad.map((x) => x.label).join(', ')}`)

console.log(`ตรวจ ${items.length} ข้อความ ${offline ? '(กฎอย่างเดียว)' : '(กฎ + อายุเว็บ + AI ช่วยอ่าน)'}…`)
const out = []
for (const [i, x] of items.entries()) {
  let v
  if (offline) v = decide(checkRules(x.text), null, null)
  else {
    const { rules, ai } = await checkMessage(x.text, { analyze })
    v = decide(rules, null, ai)
    if (i < items.length - 1) await new Promise((ok) => setTimeout(ok, GAP_MS))
  }
  out.push({ ...x, key: v.key, basis: v.basis, reason: v.reasons[0] ?? '' })
  process.stdout.write(`\r${i + 1}/${items.length}`)
}
console.log('\n')

const warned = (r) => r.key === 'red' || r.key === 'orange'
const report = (label, name) => {
  const g = out.filter((r) => r.label === label)
  if (!g.length) return
  const n = (k) => g.filter((r) => r.key === k).length
  const pct = (a) => `${Math.round((a / g.length) * 100)}%`
  const w = g.filter(warned).length
  console.log(`${name} ${g.length} ข้อความ`)
  console.log(`  เตือน (แดง/ส้ม): ${w} = ${pct(w)}   [แดง ${n('red')} · ส้ม ${n('orange')} · เทา ${n('grey')} · เขียว ${n('green')}]`)
}
report('scam', 'ข้อความหลอก')
report('fake', 'ข่าวปลอม')
const normal = out.filter((r) => r.label === 'normal')
if (normal.length) {
  const fa = normal.filter(warned).length
  console.log(`ข้อความปกติ ${normal.length} ข้อความ`)
  console.log(`  เตือนผิด (แดง/ส้ม): ${fa} = ${Math.round((fa / normal.length) * 100)}%`)
}

const resultFile = join(here, 'results.csv')
writeFileSync(resultFile, '﻿' + ['label,result,basis,first_reason,text', ...out.map((r) => [r.label, r.key, r.basis, r.reason, r.text].map(csvCell).join(','))].join('\n'))
console.log(`\nผลรายข้อความ: ${resultFile} (เปิดใน Google Sheets ได้)`)
