# Scholar

Free scholarship tracker for undergraduate, master’s, and PhD students in every field.

The live site is a set of quiet pages: home, browse, scholarship detail, saved, and about. List rows stay short. Full notes live on the detail page.

## Open locally

```bash
python3 -m http.server
```

Then visit [http://localhost:8000](http://localhost:8000).

## Daily updates

[.github/workflows/midnight-refresh.yml](.github/workflows/midnight-refresh.yml) runs at **00:00 Asia/Kolkata**. It closes expired deadlines, checks official pages, stamps **Last checked**, and deploys.

For a deeper official-source review, follow [scripts/refresh-scholarships.md](scripts/refresh-scholarships.md).

## Trust rules

1. Prefer official government, university, and consortium pages.
2. Do not mark a deadline `confirmed` unless the official source states it clearly.
3. If a date is uncertain, use `expected` and say so.
4. Keep closed schemes listed with the next-cycle note.

## Development

```bash
npm test
npm run validate
npm run sync-embedded
```
