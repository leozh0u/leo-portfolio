// Browser checks for the trip. Serves the folder itself, so it needs nothing running.
// PLAYWRIGHT_MODULE=/path/to/playwright PLAYWRIGHT_CHANNEL=chrome node tests/trip.cjs
const assert = require("node:assert/strict"), http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const type = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".pdf": "application/pdf" };
const missing = [];
const server = http.createServer((q, s) => {
  const f = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(root) || !fs.existsSync(f)) { missing.push(q.url); s.writeHead(404); return s.end(); }
  s.writeHead(200, { "content-type": type[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s);
});
const STOPS = ["road", "field", "drums", "chip", "city", "home"];

async function trip(browser, url, viewport, reducedMotion) {
  const page = await browser.newPage({ viewport, reducedMotion }), errors = [], outside = [], name = viewport.width + (reducedMotion === "reduce" ? " reduced motion" : "");
  page.on("pageerror", e => errors.push(e.message)); page.on("console", m => m.type() === "error" && errors.push(m.text()));
  page.on("request", r => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
  await page.goto(url);
  for (const stop of STOPS) {
    await page.waitForFunction(s => document.body.dataset.at === s && !document.body.classList.contains("moving"), stop, { timeout: 30000 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "sideways overflow at " + stop);
    if (stop !== "home") await page.locator("#next").click({ timeout: 10000 });
  }
  assert.deepEqual(errors, []); assert.deepEqual(outside, [], "loads from another site");
  await page.close(); console.log("PASS trip", name);
}

async function list(browser, url) {
  const page = await browser.newPage({ javaScriptEnabled: false }); await page.goto(url);
  const text = await page.locator("#all").innerText();
  for (const t of ["KEWW", "Founding Engineer", "Rice Football", "Westchase", "CanSemi", "BlunderNet", "From Scratch", "Perch", "May 2028"]) assert(text.includes(t), "list is missing " + t);
  assert.doesNotMatch(text, /[\u2013\u2014]/);
  for (const a of await page.locator('a[href$=".pdf"]').all()) assert.equal(await a.getAttribute("href"), "./LeoZhou_resume.pdf");
  assert(fs.statSync(path.join(root, "LeoZhou_resume.pdf")).size > 10000);
  await page.close(); console.log("PASS list without JavaScript");
}

server.listen(0, "127.0.0.1", async () => {
  const url = "http://127.0.0.1:" + server.address().port + "/";
  const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
  try {
    await list(browser, url);
    await Promise.all([[{ width: 1440, height: 900 }, "no-preference"], [{ width: 390, height: 844 }, "no-preference"], [{ width: 1440, height: 900 }, "reduce"]].map(([v, m]) => trip(browser, url, v, m)));
    assert.deepEqual(missing, [], "missing files");
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); server.close(); }
});
