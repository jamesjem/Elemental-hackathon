# AI Coding Agent Master Specification: Rayong Rice Cost-Cut & Value-Add Web App

**Repository:** `jamesjem/Elemental-hackathon` (`fire-air/` directory)  
**Target Scope:** Strictly **Rice Farmers (ข้าวอย่างเดียว)** in **Rayong Province (จังหวัดระยอง)**  
**Architecture:** Zero-login, zero-backend, offline-first mobile web app (Vanilla HTML/CSS/ES Modules + Service Worker + `localStorage`), deployed to GitHub Pages.  
**Last Updated:** December 2026

---

## 1. Project Context & Field Interview Insight

* **Field Insight (Rayong Community Enterprise Interview):** Farmers are squeezed from both sides—production costs keep rising while raw paddy selling prices remain stagnant. Community enterprises are already processing rice to boost revenue, and urgently need tools to **cut production costs** and **monetize agricultural residue (rice straw)** through real local contacts.
* **The Rayong Paradox (Why This Matters):** Rayong has the highest Gross Provincial Product (GPP) per capita in Thailand (**956,135 THB/person/year**), driven by industry (**77.93%** of GPP), while agriculture accounts for only **2.68%** (**29,445 million THB**). Farmers face intense industrial labor wage competition and water allocation pressure (industry uses **179.92M m³** vs. agriculture's **57.65M m³**).  
  * *Source:* [สำนักงานเกษตรและสหกรณ์จังหวัดระยอง — ข้อมูลพื้นฐานด้านการเกษตรจังหวัดระยอง (ต.ค. 2569)](https://www.opsmoac.go.th/rayong-home)
* **Strategic Pivot (3-Day Hackathon Scope):**
  * **CUT:** All fire/smoke maps, wind dispersion cones, NASA FIRMS (`fetch_fires.py`), Open-Meteo API, OpenStreetMap tiles, `web/lib/pm25.js`, Python unit tests, and the 3-hour GitHub Actions cron job.
  * **BUILD:** A unified 3-tab mobile web app strictly for **Rayong Rice (14,669 rai)** that connects cost-cutting math $\rightarrow$ actionable rice/straw value-add playbooks $\rightarrow$ 1-tap calls to verified Rayong buyers, mushroom farms, and rice mills.

---

## 2. Rayong Rice & Agricultural Baseline Data (With Sources)

| Metric | Verified Value | Source |
|---|---|---|
| **Rayong Total Agricultural Area** | 1,221,271 rai (55.01% of 2,220,000 rai) | [สำนักงานเกษตรและสหกรณ์จังหวัดระยอง (ต.ค. 2569)](https://www.opsmoac.go.th/rayong-home) |
| **Rayong Rice Area (MVP Scope)** | **14,669 rai** (1.2% of agricultural land) | [สำนักงานเกษตรและสหกรณ์จังหวัดระยอง (ต.ค. 2569)](https://www.opsmoac.go.th/rayong-home) |
| **Estimated Rayong Rice Straw** | **~9,535 tons/year** (~146,000–176,000 bales/year) | Derived from 14,669 rai $\times$ 650 kg/rai ([กรมพัฒนาที่ดิน / LDD](https://www.ldd.go.th/)) |
| **Local Livestock Demand (Straw)** | **260 beef cattle farmers / 8,729 head** in Rayong | [สำนักงานเกษตรและสหกรณ์จังหวัดระยอง (ต.ค. 2569)](https://www.opsmoac.go.th/rayong-home) |
| **Dry Rice Straw Weight** | **650 kg/rai** (N 0.55%, P 0.09%, K 2.39%) | [กรมพัฒนาที่ดิน (Land Development Department — LDD)](https://www.ldd.go.th/) |
| **Stubble Plowing Cost (National/East)** | **240–480 THB/rai** (Default: **300 THB/rai**) | [กรมส่งเสริมการเกษตร (DOAE)](https://www.doae.go.th/) |
| **Straw Baling Cost** | **30–60 THB/bale** (Default: **40 THB/bale**, ~10–12 bales/rai) | [กรมส่งเสริมการเกษตร (DOAE)](https://www.doae.go.th/) & local contractor rates |
| **Fertilizer Loss When Burned** | **193 THB/rai** (DOAE minimum) to **300–350 THB/rai** (adjusted for current fertilizer prices) | [กรมส่งเสริมการเกษตร (DOAE)](https://www.doae.go.th/) & [กรมพัฒนาที่ดิน (LDD)](https://www.ldd.go.th/) |
| **Open-Burning Penalty (Subsidy Ban)** | **2-year disqualification** from all MOAC support programs if burning history is recorded | [กระทรวงเกษตรและสหกรณ์ (MOAC)](https://www.moac.go.th/) — ประกาศกระทรวงเกษตรฯ (ฉบับที่ 2) พ.ศ. 2568 |
| **Free Microbial Decomposer (พด.2 / พด.1)** | Free at **สถานีพัฒนาที่ดินจังหวัดระยอง** (038-636-364) | [กรมพัฒนาที่ดิน (LDD)](https://www.ldd.go.th/) |

---

## 3. Data Module Specification (`web/lib/config.js`)

Use the exact data structures below inside `web/lib/config.js`. All 8 contacts are strictly filtered to **ผู้พันค้าฟาง, ฟาร์มเห็ด, และโรงสีข้าวในจังหวัดระยอง**.

```javascript
export const RICE_DEFAULTS = {
  rai: 10,
  strawKgPerRai: 650,          // Source: กรมพัฒนาที่ดิน (LDD)
  balesPerRai: 12,             // Avg 10-12 bales/rai (range 8-15)
  plowingCostPerRai: 300,      // Source: กรมส่งเสริมการเกษตร (DOAE: 240-480 THB/rai)
  balingCostPerBale: 40,       // Range: 30-60 THB/bale
  transportCostPerTrip: 500,   // Flat trip cost (splittable with neighbors)
  strawSalePricePerBale: 60,   // User-editable; confirm latest price with ผู้พันค้าฟาง
  fertilizerLossPerRai: 300,   // Source: DOAE (193 THB min) / LDD NPK loss (~300-350 THB)
  subsidyRiskNote: 'เสี่ยงถูกตัดสิทธิ์โครงการช่วยเหลือจากกระทรวงเกษตรฯ 2 ปี หากมีประวัติการเผา (ประกาศ กษ. ฉบับที่ 2 พ.ศ. 2568)'
};

export const RAYONG_CONTACTS = [
  {
    id: 'straw-01',
    category: 'straw',
    categoryLabel: 'จุดค้าฟางข้าวอัดก้อน',
    name: 'ผู้พันค้าฟาง จ.ระยอง',
    district: 'อ.แกลง',
    address: '120/14 หมู่ 6 ต.ทุ่งควายกิน อ.แกลง จ.ระยอง',
    phone: '081-400-0499',
    hours: 'จ.–ส. 08:00–17:00 น., อา. 08:00–12:00 น.',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=ผู้พันค้าฟาง+จ.ระยอง+ต.ทุ่งควายกิน+อ.แกลง',
    note: 'ติดต่อสอบถามราคารับซื้อ-ขายฟางอัดก้อนและเงื่อนไขขนส่งโซน อ.แกลง'
  },
  {
    id: 'mushroom-01',
    category: 'mushroom',
    categoryLabel: 'ฟาร์มเห็ด',
    name: 'ระยองฟาร์มเห็ด จำหน่ายก้อนเห็ด เห็ดนางฟ้า เห็ดขอนดำ ขอนขาว',
    district: 'อ.เมืองระยอง',
    address: 'สามแยกบายพาส ต.เนินพระ อ.เมืองระยอง จ.ระยอง',
    phone: '095-196-3745',
    hours: 'ทุกวัน 08:00–18:00 น.',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=ระยองฟาร์มเห็ด+ต.เนินพระ+อ.เมืองระยอง',
    note: 'สอบถามการรับซื้อวัสดุเพาะเห็ด หรือซื้อก้อนเชื้อต่อยอดรายได้เสริม'
  },
  {
    id: 'mushroom-02',
    category: 'mushroom',
    categoryLabel: 'ฟาร์มเห็ด',
    name: 'ภัทรพลฟาร์มเห็ดจำหน่ายเห็ดและก้อนเชื้อเห็ด',
    district: 'อ.เมืองระยอง',
    address: 'ถนนวัดเขาไผ่หัวน้ำตก ต.สำนักกะบาก อ.เมืองระยอง จ.ระยอง',
    phone: '087-743-4140',
    hours: 'ทุกวัน 08:00–19:00 น.',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=ภัทรพลฟาร์มเห็ด+ต.สำนักกะบาก+อ.เมืองระยอง',
    note: 'สอบถามความต้องการวัสดุเพาะเห็ดและก้อนเชื้อเห็ดสำหรับกลุ่มเกษตรกร'
  },
  {
    id: 'mill-01',
    category: 'mill',
    categoryLabel: 'โรงสีข้าว',
    name: 'บริษัท ร่วมกำชัย จำกัด',
    district: 'อ.เมืองระยอง',
    address: 'ถนนบายพาส 36 ต.ทับมา อ.เมืองระยอง จ.ระยอง',
    phone: '038-023-620',
    hours: 'จ.–ส. 08:00–17:00 น.',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=บริษัท+ร่วมกำชัย+จำกัด+ต.ทับมา+อ.เมืองระยอง',
    note: 'สอบถามราคารับซื้อข้าวเปลือก ค่าบริการสีข้าว และเครือข่ายแกลบ'
  },
  {
    id: 'mill-02',
    category: 'mill',
    categoryLabel: 'โรงสีข้าว',
    name: 'โรงสีมิตรชาวนา',
    district: 'อ.เมืองระยอง',
    address: 'ต.น้ำคอก อ.เมืองระยอง จ.ระยอง',
    phone: '062-495-2561',
    hours: 'ทุกวัน 07:40–17:30 น.',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=โรงสีมิตรชาวนา+ต.น้ำคอก+อ.เมืองระยอง',
    note: 'ให้บริการสีข้าวสำหรับเกษตรกรโซน ต.น้ำคอก และ อ.เมืองระยอง'
  },
  {
    id: 'mill-03',
    category: 'mill',
    categoryLabel: 'โรงสีข้าว',
    name: 'โรงสีหนองคอกหมู',
    district: 'อ.บ้านค่าย',
    address: '132 ต.ตาขัน อ.บ้านค่าย จ.ระยอง',
    phone: '094-945-6415',
    hours: 'โทรสอบถามก่อนเข้าพื้นที่',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=โรงสีหนองคอกหมู+ต.ตาขัน+อ.บ้านค่าย+ระยอง',
    note: 'โรงสีพื้นที่ ต.ตาขัน อ.บ้านค่าย รองรับการสีข้าวเพื่อแปรรูป'
  },
  {
    id: 'mill-04',
    category: 'mill',
    categoryLabel: 'โรงสีข้าว',
    name: 'โรงสีข้าว แอ๊',
    district: 'อ.บ้านค่าย',
    address: 'ถนน รย.6031 ต.บ้านค่าย อ.บ้านค่าย จ.ระยอง',
    phone: '089-930-8623',
    hours: 'จ.–ส. 09:00–16:30 น.',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=โรงสีข้าว+แอ๊+อ.บ้านค่าย+ระยอง',
    note: 'โรงสีชุมชน อ.บ้านค่าย เหมาะเชื่อมโยงการสีข้าวบรรจุถุงแบรนด์ชุมชน'
  },
  {
    id: 'mill-05',
    category: 'mill',
    categoryLabel: 'โรงสีข้าว',
    name: 'โรงสีทรงไทย',
    district: 'อ.เมืองระยอง',
    address: '30 ถนนสุขุมวิท นครระยอง 45 ต.ท่าประดู่ อ.เมืองระยอง จ.ระยอง',
    phone: '038-610-123',
    hours: 'โทรสอบถามก่อนเข้าพื้นที่',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=โรงสีทรงไทย+ต.ท่าประดู่+อ.เมืองระยอง',
    note: 'โรงสีโซน ต.ท่าประดู่ อ.เมืองระยอง'
  }
];

export const PLAYBOOK = {
  riceProcessing: [
    {
      id: 'proc-pack',
      title: 'สีและบรรจุข้าวสารแบรนด์ชุมชน (ถุงสุญญากาศ)',
      input: 'ข้าวเปลือก (ขายสด ~10–12 บ./กก.)',
      output: 'ข้าวสารบรรจุถุง 1 กก. (ขายได้ ~35–55 บ./กก.)',
      benefit: 'เพิ่มมูลค่าปลายทาง 1.5–2 เท่าเมื่อเทียบกับขายข้าวเปลือกสด',
      steps: [
        'ลดความชื้นข้าวเปลือกให้ต่ำกว่า 14% เพื่อกันมอดและเชื้อรา',
        'สีข้าวผ่านโรงสีชุมชนในระยองและคัดสิ่งเจือปนก่อนบรรจุถุงสุญญากาศ',
        'ติดฉลากแหล่งที่มาชุมชนระยอง/ปลอดการเผา ขายตรงกลุ่มผู้บริโภคหรือออนไลน์'
      ],
      ctaTab: 'contacts',
      ctaFilter: 'mill'
    },
    {
      id: 'proc-germinated',
      title: 'แปรรูปข้าวกล้องงอก / ข้าวฮางงอก',
      input: 'ข้าวเปลือกคัดพันธุ์',
      output: 'ข้าวกล้องงอกพร้อมหุง (~60–90 บ./กก.)',
      benefit: 'เจาะตลาดรักสุขภาพ ราคาขายสูงกว่าข้าวสารทั่วไปเกือบ 2 เท่า',
      steps: [
        'แช่น้ำสะอาด 12–24 ชม. แล้วบ่มในผ้าชื้นจนเริ่มมีตุ่มงอกเล็กๆ',
        'นึ่งให้สุกและตากแดดหรืออบแห้งก่อนนำไปกะเทาะเปลือกที่โรงสี',
        'บรรจุถุงสุญญากาศขนาด 500 กรัม เพื่อหมุนเวียนยอดขายเร็วขึ้น'
      ],
      ctaTab: 'contacts',
      ctaFilter: 'mill'
    },
    {
      id: 'proc-broken',
      title: 'แปรรูปปลายข้าวเป็นขนมชุมชน / ข้าวแต๋น / แป้งข้าวเจ้า',
      input: 'ข้าวหักหรือปลายข้าวที่ราคาตก',
      output: 'ขนมแปรรูปหรือแป้งข้าวเจ้า',
      benefit: 'เปลี่ยนข้าวเกรดรองที่ขายได้ต่ำให้สร้างรายได้เพิ่ม 3–5 เท่า',
      steps: [
        'คัดปลายข้าวสะอาด นึ่งสุกแล้วขึ้นรูปตามสูตรวิสาหกิจชุมชน',
        'ตากหรืออบให้แห้งสนิทเพื่อยืดอายุการเก็บรักษา',
        'บรรจุห่อขนาดย่อมวางขายร้านของฝากหรือตลาดนัดในจังหวัดระยอง'
      ],
      ctaTab: 'contacts',
      ctaFilter: 'mill'
    }
  ],
  strawManagement: [
    {
      id: 'straw-bale',
      title: 'อัดฟางข้าวเป็นก้อนขายให้จุดรับซื้อจริงในระยอง',
      input: 'ฟางข้าวหลังเก็บเกี่ยว (~650 กก./ไร่ หรือ 10–12 ก้อน/ไร่)',
      output: 'ฟางอัดก้อนส่งจุดรับซื้อ/ฟาร์มโคเนื้อในระยอง',
      benefit: 'เปลี่ยนขยะในนาเป็นเงินสดทันทีโดยไม่ต้องเผา',
      steps: [
        'ตากฟางในแปลงแดดจัด 2–3 วันให้แห้งสนิทเพื่อไม่ให้โดนกดราคา',
        'ชวนแปลงข้างเคียงรวมพื้นที่ให้ครบ 20–30 ไร่แล้วเรียกรถอัดฟางรอบเดียว',
        'โทรนัดจุดค้าฟางในหน้า "เครือข่าย" (เช่น ผู้พันค้าฟาง อ.แกลง) เพื่อส่งมอบ'
      ],
      ctaTab: 'contacts',
      ctaFilter: 'straw'
    },
    {
      id: 'straw-pd2',
      title: 'ไถกลบตอซังร่วมกับน้ำหมักสารเร่งซุปเปอร์ พด.2',
      input: 'ตอซังข้าว + สารเร่ง พด.2 (ขอรับฟรีที่สถานีพัฒนาที่ดิน จ.ระยอง โทร 038-636-364)',
      output: 'ปุ๋ยอินทรีย์ธรรมชาติคืนสู่หน้าดิน',
      benefit: 'ประหยัดค่าปุ๋ยเคมีรอบปลูกถัดไป ~193–350 บ./ไร่',
      steps: [
        'หมักสารเร่งซุปเปอร์ พด.2 (1 ซองขยายได้ 50 ลิตร) แล้วเจือจางฉีดพ่นตอซัง',
        'ไถกลบตอซังลงดินขณะดินมีความชื้นพอเหมาะ',
        'ทิ้งไว้ให้ย่อยสลายอย่างน้อย 15 วันก่อนเตรียมดินปลูกข้าวรอบใหม่'
      ],
      ctaTab: 'calculator'
    },
    {
      id: 'straw-mushroom',
      title: 'ทำปุ๋ยหมัก พด.1 หรือเพาะเห็ดฟางจากฟางข้าว',
      input: 'ฟางข้าวส่วนที่เหลือในแปลงเล็ก',
      output: 'ปุ๋ยหมักลดต้นทุน หรือเห็ดฟางขายสร้างรายได้เสริม',
      benefit: 'เหมาะกับแปลงเล็กที่รถอัดฟางเข้าไม่ถึง และได้ผลตอบแทนไวใน 14 วัน',
      steps: [
        'รวบรวมฟางแห้งมากองในพื้นที่ร่มใกล้บ้านหรือขอบแปลง',
        'ใช้สารเร่ง พด.1 (1 ซองต่อฟาง 1 ตัน) หรือซื้อก้อนเชื้อ/สอบถามฟาร์มเห็ดในระยอง',
        'เก็บเกี่ยวผลผลิตเสริมหรือนำปุ๋ยหมักกลับไปลดต้นทุนปุ๋ยเคมีในรอบหน้า'
      ],
      ctaTab: 'contacts',
      ctaFilter: 'mushroom'
    }
  ]
};
```

---

## 4. Technical & UX Implementation Instructions for AI Agent

### 4.1 Files to Remove & Workflow Cleanup
1. **Delete:** `fire-air/fetch_fires.py`, `fire-air/web/lib/pm25.js`, all Python test files, and any Open-Meteo / NASA FIRMS / OpenStreetMap map rendering code.
2. **Update `.github/workflows/fire-air.yml`:** Remove the 3-hour cron schedule and Python steps. Keep only `npm test` and GitHub Pages deployment of `fire-air/web` on push to `main`.

### 4.2 3-Tab Mobile-First UI (Outdoor Ergonomics)
* **Accessibility:** High contrast (WCAG AAA $\ge 7:1$), body font $\ge 18\text{px}$ (`Noto Sans Thai` / `Sarabun`), touch targets $\ge 56\text{px}$, bottom navigation bar for thumb reach, `tabular-nums` for Baht figures.
* **Tab 1: คำนวณ (Cost-Cut & Straw-to-Cash Calculator)**
  * Inputs: Number of rai (`+/-` buttons + numeric input, default `10`) + expandable `"ปรับตัวเลขตามพื้นที่จริง"` drawer for all fields in `RICE_DEFAULTS` (auto-saved to `localStorage`).
  * Pure calculation module (`web/lib/calculator.js`):
    * **Burn Option:** Shows hidden fertilizer loss (`rai * fertilizerLossPerRai`) + MOAC 2-year subsidy ban warning.
    * **Bale & Sell Option:** `gross = rai * balesPerRai * strawSalePricePerBale`; `cost = (rai * balesPerRai * balingCostPerBale) + transportCostPerTrip`; `net = gross - cost`. If `net <= 0`, automatically display a suggestion to pool transport with neighbors.
    * **Plow + พด.2 Option:** Shows plowing cost (`rai * plowingCostPerRai`) vs. fertilizer savings next season (`rai * fertilizerLossPerRai`).
  * Include CTA buttons on result cards jumping directly to Tab 2 (`contacts`) or Tab 3 (`playbook`).
* **Tab 2: เครือข่ายระยอง (Verified Contacts & Neighbor Pooling)**
  * Filter pills: `ทั้งหมด`, `ค้าฟางข้าว`, `ฟาร์มเห็ด`, `โรงสีข้าว`.
  * Render `RAYONG_CONTACTS` cards with district badge, address, hours, note, 1-tap Call button (`tel:`), and Google Maps button (`mapUrl`).
  * **Neighbor Pooling Helper (`ชวนเพื่อนบ้านหารค่ารถ`):** Button that generates a pre-filled Thai message using the user's `rai` from Tab 1, with 1-tap **Copy** and **Share to LINE** (`https://line.me/R/msg/text/?...`).
* **Tab 3: สูตรเพิ่มรายได้ (Actionable Playbook)**
  * Filter pills: `แปรรูปข้าวเพิ่มราคา` and `จัดการฟางลดต้นทุน`.
  * Render `PLAYBOOK` cards showing `วัตถุดิบ -> ผลลัพธ์ -> ประโยชน์ -> 3 ขั้นตอนสั้นๆ` + CTA button jumping to the relevant tab/filter.

### 4.3 Offline-First & Testing Requirements
* Keep the Service Worker and `web/precache.json` strictly in sync with every file in `fire-air/web/`.
* Write zero-dependency Node tests (`npm test` using `node --test`) verifying:
  1. `calculator.js` math (including `0` rai, negative net straw profit, and custom overrides).
  2. Data integrity of `RAYONG_CONTACTS` (valid phone format, required fields) and `PLAYBOOK`.
  3. Every file in `fire-air/web/` is listed in `web/precache.json`.
* Update the repository root `README.md` with the Rayong pitch, community enterprise interview insight, 3-tab feature overview, and live GitHub Pages URL (`https://jamesjem.github.io/Elemental-hackathon/`).

---

## 5. Complete Source Links Directory

1. **Rayong Provincial Agricultural & Economic Statistics (Oct 2026):** [สำนักงานเกษตรและสหกรณ์จังหวัดระยอง (MOAC Rayong)](https://www.opsmoac.go.th/rayong-home)
2. **Rice Straw Dry Weight (650 kg/rai), NPK Composition & Super พด.1 / พด.2 Manuals:** [กรมพัฒนาที่ดิน (Land Development Department — LDD)](https://www.ldd.go.th/)
3. **Plowing Cost Benchmarks (240–480 THB/rai) & Conservative Fertilizer Loss (193 THB/rai):** [กรมส่งเสริมการเกษตร (Department of Agricultural Extension — DOAE)](https://www.doae.go.th/)
4. **2-Year Subsidy Disqualification for Open Burning (MOAC Announcement No. 2 B.E. 2568):** [กระทรวงเกษตรและสหกรณ์ (MOAC)](https://www.moac.go.th/)
5. **Verified Rayong Contact Locations (Google Maps):**
   * [ผู้พันค้าฟาง จ.ระยอง](https://www.google.com/maps/search/?api=1&query=ผู้พันค้าฟาง+จ.ระยอง+ต.ทุ่งควายกิน+อ.แกลง)
   * [ระยองฟาร์มเห็ด](https://www.google.com/maps/search/?api=1&query=ระยองฟาร์มเห็ด+ต.เนินพระ+อ.เมืองระยอง)
   * [ภัทรพลฟาร์มเห็ด](https://www.google.com/maps/search/?api=1&query=ภัทรพลฟาร์มเห็ด+ต.สำนักกะบาก+อ.เมืองระยอง)
   * [บริษัท ร่วมกำชัย จำกัด](https://www.google.com/maps/search/?api=1&query=บริษัท+ร่วมกำชัย+จำกัด+ต.ทับมา+อ.เมืองระยอง)
   * [โรงสีมิตรชาวนา](https://www.google.com/maps/search/?api=1&query=โรงสีมิตรชาวนา+ต.น้ำคอก+อ.เมืองระยอง)
   * [โรงสีหนองคอกหมู](https://www.google.com/maps/search/?api=1&query=โรงสีหนองคอกหมู+ต.ตาขัน+อ.บ้านค่าย+ระยอง)
   * [โรงสีข้าว แอ๊](https://www.google.com/maps/search/?api=1&query=โรงสีข้าว+แอ๊+อ.บ้านค่าย+ระยอง)
   * [โรงสีทรงไทย](https://www.google.com/maps/search/?api=1&query=โรงสีทรงไทย+ต.ท่าประดู่+อ.เมืองระยอง)