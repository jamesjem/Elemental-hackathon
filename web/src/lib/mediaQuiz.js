// "จริงหรือปลอม?" quiz with real pictures and clips: AI images, deepfake videos, and genuine ones.
// Files live in web/public/media/quiz/ (credits in web/public/media/quiz/CREDITS.txt).
// Shared by the web QuizScreen and the LINE daily quiz (bot/src/dailyQuiz.js), so `src` is relative to the site root.
//
// fields:
//   id     stable id, never reused ('m01'…); the bot stores it with each answer
//   kind   'image' | 'video'
//   src    file under web/public/, e.g. 'media/quiz/m01.jpg'
//   poster video only: a still frame (LINE needs one for video messages)
//   fake   true = made or changed by AI (AI image, deepfake, face swap), false = real
//   type   short Thai label shown after answering: 'ภาพ AI' | 'Deepfake' | 'ภาพจริง' | 'คลิปจริง' …
//   why    1–2 short Thai sentences: what gives it away (or why it is real)
//   credit source + licence, one line
//   q      optional: the question, when the picture needs context

export const MEDIA_QUIZ = [
  {
    id: 'm01', kind: 'image', src: 'media/ai-face.jpg', fake: true, type: 'ภาพ AI',
    why: 'หน้าคนนี้ไม่มีอยู่จริง สร้างด้วย AI ดูที่ต่างหู ขอบผม และพื้นหลังที่เบลอแปลกๆ',
    credit: 'StyleGAN2, public domain (Wikimedia Commons)',
  },
  {
    id: 'm02', kind: 'video', src: 'media/deepfake-putin.mp4', poster: 'media/deepfake-putin.jpg', fake: true, type: 'Deepfake',
    why: 'คลิปนี้เปลี่ยนหน้าด้วย AI สังเกตปากไม่ตรงเสียง และขอบหน้าที่สั่นเวลาขยับ',
    credit: 'RepresentUs, CC BY 3.0 (Wikimedia Commons)',
  },
  {
    id: 'm03', kind: 'image', src: 'media/quiz/m03.jpg', fake: false, type: 'ภาพจริง',
    q: 'ภาพน้ำท่วมนี้ถ่ายจริงไหม?',
    why: 'ภาพจริงจากน้ำท่วมใหญ่ปี 2554 คนช่วยกันขนของบริจาค มือ เสื้อชูชีพ และเงาในน้ำดูเป็นธรรมชาติ ข่าวภัยพิบัติจริงก็มี ให้ดูว่าใครเป็นคนลงภาพ',
    credit: 'Donavanik, CC BY-SA 4.0 (Wikimedia Commons)',
  },
  {
    id: 'm04', kind: 'image', src: 'media/quiz/m04.jpg', fake: true, type: 'ภาพ AI',
    q: 'ภาพข่าวไฟป่าไหม้ป้ายฮอลลีวูดนี้จริงไหม?',
    why: 'ภาพปลอมที่แชร์กันตอนไฟป่าลอสแอนเจลิสปี 2568 ป้ายจริงไม่ได้ไหม้ ดูตัวอักษรบนป้ายบิดเบี้ยวขนาดไม่เท่ากัน และไฟลุกเป็นจุดๆ ทั้งภูเขาแบบไม่สมจริง',
    credit: 'Unknown author, public domain (Wikimedia Commons)',
  },
  {
    id: 'm05', kind: 'video', src: 'media/quiz/m05.mp4', poster: 'media/quiz/m05.jpg', fake: false, type: 'คลิปจริง',
    q: 'รถไฟวิ่งผ่านกลางตลาดแบบนี้ จริงไหม?',
    why: 'ของจริง ตลาดร่มหุบที่แม่กลอง จ.สมุทรสงคราม รถไฟวิ่งผ่านแผงผักทุกวัน คลิปนี้ถ่ายปี 2554 ของจริงบางอย่างก็ดูแปลกจนน่าสงสัย ให้ดูแหล่งที่มา',
    credit: 'michael wong, CC BY 3.0 (Wikimedia Commons)',
  },
  {
    id: 'm06', kind: 'video', src: 'media/quiz/m06.mp4', poster: 'media/quiz/m06.jpg', fake: true, type: 'คลิป AI',
    why: 'คลิปนี้สร้างด้วย Sora ของ OpenAI ไม่มีใครถ่ายจริง ดูป้ายร้านข้างทาง ตัวหนังสือญี่ปุ่นหลายป้ายเป็นตัวมั่วๆ อ่านไม่เป็นคำ',
    credit: 'Sora / OpenAI, public domain (Wikimedia Commons)',
  },
  {
    id: 'm07', kind: 'image', src: 'media/quiz/m07.jpg', fake: true, type: 'ภาพ AI',
    why: 'ภาพโป๊ปใส่เสื้อขนเป็ดนี้สร้างด้วย Midjourney ปี 2566 คนเชื่อกันทั่วโลก ดูมือที่ถือขวดน้ำ นิ้วเบลอกลืนไปกับขวด',
    credit: 'Midjourney, public domain (Wikimedia Commons)',
  },
  {
    id: 'm08', kind: 'image', src: 'media/quiz/m08.jpg', fake: false, type: 'ภาพจริง',
    q: 'วัดสีขาวแบบนี้มีอยู่จริงไหม?',
    why: 'มีจริง คือวัดร่องขุ่น จ.เชียงราย ภาพถ่ายด้วยกล้องเมื่อปี 2558 ลวดลายละเอียดจนดูเหมือน AI แต่ไปเที่ยวได้จริง ภาพจริงก็ดูแปลกได้',
    credit: 'Hans-Jürgen Neubert, CC BY 4.0 (Wikimedia Commons)',
  },
  {
    id: 'm09', kind: 'video', src: 'media/quiz/m09.mp4', poster: 'media/quiz/m09.jpg', fake: true, type: 'Deepfake',
    why: 'ใช้นักแสดงพูด แล้วเอาหน้าคิม จอง อึน มาแปะด้วย AI ทำเป็นโฆษณาเตือนเรื่อง deepfake สังเกตปากขยับไม่ค่อยตรงเสียง และหน้านิ่งผิดธรรมชาติ',
    credit: 'RepresentUs, CC BY 3.0 (Wikimedia Commons)',
  },
  {
    id: 'm10', kind: 'image', src: 'media/quiz/m10.jpg', fake: false, type: 'ภาพจริง',
    q: 'ปลายักษ์ตัวนี้มีจริงไหม?',
    why: 'มีจริง คือปลาบึกแม่น้ำโขง ถ่ายด้วยมือถือที่สวนสัตว์น้ำในสิงคโปร์ เห็นรอยสะท้อนและคราบบนกระจกตู้ ตัวใหญ่จนดูไม่จริง แต่เป็นปลาจริง',
    credit: 'Cool critter channel, CC BY 4.0 (Wikimedia Commons)',
  },
  {
    id: 'm11', kind: 'image', src: 'media/quiz/m11.jpg', fake: true, type: 'ภาพ AI',
    why: 'ภาพนี้สร้างด้วย AI (Copilot) ทำมาหลอกให้คนสงสารแล้วกดไลก์กดแชร์ ป้ายเขียนว่า "วันนี้วันเกิดผม ช่วยกดไลก์" ภาพแนวนี้ไม่ต้องแชร์ต่อ',
    credit: 'Microsoft Copilot, public domain (Wikimedia Commons)',
  },
  {
    id: 'm12', kind: 'video', src: 'media/quiz/m12.mp4', poster: 'media/quiz/m12.jpg', fake: false, type: 'คลิปจริง',
    why: 'คลิปจริงร้านผัดกะเพราปลาหมึกไข่ดาวริมทาง ปี 2559 กระทะ ตะหลิว และของในกระทะขยับเป็นธรรมชาติ ไม่มีอะไรเปลี่ยนรูปไปมา',
    credit: 'Phan Rodighiero, CC BY 3.0 (Wikimedia Commons)',
  },
  {
    id: 'm13', kind: 'image', src: 'media/quiz/m13.jpg', fake: true, type: 'ภาพ AI',
    q: 'ภาพข่าวขุดเจอโครงกระดูกยักษ์นี้จริงไหม?',
    why: 'สร้างด้วย Midjourney ข่าว "ขุดเจอคนยักษ์" แชร์กันบ่อยแต่ไม่เคยมีจริง หัวกะโหลกใหญ่กว่าคนหลายเท่า และหน้าคนด้านหลังเบลอเป็นก้อน',
    credit: 'Midjourney, public domain (Wikimedia Commons)',
  },
  {
    id: 'm14', kind: 'video', src: 'media/quiz/m14.mp4', poster: 'media/quiz/m14.jpg', fake: true, type: 'คลิป AI',
    why: 'คลิปนกเงือกนี้สร้างด้วย Sora ไม่มีใครถ่ายจริง ดูนกตัวขวา หัวและปากค่อยๆ เปลี่ยนรูป ท้ายคลิปหัวนกตัวกลางบิดเบี้ยว',
    credit: 'Sora / OpenAI, public domain (Wikimedia Commons)',
  },
  {
    id: 'm15', kind: 'image', src: 'media/quiz/m15.jpg', fake: false, type: 'ภาพจริง',
    why: 'ภาพจริง พ่อค้าอาหารนอนพักในร้านที่กรุงเทพฯ ถ่ายด้วยกล้องปี 2558 ข้าวของรกๆ ในร้านละเอียดและสมเหตุสมผล ภาพขาวดำดูแปลกตาได้แต่ไม่ได้แปลว่าปลอม',
    credit: 'Krzysztof Golik, CC BY-SA 4.0 (Wikimedia Commons)',
  },
  {
    id: 'm16', kind: 'image', src: 'media/quiz/m16.jpg', fake: true, type: 'ภาพ AI',
    why: 'ผู้หญิงคนนี้ไม่มีอยู่จริง สร้างด้วย AI ดูป้ายสีน้ำเงินมุมขวาบน ตัวหนังสืออ่านไม่ออก และกล่องบนชั้นไม่มียี่ห้อจริง',
    credit: 'Benlisquare, public domain (Wikimedia Commons)',
  },
  {
    id: 'm17', kind: 'video', src: 'media/quiz/m17.mp4', poster: 'media/quiz/m17.jpg', fake: false, type: 'คลิปจริง',
    why: 'คลิปจริงตุ๊กตุ๊กที่เชียงใหม่ ปี 2556 ทะเบียนรถอ่านออก รถคันอื่นและคนขี่มอเตอร์ไซค์ขยับเป็นธรรมชาติ',
    credit: 'Amada44, CC BY-SA 4.0 (Wikimedia Commons)',
  },
  {
    id: 'm18', kind: 'video', src: 'media/sora-police.mp4', poster: 'media/sora-police.jpg', fake: true, type: 'คลิป AI',
    q: 'คลิปกล้องติดตัวตำรวจนี้จริงไหม?',
    why: 'คลิปปลอมสร้างด้วย Sora ดูเวลาที่มุมบน ตัวเลขกระโดดถอยหลัง มีลายน้ำ Sora และคนลอยขึ้นไปกับโดรน',
    credit: 'OpenAI Sora, public domain (Wikimedia Commons)',
  },
  {
    id: 'm19', kind: 'image', src: 'media/quiz/m19.jpg', fake: false, type: 'ภาพจริง',
    why: 'ภาพจริง ศูนย์พักพิงผู้ประสบภัยน้ำท่วมที่สนามราชมังคลาฯ ต.ค. 2554 ถ่ายโดยช่างภาพทหารสหรัฐฯ ข้าวของวางเกะกะไม่เป็นระเบียบแบบของจริง',
    credit: 'U.S. Marine Corps, Cpl. Robert J. Maurer, public domain (Wikimedia Commons)',
  },
  {
    id: 'm20', kind: 'image', src: 'media/quiz/m20.jpg', fake: true, type: 'ภาพ AI',
    q: 'ภาพแกงปลานี้ถ่ายจริงไหม?',
    why: 'สร้างด้วย ChatGPT สวยเนียนเหมือนรูปโฆษณา แต่ปลาทุกตัวหน้าตาเหมือนกันเกินไป และหางปลาตัวบนยื่นเลยขอบชาม ร้านที่ใช้รูปแบบนี้อาจได้ของไม่ตรงปก',
    credit: 'ChatGPT, public domain (Wikimedia Commons)',
  },
  {
    id: 'm21', kind: 'video', src: 'media/quiz/m21.mp4', poster: 'media/quiz/m21.jpg', fake: false, type: 'คลิปจริง',
    q: 'คลิปน้ำป่านี้จริงไหม?',
    why: 'คลิปจริงถ่ายด้วยมือถือที่ประเทศไนจีเรีย ปี 2566 แต่ระวัง คลิปจริงมักถูกเอามาอ้างว่าเกิดที่บ้านเรา ให้ถามว่าที่ไหน เมื่อไร',
    credit: 'YusufuAM, CC0 (Wikimedia Commons)',
  },
  {
    id: 'm22', kind: 'video', src: 'media/quiz/m22.mp4', poster: 'media/quiz/m22.jpg', fake: true, type: 'คลิป AI',
    why: 'คนนี้ไม่มีอยู่จริง คลิปสร้างด้วย Veo 3 ของ Google มีคำว่า Veo จางๆ ที่มุมขวาล่าง แสงและหน้าเนียนสวยเหมือนโฆษณาทุกช็อต',
    credit: 'VulcanSphere (Google Veo 3), public domain (Wikimedia Commons)',
  },
  {
    id: 'm24', kind: 'image', src: 'media/quiz/m24.jpg', fake: true, type: 'ภาพ AI',
    q: 'ภาพตำรวจจับทรัมป์นี้จริงไหม?',
    why: 'สร้างด้วย Midjourney ปี 2566 ไม่เคยเกิดขึ้นจริง ดูมือที่ยื่นมาจับ มีหลายมือจนไม่รู้ว่าเป็นของใคร และตัวหนังสือบนตราตำรวจอ่านไม่ออก',
    credit: 'Midjourney, prompted by Eliot Higgins, public domain (Wikimedia Commons)',
  },
  {
    id: 'm25', kind: 'video', src: 'media/quiz/m25.mp4', poster: 'media/quiz/m25.jpg', fake: false, type: 'คลิปจริง',
    why: 'คลิปจริงตลาดน้ำดำเนินสะดวก จ.ราชบุรี ปี 2566 ถ่ายจากบนเรือ ภาพสั่นตามเรือ น้ำ เงา และคนพายเรือขยับเป็นธรรมชาติ',
    credit: 'ProtoplasmaKid, CC BY-SA 4.0 (Wikimedia Commons)',
  },
  {
    id: 'm26', kind: 'video', src: 'media/quiz/m26.mp4', poster: 'media/quiz/m26.jpg', fake: true, type: 'คลิป AI',
    why: 'สร้างด้วย Sora ตั้งใจทำสะพานรถไฟดังในสกอตแลนด์ แต่ AI ใส่รางรถไฟเพิ่มมาอีกเส้น ของจริงมีรางเดียว ของที่ AI ทำมักผิดรายละเอียดแบบนี้',
    credit: 'Sora / OpenAI, public domain (Wikimedia Commons)',
  },
  {
    id: 'm27', kind: 'image', src: 'media/quiz/m27.jpg', fake: false, type: 'ภาพจริง',
    why: 'ภาพจริง ร้านอาหารริมทางวันฝนตกในกรุงเทพฯ ปี 2561 ร่ม เสื้อกันฝน พื้นเปียก และคนเดินดูเป็นธรรมชาติ ไม่มีอะไรสวยเนียนเกินจริง',
    credit: 'Blemished Paradise, CC BY-SA 2.0 (Wikimedia Commons)',
  },
  {
    id: 'm28', kind: 'image', src: 'media/quiz/m28.jpg', fake: true, type: 'ภาพ AI',
    q: 'ภาพเก่านี้ถ่ายจริงไหม?',
    why: 'ไม่ใช่ภาพเก่าจริง สร้างด้วย Midjourney ดูป้ายทะเบียนรถ ตัวอักษรเพี้ยนอ่านไม่ได้ AI ทำภาพให้ดูเก่าได้ง่ายๆ',
    credit: 'Chikorita (Midjourney), CC BY-SA 4.0 (Wikimedia Commons)',
  },
  {
    id: 'm29', kind: 'video', src: 'media/quiz/m29.mp4', poster: 'media/quiz/m29.jpg', fake: false, type: 'คลิปจริง',
    why: 'คลิปจริงมวยไทยที่เกาะสมุย ปี 2561 ถ่ายด้วยมือถือจากที่นั่งคนดู มืดและไม่คมชัด หัวคนดูบังจอ ภาพไม่สวยแบบนี้มักเป็นของจริง',
    credit: 'Christophe95, CC BY-SA 4.0 (Wikimedia Commons)',
  },
]
