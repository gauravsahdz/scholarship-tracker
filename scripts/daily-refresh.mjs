// scripts/daily-refresh.mjs — close expired dates, ping official pages, stamp lastUpdated
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateScholarships } from './validate-scholarships.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const jsonPath = resolve(root, 'scholarships.json');

function istStamp(date = new Date()) {
  const offsetMs = 5.5 * 60 * 60 * 1000;
  const local = new Date(date.getTime() + offsetMs);
  const pad = (n) => String(n).padStart(2, '0');
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}T${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}:${pad(local.getUTCSeconds())}+05:30`;
}

function todayIso(date = new Date()) {
  return istStamp(date).slice(0, 10);
}

async function ping(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: { 'user-agent': 'ScholarTracker/1.0 (daily official-page check)' }
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, status: 0, error: String(err && err.name ? err.name : err) };
  } finally {
    clearTimeout(timer);
  }
}

const data = JSON.parse(readFileSync(jsonPath, 'utf8'));
const today = todayIso();
const closed = [];
const checks = [];

for (const s of data.scholarships) {
  if ((s.deadlineStatus === 'confirmed' || s.deadlineStatus === 'expected') && s.deadline && s.deadline < today) {
    s.deadlineStatus = 'closed';
    if (!/closed/i.test(s.deadlineNote || '')) {
      s.deadlineNote = `Deadline ${s.deadline} has passed. ${s.deadlineNote || ''}`.trim();
    }
    closed.push(s.id);
  }
}

for (const s of data.scholarships) {
  const result = await ping(s.officialUrl);
  checks.push({ id: s.id, url: s.officialUrl, ...result });
}

data.meta.lastUpdated = istStamp();
data.meta.lastCheck = {
  at: data.meta.lastUpdated,
  closedNow: closed,
  officialPages: {
    ok: checks.filter((c) => c.ok).length,
    failed: checks.filter((c) => !c.ok).map((c) => c.id)
  }
};

const valid = validateScholarships(data);
if (!valid.ok) {
  console.error(valid.errors.join('\n'));
  process.exit(1);
}

writeFileSync(jsonPath, JSON.stringify(data, null, 2) + '\n');
console.log(`Daily refresh ${data.meta.lastUpdated}: closed ${closed.length}, pages ok ${data.meta.lastCheck.officialPages.ok}/${checks.length}`);
if (data.meta.lastCheck.officialPages.failed.length) {
  console.log('Unreachable:', data.meta.lastCheck.officialPages.failed.join(', '));
}
process.exit(0);
