import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { routes } from "../lib/routes.mjs";
import { services } from "../lib/services.mjs";

const dist = new URL("../dist/", import.meta.url).pathname;
const origin = (process.env.APP_ORIGIN || "https://www.ideastone.in").replace(
  /\/$/,
  "",
);
const canonicalUrls = new Set(Object.keys(routes).map((path) => origin + path));

for (const [path, [title]] of Object.entries(routes)) {
  const file = path === "/" ? "index.html" : path.slice(1) + ".html";
  const html = await readFile(join(dist, file), "utf8");
  const url = origin + path;
  assert.match(html, /<main id="main"/, `${path}: missing pre-rendered main`);
  assert.equal(
    (html.match(/<h1\b/g) || []).length,
    1,
    `${path}: expected one h1`,
  );
  assert.ok(
    html.includes(`<link rel="canonical" href="${url}"`),
    `${path}: canonical`,
  );
  assert.ok(
    html.includes(`<meta property="og:url" content="${url}"`),
    `${path}: Open Graph URL`,
  );
  assert.ok(
    html.includes(
      `<meta property="og:title" content="${title.replaceAll("&", "&#38;").replaceAll("<", "&#60;").replaceAll(">", "&#62;").replaceAll('"', "&#34;").replaceAll("'", "&#39;")}"`,
    ),
    `${path}: Open Graph title`,
  );
  assert.match(
    html,
    /<meta name="description" content="[^"]+"/,
    `${path}: description`,
  );
  assert.match(
    html,
    /<meta name="robots" content="index,follow"/,
    `${path}: indexable`,
  );
  const schema = JSON.parse(
    html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1] ||
      "null",
  );
  assert.ok(schema?.["@graph"], `${path}: structured data`);
  assert.ok(
    schema["@graph"].some(
      (item) => item["@type"] === "WebPage" && item.url === url,
    ),
    `${path}: WebPage URL`,
  );
  if (path.startsWith("/solutions/")) {
    const service = services.find(({ slug }) => path.endsWith("/" + slug));
    assert.ok(html.includes(service.name), `${path}: crawlable service name`);
    assert.ok(
      schema["@graph"].some(
        (item) => item["@type"] === "Service" && item.name === service.name,
      ),
      `${path}: Service schema`,
    );
  }
}

const home = await readFile(join(dist, "index.html"), "utf8");
for (const { slug } of services)
  assert.ok(
    home.includes(`href="/solutions/${slug}"`),
    `Home page lacks link to ${slug}`,
  );

const notFound = await readFile(join(dist, "404.html"), "utf8");
assert.match(notFound, /<meta name="robots" content="noindex,nofollow"/);
assert.doesNotMatch(notFound, /<link rel="canonical"/);

const sitemap = await readFile(join(dist, "sitemap.xml"), "utf8");
const listed = new Set(
  [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]),
);
assert.deepEqual(
  listed,
  canonicalUrls,
  "Sitemap must contain every canonical URL exactly once",
);
const robots = await readFile(join(dist, "robots.txt"), "utf8");
assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
assert.doesNotMatch(robots, /Disallow:\s*\//);

console.log(
  `Search checks passed for ${Object.keys(routes).length} crawlable pages.`,
);
