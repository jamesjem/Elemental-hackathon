# Contacts card (ผู้รับจ้าง ผู้รับซื้อ กลุ่มรวมแปลง) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The farmer page shows the contractors, buyers and area LINE groups whose service area covers the farm. The list starts empty and has a helpful empty state.

**Architecture:** A static list goes in `web/lib/contacts.js`, with a pure `contactsNear()` filter that uses `distanceKm` from geo.js. A new card in `views/farmer.js` re-renders whenever the crop or the farm place changes. Nothing leaves the phone.

**Tech Stack:** Vanilla ES modules, the `el()` helper from views/ui.js, node:test, Playwright (scratchpad) for the browser check.

**Spec:** `docs/superpowers/specs/2026-12-06-fire-air-contacts-design.md`

All paths below are relative to `fire-air/`.

## Global Constraints
- No server, no accounts, no booking in the app. Do not add fetch calls for contacts.
- Every contact must have a `consentDate` (YYYY-MM-DD). A price (`priceNote`) must have a `source` that exists in SOURCES.
- LINE links must start with `https://line.me/`. Phone numbers become `tel:` links.
- The disclaimer must read exactly: `แอปรวมรายชื่อเท่านั้น ไม่รับประกันงาน ตกลงราคากันเองก่อนเริ่มงาน`
- The group hint must read exactly: `นัดเพื่อนบ้านไถพร้อมกัน ต่อราคาได้`
- Empty state: `ยังไม่มีในพื้นที่นี้`, a link to `https://emachine.doae.go.th`, and a link labelled `อยากลงรายชื่อ ติดต่อทีม` pointing to `https://github.com/jamesjem/Elemental-hackathon/issues/new`
- Crop keys are `rice`, `cane`, `maize` (the same keys as in CROPS).
- Thai copy should use simple words and match the existing cards.

## Review Focus
1. **Farm exactly on the radius edge.** Treat the edge as inside (`<=`). Add a test.
2. **Crop is changed after the card has rendered.** The card must refilter. Covered by the browser check.
3. **The location button is pressed after the page is open.** The card must update without a reload. Covered by the browser check.
4. **A contact has a phone but no LINE, or the reverse.** Show only the buttons that exist. Covered by the browser check with test contacts.
5. **The validator must reject bad entries even though CONTACTS is empty.** Test it with bad samples, so the guard is proven before any real data arrives.

---

### Task 1: contacts.js, its validator, and sources

**Files:**
- Create: `web/lib/contacts.js`
- Create: `test/contacts.test.js`
- Modify: `web/lib/sources.js` (add `doaeRegistry`, `thairathPlough`)
- Modify: `web/lib/config.js:66` (`POOLING_TIP`)

**Interfaces:**
- Produces:
  - `CONTACTS` (an array, empty).
  - `contactsNear(place: {lat, lon}, crop: string, list = CONTACTS) -> Array<contact & {km: number}>`. Groups come first, then the rest; within each part, nearest first.
  - `contactProblems(c) -> string[]`, where an empty array means valid.
  - `POOLING_TIP` gains `source: 'thairathPlough'`.

- [ ] **Step 1: Write the failing tests** in `test/contacts.test.js`:
  - `every listed contact passes contactProblems`: for each entry of CONTACTS, `contactProblems(c)` deep-equals `[]`.
  - `contactProblems rejects bad entries`:
    - start from a valid sample `{ kind:'machine', name:'ก', crops:['rice'], services:'ไถกลบตอซัง', phone:'0812345678', area:{lat:18.8, lon:99, radiusKm:20, label:'อ.สันทราย'}, consentDate:'2026-12-01', addedBy:'ทีม' }`, which must return `[]`;
    - each of these returns a non-empty result: no consentDate; kind `'x'`; no phone and no line; line `'http://evil'`; radiusKm 0; lat missing; crops `['wheat']`; priceNote without source; priceNote with an unknown source.
  - `contactsNear filters by radius and crop, sorts groups first then by distance`:
    - the farm is `{lat:18.8, lon:99}`;
    - samples: a machine 5 km away, a machine 2 km away, a group 10 km away, one that is out of range, and one with the wrong crop;
    - the result ids, in order, are group, 2 km, 5 km.
  - `contact exactly on the radius edge is included`: use `distanceKm` to set radiusKm equal to the distance.
  - `POOLING_TIP cites a known source`.

- [ ] **Step 2: Run** `node --test test/contacts.test.js`. Expected: FAIL because the module was not found.

- [ ] **Step 3: Implement.**
  - In `contacts.js`:
    - Add a header comment that explains the fields and shows one commented-out example entry.
    - `CONTACTS = []`.
    - `contactProblems` checks:
      - kind is in `machine|buyer|group`;
      - name is non-empty;
      - crops is non-empty and every item is in `Object.keys(CROPS)`;
      - phone or line exists;
      - line starts with `https://line.me/`;
      - area lat and lon are finite, radiusKm > 0, and the label is non-empty;
      - consentDate matches `/^\d{4}-\d{2}-\d{2}$/`;
      - if there is a priceNote, `SOURCES[source]` exists.
  - `contactsNear` adds `km` and keeps an entry when `km <= area.radiusKm` and its crops include the crop.
  - In `sources.js`, add:
    - `doaeRegistry`: org `กรมส่งเสริมการเกษตร`, title `ระบบทะเบียนผู้ให้บริการเครื่องจักรกลการเกษตร`, url `https://emachine.doae.go.th`, checked `2026-12-06`;
    - `thairathPlough`: org `ไทยรัฐ`, title `ค่าจ้างรถไถนา และการไถรอบสองเองด้วยรถไถเดินตาม (25 พ.ค. 2567)`, url `https://www.thairath.co.th/agriculture/agricultural-products/2788214`, checked `2026-12-06`.
  - Change POOLING_TIP to:
    - detail: `จ้างพร้อมกันหลายไร่ รถไม่ต้องวิ่งไปมาหลายรอบ ต่อราคาได้ง่ายขึ้น ถ้าไถรอบสองเองด้วยรถไถเดินตาม ประหยัดได้ราว 200 บาท/ไร่`
    - source: `thairathPlough`

- [ ] **Step 4: Run** `npm test`. Expected: all pass, including the existing sources tests.

### Task 2: Farmer page card

**Files:**
- Modify: `web/views/farmer.js` (new `contactsCard`, re-rendered in `buildFields` crop path, `locate`, initial render; tipCard shows `sourceNote(tip.source)` when present)
- Modify: `web/styles.css` (only if `a.btn` does not already look like a button)
- Modify: `web/precache.json` (add `lib/contacts.js`), `web/sw.js` (`CACHE = 'fire-air-v3'`)

**Interfaces:**
- Consumes: `contactsNear(place, crop)` and the `CONTACTS` shape from Task 1; `sourceNote('doaeRegistry')`.

- [ ] **Step 1: Write the card.**
  - It is a `card('คนรับจ้างและคนรับซื้อแถวนี้')` placed after `altBox` and before `weatherCard`, with a function `showContacts()`.
  - No farm: show `กด "ใช้ตำแหน่งตอนนี้" ในการ์ดอากาศด้านล่าง เพื่อดูคนรับงานแถวไร่`.
  - Farm and matches: one item per contact, showing:
    - name;
    - services;
    - `ห่าง ~N กม.` (use the existing number helper in format.js);
    - area label;
    - `ยินยอมให้ลงเมื่อ <consentDate>`;
    - `a.btn` `โทร` with `href="tel:..."` when there is a phone;
    - `a.btn` `LINE` with `target="_blank" rel="noopener"` when there is a line link;
    - groups also get the group hint line;
    - if there is a priceNote, add it with `sourceNote(source)`.
  - Farm but no matches: show the empty-state copy and links from Global Constraints, plus `sourceNote('doaeRegistry')`.
  - Always end with the disclaimer, using `muted`.
  - Call `showContacts()` on the first render, when the crop changes, and after `locate` sets `farm`.

- [ ] **Step 2: Bump the cache.** Add `lib/contacts.js` to precache and set CACHE to `fire-air-v3`.

- [ ] **Step 3: Run** `npm test`. Expected: all pass. The sources test scans views for sourceNote ids.

- [ ] **Step 4: Browser check** with a scratchpad Playwright script. Run `python3 -m http.server 8765` from `web/`.
  - Run A, the real empty list: set localStorage `fireair.farm` to `{lat:18.79, lon:98.99}` using the STORAGE_KEY constant in farmer.js. Open `#/farmer` and check that `ยังไม่มีในพื้นที่นี้`, the emachine link and the disclaimer are visible. Also check that removing the farm shows the locate hint.
  - Run B, test contacts: use `page.route('**/lib/contacts.js')` to serve a copy whose CONTACTS holds one group with LINE only, one machine with phone only, and one cane-only buyer.
    - On rice, the group shows first with the hint, the machine has only a `โทร` button, and the buyer is hidden.
    - Click `อ้อย`: the list refilters (if the group/machine crops exclude cane, only the buyer shows).
  - In both runs there are no page errors. Take a screenshot and look at it.

- [ ] **Step 5: Report** to the user. Do not commit unless asked.
