// PM2.5 colour bands (PCD thresholds from 1 Jun 2023, 24-hour means) and the 24-hour mean.

export const PM25_BANDS = [
  { key: 'blue', max: 15.0, label: 'ดีมาก', color: '#3BCCFF', advice: 'ทำกิจกรรมกลางแจ้งได้ตามปกติ' },
  { key: 'green', max: 25.0, label: 'ดี', color: '#92D050', advice: 'ทำกิจกรรมกลางแจ้งได้ตามปกติ' },
  { key: 'yellow', max: 37.5, label: 'ปานกลาง', color: '#FFFF00', advice: 'นักเรียนที่เป็นภูมิแพ้หรือหอบหืด ควรลดเวลาทำกิจกรรมกลางแจ้ง' },
  { key: 'orange', max: 75.0, label: 'เริ่มมีผลกระทบต่อสุขภาพ', color: '#FFA200', advice: 'ลดเวลาทำกิจกรรมกลางแจ้ง และให้นักเรียนที่ต้องอยู่กลางแจ้งใส่หน้ากากกันฝุ่น นักเรียนที่มีโรคประจำตัว เช่น หอบหืด ภูมิแพ้ โรคหัวใจ ให้งดเข้าแถวกลางแจ้งและอยู่ในอาคารหรือห้องปลอดฝุ่น' },
  { key: 'red', max: Infinity, label: 'มีผลกระทบต่อสุขภาพ', color: '#F04646', advice: 'งดกิจกรรมกลางแจ้ง ให้นักเรียนอยู่ในห้องและปิดหน้าต่าง นักเรียนที่มีโรคประจำตัวให้อยู่ในห้องปลอดฝุ่น' },
];

const round1 = (x) => Math.round(x * 10) / 10;

export function pm25Band(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  const v = round1(value);
  return PM25_BANDS.find((b) => v <= b.max) ?? null;
}

const HOUR_MS = 3600000;
const MIN_HOURS = 18;

export function mean24h(times, values, nowLocal) {
  const now = Date.parse(nowLocal + 'Z');
  if (!Array.isArray(times) || !Array.isArray(values) || !Number.isFinite(now)) return null;
  let sum = 0;
  let n = 0;
  for (let i = 0; i < times.length; i++) {
    const v = values[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    const t = Date.parse(times[i] + 'Z');
    if (t > now - 24 * HOUR_MS && t <= now) {
      sum += v;
      n++;
    }
  }
  return n < MIN_HOURS ? null : round1(sum / n);
}
