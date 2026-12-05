export const SMOKE_SETTINGS = { radiusKm: 30, sectorDeg: 45, calmKmh: 5, maxFireAgeHours: 12 };
export const CROPS = {
  rice:  { label: 'ข้าว',    residue: 'ฟางข้าว',           defaults: { burnCost: 0, machineCost: 300, transportCost: 0, residueIncome: 0, support: 0, nutrientLoss: 350, penalty: 0 } },
  cane:  { label: 'อ้อย',    residue: 'ใบอ้อย',            defaults: { burnCost: 0, machineCost: 0,   transportCost: 0, residueIncome: 0, support: 0, nutrientLoss: 400, penalty: 0 } },
  maize: { label: 'ข้าวโพด', residue: 'ต้นและซังข้าวโพด', defaults: { burnCost: 0, machineCost: 0,   transportCost: 0, residueIncome: 0, support: 0, nutrientLoss: 0,   penalty: 0 } },
};
// Burning is deliberately not first: the question stays neutral so the farmer does not feel accused.
export const RESIDUE_METHODS = ['ไถกลบ', 'ขายหรือให้คนมาเก็บ', 'ทิ้งไว้ในแปลง', 'เผา', 'อื่นๆ'];
export const DEFAULTS_NOTE = 'ตัวเลขตั้งต้นมาจากเอกสารที่ยังไม่ได้ตรวจสอบ แก้ให้ตรงกับที่เกษตรกรบอก';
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
export const POOLING_TIP = { title: 'รวมกลุ่มเพื่อนบ้านจ้างรถพร้อมกัน', detail: 'จ้างพร้อมกันหลายไร่ ราคาต่อไร่มักถูกลง ลองชวนเพื่อนบ้านที่เกี่ยวช่วงเดียวกัน' };
