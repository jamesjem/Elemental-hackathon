// Where every number on the site comes from. Views show these through sourceNote() in ui.js.
// url is null for values the team chose itself; the note then says why.
// checked = the day the team last opened the link and read the number there.
export const SOURCES = {
  firms: {
    org: 'NASA FIRMS',
    title: 'จุดความร้อน VIIRS 375 ม. จากดาวเทียม NOAA-20 และ NOAA-21 (ไฟล์ 24 ชม. ล่าสุด)',
    url: 'https://firms.modaps.eosdis.nasa.gov/',
    checked: '2026-12-06',
  },
  suomiEnd: {
    org: 'NASA Earthdata',
    title: 'ดาวเทียม Suomi NPP หยุดส่งข้อมูลตั้งแต่ 2 พ.ย. 2026 จึงไม่ได้ใช้แล้ว',
    url: 'https://www.earthdata.nasa.gov/data/alerts-outages/suomi-npp-observations-cease-november-2-2026',
    checked: '2026-12-06',
  },
  wind: {
    org: 'Open-Meteo',
    title: 'ลมที่ความสูง 10 ม. จากแบบจำลองพยากรณ์อากาศ',
    url: 'https://open-meteo.com/en/docs',
    checked: '2026-12-06',
  },
  pm25Model: {
    org: 'Open-Meteo (แบบจำลอง CAMS)',
    title: 'ค่า PM2.5 จากแบบจำลอง ในไทยละเอียดราว 45 กม. ไม่ใช่เครื่องวัดจริง',
    url: 'https://open-meteo.com/en/docs/air-quality-api',
    checked: '2026-12-06',
  },
  pcdBands: {
    org: 'กรมควบคุมมลพิษ (ข่าวไทยพีบีเอส 5 ก.ค. 2566)',
    title: 'มาตรฐาน PM2.5 เฉลี่ย 24 ชม. ไม่เกิน 37.5 มคก./ลบ.ม. เริ่ม 1 มิ.ย. 2566 และเกณฑ์สี AQI ใหม่',
    url: 'https://www.thaipbs.or.th/news/content/329386',
    checked: '2026-12-06',
  },
  dohSchool: {
    org: 'กรมอนามัย',
    title: 'คู่มือลดและป้องกันผลกระทบต่อสุขภาพจากฝุ่น PM2.5 สำหรับสถานศึกษา',
    url: 'https://hia.anamai.moph.go.th/th/publications/4671',
    checked: '2026-12-06',
  },
  dohPress: {
    org: 'กรมอนามัย (ข่าว 2 ก.พ. 2568)',
    title: 'ค่าฝุ่นสีส้มหรือแดง: นักเรียนที่มีโรคประจำตัวให้งดกิจกรรมกลางแจ้ง เช่น เข้าแถวหน้าเสาธง และอยู่ในอาคารหรือห้องปลอดฝุ่น',
    url: 'https://multimedia.anamai.moph.go.th/news/0202568/',
    checked: '2026-12-06',
  },
  smokeRules: {
    org: 'ค่าที่ทีมตั้งเอง',
    title: 'ระยะ 30 กม. รอบจุด, กรวยทิศลม ±45°, ลมต่ำกว่า 5 กม./ชม. ถือว่าลมนิ่ง, ใช้เฉพาะจุดความร้อนอายุไม่เกิน 18 ชม.',
    note: 'ยังไม่มีงานวิจัยรองรับค่าเหล่านี้ เป็นการประมาณแบบง่าย 18 ชม. ตั้งไว้ให้ครอบรอบดาวเทียมผ่านล่าสุดเสมอ (ผ่านวันละ 2 รอบ ราว 13:30 และ 01:30)',
    url: null,
  },
  residueNutrients: {
    org: 'ส.ป.ก. ตารางที่ 4 (ข้อมูลจาก สำนักงานเศรษฐกิจการเกษตร 2556)',
    title: 'มูลค่าปุ๋ยในตอซังต่อไร่ คิดจากราคาปุ๋ยปี 2556',
    note: 'ข้าว N 234 / รวม 942 · ข้าวโพด N 431 / รวม 1,424 · อ้อย N 478 / รวม 1,697 บาท/ไร่ ราคาปุ๋ยปัจจุบันสูงกว่านี้',
    url: 'https://alro.go.th/uploads/org/pattani/download/article/article_20170310113021.pdf',
    checked: '2026-12-06',
  },
  caneSupport: {
    org: 'สำนักงานคณะกรรมการอ้อยและน้ำตาลทราย (ข่าวฐานเศรษฐกิจ)',
    title: 'เงินช่วยตัดอ้อยสด ฤดู 2568/69 ขอไว้ 69 บาท/ตัน รอ ครม. อนุมัติ ส่วนอีก 51 บาทยังเป็นข้อเสนอ',
    url: 'https://www.thansettakij.com/economy/672714',
    checked: '2026-12-06',
  },
  burntCaneRules: {
    org: 'คณะกรรมการอ้อยและน้ำตาลทราย (ข่าวเดลินิวส์ 29 พ.ย. 2568)',
    title: 'ฤดู 2568/69: โรงงานรับอ้อยไฟไหม้ได้ไม่เกิน 20% ต่อวัน ไม่พบการหักเงินเป็นบาทต่อตัน',
    url: 'https://www.dailynews.co.th/news/5351119/',
    checked: '2026-12-06',
  },
  caneLeafPrice: {
    org: 'กลุ่มมิตรผล (ข่าวฐานเศรษฐกิจ)',
    title: 'รับซื้อใบอ้อย 900 บาท/ตัน ฤดู 2567/68',
    url: 'https://www.thansettakij.com/business/trade-agriculture/614058',
    checked: '2026-12-06',
  },
  doaeRegistry: {
    org: 'กรมส่งเสริมการเกษตร',
    title: 'ระบบทะเบียนผู้ให้บริการเครื่องจักรกลการเกษตร',
    url: 'https://emachine.doae.go.th',
    checked: '2026-12-06',
  },
  thairathPlough: {
    org: 'ไทยรัฐ',
    title: 'ค่าจ้างรถไถนา และการไถรอบสองเองด้วยรถไถเดินตาม (25 พ.ค. 2567)',
    url: 'https://www.thairath.co.th/agriculture/agricultural-products/2788214',
    checked: '2026-12-06',
  },
};
