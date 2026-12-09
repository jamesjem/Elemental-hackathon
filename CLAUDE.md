# เช็กก่อนส่ง (Check Before Send)

High-school Thai hackathon project, due about 2026-12-10. A scam and fake-news checker for older Thai users, with three parts: a web app, a LINE LIFF version of it, and a LINE bot. Claude acts as the team's mentor.

## How to talk to the user
- Answer in Thai, with simple words and short points.
- Don't end with "want me to…?" style lines.

## Layout
- `web/`: Vite + React app.
  - `src/lib/` holds the shared logic, which the bot also imports:
    - `rules.js`: Thai scam rules
    - `links.js`: link checks (fake brand domains, odd TLDs, shorteners, domain age via RDAP)
    - `check.js`, `verdict.js`: combine results into a red/orange/grey/green verdict
    - `sources.js`: fact-check sources
    - `ai.js`, `aiClient.js`: the "AI ช่วยอ่าน" verdict
    - `lessons.js`, `glossary.js` (20 words, "คำศัพท์" tab), `quiz.js` (50 questions, 5 random per round), `tips.js`: content for the "รู้ทัน AI" learn page
    - `speech.js`: Thai read-aloud
    - `share.js`: LINE share
  - Screens are in `src/components/`. The learn tab opens with `?tab=learn`. Text in `?text=`/`?url=`/`?title=` (Android share menu, PWA share target) is checked right away.
- `bot/`: Cloudflare Worker that serves as the LINE webhook.
  - `src/index.js`: routes requests
  - `line.js`: LINE API calls
  - `messages.js`: reply texts
  - `analyze.js`: `/api/analyze`, called by the web app (CORS allows jamesjem.github.io; rate limit `AI_LIMIT` is 15 per minute per IP)
  - `ocr.js`: reads text from images
  - `genai.js`: "made by AI?" (`genai`) and face-swap (`deepfake`) scores from Sightengine in one call; the free plan includes both (2,000/month, 500/day); also served to the web at `/api/image`. Only a score ≥ 0.9 is shown; never shown as "real".
  - `feedback.js`: 👍/👎 quick reply under every LINE result, "ความเห็น …" typed comments, and the web's `/api/feedback` (FeedbackCard on the result screen: 👍/👎 with a comment box always under them). Saved in D1 (`DB`, table in `bot/migrations/`): verdict colour, vote, comment only; never the checked text or user id. Read the latest 50 with `cd bot && npm run feedback`.
  - `visits.js`: `/api/visit`, one row per web app open (time, page, LINE or web, random visitor id from the `cbs_vid` cookie made in `aiClient.js`). Table `visits` (migration 0003). No IP, no LINE id, no text. Read it with `cd bot && npm run usage` (people per day, Thai time) or `npm run usage:hours`.
  - `commands.js`: short requests ("ขอเว็บแอปหน่อย", "รู้ทัน AI", "ฝึกจับโกง", "แอปเตือนเว็บหลอก", "วิธีใช้") get a link instead of a check, also when tagged in groups. Only when nothing but filler words is left, so forwarded scams that mention an app are still checked. The AI also returns `to_bot`; a short message with no rule hits and low risk that the AI marks `to_bot` gets the how-to.
  - `factcheck.js`: our own index of ~21,500 AFNC + Cofact fact-checks in D1 (FTS5 table `factchecks`, migration 0002). Full-text search → bge-m3 re-rank (≥ 0.6) → Llama judge keeps only the SAME claim. Used by the bot and by the web via `/api/factcheck`; results go first in `searchAll`. Refresh: `cd bot && node scripts/fetch-afnc.mjs && node scripts/fetch-cofact.mjs && node scripts/build-factchecks.mjs && npx wrangler d1 execute check-before-send-feedback --remote --file data/factchecks.sql -y` (each load writes ~45k rows; the D1 free plan allows 100k writes/day). `bot/data/` is git-ignored. Check with `node scripts/eval-factchecks.mjs --final`.
  - AFNC puts its verdict in post tags (#ข่าวปลอม 11, #ข่าวบิดเบือน 374, #ข่าวจริง 35), not the headline: `afncVerdict(title, tags)`.
- `web/src/lib/imageMeta.js`: reads AI labels in the picture/video file itself (C2PA/IPTC, EXIF, PNG text) on the phone, before asking Sightengine. `videoFrames.js` takes 3 frames from a clip to send instead (the bot cannot do video; it links to `?tab=media`).
  - It uses Workers AI models: Llama 4 Scout for reading and Whisper for voice messages. Whisper is weak on Thai, so transcripts are filtered.
  - 1:1 chats: the bot answers every message.
  - Group chats: the bot answers only when @mentioned.
- `android/`: prototype Android app (Java, no libraries). An accessibility service reads the address bar of Chrome/Samsung/Firefox/Edge and the links on screen in LINE, and pops a warning for fake-brand, short, IP or odd-TLD links. Tapping opens the web app with `?text=`. `sync-links.mjs` copies the lists from `links.js` into `assets/links.json` on every build. Demo only: needs "Allow restricted settings" when sideloaded, and is not meant for the Play Store. See `android/README.md`. Download page for users: `web/public/android.html` (linked from the home screen); after rebuilding the app, copy `app-debug.apk` to `web/public/checkb4send-watch.apk`.
- Daily quiz + family bot (`bot/FAMILY_BOT.md`): `dailyQuiz.js`/`quiz.js` send one question at 08:00 Thai to subscribed chats ("ควิซรายวัน"; "ควิซ" plays now; ควิช/ควิส spellings accepted). "ลิงก์ครอบครัว" gives a 6-digit code; a child types it in the second LINE channel (`/family`, `familyBot.js`, add link `@934jyzbo`) and gets the 20:00 log, the Sunday summary and a stats page (`/api/family`; one link shows every elder the child follows as dashboard cards). Tables in migration 0004. Fire jobs by hand: `POST /api/quiz/run?job=morning|evening|weekly` with header `x-admin-key` (secret `ADMIN_KEY`). Free plan: ~300 pushes/month.
- Answers explain themselves, same texts on web and LINE (kept in `web/src/lib`): check result = ทำไม / ตอนนี้ต้องทำอย่างไร / แหล่งที่มา (`basisLines`) / `DISCLAIMER` (verdict.js); quiz answer = ทำไม / สรุป (`lessonFor`) / ที่มา (`quizSource`) (quiz.js).
- Rich menus (`bot/richmenu/README.md`): set by the bot itself with `POST /api/richmenu?bot=family|main` + `x-admin-key`; this overrides any OA Manager menu. Buttons in `bot/src/richmenu.js`; pictures `web/public/richmenu/<bot>.png` drawn by `node bot/richmenu/render.mjs` (needs playwright). family = สรุปวันนี้ · หน้าสถิติ · วิธีใช้; main = วิธีใช้ · รู้ทัน AI · เปิดแอป · ควิซวันนี้ · รับควิซทุกเช้า · ให้ลูกหลานดูผล. Old OA Manager picture: `bot/richmenu/richmenu.png`.
- Root `.md` spec files: the original product specs. `asdasd.html` and `securityai-aether.html`: teammate uploads; the Aether style comes from the latter.

## Commands
- Web: `cd web && npm run dev | build | test`
- Bot: `cd bot && npm run dev | deploy | test | feedback` (deploy uses wrangler; feedback shows the latest 50 votes and comments)
- Accuracy for the pitch: put real messages in `web/eval/messages.csv` (label,text; label = scam/fake/normal), run `cd web && npm run eval` (or `-- --offline` for rules only). See `web/eval/README.md`. `eval/dev.csv` (72, used to tune rules) and `eval/holdout.csv` (38, never tuned on) are sample messages written by Claude, not real ones: use them as a regression check (`node eval/run.js eval/holdout.csv`), and quote only real-message results in the pitch. `eval/hard.csv` (30) holds subtle cases, also never tuned on.
- Teaching the AI: `bot/src/analyze.js` embeds each message with `@cf/baai/bge-m3` and puts the 4 most similar labelled examples (`bot/src/examples.js`, built by `node web/eval/make-examples.mjs` from `messages.csv` + `dev.csv`) into the prompt. Add real messages the bot got wrong, rebuild, deploy. Never build examples from holdout/hard.
- Tests should all pass: bot 98, web 64.

## Deploy
- **Web**: https://jamesjem.github.io/Elemental-hackathon/ (privacy.html and terms.html are on the same site).
  - GitHub Pages is in legacy mode and serves the `gh-pages` branch.
  - It does not deploy itself. Run `npm run build`, then push `web/dist` to `gh-pages`.
  - LIFF ID `2013046936-1Bz8Khr2` is set in `web/.env.production`.
- **Bot**: https://check-before-send-bot.checkbot-2569.workers.dev, deployed with `npx wrangler deploy` in `bot/`.
  - Secrets: `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN`, `FAMILY_CHANNEL_SECRET` + `FAMILY_CHANNEL_ACCESS_TOKEN` (family bot), `ADMIN_KEY` (quiz jobs, rich menus), and optional `SIGHTENGINE_USER` + `SIGHTENGINE_SECRET` (AI-image check; without them it is skipped).

## Git rules
- Code work has happened in the worktree `.claude/worktrees/fire-air-app/` (branch `worktree-fire-air-app`), pushed to `main`. Pull the main checkout to see the changes.
- Teammates upload files to `main` through the GitHub web UI, so always `git fetch` and rebase before pushing.
- Never commit these folders: `docs/`, `ether/`, `reports/`, `research_notes/`, `fire-air/`, `.wrangler/`.
- Ask before any GitHub-side merge: it puts the user's private email in the merge commit.

## Safety rules
- Never ask the user to paste secrets into chat. They set them with `npx wrangler secret put …` in their own terminal. A `!` command in chat can't answer interactive prompts, and once saved a wrong value that way.
- Don't read the Cloudflare OAuth token.
- Never send the user's personal details to outside services.

## Status (2026-12-09)
- Done:
  - Link checks
  - Aether style
  - Learn page with media
  - AI ช่วยอ่าน
  - 9 new Thai scam rules
  - Voice messages
  - Rich menu, set up by the user in OA Manager
  - Daily quiz, family bot (channel made, secrets set), richer explanations on web and LINE
- Left:
  - Run the two `/api/richmenu` commands, then test every menu button on a phone. Auto-reply must be off in OA Manager for both bots.
  - Test the family flow on a phone: ลิงก์ครอบครัว → code in the family bot → ควิซ → สรุปวันนี้ → stats page.
  - Test a voice message and web checks on a phone.
  - Team work: collect real scam messages, make pitch slides and a demo script, record a backup video.
