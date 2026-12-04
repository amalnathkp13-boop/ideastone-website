// Turns the Vite build in dist/ into a static site (GitHub Pages or any static host),
// optimised for search engines (SEO), AI answer/generative engines (AEO, GEO, AIO).
//
// For every route it writes an HTML file with its own title, description, canonical URL,
// Open Graph / Twitter tags and JSON-LD structured data. It also writes 404.html, CNAME,
// robots.txt, sitemap.xml and llms.txt. With PRERENDER=true it renders each page in headless
// Chromium and saves the resulting HTML, so crawlers that do not run JavaScript (most AI
// crawlers) still see the full page text.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, join } from "node:path";
import { routes } from "../lib/routes.mjs";
import { services } from "../lib/services.mjs";
import { faqsForPath } from "../lib/faqs.mjs";

const dist = new URL("../dist/", import.meta.url).pathname;
const origin = (process.env.APP_ORIGIN || "https://www.ideastone.in").replace(/\/$/, "");
const indexing = process.env.PUBLIC_INDEXING === "true";
const prerender = process.env.PRERENDER === "true";
const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ldJson = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

const ORG_ID = origin + "/#organization";
const SITE_ID = origin + "/#website";
const logo = origin + "/assets/ideastone-logo.jpg";
const organization = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: "Ideastone Technologies",
  alternateName: "Ideastone",
  url: origin + "/",
  logo: { "@type": "ImageObject", url: logo, width: 1254, height: 1254 },
  image: logo,
  email: "info@ideastone.in",
  telephone: "+91-73396-76107",
  description:
    "Ideastone Technologies builds business software (ERP, CRM, custom software, web applications, process automation), AI solutions (AI-driven software, AI automation, AI-enabled apps, AI voice call automation) and hardware (custom firmware, 3D printing, POS hardware and thermal receipt printers).",
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "sales",
    email: "info@ideastone.in",
    telephone: "+91-73396-76107",
    areaServed: "IN",
    availableLanguage: ["en"],
  },
  knowsAbout: services.map((s) => s.name),
  makesOffer: services.map((s) => ({
    "@type": "Offer",
    itemOffered: { "@type": "Service", name: s.name, url: origin + "/solutions/" + s.slug },
  })),
};
const website = {
  "@type": "WebSite",
  "@id": SITE_ID,
  url: origin + "/",
  name: "Ideastone Technologies",
  publisher: { "@id": ORG_ID },
  inLanguage: "en-IN",
};

function breadcrumb(path, title) {
  const items = [{ name: "Home", url: origin + "/" }];
  if (path.startsWith("/solutions/")) items.push({ name: "What we do", url: origin + "/solutions" });
  if (path.startsWith("/products/")) items.push({ name: "Our products", url: origin + "/products" });
  if (path !== "/") items.push({ name: title.split(" — ")[0], url: origin + path });
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

function structuredData(path, [title, description]) {
  const page = {
    "@type": path === "/contact" ? "ContactPage" : path === "/about" ? "AboutPage" : "WebPage",
    "@id": origin + path + "#webpage",
    url: origin + path,
    name: title,
    description,
    isPartOf: { "@id": SITE_ID },
    about: { "@id": ORG_ID },
    inLanguage: "en-IN",
  };
  const graph = [organization, website, page];
  if (path !== "/") graph.push(breadcrumb(path, title));
  const service = services.find((s) => "/solutions/" + s.slug === path);
  if (service)
    graph.push({
      "@type": "Service",
      "@id": origin + path + "#service",
      name: service.name,
      serviceType: service.name,
      description: service.summary + " " + service.result,
      provider: { "@id": ORG_ID },
      areaServed: { "@type": "Country", name: "India" },
      url: origin + path,
    });
  if (path === "/products/ideaerp" || path === "/products/crm")
    graph.push({
      "@type": "SoftwareApplication",
      name: path.endsWith("crm") ? "Ideastone CRM" : "IdeaERP",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description,
      publisher: { "@id": ORG_ID },
      url: origin + path,
    });
  const faqs = faqsForPath(path);
  if (faqs)
    graph.push({
      "@type": "FAQPage",
      "@id": origin + path + "#faq",
      mainEntity: faqs.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    });
  return { "@context": "https://schema.org", "@graph": graph };
}

const template = (await readFile(join(dist, "index.html"), "utf8")).replace(
  /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
  "",
);

function render(path, meta, { notFound = false } = {}) {
  const [title, description] = meta;
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escape(description)}"/>`,
    );
  if (path.startsWith("/solutions/") && !notFound)
    html = html.replace('<script type="module"', '<script type="module" blocking="render"');
  if (indexing && !notFound)
    html = html.replace("noindex,nofollow", "index,follow,max-snippet:-1,max-image-preview:large");
  if (!notFound) {
    const url = origin + path;
    const head = [
      `<link rel="canonical" href="${escape(url)}"/>`,
      `<link rel="alternate" type="text/plain" title="LLM summary" href="${origin}/llms.txt"/>`,
      `<meta property="og:type" content="website"/>`,
      `<meta property="og:site_name" content="Ideastone Technologies"/>`,
      `<meta property="og:locale" content="en_IN"/>`,
      `<meta property="og:title" content="${escape(title)}"/>`,
      `<meta property="og:description" content="${escape(description)}"/>`,
      `<meta property="og:url" content="${escape(url)}"/>`,
      `<meta property="og:image" content="${logo}"/>`,
      `<meta property="og:image:width" content="1254"/>`,
      `<meta property="og:image:height" content="1254"/>`,
      `<meta property="og:image:alt" content="Ideastone Technologies logo"/>`,
      `<meta name="twitter:card" content="summary"/>`,
      `<meta name="twitter:title" content="${escape(title)}"/>`,
      `<meta name="twitter:description" content="${escape(description)}"/>`,
      `<meta name="twitter:image" content="${logo}"/>`,
      ldJson(structuredData(path, meta)),
    ].join("");
    html = html.replace("</head>", head + "</head>");
  }
  return html;
}

const fileFor = (path) => (path === "/" ? "index.html" : path.slice(1) + ".html");
for (const [path, meta] of Object.entries(routes)) {
  await mkdir(dirname(join(dist, fileFor(path))), { recursive: true });
  await writeFile(join(dist, fileFor(path)), render(path, meta));
}
await writeFile(
  join(dist, "404.html"),
  render("/404", ["Page not found — Ideastone Technologies", "This page could not be found."], {
    notFound: true,
  }),
);
await writeFile(join(dist, "CNAME"), new URL(origin).hostname + "\n");
await writeFile(join(dist, ".nojekyll"), "");

// llms.txt: a plain-language map of the site for AI assistants (https://llmstxt.org).
const groups = [
  ["Business software", services.slice(0, 6)],
  ["AI services", services.slice(6, 10)],
  ["Hardware and fabrication", services.slice(10)],
];
const llms = [
  "# Ideastone Technologies",
  "",
  "> " + organization.description,
  "",
  "Contact: info@ideastone.in · +91 73396 76107 · " + origin + "/contact",
  "",
  ...groups.flatMap(([name, list]) => [
    "## " + name,
    "",
    ...list.map((s) => `- [${s.name}](${origin}/solutions/${s.slug}): ${s.summary}`),
    "",
  ]),
  "## Products",
  "",
  `- [IdeaERP](${origin}/products/ideaerp): ${routes["/products/ideaerp"][1]}`,
  `- [CRM](${origin}/products/crm): ${routes["/products/crm"][1]}`,
  "",
  "## Company",
  "",
  `- [About us](${origin}/about): ${routes["/about"][1]}`,
  `- [Industries](${origin}/industries): ${routes["/industries"][1]}`,
  `- [Contact](${origin}/contact): ${routes["/contact"][1]}`,
  "",
  "## FAQ",
  "",
  ...faqsForPath("/").flatMap(({ q, a }) => ["### " + q, "", a, ""]),
].join("\n");
await writeFile(join(dist, "llms.txt"), llms);

if (indexing) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = Object.keys(routes)
    .map((p) => `<url><loc>${origin}${p}</loc><lastmod>${today}</lastmod></url>`)
    .join("");
  await writeFile(
    join(dist, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
  );
  // Search engines and AI answer engines are welcome; name the main AI crawlers explicitly.
  const aiBots = [
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-SearchBot",
    "Claude-User",
    "PerplexityBot",
    "Perplexity-User",
    "Google-Extended",
    "Applebot-Extended",
    "Bingbot",
  ];
  await writeFile(
    join(dist, "robots.txt"),
    "User-agent: *\nAllow: /\n\n" +
      aiBots.map((b) => `User-agent: ${b}\nAllow: /\n`).join("\n") +
      `\nSitemap: ${origin}/sitemap.xml\n`,
  );
}

if (prerender) await prerenderPages();
console.log(
  `Static site: ${Object.keys(routes).length} pages for ${origin}` +
    (prerender ? " (prerendered)" : ""),
);

async function prerenderPages() {
  const { chromium } = await import("playwright");
  const types = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".ttf": "font/ttf",
    ".jpg": "image/jpeg",
    ".txt": "text/plain",
    ".xml": "application/xml",
  };
  const server = createServer(async (req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]);
    p = p === "/" ? "/index.html" : extname(p) ? p : p + ".html";
    try {
      const body = await readFile(join(dist, p));
      res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  );
  const context = await browser.newContext({ reducedMotion: "reduce" });
  try {
    for (const path of Object.keys(routes)) {
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(base + path, { waitUntil: "networkidle" });
      await page.waitForSelector("#root h1", { timeout: 15000 });
      const markup = await page.evaluate(() => {
        const root = document.getElementById("root").cloneNode(true);
        root.querySelectorAll(".cookie-notice, dialog, canvas").forEach((el) => el.remove());
        return root.innerHTML;
      });
      if (errors.length) throw new Error(`Prerender ${path}: ${errors.join("; ")}`);
      const file = join(dist, fileFor(path));
      const html = await readFile(file, "utf8");
      await writeFile(file, html.replace('<div id="root"></div>', `<div id="root">${markup}</div>`));
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}
