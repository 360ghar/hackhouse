// Run after npm run build. Set CHROME_BIN or install Playwright Chromium.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { chromium } from "playwright-core";

const dist = new URL("../dist/", import.meta.url);
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  if (path !== "/pricing/" && !/^\/assets\/[\w.-]+$/.test(path)) { res.writeHead(404).end(); return; }
  const file = path === "/pricing/" ? "pricing/index.html" : path.slice(1);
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
  console.log("Pricing sections visible while bundle held and after interactive, both motion modes.");
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
