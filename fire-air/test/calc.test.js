import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareBurn, summaryText } from '../web/lib/calc.js';
import { CROPS, FIELDS, RESIDUE_METHODS } from '../web/lib/config.js';

const base = { areaRai: 10, burnCost: 0, machineCost: 300, transportCost: 0, residueIncome: 0, support: 0, nutrientLoss: 350, penalty: 0 };
const zeros = { burnCash: 0, noBurnCash: 0, burnHiddenLoss: 0, cashGap: 0 };

test('rice defaults: not burning costs cash today, burning costs fertilizer later', () => {
  const r = compareBurn(base);
  assert.deepEqual(r.perRai, { burnCash: 0, noBurnCash: -300, burnHiddenLoss: 350, cashGap: -300 });
  assert.deepEqual(r.total, { burnCash: 0, noBurnCash: -3000, burnHiddenLoss: 3500, cashGap: -3000 });
  assert.equal(r.noBurnCostsMore, true);
  assert.equal(r.hasInput, true);
});

test('selling residue can make not burning pay today', () => {
  const r = compareBurn({ ...base, residueIncome: 400 });
  assert.equal(r.perRai.noBurnCash, 100);
  assert.equal(r.total.cashGap, 1000);
  assert.equal(r.noBurnCostsMore, false);
});

test("risk and fertilizer loss never mix into today's cash", () => {
  const r = compareBurn({ ...base, penalty: 200, burnCost: 20 });
  assert.equal(r.perRai.burnCash, -20);
  assert.equal(r.perRai.burnHiddenLoss, 550);
});

test('area zero and empty input give clean zeros', () => {
  const empty = { areaRai: 0, burnCost: 0, machineCost: 0, transportCost: 0, residueIncome: 0, support: 0, nutrientLoss: 0, penalty: 0 };
  assert.equal(compareBurn(empty).hasInput, false);
  assert.deepEqual(compareBurn(empty).total, zeros);
  assert.deepEqual(compareBurn({ ...base, areaRai: 0 }).total, zeros);
});

test('every crop defines every calculator field', () => {
  const keys = FIELDS.map((f) => f.key).sort();
  for (const crop of Object.values(CROPS)) assert.deepEqual(Object.keys(crop.defaults).sort(), keys);
});

test('summaryText is a plain-Thai record for interview notes', () => {
  const s = summaryText('rice', base, compareBurn(base), new Date('2026-12-05T12:10:00Z'));
  assert.equal(s.split('\n').length, 8);
  for (const part of [/ประมาณการ/, /พืช: ข้าว/, /10 ไร่/, /ขายฟางข้าว 0/, /เงินเหลือเข้ากระเป๋าจริง \(วันนี้\): เผา 0 บาท/, /ไม่เผา จ่าย 3,000 บาท/, /3,500 บาท/, /19:10/]) assert.match(s, part);
});

test('summaryText with no area shows the per-rai numbers, like the screen', () => {
  const noArea = { ...base, areaRai: 0 };
  const lines = summaryText('rice', noArea, compareBurn(noArea), new Date('2026-12-05T12:10:00Z')).split('\n');
  assert.equal(lines[1], 'พืช: ข้าว · ยังไม่ได้ใส่พื้นที่ (ตัวเลขต่อ 1 ไร่)');
  assert.match(lines[5], /ไม่เผา จ่าย 300 บาท/);
  assert.match(lines[6], /350 บาท/);
});

test("summaryText line 3 gives the farmer's current residue method", () => {
  const at = (input) => summaryText('rice', input, compareBurn(input), new Date('2026-12-05T12:10:00Z')).split('\n')[2];
  assert.equal(at({ ...base, residueMethod: 'ไถกลบ' }), 'วิธีจัดการฟางข้าวตอนนี้: ไถกลบ');
  assert.equal(at(base), 'วิธีจัดการฟางข้าวตอนนี้: ไม่ได้ระบุ');
  assert.equal(at({ ...base, residueMethod: null }), 'วิธีจัดการฟางข้าวตอนนี้: ไม่ได้ระบุ');
});

test('compareBurn ignores the residue method', () => {
  assert.deepEqual(compareBurn({ ...base, residueMethod: 'เผา' }), compareBurn(base));
});

test('RESIDUE_METHODS keeps burning off the top of the list', () => {
  assert.deepEqual(RESIDUE_METHODS, ['ไถกลบ', 'ขายหรือให้คนมาเก็บ', 'ทิ้งไว้ในแปลง', 'เผา', 'อื่นๆ']);
});
