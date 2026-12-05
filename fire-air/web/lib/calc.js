import { bahtText, netText, thaiTime } from './format.js';
import { CROPS, FIELDS } from './config.js';

const num = (v) => (Number.isFinite(v) ? v : 0);

export function compareBurn(input) {
  const v = Object.fromEntries(
    ['areaRai', 'burnCost', 'machineCost', 'transportCost', 'residueIncome', 'support', 'nutrientLoss', 'penalty']
      .map((k) => [k, num(input[k])]),
  );
  const burnCash = 0 - v.burnCost;
  const noBurnCash = v.residueIncome + v.support - v.machineCost - v.transportCost;
  const perRai = {
    burnCash: burnCash + 0,
    noBurnCash: noBurnCash + 0,
    burnHiddenLoss: v.nutrientLoss + v.penalty + 0,
    cashGap: noBurnCash - burnCash + 0,
  };
  const total = Object.fromEntries(Object.entries(perRai).map(([k, x]) => [k, x * v.areaRai + 0]));
  const hasInput = FIELDS.some((f) => v[f.key] > 0);
  return { perRai, total, noBurnCostsMore: perRai.cashGap < 0, hasInput };
}

export function summaryText(cropKey, input, result, now = new Date()) {
  const crop = CROPS[cropKey];
  const fmt = (n) => num(n).toLocaleString('th-TH');
  const hasArea = num(input.areaRai) > 0;
  const shown = hasArea ? result.total : result.perRai; // same rule as the screen
  const line = (group) => FIELDS.filter((f) => f.group === group)
    .map((f) => `${f.short.replaceAll('{residue}', crop.residue)} ${fmt(input[f.key])}`).join(' · ');
  return [
    'สรุปเทียบ เผา กับ ไม่เผา (ประมาณการ)',
    hasArea
      ? `พืช: ${crop.label} · พื้นที่ ${fmt(input.areaRai)} ไร่`
      : `พืช: ${crop.label} · ยังไม่ได้ใส่พื้นที่ (ตัวเลขต่อ 1 ไร่)`,
    `วิธีจัดการ${crop.residue}ตอนนี้: ${input.residueMethod ?? 'ไม่ได้ระบุ'}`,
    `ถ้าไม่เผา (บาท/ไร่): ${line('noBurn')}`,
    `ถ้าเผา (บาท/ไร่): ${line('burn')}`,
    `เงินเหลือเข้ากระเป๋าจริง (วันนี้): เผา ${netText(shown.burnCash)} · ไม่เผา ${netText(shown.noBurnCash)}`,
    `เสียทีหลังถ้าเผา: ${bahtText(shown.burnHiddenLoss)}`,
    `บันทึกเมื่อ ${thaiTime(now.toISOString())}`,
  ].join('\n');
}
