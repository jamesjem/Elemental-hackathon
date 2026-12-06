import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { SOURCES } from '../web/lib/sources.js';
import { CROPS } from '../web/lib/config.js';

const WEB = join(import.meta.dirname, '..', 'web');

test('every source has an org and a title, and a link or a reason it has none', () => {
  for (const [id, s] of Object.entries(SOURCES)) {
    assert.ok(s.org && s.title, id);
    assert.ok(s.url ? s.url.startsWith('https://') : s.note, id);
  }
});

test('every sourceNote() id used in the views exists', () => {
  const dir = join(WEB, 'views');
  for (const file of readdirSync(dir)) {
    const code = readFileSync(join(dir, file), 'utf8');
    for (const call of code.matchAll(/sourceNote\(([^)]*)\)/g)) {
      for (const [, id] of call[1].matchAll(/'(\w+)'/g)) assert.ok(SOURCES[id], `${file}: ${id}`);
    }
  }
});

test('every non-zero choice and every note in the crop data cites a known source', () => {
  for (const [crop, c] of Object.entries(CROPS)) {
    for (const [field, list] of Object.entries(c.choices ?? {})) {
      for (const choice of list) {
        if (choice.value !== 0) assert.ok(SOURCES[choice.source], `${crop}.${field}: ${choice.label}`);
        if (choice.perTon) assert.ok(c.perTonYield, `${crop} needs a yield box for ${choice.label}`);
      }
    }
    for (const [field, note] of Object.entries(c.notes ?? {})) assert.ok(SOURCES[note.source], `${crop}.${field}`);
  }
});
