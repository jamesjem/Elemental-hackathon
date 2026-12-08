// Calibrates MIN_SIMILARITY in src/factcheck.js: top fact-check score for each labelled test message.
// Fake news should score high (a fact-check exists), normal messages low (no false "already checked" match).
// --final: measure what users get (default cut-off + same-claim judge) instead of raw scores.
// Usage: node scripts/eval-factchecks.mjs [--final] [csv ...]   (uses the deployed bot; ~4.5 s per message for the rate limit)
import { readFileSync, writeFileSync } from 'node:fs'
import { parseCsv } from '../../web/eval/csv.js'

const BOT = process.env.EVAL_BOT ?? 'https://check-before-send-bot.checkbot-2569.workers.dev/api/factcheck'
const final = process.argv.includes('--final')
const args = process.argv.slice(2).filter((a) => a !== '--final')
const files = args.length ? args : ['dev.csv', 'holdout.csv', 'hard.csv'].map((f) => `../web/eval/${f}`)
const rows = []
for (const f of files) {
  const [header, ...data] = parseCsv(readFileSync(f, 'utf8').replace(/^﻿/, ''))
  for (const r of data) rows.push({ label: r[header.indexOf('label')], text: r[header.indexOf('text')] })
}
// EVAL_LABELS=fake,normal to test only some labels (faster)
const only = process.env.EVAL_LABELS?.split(',')
const picked = only ? rows.filter((r) => only.includes(r.label)) : rows
const out = []
for (const [i, r] of picked.entries()) {
  const res = await fetch(BOT, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://jamesjem.github.io' }, body: JSON.stringify(final ? { text: r.text } : { text: r.text, min: 0.3 }) })
  const top = res.ok ? ((await res.json()).matches ?? [])[0] : null
  out.push({ ...r, score: top?.score ?? 0, verdict: top?.verdict ?? '', title: top?.title ?? '' })
  process.stdout.write(`\r${i + 1}/${picked.length}`)
  await new Promise((ok) => setTimeout(ok, 4500))
}
writeFileSync(new URL(`../data/factcheck-${final ? 'final' : 'scores'}.json`, import.meta.url), JSON.stringify(out, null, 1))
if (final) {
  for (const l of ['fake', 'scam', 'normal']) {
    const all = out.filter((r) => r.label === l)
    console.log(`\n${l}: matched ${all.filter((r) => r.title).length}/${all.length}`)
    for (const r of all.filter((x) => x.title)) console.log(`  ${r.verdict} | ${r.text.slice(0, 45)} → ${r.title.slice(0, 55)}`)
  }
  process.exit(0)
}
for (const t of [0.55, 0.6, 0.62, 0.65, 0.68, 0.7, 0.75]) {
  const hit = (l) => out.filter((r) => r.label === l && r.score >= t).length
  const n = (l) => out.filter((r) => r.label === l).length
  console.log(`\nmin ${t}: fake matched ${hit('fake')}/${n('fake')} · scam matched ${hit('scam')}/${n('scam')} · normal matched (wrong) ${hit('normal')}/${n('normal')}`)
}
