// tests/portal-card.test.mjs — card() deadline badge rules from index.html
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = readFileSync(resolve(root, 'index.html'), 'utf8')
  .split('<script>')[1]
  .split('</script>')[0]
  .replace(/\nboot\(\);?\s*$/, '');

const sandbox = { document: null, localStorage: { getItem: () => '{}', setItem: () => {} }, JSON, Date, Math, Set, console };
vm.createContext(sandbox);
vm.runInContext(script, sandbox);
const { card, mapS } = sandbox;

test('card shows calendar date and note for expected deadline', () => {
  const x = mapS({
    id: 't', name: 'T', countryCode: 'X', location: 'L',
    deadline: '2027-01-15', deadlineNote: 'not confirmed yet', deadlineStatus: 'expected',
    intake: 'i', tuition: 't', hostelFood: 'h', allowance: 'a', fit: 'good',
    eligibility: 'e', notes: 'n', afterMasters: 'Must return to Nepal for 2 years.', language: 'english', hostelLikely: false,
    officialUrl: 'https://example.com', applyUrl: '', examDate: '',
    fields: ['Horticulture', 'Agronomy']
  });
  const html = card(x);
  assert.match(html, /Expected ~ 15 Jan 2027/);
  assert.match(html, /not confirmed yet/);
  assert.match(html, /~\d+ days left/);
  assert.match(html, /Horticulture/);
  assert.match(html, /After master’s/);
  assert.match(html, /Must return to Nepal for 2 years/);
  assert.doesNotMatch(html, /null days left/);
});

test('card uses note in badge when expected status lacks a date', () => {
  const x = mapS({
    id: 't', name: 'T', countryCode: 'X', location: 'L',
    deadline: '', deadlineNote: 'Date unclear — check portal', deadlineStatus: 'expected',
    intake: 'i', tuition: 't', hostelFood: 'h', allowance: 'a', fit: 'good',
    eligibility: 'e', notes: 'n', afterMasters: 'Find a job yourself to stay.', language: 'english', hostelLikely: false,
    officialUrl: 'https://example.com', applyUrl: '', examDate: '',
    fields: ['Soil Science']
  });
  const html = card(x);
  assert.match(html, /Date unclear — check portal/);
  assert.match(html, /Find a job yourself to stay/);
  assert.doesNotMatch(html, /null days left/);
});