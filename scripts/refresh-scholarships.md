# Refresh scholarships runbook

## Goal

Keep `scholarships.json` current for undergraduate, master’s, and PhD students in every field. Set `meta.lastUpdated` with `+05:30`.

A scheduled GitHub Action runs `scripts/daily-refresh.mjs` every night at 00:00 IST. That job:

1. Closes schemes whose deadline date has passed.
2. Pings each official URL.
3. Updates **Last checked**.
4. Commits and pushes, which deploys the live site.

Human review is still required for new confirmed dates.

## Do not

- Invent confirmed deadlines.
- Use random aggregators as the sole source.
- Charge students or require an account.

## Per-scheme checklist

For each object in `scholarships[]`:

1. Open `officialUrl` and `applyUrl`.
2. If a clear new deadline appears, set `deadline` and `deadlineStatus: "confirmed"`.
3. If the call is closed, set `deadlineStatus: "closed"` and write next-cycle text in `deadlineNote`.
4. If unclear, keep or set `deadlineStatus: "expected"` and explain in `deadlineNote`. Catalogue cards may omit a single date if the note is clear.
5. Update funding, eligibility, `levels`, `fields`, and URLs only when the official page contradicts the current record.

## Validate

```bash
npm run validate
npm run sync-embedded
npm test
```

## Commit message

```
chore: refresh scholarships data YYYY-MM-DD
```
