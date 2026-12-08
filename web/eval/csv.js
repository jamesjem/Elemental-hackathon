// Small CSV reader (quoted cells, "" escapes, CRLF). Shared by run.js and make-examples.mjs.
export function parseCsv(src) {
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
