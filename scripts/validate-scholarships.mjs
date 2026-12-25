// scripts/validate-scholarships.mjs
import { readFileSync } from 'node:fs';

const FITS = new Set(['good', 'verify', 'exp', 'ineligible']);
const DSTAT = new Set(['confirmed', 'expected', 'closed']);
const LANG = new Set(['english', 'language_year', 'local']);
const LEVELS = new Set(['ug', 'masters', 'phd']);
const FUNDING = new Set(['full', 'partial', 'tuition']);
export const DISCIPLINES = [
  'Any field',
  'Agriculture & plant sciences',
  'Engineering & technology',
  'Computer science & IT',
  'Medicine & health',
  'Natural sciences',
  'Business & economics',
  'Social sciences & humanities',
  'Law',
  'Education',
  'Arts & design',
  'Architecture',
];
export const AG_FIELDS = [
  'Agronomy',
  'Horticulture',
  'Genetics & Plant Breeding',
  'Plant Pathology',
  'Entomology',
  'Soil Science',
  'Agricultural Economics',
  'Agricultural Extension',
  'Seed Science & Technology',
  'Agricultural Biotechnology',
  'Plant Physiology',
  'Nematology',
  'Agricultural Statistics',
  'Agribusiness Management',
  'Food Science & Technology',
  'Forestry / Agroforestry',
];
const FIELD_SET = new Set([...DISCIPLINES, ...AG_FIELDS]);
const REQUIRED = [
  'id', 'name', 'countryCode', 'location', 'deadline', 'deadlineNote', 'deadlineStatus',
  'intake', 'tuition', 'hostelFood', 'allowance', 'fit', 'eligibility', 'notes', 'afterStudy',
  'language', 'hostelLikely', 'officialUrl', 'applyUrl', 'examDate', 'fields', 'levels',
  'funding', 'whoFor'
];

export function validateScholarships(data) {
  const errors = [];
  if (!data || typeof data !== 'object') return { ok: false, errors: ['root must be object'] };
  if (!data.meta || typeof data.meta !== 'object') errors.push('meta missing');
  else {
    for (const k of ['lastUpdated', 'researchedNote']) {
      if (!data.meta[k] || typeof data.meta[k] !== 'string') errors.push(`meta.${k} required string`);
    }
    if (!data.meta.siteSummary && !data.meta.profileSummary) {
      errors.push('meta.siteSummary required string');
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
      if ('fit' in s && !FITS.has(s.fit)) errors.push(`${p}.fit invalid`);
      if ('deadlineStatus' in s && !DSTAT.has(s.deadlineStatus)) errors.push(`${p}.deadlineStatus invalid`);
      if ('language' in s && !LANG.has(s.language)) errors.push(`${p}.language invalid`);
      if ('funding' in s && !FUNDING.has(s.funding)) errors.push(`${p}.funding invalid`);
      if ('hostelLikely' in s && typeof s.hostelLikely !== 'boolean') errors.push(`${p}.hostelLikely must be boolean`);
      if ('afterStudy' in s && (typeof s.afterStudy !== 'string' || !s.afterStudy.trim())) {
        errors.push(`${p}.afterStudy must be non-empty string`);
      }
      if ('whoFor' in s && (typeof s.whoFor !== 'string' || !s.whoFor.trim())) {
        errors.push(`${p}.whoFor must be non-empty string`);
      }
      for (const key of ['homeCountries', 'homeExclude']) {
        if (!(key in s)) continue;
        if (!Array.isArray(s[key]) || s[key].some((item) => typeof item !== 'string' || !item.trim())) {
          errors.push(`${p}.${key} must be an array of strings`);
        }
      }
      if ('levels' in s) {
        if (!Array.isArray(s.levels) || s.levels.length === 0) errors.push(`${p}.levels must be non-empty array`);
        else {
          for (const lv of s.levels) {
            if (!LEVELS.has(lv)) errors.push(`${p}.levels invalid value: ${lv}`);
          }
        }
      }
      if ('fields' in s) {
        if (!Array.isArray(s.fields) || s.fields.length === 0) errors.push(`${p}.fields must be non-empty array`);
        else {
          const seen = new Set();
          for (const f of s.fields) {
            if (!FIELD_SET.has(f)) errors.push(`${p}.fields invalid value: ${f}`);
            if (seen.has(f)) errors.push(`${p}.fields duplicate: ${f}`);
            seen.add(f);
          }
        }
      }
      const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(s.deadline);
      if (s.deadlineStatus === 'confirmed') {
        if (!dateOk) errors.push(`${p}.deadline required (YYYY-MM-DD) when deadlineStatus is confirmed`);
      } else if (s.deadlineStatus === 'expected') {
        if (s.deadline && !dateOk) errors.push(`${p}.deadline must be YYYY-MM-DD or empty`);
        if (!s.deadline && !(s.deadlineNote && String(s.deadlineNote).trim())) {
          errors.push(`${p}.deadline or deadlineNote required when deadlineStatus is expected`);
        }
      } else if (s.deadline !== '' && s.deadline != null && !dateOk) {
        errors.push(`${p}.deadline must be YYYY-MM-DD or empty`);
      }
      for (const u of ['officialUrl', 'applyUrl']) {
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
