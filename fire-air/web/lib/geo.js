const R_KM = 6371;
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const norm360 = (d) => ((d % 360) + 360) % 360;

export function distanceKm(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function bearingDeg(from, to) {
  const dLon = rad(to.lon - from.lon);
  const y = Math.sin(dLon) * Math.cos(rad(to.lat));
  const x =
    Math.cos(rad(from.lat)) * Math.sin(rad(to.lat)) -
    Math.sin(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.cos(dLon);
  return norm360(deg(Math.atan2(y, x)));
}

export function angleDiffDeg(a, b) {
  const d = Math.abs(norm360(a) - norm360(b));
  return d > 180 ? 360 - d : d;
}

export function destinationPoint(from, bearing, distKm) {
  const d = distKm / R_KM;
  const br = rad(bearing);
  const lat1 = rad(from.lat);
  const lon1 = rad(from.lon);
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(br),
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(br) * Math.sin(d) * Math.cos(lat1),
      Math.cos(d) - Math.sin(lat1) * Math.sin(lat2),
    );
  return { lat: deg(lat2), lon: deg(lon2) };
}

export function sectorPolygon(center, centerBearingDeg, halfWidthDeg, radiusKm, steps = 12) {
  const points = [center];
  for (let i = 0; i <= steps; i++) {
    const b = centerBearingDeg - halfWidthDeg + (2 * halfWidthDeg * i) / steps;
    points.push(destinationPoint(center, b, radiusKm));
  }
  return points;
}

const COMPASS_TH = [
  'เหนือ',
  'ตะวันออกเฉียงเหนือ',
  'ตะวันออก',
  'ตะวันออกเฉียงใต้',
  'ใต้',
  'ตะวันตกเฉียงใต้',
  'ตะวันตก',
  'ตะวันตกเฉียงเหนือ',
];

export function compassTh(d) {
  return COMPASS_TH[Math.round(norm360(d) / 45) % 8];
}
