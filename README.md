# Free Food Pantry & Community Meals Directory

A warm, practical directory of food pantries, community fridges, hot-meal sites, home-delivered meals, and SNAP/WIC application help for people stretching a tight budget. Every listing notes the region, hours, eligibility considerations, languages, and what to bring.

Built by **Asdale Dynamics, LLC**.

## What is here

- `index.html` — the static directory with search and category filters.
- `FREEBIES.md` — the same directory as Markdown for printing, sharing, or reading offline.
- `guides/first-visit-checklist.html` — a printable checklist for a first pantry, fridge, or hot-meal visit.
- `guides/snap-wic-basics.html` — a plain-English walkthrough of SNAP and WIC applications and documents.
- `guides/privacy-and-safety.html` — how to share only what is needed, protect documents, and spot scams.
- `guides/keeping-links-fresh.html` — the monthly and quarterly stale-link maintenance routine.
- `data/entries.json` — the single source of truth for listings.
- `assets/` — the stylesheet and the small filter script.
- `scripts/` — the build script and the optional external-link checker.
- `test/` — offline automated tests.

## Usage

Open a terminal in this folder. The project uses Node.js 18 or newer and has no runtime dependencies.

### Build the static files

```bash
npm run build
```

This reads `data/entries.json` and regenerates `index.html` and `FREEBIES.md`.

### Run the offline tests

```bash
npm test
```

The tests rebuild the site, then check the listing schema, categories, local links, guide word counts, license text, privacy note, and printable checklist. They do not need a network connection.

### View the directory

You can open `index.html` directly in a browser, or serve the folder locally:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

### Print the first-visit checklist

Open `guides/first-visit-checklist.html` in a browser and choose **Print this checklist**, or use your browser's print command. The page includes print styles that hide navigation and show the checklist boxes.

### Check external links (optional)

```bash
npm run check:links
```

This needs an internet connection. It reports each official URL as loading, redirecting, blocked, or failing. Some organizations block automated requests, so a blocked result is not proof that a link is broken. Open the URL in a browser before changing a listing.

## Adding or editing a listing

1. Open `data/entries.json`.
2. Add or edit an entry. Each entry needs `id`, `name`, `category`, `region`, `hours`, `eligibility`, `languages`, `whatToBring`, `url`, and `notes`. `phone` is optional.
3. Use an existing category: `pantry`, `fridge`, `hot-meal`, `meal-delivery`, `snap-wic`, or `helpline`.
4. Use a working `https://` URL from the organization.
5. Update the `updated` date at the top of the file.
6. Run `npm run build` and `npm test`.

Do not edit `index.html` or `FREEBIES.md` by hand. They are generated from the JSON file.

## Privacy

This project is a set of static files. It has no accounts, no analytics, no cookies, and no form that sends information anywhere. If you host a copy, your web server may keep standard logs; that is outside this project's control. The full privacy note is in the directory and in `guides/privacy-and-safety.html`.

## Maintenance

Listings drift. Hours change, phone numbers move, and pantries close. Use `guides/keeping-links-fresh.html` for the routine: a quick monthly pass, a deeper quarterly pass, and a full annual review. Every listing should be checked before it is presented as current. The directory never promises eligibility, and it tells readers to call before traveling.

## Scope and tone

This is education and a starting point, not legal, medical, or benefits advice. It does not decide eligibility for SNAP or WIC. It does not collect personal information. It aims to be warm, plain, and honest about uncertainty.

## License

MIT License. Copyright (c) 2026 Asdale Dynamics, LLC. See [LICENSE](LICENSE).
