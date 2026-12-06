# Zero-Burn Smoke Map ("ควันไปไหน") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Thai mobile web app, opened from a link, with two parts. Farmers compare the cost of burning crop residue with not burning it; the team uses this during farmer interviews. Teachers see whether satellite hotspots upwind may send smoke to their school, along with today's PM2.5 color band and one line of advice.

**Architecture:** A static site in `fire-air/web/` (plain HTML, CSS and ES modules, no build step) served by GitHub Pages. NASA FIRMS hotspot CSVs send no CORS header, so a stdlib Python script fetches them into `web/data/fires.json`. A GitHub Actions workflow runs that script every 3 hours and redeploys. The browser calls Open-Meteo directly (CORS `*`) for wind and modeled PM2.5. Pure logic lives in `web/lib/` and is unit-tested with `node --test`. DOM views live in `web/views/` and are checked in a browser. A service worker keeps the app usable offline.

**Tech Stack:** JavaScript ES modules, HTML, CSS · Leaflet 1.9.4 (vendored) with OpenStreetMap tiles · Python ≥ 3.10 stdlib · `node:test` (Node ≥ 20.1; local Node is 26) · Python `unittest` · GitHub Actions (checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5) and GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-05-zero-burn-smoke-map-design.md`. Below, "master spec" means `zero_burn_carbon_subsidized_tractor_network_master_spec_claude_opus_5_5.md`, which is AI-written and unverified.

## Global Constraints

- The UI is Thai only, in a plain voice. Say `ฟางข้าว` / `ใบอ้อย`, never `ชีวมวล`. Say `เงินเหลือเข้ากระเป๋าจริง`, never `มูลค่าสุทธิ` (master spec §7.2).
- Every money result carries the badge `ประมาณการ`. Every data value shows its time or age. A source that fails shows `ข้อมูลไม่พร้อม`. Stale hotspot data is never presented as current (spec §5).
- Smoke wording says `มีโอกาส`. It never says `แน่นอน` or uses other certain wording (spec §5).
- Readability (master spec §7.2): base font 18px and nothing below 16px; tap targets at least 56px tall; text-to-background contrast at least 7:1; hero numbers 32px; `font-variant-numeric: tabular-nums` on numbers; connection status always visible in the header.
- No accounts and no personal data. Saved places live only in `localStorage`. Coordinates sent to Open-Meteo are rounded to 2 decimals (about 1 km).
- No build step and no runtime npm packages. Leaflet 1.9.4 is vendored under `web/vendor/leaflet/`. Tests use only `node:test`, `node:assert` and Python `unittest`.
- Every URL inside `web/` that points at our own site is relative, because Pages serves the site under `/Elemental-hackathon/`. Third-party URLs (Open-Meteo, OpenStreetMap tiles) stay absolute `https://`.
- Our code never turns strings into HTML (`innerHTML`, `outerHTML`, `insertAdjacentHTML`). Build DOM with `el()` from `web/views/ui.js`. Leaflet's `divIcon` gets an element built with `el()` (its `html` option accepts an `HTMLElement`). The one HTML string we hand to a library is Leaflet's constant OpenStreetMap attribution.
- Network timeouts: 8 000 ms for data loaders, 5 000 ms for the service worker's network-first fetch.
- Git: work on branch `worktree-fire-air-app` inside the worktree `/home/baramee/Elemental-hackathon/.claude/worktrees/fire-air-app` (the repo root for every path in this plan). Never `cd` into `/home/baramee/Elemental-hackathon` itself: that checkout is `main` and is shared with other agents. Stage explicit paths only (`fire-air/…`, `.github/workflows/fire-air.yml`, `docs/superpowers/…`). Never run `git add -A` or `git add .`, because `ether/` belongs to another agent. Each commit message ends with a `Co-Authored-By: Claude <model> <noreply@anthropic.com>` trailer naming the model that wrote the commit, as that agent's own attribution instructions give it (for example `Claude Sonnet 5.5` or `Claude Opus 5.5`). The trailer text in the commit commands below is an example. Pushing, opening a PR and enabling Pages happen only after the user says yes (Task 11).
- Run commands from `fire-air/` unless a step says otherwise.

## Review Focus

1. **No signal or weak signal at the farm.** Every data card settles to `ข้อมูลไม่พร้อม` within 8 s and never spins forever. The calculator works offline. → Task 6 hang/offline tests; Task 10 offline check.
2. **The hotspot feed is stale or broken** (the workflow stopped, or FIRMS serves empty or HTML files). The school card must say `ข้อมูลไม่พร้อม`, never "no hotspots". → Task 3 stale test; Task 5 empty-file and HTML-file tests.
3. **Location permission is denied, ignored or unsupported.** The user sees a Thai message, the school page offers a map tap instead, and nothing gets stuck. → Task 6 `getPosition` tests; Task 8 browser check.
4. **Messy numbers typed during interviews** (empty, `1,500`, Thai digits `๓๕๐`, negatives, area 0). Results stay sane, and the screen never shows `NaN` or `-0`. → Task 1 `parseNumber` test; Task 4 zero-area test.
5. **The device is not set to Thailand** (for example, a judge's laptop). Times show in Bangkok time with the Thai year. → Task 1 `thaiTime` test.

## File Map

```
fire-air/
  package.json  .gitignore  README.md
  fetch_fires.py  test_fetch_fires.py        FIRMS CSV → web/data/fires.json
  test/*.test.js                             node:test suites
  web/
    index.html  styles.css  app.js           shell, design tokens, router
    manifest.webmanifest  icon.svg  sw.js  precache.json
    lib/    config.js geo.js format.js pm25.js smoke.js calc.js data.js place.js   (pure, unit-tested)
    views/  ui.js map.js home.js school.js farmer.js                               (DOM, browser-checked)
    vendor/leaflet/  leaflet.js leaflet.css LICENSE
    data/fires.json                          generated, git-ignored
.github/workflows/fire-air.yml
```

A "place" is `{lat: number, lon: number}`, sometimes with `name: string`. A "fire" is `{lat, lon, t: ISO-UTC string, c: 'nominal'|'high'}`.

---

### Task 1: Skeleton, geo math, Thai formatting

**Files:**
- Create: `fire-air/package.json`, `fire-air/.gitignore`, `fire-air/web/lib/geo.js`, `fire-air/web/lib/format.js`
- Test: `fire-air/test/geo.test.js`, `fire-air/test/format.test.js`

**Interfaces:**
- Produces `web/lib/geo.js`:
  - `distanceKm(a, b): number`: haversine with Earth radius 6371 km
  - `bearingDeg(from, to): number`: initial bearing in [0, 360)
  - `angleDiffDeg(a, b): number`: smallest difference in [0, 180]
  - `destinationPoint(from, bearingDeg, distanceKm): {lat, lon}`
  - `sectorPolygon(center, centerBearingDeg, halfWidthDeg, radiusKm, steps = 12): {lat, lon}[]`: returns `[center, ...arc]`, where the arc has `steps + 1` points from `centerBearing − halfWidth` to `centerBearing + halfWidth`
  - `compassTh(deg): string`: 8 Thai directions
- Produces `web/lib/format.js`:
  - `parseNumber(text): number`: result ≥ 0; strips spaces and commas; maps Thai digits ๐–๙; invalid, negative or missing input → 0
  - `bahtText(n): string`: magnitude in whole baht, e.g. `'3,500 บาท'`
  - `netText(n): string`: `'ได้ 500 บาท'` / `'จ่าย 3,000 บาท'` / `'0 บาท'`
  - `thaiTime(isoUtc): string`: Bangkok time with the Thai year, ending `' น.'`; invalid input → `''`
  - `clockText(localIso): string`: `'2026-12-05T18:30'` → `'18:30 น.'`
  - `hoursSince(isoUtc, now = new Date()): number`: invalid or missing input → `Infinity`
  - `ageText(isoUtc, now = new Date()): string`

- [ ] **Step 1: Branch and scaffolding**

```bash
cd /home/baramee/Elemental-hackathon/.claude/worktrees/fire-air-app   # branch worktree-fire-air-app already exists; do not create or switch branches
```

Create `fire-air/package.json` as `{"name": "fire-air", "private": true, "type": "module", "scripts": {"test": "node --test"}}`. Create `fire-air/.gitignore` with the two lines `web/data/` and `__pycache__/`.

- [ ] **Step 2: Write the failing tests**

`fire-air/test/geo.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, bearingDeg, angleDiffDeg, destinationPoint, sectorPolygon, compassTh } from '../web/lib/geo.js';

const near = (actual, expected, tol) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${actual} is not within ${tol} of ${expected}`);

test('distanceKm: one degree of latitude is 111.195 km', () => {
  near(distanceKm({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }), 111.195, 0.001);
  assert.equal(distanceKm({ lat: 18.79, lon: 98.99 }, { lat: 18.79, lon: 98.99 }), 0);
});

test('distanceKm: Bangkok to Chiang Mai is about 582.46 km', () => {
  near(distanceKm({ lat: 13.7563, lon: 100.5018 }, { lat: 18.7883, lon: 98.9853 }), 582.46, 0.05);
});

test('bearingDeg: cardinal directions in [0, 360)', () => {
  const o = { lat: 0, lon: 0 };
  near(bearingDeg(o, { lat: 1, lon: 0 }), 0, 1e-9);
  near(bearingDeg(o, { lat: 0, lon: 1 }), 90, 1e-9);
  near(bearingDeg(o, { lat: -1, lon: 0 }), 180, 1e-9);
  near(bearingDeg(o, { lat: 0, lon: -1 }), 270, 1e-9);
});

test('angleDiffDeg wraps around north', () => {
  assert.equal(angleDiffDeg(350, 10), 20);
  assert.equal(angleDiffDeg(10, 350), 20);
  assert.equal(angleDiffDeg(0, 180), 180);
  assert.equal(angleDiffDeg(90, 90), 0);
  assert.equal(angleDiffDeg(0, 360), 0);
});

test('destinationPoint travels the given distance and direction', () => {
  const p = destinationPoint({ lat: 0, lon: 0 }, 90, 111.19492664455873);
  near(p.lat, 0, 1e-9);
  near(p.lon, 1, 1e-9);
  const school = { lat: 18.79, lon: 98.99 };
  near(distanceKm(school, destinationPoint(school, 225, 30)), 30, 1e-6);
});

test('sectorPolygon: center, then an arc of steps + 1 points', () => {
  const c = { lat: 18.79, lon: 98.99 };
  const poly = sectorPolygon(c, 0, 45, 30, 12);
  assert.equal(poly.length, 14);
  assert.deepEqual(poly[0], c);
  for (const p of poly.slice(1)) near(distanceKm(c, p), 30, 1e-6);
  near(bearingDeg(c, poly[1]), 315, 1e-6);
  near(bearingDeg(c, poly[13]), 45, 1e-6);
});

test('compassTh names 8 directions in Thai', () => {
  assert.equal(compassTh(0), 'เหนือ');
  assert.equal(compassTh(22), 'เหนือ');
  assert.equal(compassTh(23), 'ตะวันออกเฉียงเหนือ');
  assert.equal(compassTh(90), 'ตะวันออก');
  assert.equal(compassTh(180), 'ใต้');
  assert.equal(compassTh(225), 'ตะวันตกเฉียงใต้');
  assert.equal(compassTh(270), 'ตะวันตก');
  assert.equal(compassTh(359), 'เหนือ');
  assert.equal(compassTh(-90), 'ตะวันตก');
  assert.equal(compassTh(495), 'ตะวันออกเฉียงใต้');
});
```

`fire-air/test/format.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNumber, bahtText, netText, thaiTime, clockText, hoursSince, ageText } from '../web/lib/format.js';

test('parseNumber accepts messy interview input', () => {
  assert.equal(parseNumber(''), 0);
  assert.equal(parseNumber('   '), 0);
  assert.equal(parseNumber('abc'), 0);
  assert.equal(parseNumber('1,500'), 1500);
  assert.equal(parseNumber(' 300 '), 300);
  assert.equal(parseNumber('๓๕๐'), 350);
  assert.equal(parseNumber('12.5'), 12.5);
  assert.equal(parseNumber('-200'), 0);
  assert.equal(parseNumber(undefined), 0);
});

test('bahtText and netText speak plain Thai', () => {
  assert.equal(bahtText(3500), '3,500 บาท');
  assert.equal(bahtText(299.6), '300 บาท');
  assert.equal(bahtText(-3000), '3,000 บาท');
  assert.equal(netText(500), 'ได้ 500 บาท');
  assert.equal(netText(-3000), 'จ่าย 3,000 บาท');
  assert.equal(netText(0), '0 บาท');
  assert.equal(netText(-0.4), '0 บาท');
});

test('thaiTime shows Bangkok time and the Thai year on any device', () => {
  const s = thaiTime('2026-12-05T06:54:00Z');
  assert.ok(s.includes('13:54'), s);
  assert.ok(s.includes('2569'), s);
  assert.ok(s.endsWith(' น.'), s);
  assert.equal(thaiTime('not a date'), '');
});

test('clockText reads Open-Meteo local times', () => {
  assert.equal(clockText('2026-12-05T18:30'), '18:30 น.');
});

test('hoursSince and ageText', () => {
  const now = new Date('2026-12-05T12:00:00Z');
  assert.equal(hoursSince('2026-12-05T09:00:00Z', now), 3);
  assert.equal(hoursSince('not a date', now), Infinity);
  assert.equal(hoursSince(null, now), Infinity);
  assert.equal(ageText('2026-12-05T11:59:40Z', now), 'เมื่อสักครู่');
  assert.equal(ageText('2026-12-05T12:30:00Z', now), 'เมื่อสักครู่');
  assert.equal(ageText('2026-12-05T11:15:00Z', now), '45 นาทีที่แล้ว');
  assert.equal(ageText('2026-12-05T09:00:00Z', now), '3 ชม.ที่แล้ว');
  assert.equal(ageText('2026-12-02T12:00:00Z', now), '3 วันที่แล้ว');
});
```

- [ ] **Step 3: Run the tests and see them fail**

Run: `npm test`
Expected: FAIL with `Cannot find module …/web/lib/geo.js`

- [ ] **Step 4: Implement `geo.js` and `format.js` with the signatures above**

- `compassTh`: normalize to [0, 360), then index `Math.round(deg / 45) % 8` into `['เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันออก', 'ตะวันออกเฉียงใต้', 'ใต้', 'ตะวันตกเฉียงใต้', 'ตะวันตก', 'ตะวันตกเฉียงเหนือ']`.
- `thaiTime`: use `new Intl.DateTimeFormat('th-TH', {timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'})` and append `' น.'`. Node 26 prints `5 ธ.ค. 2569 13:54`.
- `ageText`: `minutes = floor(Δ / 60000)`. Under 1 minute, including future times → `เมื่อสักครู่`. Under 60 minutes → `N นาทีที่แล้ว`. Under 48 hours → `N ชม.ที่แล้ว`. Otherwise → `N วันที่แล้ว`.
- `bahtText`: `Math.round(Math.abs(n)).toLocaleString('th-TH') + ' บาท'`.
- `netText`: round first; a rounded value of 0, including −0, gives `'0 บาท'`.

- [ ] **Step 5: Run the tests and see them pass**

Run: `npm test`
Expected: PASS, 12 tests, 0 failures

- [ ] **Step 6: Commit** (the spec and this plan are already committed)

```bash
cd /home/baramee/Elemental-hackathon/.claude/worktrees/fire-air-app
git add fire-air/package.json fire-air/.gitignore fire-air/web/lib/geo.js fire-air/web/lib/format.js fire-air/test/geo.test.js fire-air/test/format.test.js
git commit -m "feat(fire-air): geo math and Thai formatting helpers" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: PM2.5 color bands and 24-hour mean

**Files:**
- Create: `fire-air/web/lib/pm25.js`
- Test: `fire-air/test/pm25.test.js`

**Interfaces:**
- Produces:
  - `PM25_BANDS: {key, max, label, color, advice}[]`, in this order (PCD thresholds from 1 Jun 2023, for 24-hour means):

| key | max | label | color | advice (builder's paraphrase, team verifies) |
|---|---|---|---|---|
| blue | 15.0 | ดีมาก | #3BCCFF | ทำกิจกรรมกลางแจ้งได้ตามปกติ |
| green | 25.0 | ดี | #92D050 | ทำกิจกรรมกลางแจ้งได้ตามปกติ |
| yellow | 37.5 | ปานกลาง | #FFFF00 | นักเรียนที่เป็นภูมิแพ้หรือหอบหืด ควรลดเวลาทำกิจกรรมกลางแจ้ง |
| orange | 75.0 | เริ่มมีผลกระทบต่อสุขภาพ | #FFA200 | ลดเวลาทำกิจกรรมกลางแจ้ง และให้นักเรียนที่ต้องอยู่กลางแจ้งใส่หน้ากากกันฝุ่น |
| red | Infinity | มีผลกระทบต่อสุขภาพ | #F04646 | งดกิจกรรมกลางแจ้ง ให้นักเรียนอยู่ในห้องและปิดหน้าต่าง |

  - `pm25Band(value): band | null`: round to 1 decimal, then return the first band where `value <= max`. Null, non-finite or negative input → `null`.
  - `mean24h(times: string[], values: (number|null)[], nowLocal: string): number | null`: `times` and `nowLocal` are Open-Meteo local strings `YYYY-MM-DDTHH:MM`. Average the finite values whose time is in `(now − 24 h, now]`, and round the result to 1 decimal. Return `null` if fewer than 18 finite values fall in the window. For the arithmetic, parse with `Date.parse(t + 'Z')`; every string is in the same zone, so the offsets cancel.

- [ ] **Step 1: Write the failing test** `fire-air/test/pm25.test.js`

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PM25_BANDS, pm25Band, mean24h } from '../web/lib/pm25.js';

const hours = Array.from({ length: 48 }, (_, i) => new Date(Date.UTC(2026, 11, 4, i)).toISOString().slice(0, 16));

test('pm25Band follows the PCD 2023 thresholds', () => {
  const key = (v) => pm25Band(v)?.key ?? null;
  assert.equal(key(0), 'blue');
  assert.equal(key(15.0), 'blue');
  assert.equal(key(15.04), 'blue');
  assert.equal(key(15.06), 'green');
  assert.equal(key(25.0), 'green');
  assert.equal(key(25.1), 'yellow');
  assert.equal(key(37.5), 'yellow');
  assert.equal(key(37.6), 'orange');
  assert.equal(key(75.0), 'orange');
  assert.equal(key(75.1), 'red');
  assert.equal(key(500), 'red');
});

test('pm25Band rejects values that are not measurements', () => {
  for (const v of [null, undefined, NaN, -1]) assert.equal(pm25Band(v), null);
});

test('bands carry Thai labels and advice', () => {
  assert.deepEqual(PM25_BANDS.map((b) => b.label), ['ดีมาก', 'ดี', 'ปานกลาง', 'เริ่มมีผลกระทบต่อสุขภาพ', 'มีผลกระทบต่อสุขภาพ']);
  for (const b of PM25_BANDS) assert.ok(b.advice.length > 0);
});

test('mean24h averages the 24 hours ending now', () => {
  const values = hours.map((_, i) => i);
  assert.equal(mean24h(hours, values, '2026-12-05T18:00'), 30.5);
  assert.equal(mean24h(hours, values, '2026-12-05T18:30'), 30.5);
});

test('mean24h needs at least 18 real hours', () => {
  const values = hours.map(() => 10);
  for (let i = 19; i < 26; i++) values[i] = null;
  assert.equal(mean24h(hours, values, '2026-12-05T18:00'), null);
  values[19] = 10;
  assert.equal(mean24h(hours, values, '2026-12-05T18:00'), 10);
});

test('mean24h handles empty or mismatched input', () => {
  assert.equal(mean24h([], [], '2026-12-05T18:00'), null);
  assert.equal(mean24h(hours, [1, 2], '2026-12-05T18:00'), null);
});
```

- [ ] **Step 2: Run** `npm test`. Expected: FAIL, `pm25.js` not found.
- [ ] **Step 3: Implement `pm25.js`** with the table and signatures above.
- [ ] **Step 4: Run** `npm test`. Expected: PASS, 0 failures.
- [ ] **Step 5: Commit**

```bash
git add fire-air/web/lib/pm25.js fire-air/test/pm25.test.js
git commit -m "feat(fire-air): PCD PM2.5 bands and 24-hour mean" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Smoke rule, messages, school advice

**Files:**
- Create: `fire-air/web/lib/config.js` (smoke settings only; Task 4 adds more), `fire-air/web/lib/smoke.js`
- Test: `fire-air/test/smoke.test.js`

**Interfaces:**
- Consumes: `distanceKm`, `bearingDeg`, `angleDiffDeg`, `compassTh` (Task 1); `hoursSince` (Task 1); `pm25Band` and its `key` (Task 2)
- Produces:
  - `config.js`: `export const SMOKE_SETTINGS = { radiusKm: 30, sectorDeg: 45, calmKmh: 5, maxFireAgeHours: 12 };`
  - `smokeVerdict({place, fires, fetchedAt, wind, now, settings}) → {level, reason, inRadius, upwind, nearest, windFromDeg}`
    - `fires: fire[] | null`, `wind: {speedKmh, fromDeg} | null` (`fromDeg` is where the wind comes from), `now: Date`
    - `level: 'likely'|'watch'|'clear'|'unknown'`; `reason: 'upwind'|'calm'|'not-upwind'|'no-wind'|'none-nearby'|'stale'|'no-data'`
    - `nearest: {distanceKm, bearingDeg} | null`: the closest fire overall, including fires outside the radius
    - Check order: fires not an array → unknown/no-data. `hoursSince(fetchedAt, now) > maxFireAgeHours` → unknown/stale. No fire within `radiusKm` → clear/none-nearby. No wind → watch/no-wind. `speedKmh < calmKmh` → watch/calm. At least one fire within the radius whose bearing from the school is within `sectorDeg` of `fromDeg` → likely/upwind. Otherwise → watch/not-upwind. Every result object has all six keys; `windFromDeg = wind?.fromDeg ?? null`.
  - `smokeMessage(verdict, settings) → {title, detail}`, keyed by reason (`R = settings.radiusKm`):

| reason | title | detail |
|---|---|---|
| upwind | มีโอกาสที่ควันจะลอยมาทางนี้ | `ลมพัดมาจากทิศ${compassTh(windFromDeg)} และมีจุดความร้อน ${upwind} จุดทางนั้น ภายใน ${R} กม.` |
| calm | ลมนิ่ง ควันอาจค้างอยู่ในพื้นที่ | `มีจุดความร้อน ${inRadius} จุด ภายใน ${R} กม.` |
| not-upwind | มีจุดความร้อนใกล้ ควรติดตาม | `มีจุดความร้อน ${inRadius} จุด ภายใน ${R} กม. แต่ตอนนี้ลมพัดไปทางอื่น` |
| no-wind | มีจุดความร้อนใกล้ ควรติดตาม | `มีจุดความร้อน ${inRadius} จุด ภายใน ${R} กม. (ยังไม่มีข้อมูลลม)` |
| none-nearby | ไม่พบจุดความร้อนใกล้ | `ไม่มีจุดความร้อนภายใน ${R} กม. ใน 24 ชม. ที่ผ่านมา`, plus ` (ใกล้สุดห่าง ${Math.round(d)} กม. ทางทิศ${compassTh(b)})` when `nearest` exists |
| stale | ข้อมูลไม่พร้อม | ข้อมูลจุดความร้อนเก่าเกินไป ยังบอกไม่ได้ว่าควันจะมาไหม |
| no-data | ข้อมูลไม่พร้อม | ยังโหลดข้อมูลจุดความร้อนไม่ได้ |

  - `schoolAdvice(band, level): string`. With a band: `band.advice`, and when `level === 'likely'` and the band key is blue, green or yellow, append ` และเตรียมหน้ากากไว้ เพราะมีโอกาสที่ควันจะมา`. Without a band and `level === 'likely'`: `เตรียมหน้ากากไว้ และเฝ้าดูค่าฝุ่น เพราะมีโอกาสที่ควันจะมา`. Without a band otherwise: `ยังไม่มีค่าฝุ่น ลองดูค่าฝุ่นจากแอป Air4Thai อีกทาง`.

- [ ] **Step 1: Write the failing test** `fire-air/test/smoke.test.js`

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { smokeVerdict, smokeMessage, schoolAdvice } from '../web/lib/smoke.js';
import { destinationPoint } from '../web/lib/geo.js';
import { pm25Band } from '../web/lib/pm25.js';
import { SMOKE_SETTINGS as S } from '../web/lib/config.js';

const school = { lat: 18.79, lon: 98.99 };
const now = new Date('2026-12-05T12:00:00Z');
const fireAt = (bearing, km) => ({ ...destinationPoint(school, bearing, km), t: '2026-12-05T06:00:00Z', c: 'nominal' });
const verdict = (fires, wind, fetchedAt = '2026-12-05T10:00:00Z') =>
  smokeVerdict({ place: school, fires, fetchedAt, wind, now, settings: S });

test('settings are the spec defaults', () => {
  assert.deepEqual(S, { radiusKm: 30, sectorDeg: 45, calmKmh: 5, maxFireAgeHours: 12 });
});

test('fire upwind within radius → likely', () => {
  const v = verdict([fireAt(10, 12)], { speedKmh: 8, fromDeg: 0 });
  assert.equal(v.level, 'likely');
  assert.equal(v.reason, 'upwind');
  assert.equal(v.upwind, 1);
  assert.equal(v.inRadius, 1);
  assert.equal(Math.round(v.nearest.distanceKm), 12);
});

test('upwind sector wraps around north', () => {
  assert.equal(verdict([fireAt(340, 12)], { speedKmh: 8, fromDeg: 20 }).level, 'likely');
});

test('fire downwind → watch', () => {
  const v = verdict([fireAt(180, 12)], { speedKmh: 8, fromDeg: 0 });
  assert.deepEqual([v.level, v.reason], ['watch', 'not-upwind']);
});

test('calm wind with a nearby fire → watch (calm)', () => {
  const v = verdict([fireAt(180, 12)], { speedKmh: 3, fromDeg: 0 });
  assert.deepEqual([v.level, v.reason], ['watch', 'calm']);
});

test('nearby fire without wind data → watch (no-wind)', () => {
  const v = verdict([fireAt(10, 12)], null);
  assert.deepEqual([v.level, v.reason], ['watch', 'no-wind']);
});

test('only far fires → clear, nearest still reported', () => {
  const v = verdict([fireAt(10, 85)], { speedKmh: 8, fromDeg: 0 });
  assert.equal(v.level, 'clear');
  assert.equal(v.inRadius, 0);
  assert.equal(Math.round(v.nearest.distanceKm), 85);
});

test('no fires at all → clear with no nearest', () => {
  const v = verdict([], { speedKmh: 8, fromDeg: 0 });
  assert.equal(v.level, 'clear');
  assert.equal(v.nearest, null);
});

test('stale hotspot data is never reported as clear', () => {
  const v = verdict([], { speedKmh: 8, fromDeg: 0 }, '2026-12-04T20:00:00Z');
  assert.deepEqual([v.level, v.reason], ['unknown', 'stale']);
  assert.equal(verdict([], { speedKmh: 8, fromDeg: 0 }, null).reason, 'stale');
});

test('missing hotspot data → unknown (no-data)', () => {
  assert.deepEqual([verdict(null, null).level, verdict(null, null).reason], ['unknown', 'no-data']);
});

test('messages never sound certain', () => {
  const cases = [
    verdict([fireAt(10, 12)], { speedKmh: 8, fromDeg: 0 }),
    verdict([fireAt(180, 12)], { speedKmh: 8, fromDeg: 0 }),
    verdict([fireAt(180, 12)], { speedKmh: 3, fromDeg: 0 }),
    verdict([fireAt(10, 12)], null),
    verdict([fireAt(10, 85)], { speedKmh: 8, fromDeg: 0 }),
    verdict([], { speedKmh: 8, fromDeg: 0 }),
    verdict([], null, null),
    verdict(null, null),
  ];
  for (const v of cases) {
    const m = smokeMessage(v, S);
    assert.ok(m.title && m.detail, v.reason);
    assert.ok(!/แน่นอน|แน่ๆ/.test(m.title + m.detail), m.title);
  }
  assert.match(smokeMessage(cases[0], S).title, /มีโอกาส/);
  assert.match(smokeMessage(cases[0], S).detail, /ทิศเหนือ/);
  assert.match(smokeMessage(cases[4], S).detail, /ใกล้สุดห่าง 85 กม\. ทางทิศเหนือ/);
});

test('schoolAdvice follows the PM2.5 band and adds a smoke heads-up', () => {
  assert.equal(schoolAdvice(pm25Band(50), 'clear'), pm25Band(50).advice);
  assert.match(schoolAdvice(pm25Band(10), 'likely'), /มีโอกาสที่ควันจะมา/);
  assert.equal(schoolAdvice(pm25Band(80), 'likely'), pm25Band(80).advice);
  assert.match(schoolAdvice(null, 'likely'), /เตรียมหน้ากาก/);
  assert.match(schoolAdvice(null, 'unknown'), /Air4Thai/);
});
```

- [ ] **Step 2: Run** `npm test`. Expected: FAIL, `smoke.js` not found.
- [ ] **Step 3: Implement `config.js` (`SMOKE_SETTINGS`) and `smoke.js`** following the check order and the message table.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add fire-air/web/lib/config.js fire-air/web/lib/smoke.js fire-air/test/smoke.test.js
git commit -m "feat(fire-air): upwind smoke rule with honest wording" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Burn vs. no-burn calculator

**Files:**
- Modify: `fire-air/web/lib/config.js` (add the crop content)
- Create: `fire-air/web/lib/calc.js`
- Test: `fire-air/test/calc.test.js`

**Interfaces:**
- Consumes: `bahtText`, `netText`, `thaiTime` (Task 1)
- Produces in `config.js` (default numbers come only from master spec §5.2/§6 and are unverified):

```js
export const CROPS = {
  rice:  { label: 'ข้าว',    residue: 'ฟางข้าว',           defaults: { burnCost: 0, machineCost: 300, transportCost: 0, residueIncome: 0, support: 0, nutrientLoss: 350, penalty: 0 } },
  cane:  { label: 'อ้อย',    residue: 'ใบอ้อย',            defaults: { burnCost: 0, machineCost: 0,   transportCost: 0, residueIncome: 0, support: 0, nutrientLoss: 400, penalty: 0 } },
  maize: { label: 'ข้าวโพด', residue: 'ต้นและซังข้าวโพด', defaults: { burnCost: 0, machineCost: 0,   transportCost: 0, residueIncome: 0, support: 0, nutrientLoss: 0,   penalty: 0 } },
};
export const DEFAULTS_NOTE = 'ตัวเลขตั้งต้นมาจากเอกสารที่ยังไม่ได้ตรวจสอบ แก้ให้ตรงกับที่เกษตรกรบอก';
export const FIELDS = [   // all values are บาท/ไร่; {residue} is replaced by the crop's residue
  { key: 'machineCost',   group: 'noBurn', label: 'ค่าจ้างรถจัดการ{residue}',       short: 'ค่ารถ' },
  { key: 'transportCost', group: 'noBurn', label: 'ค่าขนส่ง',                       short: 'ค่าขนส่ง' },
  { key: 'residueIncome', group: 'noBurn', label: 'รายได้จากขาย{residue}',          short: 'ขาย{residue}' },
  { key: 'support',       group: 'noBurn', label: 'เงินช่วยเหลือหรือส่วนลดที่ได้', short: 'เงินช่วยเหลือ' },
  { key: 'burnCost',      group: 'burn',   label: 'ค่าใช้จ่ายตอนเผา',               short: 'ค่าใช้จ่าย',       hint: 'เช่น ค่าจ้างคนเฝ้าไฟ' },
  { key: 'nutrientLoss',  group: 'burn',   label: 'ปุ๋ยที่ต้องซื้อเพิ่มเพราะเผา',    short: 'ปุ๋ยที่เสีย',      hint: 'ธาตุอาหารในดินหายไปกับไฟ' },
  { key: 'penalty',       group: 'burn',   label: 'เงินที่อาจถูกหักหรือค่าปรับ',     short: 'เงินที่อาจถูกหัก', hint: 'เช่น โรงงานหักเงินอ้อยไฟไหม้' },
];
export const ALTERNATIVES = {
  rice: [
    { title: 'อัดฟางข้าวขาย', detail: 'ขายให้ฟาร์มวัว ฟาร์มเห็ด หรือโรงงานที่รับซื้อ คุ้มเมื่อมีคนรับซื้ออยู่ไม่ไกล' },
    { title: 'ไถกลบตอซัง', detail: 'ไถกลบแล้วใช้น้ำหมักช่วยย่อยฟาง เช่น สารเร่ง พด.2 ของกรมพัฒนาที่ดิน ช่วยคืนธาตุอาหารให้ดิน' },
  ],
  cane: [
    { title: 'ตัดอ้อยสด ไม่เผาก่อนตัด', detail: 'ใช้รถตัดอ้อยร่วมกับเพื่อนบ้าน และถามว่าโรงงานในพื้นที่หักเงินอ้อยไฟไหม้หรือไม่' },
    { title: 'อัดใบอ้อยขาย', detail: 'ขายให้โรงงานที่รับซื้อใบอ้อย ใบอ้อยต้องแห้งพอ' },
  ],
  maize: [
    { title: 'ไม่ไถ คลุมดินด้วยต้นและซัง', detail: 'ปล่อยเศษพืชคลุมดินไว้ ช่วยเก็บความชื้นและลดดินพังบนที่ลาดชัน' },
    { title: 'ทำถ่านชีวภาพ (ไบโอชาร์)', detail: 'เผาในเตาปิดให้เป็นถ่าน แล้วใช้ปรุงดิน' },
  ],
};
export const POOLING_TIP = { title: 'รวมกลุ่มเพื่อนบ้านจ้างรถพร้อมกัน', detail: 'จ้างพร้อมกันหลายไร่ ราคาต่อไร่มักถูกลง ลองชวนเพื่อนบ้านที่เกี่ยวช่วงเดียวกัน' };
```

- Produces in `calc.js`:
  - `compareBurn(input) → {perRai, total, noBurnCostsMore, hasInput}`, where `input = {areaRai, burnCost, machineCost, transportCost, residueIncome, support, nutrientLoss, penalty}` (numbers ≥ 0, per rai except `areaRai`). Both `perRai` and `total` are `{burnCash, noBurnCash, burnHiddenLoss, cashGap}`:
    - `burnCash = 0 − burnCost`; `noBurnCash = residueIncome + support − machineCost − transportCost` (cash today; positive means money in)
    - `burnHiddenLoss = nutrientLoss + penalty` (paid later; never mixed into cash, per master spec §5.2)
    - `cashGap = noBurnCash − burnCash`; `total.x = perRai.x × areaRai`
    - Normalize every result with `x + 0` so `-0` never appears
    - `noBurnCostsMore = perRai.cashGap < 0`; `hasInput` = any per-rai field > 0
  - `summaryText(cropKey, input, result, now = new Date()): string`: exactly these 7 lines, with values formatted by `toLocaleString('th-TH')`:

```
สรุปเทียบ เผา กับ ไม่เผา (ประมาณการ)
พืช: ข้าว · พื้นที่ 10 ไร่
ถ้าไม่เผา (บาท/ไร่): ค่ารถ 300 · ค่าขนส่ง 0 · ขายฟางข้าว 0 · เงินช่วยเหลือ 0
ถ้าเผา (บาท/ไร่): ค่าใช้จ่าย 0 · ปุ๋ยที่เสีย 350 · เงินที่อาจถูกหัก 0
เงินเหลือเข้ากระเป๋าจริง (วันนี้): เผา 0 บาท · ไม่เผา จ่าย 3,000 บาท
เสียทีหลังถ้าเผา: 3,500 บาท
บันทึกเมื่อ 5 ธ.ค. 2569 19:10 น.
```

- [ ] **Step 1: Write the failing test** `fire-air/test/calc.test.js`

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareBurn, summaryText } from '../web/lib/calc.js';
import { CROPS, FIELDS } from '../web/lib/config.js';

const base = { areaRai: 10, burnCost: 0, machineCost: 300, transportCost: 0, residueIncome: 0, support: 0, nutrientLoss: 350, penalty: 0 };
const zeros = { burnCash: 0, noBurnCash: 0, burnHiddenLoss: 0, cashGap: 0 };

test('rice defaults: not burning costs cash today, burning costs fertilizer later', () => {
  const r = compareBurn(base);
  assert.deepEqual(r.perRai, { burnCash: 0, noBurnCash: -300, burnHiddenLoss: 350, cashGap: -300 });
  assert.deepEqual(r.total, { burnCash: 0, noBurnCash: -3000, burnHiddenLoss: 3500, cashGap: -3000 });
  assert.equal(r.noBurnCostsMore, true);
  assert.equal(r.hasInput, true);
});

test('selling residue can make not burning pay today', () => {
  const r = compareBurn({ ...base, residueIncome: 400 });
  assert.equal(r.perRai.noBurnCash, 100);
  assert.equal(r.total.cashGap, 1000);
  assert.equal(r.noBurnCostsMore, false);
});

test("risk and fertilizer loss never mix into today's cash", () => {
  const r = compareBurn({ ...base, penalty: 200, burnCost: 20 });
  assert.equal(r.perRai.burnCash, -20);
  assert.equal(r.perRai.burnHiddenLoss, 550);
});

test('area zero and empty input give clean zeros', () => {
  const empty = { areaRai: 0, burnCost: 0, machineCost: 0, transportCost: 0, residueIncome: 0, support: 0, nutrientLoss: 0, penalty: 0 };
  assert.equal(compareBurn(empty).hasInput, false);
  assert.deepEqual(compareBurn(empty).total, zeros);
  assert.deepEqual(compareBurn({ ...base, areaRai: 0 }).total, zeros);
});

test('every crop defines every calculator field', () => {
  const keys = FIELDS.map((f) => f.key).sort();
  for (const crop of Object.values(CROPS)) assert.deepEqual(Object.keys(crop.defaults).sort(), keys);
});

test('summaryText is a plain-Thai record for interview notes', () => {
  const s = summaryText('rice', base, compareBurn(base), new Date('2026-12-05T12:10:00Z'));
  assert.equal(s.split('\n').length, 7);
  for (const part of [/ประมาณการ/, /พืช: ข้าว/, /10 ไร่/, /ขายฟางข้าว 0/, /เงินเหลือเข้ากระเป๋าจริง \(วันนี้\): เผา 0 บาท/, /ไม่เผา จ่าย 3,000 บาท/, /3,500 บาท/, /19:10/]) assert.match(s, part);
});
```

- [ ] **Step 2: Run** `npm test`. Expected: FAIL, `calc.js` not found.
- [ ] **Step 3: Add the crop content to `config.js` and implement `calc.js`.**
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add fire-air/web/lib/config.js fire-air/web/lib/calc.js fire-air/test/calc.test.js
git commit -m "feat(fire-air): two-layer burn vs no-burn calculator" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Hotspot fetch script

**Files:**
- Create: `fire-air/fetch_fires.py`
- Test: `fire-air/test_fetch_fires.py`

**Interfaces:**
- Produces `web/data/fires.json` as `{"fetchedAt": "YYYY-MM-DDTHH:MM:SSZ", "sources": [{"name", "ok", "count"}], "fires": [fire, …]}`. Task 6 reads it.
- Module contents:
  - `BBOX = (4.5, 21.5, 96.0, 107.0)`: lat min, lat max, lon min, lon max (Thailand plus about 1°, so smoke from across the border counts)
  - `SOURCES`: `[("NOAA-20 VIIRS", BASE + "/noaa-20-viirs-c2/csv/J1_VIIRS_C2_SouthEast_Asia_24h.csv"), ("NOAA-21 VIIRS", BASE + "/noaa-21-viirs-c2/csv/J2_VIIRS_C2_SouthEast_Asia_24h.csv"), ("Suomi NPP VIIRS", BASE + "/suomi-npp-viirs-c2/csv/SUOMI_VIIRS_C2_SouthEast_Asia_24h.csv")]` with `BASE = "https://firms.modaps.eosdis.nasa.gov/data/active_fire"`
  - `parse_firms_csv(text: str) -> list[dict]`: raises `ValueError` when the header lacks any of `latitude, longitude, acq_date, acq_time, confidence`, or when the file has no data rows. The SE Asia region always has detections, so an empty file means an outage. Skips malformed rows. Keeps `confidence` `nominal`/`high` inside `BBOX`. Rounds lat/lon to 4 decimals. Builds `t = "YYYY-MM-DDTHH:MM:00Z"` from `acq_date` plus `acq_time.zfill(4)` (UTC), validated with `strptime`.
  - `build_payload(results: list[tuple[str, list[dict] | None]], fetched_at: datetime) -> dict`
  - `fetch_text(url: str, timeout: float = 60.0) -> str`: urllib with header `User-Agent: fire-air-hackathon/1.0`, decoded as UTF-8
  - `main(argv: list[str]) -> int`: output path is `argv[1]`, defaulting to `<script dir>/web/data/fires.json`. Fetches and parses each source; a source that raises `OSError`, `ValueError`, `csv.Error` or `http.client.HTTPException` becomes `None` and is logged to stderr. If every source failed, it returns 1 and leaves any existing file untouched. Otherwise it creates the parent directories, writes compact UTF-8 JSON to a `.tmp` file, `os.replace`s it into place and returns 0. Run it as `sys.exit(main(sys.argv))`.

- [ ] **Step 1: Write the failing test** `fire-air/test_fetch_fires.py`

```python
import json
import os
import tempfile
import unittest
import urllib.error
from datetime import datetime, timezone
from unittest import mock

import fetch_fires
from fetch_fires import build_payload, parse_firms_csv

HEADER = "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,confidence,version,bright_ti5,frp,daynight\n"
CSV = HEADER + (
    "17.19273,105.24742,330.08,0.38,0.36,2026-12-04,0529,N20,nominal,2.0NRT,295.1,3.56,D\n"
    "18.80000,98.95000,340.00,0.40,0.40,2026-12-05,54,N21,high,2.0NRT,296.0,9.10,N\n"
    "18.70000,99.00000,300.00,0.40,0.40,2026-12-05,0130,N21,low,2.0NRT,290.0,0.50,N\n"
    "-10.28648,150.22809,330.08,0.38,0.36,2026-12-04,0338,N20,nominal,2.0NRT,295.1,1.87,D\n"
    ",98.9,330.0,0.4,0.4,2026-12-05,0200,N20,nominal,2.0NRT,295.0,1.0,N\n"
)


class ParseTest(unittest.TestCase):
    def test_keeps_nominal_and_high_inside_the_box(self):
        self.assertEqual(parse_firms_csv(CSV), [
            {"lat": 17.1927, "lon": 105.2474, "t": "2026-12-04T05:29:00Z", "c": "nominal"},
            {"lat": 18.8, "lon": 98.95, "t": "2026-12-05T00:54:00Z", "c": "high"},
        ])

    def test_header_only_file_counts_as_an_outage(self):
        with self.assertRaises(ValueError):
            parse_firms_csv(HEADER)

    def test_rejects_html_error_pages(self):
        with self.assertRaises(ValueError):
            parse_firms_csv("<html><body>Service unavailable</body></html>")


class PayloadTest(unittest.TestCase):
    def test_counts_sources_and_marks_failures(self):
        fire = {"lat": 18.8, "lon": 98.95, "t": "2026-12-05T00:54:00Z", "c": "high"}
        payload = build_payload([("NOAA-20 VIIRS", [fire]), ("NOAA-21 VIIRS", None)],
                                datetime(2026, 12, 5, 11, 50, tzinfo=timezone.utc))
        self.assertEqual(payload, {
            "fetchedAt": "2026-12-05T11:50:00Z",
            "sources": [{"name": "NOAA-20 VIIRS", "ok": True, "count": 1},
                        {"name": "NOAA-21 VIIRS", "ok": False, "count": 0}],
            "fires": [fire],
        })


class MainTest(unittest.TestCase):
    def test_writes_json_when_a_source_works(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "data", "fires.json")
            with mock.patch.object(fetch_fires, "fetch_text", return_value=CSV):
                self.assertEqual(fetch_fires.main(["fetch_fires.py", out]), 0)
            with open(out, encoding="utf-8") as f:
                self.assertEqual(len(json.load(f)["fires"]), 2 * len(fetch_fires.SOURCES))

    def test_keeps_the_old_file_when_every_source_fails(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "fires.json")
            with open(out, "w", encoding="utf-8") as f:
                f.write('{"old": true}')
            with mock.patch.object(fetch_fires, "fetch_text", side_effect=urllib.error.URLError("down")):
                self.assertEqual(fetch_fires.main(["fetch_fires.py", out]), 1)
            with open(out, encoding="utf-8") as f:
                self.assertEqual(f.read(), '{"old": true}')


if __name__ == "__main__":
    unittest.main()
```

- [ ] **Step 2: Run** `python3 -m unittest test_fetch_fires -v`. Expected: FAIL with `ModuleNotFoundError: No module named 'fetch_fires'`.
- [ ] **Step 3: Implement `fetch_fires.py`** as specified above.
- [ ] **Step 4: Run** `python3 -m unittest test_fetch_fires -v`. Expected: PASS, 6 tests.
- [ ] **Step 5: Fetch real data**

Run: `python3 fetch_fires.py && python3 -c "import json; d=json.load(open('web/data/fires.json')); print(d['fetchedAt'], d['sources'], len(d['fires']))"`
Expected: a current UTC timestamp; NOAA-20 and NOAA-21 `ok: True` with counts > 0; Suomi NPP may show `ok: False` (its file was empty on 2026-12-05).

- [ ] **Step 6: Commit**

```bash
git add fire-air/fetch_fires.py fire-air/test_fetch_fires.py
git commit -m "feat(fire-air): fetch FIRMS hotspots into fires.json" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Browser data loaders and location helpers

**Files:**
- Create: `fire-air/web/lib/data.js`, `fire-air/web/lib/place.js`
- Test: `fire-air/test/data.test.js`, `fire-air/test/place.test.js`

**Interfaces:**
- Consumes: `mean24h` (Task 2); the `fires.json` shape (Task 5)
- Produces `data.js`. Each loader takes an optional `fetchFn` (default: the global `fetch`) and `timeoutMs = 8000`, passes `{signal}` from an `AbortController` that fires at `timeoutMs` (clear that timer in `finally`, or the test run waits for it), treats a non-2xx status or a body with `error: true` as failure, catches every error and returns `{ok: false}`:
  - `loadFires(fetchFn, timeoutMs) → {ok: true, fetchedAt, fires, latest} | {ok: false}`: URL `data/fires.json`. Needs `fetchedAt` to be a string and `fires` an array. Drops fires without finite `lat`/`lon` or a string `t`. `latest` is the greatest `t` among the kept fires (same-format UTC ISO strings sort in time order), or `null` when none are kept. The file's `sources` list is a diagnostic for people reading `fires.json`; the loader does not return it.
  - `loadWind(place, fetchFn, timeoutMs) → {ok: true, speedKmh, fromDeg, time} | {ok: false}`: URL `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&timezone=Asia%2FBangkok`, where lat/lon use `.toFixed(2)`. Needs finite `current.wind_speed_10m` and `current.wind_direction_10m` and a string `current.time`.
  - `loadPm25(place, fetchFn, timeoutMs) → {ok: true, mean24h, time} | {ok: false}` (always a model value; the views label it): URL `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm2_5&hourly=pm2_5&past_days=1&forecast_days=1&timezone=Asia%2FBangkok`. The value is `mean24h(hourly.time, hourly.pm2_5, current.time)`; `null` → `{ok: false}`.
- Produces `place.js`:
  - `LOCATION_ERRORS = {denied: 'ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง', unsupported: 'เครื่องนี้หาตำแหน่งไม่ได้', unavailable: 'หาตำแหน่งไม่สำเร็จ ลองอีกครั้ง', timeout: 'หาตำแหน่งนานเกินไป ลองอีกครั้ง'}`
  - `getPosition(geo = globalThis.navigator?.geolocation, timeoutMs = 15000) → Promise<{ok: true, lat, lon} | {ok: false, reason}>`. Calls `getCurrentPosition` with `{enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 600000}`. Error code 1 → `denied`, 3 → `timeout`, anything else → `unavailable`. Also starts its own guard timer of `2 × timeoutMs` that resolves `timeout`, because a permission prompt the user ignores never calls back. The first outcome wins, and settling clears the guard timer (a leftover 30 s timer would keep the test run waiting).
  - `loadPlace(storage, key) → {name, lat, lon} | null`: returns `null` on a missing key, bad JSON, non-finite values, lat outside ±90 or lon outside ±180, or a throwing `storage`. `name` defaults to `''` and is cut to 80 characters.
  - `savePlace(storage, key, place) → boolean`: false when `storage.setItem` throws.

- [ ] **Step 1: Write the failing tests**

`fire-air/test/data.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadFires, loadWind, loadPm25 } from '../web/lib/data.js';

const ok = (body) => async () => ({ ok: true, status: 200, json: async () => body });
const fail = (code, body) => async () => ({ ok: false, status: code, json: async () => body });
const hang = (_url, { signal } = {}) => new Promise((_, reject) => signal?.addEventListener('abort', () => reject(new Error('aborted'))));
const place = { lat: 18.79, lon: 98.99 };
const hours = Array.from({ length: 48 }, (_, i) => new Date(Date.UTC(2026, 11, 4, i)).toISOString().slice(0, 16));

test('loadWind reads Open-Meteo current wind', async () => {
  const body = { current: { time: '2026-12-05T18:30', interval: 900, wind_speed_10m: 1.0, wind_direction_10m: 315 } };
  assert.deepEqual(await loadWind(place, ok(body)), { ok: true, speedKmh: 1, fromDeg: 315, time: '2026-12-05T18:30' });
});

test('loadWind sends coordinates rounded to about 1 km', async () => {
  let seen = '';
  await loadWind({ lat: 18.78834, lon: 98.98531 }, async (url) => { seen = url; return { ok: true, json: async () => ({}) }; });
  assert.match(seen, /latitude=18\.79&longitude=98\.99/);
  assert.match(seen, /wind_speed_unit=kmh/);
  assert.match(seen, /timezone=Asia%2FBangkok/);
});

test('loadWind fails soft on API errors, bad values, offline and hangs', async () => {
  assert.deepEqual(await loadWind(place, fail(400, { error: true, reason: 'x' })), { ok: false });
  assert.deepEqual(await loadWind(place, ok({ current: { time: 't', wind_speed_10m: null, wind_direction_10m: 315 } })), { ok: false });
  assert.deepEqual(await loadWind(place, async () => { throw new TypeError('offline'); }), { ok: false });
  assert.deepEqual(await loadWind(place, hang, 50), { ok: false });
});

test('loadPm25 returns the 24-hour mean', async () => {
  const body = { current: { time: '2026-12-05T18:00', pm2_5: 16.6 }, hourly: { time: hours, pm2_5: hours.map(() => 20) } };
  assert.deepEqual(await loadPm25(place, ok(body)), { ok: true, mean24h: 20, time: '2026-12-05T18:00' });
});

test('loadPm25 fails soft when the hours are missing', async () => {
  const body = { current: { time: '2026-12-05T18:00' }, hourly: { time: hours, pm2_5: hours.map(() => null) } };
  assert.deepEqual(await loadPm25(place, ok(body)), { ok: false });
  assert.deepEqual(await loadPm25(place, hang, 50), { ok: false });
});

test('loadFires keeps valid hotspots and rejects broken files', async () => {
  const good = { fetchedAt: '2026-12-05T11:50:00Z', sources: [], fires: [
    { lat: 18.9, lon: 99.0, t: '2026-12-04T18:30:00Z', c: 'nominal' },
    { lat: 18.8, lon: 98.95, t: '2026-12-05T00:54:00Z', c: 'high' },
    { lat: 'x', lon: 98.95, t: '2026-12-05T06:00:00Z', c: 'high' },
  ] };
  const r = await loadFires(ok(good));
  assert.equal(r.ok, true);
  assert.equal(r.fetchedAt, '2026-12-05T11:50:00Z');
  assert.equal(r.fires.length, 2);
  assert.equal(r.latest, '2026-12-05T00:54:00Z');
  assert.equal('sources' in r, false);
  assert.equal((await loadFires(ok({ fetchedAt: '2026-12-05T11:50:00Z', fires: [] }))).latest, null);
  assert.deepEqual(await loadFires(ok({ fires: 'nope' })), { ok: false });
  assert.deepEqual(await loadFires(fail(404, null)), { ok: false });
});
```

`fire-air/test/place.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getPosition, loadPlace, savePlace } from '../web/lib/place.js';

const memoryStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const geoOk = { getCurrentPosition: (ok) => ok({ coords: { latitude: 18.79, longitude: 98.99 } }) };
const geoErr = (code) => ({ getCurrentPosition: (_ok, err) => err({ code }) });

test('getPosition reports success and each failure kind', async () => {
  assert.deepEqual(await getPosition(geoOk), { ok: true, lat: 18.79, lon: 98.99 });
  assert.deepEqual(await getPosition(geoErr(1)), { ok: false, reason: 'denied' });
  assert.deepEqual(await getPosition(geoErr(2)), { ok: false, reason: 'unavailable' });
  assert.deepEqual(await getPosition(geoErr(3)), { ok: false, reason: 'timeout' });
  assert.deepEqual(await getPosition(undefined), { ok: false, reason: 'unsupported' });
});

test('getPosition gives up when the permission prompt is ignored', async () => {
  assert.deepEqual(await getPosition({ getCurrentPosition: () => {} }, 10), { ok: false, reason: 'timeout' });
});

test('places round-trip through storage and bad data is ignored', () => {
  const s = memoryStorage();
  assert.equal(savePlace(s, 'fireair.school', { name: 'รร.บ้านทดสอบ', lat: 18.79, lon: 98.99 }), true);
  assert.deepEqual(loadPlace(s, 'fireair.school'), { name: 'รร.บ้านทดสอบ', lat: 18.79, lon: 98.99 });
  assert.equal(loadPlace(s, 'missing'), null);
  s.setItem('bad-json', '{oops');
  assert.equal(loadPlace(s, 'bad-json'), null);
  s.setItem('bad-lat', JSON.stringify({ lat: 123, lon: 98.99 }));
  assert.equal(loadPlace(s, 'bad-lat'), null);
  s.setItem('no-name', JSON.stringify({ lat: 18.79, lon: 98.99 }));
  assert.deepEqual(loadPlace(s, 'no-name'), { name: '', lat: 18.79, lon: 98.99 });
  const full = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
  assert.equal(savePlace(full, 'k', { lat: 1, lon: 1 }), false);
});
```

- [ ] **Step 2: Run** `npm test`. Expected: FAIL, `data.js` and `place.js` not found.
- [ ] **Step 3: Implement `data.js` and `place.js`** as specified.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add fire-air/web/lib/data.js fire-air/web/lib/place.js fire-air/test/data.test.js fire-air/test/place.test.js
git commit -m "feat(fire-air): data loaders with timeouts and location helpers" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Page shell, design tokens, home page

**Files:**
- Create: `fire-air/web/index.html`, `fire-air/web/styles.css`, `fire-air/web/app.js`, `fire-air/web/views/ui.js`, `fire-air/web/views/map.js`, `fire-air/web/views/home.js`, `fire-air/web/vendor/leaflet/{leaflet.js,leaflet.css,LICENSE}`
- Test: `fire-air/test/site.test.js`

**Interfaces:**
- Consumes: `loadFires` (Task 6); `thaiTime`, `ageText`, `hoursSince` (Task 1); `SMOKE_SETTINGS` (Task 3); `sectorPolygon` (Task 1)
- Produces `views/ui.js`:
  - `el(tag, props = {}, ...children): HTMLElement`. Props: `class` → `className`; a function under an `on…` key → `addEventListener(event)`; `true` → empty attribute; `false`/`null`/`undefined` → skipped; anything else → `setAttribute(key, String(v))`. Children: Nodes are appended, strings and numbers become text nodes, `null`/`false`/`undefined` are skipped, arrays are flattened.
  - `card(title, ...children): HTMLElement`: `<section class="card"><h2>title</h2>…</section>`
  - `rerender(): void`: dispatches `new Event('fireair:rerender')` on `window`
- Produces `views/map.js` (every function is a no-op when `map` is `null`):
  - `createMap(container, center, zoom): L.Map | null`: when the global `L` is missing, sets `container.textContent = 'แผนที่โหลดไม่ได้'` and returns `null`. Otherwise creates a map with `{preferCanvas: true}` and an OSM tile layer `https://tile.openstreetmap.org/{z}/{x}/{y}.png` (`maxZoom: 19`, attribution `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors`).
  - `drawFires(map, fires): L.LayerGroup`: circle markers with radius 4, `color: '#7F1D1D'`, `weight: 1`, `fillColor: '#B91C1C'`, `fillOpacity: 0.85`
  - `drawSchoolArea(map, place, settings, wind): L.LayerGroup`: a circle of `settings.radiusKm × 1000` m (`color: '#1B5E20'`, `weight: 2`, `fill: false`). When `wind` exists and `wind.speedKmh >= settings.calmKmh`, adds the upwind wedge `sectorPolygon(place, wind.fromDeg, settings.sectorDeg, settings.radiusKm)` (`color/fillColor: '#D97706'`, `fillOpacity: 0.15`, `weight: 1`). Adds a school marker `L.divIcon({className: 'school-pin', html: el('span', {}, '🏫'), iconSize: [32, 32]})`, building a new `span` on each call.
  - `onMapTap(map, handler)`: calls `handler({lat: e.latlng.lat, lon: e.latlng.lng})` on click
- Produces views as `renderX(root: HTMLElement): (() => void) | void`; the returned function cleans up, for example by removing the map.
- Produces router in `app.js`: a `routes` object keyed by `location.hash`, falling back to `renderHome` for unknown or empty hashes. Before each render it calls the previous cleanup and `root.replaceChildren()`. It re-renders on `hashchange` and `fireair:rerender`. It keeps `#net-status` text in sync: `ออนไลน์`, or `ออฟไลน์ · ใช้ข้อมูลที่เก็บไว้` plus class `status--offline`, using `navigator.onLine` and the online/offline events.

- [ ] **Step 1: Write the failing test** `fire-air/test/site.test.js`

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = fileURLToPath(new URL('../web/', import.meta.url));
const SITE_EXT = /\.(html|css|js|json|webmanifest|svg)$/;

function webFiles({ withVendor = false } = {}) {
  return readdirSync(WEB, { recursive: true })
    .map((p) => p.split('\\').join('/'))
    .filter((p) => SITE_EXT.test(p) && !p.startsWith('data/') && (withVendor || !p.startsWith('vendor/')));
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('color pairs reach WCAG AAA 7:1', () => {
  const css = readFileSync(join(WEB, 'styles.css'), 'utf8');
  const v = Object.fromEntries([...css.matchAll(/--([a-z-]+):\s*(#[0-9A-Fa-f]{6})\b/g)].map((m) => [m[1], m[2]]));
  const pairs = [['text', 'page'], ['text', 'card'], ['text-muted', 'card'], ['text-muted', 'page'], ['on-primary', 'primary'],
    ['primary', 'card'], ['ok-text', 'ok-bg'], ['risk-text', 'risk-bg'], ['watch-text', 'watch-bg'], ['text', 'neutral-bg']];
  for (const [fg, bg] of pairs) {
    assert.ok(v[fg] && v[bg], `missing --${fg} or --${bg}`);
    const c = contrast(v[fg], v[bg]);
    assert.ok(c >= 7, `--${fg} on --${bg} is ${c.toFixed(2)}:1`);
  }
});

test('copy avoids words the master spec bans', () => {
  for (const p of webFiles()) assert.ok(!/ชีวมวล|มูลค่าสุทธิ/.test(readFileSync(join(WEB, p), 'utf8')), p);
});

test('our code never builds HTML from strings', () => {
  for (const p of webFiles().filter((f) => f.endsWith('.js'))) {
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML/.test(readFileSync(join(WEB, p), 'utf8')), p);
  }
});
```

- [ ] **Step 2: Run** `npm test`. Expected: FAIL with `ENOENT … styles.css`.

- [ ] **Step 3: Vendor Leaflet 1.9.4** (npm checks the registry integrity hash; unpack in a fresh empty temp dir, copy only the files we need)

```bash
tmp=$(mktemp -d) && npm pack leaflet@1.9.4 --pack-destination "$tmp" && tar -xzf "$tmp/leaflet-1.9.4.tgz" -C "$tmp"
mkdir -p web/vendor/leaflet && cp "$tmp/package/dist/leaflet.js" "$tmp/package/dist/leaflet.css" "$tmp/package/LICENSE" web/vendor/leaflet/
head -c 40 web/vendor/leaflet/leaflet.js
```

Expected: the header names `Leaflet 1.9.4`.

- [ ] **Step 4: Write `index.html`**

```html
<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#1B5E20">
  <title>ควันไปไหน</title>
  <link rel="stylesheet" href="vendor/leaflet/leaflet.css">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="topbar">
    <a class="brand" href="#/">ควันไปไหน</a>
    <span id="net-status" class="status" role="status"></span>
  </header>
  <main id="view"></main>
  <footer class="sources">
    ที่มาข้อมูล: จุดความร้อน NASA FIRMS · ลมและฝุ่น (ค่าจากแบบจำลอง) Open-Meteo / Copernicus CAMS ·
    แผนที่ © OpenStreetMap contributors · เกณฑ์สี PM2.5 กรมควบคุมมลพิษ (1 มิ.ย. 2566)
  </footer>
  <script src="vendor/leaflet/leaflet.js"></script>
  <script type="module" src="app.js"></script>
</body>
</html>
```

- [ ] **Step 5: Write `styles.css`.** It starts with exactly these tokens, which are master spec §7.2 colors with the text colors darkened to reach 7:1:

```css
:root {
  --primary: #1B5E20;   --on-primary: #FFFFFF;  --accent: #D97706;
  --text: #111827;      --text-muted: #374151;
  --page: #F8FAF9;      --card: #FFFFFF;        --neutral-bg: #F3F4F6;
  --ok-text: #14532D;   --ok-bg: #DCFCE7;
  --risk-text: #7F1D1D; --risk-bg: #FEE2E2;
  --watch-text: #78350F; --watch-bg: #FEF3C7;
  --tap: 56px;
  --font: 'Noto Sans Thai', 'Sarabun', sans-serif;
}
```

Rules:
- `html` font-size 18px, `--font`; body background `--page` and color `--text`; `main` max-width 40rem, centered, padding 1rem.
- `.topbar` (brand plus status, background `--primary`, text `--on-primary`) and `.status--offline` (background `--risk-bg`, color `--risk-text`).
- `.card` (background `--card`, radius 12px, padding 1rem, margin-bottom 1rem) with modifiers `.card--ok`, `.card--watch` and `.card--risk`, which use the matching `-bg` and `-text` pairs, and `.card--neutral`, which uses `--neutral-bg` with `--text`.
- `.hero` (32px, weight 700). `.badge` (pill, 16px, on `--watch-bg`/`--watch-text`). `.muted` (`--text-muted`, 16px).
- `.btn` (min-height `var(--tap)`, font 1rem, radius 10px, border 2px `--primary`, color `--primary`, background `--card`), `.btn--primary` (background `--primary`, color `--on-primary`) and `.btn--big` (block, full width, min-height 64px, 1.2rem). `.btn[aria-pressed="true"]` uses the primary fill; `.btn:disabled` gets opacity 0.5.
- `.choices` (flex row with gap). `.field label` (block, weight 600). `input`/`textarea` (min-height `var(--tap)`, font 1rem, full width, border 2px `--text-muted`).
- `.row` (flex, space-between). `.swatch` (24px square, 1px `--text` border, inline-block). `.map` (height 320px, radius 12px). `.school-pin` (font-size 28px).
- `.sources` (16px, `--text-muted`, padding 1rem). `:focus-visible` gets a 3px outline in `--accent`. Numbers (`.hero`, `.row`, `input`) use `font-variant-numeric: tabular-nums`.
- Leaflet overrides, because the vendored `leaflet.css` stays unmodified: `.leaflet-control-attribution` 16px on `--card`, its links in `--primary`; `.leaflet-bar a` 56×56px with `line-height: 56px` and font 28px.

- [ ] **Step 6: Write `views/ui.js`, `views/map.js`, `views/home.js` and `app.js`** (routes: `''` and `'#/'` → `renderHome`).

`renderHome(root)` renders, in order:
1. `h1` `ควันวันนี้`, then `p.muted` `ไฟจากไร่ → ควันลอยตามลม → ถึงบ้านและโรงเรียน`.
2. `card('จุดความร้อนจากดาวเทียม')` with `aria-live="polite"`, first showing `กำลังโหลด…`. After `loadFires()`:
   - ok: `.hero` with the count; the line `จุดความร้อนที่ดาวเทียมเห็นใน 24 ชม. (ไทยและประเทศใกล้เคียง)`; a muted line `ดาวเทียมผ่านล่าสุด ${thaiTime(latest)} (${ageText(latest)})`, using `latest` from the `loadFires` result, or `อัปเดตเมื่อ ${thaiTime(fetchedAt)}` when there are no fires. When `hoursSince(fetchedAt) > SMOKE_SETTINGS.maxFireAgeHours`, add a `.card--risk` paragraph `ข้อมูลนี้เก่ากว่า ${maxFireAgeHours} ชม. อาจไม่ตรงกับตอนนี้`.
   - not ok: `ข้อมูลไม่พร้อม`, then a muted `ยังโหลดข้อมูลจุดความร้อนไม่ได้`.
3. Two `a.btn.btn--big` links: `#/farmer` `ฉันเป็นเกษตรกร` and `#/school` `ฉันดูแลโรงเรียน`.
4. `div.map` with `aria-label="แผนที่จุดความร้อน"`, using `createMap(div, {lat: 13.0, lon: 101.0}, 5)` and `drawFires` once loaded. Below it, a muted note: `จุดความร้อนคือที่ที่ดาวเทียมเห็นความร้อนสูง อาจเป็นไฟจากการเผา ไฟป่า หรือโรงงาน`.
5. Return `() => map?.remove()`.

- [ ] **Step 7: Run** `npm test`. Expected: PASS, including the 3 site tests.

- [ ] **Step 8: Check it in a browser**

Run: `python3 -m http.server 8000 -d web`, then open `http://localhost:8000/` in Chrome's device toolbar at 360×740.
Expected: a green header showing `ควันไปไหน` and `ออนไลน์`; a hotspot card with a big count and the satellite time; two big buttons visible without scrolling; a map below with red dots over Thailand. (Offline behavior is checked in Task 10.)

- [ ] **Step 9: Commit**

```bash
git add fire-air/web/index.html fire-air/web/styles.css fire-air/web/app.js fire-air/web/views/ui.js fire-air/web/views/map.js fire-air/web/views/home.js fire-air/web/vendor/leaflet fire-air/test/site.test.js
git commit -m "feat(fire-air): app shell, design tokens and home hotspot map" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: School page

**Files:**
- Create: `fire-air/web/views/school.js`
- Modify: `fire-air/web/app.js` (route `'#/school'` → `renderSchool`)

**Interfaces:**
- Consumes: `loadFires`, `loadWind`, `loadPm25` (Task 6); `getPosition`, `loadPlace`, `savePlace`, `LOCATION_ERRORS` (Task 6); `smokeVerdict`, `smokeMessage`, `schoolAdvice` (Task 3); `pm25Band` (Task 2); `SMOKE_SETTINGS` (Task 3); `compassTh`, `ageText`, `clockText` (Task 1); `el`, `card`, `rerender` (Task 7); `createMap`, `drawFires`, `drawSchoolArea`, `onMapTap` (Task 7)
- Produces: `renderSchool(root): () => void`. The storage key is `'fireair.school'`. A module-level `editing` flag is set by `เปลี่ยนตำแหน่ง` and cleared on save or cancel.

- [ ] **Step 1: Implement the picker**, shown when there is no saved place or `editing` is set:
  - `h1` `ตั้งตำแหน่งโรงเรียน`.
  - A field labeled `ชื่อโรงเรียน (ไม่บังคับ)` (`maxlength="80"`, prefilled when editing).
  - A `.btn` `ใช้ตำแหน่งตอนนี้` that calls `getPosition()`. On success it sets the chosen point, shows a marker and zooms to 13. On failure it shows a `role="alert"` paragraph: `${LOCATION_ERRORS[reason]} แตะบนแผนที่เพื่อเลือกตำแหน่งแทน`.
  - A muted line `หรือแตะบนแผนที่ตรงที่ตั้งโรงเรียน`, then the map (saved place at zoom 13, else `{lat: 13.0, lon: 101.0}` at zoom 5) with `onMapTap` setting the chosen point.
  - A `.btn--primary` `บันทึกตำแหน่ง`, disabled until a point is chosen. It calls `savePlace`, clears `editing` and calls `rerender()`. When editing, also show a `.btn` `ยกเลิก`.
  - A muted line `ตำแหน่งเก็บไว้ในเครื่องนี้เท่านั้น`.
- [ ] **Step 2: Implement the dashboard**, shown when a place is saved:
  - `h1` is the place name, or `โรงเรียนของฉัน`, followed by a `.btn` `เปลี่ยนตำแหน่ง`.
  - Four cards, each `aria-live="polite"` and starting at `กำลังโหลด…`, filled after `Promise.all([loadFires(), loadWind(place), loadPm25(place)])`. The verdict uses `fires.ok ? fires.fires : null`, `fires.ok ? fires.fetchedAt : null`, wind `{speedKmh, fromDeg}` or `null`, and `now = new Date()`.
    1. `ควันจะมาทางโรงเรียนไหม`: the `smokeMessage` title in `strong`, then the detail. The card modifier is chosen by level: likely → `card--risk`, watch → `card--watch`, clear → `card--ok`, unknown → `card--neutral`. When fires loaded, add a muted line `ข้อมูลดาวเทียม ${ageText(latest ?? fetchedAt)}`, where `latest` and `fetchedAt` come from the `loadFires` result.
    2. `ฝุ่น PM2.5`: `.hero` `${mean24h} µg/m³`, a `.swatch` with `style="background:${band.color}"` and the `band.label`, then a muted line `เฉลี่ย 24 ชม. · ค่าประมาณจากแบบจำลอง ไม่ใช่เครื่องวัดจริง · ข้อมูลเวลา ${clockText(time)}`. On failure: `ข้อมูลไม่พร้อม`.
    3. `คำแนะนำเบื้องต้น`: `schoolAdvice(band, verdict.level)`.
    4. `ลม`: when calm, `ลมนิ่ง (${Math.round(speed)} กม./ชม.)`; otherwise `ลมพัดมาจากทิศ${compassTh(fromDeg)} ${Math.round(speed)} กม./ชม.`; then a muted `ข้อมูลเวลา ${clockText(time)}`. On failure: `ข้อมูลไม่พร้อม`.
  - Below the cards, `div.map` `aria-label="แผนที่ควันรอบโรงเรียน"` at the place, zoom 9. After the data loads, call `drawFires` and `drawSchoolArea(map, place, SMOKE_SETTINGS, wind.ok ? wind : null)`.
  - Return a cleanup function that removes whichever map exists.
- [ ] **Step 3: Add the route and run** `npm test`. Expected: PASS (no `innerHTML`, no banned words).
- [ ] **Step 4: Check it in a browser** (same server, 360×740):
  - At `#/school` the picker shows. Tap near Chiang Mai, type a name, then save. The dashboard shows four cards that each settle within about 8 s, plus a map with a 30 km circle, a hotspot layer and an orange wedge pointing where the wind comes from.
  - In DevTools → Sensors, set Location to "Location unavailable", then press `ใช้ตำแหน่งตอนนี้` in the picker (via `เปลี่ยนตำแหน่ง`). A Thai message appears and the map tap still works.
  - In DevTools, block `api.open-meteo.com`. The wind card shows `ข้อมูลไม่พร้อม` and the smoke card shows `มีจุดความร้อนใกล้ ควรติดตาม` (no-wind) or `ไม่พบจุดความร้อนใกล้`, never a spinner.
- [ ] **Step 5: Commit**

```bash
git add fire-air/web/views/school.js fire-air/web/app.js
git commit -m "feat(fire-air): school smoke dashboard with map" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Farmer page

**Files:**
- Create: `fire-air/web/views/farmer.js`
- Modify: `fire-air/web/app.js` (route `'#/farmer'` → `renderFarmer`)

**Interfaces:**
- Consumes: `CROPS`, `FIELDS`, `DEFAULTS_NOTE`, `ALTERNATIVES`, `POOLING_TIP` (Task 4); `compareBurn`, `summaryText` (Task 4); `parseNumber`, `bahtText`, `netText`, `compassTh`, `clockText` (Task 1); `loadWind`, `loadPm25`, `getPosition`, `loadPlace`, `savePlace`, `LOCATION_ERRORS` (Task 6); `pm25Band` (Task 2); `SMOKE_SETTINGS.calmKmh` (Task 3); `el`, `card` (Task 7)
- Produces: `renderFarmer(root): () => void`. The storage key is `'fireair.farm'`. Calculator inputs are never saved, because each interview starts fresh.

- [ ] **Step 1: Implement the calculator**
  - `h1` `เทียบเงิน: เผา กับ ไม่เผา`.
  - `.choices` with one `.btn` per crop (`aria-pressed`) in order rice, cane, maize; rice is the default. Changing crop resets the inputs to that crop's defaults and keeps the area. Set `aria-pressed` with `String(isSelected)`, because `el()` skips `false`. To reset a field, rebuild it or assign `input.value`: `el()` sets `value` as an attribute, which does not clear what the user typed.
  - A field `พื้นที่ (ไร่)` (empty by default).
  - A `p.card.card--watch` showing `DEFAULTS_NOTE`.
  - Two fieldsets, `ถ้าไม่เผา` (group `noBurn`) and `ถ้าเผา` (group `burn`). Each field from `FIELDS` gets a label `${label with {residue} replaced} (บาท/ไร่)`, an input with `type="text" inputmode="decimal" autocomplete="off"` whose value is the default, and a muted hint when one exists. Every `input` event recomputes `compareBurn` from the `parseNumber` values.
  - A result card with `aria-live="polite"` and a `.badge` `ประมาณการ`. Use `show = area > 0 ? total : perRai`, with the caption `พื้นที่ ${area} ไร่` or `ต่อ 1 ไร่ (ใส่พื้นที่เพื่อดูยอดรวม)`.
    - When `!hasInput`: only `กรอกตัวเลขเพื่อดูผล`.
    - Otherwise: `h3` `เงินเหลือเข้ากระเป๋าจริง (วันนี้)`; `.row` items `ถ้าเผา` with `netText(show.burnCash)` and `ถ้าไม่เผา` with `netText(show.noBurnCash)`; `h3` `ที่เสียไปทีหลังถ้าเผา`, then `bahtText(show.burnHiddenLoss)` and a muted `ปุ๋ยที่ต้องซื้อเพิ่ม และเงินที่อาจถูกหัก`.
    - One summary sentence. When `noBurnCostsMore`: `วันนี้ ไม่เผาต้องจ่ายเงินมากกว่า ${bahtText(show.cashGap)} แต่ถ้าเผา จะเสียทีหลังประมาณ ${bahtText(show.burnHiddenLoss)}`. When `cashGap > 0`: `ไม่เผาได้เงินเหลือมากกว่า ${bahtText(show.cashGap)} ตั้งแต่วันนี้ และไม่เสียทีหลังอีก ${bahtText(show.burnHiddenLoss)}`. Otherwise: `เงินวันนี้เท่ากัน แต่ถ้าเผา จะเสียทีหลังประมาณ ${bahtText(show.burnHiddenLoss)}`.
    - When `noBurnCostsMore`, also a muted line: `คำถามชวนคุย: ถ้ามีคนช่วยออก ${bahtText(perRai.cashGap)} ต่อไร่ จะลองไม่เผาไหม`.
  - Buttons:
    - `คัดลอกสรุป` calls `navigator.clipboard.writeText(summaryText(crop, input, result))`, where `input` is `{areaRai, ...fieldValues}` as passed to `compareBurn`, and shows `คัดลอกแล้ว`. If clipboard is missing or rejects, reveal a readonly `textarea` with the summary, `select()` it, and show `กดค้างที่ข้อความเพื่อคัดลอก`.
    - `ล้างค่า` restores the crop defaults and empties the area.
  - `h2` `ทางเลือกแทนการเผา` with one card per item. When `perRai.noBurnCash <= 0` (the master spec "no dead end" rule), `POOLING_TIP` comes first as `card--watch`, followed by `ALTERNATIVES[crop]`. Otherwise `ALTERNATIVES[crop]` comes first, then `POOLING_TIP` as a plain card.
- [ ] **Step 2: Implement the weather card** `อากาศที่ไร่ตอนนี้`
  - With no saved farm, show a `.btn` `ใช้ตำแหน่งตอนนี้`. It calls `getPosition()`, then `savePlace` and loads the weather. On failure, show `LOCATION_ERRORS[reason]`.
  - With a farm, use `Promise.all([loadWind(farm), loadPm25(farm)])`:
    - Calm wind (`speedKmh < calmKmh`): `วันนี้ลมนิ่ง ถ้าเผา ควันมีโอกาสค้างอยู่ใกล้บ้านและหมู่บ้าน`. Other wind: `ลมพัดไปทางทิศ${compassTh(fromDeg + 180)} ถ้าเผา ควันมีโอกาสลอยไปทางนั้น`. Then a muted `ข้อมูลเวลา ${clockText(time)}`.
    - PM2.5: `ฝุ่น PM2.5 เฉลี่ย 24 ชม. ${mean24h} µg/m³ (${band.label}) · ค่าจากแบบจำลอง`, then a muted `ข้อมูลเวลา ${clockText(time)}`.
    - Each failure shows `ข้อมูลไม่พร้อม`.
    - A `.btn` `เปลี่ยนเป็นตำแหน่งตอนนี้` runs geolocation again.
- [ ] **Step 3: Add the route and run** `npm test`. Expected: PASS.
- [ ] **Step 4: Check it in a browser** (360×740):
  - At `#/farmer` with rice selected and area `10`, the result reads `ถ้าเผา 0 บาท`, `ถ้าไม่เผา จ่าย 3,000 บาท`, `3,500 บาท`, followed by the interview question, with the pooling card first.
  - Type `ขายฟางข้าว` `400`. The result flips to `ได้ 1,000 บาท` for not burning, the question disappears, and the alternatives order changes.
  - Typing `๑๒`, `1,500` or an empty value never shows `NaN`.
  - `คัดลอกสรุป` copies 7 lines.
- [ ] **Step 5: Commit**

```bash
git add fire-air/web/views/farmer.js fire-air/web/app.js
git commit -m "feat(fire-air): farmer burn vs no-burn page with farm weather" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Offline support

**Files:**
- Create: `fire-air/web/sw.js`, `fire-air/web/precache.json`, `fire-air/web/manifest.webmanifest`, `fire-air/web/icon.svg`
- Modify: `fire-air/web/index.html` (add `<link rel="manifest" href="manifest.webmanifest">` and `<link rel="icon" href="icon.svg" type="image/svg+xml">`), `fire-air/web/app.js` (register the worker), `fire-air/test/site.test.js` (precache test)

**Interfaces:**
- Consumes: every file under `web/` (they all exist after Task 9)
- Produces:
  - `precache.json`: `"./"` plus every app file path relative to `web/` (`.html`, `.css`, `.js`, `.svg`, `.webmanifest`, vendored Leaflet included), excluding `sw.js`, `precache.json` and `data/`.
  - `sw.js` with `CACHE = 'fire-air-v1'` and `NETWORK_TIMEOUT_MS = 5000`:
    - install: fetch `precache.json` (`cache: 'no-store'`), call `caches.open(CACHE).addAll(list)`, then `skipWaiting()`.
    - activate: `clients.claim()`.
    - fetch: handle only same-origin `GET` requests (cross-origin requests to Open-Meteo and OSM tiles pass through untouched) with this logic:

```js
const rejectAfter = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const network = fetch(request).then((res) => { if (res.ok) cache.put(request, res.clone()); return res; });
  network.catch(() => {});                       // the timeout may win the race
  try {
    return await Promise.race([network, rejectAfter(NETWORK_TIMEOUT_MS)]);
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) ?? network;
  }
}
```

  - `manifest.webmanifest`: `{"name": "ควันไปไหน", "short_name": "ควันไปไหน", "lang": "th", "start_url": "./", "scope": "./", "display": "standalone", "background_color": "#F8FAF9", "theme_color": "#1B5E20", "icons": [{"src": "icon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any"}]}`
  - `icon.svg`: a 512×512 rounded square in `#1B5E20`, with an `#D97706` flame above two white wind curves.
  - `app.js`: `if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});`

- [ ] **Step 1: Add the failing test** to `fire-air/test/site.test.js`

```js
test('precache.json lists exactly the app files', () => {
  const list = JSON.parse(readFileSync(join(WEB, 'precache.json'), 'utf8'));
  assert.ok(list.includes('./'));
  const expected = webFiles({ withVendor: true }).filter((p) => p !== 'sw.js' && p !== 'precache.json').sort();
  assert.deepEqual(list.filter((p) => p !== './').sort(), expected);
});
```

- [ ] **Step 2: Run** `npm test`. Expected: FAIL with `ENOENT … precache.json`.
- [ ] **Step 3: Create the four files and wire up `index.html` and `app.js`.**
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Check offline in a browser**
  - Load `http://localhost:8000/` once, then in DevTools → Application → Service Workers confirm `sw.js` is activated.
  - Tick "Offline" and reload. The shell loads and the header says `ออฟไลน์ · ใช้ข้อมูลที่เก็บไว้`.
  - `#/farmer`: the calculator works fully.
  - `#/school`: the smoke card uses the cached `fires.json` with its age, and the wind and PM2.5 cards show `ข้อมูลไม่พร้อม` within about 8 s.
- [ ] **Step 6: Commit**

```bash
git add fire-air/web/sw.js fire-air/web/precache.json fire-air/web/manifest.webmanifest fire-air/web/icon.svg fire-air/web/index.html fire-air/web/app.js fire-air/test/site.test.js
git commit -m "feat(fire-air): offline support with network-first service worker" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Deploy pipeline and team README

**Files:**
- Create: `.github/workflows/fire-air.yml`, `fire-air/README.md`

**Interfaces:**
- Consumes: `fetch_fires.py` (Task 5); the whole `web/` site; both test suites
- Produces: a live site at `https://jamesjem.github.io/Elemental-hackathon/` that refreshes its hotspot data every 3 hours

- [ ] **Step 1: Write the workflow** `.github/workflows/fire-air.yml`

```yaml
name: fire-air
on:
  push:
    branches: [main]
    paths: ['fire-air/**', '.github/workflows/fire-air.yml']
  schedule:
    - cron: '17 */3 * * *'
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: fire-air-pages
  cancel-in-progress: false
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    defaults:
      run:
        working-directory: fire-air
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
      - run: python3 -m unittest -v
      - run: npm test
      - run: python3 fetch_fires.py web/data/fires.json
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: fire-air/web
      - id: deployment
        uses: actions/deploy-pages@v5
```

If every FIRMS source fails, `fetch_fires.py` exits 1 and the job stops before deploying. The previous deployment then stays live, and the app shows its age and the 12-hour stale warning.

- [ ] **Step 2: Write `fire-air/README.md` in plain Thai** with these sections:
  1. What the app is, in 3 lines, with a link to the spec.
  2. Run it locally: `cd fire-air && python3 fetch_fires.py && python3 -m http.server 8000 -d web`, then open `http://localhost:8000`.
  3. Run the tests: `python3 -m unittest -v` and `npm test` (nothing to install).
  4. Where to change things: `web/lib/config.js` (smoke settings, calculator defaults, alternatives) and `web/lib/pm25.js` (advice text). When adding a file under `web/`, also add it to `web/precache.json`; a test reports anything missing.
  5. Data sources and limits: a hotspot is not always burning; PM2.5 is a model value, not a station reading; the coordinates sent to Open-Meteo are rounded to about 1 km; for wider use, OSM tiles need another tile provider.
  6. Team checklist before the presentation, each item with its file:
     - The default numbers in `CROPS` (300, 350 and 400 บาท/ไร่ from the AI-written master spec): verify them or replace them with interview data.
     - The school advice in `pm25.js`: compare it with PCD and กรมอนามัย guidance and any school color-flag program.
     - The band colors.
     - `สารเร่ง พด.2` and the other `ALTERNATIVES`.
     - Whether 30 km, ±45° and calm < 5 km/h make sense.
     - The app name `ควันไปไหน` (appears in `index.html` and `manifest.webmanifest`).
  7. How deployment works: GitHub Actions plus Pages, refreshed every 3 hours, with a manual run from the Actions tab.
- [ ] **Step 3: Run the full suite**

Run: `python3 -m unittest -v && npm test`
Expected: all Python and Node tests PASS.

- [ ] **Step 4: Commit**

```bash
cd /home/baramee/Elemental-hackathon/.claude/worktrees/fire-air-app
git add .github/workflows/fire-air.yml fire-air/README.md
git commit -m "ci(fire-air): test, fetch hotspots and deploy to Pages every 3 hours" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 5: Ask the user before going public.** The steps below publish the site and change the GitHub repository. Ask for a yes covering all of: (a) enable Pages with GitHub Actions as the source, (b) push `fire-air-app`, (c) open a PR into `main`, and (d) who merges. After a yes:

```bash
gh api -X POST repos/jamesjem/Elemental-hackathon/pages -f build_type=workflow
git push -u origin worktree-fire-air-app:fire-air-app
gh pr create --base main --head fire-air-app --title "fire-air: ควันไปไหน prototype" --body "<summary of tasks 1-10, test counts, the team checklist, and the line: 🤖 Generated with [Claude Code](https://claude.com/claude-code)>"
```

- [ ] **Step 6: After the merge, verify the live site**

Run: `gh run watch $(gh run list --workflow fire-air.yml --limit 1 --json databaseId --jq '.[0].databaseId') && curl -sS -o /dev/null -w "%{http_code}\n" https://jamesjem.github.io/Elemental-hackathon/ && curl -sS https://jamesjem.github.io/Elemental-hackathon/data/fires.json | head -c 120`
Expected: the run succeeds; `200`; JSON starting with `{"fetchedAt":"`. Open the URL on a real phone and repeat the Task 8 and Task 9 browser checks.
