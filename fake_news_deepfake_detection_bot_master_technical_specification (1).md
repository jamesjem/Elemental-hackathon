# Master Technical Specification: Fake News, Deepfake & AI Media Verification Bot (Web + LINE)

> **Document Purpose:** Technical blueprint & Deep Research specification for AI-assisted implementation (Opus).
> **Target Audience:** Elderly (ผู้สูงอายุ), Kids/Youth (เด็กและเยาวชน), and General Users in Thailand.
> **Channels:** Web Application + LINE Official Account (Messaging API) + LIFF (Unified Identity).

---

## 1. Executive Summary & Core Objectives

ระบบบอทตรวจสอบข่าวปลอม (Fake News), สื่อสังเคราะห์ (Deepfake / AI Media) และแจ้งเตือนภัยไซเบอร์ในประเทศไทย ออกแบบมาเพื่อแก้ปัญหา 3 ประการหลัก:
1. **การเข้าถึงของกลุ่มเปราะบาง:** ผู้สูงอายุและเด็กสามารถส่งข้อความ ลิงก์ รูปภาพ คลิปเสียง หรือวิดีโอผ่านแชท LINE ที่คุ้นเคย และได้รับคำตอบแบบสัญญาณไฟจราจร (แดง/เหลือง/เขียว) พร้อมไฟล์เสียงสรุป (TTS) และปุ่มส่งต่อให้ลูกหลานช่วยดู
2. **การพิสูจน์ที่มาของสื่อที่ถูกบีบอัด (Compressed Media):** แอปแชทลบ Metadata (EXIF/C2PA) ทิ้งเกือบหมด ระบบจึงต้องใช้การตรวจจับแบบ **Defense-in-Depth (5 ด่าน)** ผสาน Reputation, C2PA 2.1, Watermark (SynthID), Perceptual Hash (PDQ/CLIP/Chromaprint), Hybrid RAG และ Forensic AI
3. **ความสอดคล้องทางกฎหมายไทย:** ออกแบบให้รองรับ พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA) และ **แนวปฏิบัติการคุ้มครองข้อมูลส่วนบุคคลสำหรับปัญญาประดิษฐ์ ฉบับที่ 1.0 (PDPC AI Guidelines v1.0, พ.ย. 2026)** ตั้งแต่ระดับฐานข้อมูล

---

## 2. Data Sources & Automated Ingestion Pipeline

### 2.1 Primary Data Sources
| Source | Data Content | Integration / Ingestion Method |
| :--- | :--- | :--- |
| **Anti-Fake News Center Thailand (AFNC)** | ข่าวปลอม/บิดเบือน/จริง, พาดหัว, เนื้อหา, ชื่อหน่วยงานที่ยืนยัน, หมวดหมู่, URL | Open Data / Scheduled Scraper (Cronjob) |
| **Cofact Thailand** | คลังข่าวลวงภาคประชาชน, คู่ `Article` (ข้อความที่ส่งมา) กับ `Reply` (คำชี้แจง), Transcript | Open-source API / GraphQL Sync |
| **Google Fact Check Tools API** | มาตรฐาน `ClaimReview` (`claimReviewed`, `author`, `appearance`, `reviewRating` 1–5) | Claim Search REST API (API Key) |
| **AOC 1441 & Thai PBS Verify** | รูปแบบกลโกงไซเบอร์ล่าสุด (Phishing, AI Voice Clone, Romance Scam) | Scheduled Feed + Hardcoded Rule: **AOC 1441 ให้บริการผ่านสายด่วน 1441 เท่านั้น ไม่มีบัญชี LINE ทางการ** |

### 2.2 Ingestion Rules
- **Normalization:** แปลงทุกแหล่งเข้าสู่ Schema กลาง แยก `claim_reviewed` (ข้ออ้างลวง) ออกจาก `fact_explanation` (ข้อเท็จจริง)
- **Deduplication:** ใช้ SHA-256 (Exact Match) ร่วมกับ Semantic Clustering เพื่อผูกข่าวลือเรื่องเดียวกันเข้ากับ `canonical_claim_id`
- **Freshness (TTL):** กำหนด `valid_until` และ `status_version` สำหรับข่าวที่มีอายุ (เช่น ภัยพิบัติ, นโยบายรัฐ)

---

## 3. End-to-End System Architecture (Event-Driven Micro-Pipeline)

```text
[LINE OA / LIFF / Web App] (Unified LINE Provider userId)
       │
       ▼ (HTTPS Webhook / LIFF API)
[Edge Webhook Service (FastAPI)]
  ├─ 1. Verify X-Line-Signature (HMAC-SHA256)
  ├─ 2. Idempotency Check (Redis webhookEventId)
  ├─ 3. Trigger LINE Chat Loading Animation API (up to 60s, 1-on-1 chat)
  ├─ 4. Ephemeral Media Fetcher -> PII Redaction -> R2/S3 (24h Auto-Delete)
  └─ 5. Return HTTP 200 OK (< 1s) & Enqueue Job
       │
       ▼
[Redis Priority Queues (BullMQ / Celery)]
  ├─ q:fast_text       (SLA < 3s)  : ข้อความ, ลิงก์, เบอร์โทร, LINE OA -> Reply API (ฟรี)
  ├─ q:media_forensics (SLA 5-25s) : ภาพ, คลิป, เสียง, OCR, Deepfake  -> Reply API (Fallback: Push API)
  ├─ q:ingestion_sync  (Cron)      : ดึงข้อมูล AFNC/Cofact/Google/AOC -> อัปเดต DB & ล้าง Cache
  └─ q:dlq             (Retry x3)  : Dead Letter Queue แจ้งเตือนแอดมิน & ส่งข้อความขออภัยผู้ใช้
       │
       ▼
[5-Tier AI Detection & RAG Workers (Early Exit)]
       │
       ├──► [PostgreSQL 16 + pgvector + pg_trgm (via PgBouncer)]
       ├──► [Redis (Hot Cache + Rate Limiter)]
       └──► [Object Storage (Private Ephemeral 24h + Public TTS CDN)]
       │
       ▼
[Multi-Audience Response Composer]
  └─ Select audience_mode (ELDERLY / KIDS / GENERAL) -> Flex Message + TTS Audio (.m4a)
```

### Standard Job Payload (Webhook -> Worker)
```json
{
  "job_id": "evt_9f8a2c10",
  "channel": "LINE",
  "user_id_hash": "sha256_salted_user_id",
  "audience_mode": "ELDERLY",
  "reply_token": "line_reply_token_temp",
  "reply_deadline_epoch": 1796478000,
  "input_type": "IMAGE",
  "content_ref": "r2://ephemeral-24h/evt_9f8a2c10.enc",
  "received_at": "2026-12-05T13:37:00Z"
}
```

---

## 4. 5-Tier AI Detection, Provenance & RAG Pipeline

Worker ประมวลผลแบบ **Early Exit** เพื่อประหยัดเวลาและค่าใช้จ่าย API:

1. **Tier 0 — Pre-Filter, URL Expansion & Reputation Lookup (< 200ms):**
   - แตก Short URL (`bit.ly`, etc.) ให้เห็นโดเมนจริง
   - ค้นหาใน Redis Hot Cache และ `source_reputation` หากพบโดเมนดูดเงินหรือบัญชีแอบอ้าง AOC 1441 ให้ส่งคำเตือนระดับ `CRITICAL` กลับทันที
2. **Tier 1 — Provenance & Imperceptible Watermark (1–2s):**
   - ตรวจสอบ **C2PA 2.1** Manifest (รวมถึง Soft Binding)
   - ตรวจจับลายน้ำล่องหนในพิกเซล/เสียง เช่น **SynthID**, **Content Seal**
3. **Tier 2 — Perceptual Media Matching & Reverse Context (1–3s):**
   - แปลงภาพ/คีย์เฟรมเป็น **Meta PDQ Hash** (256-bit) / **pHash** และ **CLIP Visual Embedding** (768-dim) หรือ **Chromaprint** สำหรับเสียง
   - จับคู่กับตาราง `media_fingerprints` (Server-Side เท่านั้นเพื่อป้องกัน Hash Evasion/Leakage) ช่วยจับภาพแคปซ้ำที่ถูก LINE บีบอัด และจับ **"ภาพจริงแต่หลอกบริบท" (Out-of-Context Media)**
4. **Tier 3 — Multimodal Extraction & Hybrid RAG (1.5–4s):**
   - สกัดข้อความด้วย **Thai OCR** (สำหรับภาพ) และ **Speech-to-Text** (สำหรับเสียง/วิดีโอ)
   - **Hybrid Search บน PostgreSQL:** รวมคะแนน BM25 / `pg_trgm` กับ Vector Cosine Similarity (`pgvector` + `halfvec(1024)`)
   - **Embedding Models (Thai Benchmark 2026):**
     - `BAAI/bge-m3` (1,024-dim, context 8,192 tokens, 100+ ภาษา) — แนะนำสำหรับเนื้อหาข่าวเต็มและข่าวแปล
     - `intfloat/multilingual-e5-large-instruct` (512 tokens) — แนะนำสำหรับข้อความข่าวลือสั้นๆ
   - **Two-Stage Retrieval:** ดึง Top-30 แล้วจัดอันดับใหม่ด้วย **Cross-Encoder Reranker** พร้อม Similarity Threshold เพื่อกัน LLM Hallucination
5. **Tier 4 — Forensic AI, Risk Fusion & Cold-Start Routing (3–12s):**
   - รัน Pixel/Frequency Deepfake Detector และ Acoustic Voice Clone Detector
   - **Risk Fusion Engine:** รวมคะแนนทุกด่านเป็น `CRITICAL`, `HIGH`, `MEDIUM`, `SAFE`, `UNVERIFIED` (**ห้ามฟันธง 100% จากคะแนน AI Detector เพียงตัวเดียว**)
   - **Cold-Start (Human-in-the-Loop):** หากไม่พบใน DB และความมั่นใจต่ำ ให้ส่งลง `human_review_queue` จัดลำดับความสำคัญตาม `viral_velocity` (จำนวนคนส่งซ้ำ)

---

## 5. Database Schema (PostgreSQL 16 + `pgvector` + `pg_trgm`)

> **PDPA Design Note:** แยกตารางข้อมูลข่าวสาธารณะออกจากตารางข้อมูลส่วนบุคคลของผู้ใช้ (`user_profiles`, `family_links`) อย่างชัดเจน

```sql
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. ตารางหลักเก็บข้ออ้างข่าวปลอมและผลการตรวจสอบ (อิงมาตรฐาน ClaimReview)
CREATE TABLE claims (
    claim_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    canonical_title     TEXT NOT NULL,
    claim_reviewed      TEXT NOT NULL,
    verdict             VARCHAR(20) NOT NULL,   -- FALSE, DISTORTED, UNVERIFIED, TRUE, AI_GENERATED
    rating_score        SMALLINT CHECK (rating_score BETWEEN 1 AND 5),
    misinfo_category    VARCHAR(50),            -- HEALTH, FINANCE, GOVERNMENT, DISASTER, AI_CLONE
    threat_level        VARCHAR(15),            -- CRITICAL, HIGH, MEDIUM, LOW, SAFE
    verifying_agency    VARCHAR(150),
    official_source_url TEXT,
    embedding           halfvec(1024),          -- BAAI/bge-m3 or mE5-large
    published_at        TIMESTAMPTZ,
    valid_until         TIMESTAMPTZ,            -- TTL
    status_version      INT DEFAULT 1,
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ตารางคำอธิบายหลายระดับตามกลุ่มเป้าหมาย (Multi-Audience UX)
CREATE TABLE claim_audience_variants (
    variant_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    claim_id            UUID REFERENCES claims(claim_id) ON DELETE CASCADE,
    target_group        VARCHAR(20) NOT NULL,   -- ELDERLY, KIDS, GENERAL
    short_alert_text    TEXT NOT NULL,          -- อ่านจบใน 10 วินาที
    action_checklist    JSONB,                  -- ["ห้ามโอนเงิน", "โทรเช็กเบอร์เดิมลูกหลาน"]
    tts_script          TEXT,                   -- บทพูดภาษาเป็นธรรมชาติ (0.85x-0.90x)
    tts_audio_url       TEXT,                   -- HTTPS .m4a (AAC) บน Public CDN
    tts_duration_ms     INT                     -- ความยาวเสียงหน่วยมิลลิวินาทีสำหรับ LINE Audio API
);

-- 3. ตารางลายนิ้วมือสื่อ (Server-Side Only)
CREATE TABLE media_fingerprints (
    media_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    claim_id            UUID REFERENCES claims(claim_id) ON DELETE CASCADE,
    media_type          VARCHAR(15) NOT NULL,   -- IMAGE, VIDEO_KEYFRAME, AUDIO
    sha256_hash         CHAR(64),
    pdq_hash            CHAR(64),               -- 256-bit Meta PDQ hash
    phash               VARCHAR(64),
    audio_fingerprint   TEXT,                   -- Chromaprint / Acoustic hash
    clip_embedding      halfvec(768),           -- Visual Embedding จับภาพครอป/ใส่ข้อความทับ
    original_context    TEXT,
    original_date       DATE,
    original_url        TEXT
);

-- 4. ตารางหลักฐานการพิสูจน์ที่มาสื่อ AI (Provenance & Forensics Log)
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

-- 5. ตารางความน่าเชื่อถือแหล่งที่มา (Whitelist / Blacklist)
CREATE TABLE source_reputation (
    source_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier_type     VARCHAR(20) NOT NULL,   -- DOMAIN, LINE_OA, FACEBOOK_PAGE, PHONE, BANK_ACCOUNT_HASH
    identifier_value    TEXT UNIQUE NOT NULL,
    trust_tier          VARCHAR(20) NOT NULL,   -- OFFICIAL_WHITELIST, VERIFIED_MEDIA, SUSPICIOUS, CONFIRMED_SCAM
    evidence_note       TEXT,
    reported_count      INT DEFAULT 0,
    last_verified_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 6. ตารางคิวตรวจสอบโดยมนุษย์ (Cold-Start & Viral Velocity)
CREATE TABLE human_review_queue (
    queue_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_hash        CHAR(64) UNIQUE NOT NULL,
    sample_text         TEXT,
    media_ref           TEXT,                   -- ลบอัตโนมัติหลังตรวจสอบเสร็จ/ครบ 24 ชม.
    viral_velocity      INT DEFAULT 1,          -- จำนวนผู้ใช้ที่ส่งซ้ำ
    status              VARCHAR(20) DEFAULT 'PENDING', -- PENDING, IN_REVIEW, RESOLVED
    resolved_claim_id   UUID REFERENCES claims(claim_id),
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 7. ตารางข้อมูลผู้ใช้และผูกบัญชีครอบครัว (แยกเพื่อจัดการสิทธิ์ PDPA)
CREATE TABLE user_profiles (
    user_id_hash        CHAR(64) PRIMARY KEY,
    line_user_id_enc    TEXT NOT NULL,          -- เข้ารหัสระดับแอปพลิเคชัน
    audience_mode       VARCHAR(20) DEFAULT 'GENERAL', -- ELDERLY, KIDS, GENERAL
    auto_voice          BOOLEAN DEFAULT FALSE,  -- ส่ง Audio Message คู่ Flex Message อัตโนมัติ
    consent_ai_train    BOOLEAN DEFAULT FALSE,  -- Unbundled Consent (ค่าเริ่มต้นต้องเป็น FALSE)
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE family_links (
    link_id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    elder_user_hash     CHAR(64) REFERENCES user_profiles(user_id_hash) ON DELETE CASCADE,
    guardian_user_hash  CHAR(64) REFERENCES user_profiles(user_id_hash) ON DELETE CASCADE,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (elder_user_hash, guardian_user_hash)
);

-- Indexes
CREATE INDEX idx_claims_embedding ON claims USING hnsw (embedding halfvec_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_media_clip ON media_fingerprints USING hnsw (clip_embedding halfvec_cosine_ops);
CREATE INDEX idx_claims_trgm ON claims USING gin (claim_reviewed gin_trgm_ops);
```

---

## 6. LINE Flex Message, TTS & Family Share Specification (Elderly UX)

### 6.1 Traffic Light Color Standard (High-Contrast WCAG AA/AAA)
| Signal | DB Condition | `header_bg` | `box_bg` | Header Title |
| :--- | :--- | :--- | :--- | :--- |
| **RED** | `FALSE`, `AI_GENERATED`, `CRITICAL` | `#B71C1C` | `#FFEBEE` | `🔴 อันตราย! อย่าเพิ่งเชื่อ` |
| **YELLOW** | `DISTORTED`, `UNVERIFIED`, `MEDIUM` | `#B45309` | `#FFFBEB` | `🟡 ระวัง! ยังไม่ควรส่งต่อ` |
| **GREEN** | `TRUE` & `SAFE`/`LOW` | `#1B5E20` | `#E8F5E9` | `🟢 ข่าวจริง ตรวจสอบแล้ว` |

### 6.2 UX & Technical Requirements
- **Flex Bubble Size:** ใช้ `size: "mega"`, `wrap: true`, ฟอนต์หลัก `size: "lg"` / `"xl"`, และเขียน `altText` ให้สื่อสารระดับความเสี่ยงทันที (สำหรับแจ้งเตือนหน้าจอล็อกและ Screen Reader)
- **TTS Audio Message:**
  - ใช้ **LINE Native Audio Message** (ไม่เปิดเบราว์เซอร์)
  - บังคับไฟล์นามสกุล **`.m4a` (AAC)** ผ่าน HTTPS พร้อมระบุ `duration` เป็นมิลลิวินาที
  - ความเร็วเสียงพูด `0.85x – 0.90x`
  - รองรับทั้ง **Postback (`action=play_tts`)** และ **Zero-Tap (`auto_voice=true`)** โดยส่ง `[Flex Message, Audio Message]` พร้อมกันใน Reply API ครั้งเดียว (รองรับสูงสุด 5 messages/reply)
- **Family Share (2 Modes):**
  - **Mode A (No Family Link):** ปุ่ม `uri` เปิด LIFF เรียก `liff.shareTargetPicker()` ให้ผู้สูงอายุจิ้มชื่อลูกหลานเพื่อส่งการ์ด
  - **Mode B (Has Family Link):** ปุ่ม `postback` (`action=notify_family&claim_id=...`) ยิง Push Message แจ้งเตือน `guardian_user_hash` ในปุ่มเดียว

---

## 7. Legal & PDPA Compliance Checklist (PDPC AI Guidelines v1.0, Nov 2026)

1. **AI Transparency:** แจ้งผู้ใช้ตั้งแต่ข้อความต้อนรับแรก (Greeting Message) ว่ากำลังสนทนากับระบบตรวจสอบอัตโนมัติ (AI) พร้อมขอบเขตความแม่นยำ
2. **Prompts & Embeddings as Personal Data:** ถือว่าข้อความที่ผู้ใช้ส่งมา, Log แชท และ Vector Embeddings ที่เชื่อมโยงถึงตัวบุคคลได้ เป็นข้อมูลส่วนบุคคลตาม PDPA
3. **PII Redaction Before External API:** ต้องลบ/เบลอชื่อ-สกุล เลขบัตรประชาชน เบอร์โทร สลิปโอนเงิน และใบหน้าบุคคลทั่วไป ก่อนส่งไฟล์ไปยัง Third-party AI API นอกประเทศ (PDPA ม. 28–29)
4. **Storage Limitation (24h Auto-Delete):** ไฟล์ภาพ/คลิป/เสียงดิบจากผู้ใช้ต้องเก็บใน Private Bucket แบบเข้ารหัสและตั้ง **Lifecycle Auto-Delete ภายใน 24 ชั่วโมง** เก็บเฉพาะ Hash ที่ไม่ระบุตัวตน
5. **Unbundled Consent:** ห้ามติ๊กถูกความยินยอมล่วงหน้า หากต้องการนำข้อมูลไปเทรนโมเดลต่อต้องขอความยินยอมแยกต่างหากและถอนได้ง่าย

---

## 8. Recommended Tech Stack & Implementation Roadmap

### Tech Stack (MVP vs Production)
| Component | MVP (Low Cost / Fast Build) | Production (High Scale / PDPA Strict) |
| :--- | :--- | :--- |
| **Backend & Webhook** | Python FastAPI (Cloud Run / VPS) | FastAPI / NestJS on Kubernetes (Auto-scale) |
| **Queue & Cache** | Redis + Celery / BullMQ (Single Node) | Managed Redis Cluster (Separate Queue & Cache) |
| **Database** | Supabase / PostgreSQL 16 + `pgvector` | Managed PostgreSQL 16 + Read Replica + PgBouncer |
| **Embedding & Rerank** | `BAAI/bge-m3` (Self-host / API) | Self-hosted `BAAI/bge-m3` + Cross-Encoder in Thailand |
| **Storage & TTS** | Cloudflare R2 + Edge/Cloud TTS | AWS S3 / GCS (SEA Region) + CDN + Pre-cached `.m4a` |
| **Web / LIFF** | Next.js / React + Tailwind CSS + LIFF SDK | Next.js + LIFF SDK + Guardian Dashboard |

### Suggested Implementation Phases for AI Coding Agent
- **Phase 1 (Core Infra & DB):** Setup Docker Compose (PostgreSQL 16 + `pgvector`, Redis, FastAPI), รัน SQL Schema Migration และสร้าง Ingestion Script ดึงข้อมูลจาก Google Fact Check API + AFNC พร้อมสร้าง `BAAI/bge-m3` embeddings
- **Phase 2 (LINE Webhook & Fast Text):** สร้าง FastAPI Webhook (HMAC Verify, Loading Animation, Redis Queue) และ Worker `q:fast_text` (Tier 0 Reputation + Tier 3 Hybrid RAG) พร้อม Response Composer ส่ง Flex Message 3 สี
- **Phase 3 (Media Forensics & TTS):** เพิ่ม Worker `q:media_forensics` (PII Redaction, C2PA, Meta PDQ, CLIP, Thai OCR/STT, Deepfake Scoring) และระบบสร้าง/แคชไฟล์เสียง `.m4a` สำหรับ LINE Audio API
- **Phase 4 (LIFF & Family Dashboard):** พัฒนาหน้าเว็บ LIFF สำหรับ `shareTargetPicker`, หน้าดูหลักฐานเทียบภาพต้นฉบับ (`mode=evidence`) และหน้าผูกบัญชีครอบครัว (`family_links`)