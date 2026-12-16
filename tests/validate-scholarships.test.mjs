// tests/validate-scholarships.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateScholarships } from '../scripts/validate-scholarships.mjs';

test('rejects missing meta.lastUpdated', () => {
  const r = validateScholarships({ meta: {}, scholarships: [] });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => e.includes('lastUpdated')));
});

test('rejects scholarship missing applyUrl key', () => {
  const r = validateScholarships({
    meta: {
      lastUpdated: '2026-12-10T00:00:00+05:30',
      researchedNote: 'x',
      profileSummary: 'y'
    },
    scholarships: [{
      id: 'x', name: 'n', countryCode: 'India', location: 'l',
      deadline: '2027-05-01', deadlineNote: '', deadlineStatus: 'expected',
      intake: 'i', tuition: 't', hostelFood: 'h', allowance: 'a',
      fit: 'good', eligibility: 'e', notes: 'n', language: 'english',
      hostelLikely: true, officialUrl: 'https://example.com', examDate: '',
      fields: ['Horticulture']
    }]
  });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => e.includes('applyUrl')));
});

test('accepts valid minimal document', () => {
  const r = validateScholarships({
    meta: {
      lastUpdated: '2026-12-10T00:00:00+05:30',
      researchedNote: 'Confirm on official links.',
      profileSummary: 'Nepali · DOB 28 Oct 2003 · CGPA 8.30'
    },
    scholarships: [{
      id: 'naf',
      name: 'Nepal Aid Fund M.Sc. (Agriculture)',
      countryCode: 'India',
      location: 'India (via Embassy of India, Kathmandu)',
      deadline: '2027-05-29',
      deadlineNote: 'Expected Apr/May opening; last cycle closed 29 May 2026',
      deadlineStatus: 'expected',
      intake: 'Academic year 2027-28',
      tuition: 'Scheme-funded M.Sc. Agri seats',
      hostelFood: 'Confirm in notice; campus hostel often available',
      allowance: 'Per Embassy / scheme notice',
      fit: 'good',
      eligibility: 'Nepali; age ≤25 on 1 Jul of year; ≥60% B.Sc. Ag; ≥50% Class XII English. DOB 28 Oct 2003 and CGPA 8.30 fit.',
      notes: 'Offline form via Embassy site when open. Graduates only (final marksheet).',
      afterMasters: 'No job from the scheme; Nepal–India arrangements allow living/working in India; return to Nepal is optional.',
      language: 'english',
      hostelLikely: true,
      officialUrl: 'https://www.indembkathmandu.gov.in/naf',
      applyUrl: 'https://www.indembkathmandu.gov.in/naf',
      examDate: '',
      fields: ['Agronomy', 'Horticulture']
    }]
  });
  assert.equal(r.ok, true, r.errors.join('; '));
  assert.equal(r.errors.length, 0);
});

test('rejects empty enum strings when key present', () => {
  const base = {
    meta: {
      lastUpdated: '2026-12-10T00:00:00+05:30',
      researchedNote: 'x',
      profileSummary: 'y'
    },
    scholarships: [{
      id: 'x', name: 'n', countryCode: 'India', location: 'l',
      deadline: '2027-05-01', deadlineNote: '', deadlineStatus: 'expected',
      intake: 'i', tuition: 't', hostelFood: 'h', allowance: 'a',
      fit: 'good', eligibility: 'e', notes: 'n', afterMasters: 'Stay/return note', language: 'english',
      hostelLikely: true, officialUrl: 'https://example.com', applyUrl: 'https://example.com/apply', examDate: '',
      fields: ['Horticulture']
    }]
  };
  for (const field of ['fit', 'deadlineStatus', 'language']) {
    const doc = structuredClone(base);
    doc.scholarships[0][field] = '';
    const r = validateScholarships(doc);
    assert.equal(r.ok, false, `${field} empty string should fail`);
    assert.ok(r.errors.some(e => e.includes(field)), r.errors.join('; '));
  }
});

test('requires YYYY-MM-DD deadline when status is confirmed or expected', () => {
  const base = {
    meta: {
      lastUpdated: '2026-12-10T00:00:00+05:30',
      researchedNote: 'x',
      profileSummary: 'y'
    },
    scholarships: [{
      id: 'x', name: 'n', countryCode: 'India', location: 'l',
      deadline: '', deadlineNote: 'TBC', deadlineStatus: 'expected',
      intake: 'i', tuition: 't', hostelFood: 'h', allowance: 'a',
      fit: 'good', eligibility: 'e', notes: 'n', afterMasters: 'Stay/return note', language: 'english',
      hostelLikely: true, officialUrl: 'https://example.com', applyUrl: 'https://example.com/apply', examDate: '',
      fields: ['Horticulture']
    }]
  };
  let r = validateScholarships(base);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => e.includes('deadline required')));
  const confirmed = structuredClone(base);
  confirmed.scholarships[0].deadlineStatus = 'confirmed';
  r = validateScholarships(confirmed);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => e.includes('deadline required')));
});

test('includes required scheme ids from spec', async () => {
  const { readFileSync } = await import('node:fs');
  const data = JSON.parse(readFileSync(new URL('../scholarships.json', import.meta.url), 'utf8'));
  const r = validateScholarships(data);
  assert.equal(r.ok, true, r.errors.join('; '));
  const ids = new Set(data.scholarships.map(s => s.id));
  for (const id of ['ph','em','sh','csc','tb','gks','icc','naf','wur','mx','da','cv','aa','fb','dsu','od','si']) {
    assert.ok(ids.has(id), `missing id ${id}`);
  }
  assert.ok(Array.isArray(data.meta.agFields) && data.meta.agFields.length >= 10);
  for (const s of data.scholarships) {
    assert.ok(Array.isArray(s.fields) && s.fields.length > 0, `${s.id} needs fields`);
    assert.ok(typeof s.afterMasters === 'string' && s.afterMasters.trim(), `${s.id} needs afterMasters`);
  }
});