const THAI_DIGITS = '๐๑๒๓๔๕๖๗๘๙';

export function parseNumber(text) {
  if (text === undefined || text === null) return 0;
  const cleaned = String(text)
    .replace(/[๐-๙]/g, (c) => String(THAI_DIGITS.indexOf(c)))
    .replace(/[\s,]/g, '');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(cleaned)) return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function bahtText(n) {
  return Math.round(Math.abs(n)).toLocaleString('th-TH') + ' บาท';
}

export function netText(n) {
  const r = Math.round(n);
  if (r === 0) return '0 บาท';
  return r > 0 ? `ได้ ${bahtText(r)}` : `จ่าย ${bahtText(r)}`;
}

const bangkokFormat = new Intl.DateTimeFormat('th-TH', {
  timeZone: 'Asia/Bangkok',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function thaiTime(isoUtc) {
  const d = new Date(isoUtc);
  if (Number.isNaN(d.getTime())) return '';
  return bangkokFormat.format(d) + '\u00a0น.';
}

export function clockText(localIso) {
  if (typeof localIso !== 'string') return '';
  const m = /T(\d{2}:\d{2})/.exec(localIso);
  return m ? m[1] + '\u00a0น.' : '';
}

export function hoursSince(isoUtc, now = new Date()) {
  if (!isoUtc) return Infinity;
  const t = new Date(isoUtc).getTime();
  if (Number.isNaN(t)) return Infinity;
  return (now.getTime() - t) / 3600000;
}

export function ageText(isoUtc, now = new Date()) {
  const hours = hoursSince(isoUtc, now);
  if (!Number.isFinite(hours)) return 'ไม่ทราบเวลา';
  const minutes = Math.floor(hours * 60);
  if (minutes < 1) return 'เมื่อสักครู่';
  if (minutes < 60) return `${minutes} นาทีที่แล้ว`;
  if (minutes < 48 * 60) return `${Math.floor(minutes / 60)} ชม.ที่แล้ว`;
  return `${Math.floor(minutes / 1440)} วันที่แล้ว`;
}
