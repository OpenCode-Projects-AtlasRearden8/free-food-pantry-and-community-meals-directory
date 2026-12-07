# STATUS

## What was built

A free, static directory of food pantries, community fridges, hot-meal sites, home-delivered meal programs, and SNAP/WIC application help. The project includes:

- `index.html` — searchable, filterable static directory with 26 listings across six categories.
- `FREEBIES.md` — the same directory in Markdown for printing, sharing, or offline reading.
- `data/entries.json` — the single source of truth for every listing, including region, hours, eligibility notes, languages, what to bring, phone, and official URL.
- Four substantial guides in `guides/`:
  - `first-visit-checklist.html` — printable first-visit checklist with real checkboxes and print styles.
  - `snap-wic-basics.html` — plain-English SNAP and WIC walkthrough.
  - `privacy-and-safety.html` — document privacy, shared-device privacy, scam awareness, and physical safety.
  - `keeping-links-fresh.html` — monthly, quarterly, and annual stale-link maintenance routine.
- `assets/` — warm, responsive styling and a dependency-free filter script.
- `scripts/build.mjs` — regenerates the HTML and Markdown from the JSON data.
- `scripts/check-links.mjs` — optional external-link checker.
- `test/quality.test.mjs` — offline automated checks.
- `README.md`, `LICENSE` (MIT), and `idea.md`.

The tone is warm and practical. The directory does not promise eligibility, does not collect personal data, and tells readers to verify hours and rules before traveling.

## How to run it

```bash
npm run build
npm test
python3 -m http.server 8000
```

Then open <http://localhost:8000/>. You can also open `index.html` directly. The optional external-link check is:

```bash
npm run check:links
```

It needs an internet connection. The build and offline tests do not.

## Verification results

- `npm run build`: passed. Generated `index.html` and `FREEBIES.md` with 26 listings.
- `npm test`: passed. 11 tests, 0 failures. Tests cover the entry schema, category coverage, local links, guide word counts, printable checklist, README Usage section, exact MIT copyright line, absence of unfinished markers, and absence of GitHub Actions workflows.
- `npm run check:links`: 26 listings checked, 0 need attention. All official URLs returned a successful response at check time. Some sites redirect; the checker reports the final URL.
- Local HTTP check: `index.html`, `guides/first-visit-checklist.html`, and `FREEBIES.md` each returned HTTP 200 from `python3 -m http.server`.
- Guide content: four guides, 6,162 words total, each at least 1,243 words. All local links resolve.
- No `.github/workflows` directory. No secrets, API keys, or personal data in the repository. No co-author trailers.

## Known gaps

- The directory is national plus selected metros. It is not a complete list of every pantry in every city. Local 211 and food bank finders remain essential.
- Hours and document rules change. Listings say to call or check the website; they are not a live schedule. The maintenance routine exists because of this gap.
- The external link check is a point-in-time snapshot. A site can change after the check, and bot protection can produce a false failure.
- SNAP and WIC rules vary by state and household. The guides explain the usual process but cannot decide eligibility and are not legal advice.
- The filter script is tested by static checks and manual review, not by a browser automation suite.
- Community fridge listings depend on volunteer-run projects and can change quickly.
- The project does not include a hosted deployment, analytics, accounts, or a form. It is intentionally local-first and static.
