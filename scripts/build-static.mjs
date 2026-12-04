// Turns the Vite build in dist/ into a static site (GitHub Pages or any static host).
// Writes one HTML file per route with its own title, description and canonical URL,
// a 404 page, a CNAME file and, when PUBLIC_INDEXING=true, a sitemap.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import React from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";
import { routes } from "../lib/routes.mjs";
import { services } from "../lib/services.mjs";

const dist = new URL("../dist/", import.meta.url).pathname;
const origin = (process.env.APP_ORIGIN || "https://www.ideastone.in").replace(
  /\/$/,
  "",
);
const indexing = process.env.PUBLIC_INDEXING === "true";
const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const json = (value) => JSON.stringify(value).replace(/</g, "\\u003c");
const brand = "Ideastone Technologies";
const home = origin + "/";
const serviceFor = (path) =>
  services.find(({ slug }) => path === "/solutions/" + slug);

function structuredData(path, [title, description]) {
  const url = origin + path;
  const service = serviceFor(path);
  const graph = [
    {
      "@type": "Organization",
      "@id": home + "#organization",
      name: brand,
      url: home,
      logo: origin + "/assets/ideastone-logo.jpg",
      email: "info@ideastone.in",
      telephone: "+917339676107",
    },
    {
      "@type": "WebSite",
      "@id": home + "#website",
      name: brand,
      url: home,
      publisher: { "@id": home + "#organization" },
    },
    {
      "@type": "WebPage",
      "@id": url + "#webpage",
      url,
      name: title,
      description,
      isPartOf: { "@id": home + "#website" },
      ...(service ? { about: { "@id": url + "#service" } } : {}),
    },
  ];
  if (path !== "/") {
    const entries = [["Home", home]];
    if (service) entries.push(["What we do", origin + "/solutions"]);
    entries.push([service?.name || title.split(" — ")[0], url]);
    graph.push({
      "@type": "BreadcrumbList",
      "@id": url + "#breadcrumb",
      itemListElement: entries.map(([name, item], index) => ({
        "@type": "ListItem",
        position: index + 1,
        name,
        item,
      })),
    });
  }
  if (service)
    graph.push({
      "@type": "Service",
      "@id": url + "#service",
      name: service.name,
      description: service.summary,
      url,
      provider: { "@id": home + "#organization" },
    });
  return `<script type="application/ld+json">${json({ "@context": "https://schema.org", "@graph": graph })}</script>`;
}

const template = await readFile(join(dist, "index.html"), "utf8");
const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});
let App;
try {
  ({ App } = await vite.ssrLoadModule("/src/main.jsx"));
} catch (error) {
  await vite.close();
  throw error;
}

function render(path, [title, description], { notFound = false } = {}) {
  globalThis.location = new URL(origin + path);
  const content = renderToString(React.createElement(App));
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escape(description)}"/>`,
    )
    .replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      notFound ? "" : structuredData(path, [title, description]),
    )
    .replace('<div id="root"></div>', `<div id="root">${content}</div>`);
  if (path.startsWith("/solutions/") && !notFound)
    html = html.replace(
      '<script type="module"',
      '<script type="module" blocking="render"',
    );
  if (indexing && !notFound)
    html = html.replace("noindex,nofollow", "index,follow");
  if (!notFound) {
    const url = origin + path;
    html = html.replace(
      "</head>",
      `<link rel="canonical" href="${escape(url)}"/>` +
        `<meta property="og:type" content="website"/>` +
        `<meta property="og:site_name" content="${brand}"/>` +
        `<meta property="og:title" content="${escape(title)}"/>` +
        `<meta property="og:description" content="${escape(description)}"/>` +
        `<meta property="og:url" content="${escape(url)}"/>` +
        `<meta property="og:image" content="${escape(origin + "/assets/ideastone-logo.jpg")}"/>` +
        `<meta property="og:image:alt" content="Ideastone Technologies logo"/>` +
        `<meta name="twitter:card" content="summary"/>` +
        `<meta name="twitter:title" content="${escape(title)}"/>` +
        `<meta name="twitter:description" content="${escape(description)}"/>` +
        `</head>`,
    );
  }
  return html;
}

try {
  for (const [path, meta] of Object.entries(routes)) {
    const file = path === "/" ? "index.html" : path.slice(1) + ".html";
    await mkdir(dirname(join(dist, file)), { recursive: true });
    await writeFile(join(dist, file), render(path, meta));
  }
  await writeFile(
    join(dist, "404.html"),
    render(
      "/404",
      [
        "Page not found — Ideastone Technologies",
        "This page could not be found.",
      ],
      {
        notFound: true,
      },
    ),
  );
} finally {
  delete globalThis.location;
  await vite.close();
}
await writeFile(join(dist, "CNAME"), new URL(origin).hostname + "\n");
await writeFile(join(dist, ".nojekyll"), "");
if (indexing) {
  const urls = Object.keys(routes)
    .map((p) => `<url><loc>${origin}${p}</loc></url>`)
    .join("");
  await writeFile(
    join(dist, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
  );
  await writeFile(
    join(dist, "robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
  );
}
console.log(`Static site: ${Object.keys(routes).length} pages for ${origin}`);
