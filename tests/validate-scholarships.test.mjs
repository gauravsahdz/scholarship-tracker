// tests/validate-scholarships.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateScholarships } from '../scripts/validate-scholarships.mjs';

const meta = {
  lastUpdated: '2026-12-25T00:00:00+05:30',
  researchedNote: 'Confirm on official links.',
  siteSummary: 'Free scholarships for every student'
};

function sample(over = {}) {
  return {
    id: 'naf',
    name: 'Nepal Aid Fund',
    countryCode: 'India',
    location: 'India',
    deadline: '2027-05-29',
    deadlineNote: 'Usually Apr/May',
    deadlineStatus: 'expected',
    intake: '2027-28',
    tuition: 'Scheme-funded',
    hostelFood: 'Hostel often available',
    allowance: 'Per notice',
    fit: 'good',
    eligibility: 'Nepali citizens.',
    notes: 'Apply via embassy.',
    afterStudy: 'No job from the fund.',
    language: 'english',
    hostelLikely: true,
    officialUrl: 'https://www.indembkathmandu.gov.in/naf',
    applyUrl: 'https://www.indembkathmandu.gov.in/naf',
    examDate: '',
    fields: ['Agriculture & plant sciences'],
    levels: ['masters'],
    funding: 'full',
    whoFor: 'Nepali citizens',
    ...over
  };
}

test('rejects missing meta.lastUpdated', () => {
  const r = validateScholarships({ meta: {}, scholarships: [] });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => e.includes('lastUpdated')));
});

test('rejects scholarship missing applyUrl key', () => {
  const s = sample();
  delete s.applyUrl;
  const r = validateScholarships({ meta, scholarships: [s] });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => e.includes('applyUrl')));
});

test('accepts valid minimal document', () => {
  const r = validateScholarships({ meta, scholarships: [sample()] });
  assert.equal(r.ok, true, r.errors.join('; '));
});

test('accepts expected catalogue rows with a note and no single date', () => {
  const r = validateScholarships({
    meta,
    scholarships: [sample({
      id: 'emjm',
      deadline: '',
      deadlineNote: 'Each programme sets its own date.',
      deadlineStatus: 'expected',
      fields: ['Any field'],
      levels: ['masters']
    })]
  });
  assert.equal(r.ok, true, r.errors.join('; '));
});

test('rejects empty enum strings when key present', () => {
  for (const field of ['fit', 'deadlineStatus', 'language']) {
    const r = validateScholarships({ meta, scholarships: [sample({ [field]: '' })] });
    assert.equal(r.ok, false, `${field} empty string should fail`);
  }
});

test('requires YYYY-MM-DD deadline when status is confirmed', () => {
  const r = validateScholarships({
    meta,
    scholarships: [sample({ deadline: '', deadlineStatus: 'confirmed' })]
  });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => e.includes('deadline required')));
});

test('live catalog stays valid and covers levels and original ids', async () => {
  const { readFileSync } = await import('node:fs');
  const data = JSON.parse(readFileSync(new URL('../scholarships.json', import.meta.url), 'utf8'));
  const r = validateScholarships(data);
  assert.equal(r.ok, true, r.errors.join('; '));
  const ids = new Set(data.scholarships.map(s => s.id));
  for (const id of ['ph', 'em', 'sh', 'csc', 'tb', 'gks', 'icc', 'naf', 'wur', 'mx', 'da', 'cv', 'aa', 'fb', 'dsu', 'od', 'si', 'rh', 'jj', 'gr', 'nl']) {
    assert.ok(ids.has(id), `missing id ${id}`);
  }
  const levels = new Set(data.scholarships.flatMap(s => s.levels));
  assert.ok(levels.has('ug') && levels.has('masters') && levels.has('phd'));
  const fields = new Set(data.scholarships.flatMap(s => s.fields));
  assert.ok(fields.has('Medicine & health'));
  assert.ok(fields.has('Engineering & technology'));
  assert.ok(fields.has('Any field'));
});
