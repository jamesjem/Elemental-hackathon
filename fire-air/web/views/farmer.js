// Farmer page: compare burning with not burning, using the farmer's own numbers.
// Calculator inputs are never saved; only the farm's place is kept in this browser.
import { ALTERNATIVES, CROPS, DEFAULTS_NOTE, FIELDS, POOLING_TIP, RESIDUE_METHODS, SMOKE_SETTINGS } from '../lib/config.js';
import { compareBurn, summaryText } from '../lib/calc.js';
import { loadPm25, loadWind } from '../lib/data.js';
import { bahtText, clockText, netText, parseNumber } from '../lib/format.js';
import { compassTh } from '../lib/geo.js';
import { LOCATION_ERRORS, deviceStorage, getPosition, loadPlace, savePlace } from '../lib/place.js';
import { pm25Band } from '../lib/pm25.js';
import { card, el } from './ui.js';

const STORAGE_KEY = 'fireair.farm';
const CROP_ORDER = ['rice', 'cane', 'maize'];
const UNAVAILABLE = 'ข้อมูลไม่พร้อม';

function summarySentence(show) {
  if (show.cashGap < 0) {
    return `วันนี้ ไม่เผาต้องจ่ายเงินมากกว่า ${bahtText(show.cashGap)} แต่ถ้าเผา จะเสียทีหลังประมาณ ${bahtText(show.burnHiddenLoss)}`;
  }
  if (show.cashGap > 0) {
    return `ไม่เผาได้เงินเหลือมากกว่า ${bahtText(show.cashGap)} ตั้งแต่วันนี้ และไม่เสียทีหลังอีก ${bahtText(show.burnHiddenLoss)}`;
  }
  return `เงินวันนี้เท่ากัน แต่ถ้าเผา จะเสียทีหลังประมาณ ${bahtText(show.burnHiddenLoss)}`;
}

function tipCard(tip, watch) {
  return el('section', { class: watch ? 'card card--watch' : 'card' }, el('h3', {}, tip.title), el('p', {}, tip.detail));
}

function windLines(wind) {
  if (!wind.ok) return [el('p', {}, UNAVAILABLE)];
  const text = wind.speedKmh < SMOKE_SETTINGS.calmKmh
    ? 'วันนี้ลมนิ่ง ถ้าเผา ควันมีโอกาสค้างอยู่ใกล้บ้านและหมู่บ้าน'
    : `ลมพัดไปทางทิศ${compassTh(wind.fromDeg + 180)} ถ้าเผา ควันมีโอกาสลอยไปทางนั้น`;
  return [el('p', {}, text), el('p', { class: 'muted' }, `ข้อมูลเวลา ${clockText(wind.time)}`)];
}

function pmLines(pm) {
  const band = pm.ok ? pm25Band(pm.mean24h) : null;
  if (!band) return [el('p', {}, UNAVAILABLE)];
  return [
    el('p', {}, `ฝุ่น PM2.5 เฉลี่ย 24 ชม. ${pm.mean24h.toFixed(1)} µg/m³ (${band.label}) · ค่าจากแบบจำลอง`),
    el('p', { class: 'muted' }, `ข้อมูลเวลา ${clockText(pm.time)}`),
  ];
}

export function renderFarmer(root) {
  let active = true;
  let crop = 'rice';
  let method = null; // how the farmer handles the residue today; optional, never saved
  let farm = null;
  let weatherSeq = 0;
  const inputs = {};

  const areaInput = el('input', { id: 'farmer-area', type: 'text', inputmode: 'decimal', autocomplete: 'off' });
  const fieldsBox = el('div', {});
  const cropButtons = CROP_ORDER.map((key) => el('button', {
    class: 'btn',
    type: 'button',
    onclick: () => {
      if (key === crop) return;
      crop = key; // the area stays; the other fields go back to this crop's defaults
      buildFields();
      update();
    },
  }, CROPS[key].label));
  const methodLegend = el('legend', {});
  const methodButtons = RESIDUE_METHODS.map((m) => el('button', {
    class: 'btn',
    type: 'button',
    onclick: () => {
      method = method === m ? null : m; // tapping the chosen one again clears it
      update();
    },
  }, m));
  const methodBox = el('fieldset', {}, methodLegend, el('div', { class: 'choices' }, methodButtons));
  const resultCard = el('section', { class: 'card', 'aria-live': 'polite' });
  const copyBtn = el('button', { class: 'btn btn--primary', type: 'button', onclick: copySummary }, 'คัดลอกสรุป');
  const clearBtn = el('button', {
    class: 'btn',
    type: 'button',
    onclick: () => {
      areaInput.value = '';
      method = null;
      buildFields();
      update();
    },
  }, 'ล้างค่า');
  const copyNote = el('div', { 'aria-live': 'polite' });
  const altBox = el('div', {});
  const weatherCard = card('อากาศที่ไร่ตอนนี้');
  weatherCard.setAttribute('aria-live', 'polite');

  function buildFields() {
    const residue = CROPS[crop].residue;
    const group = (key, title) => el(
      'fieldset',
      {},
      el('legend', {}, title),
      FIELDS.filter((f) => f.group === key).map((f) => {
        const input = el('input', { id: `farmer-${f.key}`, type: 'text', inputmode: 'decimal', autocomplete: 'off' });
        input.value = String(CROPS[crop].defaults[f.key]);
        input.addEventListener('input', update);
        inputs[f.key] = input;
        return el(
          'div',
          { class: 'field' },
          el('label', { for: input.id }, `${f.label.replaceAll('{residue}', residue)}\u00a0`, el('span', { class: 'nowrap' }, '(บาท/ไร่)')),
          input,
          f.hint ? el('p', { class: 'muted' }, f.hint) : null,
        );
      }),
    );
    fieldsBox.replaceChildren(group('noBurn', 'ถ้าไม่เผา'), group('burn', 'ถ้าเผา'));
  }

  function currentInput() {
    const input = { areaRai: parseNumber(areaInput.value) };
    for (const f of FIELDS) input[f.key] = parseNumber(inputs[f.key].value);
    input.residueMethod = method;
    return input;
  }

  function update() {
    cropButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(CROP_ORDER[i] === crop)));
    methodLegend.textContent = `ตอนนี้จัดการ${CROPS[crop].residue}ยังไง (ไม่บังคับ)`;
    methodButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(RESIDUE_METHODS[i] === method)));
    copyNote.replaceChildren();
    const input = currentInput();
    const result = compareBurn(input);
    const { perRai } = result;
    const show = input.areaRai > 0 ? result.total : perRai;
    copyBtn.disabled = !result.hasInput;

    const head = el('span', { class: 'badge' }, 'ประมาณการ');
    if (!result.hasInput) {
      resultCard.replaceChildren(head, el('p', {}, 'กรอกตัวเลขเพื่อดูผล'));
    } else {
      const nodes = [
        head,
        el('p', { class: 'muted' }, input.areaRai > 0 ? `พื้นที่ ${input.areaRai.toLocaleString('th-TH')} ไร่` : 'ต่อ 1 ไร่ (ใส่พื้นที่เพื่อดูยอดรวม)'),
        el('h3', {}, 'เงินเหลือเข้ากระเป๋าจริง (วันนี้)'),
        el('div', { class: 'row' }, el('span', {}, 'ถ้าเผา'), el('strong', {}, netText(show.burnCash))),
        el('div', { class: 'row' }, el('span', {}, 'ถ้าไม่เผา'), el('strong', {}, netText(show.noBurnCash))),
        el('h3', {}, 'ที่เสียไปทีหลังถ้าเผา'),
        el('p', { class: 'hero' }, bahtText(show.burnHiddenLoss)),
        el('p', { class: 'muted' }, 'ปุ๋ยที่ต้องซื้อเพิ่ม และเงินที่อาจถูกหัก'),
        el('p', {}, summarySentence(show)),
      ];
      // replaceChildren would print "null" for a missing node, so add the question only when it applies
      if (result.noBurnCostsMore) {
        nodes.push(el('p', { class: 'muted' }, `คำถามชวนคุย: ถ้ามีคนช่วยออก ${bahtText(perRai.cashGap)} ต่อไร่ จะลองไม่เผาไหม`));
      }
      resultCard.replaceChildren(...nodes);
    }

    const alts = ALTERNATIVES[crop].map((t) => tipCard(t, false));
    altBox.replaceChildren(...(perRai.noBurnCash <= 0
      ? [tipCard(POOLING_TIP, true), ...alts]
      : [...alts, tipCard(POOLING_TIP, false)]));
  }

  function copySummary() {
    const input = currentInput();
    const text = summaryText(crop, input, compareBurn(input));
    const fallback = () => {
      if (!active) return;
      const box = el('textarea', { readonly: true, rows: '8', 'aria-label': 'สรุปสำหรับคัดลอก' });
      box.value = text;
      copyNote.replaceChildren(box, el('p', { class: 'muted' }, 'กดค้างที่ข้อความเพื่อคัดลอก'));
      box.select();
    };
    let attempt;
    try {
      attempt = navigator.clipboard.writeText(text);
    } catch {
      attempt = Promise.reject(new Error('no clipboard'));
    }
    Promise.resolve(attempt).then(() => {
      if (active) copyNote.replaceChildren(el('p', {}, 'คัดลอกแล้ว'));
    }, fallback);
  }

  function locate(button, idleText, notice) {
    button.disabled = true;
    button.textContent = 'กำลังหาตำแหน่ง…';
    getPosition().then((result) => {
      if (!active) return; // the user has already left this page
      button.disabled = false;
      button.textContent = idleText;
      if (!result.ok) {
        notice.replaceChildren(el('p', { role: 'alert' }, LOCATION_ERRORS[result.reason] ?? LOCATION_ERRORS.unavailable));
        return;
      }
      farm = { lat: result.lat, lon: result.lon };
      const s = deviceStorage();
      if (s) savePlace(s, STORAGE_KEY, farm); // if it cannot be saved, still use it for this visit
      showWeather();
    });
  }

  function showWeather() {
    const seq = ++weatherSeq;
    const notice = el('div', {});
    if (!farm) {
      const btn = el('button', { class: 'btn', type: 'button' }, 'ใช้ตำแหน่งตอนนี้');
      btn.addEventListener('click', () => locate(btn, 'ใช้ตำแหน่งตอนนี้', notice));
      weatherCard.replaceChildren(el('h2', {}, 'อากาศที่ไร่ตอนนี้'), btn, notice);
      return;
    }
    weatherCard.replaceChildren(el('h2', {}, 'อากาศที่ไร่ตอนนี้'), el('p', { class: 'muted' }, 'กำลังโหลด…'));
    Promise.all([loadWind(farm), loadPm25(farm)]).then(([wind, pm]) => {
      if (!active || seq !== weatherSeq) return;
      const btn = el('button', { class: 'btn', type: 'button' }, 'เปลี่ยนเป็นตำแหน่งตอนนี้');
      btn.addEventListener('click', () => locate(btn, 'เปลี่ยนเป็นตำแหน่งตอนนี้', notice));
      weatherCard.replaceChildren(
        el('h2', {}, 'อากาศที่ไร่ตอนนี้'),
        el('h3', {}, 'ลม'),
        ...windLines(wind),
        el('h3', {}, 'ฝุ่น PM2.5'),
        ...pmLines(pm),
        btn,
        notice,
      );
    });
  }

  const s = deviceStorage();
  farm = s ? loadPlace(s, STORAGE_KEY) : null;

  root.append(
    el('h1', {}, 'เทียบเงิน: เผา กับ ไม่เผา'),
    el('div', { class: 'choices' }, cropButtons),
    el('div', { class: 'field' }, el('label', { for: areaInput.id }, 'พื้นที่ (ไร่)'), areaInput),
    methodBox,
    el('p', { class: 'card card--watch' }, DEFAULTS_NOTE),
    fieldsBox,
    resultCard,
    el('div', { class: 'choices' }, copyBtn, clearBtn),
    copyNote,
    el('h2', {}, 'ทางเลือกแทนการเผา'),
    altBox,
    weatherCard,
  );
  areaInput.addEventListener('input', update);
  buildFields();
  update();
  showWeather();

  return () => {
    active = false;
  };
}
