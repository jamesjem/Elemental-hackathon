import { distanceKm, bearingDeg, angleDiffDeg, compassTh } from './geo.js';
import { hoursSince } from './format.js';

export function smokeVerdict({ place, fires, fetchedAt, wind, now, settings }) {
  const windFromDeg = wind?.fromDeg ?? null;
  const result = (level, reason, inRadius = 0, upwind = 0, nearest = null) =>
    ({ level, reason, inRadius, upwind, nearest, windFromDeg });

  if (!Array.isArray(fires)) return result('unknown', 'no-data');
  if (hoursSince(fetchedAt, now) > settings.maxFireAgeHours) return result('unknown', 'stale');

  const seen = fires.map((f) => ({
    distanceKm: distanceKm(place, f),
    bearingDeg: bearingDeg(place, f),
  }));
  let nearest = null;
  for (const s of seen) if (!nearest || s.distanceKm < nearest.distanceKm) nearest = s;
  const near = seen.filter((s) => s.distanceKm <= settings.radiusKm);
  const inRadius = near.length;

  if (inRadius === 0) return result('clear', 'none-nearby', 0, 0, nearest);
  if (!wind) return result('watch', 'no-wind', inRadius, 0, nearest);
  if (wind.speedKmh < settings.calmKmh) return result('watch', 'calm', inRadius, 0, nearest);

  const upwind = near.filter((s) => angleDiffDeg(s.bearingDeg, wind.fromDeg) <= settings.sectorDeg).length;
  return upwind > 0
    ? result('likely', 'upwind', inRadius, upwind, nearest)
    : result('watch', 'not-upwind', inRadius, 0, nearest);
}

export function smokeMessage(verdict, settings) {
  const R = settings.radiusKm;
  switch (verdict.reason) {
    case 'upwind':
      return {
        title: 'มีโอกาสที่ควันจะลอยมาทางนี้',
        detail: `ลมพัดมาจากทิศ${compassTh(verdict.windFromDeg)} และมีจุดความร้อน ${verdict.upwind} จุดทางนั้น ภายใน ${R} กม.`,
      };
    case 'calm':
      return { title: 'ลมนิ่ง ควันอาจค้างอยู่ในพื้นที่', detail: `มีจุดความร้อน ${verdict.inRadius} จุด ภายใน ${R} กม.` };
    case 'not-upwind':
      return {
        title: 'มีจุดความร้อนใกล้ ควรติดตาม',
        detail: `มีจุดความร้อน ${verdict.inRadius} จุด ภายใน ${R} กม. แต่ตอนนี้ลมพัดไปทางอื่น`,
      };
    case 'no-wind':
      return {
        title: 'มีจุดความร้อนใกล้ ควรติดตาม',
        detail: `มีจุดความร้อน ${verdict.inRadius} จุด ภายใน ${R} กม. (ยังไม่มีข้อมูลลม)`,
      };
    case 'none-nearby': {
      const n = verdict.nearest;
      const extra = n ? ` (ใกล้สุดห่าง ${Math.round(n.distanceKm)} กม. ทางทิศ${compassTh(n.bearingDeg)})` : '';
      return { title: 'ไม่พบจุดความร้อนใกล้', detail: `ไม่มีจุดความร้อนภายใน ${R} กม. ใน 24 ชม. ที่ผ่านมา${extra}` };
    }
    case 'stale':
      return { title: 'ข้อมูลไม่พร้อม', detail: 'ข้อมูลจุดความร้อนเก่าเกินไป ยังบอกไม่ได้ว่าควันจะมาไหม' };
    default:
      return { title: 'ข้อมูลไม่พร้อม', detail: 'ยังโหลดข้อมูลจุดความร้อนไม่ได้' };
  }
}

export function schoolAdvice(band, level) {
  if (band) {
    const headsUp = level === 'likely' && ['blue', 'green', 'yellow'].includes(band.key);
    return headsUp ? `${band.advice} และเตรียมหน้ากากไว้ เพราะมีโอกาสที่ควันจะมา` : band.advice;
  }
  return level === 'likely'
    ? 'เตรียมหน้ากากไว้ และเฝ้าดูค่าฝุ่น เพราะมีโอกาสที่ควันจะมา'
    : 'ยังไม่มีค่าฝุ่น ลองดูค่าฝุ่นจากแอป Air4Thai อีกทาง';
}
