// Home page "ควันวันนี้": today's satellite hotspots, the two ways in, and a hotspot map.
import { SMOKE_SETTINGS } from '../lib/config.js';
import { loadFires } from '../lib/data.js';
import { ageText, hoursSince, thaiTime } from '../lib/format.js';
import { createMap, drawFires } from './map.js';
import { card, el, sourceNote } from './ui.js';

const THAILAND = { lat: 13.0, lon: 101.0 };

// The hotspot card's content once loadFires() has settled.
function hotspotLines(result) {
  if (!result.ok) {
    return [
      el('p', {}, el('strong', {}, 'ข้อมูลไม่พร้อม')),
      el('p', { class: 'muted' }, 'ยังโหลดข้อมูลจุดความร้อนไม่ได้'),
    ];
  }
  const { fetchedAt, fires, latest } = result;
  const { maxFireAgeHours } = SMOKE_SETTINGS;
  const lines = [
    el('p', { class: 'hero' }, fires.length.toLocaleString('th-TH')),
    el('p', {}, 'จุดความร้อนที่ดาวเทียมเห็นใน 24 ชม. (ไทยและประเทศใกล้เคียง)'),
    el('p', { class: 'muted' }, latest
      ? `ดาวเทียมผ่านล่าสุด ${thaiTime(latest)} (${ageText(latest)})`
      : `อัปเดตเมื่อ ${thaiTime(fetchedAt)}`),
  ];
  if (hoursSince(fetchedAt) > maxFireAgeHours) {
    lines.push(el('p', { class: 'card card--risk' }, `ข้อมูลนี้เก่ากว่า ${maxFireAgeHours} ชม. อาจไม่ตรงกับตอนนี้`));
  }
  lines.push(sourceNote('firms', 'suomiEnd'));
  return lines;
}

export function renderHome(root) {
  const loading = el('p', { class: 'muted' }, 'กำลังโหลด…');
  const hotspots = card('จุดความร้อนจากดาวเทียม', loading);
  hotspots.setAttribute('aria-live', 'polite');
  const mapBox = el('div', { class: 'map', role: 'region', 'aria-label': 'แผนที่จุดความร้อน' });

  root.append(
    el('h1', {}, 'ควันวันนี้'),
    el('p', { class: 'muted' }, 'ไฟจากไร่ → ควันลอยตามลม → ถึงบ้านและ', el('span', { class: 'nowrap' }, 'โรงเรียน')),
    hotspots,
    el('a', { class: 'btn btn--big', href: '#/farmer' }, 'ฉันเป็นเกษตรกร'),
    el('a', { class: 'btn btn--big', href: '#/school' }, 'ฉันดูแลโรงเรียน'),
    mapBox,
    el('p', { class: 'muted' }, 'จุดความร้อนคือที่ที่ดาวเทียมเห็นความร้อนสูง อาจเป็นไฟจากการเผา ไฟป่า หรือโรงงาน'),
  );

  // Create the map only once its box is on the page, so Leaflet can measure it.
  const map = createMap(mapBox, THAILAND, 5);
  let active = true;
  loadFires().then((result) => {
    if (!active) return; // the user has already left this page
    if (!result.ok) hotspots.classList.add('card--neutral');
    loading.replaceWith(...hotspotLines(result));
    if (result.ok) drawFires(map, result.fires);
  });

  return () => {
    active = false;
    map?.remove();
  };
}
