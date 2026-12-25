// tests/portal-card.test.mjs — browse row and status rules from js/app.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = readFileSync(resolve(root, 'js/app.js'), 'utf8');
const sandbox = { window: {}, document: { getElementById: () => null }, localStorage: { getItem: () => '{}', setItem: () => {} }, URLSearchParams, console };
vm.createContext(sandbox);
vm.runInContext(script, sandbox);
const { statusPill, rowHtml, isClosed } = sandbox.window.ScholarApp;

test('row shows expected days and links to the detail page', () => {
  const s = {
    id: 't', name: 'Test Award', location: 'Korea', countryCode: 'South Korea',
    deadline: '2027-01-15', deadlineNote: 'not confirmed yet', deadlineStatus: 'expected',
    levels: ['masters'], fields: ['Any field'], fit: 'good'
  };
  const html = rowHtml(s);
  assert.match(html, /scholarship.html\?id=t/);
  assert.match(html, /Test Award/);
  assert.match(html, /~\d+ days left/);
  assert.doesNotMatch(html, /null days left/);
});

test('closed awards stay marked closed', () => {
  const s = {
    id: 'c', name: 'Closed Award', location: 'UK', countryCode: 'UK',
    deadline: '', deadlineNote: 'Closed this cycle', deadlineStatus: 'closed',
    levels: ['masters'], fields: ['Any field'], fit: 'exp'
  };
  assert.equal(isClosed(s), true);
  assert.match(statusPill(s), /Closed/);
});

test('open catalogue rows without a date are not treated as closed', () => {
  const s = {
    id: 'dd', name: 'Directory', location: 'Germany', countryCode: 'Germany',
    deadline: '', deadlineNote: 'See official database', deadlineStatus: 'expected',
    levels: ['masters'], fields: ['Any field'], fit: 'verify'
  };
  assert.equal(isClosed(s), false);
});
