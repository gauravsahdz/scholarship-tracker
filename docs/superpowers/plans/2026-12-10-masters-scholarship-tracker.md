# Master’s Scholarship Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a personal single-page master’s scholarship portal (horticulture/plant sciences) fed by curated `scholarships.json`, with Apply/Official links, profile-aware filters, a Last updated stamp, and a midnight official-source refresh job.

**Architecture:** Static `index.html` loads `scholarships.json` (with an embedded fallback copy for `file://` opens). A Node validator enforces schema. A documented refresh runbook plus GitHub Actions cron at 00:00 Asia/Kolkata opens an issue or commits JSON updates only when an agent/human completes the runbook against official URLs — no whole-internet scrape, no invented confirmed deadlines.

**Tech Stack:** HTML/CSS/vanilla JS, JSON, Node.js (test/validate only), GitHub Actions cron.

**Spec:** `docs/superpowers/specs/2026-12-10-masters-scholarship-tracker-design.md`  
**Reference UI:** `/Users/gauravs_rg/Downloads/Master's Scholarship Tracker – Horticulture.html`

## Global Constraints

- Applicant: Nepali citizen, DOB 28 Oct 2003, B.Sc. Ag India ~1 Aug 2026, CGPA 8.30, horticulture/plant sciences, IELTS/TOEFL planned, English preferred, CN/KR/JP language year OK.
- Trust: official sources only; uncertain dates stay `deadlineStatus: "expected"`; never invent confirmed deadlines; no email/Slack — only `meta.lastUpdated` on portal.
- `fit` values: `good` | `verify` | `exp` | `ineligible`.
- `deadlineStatus`: `confirmed` | `expected` | `closed`.
- `language`: `english` | `language_year` | `local`.
- Keep localStorage key `sch` for shortlist/applied compatibility with existing ids (`ph`, `em`, `sh`, `csc`, `tb`, `gks`, `icc`, `wur`, `mx`, `da`, `cv`, `aa`).
- Prefer enhancing the Downloads HTML look (green earthy theme) rather than a new design system.

## File structure

| File | Responsibility |
|------|----------------|
| `scholarships.json` | Source of truth: `meta` + `scholarships[]` |
| `index.html` | Portal UI, filters, cards, Last updated |
| `tests/validate-scholarships.test.mjs` | Schema + required-field validation |
| `scripts/validate-scholarships.mjs` | CLI wrapper used by tests / CI |
| `scripts/refresh-scholarships.md` | Midnight agent runbook |
| `.github/workflows/midnight-refresh.yml` | Cron reminder + optional validate on push |
| `README.md` | How to open portal + refresh |

---

### Task 1: Scholarship JSON schema validator

**Files:**
- Create: `scripts/validate-scholarships.mjs`
- Create: `tests/validate-scholarships.test.mjs`
- Create: `package.json`
- Create: `scholarships.json` (minimal stub for red→green)

**Interfaces:**
- Consumes: none
- Produces: `validateScholarships(data) → { ok: boolean, errors: string[] }`; CLI exit 0/1; required scholarship keys listed in steps

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "scholarship-tracker",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test tests/validate-scholarships.test.mjs",
    "validate": "node scripts/validate-scholarships.mjs"
  }
}
```

- [ ] **Step 2: Write failing tests**

```js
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
      hostelLikely: true, officialUrl: 'https://example.com', examDate: ''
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
      language: 'english',
      hostelLikely: true,
      officialUrl: 'https://www.indembkathmandu.gov.in/naf',
      applyUrl: 'https://www.indembkathmandu.gov.in/naf',
      examDate: ''
    }]
  });
  assert.equal(r.ok, true, r.errors.join('; '));
  assert.equal(r.errors.length, 0);
});
```

- [ ] **Step 3: Run tests — expect FAIL**

Run: `cd /Users/gauravs_rg/work/scholarship-tracker && npm test`  
Expected: FAIL (module / function missing)

- [ ] **Step 4: Implement validator**

```js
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

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename ?? process.argv[1]);
// Node 20+: use import.meta.url check
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('validate-scholarships.mjs')) {
  const path = process.argv[2] || 'scholarships.json';
  const data = JSON.parse(readFileSync(path, 'utf8'));
  const r = validateScholarships(data);
  if (!r.ok) {
    console.error(r.errors.join('\n'));
    process.exit(1);
  }
  console.log(`OK: ${data.scholarships.length} scholarships`);
}
```

If `import.meta.filename` / main detection is awkward on the runner’s Node version, use only:

```js
if (process.argv[1] && process.argv[1].endsWith('validate-scholarships.mjs')) {
  // CLI block as above
}
```

- [ ] **Step 5: Add stub `scholarships.json` matching the “valid minimal document” test fixture (same NAF object + meta)**

- [ ] **Step 6: Run tests — expect PASS**

Run: `npm test && npm run validate`  
Expected: PASS / OK: 1 scholarships

- [ ] **Step 7: Commit**

```bash
git add package.json scripts/validate-scholarships.mjs tests/validate-scholarships.test.mjs scholarships.json
git commit -m "feat: add scholarships JSON schema validator"
```

---

### Task 2: Full curated `scholarships.json` content

**Files:**
- Modify: `scholarships.json`
- Test: `tests/validate-scholarships.test.mjs` (add count / required-id checks)

**Interfaces:**
- Consumes: `validateScholarships`
- Produces: complete dataset with ids: `ph`, `em`, `sh`, `csc`, `tb`, `gks`, `icc`, `naf`, `wur`, `mx`, `da`, `cv`, `aa`, `fb`, `dsu`, `od`, `si`

- [ ] **Step 1: Extend tests for required ids**

```js
test('includes required scheme ids from spec', async () => {
  const { readFileSync } = await import('node:fs');
  const data = JSON.parse(readFileSync(new URL('../scholarships.json', import.meta.url), 'utf8'));
  const r = validateScholarships(data);
  assert.equal(r.ok, true, r.errors.join('; '));
  const ids = new Set(data.scholarships.map(s => s.id));
  for (const id of ['ph','em','sh','csc','tb','gks','icc','naf','wur','mx','da','cv','aa','fb','dsu','od','si']) {
    assert.ok(ids.has(id), `missing id ${id}`);
  }
});
```

- [ ] **Step 2: Run test — expect FAIL (missing ids)**

Run: `npm test`  
Expected: FAIL missing id …

- [ ] **Step 3: Populate `scholarships.json`**

Set `meta`:

```json
{
  "lastUpdated": "2026-12-10T21:00:00+05:30",
  "researchedNote": "Almost no scheme includes free food; stipends cover meals. Confirm every Expected date on the official link before applying. Book IELTS/TOEFL early for ICCR 2027-28.",
  "profileSummary": "Nepali · DOB 28 Oct 2003 · CGPA 8.30 · B.Sc. Ag India Aug 2026 · horticulture/plant sciences · English preferred; CN/KR/JP language year OK"
}
```

Fill each scholarship using research from the brainstorming session. Required apply URLs (use these exact strings unless a newer official URL is verified in-session):

| id | applyUrl |
|----|----------|
| `ph` | `https://planthealth.upv.es/user/create_applicant` |
| `em` | `https://emplant-master.eu/` (apply section on same site if no deeper form URL) |
| `sh` | `https://stipendiumhungaricum.hu/` |
| `csc` | `https://studyinchina.csc.edu.cn/` |
| `tb` | `https://tbbs.turkiyeburslari.gov.tr/Home/` |
| `gks` | `https://np.mofa.go.kr/np-en/` |
| `icc` | `https://a2ascholarships.iccr.gov.in/home/register` |
| `naf` | `https://www.indembkathmandu.gov.in/naf` |
| `wur` | Wageningen admissions/scholarship page (verify; not MastersPortal as sole apply) |
| `mx` | `https://www.np.emb-japan.go.jp/` |
| `da` | `https://www.daad.de/epos` |
| `cv` | `https://www.chevening.org/` |
| `aa` | `https://australiaawardsnepal.org/` |
| `fb` | `https://usefnepal.org/fulbright/ffsp/program-information/` |
| `dsu` | `https://www.dsu.toscana.it/` (note regional portals vary) |
| `od` | `https://od.globaluni.ru/` |
| `si` | `https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/` |

Field guidance per scheme:

- **`ph`:** deadline `2026-12-31`, `deadlineStatus: confirmed`, `fit: good`, `language: english`, `hostelLikely: false`
- **`em`:** deadline ~`2027-01-15`, `expected`, `fit: good`
- **`sh`:** `expected`, `fit: verify`, hostel likely true
- **`csc`:** `expected` window note 31 Jan–29 Mar, `language: language_year` or english programmes note, `hostelLikely: true`
- **`tb`:** deadline `2027-02-20`, `expected`, `hostelLikely: true`, apply TBBS
- **`gks`:** `expected` Feb–Mar, `language: language_year`, `fit: verify`
- **`icc`:** `expected` Feb–Apr, English test mandatory 2027-28, `fit: good`
- **`naf`:** age-eligible, `fit: good`, `expected` Apr/May
- **`wur`:** `fit: verify`, partial funding caveat
- **`mx`:** `deadlineStatus: closed`, next round Apr–May 2027 note, `language: language_year`
- **`da`:** `closed` / next window, `fit: exp`
- **`cv`:** `closed`, `fit: exp` (~2 years work)
- **`aa`:** `closed`, `fit: exp`
- **`fb`:** Fulbright Nepal, `fit: exp` (3 years professional work), next cycle watch USEF
- **`dsu`:** Italy, `fit: good`, `hostelLikely: true`, note free meals possible; next calls ~Jun–Jul 2027 for 2027/28; must enrol at Italian uni
- **`od`:** Russia Open Doors, `fit: verify`, current/next cycle notes from od.globaluni.ru
- **`si`:** `fit: ineligible`, eligibility text: Nepal not on SI Global Professionals country list

Keep legacy ids from the Downloads HTML for overlapping schemes so shortlist state still maps.

- [ ] **Step 4: Run validate + tests**

Run: `npm test && npm run validate`  
Expected: all PASS; OK: 17 scholarships

- [ ] **Step 5: Commit**

```bash
git add scholarships.json tests/validate-scholarships.test.mjs
git commit -m "feat: curate full scholarships dataset with apply URLs"
```

---

### Task 3: Portal `index.html`

**Files:**
- Create: `index.html` (port + enhance Downloads HTML)
- Modify: none required in JSON

**Interfaces:**
- Consumes: `scholarships.json` shape from Task 2 (`meta`, `scholarships[]` field names exactly as schema)
- Produces: rendered cards; filters; localStorage `sch`; Last updated display

- [ ] **Step 1: Copy reference HTML into repo as starting point**

```bash
cp "/Users/gauravs_rg/Downloads/Master's Scholarship Tracker – Horticulture.html" \
  /Users/gauravs_rg/work/scholarship-tracker/index.html
```

- [ ] **Step 2: Restructure JS to load data**

Implement load order:

1. `fetch('./scholarships.json')` when served over http(s).
2. On failure (e.g. `file://`), use embedded `const EMBEDDED = /* paste same JSON */` so double-click open still works.
3. Map JSON fields to card render:
   - `n` ← `name`, `cc` ← `countryCode`, `c` ← `location`, `d` ← `deadline`, `dn` ← `deadlineNote`, `closed` ← `deadlineStatus === 'closed'`, `est` ← `deadlineStatus === 'expected'`, `tu` ← `tuition`, `st` ← `hostelFood`, `al` ← `allowance`, `intake` ← `intake`, `fit` ← `fit`, `fn` ← `eligibility`, `nx` ← `notes`, `l` ← `officialUrl`, `apply` ← `applyUrl`, `lang` ← `language`, `hostelLikely` ← `hostelLikely`, `exam` ← `examDate`

- [ ] **Step 3: UI additions (exact behaviors)**

1. Under subtitle, show: `Last updated: <formatted meta.lastUpdated>` (en-GB date+time).
2. Profile line uses `meta.profileSummary`.
3. Note box uses `meta.researchedNote`.
4. Filters bar add:
   - checkbox `id="en"` label `English preferred` → when checked, hide items where `language !== 'english'`.
   - checkbox `id="ho"` label `Hostel likely` → when checked, keep only `hostelLikely === true`.
5. Card row buttons: Shortlist, Mark applied, `Official page ↗` (`officialUrl`), `Apply form ↗` (`applyUrl`). If `applyUrl` empty string, omit Apply button.
6. If `examDate` non-empty, show `<dt>Exam</dt><dd>…</dd>` in the dl.
7. Badge for `fit === 'ineligible'`: show fit label `Not eligible (nationality)` and treat like closed for urgency (still listable unless English/hostel filters hide).
8. Remove the “Not covered yet” paragraph.
9. Sort: non-closed by deadline ascending; closed last.

- [ ] **Step 4: Manual verify**

Run:

```bash
cd /Users/gauravs_rg/work/scholarship-tracker && python3 -m http.server 8765
```

Open `http://127.0.0.1:8765/`. Check:

- Last updated visible
- ≥17 cards
- Apply form opens PlantHealth create_applicant for `ph`
- Hide needs-experience hides Chevening/Fulbright/etc.
- English preferred hides language_year schemes
- Shortlist persists after refresh

- [ ] **Step 5: Commit**

```bash
git add index.html
git commit -m "feat: build scholarship portal with filters and apply links"
```

---

### Task 4: Midnight refresh runbook + GitHub Actions

**Files:**
- Create: `scripts/refresh-scholarships.md`
- Create: `.github/workflows/midnight-refresh.yml`
- Create: `.github/workflows/validate.yml`
- Create: `README.md`

**Interfaces:**
- Consumes: `scholarships.json` schema; `npm run validate`
- Produces: documented refresh procedure; cron workflow that opens a dated GitHub Issue checklist at 00:00 Asia/Kolkata (agent or human completes runbook and PRs JSON); push CI validates JSON

- [ ] **Step 1: Write `scripts/refresh-scholarships.md`** with these exact sections:

1. **Goal** — update `scholarships.json` from official pages only; set `meta.lastUpdated` to run timestamp with `+05:30`.
2. **Do not** — invent confirmed deadlines; scrape random aggregators as sole source; send email/Slack.
3. **Per-scheme checklist** — for each object, open `officialUrl` and `applyUrl`; if a clear new deadline appears, set `deadline` + `deadlineStatus: confirmed`; if page says closed, set `closed` and write next-cycle text in `deadlineNote`/`notes`; if unclear, leave dates and set/keep `expected`.
4. **Narrow new-scheme search** — query terms: `fully funded master's horticulture OR plant sciences scholarship Nepal OR India OR China OR Japan OR Europe 2027`; add only with official URL + all schema fields + `fit` justified for profile.
5. **Validate** — run `npm run validate` before commit.
6. **Commit message** — `chore: refresh scholarships data YYYY-MM-DD`.

- [ ] **Step 2: Add validate-on-push workflow**

```yaml
# .github/workflows/validate.yml
name: Validate scholarships
on:
  push:
  pull_request:
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm test
```

- [ ] **Step 3: Add midnight reminder workflow**

```yaml
# .github/workflows/midnight-refresh.yml
name: Midnight scholarship refresh reminder
on:
  schedule:
    - cron: '30 18 * * *'   # 00:00 IST = 18:30 UTC
  workflow_dispatch:
permissions:
  issues: write
jobs:
  remind:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Open refresh checklist issue
        uses: actions/github-script@v7
        with:
          script: |
            const today = new Date().toISOString().slice(0, 10);
            await github.rest.issues.create({
              owner: context.repo.owner,
              repo: context.repo.repo,
              title: `Scholarship refresh ${today}`,
              body: `Follow \`scripts/refresh-scholarships.md\`, update \`scholarships.json\`, run \`npm test\`, open a PR.\n\nPortal notification is **Last updated** only.`
            });
```

Note in README: cron only runs on GitHub-hosted remotes; until the repo is pushed, run the runbook manually or via Cursor Automation in Agents Window.

- [ ] **Step 4: Write `README.md`**

Include: open via `python3 -m http.server`, profile summary, how refresh works, trust rules, link to spec + plan.

- [ ] **Step 5: Commit**

```bash
git add scripts/refresh-scholarships.md .github/workflows/midnight-refresh.yml .github/workflows/validate.yml README.md
git commit -m "chore: add midnight refresh runbook and CI workflows"
```

---

### Task 5: End-to-end verification

**Files:**
- Modify: only if bugs found in `index.html` / `scholarships.json`

- [ ] **Step 1: Run full validation**

```bash
cd /Users/gauravs_rg/work/scholarship-tracker && npm test && npm run validate
```

Expected: PASS

- [ ] **Step 2: Serve and smoke-test filters + links**

```bash
python3 -m http.server 8765
```

Checklist:

- [ ] Last updated shows IST-offset timestamp from JSON
- [ ] PlantHealth Apply → create_applicant
- [ ] Türkiye Apply → TBBS
- [ ] ICCR Apply → A2A register
- [ ] SI shows Not eligible
- [ ] Fulbright/Chevening/Australia/DAAD hidden by “Hide needs-experience”
- [ ] DSU and NAF visible with hostel filter
- [ ] No “Not covered yet” footer

- [ ] **Step 3: Commit any fixes**

```bash
git add -A
git commit -m "fix: portal smoke-test corrections"
```

(Skip empty commit if clean.)

---

## Spec coverage (self-review)

| Spec requirement | Task |
|------------------|------|
| Single-page portal + filters + shortlist | Task 3 |
| Curated dataset + apply links | Task 2 |
| Last updated only (no email/Slack) | Tasks 3–4 |
| Nightly official-source refresh | Task 4 |
| Profile baked in | Tasks 2–3 |
| English preferred + hostel filter | Task 3 |
| USA / Nepal Aid / Italy DSU / Russia / SI ineligible | Task 2 |
| Trust rules / expected vs confirmed | Tasks 2, 4 |
| Schema validation | Task 1 |

## Placeholder scan

None intentional. Apply URLs listed explicitly; Node main detection has a fallback instruction.
