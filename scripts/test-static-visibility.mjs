// Run after npm run build. Set CHROME_BIN or install Playwright Chromium.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { chromium } from "playwright-core";

const dist = new URL("../dist/", import.meta.url);
const sitemap = await readFile(new URL("sitemap.xml", dist), "utf8");
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
const files = new Map(routes.map(path => [path, (path.slice(1) ? path.slice(1) + "/" : "") + "index.html"]));
files.set("/404.html", "404.html");
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = files.get(path.replace(/\/+$/, "") || "/") ||
    (/^\/assets\/[\w.-]+$/.test(path) && path.slice(1));
  if (!file) { res.writeHead(404).end(); return; }
  try {
    const bytes = await readFile(new URL(file, dist));
    res.setHeader("Content-Type", file.endsWith(".css") ? "text/css" :
      file.endsWith(".js") ? "application/javascript" : "text/html");
    res.end(bytes);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const page = await browser.newPage({ reducedMotion });
    await page.route(/^https:\/\//, route => route.abort());
    let releaseBundle;
    const held = new Promise(resolve => { releaseBundle = resolve; });
    await page.route("**/assets/*.js", async route => { await held; await route.continue(); });
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/pricing/`, { waitUntil: "commit" });
      await page.locator("h1").waitFor();
      await page.waitForFunction(() => [...document.styleSheets].some(sheet => sheet.href?.includes("/assets/")));
      const readSections = () => page.locator("[data-animated-section]").evaluateAll(sections =>
        sections.length > 0 && sections.every(section => {
          for (let el = section; el; el = el.parentElement) {
            const css = getComputedStyle(el);
            if (+css.opacity < .99 || css.visibility !== "visible" || css.display === "none") return false;
          }
          return true;
        }));
      assert.ok(await readSections(), `content hidden before JavaScript, ${reducedMotion}`);
      releaseBundle();
      await page.waitForLoadState("load");
      await page.getByRole("button", {name: /apply/i}).first().click();
      await page.getByRole("dialog").waitFor();
      assert.ok(await readSections(), `content hidden after JavaScript, ${reducedMotion}`);
    } finally { releaseBundle(); await page.close(); }
  }
  // Test the document across a timezone boundary and retain a real DOM
  // reference before JS is allowed to run, catching a silent client remount.
  for (const path of files.keys()) {
    const page = await browser.newPage({ timezoneId: "America/Los_Angeles" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", msg => {
      if (msg.type() === "error" && /hydrat|Minified React error/i.test(msg.text())) errors.push(msg.text());
    });
    await page.route(/^https:\/\//, route => route.abort());
    let release;
    const held = new Promise(resolve => { release = resolve; });
    await page.route("**/assets/*.js", async route => { await held; await route.continue(); });
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}${path}`, { waitUntil: "commit" });
      const before = await page.locator("h1").elementHandle();
      assert.ok(before, path);
      release();
      await page.waitForLoadState("load");
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.ok(await before.evaluate(el => el === document.querySelector("h1")), `static DOM replaced: ${path}`);
      assert.deepEqual(errors, [], path);
    } finally { release(); await page.close(); }
  }
  // Compare the exact pre-rendered structured claims with answers a visitor
  // can reveal, rather than checking two copies of the source fixture.
  const home = await browser.newPage();
  try {
    await home.route(/^https:\/\//, route => route.abort());
    const response = await home.goto(`http://127.0.0.1:${server.address().port}/`);
    const html = await response.text();
    const graphs = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
      .flatMap(match => JSON.parse(match[1]));
    const faq = graphs.filter(node => node["@type"] === "FAQPage");
    assert.equal(faq.length, 1);
    assert.doesNotMatch(JSON.stringify(graphs), /"(geo|openingHoursSpecification|priceValidUntil|availability)":/);
    const buttons = home.locator("#faq button");
    assert.equal(await buttons.count(), faq[0].mainEntity.length);
    for (const item of faq[0].mainEntity) {
      const button = home.getByRole("button", { name: item.name, exact: true });
      await button.click();
      const answer = home.locator("#faq [role=region]:visible");
      await answer.getByText(item.acceptedAnswer.text, { exact: true }).waitFor();
    }
  } finally { await home.close(); }
  console.log("All ten static documents hydrated in place; pricing and FAQ interactions passed.");
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
