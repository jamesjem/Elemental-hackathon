# Master Technical Specification: Fake News, Deepfake & AI Media Verification Platform (Web-First + LINE LIFF)

> **Target Consumer:** AI Coding Agent (e.g., Claude Opus 5.5) for end-to-end architecture, database, backend, and frontend implementation.
> **Product Goal:** Verify Fake News, Deepfakes, AI-generated media, and online scams in Thailand, specifically optimized for **Elderly (ผู้สูงอายุ)**, **Kids/Youth (เด็กและเยาวชน)**, and **General Users**.
> **Core Architectural Strategy:** **Web-First + LINE LIFF + LINE OA Rich Menu** (avoiding direct LINE Messaging API constraints during MVP, while keeping the backend API ready for optional LINE Webhook expansion).

## 1. Strategic Architecture: Why Web-First + LINE LIFF?

Direct LINE Messaging API bots face critical technical and cost limitations for media forensics and elderly UX:

1. **Media Compression & Metadata Stripping:** LINE compresses images/videos and strips EXIF/C2PA metadata on upload. Uploading via Web/LIFF preserves full resolution and C2PA provenance manifests.

2. **Push Message Quota & Cost:** `Reply API` is free, but `Push API` (needed for long-running video analysis or family alerts) has strict monthly free quotas and per-message costs.

3. **`replyToken` Expiration:** Tokens expire quickly (\~1 min) and are single-use; heavy Deepfake analysis risks timeout and forces paid Push fallback.

4. **UI & Audio Limitations:** Flex Messages cannot embed audio players (requiring separate `.m4a` Audio Messages), lack interactive before/after comparison sliders, and do not allow dynamic font-size scaling. Loading Animation only works in 1-on-1 chats.

5. **Group Chat Noise & Privacy:** Bots in family groups receive every chat event, creating unnecessary server load and profile-access restrictions.

6. **HTTPS & Unverified OA Rules:** Webhooks/LIFF require HTTPS; unverified grey-shield OAs cannot be found via LINE Search (accessible via QR/Link only).

### 3-Stage Rollout Model

* **Stage 1 (Web App + LINE Share URL):** Standalone mobile-first web app with HTML5 Audio, font scaler, and `https://social-plugins.line.me/lineit/share?url=...` + Open Graph traffic-light previews. (100% free)

* **Stage 2 (MVP Target — Web wrapped in LIFF + LINE OA Rich Menu):** Wrap the Web App as a **LIFF App** under the same LINE Provider. Use LINE OA purely as a front door with a **3-button Rich Menu**. Users auto-login via LINE Login and share Traffic Light Flex Cards to family via **`liff.shareTargetPicker()`** (100% free, zero Push Message quota).

* **Stage 3 (Optional Future — Full Hybrid):** Attach a lightweight LINE Messaging API Webhook pointing to the exact same FastAPI backend for users who prefer forwarding messages directly in chat.

## 2. End-to-End System Architecture & Core API Contracts

```
[LINE OA Rich Menu (2500x1686)] ──► Opens Full-Screen LIFF App (Auto LINE Login)
[Standard Web Browser]          ──► Opens Same Web App (Guest Mode / LINE Login)
       │
       ▼ (HTTPS REST API + Original Uncompressed Media Upload)
[API Gateway & Backend (FastAPI)]
  ├─ 1. Auth Middleware (Verify LIFF ID Token OR Allow Guest Session)
  ├─ 2. Ephemeral Media Intake -> PII Redaction -> R2/S3 (Private, 24h Auto-Delete)
  └─ 3. Return `job_id` Immediately (< 500ms) -> Enqueue Job
       │
       ▼
[Redis Priority Queues (BullMQ / Celery)]
  ├─ q:fast_text       (SLA < 3s)  : Text, URLs, Phone numbers, LINE OA IDs
  ├─ q:media_forensics (SLA 5-25s) : Full-res Images, Videos, Audio, OCR/STT, Deepfake
  ├─ q:ingestion_sync  (Cron)      : Sync AFNC, Cofact, Google Fact Check, AOC 1441
  └─ q:dlq             (Retry x3)  : Failed jobs alerting
       │
       ▼
[5-Tier AI Detection & Hybrid RAG Workers (Early Exit)]
  ├──► [PostgreSQL 16 + pgvector + pg_trgm (via PgBouncer)]
  ├──► [Redis (Hot Viral Cache + Rate Limiter + Job Progress State)]
  └──► [Object Storage (Private Ephemeral 24h + Public TTS/Evidence CDN)]
       │
       ▼
[Web/LIFF Client Polling or SSE Stream (/api/v1/jobs/{job_id})]
  └─ Renders Traffic Light Verdict (Elderly / Kids / General) + HTML5 Audio + `liff.shareTargetPicker()`

```

### Core REST API Endpoints (FastAPI)

| Method | Endpoint | Purpose | 
| ----- | ----- | ----- | 
| `POST` | `/api/v1/verify` | Accepts `multipart/form-data` (text, URL, image, video, or audio) + `audience_mode`. Performs PII redaction, stores raw media in 24h bucket, enqueues job, returns `{ "job_id", "status": "QUEUED" }`. | 
| `GET` | `/api/v1/jobs/{job_id}` | Polling/SSE endpoint returning real-time step progress (`step_1_reputation`, `step_2_factcheck`, `step_3_ai_media`) and final `claim_result` once `COMPLETED`. | 
| `GET` | `/api/v1/claims/{claim_id}` | Public evidence endpoint (for family members clicking shared links). Returns verdict, multi-audience variants, original context media, and C2PA/AI provenance details. | 
| `GET` | `/api/v1/alerts/today` | Returns top viral scam/fake news alerts for the Home Alert Strip and `?tab=alerts` feed. | 
| `POST` | `/api/v1/family/invite` | Generates a one-time invite link/QR for guardians to link with an elderly user's profile (`family_links`). | 
| `PATCH` | `/api/v1/users/me/preferences` | Updates `audience_mode` (`ELDERLY`, `KIDS`, `GENERAL`), `font_scale`, `auto_voice`, and unbundled `consent_ai_train`. | 

## 3. Data Sources & Automated Ingestion Pipeline

| Source | Key Data Fields | Ingestion Method & Hard Rules | 
| ----- | ----- | ----- | 
| **Anti-Fake News Center Thailand (AFNC)** | Title, body, verdict (True/False/Distorted), verifying agency, category, URL, date | Open Data / Scheduled Scraper (Cronjob). Always preserve `verifying_agency` for elderly trust. | 
| **Cofact Thailand** | Crowdsourced `Article` (user claims) paired with `Reply` (fact-checkers), AI transcripts | Open-source GraphQL / API sync. | 
| **Google Fact Check Tools API** | Standard `ClaimReview` (`claimReviewed`, `author`, `appearance`, `reviewRating` 1–5) | Claim Search REST API (API Key) for global/translated hoaxes and viral AI clips. | 
| **AOC 1441 & Thai PBS Verify** | Cyber scam patterns (Phishing, AI Voice Clone, Romance/Investment scams) | Scheduled sync + **Hardcoded Rule:** *AOC 1441 operates strictly via Hotline 1441 and has NO official LINE OA. Any LINE account claiming to be AOC 1441 must trigger an instant `CRITICAL` alert.* | 

### Ingestion Rules

* **Normalization:** Separate `claim_reviewed` (the hoax claim) from factual explanation to avoid vector search confusion.

* **Deduplication:** Combine SHA-256 exact hashing with Semantic Clustering mapped to a single `canonical_claim_id`.

* **Freshness (TTL):** Set `valid_until` and `status_version` for time-sensitive alerts (disasters, government welfare, bank policies).

## 4. 5-Tier AI Detection, Provenance & Hybrid RAG Pipeline

Workers execute tiers sequentially with **Early Exit** whenever definitive evidence is found:

1. **Tier 0 — Pre-Filter, URL Expansion & Reputation (< 200ms):**

   * Unshorten URLs (`bit.ly`, etc.) to reveal destination domains.

   * Check Redis Hot Cache and `source_reputation` (Whitelist/Blacklist). Instant `CRITICAL` early exit for known scam domains, mule account hashes, or fake AOC 1441 LINE IDs.

2. **Tier 1 — Provenance & Imperceptible Watermarks (1–2s):**

   * Inspect **C2PA 2.1 (ISO/IEC 22144)** Content Credentials manifest (including Soft Binding) — significantly higher hit rate thanks to uncompressed Web/LIFF uploads.

   * Detect imperceptible pixel/audio watermarks (e.g., **SynthID**, **Content Seal**).

3. **Tier 2 — Perceptual Media Matching & Reverse Context (1–3s):**

   * Compute **Meta PDQ Hash** (256-bit), **pHash**, **CLIP Visual Embedding** (768-dim), and **Chromaprint** (audio).

   * Query `media_fingerprints` (**Server-Side ONLY** to prevent hash collision/evasion attacks). Detects re-compressed screenshots and **Out-of-Context Media** (real old clips falsely attributed to current Thai events).

4. **Tier 3 — Multimodal Extraction & Hybrid RAG (1.5–4s):**

   * Run **Thai OCR** on images and **Thai STT** on audio/video.

   * Execute **Hybrid Search** in PostgreSQL combining BM25 / `pg_trgm` lexical matching with `pgvector` Cosine Similarity (`halfvec(1024)`).

   * **Thai Embedding Models (2026 Benchmark):**

     * `BAAI/bge-m3` (1,024-dim, 8,192 tokens, 100+ languages) — primary choice for full articles and cross-lingual news.

     * `intfloat/multilingual-e5-large-instruct` (512 tokens) — strong alternative for short forwarded chat messages.

   * **Two-Stage Retrieval:** Retrieve Top-30 candidates, then apply a **Cross-Encoder Reranker** with a strict minimum Similarity Threshold to prevent LLM hallucination.

5. **Tier 4 — Forensic AI, Risk Fusion & Cold-Start Routing (3–12s):**

   * Run pixel/frequency Deepfake detectors and acoustic voice-clone detectors on unmatched media.

   * **Risk Fusion Engine:** Combine signals across all tiers into `CRITICAL`, `HIGH`, `MEDIUM`, `SAFE`, or `UNVERIFIED`. **Rule:** Never assert 100% certainty from a single pixel/audio AI detector score alone; always output risk level + human-readable reasoning.

   * **Cold-Start (Human-in-the-Loop):** Low-confidence novel claims are inserted into `human_review_queue` prioritized by `viral_velocity` (duplicate submission count).

## 5. Database Schema (PostgreSQL 16 + `pgvector` + `pg_trgm`)

> **PDPA Design Rule:** Public fact-check tables are strictly isolated from personal user tables (`user_profiles`, `family_links`) to support right-to-erasure requests cleanly.

```
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Core Claims Table (Aligned with ClaimReview Standard)
CREATE TABLE claims (
    claim_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    canonical_title     TEXT NOT NULL,
    claim_reviewed      TEXT NOT NULL,
    verdict             VARCHAR(20) NOT NULL,   -- FALSE, DISTORTED, UNVERIFIED, TRUE, AI_GENERATED
    rating_score        SMALLINT CHECK (rating_score BETWEEN 1 AND 5),
    misinfo_category    VARCHAR(50),            -- HEALTH, FINANCE, GOVERNMENT, DISASTER, AI_CLONE, GAMING_SCAM
    threat_level        VARCHAR(15) NOT NULL,   -- CRITICAL, HIGH, MEDIUM, LOW, SAFE
    verifying_agency    VARCHAR(150),
    official_source_url TEXT,
    embedding           halfvec(1024),          -- BAAI/bge-m3 or mE5-large (saves ~50% RAM vs float32)
    published_at        TIMESTAMPTZ,
    valid_until         TIMESTAMPTZ,            -- TTL
    status_version      INT DEFAULT 1,
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Multi-Audience Explanations (Supports Elderly Audio/Checklist + Kids Detective Mode)
CREATE TABLE claim_audience_variants (
    variant_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    claim_id            UUID REFERENCES claims(claim_id) ON DELETE CASCADE,
    target_group        VARCHAR(20) NOT NULL,   -- ELDERLY, KIDS, GENERAL
    short_alert_text    TEXT NOT NULL,          -- <= 3 lines, readable in 10 seconds (Zero-Blame tone)
    action_checklist    JSONB,                  -- Elderly: ["ห้ามกดลิงก์ ห้ามโอนเงิน", "โทรเช็กเบอร์เดิมลูกหลาน"]
    kids_clues          JSONB,                  -- Kids: [{"title": "สังเกตนิ้วมือ", "detail": "..."}]
    kids_quiz           JSONB,                  -- Kids: {"question": "...", "options": [...], "correct_idx": 0, "praise": "..."}
    tts_script          TEXT,                   -- Natural spoken Thai script
    tts_audio_url       TEXT,                   -- Public CDN URL (.mp3/.m4a for HTML5 Audio & LINE)
    tts_duration_ms     INT,
    UNIQUE (claim_id, target_group)
);

-- 3. Perceptual Media Fingerprints (Server-Side Only)
CREATE TABLE media_fingerprints (
    media_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    claim_id            UUID REFERENCES claims(claim_id) ON DELETE CASCADE,
    media_type          VARCHAR(15) NOT NULL,   -- IMAGE, VIDEO_KEYFRAME, AUDIO
    sha256_hash         CHAR(64),
    pdq_hash            CHAR(64),               -- 256-bit Meta PDQ hash
    phash               VARCHAR(64),
    audio_fingerprint   TEXT,                   -- Chromaprint / Acoustic hash
    clip_embedding      halfvec(768),           -- Visual Embedding for heavy crops/overlays
    original_context    TEXT,                   -- Real backstory for out-of-context media
    original_date       DATE,
    original_media_url  TEXT,                   -- Public reference image for Before/After comparison slider
    original_url        TEXT
);

-- 4. Media Provenance & AI Forensics Log
CREATE TABLE media_provenance_records (
    provenance_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    media_id            UUID REFERENCES media_fingerprints(media_id) ON DELETE CASCADE,
    c2pa_status         VARCHAR(30),            -- VALID_SIGNED, TAMPERED, STRIPPED_OR_ABSENT
    c2pa_signer         VARCHAR(150),
    watermark_detected  VARCHAR(50),            -- SYNTHID, CONTENT_SEAL, NONE
    pixel_ai_score      FLOAT,
    audio_clone_score   FLOAT,
    analyzed_at         TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Source Reputation (Whitelist / Blacklist)
CREATE TABLE source_reputation (
    source_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier_type     VARCHAR(20) NOT NULL,   -- DOMAIN, LINE_OA, FACEBOOK_PAGE, PHONE, BANK_ACCOUNT_HASH
    identifier_value    TEXT UNIQUE NOT NULL,
    trust_tier          VARCHAR(20) NOT NULL,   -- OFFICIAL_WHITELIST, VERIFIED_MEDIA, SUSPICIOUS, CONFIRMED_SCAM
    evidence_note       TEXT,
    reported_count      INT DEFAULT 0,
    last_verified_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Human-in-the-Loop Cold-Start Queue
CREATE TABLE human_review_queue (
    queue_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_hash        CHAR(64) UNIQUE NOT NULL,
    sample_text         TEXT,
    media_ref           TEXT,                   -- Auto-deleted within 24h
    viral_velocity      INT DEFAULT 1,
    status              VARCHAR(20) DEFAULT 'PENDING', -- PENDING, IN_REVIEW, RESOLVED
    resolved_claim_id   UUID REFERENCES claims(claim_id),
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Personal User Profiles & Family Links (Isolated for PDPA)
CREATE TABLE user_profiles (
    user_id_hash        CHAR(64) PRIMARY KEY,
    line_user_id_enc    TEXT UNIQUE,            -- Encrypted LINE userId from LIFF
    audience_mode       VARCHAR(20) DEFAULT 'ELDERLY', -- ELDERLY, KIDS, GENERAL
    font_scale          VARCHAR(10) DEFAULT 'LARGE',   -- NORMAL, LARGE, XLARGE
    auto_voice          BOOLEAN DEFAULT FALSE,
    consent_ai_train    BOOLEAN DEFAULT FALSE,  -- Unbundled Consent (MUST default FALSE)
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE family_links (
    link_id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    elder_user_hash     CHAR(64) REFERENCES user_profiles(user_id_hash) ON DELETE CASCADE,
    guardian_user_hash  CHAR(64) REFERENCES user_profiles(user_id_hash) ON DELETE CASCADE,
    invite_token        VARCHAR(64) UNIQUE,
    status              VARCHAR(20) DEFAULT 'ACTIVE', -- PENDING, ACTIVE
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (elder_user_hash, guardian_user_hash)
);

-- Indexes
CREATE INDEX idx_claims_embedding ON claims USING hnsw (embedding halfvec_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_media_clip ON media_fingerprints USING hnsw (clip_embedding halfvec_cosine_ops);
CREATE INDEX idx_claims_trgm ON claims USING gin (claim_reviewed gin_trgm_ops);

```

## 6. LINE OA Rich Menu & LIFF Integration Specification

### 6.1 LINE OA Rich Menu Layout (2500 x 1686 px — 3 Oversized Buttons)

Avoid cluttered 6-tile grids. Use **1 full-width Hero button on top + 2 large buttons on the bottom**:

| Zone | Bounds (`x, y, w, h`) | Visual Label & Color | Action URI (LIFF) | 
| ----- | ----- | ----- | ----- | 
| **Top Full-Width (Hero CTA)** | `0, 0, 2500, 920` | Magnifier icon + **"กดที่นี่ เพื่อตรวจข่าว / รูป / คลิป"** (*ฟรี รู้ผลในไม่กี่วินาที*) — BG `#1565C0`, Text `#FFFFFF` | `https://liff.line.me/{LIFF_ID}?tab=check` | 
| **Bottom Left** | `0, 920, 1250, 766` | Megaphone icon + **"ข่าวปลอมระบาดวันนี้"** — BG `#B71C1C`, Text `#FFFFFF` | `https://liff.line.me/{LIFF_ID}?tab=alerts` | 
| **Bottom Right** | `1250, 920, 1250, 766` | Family icon + **"ผูกบัญชีลูกหลาน / เปลี่ยนโหมดเด็ก"** — BG `#2E7D32`, Text `#FFFFFF` | `https://liff.line.me/{LIFF_ID}?tab=profile` | 

#### Ready-to-Use Rich Menu Creation JSON (LINE Messaging API)

```
{
  "size": { "width": 2500, "height": 1686 },
  "selected": true,
  "name": "Elderly_Kids_FactCheck_RichMenu_v1",
  "chatBarText": "กดเปิดเมนูตรวจข่าวปลอม",
  "areas": [
    {
      "bounds": { "x": 0, "y": 0, "width": 2500, "height": 920 },
      "action": { "type": "uri", "label": "ตรวจข่าว รูป คลิป", "uri": "https://liff.line.me/{LIFF_ID}?tab=check" }
    },
    {
      "bounds": { "x": 0, "y": 920, "width": 1250, "height": 766 },
      "action": { "type": "uri", "label": "ข่าวปลอมระบาดวันนี้", "uri": "https://liff.line.me/{LIFF_ID}?tab=alerts" }
    },
    {
      "bounds": { "x": 1250, "y": 920, "width": 1250, "height": 766 },
      "action": { "type": "uri", "label": "ครอบครัวและโหมดเด็ก", "uri": "https://liff.line.me/{LIFF_ID}?tab=profile" }
    }
  ]
}

```

### 6.2 Traffic Light Color Standard (WCAG AAA High Contrast)

| Signal | DB Condition | Header BG | Alert Box BG | Thai Banner Title | 
| ----- | ----- | ----- | ----- | ----- | 
| **RED** | `FALSE`, `AI_GENERATED`, `CRITICAL` | `#B71C1C` | `#FFEBEE` | `🔴 อันตราย! อย่าเพิ่งเชื่อ` | 
| **YELLOW** | `DISTORTED`, `UNVERIFIED`, `MEDIUM` | `#B45309` | `#FFFBEB` | `🟡 ระวัง! ยังไม่ควรส่งต่อ` | 
| **GREEN** | `TRUE` & `SAFE`/`LOW` | `#1B5E20` | `#E8F5E9` | `🟢 ข่าวจริง ตรวจสอบแล้ว` | 

### 6.3 Free Family Sharing via `liff.shareTargetPicker()`

When the user taps **"👨‍👩‍👧 ส่งให้ลูกหลานช่วยดูใน LINE"** on the Web/LIFF verdict screen:

1. Check `liff.isApiAvailable('shareTargetPicker')`.

2. If available (inside LINE), invoke `liff.shareTargetPicker([flexMessagePayload])` so the user sends the Traffic Light Flex Card directly from their own account (**0 THB bot cost**).

3. If opened in an external browser (non-LIFF fallback), redirect to `https://social-plugins.line.me/lineit/share?url={ENCODED_EVIDENCE_URL}` where the evidence page serves dynamic Open Graph meta tags (`og:title`, `og:description`, `og:image`).

#### Shareable Flex Message Payload Template (for `shareTargetPicker`)

```
{
  "type": "flex",
  "altText": "🔴 อันตราย! อย่าเพิ่งเชื่อ — ช่วยดูข่าวนี้ให้หน่อย ตรวจพบสัญญาณข่าวปลอม/สื่อ AI",
  "contents": {
    "type": "bubble",
    "size": "mega",
    "header": {
      "type": "box",
      "layout": "vertical",
      "backgroundColor": "#B71C1C",
      "paddingAll": "20px",
      "contents": [
        { "type": "text", "text": "🔴 อันตราย! อย่าเพิ่งเชื่อ", "color": "#FFFFFF", "weight": "bold", "size": "xl", "wrap": true },
        { "type": "text", "text": "ญาติของคุณส่งผลการตรวจสอบมาให้ช่วยดู", "color": "#FFCDD2", "size": "md", "margin": "sm", "wrap": true }
      ]
    },
    "body": {
      "type": "box",
      "layout": "vertical",
      "spacing": "md",
      "paddingAll": "20px",
      "contents": [
        { "type": "text", "text": "{short_alert_text}", "size": "lg", "color": "#1A1A1A", "wrap": true, "lineSpacing": "6px" },
        { "type": "text", "text": "ยืนยันโดย: {verifying_agency}", "size": "sm", "color": "#666666", "wrap": true }
      ]
    },
    "footer": {
      "type": "box",
      "layout": "vertical",
      "paddingAll": "16px",
      "contents": [
        {
          "type": "button",
          "style": "primary",
          "color": "#1565C0",
          "height": "md",
          "action": {
            "type": "uri",
            "label": "เปิดดูหลักฐานและภาพต้นฉบับ",
            "uri": "https://liff.line.me/{LIFF_ID}?tab=evidence&claim_id={claim_id}"
          }
        }
      ]
    }
  }
}

```

## 7. Frontend Wireframes & Accessible Design System (4 Core Screens)

### 7.1 Mandatory Design System Rules (Tailwind CSS / React / Next.js)

1. **Single-Column Mobile-First:** Design for `360px–430px` viewport width; max 3 primary choices per screen; zero hamburger menus.

2. **Oversized Touch Targets:** Primary buttons MUST be `min-h-[56px]` to `min-h-[64px]` (`88px+` for main input cards) with at least `16px` (`gap-4`) spacing to prevent accidental taps.

3. **Typography & Contrast:** Elderly mode body text starts at `20px` (`text-xl leading-relaxed`), headings `26px–28px`. Contrast ratio **>= 7:1 (WCAG AAA)** on critical copy; never use light gray body text on white backgrounds.

4. **Zero-Blame Copywriting:** Never shame users (e.g., avoid *"คุณโดนหลอกแล้ว"*). Use reassuring Thai phrasing: *"ดีมากเลยที่ส่งมาเช็กก่อน เรื่องนี้เป็นข่าวปลอมครับ"*.

5. **Zero-Friction Auth & Clear Navigation:** Auto-login via LIFF; allow full Guest verification on external browsers without login. Every sub-screen MUST display a large **`⬅ กลับหน้าหลัก`** button at the top-left.

### 7.2 Screen-by-Screen Wireframe Blueprint

#### Screen 1: Home & Input (`?tab=check`)

* **Header:** App Logo + large Mode Switch (`โหมดตัวใหญ่ (ผู้สูงอายุ)` / `โหมดเด็ก/นักสืบ`) + Font Scaler button (`ก / ก+`).

* **Main Zone (3 Full-Width Stacked Cards, `min-h-[88px]` each):**

  1. `📷 เลือกรูปหรือคลิปจากเครื่อง` — Opens native file picker / camera directly (`accept="image/*,video/*,audio/*"`).

  2. `📋 วางข้อความหรือลิงก์ที่สงสัย` — Includes a 1-tap **"แตะเพื่อวางที่คัดลอกไว้"** button (Clipboard API) above a large textarea + Submit button.

  3. `🎤 กดพูดถามด้วยเสียง` — Web Speech API / audio recorder converting Thai speech to query text.

* **Daily Alert Strip:** Single compact card highlighting the #1 active scam this week (e.g., *"ระวัง! ไลน์ปลอมแอบอ้าง AOC 1441"*).

* **Sticky Bottom Nav (3 Labeled Thai Tabs):** `ตรวจข่าว` | `เตือนภัย` | `ครอบครัว` (Always show text labels alongside icons).

#### Screen 2: Loading & Reassurance (`/verify/[jobId]`)

* **Top Visual:** Gentle progress indicator + clear text (*"กำลังตรวจสอบ กรุณารอสักครู่ (ไม่เกิน 15 วินาที)"*).

* **Live 3-Step Checklist (checks off dynamically via polling/SSE):**

  1. ตรวจสอบลิงก์และชื่อบัญชีต้องสงสัย

  2. เทียบข้อมูลกับศูนย์ต่อต้านข่าวปลอม

  3. ตรวจหาร่องรอยภาพและเสียงตัดต่อจาก AI

* **Safety Tip Box:** Rotating 1-sentence safety tip while waiting.

#### Screen 3A: Verdict Screen — Elderly Mode (`/result/[claimId]`)

* **Top Traffic Light Banner:** Full-width high-contrast color (`#B71C1C` / `#B45309` / `#1B5E20`) + emoji/icon + bold `28px` title.

* **Inline HTML5 Audio Player Card:** Full-width **`🔊 กดฟังเสียงอธิบาย`** button + speed toggle (`เสียงช้า 0.85x` / `เสียงปกติ 1.0x`) playing cached TTS directly in-page.

* **Summary & Action Box:** Max 3 lines of `20px+` summary + tinted checklist box (`สิ่งที่ควรทำทันที: 1. ... 2. ...`).

* **Trust Badge:** Verifying agency name in Thai + secondary link `ดูภาพต้นฉบับและหลักฐานเพิ่มเติม`.

* **Sticky Bottom Footer:** Full-width green button (`min-h-[60px]`, `#2E7D32`) **`👨‍👩‍👧 ส่งให้ลูกหลานช่วยดูใน LINE`** (`liff.shareTargetPicker`) + secondary text button `ตรวจเรื่องอื่นต่อ`.

#### Screen 3B: Verdict Screen — Kids / Media Detective Mode (`/result/[claimId]`)

* **Detective Verdict Card:** Friendly, engaging framing (*"🚨 โป๊ะแตก! นี่คือภาพแต่งจาก AI"* / *"⚠️ ระวัง! ลิงก์หลอกเอาไอดีเกม"*).

* **Interactive Clue Cards:** 2–3 tap-to-reveal cards from `kids_clues` teaching visual/URL spotting skills.

* **Quick Check (1-Question Mini Quiz):** Interactive choice from `kids_quiz` awarding positive feedback/detective badge.

* **Sticky Bottom Footer:** **`ส่งให้พ่อแม่หรือเพื่อนช่วยเช็กใน LINE`** + `ตรวจอันต่อไป`.

#### Screen 4: Evidence & Family Setup (`?tab=evidence` & `?tab=profile`)

* **Visual Comparison Slider (Evidence View):** Interactive Before/After drag slider comparing submitted media against `original_media_url` with real date/location context.

* **AI Provenance Panel:** Plain-language breakdown of C2PA signature status, SynthID watermark detection, AI forensic score, and domain reputation.

* **Family Link Setup (Profile View):** Guardian generates 1-tap invite link/QR (`POST /api/v1/family/invite`) to bind with parents' account (`family_links`), configure Elderly Mode remotely, and view `CRITICAL` alert history.

## 8. Legal & PDPA Compliance (PDPC AI Guidelines v1.0, Nov 2026)

1. **AI Transparency:** Display an upfront notice on first launch/greeting clearly stating this is an automated AI-assisted verification tool with accuracy boundaries.

2. **Prompts & Embeddings as Personal Data:** Treat user prompts, chat logs, and linkable vector embeddings as personal data under PDPA Section 4.1 guidelines.

3. **Mandatory PII Redaction Before External APIs:** Detect and mask Thai National IDs, phone numbers, bank slip numbers, names, and non-public faces *before* calling any external cross-border AI API (PDPA Sections 28–29).

4. **24-Hour Ephemeral Storage:** Store uploaded raw images/audio/video in an encrypted private bucket with an automated **24-hour Lifecycle Delete rule**. Retain only anonymized hashes/metadata.

5. **Unbundled Consent:** Never pre-check consent boxes. Training/improvement consent (`consent_ai_train`) must default to `FALSE`, be requested separately, and be revocable in 1 tap on the Profile screen.

## 9. Tech Stack, Monorepo Structure & Phased Build Plan

### Recommended Tech Stack

| Layer | MVP (Fast & Low Cost) | Production (Scale & Strict PDPA) | 
| ----- | ----- | ----- | 
| **Frontend (Web + LIFF)** | Next.js (App Router) + Tailwind CSS + `@line/liff` | Next.js + LIFF SDK + Guardian Dashboard | 
| **Backend API** | Python FastAPI (Cloud Run / VPS) | FastAPI on Kubernetes (Auto-scaling) | 
| **Queue & Cache** | Redis + Celery / BullMQ (Single Node) | Managed Redis Cluster (Split Queue/Cache) | 
| **Database** | PostgreSQL 16 + `pgvector` + `pg_trgm` (Supabase / Docker) | Managed PostgreSQL 16 + Read Replica + PgBouncer | 
| **Embedding & Rerank** | `BAAI/bge-m3` (Self-hosted or API) | Self-hosted `BAAI/bge-m3` + Cross-Encoder in Thailand | 
| **Storage & TTS** | Cloudflare R2 (2 Buckets) + Edge/Cloud TTS | AWS S3 / GCS (SEA Region) + CDN + Pre-cached Audio | 

### Suggested Monorepo Directory Layout

```
/
├── docker-compose.yml              # Postgres 16 (pgvector), Redis, MinIO/R2 mock
├── apps/
│   ├── web/                        # Next.js + Tailwind CSS + @line/liff
│   │   ├── app/
│   │   │   ├── page.tsx            # Screen 1: Home & Input (?tab=check|alerts|profile)
│   │   │   ├── verify/[jobId]/     # Screen 2: Loading & 3-Step Progress
│   │   │   ├── result/[claimId]/   # Screen 3A (Elderly) & 3B (Kids)
│   │   │   └── evidence/[claimId]/ # Screen 4: Before/After Slider + Provenance + OG Meta
│   │   └── lib/liff.ts             # LIFF init, Auto-Login, shareTargetPicker + Web fallback
│   └── api/                        # Python FastAPI + Celery Workers
│       ├── app/
│       │   ├── main.py             # REST routes + Auth + Rate Limiter
│       │   ├── db/                 # SQLAlchemy/asyncpg models + pgvector queries
│       │   ├── pipeline/           # tier0_reputation, tier1_c2pa, tier2_hash, tier3_rag, tier4_forensics
│       │   ├── privacy/            # pii_redaction.py (OCR regex + face blur)
│       │   └── ingestion/          # afnc_sync.py, cofact_sync.py, google_factcheck.py
└── scripts/
    └── setup_rich_menu.py          # Upload 2500x1686 artwork & set default LINE OA Rich Menu

```

### Phased Implementation Plan for AI Coding Agent

* **Phase 1 — Infrastructure, Database & Ingestion:** Set up `docker-compose.yml` (PostgreSQL 16 with `pgvector` + `pg_trgm`, Redis), apply the SQL schema migration from Section 5, and build ingestion scripts for Google Fact Check API + AFNC + hardcoded AOC 1441 rules with `BAAI/bge-m3` embeddings.

* **Phase 2 — FastAPI Backend & 5-Tier Pipeline:** Implement `/api/v1/verify`, `/api/v1/jobs/{job_id}`, `/api/v1/claims/{claim_id}`, PII Redaction layer, 24h ephemeral R2 storage upload, Redis queues (`q:fast_text`, `q:media_forensics`), Early-Exit 5-tier worker, and TTS audio caching.

* **Phase 3 — Web-First Frontend (4 Screens + Accessible Design System):** Build Next.js UI strictly adhering to Section 7.1 (WCAG AAA contrast, `56–64px` buttons, `ก/ก+` font scaler, Elderly/Kids mode switch, Clipboard Smart Paste, HTML5 `0.85x/1.0x` audio player, Kids interactive clues/quiz, and Before/After evidence slider).

* **Phase 4 — LINE LIFF, Rich Menu & Free Family Sharing:** Integrate `@line/liff` (`liff.init()`, ID token verification, `liff.shareTargetPicker()` with Traffic Light Flex Message JSON, external browser fallback with Open Graph tags), implement `/api/v1/family/invite`, and run `setup_rich_menu.py` to publish the 3-button Rich Menu.

* **Phase 5 — Optional LINE Messaging API Webhook (Post-MVP):** Add `/webhook/line` (HMAC-SHA256 signature verification, Chat Loading Animation, Reply API) calling the existing `/api/v1/verify` worker pipeline for direct chat forwarding.