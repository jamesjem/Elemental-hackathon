# Deep Technical, Agronomic & Meteorological Audit: ควันไปไหน (`fire-air`)

**Repository:** `jamesjem/Elemental-hackathon` (`fire-air`)
**Purpose:** Comprehensive flaw analysis, science-based fixes, and region-labeled Thai agricultural & air-quality reference data with every source explicitly labeled for direct integration into `web/lib/config.js`, `web/lib/pm25.js`, `fetch_fires.py`, and the Service Worker.

---

## 1. Executive Summary of Flaws & Fix Priorities

| Priority | Component / File | Core Flaw Identified | Required Fix |
| :--- | :--- | :--- | :--- |
| **P0** | `web/lib/config.js` (`CROPS`, `ALTERNATIVES`) | Unverified AI placeholders; rice lacks revenue/regional variance, sugarcane lacks per-rai yield conversion, maize is `0` across all fields. | Replace with region/terrain-labeled Thai benchmarks cited to LDD, DOAE, OCSB, and OAE. |
| **P0** | Root `README.md` | Nearly blank (`# Elemental-hackathon` only); judges reviewing asynchronously will miss `fire-air/` and the live GitHub Pages URL. | Add 3-line pitch, live demo URL, mobile screenshots, and architecture summary at repo root. |
| **P1** | `web/lib/pm25.js` (`PM25_BANDS`) | Unchecked against Thailand's updated 37.5 µg/m³ standard and official School Air Quality Flag guidelines. | Align 5-tier bands, colors, and school actions to PCD and Department of Health (กรมอนามัย); disclose hourly vs. 24h average mismatch. |
| **P1** | `fetch_fires.py` & `SMOKE_SETTINGS` | No multi-satellite deduplication; Suomi NPP EOL (late 2026) risk; overly wide `±45°` (90°) cone at 30 km and 12h stale-fire wind projection cause false alarms. | Deduplicate hotspots (750 m–1 km / 2h window), prioritize NOAA-20/21, narrow cone dynamically by wind speed, cap active plumes at 4–6h, and pull real Air4Thai/DustBoy station data. |
| **P2** | Service Worker & Map Tiles | Double-reload cache trap risks serving stale `fires.json` to schools; OpenStreetMap public tile server prohibits heavy/offline app usage. | Switch `fires.json` to Network-First (5s timeout + staleness badge); plan migration to static Protomaps (`.pmtiles`). |

---

## 2. Verified Crop Economics & Nutrient Loss (`web/lib/config.js`)

### 2.1 National Agronomic Baseline: Residue Weight & Nutrient Loss When Burned
*Sources: Land Development Department (กรมพัฒนาที่ดิน / LDD) crop residue nutrient composition data; Department of Agricultural Extension (กรมส่งเสริมการเกษตร / DOAE) conservative soil-loss valuation.*

| Crop | Dry Residue Weight *(Source: LDD)* | NPK Composition *(Source: LDD)* | Direct Nutrient Loss When Burned (THB/rai) | Area-Specific Agronomic Note |
| :--- | :--- | :--- | :--- | :--- |
| **ข้าว (Rice)** | **650 kg/rai** | N 0.55%, P 0.09%, K 2.39% | **193 THB/rai** *(Source: DOAE official conservative baseline)* to **300–400 THB/rai** *(adjusted for current fertilizer prices & organic matter loss)* | Nitrogen (~3.6 kg/rai) volatilizes almost completely in smoke; potassium remains partly in ash on flat Central plains unless washed/blown away. |
| **อ้อย (Sugarcane)** | **1,600 kg/rai** | N 0.49%, P 0.21%, K 0.58% | **350–500 THB/rai** *(Derived from LDD NPK load: ~7.8 kg N + ~3.4 kg P lost per rai)* | Burning also destroys the moisture-retaining mulch blanket critical for sandy soils in the Northeast. |
| **ข้าวโพดเลี้ยงสัตว์ (Maize)** | **995 kg/rai** | N 0.53%, P 0.15%, K 2.21% | **250–450 THB/rai** *(Derived from LDD NPK load: ~5.3 kg N + ~1.5 kg P + K runoff)* | **Higher loss on Northern highlands:** ash carrying potassium (~22 kg/rai) washes downhill during early rains, accelerating topsoil erosion. |

---

### 2.2 Regional Cost & Revenue Benchmarks (Labeled by Area & Terrain)

#### A. ข้าว (Rice — THB/rai)
* **Stubble Plowing (ไถกลบตอซัง):** National benchmark **240–480 THB/rai** *(Source: Department of Agricultural Extension / DOAE)*.
  * *Central Plain (ภาคกลาง นาชลประทาน):* **250–350 THB/rai** — flat terrain, high tractor availability *(Source: DOAE & TDRI field surveys)*.
  * *Northeast (ภาคอีสาน นาน้ำฝน):* **250–380 THB/rai** — dry/hard post-harvest soil increases tractor effort *(Source: DOAE & regional contractor rates)*.
  * *North (ภาคเหนือ แปลงเล็ก/หุบเขา):* **350–480+ THB/rai** — fragmented small plots and mobilization overhead *(Source: DOAE upper-bound range)*.
* **Straw Baling Service (จ้างรถอัดฟาง):** **300–600 THB/rai** (30–60 THB/bale × 8–15 bales/rai, averaging ~10–12 bales/rai) *(Source: DOAE & local contractor market surveys)*.
* **Straw Sale Revenue (ขายฟางข้าว — High Regional Variance):**
  * *Central–West Livestock / Biomass Hubs (สระบุรี ลพบุรี นครปฐม ราชบุรี):* **40–80 THB/bale** (~**400–800 THB/rai gross**; net **+150 to +250 THB/rai** after ~45 THB/bale baling) *(Source: Regional dairy/livestock feed market surveys)*.
  * *Remote Northeast Rainfed Areas (ภาคอีสานห่างไกลลานรับซื้อ):* Selling uncut in-field straw rights yields **~20 THB/rai** (e.g., Nakhon Ratchasima contractor model) or **~9.5 THB/bale** farmgate *(Source: Field case studies, Nakhon Ratchasima)*. Without pooling, solo baling often results in negative net cash.

#### B. อ้อย (Sugarcane — Converted to THB/rai by Regional Yield)
*Yield Conversion Source: Office of the Cane and Sugar Board (สำนักงานคณะกรรมการอ้อยและน้ำตาลทราย / OCSB) & AEC Thailand regional yield data — **North 9.60 tons/rai**, **Central 9.51 tons/rai**, **Northeast 9.31 tons/rai**, **East 9.10 tons/rai** (National average **9.43 tons/rai**).*

* **Preliminary Cane Price (2568/69 Season):** **890 THB/ton** at 10 CCS (±53.40 THB/CCS), single national rate across all 9 zones *(Source: OCSB / Cabinet approval for 2568/69 season)*.
* **Burnt-Cane Penalty (หักเงินอ้อยไฟไหม้):** **-30 THB/ton** nationwide *(Source: OCSB / Ministry of Industry regulation)*.
  * *East:* **-273 THB/rai** | *Northeast:* **-279 THB/rai** | *Central:* **-285 THB/rai** | *North:* **-288 THB/rai**.
* **Fresh-Cut Government Subsidy (เงินช่วยตัดอ้อยสด):** **+120 THB/ton** nationwide *(Source: Ministry of Industry / OCSB; for 2568/69 split into 51 THB/ton late 2026 + 69 THB/ton Jan 2027 due to budget delays)*.
  * *East:* **+1,092 THB/rai** | *Northeast:* **+1,117 THB/rai** | *Central:* **+1,141 THB/rai** | *North:* **+1,152 THB/rai**.
  * *UI Requirement:* Explicitly label as **"ได้ช้าข้ามปี / รัฐแบ่งจ่าย"** so immediate cash flow is not misrepresented.
* **Sugarcane Leaf Biomass Sale (ขายใบอ้อย):**
  * *Within Biomass Mill Radius (e.g., Mitr Phol Group zones in ชัยภูมิ ขอนแก่น กาฬสินธุ์ สุพรรณบุรี สิงห์บุรี กำแพงเพชร):* **900 THB/ton** of collected leaves (~0.8–1.2 tons collected/rai = **~720–1,080 THB/rai gross** before baling/hauling) *(Source: Mitr Phol Group biomass procurement announcements)*.
  * *Outside Mill Radius:* **0 THB/rai** — leave leaves as in-field mulch.

#### C. ข้าวโพดเลี้ยงสัตว์ (Maize — Flatland vs. Highland Split)
*Production Cost & Yield Source: Office of Agricultural Economics (สำนักงานเศรษฐกิจการเกษตร / OAE) & farmer group cost surveys (2026) — total production cost 3,000–5,662 THB/rai; rainfed yield 650–800 kg/rai; irrigated yield up to 900 kg/rai.*

* **Flatland / Mechanizable Zones (ที่ราบ เช่น เพชรบูรณ์ตอนล่าง ลพบุรี สระบุรี นครสวรรค์):**
  * *Stubble Plowing / Land Prep (ไถกลบตอซังเว้น 15 วัน):* **400–600 THB/rai** (up to 600–900 THB/rai for full double-pass prep) *(Source: OAE & LDD flatland maize guidelines)*.
* **Highland / Sloped Zones (>12% Slope — ภาคเหนือ เช่น น่าน แม่ฮ่องสอน เชียงใหม่ ตาก เพชรบูรณ์ตอนบน):**
  * *Tractor Plowing:* **Not feasible (`0 / เข้าไม่ได้`)** *(Source: Highland Research and Development Institute / HRDI & LDD slope guidelines)*.
  * *Verified Alternatives:* **No-till mulching (สับ/ล้มตอซังคลุมดินไม่ไถพรวน)** (~**300–500 THB/rai** household labor equivalent) or **mobile Biochar pyrolysis kiln** *(Source: HRDI & ERDI-CMU)*.

---

### 2.3 Fact-Checking `ALTERNATIVES` (Microbial Decomposers)
*Source: Land Development Department (กรมพัฒนาที่ดิน / LDD) official microbial product manuals.*
* **สารเร่งซุปเปอร์ พด.2 (Verified — Correct for Stubble):** Free at LDD stations and หมอดินอาสา. Contains 5 microbial strains to brew liquid bio-extract (1 packet $\rightarrow$ 50 L, diluted 1:500–1:1,000) sprayed to accelerate rice stubble decomposition before plowing. *Constraint:* Requires soil moisture/water and ~15 days before planting.
* **สารเร่งซุปเปอร์ พด.1:** Designed for **solid compost piles** (1 packet per 1 ton of straw/stalks), suitable for highland maize or small plots near homesteads rather than flooded paddies.

---

## 3. Official Thailand PM2.5 Bands & School Advice (`web/lib/pm25.js`)

*Sources: Pollution Control Department (กรมควบคุมมลพิษ / PCD) National Ambient Air Quality Standard (updated 24-hour PM2.5 threshold to 37.5 µg/m³); Department of Health (กรมอนามัย / DoH) Ministry of Public Health — School Air Quality Flag Program (โครงการธงคุณภาพอากาศโรงเรียน).*

| Level (ระดับ) | PM2.5 (µg/m³, 24h) | TH AQI | Official Color & UI Hex | Official School & Student Action *(Source: DoH / ธงสีโรงเรียน)* |
| :--- | :--- | :--- | :--- | :--- |
| **ดีมาก** (Very Good) | **0 – 15.0** | 0 – 25 | **สีฟ้า (Blue)** `#00B0F0` *(text-safe badge: `#0284C7`)* | ทำกิจกรรมกลางแจ้ง เข้าแถวหน้าเสาธง และเรียนวิชาพละได้ตามปกติ |
| **ดี** (Good) | **15.1 – 25.0** | 26 – 50 | **สีเขียว (Green)** `#16A34A` | เด็กทั่วไปทำกิจกรรมปกติ; **เด็กกลุ่มเสี่ยง** (หอบหืด/ภูมิแพ้) เลี่ยงออกกำลังกายหนักกลางแจ้งและสังเกตอาการ |
| **ปานกลาง** (Moderate) | **25.1 – 37.5** | 51 – 100 | **สีเหลือง (Yellow)** `#EAB308` *(use dark text `#1F2937`)* | **ปรับลดเวลาเข้าแถวหน้าเสาธงและกิจกรรมกลางแจ้ง**; เด็กกลุ่มเสี่ยงลดเวลาอยู่กลางแจ้งและสวมหน้ากากป้องกันฝุ่น |
| **เริ่มมีผลกระทบต่อสุขภาพ** | **37.6 – 75.0** | 101 – 200 | **สีส้ม (Orange)** `#F97316` | **งดเข้าแถวหน้าเสาธง/ลดเวลาวิชาพละกลางแจ้ง** เด็กทุกคนสวมหน้ากากเมื่อออกนอกห้อง; เด็กกลุ่มเสี่ยงเข้า**ห้องปลอดฝุ่น**และเตรียมยาประจำตัว |
| **มีผลกระทบต่อสุขภาพ** | **> 75.0** | > 200 | **สีแดง (Red)** `#DC2626` | **งดกิจกรรมกลางแจ้งและงดวิชาพละนอกอาคารทั้งหมด** ให้เด็กอยู่ในอาคาร/ห้องปลอดฝุ่น ปิดประตูหน้าต่าง สวมหน้ากาก N95/อนามัยเมื่อจำเป็น |

> **Unit Mismatch Disclosure:** PCD's 5-color standard is defined on a **24-hour rolling average**, whereas Open-Meteo returns **instantaneous hourly `pm2_5`**. Always display a UI disclaimer: *"ค่าประมาณการรายชั่วโมง (เทียบเกณฑ์สี คพ.)"*.

---

## 4. Deep Technical & Meteorological Flaws + Upgrades

### 4.1 Open-Meteo PM2.5 Resolution Trap (~45 km in Thailand)
* *Source: Open-Meteo Air Quality API Documentation & ECMWF CAMS Global Atmospheric Composition Forecasts.*
* **Flaw:** Open-Meteo's 11 km resolution applies only to Europe. In Thailand, it falls back to **CAMS Global at `0.4°` (~45 km × 45 km grid), updated 3-hourly (12h model cycle)**, which averages out localized field-burning plumes and misses Northern mountain-valley inversions.
* **Fix:** Extend `fetch_fires.py` (already running every 3 hours on GitHub Actions) to fetch real ground-station readings from **Air4Thai (PCD)** or **CMU CCDC DustBoy Open API** (`GET /api/dustboy/nearme/{lat}/{lng}/{distance}` up to 20 km) *(Source: Chiang Mai University CCDC DustBoy API)*. Show real station readings within 20–25 km first, falling back to Open-Meteo CAMS with an explicit `แบบจำลอง 45 กม.` label.

### 4.2 Smoke Plume Geometry & Stale-Fire Mismatch (`SMOKE_SETTINGS`)
* *Sources: Pasquill–Gifford Gaussian Plume Dispersion Model; World Meteorological Organization (WMO) calm-wind definitions.*

| Parameter | Current Setting | Scientific Flaw | Recommended Fix |
| :--- | :--- | :--- | :--- |
| **Cone Angle** | `±45°` (90° total) | Covers ~707 km² at 30 km, causing constant false alarms across entire districts. | **Dynamic by wind speed:** `±20°` if wind `≥ 12 km/h`; `±30°` if `5–11.9 km/h`; `360°` if calm (`< 5 km/h`). |
| **Calm Wind** | `< 5 km/h` at 30 km | True WMO calm is `≤ 0.5 m/s` (1.8 km/h); light/variable wind (`< 5 km/h`) traps smoke locally rather than carrying it 30 km. | Keep `< 5 km/h` as "ลมนิ่ง/แปรปรวน", **shrink alert radius to `8–10 km`** (local smoke-trap circle). |
| **Max Fire Age** | `12 hours` | At 10 km/h wind, smoke travels 30 km in 3 hours. Projecting *current* wind onto a 10–12h old fire creates wrong-direction alerts. | **Active plume (`0–4h`, max `6h`):** draw directional cone. **History (`6–12h`):** faded marker only. |
| **Alert Radius** | Flat `30 km` | Treats a distant 29 km hotspot identically to a 3 km fire. | **High Risk:** `≤ 10 km` downwind; **Watch:** `10–25 km` downwind (cap at 25–30 km). |

### 4.3 VIIRS Satellite Deduplication & Suomi NPP End-of-Life
* *Sources: NASA Earthdata / FIRMS VIIRS 375m Active Fire Product Documentation; NOAA JPSS Mission Status.*
* **Suomi NPP EOL:** Suomi NPP reached anticipated **end-of-life on or before October 2026** *(Source: NASA Earthdata)*. Treat Suomi NPP as optional/legacy in `fetch_fires.py` and prioritize **NOAA-20** and **NOAA-21**.
* **Multi-Satellite Double Counting:** NOAA-21 orbits ~50 minutes ahead of NOAA-20, causing duplicate detections of the same fire within ~1 hour (~13:30 and ~01:30 local time).
  * *Fix in `fetch_fires.py`:* Sort detections by `frp` (Fire Radiative Power) descending; merge points within **750 m–1 km** (Haversine) AND **2 hours** of `acq_time`, preserving max `frp` and storing `sat_count`.
* **Blind-Spot Disclosure:** Polar satellites pass twice daily; short 30–60 minute morning/late-afternoon straw burns are frequently missed. Disclose this directly in the UI.

### 4.4 OpenStreetMap Tile Usage Policy & Service Worker Caching
* *Source: OpenStreetMap Foundation (OSMF) Tile Usage Policy.*
* **Tile Policy Risk:** OSMF prohibits bulk/offline tile pre-fetching and generic `User-Agent` headers, and blocks high-traffic apps without notice.
  * *Fix:* Migrate to static **Protomaps (`.pmtiles`)** hosted on Cloudflare R2 (free tier) with MapLibre GL JS or `protomaps-leaflet`—zero backend, 100% policy-compliant, and legally offline-cacheable.
* **Service Worker Stale Alert Risk:** Split caching strategies: keep `precache.json` assets Cache-First (with a 1-tap refresh banner on new SW install), but serve `fires.json` as **Network-First (5-second timeout)** falling back to cache with a prominent amber staleness badge if data age exceeds 4 hours.

---

## 5. Drop-In Region-Aware Config (`web/lib/config.js`)

```javascript
export const REGIONS = {
  central: { label: 'ภาคกลาง / ที่ราบชลประทาน' },
  northeast: { label: 'ภาคอีสาน / ที่ราบน้ำฝน' },
  north_flat: { label: 'ภาคเหนือ / ที่ราบหุบเขา' },
  north_highland: { label: 'ภาคเหนือ / พื้นที่สูงลาดชัน (>12%)' }
};

export const CROPS = {
  rice: {
    name: 'ข้าว',
    residueKgPerRai: 650, // Source: กรมพัฒนาที่ดิน (LDD)
    byRegion: {
      central: {
        plowingCost: 300,      // Source: DOAE (240-480 บ./ไร่; ภาคกลาง 250-350)
        balingCost: 450,       // Source: อัตรารับจ้าง ~45 บ./ก้อน x 10 ก้อน
        biomassSale: 600,      // Source: ตลาดฟางโคนมภาคกลาง 40-80 บ./ก้อน
        fertilizerLoss: 300,   // Source: DOAE ขั้นต่ำ 193 บ./ไร่ + ปรับราคาปุ๋ยปัจจุบัน
        subsidyOrPenalty: 0,
        note: 'ใกล้ตลาดโคนม/ชีวมวล ขายฟางอัดก้อนได้ราคาดี'
      },
      northeast: {
        plowingCost: 320,
        balingCost: 400,
        biomassSale: 20,       // Source: กรณีศึกษาขายเหมาฟางติดแปลง จ.นครราชสีมา ~20 บ./ไร่
        fertilizerLoss: 300,
        subsidyOrPenalty: 0,
        note: 'หากไกลฟาร์มสัตว์ การไถกลบ+พด.2 มักคุ้มกว่าอัดฟางขายเดี่ยว'
      },
      north_flat: {
        plowingCost: 400,      // Source: DOAE แปลงเล็กค่าขนย้ายสูงกว่าภาคกลาง
        balingCost: 480,
        biomassSale: 250,
        fertilizerLoss: 320,
        subsidyOrPenalty: 0,
        note: 'ควรรวมแปลงข้างเคียงจ้างรถไถ/รถอัดฟางเพื่อลดค่าขนย้าย'
      },
      north_highland: {
        plowingCost: 480,
        balingCost: 0,         // พื้นที่ลาดชัน รถอัดฟางเข้าไม่ถึง
        biomassSale: 0,
        fertilizerLoss: 350,
        subsidyOrPenalty: 0,
        note: 'พื้นที่ลาดชัน รถอัดฟางเข้ายาก แนะนำทำปุ๋ยหมัก พด.1 หรือคลุมดิน'
      }
    }
  },
  sugarcane: {
    name: 'อ้อย',
    residueKgPerRai: 1600, // Source: กรมพัฒนาที่ดิน (LDD)
    byRegion: {
      central: {
        yieldTonPerRai: 9.51,  // Source: กอน. (OCSB) / AEC Thailand
        extraFreshCutCost: 665,// ประมาณการส่วนต่างค่าตัดสด ~70 บ./ตัน (ผู้ใช้ปรับแก้ได้)
        biomassSale: 900,      // Source: ราคารับซื้อใบอ้อยโรงไฟฟ้าชีวมวล (เช่น เครือมิตรผล 900 บ./ตัน)
        fertilizerLoss: 420,   // Source: คำนวณจาก NPK ใบอ้อย 1,600 กก./ไร่ (LDD)
        burntPenaltySaved: 285,// Source: กอน. หักเงินอ้อยไฟไหม้ 30 บ./ตัน
        freshSubsidy: 1141,    // Source: กอน./ก.อุตฯ เงินช่วยอ้อยสด 120 บ./ตัน (จ่ายช้าข้ามปี)
        note: 'เงินช่วย 120 บ./ตันมักจ่ายล่าช้า ควรเทียบกระแสเงินสดหน้างานด้วย'
      },
      northeast: {
        yieldTonPerRai: 9.31,  // Source: กอน. (OCSB) / AEC Thailand
        extraFreshCutCost: 650,
        biomassSale: 850,      // เฉพาะในรัศมีโรงไฟฟ้าชีวมวล (นอกรัศมีปรับเป็น 0)
        fertilizerLoss: 450,
        burntPenaltySaved: 279,
        freshSubsidy: 1117,
        note: 'หากอยู่นอกเขตโรงงานรับซื้อใบอ้อย ให้ปรับค่าขายใบเป็น 0 แล้วไว้ใบคลุมดิน'
      },
      north_flat: {
        yieldTonPerRai: 9.60,  // Source: กอน. (OCSB) / AEC Thailand
        extraFreshCutCost: 670,
        biomassSale: 0,
        fertilizerLoss: 420,
        burntPenaltySaved: 288,
        freshSubsidy: 1152,
        note: 'ปรับค่าขายใบอ้อยได้หากอยู่ในเขตโรงงานรับซื้อชีวมวล'
      },
      north_highland: {
        yieldTonPerRai: 8.50,
        extraFreshCutCost: 850,
        biomassSale: 0,
        fertilizerLoss: 480,
        burntPenaltySaved: 255,
        freshSubsidy: 1020,
        note: 'พื้นที่ลาดชันรถตัดใหญ่เข้าไม่ได้ แนะนำเครื่องสางใบและคลุมดิน'
      }
    }
  },
  maize: {
    name: 'ข้าวโพดเลี้ยงสัตว์',
    residueKgPerRai: 995, // Source: กรมพัฒนาที่ดิน (LDD)
    byRegion: {
      central: {
        plowingCost: 500,      // Source: สศก. (OAE) & LDD (ไถดะ-ไถกลบ 400-600 บ./ไร่)
        biomassSale: 0,
        fertilizerLoss: 320,   // Source: คำนวณจาก NPK ตอซัง 995 กก./ไร่ (LDD)
        subsidyOrPenalty: 0,
        note: 'ไถกลบตอซังทิ้งไว้ 15 วันก่อนปลูกใหม่ (กรมพัฒนาที่ดิน)'
      },
      northeast: {
        plowingCost: 480,
        biomassSale: 0,
        fertilizerLoss: 320,
        subsidyOrPenalty: 0,
        note: 'ไถกลบตอซังช่วยเพิ่มอินทรียวัตถุในดินดอน'
      },
      north_flat: {
        plowingCost: 550,
        biomassSale: 0,
        fertilizerLoss: 350,
        subsidyOrPenalty: 0,
        note: 'พื้นที่ราบสามารถไถกลบหรือสับย่อยตอซังได้'
      },
      north_highland: {
        plowingCost: 0,        // Source: สวพส. (HRDI) — ลาดชัน >12% รถไถเข้าไม่ได้
        manualMulchCost: 400,  // แรงงานสับ/ล้มตอซังคลุมดิน
        biomassSale: 0,
        fertilizerLoss: 420,   // สูงกว่าที่ราบเนื่องจากเถ้าโพแทสเซียมถูกน้ำฝนชะล้าง
        subsidyOrPenalty: 0,
        note: 'ลาดชันเกิน 12% รถไถเข้าไม่ได้ แนะนำสับคลุมดินไม่ไถพรวน หรือเตาถ่าน Biochar'
      }
    }
  }
};

export const SMOKE_SETTINGS = {
  calmWindKmh: 5,            // Source: WMO light/variable wind threshold
  calmRadiusKm: 10,          // Local smoke-trap radius under calm conditions
  highRiskRadiusKm: 10,      // Near-field high-risk downwind zone
  maxRadiusKm: 25,           // Max reliable straight-line Gaussian plume distance
  coneHalfAngleSteadyDeg: 20,// Steady wind >= 12 km/h (Pasquill-Gifford)
  coneHalfAngleModDeg: 30,   // Moderate wind 5-11.9 km/h
  steadyWindKmh: 12,
  activePlumeMaxAgeHours: 6, // Active directional warning window
  historyMaxAgeHours: 12     // 6-12h shown as faded historical markers only
};
```