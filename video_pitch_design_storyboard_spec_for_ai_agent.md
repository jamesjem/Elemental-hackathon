# Video Production & Storyboard Specification (AI Agent Spec)

> **Target Consumer:** AI Video / Scriptwriting / Storyboard / Motion Graphics Agents.
> **Project:** Fake News, Deepfake & AI Media Verification Platform (Web-First + LINE LIFF).
> **Format:** 16:9 Landscape (`1920x1080`, 30fps/60fps), Dramatic Cinematic Pitch Video.
> **Total Duration:** `02:50` (170 seconds; hard cap <= `03:00`).

---

## 1. Global Visual & Audio Direction

* **Color Story (Two-Act Contrast):**
  * **Act I — Problem (`00:00 – 01:15`):** Cold, desaturated blue/slate shadows (`#0F172A`, `#1E293B`), high contrast, harsh blue phone-screen key light. Conveys isolation, confusion, and danger.
  * **Act II — Solution (`01:15 – 02:50`):** Warm, bright natural lighting (`#FFFBEB`, `#F8FAFC`), crisp UI accents matching the Traffic Light Design System (`#B71C1C` Red, `#1565C0` Blue, `#2E7D32` Green). Conveys relief, clarity, and family connection.
* **Pacing & Editing Rules:**
  * **Show, Don't Tell:** Never insert a talking-head summary after emotional interviews (Scene 4 MUST be a 5-second visual/audio turning point, not a verbal recap).
  * **Dynamic Silence:** Use a hard 1–2 second **Silence Drop** at `01:10` to maximize emotional impact before the product reveal.
  * **UI Clarity:** Never rely on raw camera shots of phone screens; composite clean 1080p screen recordings into device frames alongside real-hand B-roll.
  * **Subtitles:** Burn-in high-contrast Thai subtitles (bold sans-serif, bottom-center safe zone) across all spoken scenes.

---

## 2. Timecoded Scene-by-Scene Specification

```json
{
  "video_title": "Fake News & Deepfake Verification Bot - Cinematic Pitch",
  "duration_sec": 170,
  "aspect_ratio": "16:9",
  "scenes": [
    {
      "id": "scene_1",
      "name": "The Hook",
      "timecode": "00:00 - 00:20",
      "emotion": "Tense, urgent, disorienting",
      "color_palette": "Dark dim room, cold blue screen glow",
      "visuals": [
        "Close-up of an elderly person's hands holding a smartphone in a dimly lit room.",
        "Fast montage of Thai scam news headlines, Deepfake video call clips, and forwarded LINE hoax messages with digital glitch transitions.",
        "Optional hook: 3s fake family voice call asking for money -> glitch reveals AI waveform overlay with text: 'เสียงนี้... ไม่ใช่ลูกของคุณ'"
      ],
      "audio_sfx": "Rapid LINE notification pings layered with low heartbeat pulse, overlapping TV news audio, building cinematic riser.",
      "voiceover_or_text": "No narrator VO. On-screen text & news audio drive the hook."
    },
    {
      "id": "scene_2",
      "name": "The Reality",
      "timecode": "00:20 - 00:40",
      "emotion": "Serious, stark, authoritative",
      "color_palette": "Moody cool key light with subtle rim light",
      "visuals": [
        "Medium close-up of presenter delivering lines calmly to camera, intercut with B-roll of people scrolling phones.",
        "Kinetic typography highlighting 1-2 high-impact Thai cyber-scam loss statistics."
      ],
      "audio_sfx": "Dark ambient cello drone, subtle low-end boom/hit on each statistic.",
      "voiceover_or_text": "ความเสียหายหลักหมื่นล้าน ไม่ได้เกิดจากความประมาทอย่างเดียว... แต่วันนี้ AI ทำให้ภาพ เสียง และข่าวปลอม แยกไม่ออกด้วยตาเปล่า และยิ่งถูกส่งต่อในแอปแชท หลักฐานต้นตอทั้งหมดก็หายไปในพริบตา"
    },
    {
      "id": "scene_2_5_and_3",
      "name": "The Voices (Social Transition + Real Interviews)",
      "timecode": "00:40 - 01:10",
      "emotion": "Empathetic, vulnerable, grounded",
      "color_palette": "Natural documentary lighting, slightly muted",
      "visuals": [
        "00:40-00:45: Fast screen scroll of real social media comments complaining about AI fakes, whip-pan/speed-ramp into live interviews.",
        "00:45-01:10: Documentary-style off-axis framing (rule of thirds) cutting between 3 interviewees (elderly, youth, family guardian), 4-6s per soundbite."
      ],
      "audio_sfx": "Swipe/scroll SFX during transition -> hard cut heavy music -> soft sparse piano under clean interview dialogue.",
      "voiceover_or_text": [
        "Elderly: 'บางทีก็สงสัยนะ แต่ไม่กล้าส่งไปถามลูก กลัวลูกทำงานยุ่ง'",
        "Youth: 'คลิป AI เดี๋ยวนี้มันเนียนมาก กว่าจะรู้ว่าปลอมก็แชร์ไปแล้ว'",
        "Guardian: 'เราอยู่ข้างๆ พ่อแม่ตลอดเวลาไม่ได้ กลัววันหนึ่งท่านเผลอกดลิงก์'"
      ]
    },
    {
      "id": "scene_4",
      "name": "The Turning Point",
      "timecode": "01:10 - 01:15",
      "emotion": "Suspenseful pause -> clarity",
      "color_palette": "Slow-motion fade to pure black (#000000) with crisp white text",
      "visuals": [
        "Slow-motion close-up of elderly finger hovering milliseconds above a suspicious phishing link -> freeze frame -> cut to black screen with centered white text."
      ],
      "audio_sfx": "SILENCE DROP (complete music cutoff for 1.5s) + single deep resonant bass hit.",
      "voiceover_or_text": "ปัญหาไม่ใช่ว่าเขาไม่ระวัง... แต่ยังไม่มีเครื่องมือที่ง่ายพอจะปกป้องเขาได้ในวินาทีนั้น"
    },
    {
      "id": "scene_5",
      "name": "The Hero Reveal & Demo",
      "timecode": "01:15 - 02:05",
      "emotion": "Hopeful, empowering, technically credible",
      "color_palette": "Bright, warm, high-clarity UI accents (#1565C0, #B71C1C, #2E7D32)",
      "visuals": [
        "01:15-01:25: Lighting shifts warm. Reveal project logo + friendly owl detective mascot.",
        "01:25-01:50: Split-screen / floating crisp UI mockup next to real hand tapping phone: (1) Tap oversized LINE Rich Menu -> LIFF opens full-screen, (2) Upload image/clip/text, (3) Traffic Light RED alert appears with large Thai text + tap TTS audio + tap green 'ส่งให้ลูกหลานช่วยดูใน LINE' button.",
        "01:50-02:05: Fast, clean motion graphic showing the 4-tier verification engine (AFNC/Cofact DB -> C2PA/SynthID Watermark -> Perceptual Media Hash -> Hybrid RAG)."
      ],
      "audio_sfx": "Uplifting cinematic score (piano + strings + light modern pulse). Include 3 seconds of actual Thai TTS bot audio reading the warning.",
      "voiceover_or_text": "Highlight 3-tap simplicity for elderly/kids paired with real 4-tier AI & fact-check engineering underneath."
    },
    {
      "id": "scene_6",
      "name": "Real Validation",
      "timecode": "02:05 - 02:30",
      "emotion": "Warm, authentic relief, proof of usability",
      "color_palette": "Warm natural daylight",
      "visuals": [
        "Same elderly user from Scene 3 tapping the app independently and smiling with relief.",
        "Cutaway to guardian receiving the Traffic Light Flex Card in LINE and nodding/calling home."
      ],
      "audio_sfx": "Warm supportive underscore below clear interview audio.",
      "voiceover_or_text": [
        "Elderly (specific feature praise): 'ดีนะ กดแค่ปุ่มเดียว ตัวหนังสือใหญ่ ป้าไม่ต้องใส่แว่นเพ่ง แล้วมีเสียงพูดบอกด้วย'",
        "Youth (specific feature praise): 'ชอบตรงมันชี้จุดให้ดูเลยว่าภาพ AI โป๊ะตรงไหน'"
      ]
    },
    {
      "id": "scene_7",
      "name": "The Finale",
      "timecode": "02:30 - 02:50",
      "emotion": "Inspiring, memorable, decisive",
      "color_palette": "Warm golden indoor light -> clean branded end slate",
      "visuals": [
        "Visual callback to Scene 1: elderly hands holding phone, now in a bright warm room showing the Traffic Light verdict, camera pulls back to reveal smiling family.",
        "End Slate: Project Logo, Owl Detective Mascot, Team Name, and scannable LINE OA / Demo QR Code."
      ],
      "audio_sfx": "Cinematic swell to emotional peak -> clean resolving piano note on logo.",
      "voiceover_or_text": "เพราะเทคโนโลยีที่แท้จริง ไม่ควรทิ้งใครไว้ข้างหลัง — เราสร้าง [ชื่อโปรเจกต์] เพื่อให้ทุกบ้านมีเกราะป้องกันข่าวปลอมและสื่อ AI ที่ใช้งานง่ายที่สุด แค่ปลายนิ้วใน LINE"
    }
  ]
}
```

---

## 3. Asset & Deliverable Requirements for Production

1. **Screen Recordings (1080p, 60fps):**
   * `demo_richmenu_to_liff.mp4`: Tapping the 3-button LINE Rich Menu into the full-screen LIFF Home.
   * `demo_verdict_elderly.mp4`: Traffic Light RED verdict screen + tapping HTML5 TTS audio + `liff.shareTargetPicker()` flow.
   * `demo_kids_detective.mp4` (optional 3s insert): Interactive AI clue card tap.
2. **Motion Graphic Cards (Transparent Alpha / 1080p):**
   * 1–2 Kinetic Stat Overlays (Scene 2).
   * 4-Tier Verification Pipeline Diagram (Scene 5).
   * Branded End Slate with QR Code (Scene 7).
3. **Audio Tracks:**
   * Clean lapel/close-mic interview recordings (Scene 3 & Scene 6) with noise reduction.
   * Actual Thai TTS `.mp3`/`.m4a` sample clip (3 seconds, `0.85x` speed) for Scene 5.