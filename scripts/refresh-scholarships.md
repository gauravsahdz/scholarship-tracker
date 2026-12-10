# Refresh scholarships runbook

## Goal

Update `scholarships.json` from official pages only. Set `meta.lastUpdated` to the run timestamp with `+05:30` (Asia/Kolkata).

## Do not

- Invent confirmed deadlines.
- Use random aggregators as the sole source.
- Send email or Slack — the portal shows **Last updated** only.

## Per-scheme checklist

For each object in `scholarships[]`:

1. Open `officialUrl` and `applyUrl`.
2. If a clear new deadline appears, set `deadline` and `deadlineStatus: "confirmed"`.
3. If the page says the call is closed, set `deadlineStatus: "closed"` and write next-cycle text in `deadlineNote` and/or `notes`.
4. If unclear, leave dates as-is and set or keep `deadlineStatus: "expected"`.
5. Update funding, eligibility, `fit`, and URLs only when the official page contradicts the current record.

## Narrow new-scheme search

Search terms (example):

`fully funded master's horticulture OR plant sciences scholarship Nepal OR India OR China OR Japan OR Europe 2027`

Add a scheme only when you have an official URL, all schema fields, and `fit` justified for the applicant profile in `meta.profileSummary`.

## Validate

Before commit:

```bash
npm run validate
npm run sync-embedded
npm test
```

All must pass. `sync-embedded` copies `scholarships.json` into `index.html` so `file://` opens stay current.

## Pull request

If this refresh sets any scheme to `deadlineStatus: "confirmed"`, the PR description must list **for each** such change: scheme `id`, the new `deadline` date, and the exact official URL it was read from.

## Commit message

```
chore: refresh scholarships data YYYY-MM-DD
```

Replace `YYYY-MM-DD` with the refresh date. Open a PR; do not push broken JSON to the default branch.