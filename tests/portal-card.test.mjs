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
const { statusPill, rowHtml, isClosed, matchesHome, matchesFunding, matchesLanguage, matchesProfile, checklistDone, emptyBrowseMessage, icsText } = sandbox.window.ScholarApp;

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

test('home-country filter hides awards closed to that nationality', () => {
  assert.equal(matchesHome({ homeCountries: ['Nepal'] }, 'Nepal'), true);
  assert.equal(matchesHome({ homeCountries: ['Nepal'] }, 'India'), false);
  assert.equal(matchesHome({ homeExclude: ['Nepal'] }, 'Nepal'), false);
  assert.equal(matchesHome({ homeCountries: ['*'] }, 'India'), true);
  assert.equal(matchesHome({}, 'Nepal'), true);
});

test('empty browse message names the active filters', () => {
  const text = emptyBrowseMessage({ level: 'phd', country: 'South Korea', home: 'Nepal', funding: 'full', language: 'english', q: '' });
  assert.match(text, /PhD/);
  assert.match(text, /South Korea/);
  assert.match(text, /Nepal/);
  assert.match(text, /Full funding/);
  assert.match(text, /English-taught/);
});

test('funding and language filters use the catalogue fields', () => {
  assert.equal(matchesFunding({ funding: 'full' }, 'full'), true);
  assert.equal(matchesFunding({ funding: 'partial' }, 'full'), false);
  assert.equal(matchesFunding({ funding: 'tuition' }, 'partial'), true);
  assert.equal(matchesLanguage({ language: 'english' }, 'english'), true);
  assert.equal(matchesLanguage({ language: 'language_year' }, 'english'), false);
});

test('profile feed keeps open awards that match level, field, and nationality', () => {
  const open = {
    deadline: '2027-06-01', deadlineStatus: 'expected',
    levels: ['masters'], fields: ['Medicine & health'], homeCountries: ['Nepal']
  };
  assert.equal(matchesProfile(open, { home: 'Nepal', level: 'masters', field: 'Medicine & health' }), true);
  assert.equal(matchesProfile(open, { home: 'India', level: 'masters', field: 'Medicine & health' }), false);
  assert.equal(matchesProfile({ ...open, deadlineStatus: 'closed' }, { level: 'masters' }), false);
});

test('checklist progress counts ticked items only', () => {
  assert.equal(checklistDone({ checks: { page: true, docs: true } }), 2);
  assert.equal(checklistDone({}), 0);
});

test('calendar export marks expected dates and includes the official link', () => {
  const ics = icsText({
    id: 't', name: 'Test Award', deadline: '2027-01-15', deadlineStatus: 'expected',
    officialUrl: 'https://example.com/award'
  });
  assert.match(ics, /DTSTART;VALUE=DATE:20270115/);
  assert.match(ics, /Expected date/);
  assert.match(ics, /https:\/\/example.com\/award/);
});

test('open catalogue rows without a date are not treated as closed', () => {
  const s = {
    id: 'dd', name: 'Directory', location: 'Germany', countryCode: 'Germany',
    deadline: '', deadlineNote: 'See official database', deadlineStatus: 'expected',
    levels: ['masters'], fields: ['Any field'], fit: 'verify'
  };
  assert.equal(isClosed(s), false);
});
