// School page "ควันไปไหน": pick the school's place once, then see whether smoke from
// satellite hotspots may reach it today. The place is kept only in this browser.
import { SMOKE_SETTINGS } from '../lib/config.js';
import { loadFires, loadPm25, loadWind } from '../lib/data.js';
import { ageText, clockText } from '../lib/format.js';
import { compassTh } from '../lib/geo.js';
import { LOCATION_ERRORS, deviceStorage, getPosition, loadPlace, savePlace } from '../lib/place.js';
import { pm25Band } from '../lib/pm25.js';
import { recentFires, schoolAdvice, smokeMessage, smokeVerdict } from '../lib/smoke.js';
import { createMap, drawFires, drawSchoolArea, onMapTap } from './map.js';
import { card, el, rerender, sourceNote } from './ui.js';

const STORAGE_KEY = 'fireair.school';
const THAILAND = { lat: 13.0, lon: 101.0 };
const DEFAULT_NAME = 'โรงเรียนของฉัน';
const LEVEL_CARD = { likely: 'card--risk', watch: 'card--watch', clear: 'card--ok', unknown: 'card--neutral' };

// Set by "เปลี่ยนตำแหน่ง", cleared on save or cancel.
let editing = false;

function currentPlace() {
  const s = deviceStorage();
  return s ? loadPlace(s, STORAGE_KEY) : null;
}

function renderPicker(root, saved) {
  const nameInput = el('input', { id: 'school-name', type: 'text', maxlength: '80', autocomplete: 'off' });
  nameInput.value = saved?.name ?? '';
  const useBtn = el('button', { class: 'btn', type: 'button' }, 'ใช้ตำแหน่งตอนนี้');
  const saveBtn = el('button', { class: 'btn btn--primary', type: 'button', disabled: true }, 'บันทึกตำแหน่ง');
  const notice = el('div', {});
  const mapBox = el('div', { class: 'map', role: 'region', 'aria-label': 'แผนที่เลือกตำแหน่งโรงเรียน' });

  root.append(
    el('h1', {}, 'ตั้งตำแหน่งโรงเรียน'),
    el('div', { class: 'field' }, el('label', { for: 'school-name' }, 'ชื่อโรงเรียน (ไม่บังคับ)'), nameInput),
    useBtn,
    notice,
    el('p', { class: 'muted' }, 'หรือแตะบนแผนที่ตรงที่ตั้งโรงเรียน'),
    mapBox,
    saveBtn,
    ...(editing ? [el('button', { class: 'btn', type: 'button', onclick: cancel }, 'ยกเลิก')] : []),
    el('p', { class: 'muted' }, 'ตำแหน่งเก็บไว้ในเครื่องนี้เท่านั้น'),
  );

  const map = saved ? createMap(mapBox, saved, 13) : createMap(mapBox, THAILAND, 5);
  let active = true;
  let chosen = null;
  let layer = null;

  function choose(point) {
    chosen = point;
    saveBtn.disabled = false;
    layer?.remove();
    layer = drawSchoolArea(map, point, SMOKE_SETTINGS, null);
    map?.setView([point.lat, point.lon], 13);
  }

  function showNotice(text) {
    notice.replaceChildren(el('p', { role: 'alert' }, text));
  }

  function cancel() {
    editing = false;
    rerender();
  }

  onMapTap(map, (point) => {
    notice.replaceChildren();
    choose(point);
  });

  if (saved) choose(saved); // editing: show the saved pin and allow saving a name-only change

  useBtn.addEventListener('click', () => {
    useBtn.disabled = true;
    useBtn.textContent = 'กำลังหาตำแหน่ง…';
    notice.replaceChildren();
    getPosition().then((result) => {
      if (!active) return; // the user has already left this page
      useBtn.disabled = false;
      useBtn.textContent = 'ใช้ตำแหน่งตอนนี้';
      if (result.ok) choose({ lat: result.lat, lon: result.lon });
      else showNotice(`${LOCATION_ERRORS[result.reason] ?? LOCATION_ERRORS.unavailable} แตะบนแผนที่เพื่อเลือกตำแหน่งแทน`);
    });
  });

  saveBtn.addEventListener('click', () => {
    if (!chosen) return;
    const s = deviceStorage();
    const ok = s ? savePlace(s, STORAGE_KEY, { name: nameInput.value.trim(), lat: chosen.lat, lon: chosen.lon }) : false;
    if (!ok) {
      showNotice('บันทึกตำแหน่งไม่ได้ เบราว์เซอร์นี้ไม่ให้เก็บข้อมูลในเครื่อง');
      return;
    }
    editing = false;
    rerender();
  });

  return () => {
    active = false;
    editing = false; // leaving the page abandons an edit
    map?.remove();
  };
}

function smokeCardLines(verdict, fires) {
  const msg = smokeMessage(verdict, SMOKE_SETTINGS);
  const lines = [el('p', {}, el('strong', {}, msg.title)), el('p', {}, msg.detail)];
  if (fires.ok) lines.push(el('p', { class: 'muted' }, `ข้อมูลดาวเทียม ${ageText(fires.latest ?? fires.fetchedAt)}`));
  lines.push(sourceNote('firms', 'wind', 'smokeRules'));
  return lines;
}

function pmCardLines(pm, band) {
  if (!pm.ok || !band) return [el('p', {}, el('strong', {}, 'ข้อมูลไม่พร้อม'))];
  return [
    el('p', { class: 'hero' }, `${pm.mean24h.toFixed(1)} µg/m³`),
    el('p', {}, el('span', { class: 'swatch', style: `background:${band.color}` }), ' ', band.label),
    el('p', { class: 'muted' }, `เฉลี่ย 24 ชม. · ค่าประมาณจากแบบจำลอง ไม่ใช่เครื่องวัดจริง · ข้อมูลเวลา ${clockText(pm.time)}`),
    sourceNote('pm25Model', 'pcdBands'),
  ];
}

function windCardLines(wind) {
  if (!wind.ok) return [el('p', {}, el('strong', {}, 'ข้อมูลไม่พร้อม'))];
  const text = wind.speedKmh < SMOKE_SETTINGS.calmKmh
    ? `ลมนิ่ง (${Math.floor(wind.speedKmh)} กม./ชม.)` // floor, so 4.6 never reads as 5 beside the 5 km/h threshold
    : `ลมพัดมาจากทิศ${compassTh(wind.fromDeg)} ${Math.round(wind.speedKmh)} กม./ชม.`;
  return [el('p', {}, text), el('p', { class: 'muted' }, `ข้อมูลเวลา ${clockText(wind.time)}`), sourceNote('wind', 'smokeRules')];
}

function renderDashboard(root, place) {
  const loading = () => el('p', { class: 'muted' }, 'กำลังโหลด…');
  const cards = ['ควันจะมาทางโรงเรียนไหม', 'ฝุ่น PM2.5', 'คำแนะนำเบื้องต้น', 'ลม'].map((title) => {
    const c = card(title, loading());
    c.setAttribute('aria-live', 'polite');
    return c;
  });
  const [smokeCard, pmCard, adviceCard, windCard] = cards;
  const mapBox = el('div', { class: 'map', role: 'region', 'aria-label': 'แผนที่ควันรอบโรงเรียน' });

  root.append(
    el('h1', {}, place.name || DEFAULT_NAME),
    el('button', {
      class: 'btn',
      type: 'button',
      onclick: () => {
        editing = true;
        rerender();
      },
    }, 'เปลี่ยนตำแหน่ง'),
    ...cards,
    mapBox,
  );

  const map = createMap(mapBox, place, 9);
  let active = true;
  Promise.all([loadFires(), loadWind(place), loadPm25(place)]).then(([fires, wind, pm]) => {
    if (!active) return; // the user has already left this page
    const windForVerdict = wind.ok ? { speedKmh: wind.speedKmh, fromDeg: wind.fromDeg } : null;
    const verdict = smokeVerdict({
      place,
      fires: fires.ok ? fires.fires : null,
      fetchedAt: fires.ok ? fires.fetchedAt : null,
      wind: windForVerdict,
      now: new Date(),
      settings: SMOKE_SETTINGS,
    });
    const band = pm.ok ? pm25Band(pm.mean24h) : null;

    smokeCard.classList.add(LEVEL_CARD[verdict.level] ?? 'card--neutral');
    smokeCard.querySelector('p').replaceWith(...smokeCardLines(verdict, fires));
    pmCard.querySelector('p').replaceWith(...pmCardLines(pm, band));
    adviceCard.querySelector('p').replaceWith(el('p', {}, schoolAdvice(band, verdict.level)), sourceNote('dohSchool', 'dohPress', 'pcdBands'));
    windCard.querySelector('p').replaceWith(...windCardLines(wind));

    if (fires.ok && verdict.reason !== 'stale') drawFires(map, recentFires(fires.fires, new Date(), SMOKE_SETTINGS));
    drawSchoolArea(map, place, SMOKE_SETTINGS, windForVerdict);
  });

  return () => {
    active = false;
    map?.remove();
  };
}

export function renderSchool(root) {
  const place = currentPlace();
  return place && !editing ? renderDashboard(root, place) : renderPicker(root, place);
}
