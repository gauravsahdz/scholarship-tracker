// scripts/validate-scholarships.mjs
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const FITS = new Set(['good', 'verify', 'exp', 'ineligible']);
const DSTAT = new Set(['confirmed', 'expected', 'closed']);
const LANG = new Set(['english', 'language_year', 'local']);
const REQUIRED = [
  'id','name','countryCode','location','deadline','deadlineNote','deadlineStatus',
  'intake','tuition','hostelFood','allowance','fit','eligibility','notes','language',
  'hostelLikely','officialUrl','applyUrl','examDate'
];

export function validateScholarships(data) {
  const errors = [];
  if (!data || typeof data !== 'object') return { ok: false, errors: ['root must be object'] };
  if (!data.meta || typeof data.meta !== 'object') errors.push('meta missing');
  else {
    for (const k of ['lastUpdated','researchedNote','profileSummary']) {
      if (!data.meta[k] || typeof data.meta[k] !== 'string') errors.push(`meta.${k} required string`);
    }
  }
  if (!Array.isArray(data.scholarships)) errors.push('scholarships must be array');
  else {
    const ids = new Set();
    data.scholarships.forEach((s, i) => {
      const p = `scholarships[${i}]`;
      if (!s || typeof s !== 'object') { errors.push(`${p} must be object`); return; }
      for (const k of REQUIRED) {
        if (!(k in s)) errors.push(`${p}.${k} missing`);
      }
      if (s.id) {
        if (ids.has(s.id)) errors.push(`duplicate id ${s.id}`);
        ids.add(s.id);
      }
      if (s.fit && !FITS.has(s.fit)) errors.push(`${p}.fit invalid`);
      if (s.deadlineStatus && !DSTAT.has(s.deadlineStatus)) errors.push(`${p}.deadlineStatus invalid`);
      if (s.language && !LANG.has(s.language)) errors.push(`${p}.language invalid`);
      if ('hostelLikely' in s && typeof s.hostelLikely !== 'boolean') errors.push(`${p}.hostelLikely must be boolean`);
      if (s.deadline !== '' && s.deadline != null && !/^\d{4}-\d{2}-\d{2}$/.test(s.deadline)) {
        errors.push(`${p}.deadline must be YYYY-MM-DD or empty`);
      }
      for (const u of ['officialUrl','applyUrl']) {
        if (s[u] && typeof s[u] === 'string' && s[u] !== '' && !/^https?:\/\//i.test(s[u])) {
          errors.push(`${p}.${u} must be http(s) URL`);
        }
      }
    });
  }
  return { ok: errors.length === 0, errors };
}

if (process.argv[1] && process.argv[1].endsWith('validate-scholarships.mjs')) {
  const path = process.argv[2] || 'scholarships.json';
  const data = JSON.parse(readFileSync(path, 'utf8'));
  const r = validateScholarships(data);
  if (!r.ok) {
    console.error(r.errors.join('\n'));
    process.exit(1);
  }
  console.log(`OK: ${data.scholarships.length} scholarships`);
}