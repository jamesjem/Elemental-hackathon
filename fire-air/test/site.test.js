import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = fileURLToPath(new URL('../web/', import.meta.url));
const SITE_EXT = /\.(html|css|js|json|webmanifest|svg)$/;

function webFiles({ withVendor = false } = {}) {
  return readdirSync(WEB, { recursive: true })
    .map((p) => p.split('\\').join('/'))
    .filter((p) => SITE_EXT.test(p) && !p.startsWith('data/') && (withVendor || !p.startsWith('vendor/')));
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('color pairs reach WCAG AAA 7:1', () => {
  const css = readFileSync(join(WEB, 'styles.css'), 'utf8');
  const v = Object.fromEntries([...css.matchAll(/--([a-z-]+):\s*(#[0-9A-Fa-f]{6})\b/g)].map((m) => [m[1], m[2]]));
  const pairs = [['text', 'page'], ['text', 'card'], ['text-muted', 'card'], ['text-muted', 'page'], ['on-primary', 'primary'],
    ['primary', 'card'], ['ok-text', 'ok-bg'], ['risk-text', 'risk-bg'], ['watch-text', 'watch-bg'], ['text', 'neutral-bg']];
  for (const [fg, bg] of pairs) {
    assert.ok(v[fg] && v[bg], `missing --${fg} or --${bg}`);
    const c = contrast(v[fg], v[bg]);
    assert.ok(c >= 7, `--${fg} on --${bg} is ${c.toFixed(2)}:1`);
  }
});

test('copy avoids words the master spec bans', () => {
  for (const p of webFiles()) assert.ok(!/ชีวมวล|มูลค่าสุทธิ/.test(readFileSync(join(WEB, p), 'utf8')), p);
});

test('our code never builds HTML from strings', () => {
  for (const p of webFiles().filter((f) => f.endsWith('.js'))) {
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML/.test(readFileSync(join(WEB, p), 'utf8')), p);
  }
});

test('precache.json lists exactly the app files', () => {
  const list = JSON.parse(readFileSync(join(WEB, 'precache.json'), 'utf8'));
  assert.ok(list.includes('./'));
  const expected = webFiles({ withVendor: true }).filter((p) => p !== 'sw.js' && p !== 'precache.json').sort();
  assert.deepEqual(list.filter((p) => p !== './').sort(), expected);
});

test('the page shows a loading line until the first view renders', () => {
  assert.match(readFileSync(join(WEB, 'index.html'), 'utf8'), /<main id="view"><p class="muted">กำลังโหลด…<\/p><\/main>/);
});
