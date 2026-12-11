# Master’s Scholarship Tracker

Personal single-page portal for fully funded master’s scholarships across **M.Sc. Agriculture fields** (Agronomy, Horticulture, Plant Breeding, Soil Science, and more), curated in `scholarships.json` and rendered by `index.html`.

## Applicant profile

Nepali citizen · DOB 28 Oct 2003 · CGPA 8.30 · B.Sc. Agriculture (India), completing ~Aug 2026 · any M.Sc. Ag major · English-taught preferred; Chinese/Korean/Japanese language-year routes OK · IELTS/TOEFL planned.

The portal header uses `meta.profileSummary` from the JSON for the live profile line.

## Open the portal locally

From the repo root:

```bash
python3 -m http.server
```

Open [http://localhost:8000](http://localhost:8000) (or the port shown). The page loads `scholarships.json` when served over HTTP; an embedded copy is used for direct `file://` opens.

## How refresh works

1. Follow [scripts/refresh-scholarships.md](scripts/refresh-scholarships.md): re-check each scheme’s official and apply URLs, narrow-search for new programmes, update `scholarships.json`, set `meta.lastUpdated` with `+05:30`.
2. Run `npm run validate` and `npm test`, then commit with `chore: refresh scholarships data YYYY-MM-DD` and open a PR.
3. **GitHub Actions:** [.github/workflows/midnight-refresh.yml](.github/workflows/midnight-refresh.yml) runs at **00:00 Asia/Kolkata** (18:30 UTC) on the hosted repo and opens a dated issue pointing at the runbook. [.github/workflows/validate.yml](.github/workflows/validate.yml) runs `npm test` on push and pull requests.

Scheduled cron **only runs on a GitHub-hosted remote**. Until this repo is pushed, run the runbook manually or trigger a refresh via **Cursor Automation** in the Agents Window. You can also run **Midnight scholarship refresh reminder** manually from the Actions tab (`workflow_dispatch`).

There is **no email or Slack** — the portal only shows **Last updated** from `meta.lastUpdated`.

## Trust rules

1. Prefer official government, university, and consortium pages over aggregators.
2. Do not mark a deadline `confirmed` unless the official source states it clearly.
3. If a date is uncertain, keep the previous value and use `deadlineStatus: "expected"`.
4. Do not drop a scheme because a portal is temporarily down — use `closed` and next-cycle notes instead.
5. Tag work-experience schemes with `fit: "exp"` so filters can hide them.

## Docs

- [Design spec](docs/superpowers/specs/2026-12-10-masters-scholarship-tracker-design.md)
- [Implementation plan](docs/superpowers/plans/2026-12-10-masters-scholarship-tracker.md)

## Development

```bash
npm test        # schema tests (CI)
npm run validate # CLI check of scholarships.json
```