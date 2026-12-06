import { distanceKm, bearingDeg, angleDiffDeg, compassTh } from './geo.js';
import { ageText, hoursSince } from './format.js';

// Only hotspots from the latest passes: an old one may be out, and today's wind says nothing about its smoke.
export function recentFires(fires, now, settings) {
  return fires.filter((f) => hoursSince(f.t, now) <= settings.hotspotMaxAgeHours);
}

export function smokeVerdict({ place, fires, fetchedAt, wind, now, settings }) {
  const windFromDeg = wind?.fromDeg ?? null;
  const result = (level, reason, inRadius = 0, upwind = 0, nearest = null) =>
    ({ level, reason, inRadius, upwind, nearest, windFromDeg });

  if (!Array.isArray(fires)) return result('unknown', 'no-data');
  if (hoursSince(fetchedAt, now) > settings.maxFireAgeHours) return result('unknown', 'stale');

  const seen = recentFires(fires, now, settings).map((f) => ({
    distanceKm: distanceKm(place, f),
    bearingDeg: bearingDeg(place, f),
    t: f.t,
  }));
  const closest = (list) => list.reduce((a, s) => (!a || s.distanceKm < a.distanceKm ? s : a), null);
  const nearest = closest(seen);
  const near = seen.filter((s) => s.distanceKm <= settings.radiusKm);
  const inRadius = near.length;

  if (inRadius === 0) return result('clear', 'none-nearby', 0, 0, nearest);
  if (!wind) return result('watch', 'no-wind', inRadius, 0, nearest);
  if (wind.speedKmh < settings.calmKmh) return result('watch', 'calm', inRadius, 0, nearest);

  const upwindFires = near.filter((s) => angleDiffDeg(s.bearingDeg, wind.fromDeg) <= settings.sectorDeg);
  // For the upwind reason the shown fire is an upwind one, so its direction never contradicts the wind line.
  return upwindFires.length > 0
    ? result('likely', 'upwind', inRadius, upwindFires.length, closest(upwindFires))
    : result('watch', 'not-upwind', inRadius, 0, nearest);
}

function nearestText(n, now) {
  if (!n) return '';
  const dist = n.distanceKm < 1 ? 'ใกล้สุดห่างไม่ถึง 1 กม.' : `ใกล้สุดห่าง ${Math.round(n.distanceKm)} กม.`;
  return ` (${dist} · ทางทิศ${compassTh(n.bearingDeg)} · ดาวเทียมเห็น ${ageText(n.t, now)})`;
}

export function smokeMessage(verdict, settings, now = new Date()) {
  const R = settings.radiusKm;
  const near = nearestText(verdict.nearest, now);
  switch (verdict.reason) {
    case 'upwind':
      return {
        title: 'มีโอกาสที่ควันจะลอยมาทางนี้',
        detail: `ลมพัดมาจากทิศ${compassTh(verdict.windFromDeg)} และมีจุดความร้อน ${verdict.upwind} จุดทางนั้น ภายใน ${R} กม.${near}`,
      };
    case 'calm':
      return { title: 'ลมนิ่ง ควันอาจค้างอยู่ในพื้นที่', detail: `มีจุดความร้อน ${verdict.inRadius} จุด ภายใน ${R} กม.${near}` };
    case 'not-upwind':
      return {
        title: 'มีจุดความร้อนใกล้ ควรติดตาม',
        detail: `มีจุดความร้อน ${verdict.inRadius} จุด ภายใน ${R} กม. แต่ตอนนี้ลมพัดไปทางอื่น${near}`,
      };
    case 'no-wind':
      return {
        title: 'มีจุดความร้อนใกล้ ควรติดตาม',
        detail: `มีจุดความร้อน ${verdict.inRadius} จุด ภายใน ${R} กม. (ยังไม่มีข้อมูลลม)${near}`,
      };
    case 'none-nearby':
      return { title: 'ไม่พบจุดความร้อนใกล้', detail: `ไม่มีจุดความร้อนภายใน ${R} กม. ใน ${settings.hotspotMaxAgeHours} ชม. ที่ผ่านมา${near}` };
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
