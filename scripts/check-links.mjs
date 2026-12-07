import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(
  await readFile(path.join(root, "data", "entries.json"), "utf8")
);

const timeoutMs = 15000;
const concurrency = 6;
const queue = [...data.entries];
const results = [];

async function checkEntry(entry) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(entry.url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent":
          "Mozilla/5.0 (compatible; FreeFoodDirectoryLinkCheck/1.0; +local)",
        accept: "text/html,application/xhtml+xml"
      }
    });
    if (response.body) {
      await response.body.cancel();
    }
    return {
      id: entry.id,
      url: entry.url,
      status: response.status,
      finalUrl: response.url,
      ok: response.ok
    };
  } catch (error) {
    return {
      id: entry.id,
      url: entry.url,
      status: "error",
      finalUrl: entry.url,
      ok: false,
      message: error.name === "AbortError" ? "timed out" : error.message
    };
  } finally {
    clearTimeout(timer);
  }
}

async function worker() {
  while (queue.length > 0) {
    const entry = queue.shift();
    if (!entry) {
      return;
    }
    const result = await checkEntry(entry);
    results.push(result);
    const label = result.ok
      ? "ok"
      : result.status === 403 || result.status === 406
        ? "blocked"
        : "check";
    console.log(`${label.padEnd(7)} ${String(result.status).padEnd(5)} ${result.id} -> ${result.finalUrl}`);
  }
}

await Promise.all(Array.from({ length: concurrency }, () => worker()));

const broken = results.filter(
  (result) =>
    !result.ok &&
    result.status !== 403 &&
    result.status !== 406 &&
    result.status !== 429
);

console.log(
  `\nChecked ${results.length} listings. ${broken.length} need attention.`
);

if (broken.length > 0) {
  console.log("Some failures may be temporary network issues. Open the URL in a browser before editing the listing.");
  process.exitCode = 1;
}
