# Master Blueprint & Technical Specification: Zero-Burn Agricultural Platform & Carbon-Subsidized Tractor Network (dMRV)

**Target Audience:** AI Coding Agent (Claude Opus 5.5) / Product & Engineering Teams
**Jurisdiction & Legal Baseline:** Thailand (Updated December 2026)
**Methodology Target:** TGO Premium T-VER `T-VER-P-METH-13-08` (*Good Rice Cultivation Practices*)

---

## 1. Executive Summary & Empirical Problem Statement

Agricultural open burning is the largest preventable driver of seasonal PM2.5, soil degradation, and climate-forcing emissions in Thailand. Empirical studies from **GISTDA**, **TDRI (2025)**, **PIER (2026)**, and **Rocket Media Lab** prove that open burning is **not** an awareness failure—it is a rational economic response to tight turnaround windows, labor shortages, missing post-harvest logistics, and fragmented state support.

### 1.1 Key Verified Statistics (Thailand, 2024–2026)
* **Burned Area Footprint (GISTDA, Jan 1–31, 2026):** **2.26 million rai** burned nationwide in a single month; **1.43 million rai** direct agricultural land + **421,000 rai** S.P.K. land = **1.85 million rai (81.8% of total burned area)**.
* **Chronic Burn Scars (TDRI):** **9.7 million rai** of repeatedly burned areas across forests, paddy fields, maize, and upland crops.
* **Annual Biomass Volume:** **~43 million tons/year** of agricultural residue nationwide, including **16.9 million tons/year** of rice straw/stubble (~650 kg/rai).
* **Crop-Specific Burning Rates:**
  * **Rice:** **44.1%** overall (**57%** in off-season dry rice / นาปรัง due to tight double-cropping turnaround vs. **29%** in wet-season rice / นาปี).
  * **Sugarcane:** High pre-harvest burning for manual cutting + ~**30%** post-harvest trash burning due to haulage costs.
  * **Maize / Upland Crops:** Concentrated in steep slopes of 17 northern provinces where heavy machinery cannot enter.
* **Health & Macroeconomic Toll:** **38 million** Thais exposed to hazardous PM2.5 (**15 million** vulnerable); **9.4+ million** pollution-linked patient visits; macroeconomic cost estimated at **3.89% of GDP/year** (~3,200–6,000M THB/month in Greater Bangkok alone).
* **Agronomic Soil Loss:** Burning 1 ton of stubble emits **2–14 kg PM** and volatilizes vital nutrients (paddy straw holds ~39 kg/ha N, 6 kg/ha P, 11 kg/ha S, 140 kg/ha K), destroying topsoil microbiome and forcing higher chemical fertilizer spend.
* **Behavioral Reality (TDRI & KKU/MOAC Surveys):** **87%** of farmers know burning harms soil/ecosystems; **92.8%** are willing to switch with viable support; **74.2%** cite affordable machinery rental as the primary enabler.
* **State Support Failures (6 Structural Gaps):**
  1. Delayed, uncertain subsidies (e.g., 120 THB/ton green-cane subsidy split/delayed across years).
  2. Machinery loans favor large farms/mills; small plots (3–5 rai) are rejected by contractors.
  3. Land-title/registration barriers exclude S.P.K., verbal-lease tenants, and upland farmers.
  4. Punitive-first enforcement (MOAC 2-year subsidy ban) outpaces practical alternatives.
  5. Siloed ministries and one-off training workshops without post-training logistics.
  6. Missing local Biomass Hubs and high transport costs.

---

## 2. International Benchmarks & Existing Thai Ecosystem Gaps

### 2.1 Global Lessons Learned
* **India (Punjab/Haryana):** *Happy Seeder / Super Seeder* + **Custom Hiring Centres (CHCs)** with 50% individual / 80% cooperative subsidies. *Lesson:* Machinery pooling & community rental hubs are the best fit for Thai smallholders.
* **Brazil (São Paulo):** *Agro-Environmental Protocol* phased out sugarcane burning by slope gradient (faster on flat land, slower on slopes >12%). *Lesson:* Terrain-tiered rules beat blanket bans.
* **Vietnam (Mekong Delta):** *1-Million-Hectare Low-Emission Rice Program* links straw baling, mushroom/compost value chains, and **carbon finance**. *Lesson:* Value stacking makes zero-burn profitable.
* **China:** *5-Way Straw Utilization* + state-funded Biomass Hubs achieved >85% utilization.
* **EU (CAP GAEC 3):** Conditionality works because direct payments are predictable and exceed compliance costs.
* **Indonesia (Peatlands):** Strict criminalization without viable smallholder alternatives triggered severe livelihood distress and resistance.

### 2.2 Existing Thai Apps & Market White Space
* **Regulatory / Surveillance Only:** *Burn Check* (GISTDA), *FireD* (CMU), *OCSB–Thaicom AI Burn Tracking*, *Farmbook* (DOAE, relaunched Nov 2026 with ThaiD + zero-burn alerts), *Dragonfly/Faipa* (GISTDA).
* **Closed Corporate Walled Gardens:** *One Agri* (Mitr Phol — contracted cane only), *For Farm* (CP Group — contracted maize only), *SCG + Siam Kubota Sena Pilot* (local radius only).
* **Machinery Marketplaces:** *Agri Service Provider* (DOAE static directory), *KUBOTA Care/KIS* (machine owners only), *KasetThai* (launched Nov 2026 — on-demand tractor booking, no carbon credit / dMRV integration).
* **Our White Space:** An open, multi-crop platform for **unaffiliated smallholders** combining **Demand-Pooled Machinery + Pre-financed Carbon E-Vouchers + VVB-Ready dMRV**.

---

## 3. Opportunity Solution Tree (OST) & Top 5 Riskiest Assumptions

### 3.1 Desired Outcome (Root)
> Reduce open agricultural burning in target subdistricts by **$\ge 80\%$ within 2 crop cycles**, while increasing net farmer income by **150–300 THB/rai/year** and passing **VVB verification (`T-VER-P-METH-13-08`)**.

### 3.2 Branches (Opportunities $\rightarrow$ Solutions $\rightarrow$ Assumption Tests)
1. **Opp 1: High Upfront Cost & Liquidity Trap**
   * *Sub-Opp 1A:* Farmers must pay cash for plowing today, while carbon/state payouts take 12+ months $\rightarrow$ **Sol:** Split-Payout E-Voucher (125 THB/rai pre-financed discount + 150–175 THB/rai post-VVB bonus) $\rightarrow$ **Test:** Survey willingness to pay 125 THB/rai Co-pay with 50 Mega Farm members.
   * *Sub-Opp 1B:* Small plots (3–5 rai) rejected by contractors $\rightarrow$ **Sol:** Demand Pooling (3–5 km radius, $\pm 5$ days, 30–50 rai unlocks 15–20% discount) $\rightarrow$ **Test:** Concierge LINE Group pooling in 1 village to hit 30 rai in 5 days.
   * *Sub-Opp 1C:* Farmers cannot see net financial benefit vs. burning $\rightarrow$ **Sol:** 5-Track Multi-Crop Decision Router + Immediate Cash vs. True Burn Loss calculator $\rightarrow$ **Test:** Usability & persuasion test with 30 farmers.
2. **Opp 2: High VVB Costs & Technical Non-Compliance**
   * *Sub-Opp 2A:* Plowing wet straw spikes $CH_4$; missed AWD cycles invalidate credits $\rightarrow$ **Sol:** LINE 4-Por reminders + automated $\ge 15$-day dry gap validator $\rightarrow$ **Test:** Measure % of pilot plots completing dry gap & PVC photos ($\ge 85\%$).
   * *Sub-Opp 2B:* Traditional VVB audits cost 200k–500k THB and paper logs are easily faked $\rightarrow$ **Sol:** 9-Table PostGIS dMRV + 6-Layer Offline Camera + Sentinel-1/2 cross-check + **VVB Save Plus** $\rightarrow$ **Test:** Mock Audit with VVB to confirm 3-day turnaround.
3. **Opp 3: Digital Friction & Land Tenure Exclusion**
   * *Sub-Opp 3A:* Elderly farmers avoid app downloads, lack field signal, struggle with e-signing $\rightarrow$ **Sol:** LINE LIFF + Offline Sync Queue + Local Coordinator Proxy Onboarding + ThaiD Sec. 26 $\rightarrow$ **Test:** Measure onboarding + PVC photo completion within 2 minutes ($\ge 75\%$).
   * *Sub-Opp 3B:* Rainfed, S.P.K., and verbal-lease farmers fail T-VER land rules $\rightarrow$ **Sol:** Dual-Track Inclusion (1-page ThaiD landowner consent link OR route to Track 2 Biomass Sale) $\rightarrow$ **Test:** Send consent links to 20 landlords; measure approval rate.
4. **Opp 4: Low Trust Between Farmers, Contractors & Aggregator**
   * *Sub-Opp 4A:* Fear of contractor no-show, incomplete plowing, or bund damage $\rightarrow$ **Sol:** PromptPay Escrow (24h hold) + GPS Swath $\ge 85\%$ + ETDA Sec. 25 dispute resolution $\rightarrow$ **Test:** Track dispute rate ($< 5\%$) and 48h resolution SLA.
   * *Sub-Opp 4B:* Fear of unfair penalty from neighbor fire spillover $\rightarrow$ **Sol:** 72h appeal channel + Sentinel-2/VIIRS burn trajectory check + 15–20% Buffer Pool $\rightarrow$ **Test:** Backtest spillover detection on historical THEOS-2/Sentinel-2 burn scars.

### 3.3 Top 5 Riskiest Assumptions to Validate First
1. **Willingness to Co-pay:** Will farmers pay 125 THB/rai upfront via PromptPay QR for a 125 THB/rai voucher?
2. **Pooling Liquidity:** Can neighboring plots with harvest dates within $\pm 5$ days consistently aggregate to $\ge 30$ rai?
3. **Contractor Adoption:** Do guaranteed 300–500 rai seed jobs + 24h PromptPay payouts motivate drivers to run Background GPS and submit fuel/photo logs?
4. **AWD Compliance:** What % of farmers who receive the plowing voucher continue submitting PVC water-level photos through harvest?
5. **Premium T-VER Off-take:** Will corporate buyers pre-purchase rice credits at **$\ge 450$ THB/t$CO_2e$** for a 3,000-rai portfolio?

---

## 4. Legal & Regulatory Architecture (Thailand, Dec 2026)

1. **Open-Burning Penalty Laws (6 Overlapping Acts):**
   * *Public Health Act B.E. 2535 (Sec. 25, 26, 28, 74):* Smoke nuisance $\rightarrow$ up to 3 months prison / 25,000 THB fine.
   * *Criminal Code (Sec. 220):* Fire endangering life/property $\rightarrow$ up to 7 years prison / 140,000 THB fine.
   * *Disaster Prevention & Mitigation Act B.E. 2550:* Violating provincial burn ban $\rightarrow$ up to 1 month / 5,000 THB.
   * *Forest Act B.E. 2484 & National Reserved Forest Act B.E. 2507:* Spillover into forest reserve $\rightarrow$ 1–10 yrs / 20k–200k THB (>25 rai: 4–20 yrs / 200k–2M THB).
   * *MOAC Announcement (No. 2) B.E. 2568:* Burning during Feb 1–Mar 31, 2026 triggers a **2-year ban from all MOAC agricultural subsidies** (Apr 1, 2026 – Mar 31, 2028).
2. **Clean Air Management Act (Passed Parliament Nov 30, 2026):** Enshrines right to clean air, **Polluter Pays Principle** (including agricultural & transboundary haze), and establishes the **Clean Air Fund** (eligible funding source for zero-burn agricultural infrastructure & provincial Clean Air Committees).
3. **Climate Change Bill (Pending 2026):** Introduces TH ETS, Carbon Tax, and Climate Fund—structural tailwind for domestic carbon credit demand and pricing.
4. **Carbon Credit Ownership & Tax Law:**
   * **T-VER / Premium T-VER:** 7-year crediting period; requires land-use rights proof + Sustainable Development & Safeguards monitoring for Premium T-VER.
   * **Royal Decree No. 760:** **3-year Corporate Income Tax (CIT) exemption** on net profit from T-VER carbon credit sales (registered Mar 20, 2023 – Dec 31, 2027). *Mandatory condition:* Separate carbon credit accounting ledger from platform/tractor fee revenues.
   * **VAT 7%:** Revenue Department classifies carbon credits as *intangible goods* (Sec. 77/1(9)). VAT-registered sellers **must charge 7% VAT** (always quote buyers *Excl. VAT*); **no Withholding Tax (WHT)** applies.
5. **Digital Platform & Data Laws (Embedded in System Spec):**
   * **PDPA (B.E. 2562):** GPS coordinates, Farmbook ID, bank accounts, and photos are personal data. Require granular consent separating VVB/TGO, contractors, and mills; encrypt `pid` with AES-256-GCM + salted hash.
   * **Electronic Transactions Act (Section 26):** Carbon rights transfer consent must achieve *Reliable Electronic Signature* status by combining **ThaiD OIDC (IAL 2.3 / AAL 2)** + **PAdES-LTV PKI Digital Signature** + **RFC 3161 e-Timestamping (TSA)**.
   * **ETDA Digital Platform Services Royal Decree (B.E. 2565, Section 25):** Mandatory ETDA notification; platform MUST provide (a) complaint channel, (b) user assistance/dispute mechanism, and (c) explicit compensation/remedy terms in ToS.

---

## 5. Multi-Crop Decision Router & Financial Architecture

### 5.1 5-Track Decision Matrix
| Track | Routing Conditions | Recommended Action | Revenue / Savings |
|---|---|---|---|
| **Track 1: Carbon + AWD** | Rice + Irrigated (water-controlled) + Valid title (non-forest) | Dry stubble plowing ($\ge 15$-day dry gap) + AWD + Pooled Tractor | Pre-financed E-Voucher + Carbon Bonus + 5–20% N-fertilizer savings |
| **Track 2: Biomass Sale** | Rice (Rainfed OR S.P.K./Verbal Lease) + Buyer $\le 25$ km | Pooled straw baling & haulage to feed/mushroom/power plant | Net cash from straw sales after pooled baler/transport |
| **Track 3: In-situ Plowing** | Rice (Rainfed) + Buyer $> 25$ km | Stubble plowing + LDD microbial decomposer (PD.2) at early rain | 20–30% fertilizer savings + retain 2-year MOAC subsidies |
| **Track 4: Green Cane** | Sugarcane + Slope $\le 12\%$ | Pooled small cane harvester / leaf baling (moisture $< 25\%$) | Green-cane subsidy + biomass sale + avoid burnt-cane deductions |
| **Track 5: Upland Biochar** | Maize / Cane + Slope $> 12\%$ (no heavy machinery) | No-Till mulching OR mobile pyrolysis **Biochar** | Soil fertility gain + biochar sales / future biochar credits |

### 5.2 True Cost Comparison Formulas
Display **two separate layers** transparently (never mix risk estimates into today's cash):
1. **Immediate Cash Flow (THB/rai):**
   $$\text{Net Cash} = \text{Revenue}_{\text{sale/voucher}} - (\text{Cost}_{\text{machinery\_pooled}} + \text{Cost}_{\text{transport}})$$
2. **True Burn Loss (THB/rai):**
   $$\text{True Burn Loss} = C_{\text{nutrient\_loss}} + C_{\text{subsidy\_risk}} + C_{\text{penalty\_risk}}$$
   * $C_{\text{nutrient\_loss}}$: Replacement fertilizer value of volatilized N/K/S (~350–450 THB/rai rice; ~400–550 THB/rai cane).
   * $C_{\text{subsidy\_risk}}$: 2-year MOAC subsidy ban risk (~1,000–2,000 THB/rai over 2 years, displayed as risk badge).
   * $C_{\text{penalty\_risk}}$: Mill burnt-cane deduction / Public Health Act fine risk.

### 5.3 Break-Even Economics (VVB Save Plus vs. Standard)
* **VVB Save Plus (TGO Nov 2026):** Cuts VVB auditor fee from ~20,000 THB/day (5 days) to **10,000 THB/day (3 days)**.
* **Amortized Fixed Cost (7-yr crediting):** Drops from **227,943 THB/yr** (standard) to **99,371 THB/yr (~100k THB/yr)** with VVB Save Plus + dMRV (**56.4% reduction**). Year-1 Cash Fixed Cost = **211,400 THB**. Variable field cost $v = \text{20 THB/rai/yr}$.
* **Break-Even Formula:**
  $$N = \frac{F}{(e \times P) - v - R_{\text{farmer}}}$$
  *(where $e = 1.0\text{ t}CO_2e\text{/rai/yr}$ for 2-crop irrigated rice, $P = 450\text{ THB/t}$ Premium T-VER)*:
  * **Pure Break-Even ($R_{\text{farmer}} = 0$):** **233 rai** (at 450 THB/t) / **435 rai** (at 250 THB/t).
  * **Viable Farmer Payout ($R_{\text{farmer}} = 300\text{ THB/rai/yr}$ + 50 THB/rai platform margin):** **1,250 rai** amortized (2,643 rai Year-1 cash).
  * **Economic Sweet Spot:** **$\ge 3,000$ rai** (total cost drops to **~53 THB/rai/yr**, leaving ~397 THB/rai/yr net at 450 THB/t).

### 5.4 Split-Payout, Escrow & Default Protection
* **Working Capital Bridge:** Corporate Forward Off-take (40–50% deposit at 10–15% discount) + Clean Air Fund / BAAC Green Credit + Farmer Co-pay.
* **2-Tranche Payout (Irrigated Rice, Pooled Plowing = 250 THB/rai):**
  * *Tranche 1 (Plowing Day):* Farmer pays **125 THB/rai Co-pay** into Escrow + applies **125 THB/rai E-Voucher**. Contractor receives **250 THB/rai cash** via PromptPay within 24h of GPS verification.
  * *Tranche 2 (Post-VVB, Month 12–15):* Compliant farmers receive **150–175 THB/rai cash bonus** (Total farmer value: **275–300 THB/rai**).
* **Default & Clawback (No Litigation):**
  1. **15–20% Buffer Pool** absorbs crop failure, weather, or non-compliance.
  2. **No-Payout on Non-Compliance:** Non-compliant farmers forfeit Tranche 2 bonus.
  3. **Trust Tiers:** Normal (gets upfront voucher) $\rightarrow$ Watchlist (must pay 100% upfront next season, reimbursed post-VVB) $\rightarrow$ Suspended (intentional burn: 2-cycle voucher ban).

---

## 6. Demand Pooling, Dynamic Pricing & ETDA Section 25 Dispute Rules

* **Clustering Rules:** Spatial radius **$\le 3\text{–}5$ km** (same canal/road corridor); harvest/work window **$\pm 5$ days**.
* **Volume Discounts:** $< 30$ rai = Base Rate (300 THB/rai); **30–49 rai (Silver Pool)** = **-15%** (~255 THB/rai); **$\ge 50$ rai (Gold Pool)** = **-20%** (~240 THB/rai) + free mobilization.
* **Pool Timeout Fallback (T-3 days):** If $< 30$ rai, prompt farmer to (1) wait +3 days or (2) book solo at base rate (E-Voucher still valid).
* **Dynamic Pricing:** $\text{Price/rai} = (\text{Base Rate} \times (1 - \text{Pool Discount})) + \text{Condition Surcharge}$ (Dense stubble +30–50; Mud/waterlogged +50–80; Narrow/slope $>8\%$ +50–100 THB/rai, backed by pre-job photo).
* **ETDA Section 25 Remedies:**
  * **24h Escrow Hold:** Auto-releases to contractor if farmer confirms or after 24h with valid GPS ($\ge 85\%$ overlap).
  * **Contractor No-Show ($> 4$ hrs):** Auto-cancel + SOS dispatch within 15 km + **30 THB/rai** apology voucher + contractor strike (3 strikes = 30-day Pool ban).
  * **Quality Dispute (within 24h):** Freezes Escrow (`DISPUTE_FROZEN`); Local Coordinator resolves within **48h** using GPS overlap ($< 85\%$ triggers pro-rata refund or rework).

---

## 7. UX/UI Direction & Design Tokens (3 User Groups + Outdoor Ergonomics)

### 7.1 User Group Channels
1. **Farmer (`LINE LIFF + Next.js PWA + IndexedDB`):** Zero-install friction; LINE OA push alerts for Pool progress & AWD schedule; ThaiD onboarding; Proxy Onboarding mode for elderly farmers via Local Coordinator.
2. **Contractor (`Flutter Native + SQLite + Background Geolocation`):** Mandatory native OS access for 4–6h locked-screen Background GPS tracking and OS-level anti-mock location checks.
3. **Aggregator & VVB (`Next.js Desktop Web + MapLibre GL JS`):** GIS portfolio monitoring, Anomaly Queue, ETDA dispute resolution, and **1-Click VVB Export** (Read-Only VVB role).

### 7.2 Outdoor Ergonomics & Design Tokens (JSON)
```json
{
  "accessibility": {
    "contrastTarget": "WCAG_AAA_7_TO_1",
    "minTouchTargetDp": 56,
    "minFontSizePx": 16,
    "heroNumberPx": "28-36",
    "numericStyle": "tabular-nums",
    "offlineStatusBanner": "always_visible"
  },
  "colors": {
    "primary": "#1B5E20",
    "accent": "#D97706",
    "profitText": "#15803D",
    "profitBg": "#DCFCE7",
    "riskText": "#B91C1C",
    "riskBg": "#FEE2E2",
    "poolText": "#92400E",
    "poolBg": "#FEF3C7",
    "surfacePage": "#F8FAF9",
    "surfaceCard": "#FFFFFF",
    "textPrimary": "#111827"
  },
  "typography": {
    "fontFamily": "'Noto Sans Thai', 'Sarabun', sans-serif"
  }
}
```
* **No Dead-End Negative Profit:** If `Net Cash <= 0`, elevate **Neighbor Pooling** or **Soil Incorporation** card automatically.
* **Plain Thai Voice:** Use `ฟางข้าว / ใบอ้อย` (never `ชีวมวล`), `เงินเหลือเข้ากระเป๋าจริง` (never `มูลค่าสุทธิทางเศรษฐศาสตร์`).

---

## 8. Anti-Fraud, Edge Cases & Technical Security Flows

### 8.1 6-Layer Offline Camera Anti-Spoofing
1. **Hardware Camera Lock & 2-Shot Continuity:** Disable gallery picker; AWD PVC photos require 2 shots within 15s (wide + close-up) with Gyroscope 3D movement check.
2. **OS Integrity & Anti-Mock:** Play Integrity / App Attest + `Location.isMock()` + Raw GNSS satellite check (reject accuracy $> 20$ m).
3. **Monotonic Boot Clock Anchor:** Prevent offline clock tampering via $T_{\text{trusted\_capture}} = T_{\text{server\_anchor}} + (\text{Uptime}_{\text{now}} - \text{Uptime}_{\text{anchor}})$ using `SystemClock.elapsedRealtime()` / `mach_continuous_time()`. Flag `clock_continuity_broken` if rebooted offline.
4. **On-Device Cryptographic Seal:** Compute `SHA-256(raw_image_bytes)` + metadata and sign via Hardware Keystore / Secure Enclave (**ECDSA P-256**) before saving to local queue. Store Raw + Watermarked copy.
5. **Server Forensic & Replay Defense:** Verify ECDSA signature, check Perceptual Hash (`pHash`/`dHash`) against replay attacks, verify PostGIS `ST_DWithin` ($\le 15$ m buffer).
6. **Satellite Arbiter:** Cross-check with **Sentinel-1 SAR** (water/AWD) and **Sentinel-2** (burn scar / BSI plowing index).

### 8.2 Edge Case Protocols
* **Neighbor Fire Spillover:** Sentinel-2/VIIRS trajectory check + **72h appeal** with bund photo & village head/SAO letter $\rightarrow$ exclude burned rai from current credits (covered by Buffer Pool), **no Trust Tier or voucher penalty**.
* **Tractor Collusion:** Require GPS swath $\ge 85\%$ coverage at **3–7 km/h** + Sentinel-2 BSI soil-exposure check + 5–10% random field audits.
* **Dual-Track Land Tenure:** Valid title/S.P.K. 4-01 (non-forest) $\rightarrow$ Track 1; Verbal lease $\rightarrow$ 1-page ThaiD landlord consent link (if declined, route to Track 2 Biomass Sale); Forest overlap $\rightarrow$ GIS masked out of T-VER, allowed Track 5 Biochar/No-Till.

### 8.3 ThaiD Section 26 Signing API Flow
1. `POST /api/v1/consents/draft` $\rightarrow$ Generate PDF/A-3 consent + `doc_sha256` (10-min TTL).
2. `GET imauth.bora.dopa.go.th/.../auth` $\rightarrow$ OIDC + PKCE binding `state`/`nonce` to `doc_sha256`.
3. Farmer approves in ThaiD app (IAL 2.3 / AAL 2).
4. `POST /api/v1/auth/thaid/callback` $\rightarrow$ Exchange token, verify JWT against DOPA JWKS, encrypt `pid`.
5. `POST /api/v1/consents/{id}/sign` $\rightarrow$ Embed ThaiD assertion $\rightarrow$ **PAdES-LTV PKI sign (HSM/CA)** $\rightarrow$ **RFC 3161 TSA e-Timestamp**.
6. Archive in **S3 Object Lock (WORM Compliance Mode)** for 7+ years.

### 8.4 PromptPay Escrow API Flow & Double-Entry Ledger
*Note: PromptPay has no native Auth-Hold or Void. Implement Inbound Dynamic QR + BOT-licensed PSP Escrow Account + Outbound Payout API.*
1. `POST /api/v1/escrow/orders` $\rightarrow$ Issue Dynamic Thai QR (EMVCo, 15–30 min expiry, unique `payment_ref`) $\rightarrow$ `AWAITING_COPAY`.
2. `POST /webhooks/payment/promptpay` $\rightarrow$ Verify HMAC-SHA256 + Active Status Inquiry $\rightarrow$ Record Double-Entry (`DR PSP_SETTLEMENT_CASH / CR ESCROW_FARMER_COPAY` & `DR PREFINANCE_VOUCHER_POOL / CR ESCROW_VOUCHER_RESERVED`) $\rightarrow$ `ESCROW_HELD`. Duplicate scans auto-route to `OVERPAYMENT_REFUND_QUEUE`.
3. `POST /api/v1/jobs/{id}/complete` $\rightarrow$ Validate GPS overlap $\ge 85\%$ $\rightarrow$ `PENDING_ACCEPTANCE_24H` + LINE confirmation/dispute buttons.
4. **Release / Refund:** On confirm or 24h timeout $\rightarrow$ Outbound PromptPay Payout API (with `idempotency_key`) to contractor (`RELEASED_SETTLED`). On dispute $\rightarrow$ `DISPUTE_FROZEN` $\rightarrow$ 48h Admin Split Settlement via Outbound Payout.

---

## 9. System Architecture, Database Schema & Pre-VVB Validation

### 9.1 Tech Stack
* **Clients:** Farmer (`LINE LIFF + Next.js PWA + IndexedDB`), Contractor (`Flutter Native + SQLite`), Admin/VVB (`Next.js + MapLibre GL JS`).
* **Backend:** Transactional (`NestJS + TypeScript + Redis/BullMQ`), Geospatial & Calculation (`Python FastAPI + Shapely/Rasterio` + Deterministic Versioned `T-VER-P-METH-13-08` Engine).
* **Storage:** `PostgreSQL 16 + PostGIS (SRID 4326)` + `S3 / Cloudflare R2 Object Lock (WORM)`.
* **External APIs:** DOPA ThaiD, Thai Payment/Escrow Gateway (PromptPay), Copernicus Sentinel Hub / GEE, GISTDA Open API, LINE Messaging API.

### 9.2 Core PostgreSQL + PostGIS Schema (9 Tables)
1. `farmers` (PK `farmer_id`, `farmbook_no`, `thaid_verified_hash`, `signed_consent_sha256`, `trust_tier`)
2. `plots` (PK `plot_id`, FK `farmer_id`, `geom GEOMETRY(Polygon, 4326)`, `area_rai`, `irrigation_type`, `land_tenure_track`)
3. `baseline_history` (PK `baseline_id`, FK `plot_id`, `ref_season_count`, `base_water_regime`, `base_straw_method`, `base_n_kg_per_rai`, `base_yield_kg_per_rai`)
4. `crop_cycles` (PK `cycle_id`, FK `plot_id`, `rice_variety`, `pre_season_dry_days`, `sowing_date`, `harvest_date`, `actual_yield_kg`, `mill_ticket_ref`)
5. `machinery_work_logs` (PK `work_log_id`, FK `cycle_id`, `contractor_id`, `activity_type`, `horsepower_hp`, `gps_track GEOMETRY(LineString, 4326)`, `start_at`, `end_at`, `diesel_liters`, `straw_tons_removed`)
6. `awd_water_logs` (PK `water_log_id`, FK `cycle_id`, `pvc_point GEOMETRY(Point, 4326)`, `measured_at`, `water_depth_cm`, `event_type`, `pump_energy_value`)
7. `agro_input_logs` (PK `input_log_id`, FK `cycle_id`, `input_type`, `npk_formula`, `total_kg`, `computed_pure_n_kg`, `applied_at`)
8. `geo_media_evidence` (PK `media_id`, FK `cycle_id`, `ref_entity_id`, `evidence_type`, `raw_sha256`, `ecdsa_sig`, `gps_point`, `computed_capture_utc`, `is_inside_polygon`)
9. `satellite_crosschecks` (PK `sat_check_id`, FK `cycle_id`, `sar_dry_events_count`, `burn_scar_flag`, `ndvi_harvest_date`, `audit_flag`)
*(Plus `escrow_ledger_entries` append-only table and `vvb_monitoring_exports` manifest table.)*

### 9.3 Pre-VVB Auto-Validation Rules (Backend Guards)
1. **No Double Counting:** Reject new plot registration if `ST_Overlaps(new_geom, existing_geom)` exceeds tolerance.
2. **Aerobic Straw Gap:** Check `sowing_flood_date - machinery_work_logs.completed_at >= 15 days`; if $< 15$ days, auto-penalize organic scaling factor ($SF_o$) in $CH_4$ equation.
3. **5% Nitrogen Reduction Gate:** Compare `SUM(computed_pure_n_kg) / area_rai` vs. `baseline_history.base_n_kg_per_rai`; if reduction $< 5\%$ or missing receipt, zero out $N_2O$ credit claim (retain AWD $CH_4$ claim).
4. **Conservative Fuel Fallback:** Never allow `null` diesel liters; if missing, auto-calculate from `engine_hours * horsepower_hp` using conservative default factor and tag `conservative_default`.

---

## 10. Go-To-Market (Beachhead Strategy & 18-Month Pilot Roadmap)

### 10.1 Beachhead Criteria (1–2 Subdistricts First)
* **2-crop irrigated rice** (Lower Chao Phraya Basin: e.g., Suphan Buri, Chai Nat, Ang Thong) yielding 1.0 t$CO_2e$/rai/yr.
* **2–3 contiguous Mega Farms** totaling **1,500–3,000 rai** within a 10 km radius.
* Historical GISTDA burn scars + local tractors & straw buyers within 25 km + supportive SAO/District Agriculture Office.

### 10.2 Cold-Start Playbook (Anchor-First)
1. **Local Coordinators (Proxy Onboarding):** Pay Young Smart Farmers **10–15 THB/rai** to onboard elderly farmers and teach PVC photography.
2. **Guaranteed Seed Volume for Tractors:** Guarantee **300–500 rai** of pre-aggregated jobs + **24h PromptPay cash** to onboard the first 3–5 local tractors.
3. **Pilot Bridge Capital:** ~**250,000 THB** covers E-Vouchers (125 THB/rai $\times$ 1,500 rai = 187.5k THB) + PVC pipes/buffer, sourced from corporate pilot pre-buy, provincial Clean Air Fund, or Rice Dept/university research grant.
4. **Concierge MVP First:** Run semi-manual LINE pooling in Cycle 1 before full automation in Cycle 2.

### 10.3 18-Month Roadmap & Go/Pivot KPIs
* **Months 1–2 (Phase 0):** Select 2 subdistricts, sign MOUs (Mega Farms, SAO, Rice Dept for closed-chamber gas calibration), lock 250k THB bridge capital, onboard 3–5 tractors.
* **Months 3–6 (Phase 1 — 500–1,500 rai):** Cycle 1 Concierge Pilot, ThaiD/Farmbook onboarding, E-Voucher plowing, Offline AWD photos, parallel closed-chamber gas sampling.
* **Months 7–12 (Phase 2 — 3,000 rai):** Calibrate emission model, scale to 3,000-rai Sweet Spot, launch automated pooling, draft PDD & execute **VVB Save Plus Validation**.
* **Months 13–18 (Phase 3):** Export `vvb_mr_export.json` for 3-day **Verification**, issue & sell Premium T-VER ($\ge 450$ THB/t), pay **Tranche 2 Cash Bonus (150–175 THB/rai)**, scale via PoA.
* **Scale Thresholds:** Zero-burn rate **$\ge 90\%$**; Pooling fill rate **$\ge 70\%$**; dMRV Auto-QA pass **$\ge 85\%$**; Contractor retention **$\ge 80\%$** (disputes **$< 5\%$**); Unit cost **$\le 60$ THB/rai/yr** at 3,000 rai.