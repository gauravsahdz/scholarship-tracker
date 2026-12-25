// tests/embedded-sync.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('js/data.js deep-equals scholarships.json', () => {
  const json = JSON.parse(readFileSync(resolve(root, 'scholarships.json'), 'utf8'));
  const src = readFileSync(resolve(root, 'js/data.js'), 'utf8');
  const m = src.match(/^window\.SCHOLARSHIP_DATA=(.*);\n$/s);
  assert.ok(m, 'SCHOLARSHIP_DATA assignment not found');
  assert.deepEqual(JSON.parse(m[1]), json);
});
