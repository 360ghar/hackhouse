import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { render } from "../node_modules/.cache/hackhouse-ssr/render.mjs";
const template = await readFile("dist/index.html", "utf8");
for (const marker of ["</head>", '<div id="root"></div>']) {
  assert.equal(template.split(marker).length, 2, `expected exactly one ${marker} in HTML template`);
}
const sitemap = await readFile("dist/sitemap.xml", "utf8");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]));
assert.ok(urls.length > 1);
assert.equal(new Set(urls.map(String)).size, urls.length);
for (const url of [...urls, new URL("https://hackhouse.in/404.html")]) {
  assert.equal(url.origin, "https://hackhouse.in");
  const path = url.pathname;
  const { head, body } = render(path);
  assert.match(body, /<h1\b/, path);
  if (path === "/404.html") {
    assert.match(head, /content="noindex, follow"/);
    assert.doesNotMatch(head, /rel="canonical"/);
  } else {
    const canonicals = [...head.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/g)];
    assert.equal(canonicals.length, 1, path);
    assert.ok(canonicals[0][0].includes(`href="${url.href}"`), path);
  }
  const output = path === "/404.html" ? "dist/404.html" : join("dist", path, "index.html");
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, template.replace("</head>", () => head + "</head>")
    .replace('<div id="root"></div>', () => `<div id="root" data-prerender-path="${path}">${body}</div>`));
}
console.log(`Prerendered ${urls.length} sitemap routes and the noindex 404 page.`);
