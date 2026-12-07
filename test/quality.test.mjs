import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, access } from "node:fs/promises";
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

const REQUIRED_ENTRY_FIELDS = [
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

async function readText(relativePath) {
  return readFile(path.join(root, relativePath), "utf8");
}

async function exists(relativePath) {
  try {
    await access(path.join(root, relativePath));
    return true;
  } catch {
    return false;
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wordCount(text) {
  const words = text.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g);
  return words ? words.length : 0;
}

function htmlHrefs(html) {
  return Array.from(html.matchAll(/href="([^"]+)"/g), (match) => match[1]);
}

function markdownLinks(markdown) {
  return Array.from(markdown.matchAll(/\]\(([^)]+)\)/g), (match) => match[1]);
}

function isLocalTarget(target) {
  if (!target) {
    return false;
  }
  if (
    target.startsWith("http://") ||
    target.startsWith("https://") ||
    target.startsWith("mailto:") ||
    target.startsWith("tel:") ||
    target.startsWith("data:") ||
    target.startsWith("#")
  ) {
    return false;
  }
  return true;
}

function localPath(baseFile, target) {
  const clean = target.split("#")[0].split("?")[0];
  if (!clean) {
    return null;
  }
  return path.resolve(path.dirname(path.join(root, baseFile)), clean);
}

async function assertLocalLinks(baseFile, targets) {
  for (const target of targets) {
    if (!isLocalTarget(target)) {
      continue;
    }
    const resolved = localPath(baseFile, target);
    if (!resolved) {
      continue;
    }
    let ok = true;
    try {
      await access(resolved);
    } catch {
      ok = false;
    }
    assert.ok(ok, `${baseFile} links to missing local file: ${target}`);
  }
}

async function listFiles(directory, extensions) {
  const output = [];
  const entries = await readdir(path.join(root, directory), {
    withFileTypes: true
  });
  for (const entry of entries) {
    const relative = path.posix.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === ".git" || entry.name === "node_modules") {
        continue;
      }
      output.push(...(await listFiles(relative, extensions)));
    } else if (extensions.some((extension) => entry.name.endsWith(extension))) {
      output.push(relative);
    }
  }
  return output;
}

const data = JSON.parse(await readText("data/entries.json"));

test("entry data is complete, unique, and uses supported categories", () => {
  assert.ok(Array.isArray(data.entries), "entries must be an array");
  assert.ok(data.entries.length >= 20, "directory should have at least 20 listings");
  assert.match(data.updated, /^\d{4}-\d{2}-\d{2}$/);

  const ids = new Set();
  for (const entry of data.entries) {
    for (const field of REQUIRED_ENTRY_FIELDS) {
      assert.equal(
        typeof entry[field],
        "string",
        `${entry.id ?? "entry"} field ${field} must be a string`
      );
      assert.ok(
        entry[field].trim().length > 0,
        `${entry.id ?? "entry"} field ${field} must not be empty`
      );
    }
    assert.ok(!ids.has(entry.id), `duplicate id: ${entry.id}`);
    ids.add(entry.id);
    assert.ok(
      CATEGORY_ORDER.includes(entry.category),
      `unsupported category on ${entry.id}: ${entry.category}`
    );
    assert.match(entry.url, /^https:\/\//, `${entry.id} must use https`);
    assert.ok(entry.notes.length >= 30, `${entry.id} notes are too thin`);
  }

  for (const category of CATEGORY_ORDER) {
    assert.ok(
      data.entries.some((entry) => entry.category === category),
      `category ${category} has no listings`
    );
  }
});

test("disclaimer and privacy note are present and honest", () => {
  assert.match(data.disclaimer, /not an eligibility decision/i);
  assert.match(data.disclaimer, /call or check/i);
  assert.match(data.privacyNote, /no accounts/i);
  assert.match(data.privacyNote, /no analytics/i);
  assert.match(data.privacyNote, /no cookies/i);
});

test("index.html contains every listing, the filters, and the privacy note", async () => {
  const html = await readText("index.html");
  assert.match(html, /Free Food Pantry &amp; Community Meals Directory/);
  assert.match(html, new RegExp(escapeHtml(data.updated)));
  assert.ok(html.includes(escapeHtml(data.disclaimer)));
  assert.ok(html.includes(escapeHtml(data.privacyNote)));

  for (const category of CATEGORY_ORDER) {
    assert.ok(
      html.includes(`data-filter="${category}"`),
      `missing filter button for ${category}`
    );
    assert.ok(
      html.includes(`data-group="${category}"`),
      `missing group for ${category}`
    );
  }

  for (const entry of data.entries) {
    assert.ok(
      html.includes(escapeHtml(entry.name)),
      `index.html is missing ${entry.name}`
    );
    assert.ok(
      html.includes(escapeHtml(entry.url)),
      `index.html is missing the URL for ${entry.id}`
    );
  }
});

test("FREEBIES.md mirrors every listing and has working local links", async () => {
  const markdown = await readText("FREEBIES.md");
  for (const entry of data.entries) {
    assert.ok(
      markdown.includes(entry.name),
      `FREEBIES.md is missing ${entry.name}`
    );
    assert.ok(
      markdown.includes(entry.url),
      `FREEBIES.md is missing the URL for ${entry.id}`
    );
  }
  await assertLocalLinks("FREEBIES.md", markdownLinks(markdown));
});

test("index.html local links resolve", async () => {
  const html = await readText("index.html");
  await assertLocalLinks("index.html", htmlHrefs(html));
});

test("README has a Usage section with copy-paste commands and credit", async () => {
  const readme = await readText("README.md");
  assert.match(readme, /^## Usage$/m, "README needs a Usage section");
  assert.match(readme, /npm run build/);
  assert.match(readme, /npm test/);
  assert.match(readme, /npm run check:links/);
  assert.match(readme, /python3 -m http\.server 8000/);
  assert.match(readme, /Asdale Dynamics, LLC/);
  await assertLocalLinks("README.md", markdownLinks(readme));
});

test("LICENSE is MIT and carries the exact required copyright line", async () => {
  const license = await readText("LICENSE");
  assert.ok(license.startsWith("MIT License"));
  assert.ok(license.includes("Copyright (c) 2026 Asdale Dynamics, LLC"));
  assert.match(license, /Permission is hereby granted, free of charge/);
  assert.match(license, /THE SOFTWARE IS PROVIDED "AS IS"/);
});

test("guide documents are substantial, linked, and printable", async () => {
  const guideFiles = (await readdir(path.join(root, "guides")))
    .filter((name) => name.endsWith(".html"))
    .sort();

  assert.ok(guideFiles.length >= 3, "need at least three real guide documents");

  let totalWords = 0;
  for (const file of guideFiles) {
    const relative = path.posix.join("guides", file);
    const html = await readText(relative);
    const words = wordCount(stripHtml(html));
    totalWords += words;
    assert.ok(words >= 500, `${relative} is too short: ${words} words`);
    assert.match(html, /<html lang="en">/, `${relative} needs a language`);
    assert.match(html, /<title>/, `${relative} needs a title`);
    await assertLocalLinks(relative, htmlHrefs(html));
  }
  assert.ok(totalWords >= 3000, `guides total only ${totalWords} words`);

  const checklist = await readText("guides/first-visit-checklist.html");
  assert.match(checklist, /data-print/);
  assert.ok(
    (checklist.match(/type="checkbox"/g) ?? []).length >= 10,
    "checklist needs printable checkboxes"
  );

  const css = await readText("assets/styles.css");
  assert.match(css, /@media print/);

  const index = await readText("index.html");
  assert.match(index, /guides\/first-visit-checklist\.html/);
  assert.match(index, /guides\/privacy-and-safety\.html/);
  assert.match(index, /guides\/snap-wic-basics\.html/);
  assert.match(index, /guides\/keeping-links-fresh\.html/);
});

test("no unfinished markers or personal data are committed", async () => {
  const forbidden = [
    ["TO", "DO"].join(""),
    ["T", "BD"].join(""),
    ["FI", "XME"].join(""),
    ["lorem", " ipsum"].join(""),
    ["place", "holder"].join("")
  ];
  const files = await listFiles(".", [".md", ".html", ".css", ".js", ".mjs", ".json"]);
  const scanned = files.filter((file) => !file.startsWith("test/"));

  for (const file of scanned) {
    const text = await readText(file);
    for (const marker of forbidden) {
      assert.ok(
        !new RegExp(marker, "i").test(text),
        `${file} contains an unfinished marker`
      );
    }
    assert.ok(
      !/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text),
      `${file} contains an email address`
    );
  }
});

test("no GitHub Actions workflows are present", async () => {
  assert.equal(await exists(".github/workflows"), false);
});

test("generated files match the current build", async () => {
  const html = await readText("index.html");
  const markdown = await readText("FREEBIES.md");
  assert.ok(html.includes(`Last reviewed: ${escapeHtml(data.updated)}`));
  assert.ok(markdown.includes(`Last reviewed: ${data.updated}`));
  assert.ok(html.includes(`Showing ${data.entries.length} listings.`));
});
