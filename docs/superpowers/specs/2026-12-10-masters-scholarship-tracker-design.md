# Master’s Scholarship Tracker – Design Spec

**Date:** 2026-12-10  
**Status:** Approved for planning  
**Audience:** Personal use (friend of product owner)

## 1. Problem

A Nepali B.Sc. Agriculture graduate (degree from India, Aug 2026) needs one place to see fully funded master’s options in horticulture / plant sciences across Nepal, India, China, Japan, Europe, UK, Australia, and the USA — with deadlines, funding (tuition, hostel, food/stipend), eligibility for her profile, and direct application links. Live scraping of the whole internet is unreliable; wrong deadlines are costly.

## 2. Goals

- Single-page portal with filters, shortlist / mark-applied (browser localStorage).
- Curated scholarship dataset with official page + apply-form URLs where they exist.
- Nightly (~00:00) refresh that re-checks official sources and updates the dataset.
- Portal shows only a **Last updated** timestamp (no email/Slack).
- English-taught programmes prioritized; Chinese / Korean / Japanese language-year routes allowed as secondary.

## 3. Non-goals

- Whole-internet scraping on page load.
- User accounts, multi-user sync, or push notifications.
- Guaranteeing admission or award outcomes.
- Publishing invented or unverified deadlines as confirmed.

## 4. Applicant profile (baked into UI + eligibility tags)

| Field | Value |
|--------|--------|
| Citizenship | Nepal |
| DOB | 28 Oct 2003 (age 22–23 during 2027 applications) |
| Degree | B.Sc. Agriculture, Vignan’s Foundation (Vadlamudi, Guntur, AP, India), completed ~1 Aug 2026 |
| CGPA | 8.30 / 10 |
| Target field | Horticulture / plant sciences (related plant breeding, plant health, agronomy OK) |
| Intake | Fall or Spring (show both) |
| Funding want | Full tuition; hostel preferred; food via stipend acceptable (true free food rare) |
| English | No IELTS/TOEFL yet; planning to take one |
| Languages | Prefer English-taught; open to Chinese / Korean / Japanese language year |

## 5. Architecture

```
scholarships.json  ←── nightly refresh job (cron / Actions / Cursor Automation)
       │
       ▼
index.html (portal) — loads JSON, renders cards, filters, Last updated
```

- **Source of truth:** `scholarships.json` (schema below).
- **Portal:** static `index.html` (enhance from existing Downloads tracker); can inline JSON for offline open, or fetch `scholarships.json` when served locally/hosted.
- **Refresh job:** scheduled ~00:00; visits fixed official URLs + narrow search; updates JSON; sets `meta.lastUpdated`; does not invent confirmed dates.

### Trust rules

1. Prefer official government / university / consortium pages over aggregators.
2. If a deadline cannot be confirmed, keep prior value and set `deadlineStatus: "expected"` (or equivalent flag).
3. Mark schemes needing work experience as `fit: "exp"` so they can be hidden.
4. Never remove a scheme solely because the apply portal is temporarily closed — mark `closed` / next cycle note instead.

## 6. Data schema

### `meta`

```json
{
  "lastUpdated": "2026-12-10T18:30:00+05:30",
  "researchedNote": "Confirm expected dates on official links before applying.",
  "profileSummary": "Nepali · DOB 28 Oct 2003 · CGPA 8.30 · B.Sc. Ag India Aug 2026 · horticulture/plant sciences"
}
```

### Scholarship object (fields)

| Key | Meaning |
|-----|---------|
| `id` | Stable short id |
| `name` | Display name |
| `countryCode` | Filter key (e.g. India, Europe, USA) |
| `location` | Human-readable place / consortium |
| `deadline` | ISO date `YYYY-MM-DD` when known |
| `deadlineNote` | Free text window / caveat |
| `deadlineStatus` | `confirmed` \| `expected` \| `closed` |
| `intake` | Intake / duration text |
| `tuition` | Tuition coverage text |
| `hostelFood` | Hostel / food reality |
| `allowance` | Stipend / travel / insurance |
| `fit` | `good` \| `verify` \| `exp` \| `ineligible` |
| `eligibility` | Profile-specific notes |
| `notes` | Next steps / caveats |
| `language` | `english` \| `language_year` \| `local` |
| `hostelLikely` | boolean (for filter) |
| `officialUrl` | Info / programme page |
| `applyUrl` | Application form / portal (same as official if only one exists) |
| `examDate` | Optional; empty string if N/A |

## 7. Portal UI

Retain current look (compact cards, country filter, search, hide experience, hide closed, shortlist only).

**Additions**

- Header **Last updated:** from `meta.lastUpdated`.
- Filter: **English preferred** (show `english` first / hide language-year when checked).
- Filter: **Hostel likely**.
- Buttons: **Official page ↗** and **Apply form ↗** (disable or omit Apply if `applyUrl` missing).
- Profile blurb under title.
- Remove “not covered yet” gap once USA / Nepal / Italy / Russia are in data.

**Persistence:** shortlist / applied in `localStorage` key `sch` (keep compatibility with existing ids where possible).

## 8. Initial content batch

Must include (research-backed, with apply links where known):

| Scheme | Notes |
|--------|--------|
| Erasmus Mundus PlantHealth | Apply: planthealth.upv.es create applicant; deadline 31 Dec 2026 |
| Erasmus Mundus emPLANT+ | Consortium apply + scholarship |
| Stipendium Hungaricum | Confirm Nepal on partner list |
| Chinese Government Scholarship (CSC) | Campus/embassy tracks; dorm common |
| Türkiye Burslari | TBBS portal; ~10 Jan–20 Feb |
| GKS-G (Korea) | Embassy + university tracks |
| ICCR Sushma Swaraj (Nepal) | A2A portal a2ascholarships.iccr.gov.in |
| Nepal Aid Fund M.Sc. (Ag) | Age ≤25 on 1 Jul — she qualifies; form via Embassy of India Kathmandu |
| Wageningen / NL options | Verify full funding |
| MEXT Japan | Next cycle note; embassy Kathmandu |
| DAAD EPOS | Needs experience — `exp` |
| Chevening | Needs experience — `exp` |
| Australia Awards Nepal | Needs experience — `exp` |
| Fulbright Nepal (USA) | Needs ~3 years work — `exp`; USEF-Nepal / IIE apply |
| Italy DSU | Tuition + hostel + meals possible; apply after/with enrolment; regional portals |
| Russia Open Doors | od.globaluni.ru; tuition via quota |
| Sweden SI | Nepal **not** on eligible country list — `ineligible` (document why) |

Optional stretch in same batch if time: VLIR-UOS, other EMJM plant programmes.

## 9. Nightly refresh job

**Trigger:** daily ~00:00 (user local / IST preferred; document chosen timezone in workflow).

**Steps**

1. Load current `scholarships.json`.
2. For each scheme with `officialUrl` / `applyUrl`, fetch page (or search official site) and extract open/closed and deadline if clearly stated.
3. Narrow web search for new master’s horticulture/plant science scholarships matching profile countries; add only if official source found.
4. Write updated JSON; set `meta.lastUpdated` to run time.
5. Commit to repo if hosted on git (optional for local-only).

**Notification:** none beyond `meta.lastUpdated` on the portal.

**Failure mode:** on fetch failure, leave entry unchanged; optionally append to an internal `meta.refreshWarnings` array (not required for v1 UI).

## 10. Delivery layout (repo)

```
scholarship-tracker/
  index.html
  scholarships.json
  scripts/refresh-scholarships.md   # agent/runbook instructions for midnight job
  .github/workflows/midnight-refresh.yml  # OR Cursor Automation (Agents Window)
  docs/superpowers/specs/2026-12-10-masters-scholarship-tracker-design.md
```

Prefer **GitHub Actions** scheduled workflow calling an agent/script if Cursor Automation handoff is unavailable in this session; same data contract either way.

## 11. Success criteria

- Friend can open one page, filter to English + hide experience, and see deadlines + Apply links.
- Nepal Aid Fund and Italy DSU appear with correct age/funding caveats.
- After a refresh run, **Last updated** changes and at least one verified field can update without manual HTML edits.
- No confirmed deadline is written without an official source in that run’s notes/history.

## 12. Open decisions (resolved)

| Topic | Decision |
|-------|----------|
| Users | Friend only |
| Field | Horticulture / plant sciences |
| Intake | Both |
| Notify | Last updated on portal only |
| Daily fetch | Yes — official-source refresh at midnight, not whole-web scrape |
| Language | English first; CN/KR/JP OK |
