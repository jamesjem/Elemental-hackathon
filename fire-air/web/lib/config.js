// maxFireAgeHours: the whole file counts as stale after this. hotspotMaxAgeHours: older single hotspots are ignored.
// Why these values: SOURCES.smokeRules.
export const SMOKE_SETTINGS = { radiusKm: 30, sectorDeg: 45, calmKmh: 5, maxFireAgeHours: 12, hotspotMaxAgeHours: 18 };

const ZERO = { burnCost: 0, machineCost: 0, transportCost: 0, residueIncome: 0, support: 0, nutrientLoss: 0, penalty: 0 };
// The fertilizer the residue holds (SOURCES.residueNutrients). How much of it a fire takes is not known,
// so the farmer picks: nitrogen only (low) or all of it (high).
const nutrientChoices = (n, all) => [
  { label: `ไนโตรเจน (N): ${n} บาท/ไร่`, value: n, source: 'residueNutrients' },
  { label: `N+P+K ทั้งหมด: ${all.toLocaleString('th-TH')} บาท/ไร่`, value: all, source: 'residueNutrients' },
  { label: 'ไม่คิดส่วนนี้: 0 บาท', value: 0 },
];
// defaults: free fields start here. choices: fields where a source gives fixed values; the first one is preselected
// and "ใส่ตัวเลขเอง" is always added. perTon values are multiplied by the cane yield the farmer enters.
// notes: a hint with its source under a free field.
export const CROPS = {
  rice: {
    label: 'ข้าว', residue: 'ฟางข้าว', defaults: ZERO,
    choices: { nutrientLoss: nutrientChoices(234, 942) },
  },
  cane: {
    label: 'อ้อย', residue: 'ใบอ้อย', defaults: ZERO, perTonYield: true,
    choices: {
      nutrientLoss: nutrientChoices(478, 1697),
      support: [
        { label: 'ยังไม่ได้รับ: 0 บาท', value: 0, source: 'caneSupport' },
        { label: '69 บาท/ตัน (รอ ครม. อนุมัติ)', value: 69, perTon: true, source: 'caneSupport' },
      ],
    },
    notes: {
      residueIncome: { hint: 'มิตรผลเคยรับซื้อใบอ้อย 900 บาท/ตันใบ (ฤดู 2567/68)', source: 'caneLeafPrice' },
      penalty: { hint: 'ฤดู 2568/69 ไม่พบการหักเงินต่อตัน แต่โรงงานรับอ้อยไฟไหม้ได้จำกัด', source: 'burntCaneRules' },
    },
  },
  maize: {
    label: 'ข้าวโพด', residue: 'ต้นและซังข้าวโพด', defaults: ZERO,
    choices: { nutrientLoss: nutrientChoices(431, 1424) },
  },
};
// Burning is deliberately not first: the question stays neutral so the farmer does not feel accused.
export const RESIDUE_METHODS = ['ไถกลบ', 'ขายหรือให้คนมาเก็บ', 'ทิ้งไว้ในแปลง', 'เผา', 'อื่นๆ'];
export const DEFAULTS_NOTE = 'ช่องที่มีตัวเลือกมาจากเอกสาร กด "ที่มา" เพื่อดู ช่องอื่นให้ถามเกษตรกรแล้วใส่เอง';
export const FIELDS = [   // all values are บาท/ไร่; {residue} is replaced by the crop's residue
  { key: 'machineCost',   group: 'noBurn', label: 'ค่าจ้างรถจัดการ{residue}',       short: 'ค่ารถ' },
  { key: 'transportCost', group: 'noBurn', label: 'ค่าขนส่ง',                       short: 'ค่าขนส่ง' },
  { key: 'residueIncome', group: 'noBurn', label: 'รายได้จากขาย{residue}',          short: 'ขาย{residue}' },
  { key: 'support',       group: 'noBurn', label: 'เงินช่วยเหลือหรือส่วนลดที่ได้', short: 'เงินช่วยเหลือ' },
  { key: 'burnCost',      group: 'burn',   label: 'ค่าใช้จ่ายตอนเผา',               short: 'ค่าใช้จ่าย',       hint: 'เช่น ค่าจ้างคนเฝ้าไฟ' },
  { key: 'nutrientLoss',  group: 'burn',   label: 'ปุ๋ยที่ต้องซื้อเพิ่มเพราะเผา',    short: 'ปุ๋ยที่เสีย',      hint: 'ธาตุอาหารในดินหายไปกับไฟ' },
  { key: 'penalty',       group: 'burn',   label: 'เงินที่อาจถูกหักหรือค่าปรับ',     short: 'เงินที่อาจถูกหัก', hint: 'เช่น โรงงานหักเงินอ้อยไฟไหม้' },
];
export const ALTERNATIVES = {
  rice: [
    { title: 'อัดฟางข้าวขาย', detail: 'ขายให้ฟาร์มวัว ฟาร์มเห็ด หรือโรงงานที่รับซื้อ คุ้มเมื่อมีคนรับซื้ออยู่ไม่ไกล' },
    { title: 'ไถกลบตอซัง', detail: 'ไถกลบแล้วใช้น้ำหมักช่วยย่อยฟาง เช่น สารเร่ง พด.2 ของกรมพัฒนาที่ดิน ช่วยคืนธาตุอาหารให้ดิน' },
  ],
  cane: [
    { title: 'ตัดอ้อยสด ไม่เผาก่อนตัด', detail: 'ใช้รถตัดอ้อยร่วมกับเพื่อนบ้าน และถามว่าโรงงานในพื้นที่หักเงินอ้อยไฟไหม้หรือไม่' },
    { title: 'อัดใบอ้อยขาย', detail: 'ขายให้โรงงานที่รับซื้อใบอ้อย ใบอ้อยต้องแห้งพอ' },
  ],
  maize: [
    { title: 'ไม่ไถ คลุมดินด้วยต้นและซัง', detail: 'ปล่อยเศษพืชคลุมดินไว้ ช่วยเก็บความชื้นและลดดินพังบนที่ลาดชัน' },
    { title: 'ทำถ่านชีวภาพ (ไบโอชาร์)', detail: 'เผาในเตาปิดให้เป็นถ่าน แล้วใช้ปรุงดิน' },
  ],
};
export const POOLING_TIP = { title: 'รวมกลุ่มเพื่อนบ้านจ้างรถพร้อมกัน', detail: 'จ้างพร้อมกันหลายไร่ รถไม่ต้องวิ่งไปมาหลายรอบ ต่อราคาได้ง่ายขึ้น', riceExtra: { text: 'นาข้าว: ถ้าไถรอบสองเองด้วยรถไถเดินตาม ประหยัดได้ราว 200 บาท/ไร่', source: 'thairathPlough' } };
