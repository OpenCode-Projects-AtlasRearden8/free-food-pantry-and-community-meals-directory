import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const CATEGORY_ORDER = [
  "pantry",
  "fridge",
  "hot-meal",
  "meal-delivery",
  "snap-wic",
  "helpline"
];

const CATEGORY_LABELS = {
  pantry: "Food pantries",
  fridge: "Community fridges",
  "hot-meal": "Hot meals",
  "meal-delivery": "Home-delivered meals",
  "snap-wic": "SNAP & WIC help",
  helpline: "Helplines & finders"
};

const CATEGORY_KEYWORDS = {
  pantry: "pantry pantries groceries food bank",
  fridge: "fridge fridges refrigerator mutual aid",
  "hot-meal": "hot meal meals soup kitchen prepared food",
  "meal-delivery": "delivery delivered home meal",
  "snap-wic": "snap wic food stamps ebt benefits application",
  helpline: "helpline hotline finder phone referral"
};

const CATEGORY_BLURBS = {
  pantry: "Groceries you choose or receive at a site. Many pantries let you shop with a volunteer.",
  fridge: "Outdoor mutual-aid fridges. They can be empty, and they are not staffed like a pantry.",
  "hot-meal": "A prepared meal you can eat on site or carry out. Usually no income proof at the door.",
  "meal-delivery": "Meals brought to your home. Most programs require a phone screening or referral.",
  "snap-wic": "Applications and screeners for SNAP food benefits and WIC. Only the state can decide eligibility.",
  helpline: "Phone and web finders that connect you to local food and other help."
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("\n", " ");
}

function assertData(data) {
  if (!data || typeof data !== "object") {
    throw new Error("entries.json must contain an object");
  }
  if (!Array.isArray(data.entries) || data.entries.length === 0) {
    throw new Error("entries.json must contain a non-empty entries array");
  }
  const required = [
    "id",
    "name",
    "category",
    "region",
    "hours",
    "eligibility",
    "languages",
    "whatToBring",
    "url",
    "notes"
  ];
  const seen = new Set();
  for (const entry of data.entries) {
    for (const field of required) {
      if (typeof entry[field] !== "string" || entry[field].trim() === "") {
        throw new Error(`Entry ${entry.id ?? "(missing id)"} is missing ${field}`);
      }
    }
    if (seen.has(entry.id)) {
      throw new Error(`Duplicate entry id: ${entry.id}`);
    }
    seen.add(entry.id);
    if (!CATEGORY_ORDER.includes(entry.category)) {
      throw new Error(`Entry ${entry.id} has unknown category ${entry.category}`);
    }
    if (!/^https:\/\//.test(entry.url)) {
      throw new Error(`Entry ${entry.id} must use an https URL`);
    }
  }
}

function renderCard(entry) {
  const phone = entry.phone
    ? `<p class="card-line"><span class="card-label">Phone:</span> ${escapeHtml(entry.phone)}</p>`
    : "";
  const search = [
    entry.name,
    entry.region,
    entry.hours,
    entry.eligibility,
    entry.languages,
    entry.whatToBring,
    entry.notes,
    CATEGORY_LABELS[entry.category],
    CATEGORY_KEYWORDS[entry.category]
  ]
    .join(" ")
    .toLowerCase();

  return `<article class="card" data-category="${escapeAttr(entry.category)}" data-search="${escapeAttr(search)}">
  <div class="card-heading">
    <h3>${escapeHtml(entry.name)}</h3>
    <span class="badge badge-${escapeAttr(entry.category)}">${escapeHtml(CATEGORY_LABELS[entry.category])}</span>
  </div>
  <p class="card-line"><span class="card-label">Region:</span> ${escapeHtml(entry.region)}</p>
  <p class="card-line"><span class="card-label">Hours:</span> ${escapeHtml(entry.hours)}</p>
  <p class="card-line"><span class="card-label">Eligibility:</span> ${escapeHtml(entry.eligibility)}</p>
  <p class="card-line"><span class="card-label">Languages:</span> ${escapeHtml(entry.languages)}</p>
  <p class="card-line"><span class="card-label">What to bring:</span> ${escapeHtml(entry.whatToBring)}</p>
  ${phone}
  <p class="card-note">${escapeHtml(entry.notes)}</p>
  <a class="card-link" href="${escapeAttr(entry.url)}" rel="noopener noreferrer">Visit the official website</a>
</article>`;
}

function renderIndex(data) {
  const groups = CATEGORY_ORDER.map((category) => {
    const entries = data.entries.filter((entry) => entry.category === category);
    if (entries.length === 0) {
      return "";
    }
    return `<section class="group" data-group="${escapeAttr(category)}" aria-labelledby="group-${escapeAttr(category)}">
  <div class="group-heading">
    <h2 id="group-${escapeAttr(category)}">${escapeHtml(CATEGORY_LABELS[category])}</h2>
    <p>${escapeHtml(CATEGORY_BLURBS[category])}</p>
  </div>
  <div class="card-grid">
    ${entries.map(renderCard).join("\n    ")}
  </div>
</section>`;
  }).join("\n");

  const counts = CATEGORY_ORDER.map((category) => {
    const count = data.entries.filter((entry) => entry.category === category).length;
    return `<button class="filter" type="button" data-filter="${escapeAttr(category)}">${escapeHtml(CATEGORY_LABELS[category])} <span>${count}</span></button>`;
  }).join("\n      ");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Free Food Pantry &amp; Community Meals Directory</title>
  <meta name="description" content="A warm, printable directory of food pantries, community fridges, hot-meal sites, and SNAP/WIC application help, with hours, languages, and what to bring.">
  <link rel="stylesheet" href="assets/styles.css">
  <script src="assets/app.js" defer></script>
</head>
<body>
  <a class="skip-link" href="#entries">Skip to the directory</a>
  <header class="hero">
    <div class="wrap">
      <p class="eyebrow">Free food, no judgment</p>
      <h1>Free Food Pantry &amp; Community Meals Directory</h1>
      <p class="lede">Find a pantry, a community fridge, a hot meal, or help applying for SNAP or WIC. Each listing tells you the region, hours, languages, and what to bring. Always call or check the website before you travel.</p>
      <div class="hero-actions">
        <a class="button" href="guides/first-visit-checklist.html">Print the first-visit checklist</a>
        <a class="button button-quiet" href="guides/snap-wic-basics.html">Understand SNAP &amp; WIC</a>
      </div>
      <p class="updated">Last reviewed: ${escapeHtml(data.updated)} · ${data.entries.length} listings</p>
    </div>
  </header>

  <main class="wrap">
    <section class="notice" aria-label="Important note">
      <h2>Read this first</h2>
      <p>${escapeHtml(data.disclaimer)}</p>
    </section>

    <section class="controls" aria-label="Filter the directory">
      <div class="search-row">
        <label for="search">Search by city, food, or language</label>
        <input id="search" type="search" autocomplete="off" aria-describedby="search-hint">
        <p class="hint" id="search-hint">Try Indianapolis, Spanish, or hot meal.</p>
      </div>
      <div class="filters" role="group" aria-label="Filter by category">
        <button class="filter is-active" type="button" data-filter="all">All <span>${data.entries.length}</span></button>
        ${counts}
      </div>
      <p id="result-count" class="result-count" aria-live="polite">Showing ${data.entries.length} listings.</p>
    </section>

    <div id="entries">
${groups}
    </div>

    <section class="notice notice-warm" id="privacy" aria-label="Privacy note">
      <h2>Your privacy</h2>
      <p>${escapeHtml(data.privacyNote)}</p>
      <p><a href="guides/privacy-and-safety.html">Read the full privacy and safety guide</a>.</p>
    </section>

    <section class="resources" aria-label="More help">
      <h2>Keep this useful</h2>
      <ul>
        <li><a href="FREEBIES.md">The whole directory as Markdown</a> for printing or sharing offline.</li>
        <li><a href="guides/first-visit-checklist.html">First-visit checklist</a>: what to bring and what to ask.</li>
        <li><a href="guides/snap-wic-basics.html">SNAP and WIC in plain English</a>: applications, documents, and what to expect.</li>
        <li><a href="guides/keeping-links-fresh.html">Stale-link maintenance routine</a>: how to check a listing before trusting it.</li>
      </ul>
    </section>
  </main>

  <footer class="site-footer">
    <div class="wrap">
      <p>Built by Asdale Dynamics, LLC. Licensed under the MIT License. This is a free community resource, not legal, medical, or benefits advice.</p>
      <p><a href="README.md">About this project</a> · <a href="LICENSE">License</a></p>
    </div>
  </footer>
</body>
</html>
`;
}

function renderMarkdown(data) {
  const groups = CATEGORY_ORDER.map((category) => {
    const entries = data.entries.filter((entry) => entry.category === category);
    if (entries.length === 0) {
      return "";
    }
    const body = entries
      .map((entry) => {
        const phone = entry.phone ? `- Phone: ${entry.phone}\n` : "";
        return `### ${entry.name}

- Region: ${entry.region}
- Hours: ${entry.hours}
- Eligibility: ${entry.eligibility}
- Languages: ${entry.languages}
- What to bring: ${entry.whatToBring}
${phone}- Notes: ${entry.notes}
- Website: <${entry.url}>
`;
      })
      .join("\n");
    return `## ${CATEGORY_LABELS[category]}

${CATEGORY_BLURBS[category]}

${body}`;
  }).join("\n");

  return `# Free Food Pantry & Community Meals Directory

Last reviewed: ${data.updated}

A warm, practical directory of food pantries, community fridges, hot-meal sites, home-delivered meals, and SNAP/WIC application help. Every listing includes the region, hours, eligibility notes, languages, and what to bring.

**Read this first:** ${data.disclaimer}

- Static HTML version: [index.html](index.html)
- Printable first-visit checklist: [guides/first-visit-checklist.html](guides/first-visit-checklist.html)
- SNAP and WIC in plain English: [guides/snap-wic-basics.html](guides/snap-wic-basics.html)
- Privacy and safety: [guides/privacy-and-safety.html](guides/privacy-and-safety.html)
- Stale-link routine: [guides/keeping-links-fresh.html](guides/keeping-links-fresh.html)

## How to use this directory

1. Pick the category that matches what you need tonight.
2. Read the region and hours, then call the organization or open its website.
3. Ask what to bring. Rules differ even between pantries in the same city.
4. Bring the printable checklist so you remember what to ask.
5. If a listing is wrong, use the routine in [keeping-links-fresh.html](guides/keeping-links-fresh.html) and tell the organization.

${groups}

## Privacy note

${data.privacyNote}

## Maintenance

Hours, phone numbers, and document rules drift. Check a listing before you rely on it, and report broken links to the organization first. The full routine is in [guides/keeping-links-fresh.html](guides/keeping-links-fresh.html).

## Credits

Built by Asdale Dynamics, LLC. Licensed under the MIT License.
`;
}

export async function build() {
  const raw = await readFile(path.join(root, "data", "entries.json"), "utf8");
  const data = JSON.parse(raw);
  assertData(data);

  await writeFile(path.join(root, "index.html"), renderIndex(data), "utf8");
  await writeFile(path.join(root, "FREEBIES.md"), renderMarkdown(data), "utf8");

  return data;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = await build();
  console.log(`Built index.html and FREEBIES.md with ${data.entries.length} listings.`);
}
