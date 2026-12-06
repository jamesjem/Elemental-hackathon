// Farmer page: compare burning with not burning, using the farmer's own numbers.
// Calculator inputs are never saved; only the farm's place is kept in this browser.
import { ALTERNATIVES, CROPS, DEFAULTS_NOTE, FIELDS, POOLING_TIP, RESIDUE_METHODS, SMOKE_SETTINGS } from '../lib/config.js';
import { compareBurn, summaryText } from '../lib/calc.js';
import { loadPm25, loadWind } from '../lib/data.js';
import { bahtText, clockText, netText, parseNumber } from '../lib/format.js';
import { compassTh } from '../lib/geo.js';
import { LOCATION_ERRORS, deviceStorage, getPosition, loadPlace, savePlace } from '../lib/place.js';
import { pm25Band } from '../lib/pm25.js';
import { contactsNear } from '../lib/contacts.js';
import { SOURCES } from '../lib/sources.js';
import { card, el, sourceNote } from './ui.js';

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

function tipCard(tip, watch, crop) {
  const extra = crop === 'rice' ? tip.riceExtra : null;
  return el('section', { class: watch ? 'card card--watch' : 'card' }, el('h3', {}, tip.title), el('p', {}, tip.detail), tip.source ? sourceNote(tip.source) : null,
    extra ? el('p', {}, extra.text) : null, extra ? sourceNote(extra.source) : null);
}

function windLines(wind) {
  if (!wind.ok) return [el('p', {}, UNAVAILABLE)];
  const text = wind.speedKmh < SMOKE_SETTINGS.calmKmh
    ? 'วันนี้ลมนิ่ง ถ้าเผา ควันมีโอกาสค้างอยู่ใกล้บ้านและหมู่บ้าน'
    : `ลมพัดไปทางทิศ${compassTh(wind.fromDeg + 180)} ถ้าเผา ควันมีโอกาสลอยไปทางนั้น`;
  return [el('p', {}, text), el('p', { class: 'muted' }, `ข้อมูลเวลา ${clockText(wind.time)}`), sourceNote('wind', 'smokeRules')];
}

function pmLines(pm) {
  const band = pm.ok ? pm25Band(pm.mean24h) : null;
  if (!band) return [el('p', {}, UNAVAILABLE)];
  return [
    el('p', {}, `ฝุ่น PM2.5 เฉลี่ย 24 ชม. ${pm.mean24h.toFixed(1)} µg/m³ (${band.label}) · ค่าจากแบบจำลอง`),
    el('p', { class: 'muted' }, `ข้อมูลเวลา ${clockText(pm.time)}`),
    sourceNote('pm25Model', 'pcdBands'),
  ];
}

export function renderFarmer(root) {
  let active = true;
  let crop = 'rice';
  let method = null; // how the farmer handles the residue today; optional, never saved
  let farm = null;
  let weatherSeq = 0;
  const readers = {}; // field key -> () => baht per rai
  const refreshers = []; // keep choice fields' extras in step with the selection

  const areaInput = el('input', { id: 'farmer-area', type: 'text', inputmode: 'decimal', autocomplete: 'off' });
  const fieldsBox = el('div', {});
  const yieldInput = el('input', { id: 'farmer-yield', type: 'text', inputmode: 'decimal', autocomplete: 'off' });
  yieldInput.addEventListener('input', () => update());
  const yieldBox = el('div', { class: 'field' },
    el('label', { for: 'farmer-yield' }, 'ผลผลิตอ้อย\u00a0', el('span', { class: 'nowrap' }, '(ตัน/ไร่)')),
    yieldInput,
    el('p', { class: 'muted' }, 'ใช้คิดเงินช่วยที่จ่ายเป็นบาทต่อตัน'));
  const cropButtons = CROP_ORDER.map((key) => el('button', {
    class: 'btn',
    type: 'button',
    onclick: () => {
      if (key === crop) return;
      crop = key; // the area stays; the other fields go back to this crop's defaults
      buildFields();
      update();
      showContacts();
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
      yieldInput.value = '';
      method = null;
      buildFields();
      update();
    },
  }, 'ล้างค่า');
  const copyNote = el('div', { 'aria-live': 'polite' });
  const altBox = el('div', {});
  const contactsBox = card('คนรับจ้างและคนรับซื้อแถวนี้');
  const weatherCard = card('อากาศที่ไร่ตอนนี้');
  weatherCard.setAttribute('aria-live', 'polite');

  const yieldTon = () => {
    const y = parseNumber(yieldInput.value);
    return Number.isFinite(y) && y > 0 ? y : 0;
  };

  // A field with fixed values from a source: a list to pick from, plus "ใส่ตัวเลขเอง" for anything else.
  function choiceField(f, label, choices) {
    const id = `farmer-${f.key}`;
    const select = el('select', { id }, choices.map((c, i) => el('option', { value: String(i) }, c.label)),
      el('option', { value: 'custom' }, 'ใส่ตัวเลขเอง'));
    const custom = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': `${label} (บาท/ไร่)`, placeholder: 'บาท/ไร่' });
    const needYield = el('p', { class: 'muted' }, 'ใส่ผลผลิตอ้อย (ตัน/ไร่) ด้านบนก่อน ตัวเลือกนี้คิดเป็นบาทต่อตัน');
    const srcBox = el('div', {});
    const chosen = () => choices[Number(select.value)] ?? null; // null = "ใส่ตัวเลขเอง"
    readers[f.key] = () => {
      const c = chosen();
      if (!c) return parseNumber(custom.value);
      return c.perTon ? c.value * yieldTon() : c.value;
    };
    refreshers.push(() => {
      const c = chosen();
      custom.hidden = c !== null;
      needYield.hidden = !(c?.perTon && yieldTon() === 0);
      srcBox.replaceChildren(...(c?.source ? [sourceNote(c.source)] : []));
    });
    select.addEventListener('change', update);
    custom.addEventListener('input', update);
    return [el('label', { for: id }, `${label}\u00a0`, el('span', { class: 'nowrap' }, '(บาท/ไร่)')), select, custom, needYield, srcBox];
  }

  function freeField(f, label) {
    const input = el('input', { id: `farmer-${f.key}`, type: 'text', inputmode: 'decimal', autocomplete: 'off' });
    input.value = String(CROPS[crop].defaults[f.key]);
    input.addEventListener('input', update);
    readers[f.key] = () => parseNumber(input.value);
    const note = CROPS[crop].notes?.[f.key];
    return [
      el('label', { for: input.id }, `${label}\u00a0`, el('span', { class: 'nowrap' }, '(บาท/ไร่)')),
      input,
      f.hint ? el('p', { class: 'muted' }, f.hint) : null,
      note ? el('p', { class: 'muted' }, note.hint) : null,
      note ? sourceNote(note.source) : null,
    ];
  }

  function buildFields() {
    const { residue, choices, perTonYield } = CROPS[crop];
    refreshers.length = 0;
    yieldBox.hidden = !perTonYield;
    const group = (key, title) => el(
      'fieldset',
      {},
      el('legend', {}, title),
      FIELDS.filter((f) => f.group === key).map((f) => {
        const label = f.label.replaceAll('{residue}', residue);
        const list = choices?.[f.key];
        return el('div', { class: 'field' }, list ? choiceField(f, label, list) : freeField(f, label));
      }),
    );
    fieldsBox.replaceChildren(group('noBurn', 'ถ้าไม่เผา'), group('burn', 'ถ้าเผา'));
  }

  function currentInput() {
    const input = { areaRai: parseNumber(areaInput.value) };
    for (const f of FIELDS) input[f.key] = readers[f.key]();
    input.residueMethod = method;
    return input;
  }

  function update() {
    cropButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(CROP_ORDER[i] === crop)));
    methodLegend.textContent = `ตอนนี้จัดการ${CROPS[crop].residue}ยังไง (ไม่บังคับ)`;
    methodButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(RESIDUE_METHODS[i] === method)));
    copyNote.replaceChildren();
    refreshers.forEach((r) => r());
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
      ? [tipCard(POOLING_TIP, true, crop), ...alts]
      : [...alts, tipCard(POOLING_TIP, false, crop)]));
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

  function contactItem(c) {
    const links = [
      c.phone ? el('a', { class: 'btn', href: `tel:${c.phone}`, 'aria-label': `โทร ${c.name}` }, 'โทร') : null,
      c.line ? el('a', { class: 'btn', href: c.line, target: '_blank', rel: 'noopener', 'aria-label': `LINE ${c.name}` }, 'LINE') : null,
    ];
    const priced = c.priceNote && Object.hasOwn(SOURCES, c.source);
    return el('section', { class: 'card card--neutral' },
      el('h3', {}, c.name),
      el('p', {}, c.services),
      el('p', { class: 'muted' }, `ห่าง ~${Math.max(1, Math.round(c.km)).toLocaleString('th-TH')} กม. · ${c.area.label}`),
      c.kind === 'group' ? el('p', {}, 'นัดเพื่อนบ้านไถพร้อมกัน ต่อราคาได้') : null,
      priced ? el('p', {}, c.priceNote) : null,
      priced ? sourceNote(c.source) : null,
      el('p', { class: 'muted' }, `ยินยอมให้ลงเมื่อ ${c.consentDate}`),
      el('div', { class: 'choices' }, links));
  }

  function showContacts() {
    const head = el('h2', {}, 'คนรับจ้างและคนรับซื้อแถวนี้');
    const disclaimer = el('p', { class: 'muted' }, 'แอปรวมรายชื่อเท่านั้น ไม่รับประกันงาน ตกลงราคากันเองก่อนเริ่มงาน');
    if (!farm) {
      contactsBox.replaceChildren(head, el('p', {}, 'กด "ใช้ตำแหน่งตอนนี้" ในการ์ดอากาศด้านล่าง เพื่อดูคนรับงานแถวไร่'), disclaimer);
      return;
    }
    const found = contactsNear(farm, crop);
    if (found.length) {
      contactsBox.replaceChildren(head, ...found.map(contactItem), disclaimer);
      return;
    }
    contactsBox.replaceChildren(
      head,
      el('p', {}, 'ยังไม่มีในพื้นที่นี้'),
      el('p', {}, el('a', { href: 'https://emachine.doae.go.th', target: '_blank', rel: 'noopener' }, 'ดูทะเบียนเครื่องจักรกลเกษตร (กรมส่งเสริมการเกษตร)')),
      el('p', {}, el('a', { href: 'https://github.com/jamesjem/Elemental-hackathon/issues/new', target: '_blank', rel: 'noopener' }, 'อยากลงรายชื่อ ติดต่อทีม')),
      el('p', { class: 'muted' }, 'หน้านั้นเปิดให้ทุกคนเห็น อย่าใส่เบอร์โทร ทีมจะติดต่อกลับ'),
      sourceNote('doaeRegistry'),
      disclaimer);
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
      showContacts();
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
    yieldBox,
    methodBox,
    el('p', { class: 'card card--watch' }, DEFAULTS_NOTE),
    fieldsBox,
    resultCard,
    el('div', { class: 'choices' }, copyBtn, clearBtn),
    copyNote,
    el('h2', {}, 'ทางเลือกแทนการเผา'),
    altBox,
    contactsBox,
    weatherCard,
  );
  areaInput.addEventListener('input', update);
  buildFields();
  update();
  showContacts();
  showWeather();

  return () => {
    active = false;
  };
}
