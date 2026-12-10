// tests/embedded-sync.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function extractEmbedded(html) {
  const m = html.match(/const EMBEDDED=(.*?);\n(?=function mapS)/s);
  assert.ok(m, 'EMBEDDED block not found in index.html');
  return JSON.parse(m[1]);
}

test('EMBEDDED deep-equals scholarships.json', () => {
  const json = JSON.parse(readFileSync(resolve(root, 'scholarships.json'), 'utf8'));
  const html = readFileSync(resolve(root, 'index.html'), 'utf8');
  const embedded = extractEmbedded(html);
  assert.deepEqual(embedded, json);
});