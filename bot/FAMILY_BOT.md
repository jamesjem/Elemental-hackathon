# ควิซรายวัน + บอทครอบครัว

## ผู้สูงอายุ (บอทเช็กก่อนส่ง ตัวเดิม)
- `ควิซรายวัน` / `สมัครควิซ` / `เปิดควิซ`: รับคำถาม 1 ข้อทุกวัน 8 โมงเช้า (ในกลุ่มต้องแท็ก `@เช็กก่อนส่ง ควิซรายวัน`)
- `ยกเลิกควิซ`: หยุดส่ง
- `ควิซ` / `ขอควิซ`: ขอคำถามวันนี้ทันที (ตอบกลับฟรี ไม่กินโควตา ใช้ตอนเดโมได้)
- `ลิงก์ครอบครัว` / `เชื่อมลูกหลาน`: ได้รหัส 6 หลัก (ใช้ได้ 24 ชม.) ไว้ให้ลูกหลาน

คำถามวนเป็น รูป/คลิป → ข้อความหลอก → ข่าว ไม่ซ้ำ (รูปและข้อความหมดแล้วจะใช้ข่าว AFNC แทน)

## ลูกหลาน (บอทครอบครัว ตัวที่ 2)
- พิมพ์รหัส 6 หลัก: เชื่อมกับผู้ใหญ่ ได้ลิงก์หน้าสถิติ
- `สรุปวันนี้`, `สรุปสัปดาห์`, `สถิติ`, `ยกเลิกครอบครัว`
- ทันทีที่ท่านตอบควิซ: ผลถูก/ผิด + วิธีช่วย (1 push ต่อลูกหลาน 1 คน)
- 2 ทุ่ม: เตือนเฉพาะวันที่ท่านยังไม่เล่น (ถ้าไม่เล่นเลย 7 วัน จะไม่ส่ง เพื่อประหยัดโควตา)
- วันอาทิตย์: สรุปสัปดาห์ + ประเมิน + คำแนะนำ
- ผู้ใหญ่ขอรหัสแล้วกดปุ่ม “ส่งให้ลูกหลาน” ครั้งเดียว ลูกหลานกดลิงก์แล้วกดส่ง (รหัสพิมพ์ไว้ให้แล้ว)

## ตั้งค่า (ทำเองครั้งเดียว)
1. LINE Developers → provider เดียวกับบอทตัวแรก (แนะนำ) → Create a Messaging API channel ชื่อเช่น "เช็กก่อนส่ง ครอบครัว"
2. Messaging API tab:
   - Webhook URL: `https://check-before-send-bot.checkbot-2569.workers.dev/family` → Use webhook: เปิด
   - ออก Channel access token (long-lived)
3. LINE Official Account Manager ของบอทใหม่: ปิด Auto-reply และ Greeting message
4. ใส่ secret ใน terminal ของตัวเอง (อย่าวางใน chat):
   ```
   cd bot
   npx wrangler secret put FAMILY_CHANNEL_SECRET
   npx wrangler secret put FAMILY_CHANNEL_ACCESS_TOKEN
   npx wrangler secret put ADMIN_KEY
   ```
   ADMIN_KEY = รหัสยาว ๆ อะไรก็ได้ ไว้กดส่งควิซเองตอนเดโม
5. ใส่ `FAMILY_ADD_URL` ใน `wrangler.toml` (ตั้งแล้ว: `@934jyzbo`) เป็นลิงก์เพิ่มเพื่อนบอทใหม่ เช่น `https://line.me/R/ti/p/@123abcde`
6. สร้างตาราง: `npx wrangler d1 migrations apply check-before-send-feedback --remote`
7. Deploy: `npx wrangler deploy` (cron 08:00 และ 20:00 เวลาไทยจะเริ่มทำงานเอง)
8. เมนูด้านล่างแชต: `curl -X POST -H "x-admin-key: <ADMIN_KEY>" ".../api/richmenu?bot=family"` (ดู `richmenu/README.md`)

ถ้ายังไม่ใส่ secret ของบอทครอบครัว `/family` จะตอบ 200 เฉย ๆ บอทตัวแรกทำงานปกติ

## กดส่งเองตอนเดโม
```
curl -X POST -H "x-admin-key: <ADMIN_KEY>" "https://check-before-send-bot.checkbot-2569.workers.dev/api/quiz/run?job=morning"
```
`job=morning` ส่งคำถามวันนี้ให้ทุกแชตที่สมัคร, `job=evening` ส่งผลรายวันให้ลูกหลาน, `job=weekly` ส่งสรุปสัปดาห์ ไม่มี ADMIN_KEY = 404

## โควตา LINE
แพ็กเกจฟรีในไทย ≈ 300 ข้อความ push ต่อเดือนต่อบอท ส่งเข้ากลุ่มนับตามจำนวนสมาชิก (กลุ่ม 10 คน = 10)
1 คนสมัคร 1 เดือน ≈ 30 ข้อความ ตอบกลับ (reply) ฟรีไม่นับ บอทครอบครัวมีโควตาแยกของมันเอง

## API หน้าสถิติ
`GET /api/family?t=<token>` → `{ ok, elder, since, total, streak, days[28], byType, recent[≤14], advice }`, token ผิด = 404 `{ ok: false }`

## ข้อมูลที่เก็บ (D1, migrations/0004)
`quiz_subs` (แชตที่สมัคร), `quiz_days` (คำถามของแต่ละวัน), `quiz_answers` (ใครตอบข้อไหน ถูกไหม), `family_codes`, `family_links` (ผู้ใหญ่ ↔ ลูกหลาน + ชื่อที่แสดงใน LINE) ไม่เก็บข้อความที่ส่งมาตรวจ
